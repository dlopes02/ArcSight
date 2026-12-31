using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace ArcSightStandalone
{
    internal static class Program
    {
        private const int DefaultPort = 3001;
        private const string ResourceName = "ArcSight.payload.zip";

        // Messages follow the Windows display language: Portuguese or English
        private static string L(string en, string pt)
        {
            return System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "pt" ? pt : en;
        }

        [STAThread]
        private static int Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            string rootDataDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "ArcSight"
            );
            string standaloneRoot = Path.Combine(rootDataDir, "standalone");

            string versionHash = ComputeResourceHash();
            if (string.IsNullOrEmpty(versionHash))
            {
                MessageBox.Show(
                    L("ArcSight standalone payload is missing or corrupted.", "Os ficheiros do ArcSight estão em falta ou danificados."),
                    "ArcSight",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return 1;
            }

            string extractDir = Path.Combine(standaloneRoot, versionHash);
            string readyFile = Path.Combine(extractDir, ".ready");
            string nodeExe = Path.Combine(extractDir, "runtime", "node.exe");
            string serverEntry = Path.Combine(extractDir, "server", "dist", "index.js");

            if (!File.Exists(readyFile) || !File.Exists(nodeExe) || !File.Exists(serverEntry))
            {
                string extractError;
                if (!ExtractPayloadWithProgress(standaloneRoot, extractDir, readyFile, out extractError))
                {
                    MessageBox.Show(
                        L("Failed to prepare ArcSight:\n\n", "Não foi possível preparar o ArcSight:\n\n") + extractError,
                        "ArcSight",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return 1;
                }
            }

            string dbDir = Path.Combine(rootDataDir, "data");
            Directory.CreateDirectory(dbDir);
            string dbPath = Path.Combine(dbDir, "arcsight.sqlite");

            int chosenPort = DefaultPort;
            bool reuseExistingServer = false;

            if (IsPortOpen("::1", DefaultPort) || IsPortOpen("127.0.0.1", DefaultPort))
            {
                if (IsArcSightHealthy(DefaultPort))
                {
                    reuseExistingServer = true;
                }
                else
                {
                    chosenPort = FindFreeTcpPort();
                }
            }

            Process serverProcess = null;
            try
            {
                if (!reuseExistingServer)
                {
                    ProcessStartInfo serverPsi = new ProcessStartInfo
                    {
                        FileName = nodeExe,
                        Arguments = "\"" + serverEntry + "\"",
                        WorkingDirectory = extractDir,
                        CreateNoWindow = true,
                        UseShellExecute = false,
                        WindowStyle = ProcessWindowStyle.Hidden
                    };
                    serverPsi.EnvironmentVariables["PORT"] = chosenPort.ToString();
                    serverPsi.EnvironmentVariables["DB_PATH"] = dbPath;

                    serverProcess = Process.Start(serverPsi);
                    if (serverProcess == null)
                    {
                        MessageBox.Show(
                            L("Failed to start ArcSight local engine.", "Não foi possível iniciar o servidor local do ArcSight."),
                            "ArcSight",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        return 1;
                    }

                    if (!WaitForServer(chosenPort, 15000))
                    {
                        MessageBox.Show(
                            L("ArcSight local server did not respond on port ", "O servidor local do ArcSight não respondeu na porta ") + chosenPort + ".",
                            "ArcSight",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        return 1;
                    }
                }

                string appUrl = "http://localhost:" + chosenPort;
                string browserExe = FindDesktopWebViewHost();
                if (browserExe == null)
                {
                    Process.Start(new ProcessStartInfo(appUrl) { UseShellExecute = true });
                    if (serverProcess != null)
                    {
                        serverProcess.WaitForExit();
                    }
                    return 0;
                }

                string profileDir = Path.Combine(rootDataDir, "AppProfile");
                Directory.CreateDirectory(profileDir);

                ProcessStartInfo appPsi = new ProcessStartInfo
                {
                    FileName = browserExe,
                    Arguments = string.Format(
                        "--app={0} --user-data-dir=\"{1}\" --window-size=1440,900 --no-first-run --no-default-browser-check --disable-extensions",
                        appUrl,
                        profileDir
                    ),
                    UseShellExecute = false
                };

                Process appProcess = Process.Start(appPsi);
                if (appProcess != null)
                {
                    appProcess.WaitForExit();
                }

                return 0;
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    L("Failed to launch ArcSight:\n", "Não foi possível abrir o ArcSight:\n") + ex.Message,
                    "ArcSight",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return 1;
            }
            finally
            {
                try
                {
                    if (serverProcess != null && !serverProcess.HasExited)
                    {
                        serverProcess.Kill();
                    }
                }
                catch { }
            }
        }

        private static string ComputeResourceHash()
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            using (Stream stream = asm.GetManifestResourceStream(ResourceName))
            {
                if (stream == null) return null;
                using (SHA256 sha = SHA256.Create())
                {
                    byte[] hash = sha.ComputeHash(stream);
                    StringBuilder sb = new StringBuilder(12);
                    for (int i = 0; i < 6; i++)
                    {
                        sb.Append(hash[i].ToString("x2"));
                    }
                    return sb.ToString();
                }
            }
        }

        private static bool ExtractPayloadWithProgress(
            string standaloneRoot,
            string extractDir,
            string readyFile,
            out string errorMessage)
        {
            bool ok = false;
            string err = string.Empty;

            using (Form form = new Form())
            {
                form.Text = "ArcSight";
                form.FormBorderStyle = FormBorderStyle.FixedDialog;
                form.StartPosition = FormStartPosition.CenterScreen;
                form.MaximizeBox = false;
                form.MinimizeBox = false;
                form.ControlBox = false;
                form.TopMost = true;
                form.ClientSize = new Size(420, 110);

                Label statusLabel = new Label
                {
                    Text = L("Preparing ArcSight (first run only)...", "A preparar o ArcSight (só na primeira vez)..."),
                    AutoSize = false,
                    Location = new Point(18, 18),
                    Size = new Size(384, 24),
                    Font = new Font("Segoe UI", 9.5f, FontStyle.Regular)
                };

                ProgressBar bar = new ProgressBar
                {
                    Style = ProgressBarStyle.Marquee,
                    MarqueeAnimationSpeed = 25,
                    Location = new Point(18, 52),
                    Size = new Size(384, 22)
                };

                form.Controls.Add(statusLabel);
                form.Controls.Add(bar);

                form.Shown += (sender, e) =>
                {
                    Thread worker = new Thread(() =>
                    {
                        string tempZip = Path.Combine(Path.GetTempPath(), "arcsight-payload-" + Guid.NewGuid().ToString("N") + ".zip");
                        string tempDir = extractDir + ".tmp-" + Guid.NewGuid().ToString("N").Substring(0, 8);
                        try
                        {
                            Directory.CreateDirectory(standaloneRoot);

                            Assembly asm = Assembly.GetExecutingAssembly();
                            using (Stream resStream = asm.GetManifestResourceStream(ResourceName))
                            {
                                if (resStream == null)
                                {
                                    err = L("Embedded payload resource not found.", "Não foram encontrados os ficheiros incluídos na aplicação.");
                                    return;
                                }
                                using (FileStream fs = File.Create(tempZip))
                                {
                                    resStream.CopyTo(fs);
                                }
                            }

                            ZipFile.ExtractToDirectory(tempZip, tempDir);

                            if (Directory.Exists(extractDir))
                            {
                                Directory.Delete(extractDir, true);
                            }
                            Directory.Move(tempDir, extractDir);
                            File.WriteAllText(readyFile, DateTime.UtcNow.ToString("O"));

                            CleanupOldVersions(standaloneRoot, extractDir);
                            ok = true;
                        }
                        catch (Exception ex)
                        {
                            err = ex.Message;
                            try
                            {
                                if (Directory.Exists(tempDir)) Directory.Delete(tempDir, true);
                            }
                            catch { }
                        }
                        finally
                        {
                            try
                            {
                                if (File.Exists(tempZip)) File.Delete(tempZip);
                            }
                            catch { }
                            try
                            {
                                form.BeginInvoke((Action)(() => form.Close()));
                            }
                            catch { }
                        }
                    });
                    worker.IsBackground = true;
                    worker.Start();
                };

                Application.Run(form);
            }

            errorMessage = err;
            return ok;
        }

        private static void CleanupOldVersions(string standaloneRoot, string currentExtractDir)
        {
            try
            {
                string currentName = Path.GetFileName(currentExtractDir);
                foreach (string dir in Directory.GetDirectories(standaloneRoot))
                {
                    string name = Path.GetFileName(dir);
                    if (!string.Equals(name, currentName, StringComparison.OrdinalIgnoreCase))
                    {
                        try
                        {
                            Directory.Delete(dir, true);
                        }
                        catch { }
                    }
                }
            }
            catch { }
        }

        private static bool IsArcSightHealthy(int port)
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + "/api/health");
                req.Method = "GET";
                req.Timeout = 1000;
                req.ReadWriteTimeout = 1000;
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                {
                    return resp.StatusCode == HttpStatusCode.OK;
                }
            }
            catch
            {
                return false;
            }
        }

        private static int FindFreeTcpPort()
        {
            TcpListener listener = new TcpListener(IPAddress.Loopback, 0);
            listener.Start();
            int port = ((IPEndPoint)listener.LocalEndpoint).Port;
            listener.Stop();
            return port;
        }

        private static string FindDesktopWebViewHost()
        {
            string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);

            string[] candidates = new[]
            {
                Path.Combine(pf86, "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(pf, "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(pf, "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(pf86, "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(local, "Google", "Chrome", "Application", "chrome.exe")
            };

            foreach (string path in candidates)
            {
                if (!string.IsNullOrEmpty(path) && File.Exists(path))
                {
                    return path;
                }
            }
            return null;
        }

        private static bool WaitForServer(int port, int timeoutMs)
        {
            int attempts = timeoutMs / 150;
            for (int i = 0; i < attempts; i++)
            {
                if (IsPortOpen("::1", port) || IsPortOpen("127.0.0.1", port))
                {
                    return true;
                }
                Thread.Sleep(150);
            }
            return false;
        }

        private static bool IsPortOpen(string host, int port)
        {
            try
            {
                AddressFamily family = host.Contains(":")
                    ? AddressFamily.InterNetworkV6
                    : AddressFamily.InterNetwork;
                using (TcpClient client = new TcpClient(family))
                {
                    IAsyncResult res = client.BeginConnect(host, port, null, null);
                    bool success = res.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(150));
                    if (!success) return false;
                    client.EndConnect(res);
                    return true;
                }
            }
            catch
            {
                return false;
            }
        }
    }
}
