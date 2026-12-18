using System;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

namespace ArcSightLauncher
{
    internal static class Program
    {
        private const int ServerPort = 3001;

        [STAThread]
        private static int Main()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            Directory.SetCurrentDirectory(baseDir);

            string serverEntry = Path.Combine(baseDir, "server", "dist", "index.js");
            string clientIndex = Path.Combine(baseDir, "client", "dist", "index.html");

            if (!File.Exists(serverEntry) || !File.Exists(clientIndex))
            {
                MessageBox.Show(
                    "ArcSight production build not found.\nPlease run 'npm run build' in:\n" + baseDir,
                    "ArcSight PRO",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return 1;
            }

            Process serverProcess = null;
            try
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
                        "Failed to start ArcSight local engine (Node.js).",
                        "ArcSight PRO",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return 1;
                }

                if (!WaitForServer(15000))
                {
                    MessageBox.Show(
                        "ArcSight local server did not respond on port " + ServerPort + ".",
                        "ArcSight PRO",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return 1;
                }

                string appUrl = "http://localhost:" + ServerPort;
                string browserExe = FindDesktopWebViewHost();
                if (browserExe == null)
                {
                    Process.Start(new ProcessStartInfo(appUrl) { UseShellExecute = true });
                    serverProcess.WaitForExit();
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
                        "--app={0} --user-data-dir=\"{1}\" --window-size=1440,900 --no-first-run --no-default-browser-check",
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
                    "Failed to launch ArcSight PRO:\n" + ex.Message + "\n\nMake sure Node.js >= 22.5.0 is installed.",
                    "ArcSight PRO",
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
