param(
  [string]$Action = "list",
  [int]$X = 0,
  [int]$Y = 0,
  [string]$Out = "",
  [string]$TitleLike = "promo-video",
  [int]$Key = 0,
  [string]$Keys = "",
  [string]$Chain = ""
)
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class UiWin {
  public delegate bool EnumProc(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr p);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowTextW(IntPtr h, StringBuilder sb, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);
  [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
  public static bool Focus(IntPtr h) {
    IntPtr fg = GetForegroundWindow();
    uint pid; uint fgT = GetWindowThreadProcessId(fg, out pid);
    uint cur = GetCurrentThreadId();
    AttachThreadInput(cur, fgT, true);
    ShowWindow(h, 6);
    ShowWindow(h, 3);
    BringWindowToTop(h);
    bool ok = SetForegroundWindow(h);
    AttachThreadInput(cur, fgT, false);
    return ok;
  }
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
  public static IntPtr Find(string like) {
    IntPtr found = IntPtr.Zero;
    EnumWindows(delegate(IntPtr h, IntPtr p) {
      if (!IsWindowVisible(h)) return true;
      var sb = new StringBuilder(1024); GetWindowTextW(h, sb, 1024);
      string t = sb.ToString();
      if (t.Contains(like)) { found = h; return false; }
      return true;
    }, IntPtr.Zero);
    return found;
  }
  public static string ListAll() {
    var sbAll = new StringBuilder();
    EnumWindows(delegate(IntPtr h, IntPtr p) {
      if (!IsWindowVisible(h)) return true;
      var sb = new StringBuilder(512); GetWindowTextW(h, sb, 512);
      string t = sb.ToString();
      if (t.Length > 0) {
        RECT r; GetWindowRect(h, out r);
        sbAll.AppendLine(h + " | " + r.L + "," + r.T + "," + r.R + "," + r.B + " | " + t);
      }
      return true;
    }, IntPtr.Zero);
    return sbAll.ToString();
  }
  public static void Click(int x, int y, int dbl) {
    SetCursorPos(x, y);
    System.Threading.Thread.Sleep(120);
    mouse_event(2, 0, 0, 0, UIntPtr.Zero);
    mouse_event(4, 0, 0, 0, UIntPtr.Zero);
    if (dbl == 1) { System.Threading.Thread.Sleep(80); mouse_event(2,0,0,0,UIntPtr.Zero); mouse_event(4,0,0,0,UIntPtr.Zero); }
  }
}
"@ -ReferencedAssemblies System.Drawing, System.Windows.Forms

$h = [UiWin]::Find($TitleLike)
if ($Action -eq "list") {
  Write-Output ([UiWin]::ListAll())
  exit 0
}
if ($h -eq [IntPtr]::Zero) { Write-Output "WINDOW_NOT_FOUND"; exit 1 }
$r = New-Object UiWin+RECT
[void][UiWin]::GetWindowRect($h, [ref]$r)
Write-Output ("WIN " + $h + " " + $r.L + "," + $r.T + "," + $r.R + "," + $r.B)
if ($Action -eq "activate") {
  $ok = [UiWin]::Focus($h)
  Start-Sleep -Milliseconds 600
  Write-Output ("ACTIVATED " + $ok + " FG=" + [UiWin]::GetForegroundWindow())
  exit 0
}
if ($Action -eq "click" -or $Action -eq "dblclick") {
  [void][UiWin]::Focus($h)
  Start-Sleep -Milliseconds 350
  [UiWin]::Click($r.L + $X, $r.T + $Y, $(if ($Action -eq "dblclick") { 1 } else { 0 }))
  Write-Output ("CLICKED " + ($r.L + $X) + "," + ($r.T + $Y))
  exit 0
}
if ($Action -eq "key") {
  [void][UiWin]::ShowWindow($h, 3)
  [void][UiWin]::SetForegroundWindow($h)
  Start-Sleep -Milliseconds 300
  [System.Windows.Forms.SendKeys]::SendWait([string][char]$Key)
  Write-Output "KEY_SENT"
  exit 0
}
if ($Action -eq "keys") {
  [void][UiWin]::Focus($h)
  Start-Sleep -Milliseconds 250
  [System.Windows.Forms.SendKeys]::SendWait($Keys)
  Write-Output ("KEYS_SENT " + $Keys)
  exit 0
}
if ($Action -eq "chain") {
  # "x,y[,dbl];x,y[,dbl];..." — focus ONCE, then click each point without re-focusing
  [void][UiWin]::Focus($h)
  Start-Sleep -Milliseconds 300
  foreach ($seg in ($Chain -split ';')) {
    if ($seg.Trim().Length -eq 0) { continue }
    $p = $seg -split ','
    $cx = [int]$p[0]; $cy = [int]$p[1]
    $dbl = if ($p.Length -gt 2 -and $p[2] -eq '1') { 1 } else { 0 }
    [UiWin]::Click($r.L + $cx, $r.T + $cy, $dbl)
    Write-Output ("CLICK " + ($r.L + $cx) + "," + ($r.T + $cy))
    Start-Sleep -Milliseconds 420
  }
  exit 0
}
if ($Action -eq "screen") {
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bmp = New-Object System.Drawing.Bitmap($b.Width, $b.Height)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen($b.Left, $b.Top, 0, 0, $bmp.Size)
  $g.Dispose()
  $bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Output ("SCREEN " + $b.Width + "x" + $b.Height + " -> " + $Out)
  exit 0
}
if ($Action -eq "win") {
  [void][UiWin]::ShowWindow($h, 3)
  [void][UiWin]::SetForegroundWindow($h)
  Start-Sleep -Milliseconds 400
  $bmp = New-Object System.Drawing.Bitmap(($r.R - $r.L), ($r.B - $r.T))
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen($r.L, $r.T, 0, 0, $bmp.Size)
  $g.Dispose()
  $bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Output ("WINCAP -> " + $Out)
  exit 0
}
