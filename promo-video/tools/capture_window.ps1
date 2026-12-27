param(
  [string]$TitleLike = "*Biomimetic_Butterfly v7*",
  [string]$Out = "E:\work\Biomimetic_Butterfly\promo-video\public\gui\client_window.png"
)
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
using System.Drawing;
public class WinCap {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowTextW(IntPtr hWnd, StringBuilder sb, int max);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdc, uint flags);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
  public static IntPtr Find(string like, string exeName) {
    IntPtr found = IntPtr.Zero;
    EnumWindows(delegate(IntPtr h, IntPtr p) {
      if (!IsWindowVisible(h)) return true;
      var sb = new StringBuilder(512); GetWindowTextW(h, sb, 512);
      string t = sb.ToString();
      if (!t.Contains(like)) return true;
      uint pid; GetWindowThreadProcessId(h, out pid);
      try {
        var pr = System.Diagnostics.Process.GetProcessById((int)pid);
        if (pr.ProcessName.ToLower().Contains(exeName.ToLower())) { found = h; return false; }
      } catch {}
      return true;
    }, IntPtr.Zero);
    return found;
  }
  public static string Capture(IntPtr h, string outPath) {
    RECT r; GetWindowRect(h, out r);
    int w = r.Right - r.Left, hh = r.Bottom - r.Top;
    if (w <= 0 || hh <= 0) return "bad rect";
    using (var bmp = new Bitmap(w, hh)) {
      using (var g = Graphics.FromImage(bmp)) {
        IntPtr hdc = g.GetHdc();
        bool ok = PrintWindow(h, hdc, 2);
        g.ReleaseHdc(hdc);
        if (!ok) return "PrintWindow failed";
      }
      bmp.Save(outPath, System.Drawing.Imaging.ImageFormat.Png);
    }
    return w + "x" + hh;
  }
}
"@ -ReferencedAssemblies System.Drawing
$h = [WinCap]::Find("Biomimetic_Butterfly v7", "lceda-pro")
if ($h -eq [IntPtr]::Zero) { Write-Output "NOT_FOUND"; exit 1 }
$r = [WinCap]::Capture($h, $Out)
Write-Output ("HWND=" + $h + " SIZE=" + $r + " OUT=" + $Out)
