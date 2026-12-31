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

  # Split target on a tile with one cut corner (same 64-unit geometry as favicon.svg)
  $u = [float]($size / 64.0)
  $orange = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 154, 74))
  $mark = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 36, 18, 3))
  $white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  # Larger centre at 16 px so it stays visible
  $a = if ($size -le 16) { 24 } else { 26 }
  $b = 64 - $a
  $shapes = @(
    @($orange, @(0, 0, 48, 0, 64, 16, 64, 64, 0, 64)),
    @($mark, @(24, 8, 8, 8, 8, 48, 24, 48, 24, 40, 16, 40, 16, 16, 24, 16)),
    @($mark, @(40, 56, 56, 56, 56, 16, 40, 16, 40, 24, 48, 24, 48, 48, 40, 48)),
    @($white, @($a, $a, $b, $a, $b, $b, $a, $b))
  )
  foreach ($shape in $shapes) {
    $xy = $shape[1]
    $points = for ($k = 0; $k -lt $xy.Count; $k += 2) {
      New-Object System.Drawing.PointF([float]($xy[$k] * $u), [float]($xy[$k + 1] * $u))
    }
    $g.FillPolygon($shape[0], [System.Drawing.PointF[]]$points)
  }

  $orange.Dispose()
  $mark.Dispose()
  $white.Dispose()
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
