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

  $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 7, 11, 20))
  $g.FillRectangle($bgBrush, 0, 0, $size, $size)

  $pad = [int][Math]::Max(2, [int]($size * 0.14))
  $rectSize = [float]($size - (2 * $pad))
  $arcRect = New-Object System.Drawing.RectangleF([float]$pad, [float]$pad, $rectSize, $rectSize)
  $cyan = [System.Drawing.Color]::FromArgb(255, 0, 245, 212)
  $coral = [System.Drawing.Color]::FromArgb(255, 255, 70, 85)

  $penWidth = [Math]::Max(2.0, $size * 0.085)
  $arcPen = New-Object System.Drawing.Pen($cyan, $penWidth)
  $arcPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $arcPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $g.DrawArc($arcPen, $arcRect, 135, 270)

  $tickPen = New-Object System.Drawing.Pen($cyan, [Math]::Max(1.5, $size * 0.055))
  $tickPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $tickPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $mid = $size / 2.0
  $g.DrawLine($tickPen, $mid, [float]($size * 0.12), $mid, [float]($size * 0.28))
  $g.DrawLine($tickPen, [float]($size * 0.12), $mid, [float]($size * 0.28), $mid)
  $g.DrawLine($tickPen, [float]($size * 0.72), $mid, [float]($size * 0.88), $mid)

  $dotR = [Math]::Max(2.0, $size * 0.08)
  $coralBrush = New-Object System.Drawing.SolidBrush($coral)
  $g.FillEllipse($coralBrush, [float]($mid - $dotR), [float]($mid - $dotR), [float](2 * $dotR), [float](2 * $dotR))

  $bgBrush.Dispose()
  $arcPen.Dispose()
  $tickPen.Dispose()
  $coralBrush.Dispose()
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

& $csc /nologo /target:winexe /optimize+ /reference:System.Windows.Forms.dll "/win32icon:$icoPath" "/out:$exeOut" $csFile
if ($LASTEXITCODE -ne 0) {
  throw "csc.exe failed with exit code $LASTEXITCODE"
}

Write-Host "Built $icoPath and $exeOut successfully."
