"""Render tools/icon.html to the PNG app icons in docs/icons (Windows: headless Edge + System.Drawing)."""
import os
import shutil
import subprocess
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDGE_PATHS = [
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
]


def edge():
    for p in EDGE_PATHS:
        if os.path.exists(p):
            return p
    raise SystemExit('msedge.exe not found')


def shot(query, out):
    """Screenshot the icon page at 512x512 (headless Edge has a minimum window size, so no smaller)."""
    url = 'file:///' + os.path.join(ROOT, 'tools', 'icon.html').replace('\\', '/') + query
    prof = tempfile.mkdtemp(prefix='icon-prof-')
    try:
        subprocess.run([edge(), '--headless', '--disable-gpu', '--no-first-run', '--hide-scrollbars',
                        '--user-data-dir=' + prof, '--force-device-scale-factor=1',
                        '--default-background-color=00000000',
                        '--window-size=512,512', '--screenshot=' + out, url],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
    finally:
        shutil.rmtree(prof, ignore_errors=True)
    print(out, os.path.getsize(out), 'bytes')


def shrink(src, size, out):
    """High-quality downscale with .NET System.Drawing (ships with Windows PowerShell)."""
    ps = (
        "Add-Type -AssemblyName System.Drawing;"
        "$s = [System.Drawing.Image]::FromFile($args[0]);"
        "$b = New-Object System.Drawing.Bitmap $args[2], $args[2];"
        "$g = [System.Drawing.Graphics]::FromImage($b);"
        "$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic;"
        "$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality;"
        "$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality;"
        "$g.DrawImage($s, 0, 0, $args[2], $args[2]);"
        "$b.Save($args[1], [System.Drawing.Imaging.ImageFormat]::Png);"
        "$g.Dispose(); $b.Dispose(); $s.Dispose()"
    )
    subprocess.run(['powershell', '-NoProfile', '-NonInteractive', '-Command',
                    '& {' + ps + '}', src, out, str(size)], check=True)
    print(out, os.path.getsize(out), 'bytes')


icons = os.path.join(ROOT, 'docs', 'icons')
os.makedirs(icons, exist_ok=True)
big = os.path.join(icons, 'icon-512.png')
shot('', big)
shot('?mask', os.path.join(icons, 'icon-maskable-512.png'))
shrink(big, 192, os.path.join(icons, 'icon-192.png'))
