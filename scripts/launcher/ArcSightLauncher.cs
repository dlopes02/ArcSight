using System;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;
using System.Threading;

namespace ArcSightLauncher
{
    internal static class Program
    {
        private static Process _devProcess;

        private static int Main()
        {
            Console.Title = "ArcSight PRO — FPS Sensitivity & 3D Aim Lab";
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            Directory.SetCurrentDirectory(baseDir);

            Console.ForegroundColor = ConsoleColor.Cyan;
            Console.WriteLine("=======================================================");
            Console.WriteLine("   ArcSight PRO — FPS Sensitivity & 3D Aim Arena");
            Console.WriteLine("=======================================================");
            Console.ResetColor();

            if (!File.Exists(Path.Combine(baseDir, "package.json")))
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine("[ERROR] package.json not found in: " + baseDir);
                Console.ResetColor();
                Console.WriteLine("Press any key to exit...");
                Console.ReadKey(true);
                return 1;
            }

            Console.WriteLine("[ArcSight] Starting API & WebGL 3D client...");
            Console.WriteLine("[ArcSight] Browser will open automatically once http://localhost:5173 is ready.");
            Console.WriteLine("[ArcSight] Keep this window open while training.\n");

            Thread browserThread = new Thread(OpenBrowserWhenReady) { IsBackground = true };
            browserThread.Start();

            try
            {
                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = "cmd.exe",
                    Arguments = "/c npm.cmd run dev",
                    WorkingDirectory = baseDir,
                    UseShellExecute = false
                };

                _devProcess = Process.Start(psi);
                if (_devProcess == null)
                {
                    Console.WriteLine("[ERROR] Could not start npm.cmd run dev.");
                    Console.ReadKey(true);
                    return 1;
                }

                Console.CancelKeyPress += (s, e) =>
                {
                    try
                    {
                        if (_devProcess != null && !_devProcess.HasExited)
                        {
                            _devProcess.Kill();
                        }
                    }
                    catch { }
                };

                _devProcess.WaitForExit();
                if (_devProcess.ExitCode != 0)
                {
                    Console.ForegroundColor = ConsoleColor.Red;
                    Console.WriteLine("\n[ERROR] ArcSight exited with code " + _devProcess.ExitCode);
                    Console.ResetColor();
                    Console.WriteLine("Press any key to exit...");
                    Console.ReadKey(true);
                }
                return _devProcess.ExitCode;
            }
            catch (Exception ex)
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine("[ERROR] Failed to launch ArcSight: " + ex.Message);
                Console.WriteLine("Make sure Node.js >= 22.5.0 and npm are installed and on PATH.");
                Console.ResetColor();
                Console.WriteLine("Press any key to exit...");
                Console.ReadKey(true);
                return 1;
            }
        }

        private static void OpenBrowserWhenReady()
        {
            for (int i = 0; i < 40; i++)
            {
                Thread.Sleep(500);
                if (IsPortOpen("::1", 5173) || IsPortOpen("127.0.0.1", 5173))
                {
                    try
                    {
                        Console.WriteLine("[ArcSight] Opening http://localhost:5173 ...");
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = "cmd.exe",
                            Arguments = "/c start \"\" \"http://localhost:5173\"",
                            CreateNoWindow = true,
                            UseShellExecute = false
                        });
                    }
                    catch { }
                    return;
                }
            }
        }

        private static bool IsPortOpen(string host, int port)
        {
            try
            {
                AddressFamily family = host.Contains(":") ? AddressFamily.InterNetworkV6 : AddressFamily.InterNetwork;
                using (TcpClient client = new TcpClient(family))
                {
                    IAsyncResult res = client.BeginConnect(host, port, null, null);
                    bool success = res.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(250));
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
