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
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half

  # Gaming mouse with a crosshair, on a tile with one cut corner (same geometry as favicon.svg)
  $tile = @(, @('#0a1130', @(0, 0, 50, 0, 64, 14, 64, 64, 0, 64)))
  if ($size -le 20) {
    # Simplified mark on the 16 px pixel grid, 64-unit space
    $scale = 1.0
    $shift = 0.0
    $mark = @(
      @('#ff9a4a', @(24, 4, 28, 4, 28, 24, 16, 24, 16, 12)),
      @('#d9691d', @(36, 4, 40, 4, 48, 12, 48, 24, 36, 24)),
      @('#ffffff', @(28, 8, 36, 8, 36, 20, 28, 20)),
      @('#d9691d', @(16, 28, 48, 28, 48, 48, 36, 60, 28, 60, 16, 48)),
      @('#ffffff', @(28, 32, 36, 32, 36, 56, 28, 56)),
      @('#ffffff', @(20, 40, 44, 40, 44, 48, 20, 48)),
      @('#0a1130', @(28, 40, 36, 40, 36, 48, 28, 48))
    )
  }
  else {
    # Full mark, 128-unit space
    $scale = 0.46
    $shift = 2.56
    $mark = @(
      @('#ff9a4a', @(42, 8, 61, 4, 61, 52, 30, 56, 28, 28)),
      @('#d9691d', @(86, 8, 67, 4, 67, 52, 98, 56, 100, 28)),
      @('#ffc997', @(42, 8, 52, 6, 38, 55, 30, 56, 28, 28)),
      @('#d9691d', @(30, 61, 64, 57, 64, 124, 42, 116, 28, 92)),
      @('#93400f', @(98, 61, 64, 57, 64, 124, 86, 116, 100, 92)),
      @('#ffffff', @(60, 14, 68, 14, 68, 38, 60, 38)),
      @('#4a72ee', @(60, 20, 68, 20, 68, 23, 60, 23)),
      @('#4a72ee', @(60, 27, 68, 27, 68, 30, 60, 30)),
      @('#c9d4fa', @(22, 46, 26, 44, 26, 62, 22, 64)),
      @('#c9d4fa', @(22, 68, 26, 66, 26, 82, 22, 80)),
      @('#0a1130', @(86, 96, 73, 109, 55, 109, 42, 96, 42, 78, 55, 65, 73, 65, 86, 78)),
      @('#ffffff', @(79.7, 93.5, 70.5, 102.7, 57.5, 102.7, 48.3, 93.5, 48.3, 80.5, 57.5, 71.3, 70.5, 71.3, 79.7, 80.5)),
      @('#0a1130', @(76, 92, 69, 99, 59, 99, 52, 92, 52, 82, 59, 75, 69, 75, 76, 82)),
      @('#ffffff', @(62, 65, 66, 65, 66, 75, 62, 75)),
      @('#ffffff', @(62, 99, 66, 99, 66, 109, 62, 109)),
      @('#ffffff', @(42, 85, 52, 85, 52, 89, 42, 89)),
      @('#ffffff', @(76, 85, 86, 85, 86, 89, 76, 89)),
      @('#ff9a4a', @(68.6, 88.9, 65.9, 91.6, 62.1, 91.6, 59.4, 88.9, 59.4, 85.1, 62.1, 82.4, 65.9, 82.4, 68.6, 85.1))
    )
  }

  function Add-Shapes($shapes, [double]$k, [double]$offset) {
    foreach ($shape in $shapes) {
      $xy = $shape[1]
      $points = for ($i = 0; $i -lt $xy.Count; $i += 2) {
        New-Object System.Drawing.PointF([float](($xy[$i] * $k + $offset) * $size / 64.0), [float](($xy[$i + 1] * $k + $offset) * $size / 64.0))
      }
      $brush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($shape[0]))
      $g.FillPolygon($brush, [System.Drawing.PointF[]]$points)
      $brush.Dispose()
    }
  }
  Add-Shapes $tile 1.0 0.0
  Add-Shapes $mark $scale $shift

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
$sessionFile = Join-Path $root 'scripts\launcher\AppSession.cs'
$exeOut = Join-Path $root 'ArcSight.exe'

& $csc /nologo /target:winexe /optimize+ /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/win32icon:$icoPath" "/out:$exeOut" $csFile $sessionFile
if ($LASTEXITCODE -ne 0) {
  throw "csc.exe failed with exit code $LASTEXITCODE"
}

Write-Host "Built $icoPath and $exeOut successfully."
