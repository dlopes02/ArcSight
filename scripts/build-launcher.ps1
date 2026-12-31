$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$assetsDir = Join-Path $root 'assets'
if (-not (Test-Path $assetsDir)) {
  New-Item -ItemType Directory -Path $assetsDir | Out-Null
}

function New-ArcSightBitmap([int]$size) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

  $margin = [float][Math]::Max(1, [int]($size * 0.04))
  $boxSize = [float]($size - (2 * $margin))
  $radius = [float][Math]::Max(3, $boxSize * 0.24)
  $diam = [float]($radius * 2)

  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddArc($margin, $margin, $diam, $diam, 180, 90)
  $path.AddArc($margin + $boxSize - $diam, $margin, $diam, $diam, 270, 90)
  $path.AddArc($margin + $boxSize - $diam, $margin + $boxSize - $diam, $diam, $diam, 0, 90)
  $path.AddArc($margin, $margin + $boxSize - $diam, $diam, $diam, 90, 90)
  $path.CloseFigure()

  $raspberry = [System.Drawing.Color]::FromArgb(255, 220, 19, 108)
  $raspberryDark = [System.Drawing.Color]::FromArgb(255, 176, 15, 87)
  $gradRect = New-Object System.Drawing.RectangleF(0, 0, [float]$size, [float]$size)
  $gradBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($gradRect, $raspberry, $raspberryDark, 45.0)
  $g.FillPath($gradBrush, $path)

  $mark = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)
  $penW = [float][Math]::Max(1.5, $size * 0.065)
  $crossPen = New-Object System.Drawing.Pen($mark, $penW)
  $crossPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $crossPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

  $ringPad = [float]($size * 0.25)
  $ringSize = [float]($size - (2 * $ringPad))
  $g.DrawEllipse($crossPen, $ringPad, $ringPad, $ringSize, $ringSize)

  $mid = [float]($size / 2.0)
  $g.DrawLine($crossPen, $mid, [float]($size * 0.19), $mid, [float]($size * 0.33))
  $g.DrawLine($crossPen, $mid, [float]($size * 0.67), $mid, [float]($size * 0.81))
  $g.DrawLine($crossPen, [float]($size * 0.19), $mid, [float]($size * 0.33), $mid)
  $g.DrawLine($crossPen, [float]($size * 0.67), $mid, [float]($size * 0.81), $mid)

  $path.Dispose()
  $gradBrush.Dispose()
  $crossPen.Dispose()
  $g.Dispose()
  return $bmp
}

$sizes = @(16, 32, 48, 256)
$pngBuffers = @()
foreach ($s in $sizes) {
  $bmp = New-ArcSightBitmap $s
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  $pngBuffers += ,($ms.ToArray())
  $ms.Dispose()
  $bmp.Dispose()
}

$icoPath = Join-Path $assetsDir 'arcsight.ico'
$fs = [System.IO.File]::Create($icoPath)
$bw = New-Object System.IO.BinaryWriter($fs)

# ICO header: reserved(2)=0, type(2)=1, count(2)
$bw.Write([uint16]0)
$bw.Write([uint16]1)
$bw.Write([uint16]$sizes.Count)

$offset = 6 + 16 * $sizes.Count
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $s = $sizes[$i]
  $bytes = $pngBuffers[$i]
  $wByte = if ($s -ge 256) { [byte]0 } else { [byte]$s }
  $bw.Write($wByte)
  $bw.Write($wByte)
  $bw.Write([byte]0)
  $bw.Write([byte]0)
  $bw.Write([uint16]1)
  $bw.Write([uint16]32)
  $bw.Write([uint32]$bytes.Length)
  $bw.Write([uint32]$offset)
  $offset += $bytes.Length
}

foreach ($bytes in $pngBuffers) {
  $bw.Write($bytes)
}

$bw.Dispose()
$fs.Dispose()

$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$csFile = Join-Path $root 'scripts\launcher\ArcSightLauncher.cs'
$exeOut = Join-Path $root 'ArcSight.exe'

& $csc /nologo /target:winexe /optimize+ /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/win32icon:$icoPath" "/out:$exeOut" $csFile
if ($LASTEXITCODE -ne 0) {
  throw "csc.exe failed with exit code $LASTEXITCODE"
}

Write-Host "Built $icoPath and $exeOut successfully."
