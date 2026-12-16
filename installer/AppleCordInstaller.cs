// AppleCord Installer - small Windows app to install, update and uninstall AppleCord.
// Compiled in GitHub Actions with the .NET Framework compiler (csc.exe), so it runs on
// any Windows 10/11 without installing anything. Written in C# 5 on purpose.

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Linq;
using System.Net;
using System.Text;
using System.Threading;
using System.Windows.Forms;

[assembly: System.Reflection.AssemblyTitle("AppleCord Installer")]
[assembly: System.Reflection.AssemblyProduct("AppleCord")]
[assembly: System.Reflection.AssemblyDescription("Installs AppleCord, an Apple-style Discord mod based on Vencord")]
[assembly: System.Reflection.AssemblyCompany("OnlyAndOneJosh")]
[assembly: System.Reflection.AssemblyCopyright("Copyright (c) 2026 OnlyAndOneJosh - GPL-3.0 - github.com/OnlyAndOneJosh/AppleCord")]
[assembly: System.Reflection.AssemblyVersion("1.0.0.0")]
[assembly: System.Reflection.AssemblyFileVersion("1.0.0.0")]
[assembly: System.Reflection.AssemblyInformationalVersion("1.0.0")]

namespace AppleCord
{
    class DiscordInstall
    {
        public string Name;
        public string Resources;
        public bool Installed;
        public override string ToString() { return Name; }
    }

    static class Core
    {
        public const string Repo = "OnlyAndOneJosh/AppleCord";
        public static readonly string ReleaseUrl = "https://github.com/" + Repo + "/releases/download/build/";
        public static readonly string[] Files = { "patcher.js", "preload.js", "renderer.js", "renderer.css" };
        public static readonly string[] Flavors = { "Discord", "DiscordPTB", "DiscordCanary" };

        public static string DistDir
        {
            get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "AppleCord", "dist"); }
        }

        static Version ParseVersion(string folder)
        {
            Version v;
            return Version.TryParse(folder.Substring(4), out v) ? v : new Version(0, 0);
        }

        public static List<DiscordInstall> FindDiscord()
        {
            var list = new List<DiscordInstall>();
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            foreach (string flavor in Flavors)
            {
                string baseDir = Path.Combine(local, flavor);
                if (!Directory.Exists(baseDir)) continue;
                var app = Directory.GetDirectories(baseDir, "app-*")
                    .OrderByDescending(d => ParseVersion(Path.GetFileName(d)))
                    .FirstOrDefault();
                if (app == null) continue;
                string res = Path.Combine(app, "resources");
                if (!Directory.Exists(res)) continue;
                list.Add(new DiscordInstall
                {
                    Name = flavor == "Discord" ? "Discord" : flavor.Replace("Discord", "Discord "),
                    Resources = res,
                    Installed = File.Exists(Path.Combine(res, "_app.asar"))
                });
            }
            return list;
        }

        public static void CloseDiscord()
        {
            foreach (string flavor in Flavors)
                foreach (var p in Process.GetProcessesByName(flavor))
                {
                    try { p.Kill(); p.WaitForExit(5000); } catch { }
                }
            Thread.Sleep(1500);
        }

        public static void RemoveInjection(string resources)
        {
            string orig = Path.Combine(resources, "_app.asar");
            string asar = Path.Combine(resources, "app.asar");
            if (File.Exists(orig))
            {
                if (File.Exists(asar)) File.Delete(asar);
                File.Move(orig, asar);
            }
            string appDir = Path.Combine(resources, "app");
            if (Directory.Exists(appDir)) Directory.Delete(appDir, true);
        }

        // A tiny app.asar that loads AppleCord's patcher.js (same idea as Vencord's installer)
        public static void WriteStubAsar(string path, string patcherPath)
        {
            var utf8 = new UTF8Encoding(false);
            byte[] index = utf8.GetBytes("require(\"" + patcherPath.Replace("\\", "\\\\") + "\");");
            byte[] pkg = utf8.GetBytes("{ \"name\": \"discord\", \"main\": \"index.js\" }");
            string json = "{\"files\":{\"index.js\":{\"size\":" + index.Length + ",\"offset\":\"0\"},\"package.json\":{\"size\":"
                + pkg.Length + ",\"offset\":\"" + index.Length + "\"}}}";
            byte[] jsonBytes = utf8.GetBytes(json);
            int padded = (jsonBytes.Length + 3) / 4 * 4;
            int payloadSize = 4 + padded;
            int headerSize = 4 + payloadSize;

            using (var fs = new FileStream(path, FileMode.Create))
            using (var bw = new BinaryWriter(fs))
            {
                bw.Write((uint)4);
                bw.Write((uint)headerSize);
                bw.Write((uint)payloadSize);
                bw.Write((uint)jsonBytes.Length);
                bw.Write(jsonBytes);
                for (int i = jsonBytes.Length; i < padded; i++) bw.Write((byte)0);
                bw.Write(index);
                bw.Write(pkg);
            }
        }

        public static void Download(Action<string> log)
        {
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; // TLS 1.2
            Directory.CreateDirectory(DistDir);
            using (var wc = new WebClient())
            {
                wc.Headers.Add("User-Agent", "AppleCord-Installer");
                foreach (string f in Files)
                {
                    log("Downloading " + f + "...");
                    string tmp = Path.Combine(DistDir, f + ".tmp");
                    wc.DownloadFile(ReleaseUrl + f, tmp);
                    string dest = Path.Combine(DistDir, f);
                    if (File.Exists(dest)) File.Delete(dest);
                    File.Move(tmp, dest);
                }
            }
        }

        public static void Install(List<DiscordInstall> targets, Action<string> log)
        {
            Download(log);
            log("Closing Discord...");
            CloseDiscord();
            string patcher = Path.Combine(DistDir, "patcher.js");
            foreach (var t in targets)
            {
                log("Installing into " + t.Name + "...");
                RemoveInjection(t.Resources);
                string asar = Path.Combine(t.Resources, "app.asar");
                File.Move(asar, Path.Combine(t.Resources, "_app.asar"));
                WriteStubAsar(asar, patcher);
            }
        }

        public static void Uninstall(List<DiscordInstall> targets, Action<string> log)
        {
            log("Closing Discord...");
            CloseDiscord();
            foreach (var t in targets)
            {
                log("Removing AppleCord from " + t.Name + "...");
                RemoveInjection(t.Resources);
            }
        }

        public static void StartDiscord(DiscordInstall t)
        {
            try
            {
                string baseDir = Path.GetDirectoryName(Path.GetDirectoryName(t.Resources));
                string update = Path.Combine(baseDir, "Update.exe");
                string exe = t.Name.Replace(" ", "") + ".exe";
                if (File.Exists(update)) Process.Start(update, "--processStart " + exe);
            }
            catch { }
        }
    }

    class PillButton : Button
    {
        public Color Fill;
        public Color FillHover;
        bool hover;

        public PillButton(string text, Color fill, Color fillHover)
        {
            Text = text;
            Fill = fill;
            FillHover = fillHover;
            FlatStyle = FlatStyle.Flat;
            FlatAppearance.BorderSize = 0;
            ForeColor = Color.White;
            Font = new Font("Segoe UI Semibold", 10.5f);
            Cursor = Cursors.Hand;
            Height = 42;
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint, true);
        }

        protected override void OnMouseEnter(EventArgs e) { hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { hover = false; Invalidate(); base.OnMouseLeave(e); }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.Clear(Parent != null ? Parent.BackColor : Color.Black);
            var r = new Rectangle(0, 0, Width - 1, Height - 1);
            int rad = Height - 1;
            using (var path = new GraphicsPath())
            {
                path.AddArc(r.X, r.Y, rad, rad, 90, 180);
                path.AddArc(r.Right - rad, r.Y, rad, rad, 270, 180);
                path.CloseFigure();
                Color c = Enabled ? (hover ? FillHover : Fill) : Color.FromArgb(60, 60, 64);
                using (var b = new SolidBrush(c)) g.FillPath(b, path);
            }
            TextRenderer.DrawText(g, Text, Font, r, Enabled ? ForeColor : Color.FromArgb(140, 140, 145),
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
        }
    }

    class MainForm : Form
    {
        Label status;
        Label found;
        PillButton installBtn, uninstallBtn;
        List<DiscordInstall> discords;

        static readonly Color Bg = Color.FromArgb(28, 28, 30);
        static readonly Color Blue = Color.FromArgb(10, 132, 255);
        static readonly Color BlueHover = Color.FromArgb(64, 156, 255);
        static readonly Color Grey = Color.FromArgb(58, 58, 60);
        static readonly Color GreyHover = Color.FromArgb(72, 72, 74);

        public MainForm()
        {
            Text = "AppleCord Installer";
            ClientSize = new Size(420, 360);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Bg;
            ForeColor = Color.White;
            Font = new Font("Segoe UI", 10f);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            var title = new Label
            {
                Text = "AppleCord",
                Font = new Font("Segoe UI Semibold", 26f),
                ForeColor = Color.White,
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Bounds = new Rectangle(0, 28, 420, 50)
            };
            var subtitle = new Label
            {
                Text = "Apple / macOS style Discord",
                ForeColor = Color.FromArgb(152, 152, 157),
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Bounds = new Rectangle(0, 78, 420, 24)
            };
            found = new Label
            {
                ForeColor = Color.FromArgb(200, 200, 205),
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Bounds = new Rectangle(20, 118, 380, 24)
            };

            installBtn = new PillButton("Install", Blue, BlueHover) { Bounds = new Rectangle(60, 160, 300, 42) };
            uninstallBtn = new PillButton("Uninstall", Grey, GreyHover) { Bounds = new Rectangle(60, 212, 300, 42) };

            status = new Label
            {
                ForeColor = Color.FromArgb(152, 152, 157),
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Bounds = new Rectangle(20, 262, 380, 40)
            };
            var credit = new LinkLabel
            {
                Text = "Based on Vencord  ·  github.com/" + Core.Repo,
                LinkColor = Color.FromArgb(100, 100, 105),
                ActiveLinkColor = Blue,
                Font = new Font("Segoe UI", 8.5f),
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Bounds = new Rectangle(0, 326, 420, 22)
            };
            credit.LinkClicked += delegate { Process.Start("https://github.com/" + Core.Repo); };

            var discord = new LinkLabel
            {
                Text = "Need help? Join the AppleCord Discord",
                LinkColor = Blue,
                ActiveLinkColor = BlueHover,
                Font = new Font("Segoe UI", 9f),
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Bounds = new Rectangle(0, 304, 420, 22)
            };
            discord.LinkClicked += delegate { Process.Start("https://discord.gg/V858sh8MnH"); };

            installBtn.Click += delegate { Run(true); };
            uninstallBtn.Click += delegate { Run(false); };

            Controls.AddRange(new Control[] { title, subtitle, found, installBtn, uninstallBtn, status, discord, credit });
            Refresh2();
        }

        void Refresh2()
        {
            discords = Core.FindDiscord();
            if (discords.Count == 0)
            {
                found.Text = "Discord was not found. Install Discord first.";
                installBtn.Enabled = false;
                uninstallBtn.Enabled = false;
                return;
            }
            bool any = discords.Any(d => d.Installed);
            found.Text = "Found: " + string.Join(", ", discords.Select(d => d.Name));
            installBtn.Text = any ? "Update / Repair" : "Install";
            installBtn.Enabled = true;
            uninstallBtn.Enabled = any;
            installBtn.Invalidate();
            uninstallBtn.Invalidate();
        }

        void Log(string msg)
        {
            if (InvokeRequired) { BeginInvoke(new Action<string>(Log), msg); return; }
            status.Text = msg;
        }

        void Run(bool install)
        {
            installBtn.Enabled = false;
            uninstallBtn.Enabled = false;
            var targets = discords;
            var t = new Thread(() =>
            {
                string error = null;
                try
                {
                    if (install) Core.Install(targets, Log);
                    else Core.Uninstall(targets, Log);
                }
                catch (Exception ex) { error = ex.Message; }

                BeginInvoke(new Action(() =>
                {
                    Refresh2();
                    if (error != null)
                    {
                        status.ForeColor = Color.FromArgb(255, 69, 58);
                        status.Text = "Something went wrong: " + error;
                        return;
                    }
                    status.ForeColor = Color.FromArgb(48, 209, 88);
                    status.Text = install
                        ? "Done! AppleCord is installed. Starting Discord..."
                        : "AppleCord was removed. Starting Discord...";
                    foreach (var d in targets.Take(1)) Core.StartDiscord(d);
                }));
            });
            t.IsBackground = true;
            t.Start();
        }
    }

    static class Program
    {
        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }
}
