using System;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace ArcSightLauncher
{
    internal static class Program
    {
        private const int ServerPort = 3001;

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

            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            Directory.SetCurrentDirectory(baseDir);

            string serverEntry = Path.Combine(baseDir, "server", "dist", "index.js");
            string clientIndex = Path.Combine(baseDir, "client", "dist", "index.html");
            string serverModules = Path.Combine(baseDir, "server", "node_modules");
            string clientModules = Path.Combine(baseDir, "client", "node_modules");

            if (!IsNodeAvailable())
            {
                MessageBox.Show(
                    L("Node.js (>= 22.5.0) is required to run ArcSight.\n\nInstall it from https://nodejs.org/ and try again.", "O ArcSight precisa do Node.js (>= 22.5.0).\n\nInstala-o em https://nodejs.org/ e tenta outra vez."),
                    "ArcSight",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return 1;
            }

            bool needsInstall = !Directory.Exists(serverModules) || !Directory.Exists(clientModules);
            bool needsBuild = !File.Exists(serverEntry) || !File.Exists(clientIndex);

            if (needsInstall || needsBuild)
            {
                string setupError;
                if (!RunFirstTimeSetup(baseDir, needsInstall, needsBuild, out setupError))
                {
                    MessageBox.Show(
                        L("ArcSight first-time setup failed.\n\n", "A primeira configuração do ArcSight falhou.\n\n") + setupError,
                        "ArcSight",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return 1;
                }
            }

            if (!File.Exists(serverEntry) || !File.Exists(clientIndex))
            {
                MessageBox.Show(
                    L("ArcSight production build not found.\nPlease run 'npm run build' in:\n", "Falta a versão compilada do ArcSight.\nCorre 'npm run build' em:\n") + baseDir,
                    "ArcSight",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return 1;
            }

            Process serverProcess = null;
            try
            {
                bool alreadyRunning = IsPortOpen("::1", ServerPort) || IsPortOpen("127.0.0.1", ServerPort);

                if (!alreadyRunning)
                {
                    ProcessStartInfo serverPsi = new ProcessStartInfo
                    {
                        FileName = "node",
                        Arguments = "\"" + serverEntry + "\"",
                        WorkingDirectory = baseDir,
                        CreateNoWindow = true,
                        UseShellExecute = false,
                        WindowStyle = ProcessWindowStyle.Hidden
                    };
                    serverPsi.EnvironmentVariables["PORT"] = ServerPort.ToString();

                    serverProcess = Process.Start(serverPsi);
                    if (serverProcess == null)
                    {
                        MessageBox.Show(
                            L("Failed to start ArcSight local engine (Node.js).", "Não foi possível iniciar o servidor local do ArcSight (Node.js)."),
                            "ArcSight",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        return 1;
                    }

                    if (!WaitForServer(15000))
                    {
                        MessageBox.Show(
                            L("ArcSight local server did not respond on port ", "O servidor local do ArcSight não respondeu na porta ") + ServerPort + ".",
                            "ArcSight",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        return 1;
                    }
                }

                string appUrl = "http://localhost:" + ServerPort;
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

                string profileDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "ArcSight",
                    "AppProfile"
                );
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
                    L("Failed to launch ArcSight:\n", "Não foi possível abrir o ArcSight:\n") + ex.Message + L("\n\nMake sure Node.js >= 22.5.0 is installed.", "\n\nConfirma que tens o Node.js >= 22.5.0 instalado."),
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

        private static bool IsNodeAvailable()
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = "node",
                    Arguments = "-v",
                    CreateNoWindow = true,
                    UseShellExecute = false,
                    WindowStyle = ProcessWindowStyle.Hidden
                };
                using (Process p = Process.Start(psi))
                {
                    if (p == null) return false;
                    p.WaitForExit(5000);
                    return p.ExitCode == 0;
                }
            }
            catch (Win32Exception)
            {
                return false;
            }
            catch
            {
                return false;
            }
        }

        private static bool RunFirstTimeSetup(string baseDir, bool needsInstall, bool needsBuild, out string errorMessage)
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
                    Text = L("First-time setup: Preparing ArcSight...", "Primeira utilização: a preparar o ArcSight..."),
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
                        try
                        {
                            if (needsInstall)
                            {
                                UpdateLabel(form, statusLabel, L("First-time setup: Installing dependencies (npm run install:all)...", "Primeira utilização: a instalar dependências (npm run install:all)..."));
                                string installErr;
                                if (!RunCmdNpm(baseDir, "npm run install:all", out installErr))
                                {
                                    err = installErr;
                                    return;
                                }
                            }

                            if (needsBuild || !File.Exists(Path.Combine(baseDir, "server", "dist", "index.js")) || !File.Exists(Path.Combine(baseDir, "client", "dist", "index.html")))
                            {
                                UpdateLabel(form, statusLabel, L("First-time setup: Building ArcSight (npm run build)...", "Primeira utilização: a compilar o ArcSight (npm run build)..."));
                                string buildErr;
                                if (!RunCmdNpm(baseDir, "npm run build", out buildErr))
                                {
                                    err = buildErr;
                                    return;
                                }
                            }

                            ok = true;
                        }
                        catch (Exception ex)
                        {
                            err = ex.Message;
                        }
                        finally
                        {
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

        private static void UpdateLabel(Form form, Label label, string text)
        {
            try
            {
                if (form.IsDisposed) return;
                form.BeginInvoke((Action)(() =>
                {
                    if (!label.IsDisposed) label.Text = text;
                }));
            }
            catch { }
        }

        private static bool RunCmdNpm(string baseDir, string command, out string errorOutput)
        {
            StringBuilder output = new StringBuilder();
            object sync = new object();

            ProcessStartInfo psi = new ProcessStartInfo
            {
                FileName = "cmd.exe",
                Arguments = "/c " + command,
                WorkingDirectory = baseDir,
                CreateNoWindow = true,
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                WindowStyle = ProcessWindowStyle.Hidden
            };

            using (Process proc = new Process { StartInfo = psi })
            {
                proc.OutputDataReceived += (s, e) =>
                {
                    if (e.Data != null)
                    {
                        lock (sync) { output.AppendLine(e.Data); }
                    }
                };
                proc.ErrorDataReceived += (s, e) =>
                {
                    if (e.Data != null)
                    {
                        lock (sync) { output.AppendLine(e.Data); }
                    }
                };

                if (!proc.Start())
                {
                    errorOutput = "Failed to start: " + command;
                    return false;
                }

                proc.BeginOutputReadLine();
                proc.BeginErrorReadLine();
                proc.WaitForExit();

                if (proc.ExitCode == 0)
                {
                    errorOutput = string.Empty;
                    return true;
                }

                string fullLog;
                lock (sync) { fullLog = output.ToString().Trim(); }
                if (fullLog.Length > 900)
                {
                    fullLog = "..." + fullLog.Substring(fullLog.Length - 900);
                }
                errorOutput = string.Format("Command '{0}' exited with code {1}.\n\n{2}", command, proc.ExitCode, fullLog);
                return false;
            }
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

        private static bool WaitForServer(int timeoutMs)
        {
            int attempts = timeoutMs / 150;
            for (int i = 0; i < attempts; i++)
            {
                if (IsPortOpen("::1", ServerPort) || IsPortOpen("127.0.0.1", ServerPort))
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
