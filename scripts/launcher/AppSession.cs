using System;
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Threading;

namespace ArcSightShared
{
    // Keeps the local server alive for as long as an ArcSight window exists. The browser process we
    // start can exit at once by handing its window to one that is still closing, so its exit alone
    // does not mean the window was closed. Shared by ArcSight.exe and ArcSight_Pro.exe.
    internal sealed class AppSession : IDisposable
    {
        private static readonly IntPtr HwndMessage = new IntPtr(-3);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern IntPtr FindWindowEx(IntPtr parent, IntPtr childAfter, string className, string windowName);

        // Held while a launcher picks a server and opens its window, and while one stops its server
        private readonly Mutex gate = new Mutex(false, "Local\\ArcSight.Launcher.Gate");
        private readonly string profileDir;
        private bool gateHeld;

        public AppSession(string profileDir)
        {
            this.profileDir = profileDir;
        }

        public void EnterGate()
        {
            try
            {
                gateHeld = gate.WaitOne(30000);
            }
            catch (AbandonedMutexException)
            {
                gateHeld = true;
            }
        }

        public void LeaveGate()
        {
            if (!gateHeld) return;
            gateHeld = false;
            gate.ReleaseMutex();
        }

        // Call inside the gate. Returns, still inside the gate, once every window is closed.
        public void OpenAndWaitUntilClosed(ProcessStartInfo browser)
        {
            using (Process process = Process.Start(browser))
            {
                if (process == null) return;

                // Wait for our own window, or for the hand-over to a browser that is already open
                Stopwatch opening = Stopwatch.StartNew();
                while (!process.HasExited && process.MainWindowHandle == IntPtr.Zero && opening.ElapsedMilliseconds < 15000)
                {
                    Thread.Sleep(50);
                    process.Refresh();
                }

                do
                {
                    LeaveGate();
                    process.WaitForExit();
                    while (IsProfileInUse()) Thread.Sleep(200);
                    EnterGate();
                }
                while (IsProfileInUse());
            }
        }

        // An open port is not enough: the window must only open once ArcSight itself answers
        public static bool WaitForServer(Process server, int port, int timeoutMs)
        {
            Stopwatch waiting = Stopwatch.StartNew();
            while (waiting.ElapsedMilliseconds < timeoutMs)
            {
                if (IsPortOpen(port) && IsArcSightHealthy(port)) return true;
                if (server.HasExited) return false;
                Thread.Sleep(100);
            }
            return false;
        }

        public static bool IsArcSightHealthy(int port)
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + "/api/health");
                req.Proxy = null;
                req.Timeout = 2000;
                req.ReadWriteTimeout = 2000;
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                using (System.IO.StreamReader reader = new System.IO.StreamReader(resp.GetResponseStream()))
                {
                    return resp.StatusCode == HttpStatusCode.OK && reader.ReadToEnd().Contains("arcsight-api");
                }
            }
            catch
            {
                return false;
            }
        }

        public static bool IsPortOpen(int port)
        {
            return CanConnect(IPAddress.Loopback, port) || CanConnect(IPAddress.IPv6Loopback, port);
        }

        private static bool CanConnect(IPAddress address, int port)
        {
            try
            {
                using (TcpClient client = new TcpClient(address.AddressFamily))
                {
                    IAsyncResult res = client.BeginConnect(address, port, null, null);
                    if (!res.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(150))) return false;
                    client.EndConnect(res);
                    return true;
                }
            }
            catch
            {
                return false;
            }
        }

        public static int FindFreeTcpPort()
        {
            TcpListener listener = new TcpListener(IPAddress.Loopback, 0);
            listener.Start();
            int port = ((IPEndPoint)listener.LocalEndpoint).Port;
            listener.Stop();
            return port;
        }

        public static void StopServer(Process server)
        {
            try
            {
                if (server != null && !server.HasExited)
                {
                    server.Kill();
                    server.WaitForExit(3000);
                }
            }
            catch { }
        }

        // Chromium owns a hidden message window named after its profile folder while it accepts new windows
        private bool IsProfileInUse()
        {
            return FindWindowEx(HwndMessage, IntPtr.Zero, "Chrome_MessageWindow", profileDir) != IntPtr.Zero;
        }

        public void Dispose()
        {
            LeaveGate();
            gate.Dispose();
        }
    }
}
