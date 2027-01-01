$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$serverEntry = Join-Path $root 'server\dist\index.js'
$clientIndex = Join-Path $root 'client\dist\index.html'
$icoPath = Join-Path $root 'assets\arcsight.ico'

if (-not (Test-Path $serverEntry) -or -not (Test-Path $clientIndex)) {
  Write-Host 'Production build not found; running npm.cmd run build...'
  & npm.cmd run build
  if ($LASTEXITCODE -ne 0) {
    throw "npm.cmd run build failed with exit code $LASTEXITCODE"
  }
}

if (-not (Test-Path $icoPath)) {
  Write-Host 'Icon not found; running scripts/build-launcher.ps1...'
  & powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'build-launcher.ps1')
  if ($LASTEXITCODE -ne 0) {
    throw "build-launcher.ps1 failed with exit code $LASTEXITCODE"
  }
}

$nodeCmd = Get-Command node -ErrorAction Stop
$nodeExe = $nodeCmd.Source

$stage = Join-Path $env:TEMP ('arcsight-standalone-' + [Guid]::NewGuid().ToString('N'))
$payloadZip = Join-Path $env:TEMP ('arcsight-payload-' + [Guid]::NewGuid().ToString('N') + '.zip')
$releaseDir = Join-Path $root 'release'
$outExe = Join-Path $releaseDir 'ArcSight_Pro.exe'

try {
  New-Item -ItemType Directory -Path (Join-Path $stage 'runtime') -Force | Out-Null
  New-Item -ItemType Directory -Path (Join-Path $stage 'server') -Force | Out-Null
  New-Item -ItemType Directory -Path (Join-Path $stage 'client') -Force | Out-Null

  Copy-Item -Path $nodeExe -Destination (Join-Path $stage 'runtime\node.exe') -Force
  Copy-Item -Path (Join-Path $root 'server\dist') -Destination (Join-Path $stage 'server\dist') -Recurse -Force
  Copy-Item -Path (Join-Path $root 'server\package.json') -Destination (Join-Path $stage 'server\package.json') -Force

  $serverLock = Join-Path $root 'server\package-lock.json'
  if (Test-Path $serverLock) {
    Copy-Item -Path $serverLock -Destination (Join-Path $stage 'server\package-lock.json') -Force
  }

  Write-Host 'Installing production-only server dependencies in staging...'
  Push-Location (Join-Path $stage 'server')
  try {
    & npm.cmd install --omit=dev --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) {
      throw "npm.cmd install --omit=dev failed with exit code $LASTEXITCODE"
    }
  }
  finally {
    Pop-Location
  }

  Copy-Item -Path (Join-Path $root 'client\dist') -Destination (Join-Path $stage 'client\dist') -Recurse -Force

  Write-Host 'Compressing standalone payload...'
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [System.IO.Compression.ZipFile]::CreateFromDirectory(
    $stage,
    $payloadZip,
    [System.IO.Compression.CompressionLevel]::Optimal,
    $false
  )

  if (-not (Test-Path $releaseDir)) {
    New-Item -ItemType Directory -Path $releaseDir | Out-Null
  }

  $csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
  $csFile = Join-Path $root 'scripts\launcher\ArcSightStandalone.cs'
  $sessionFile = Join-Path $root 'scripts\launcher\AppSession.cs'

  Write-Host 'Compiling ArcSight_Pro.exe...'
  & $csc `
    /nologo `
    /target:winexe `
    /optimize+ `
    /reference:System.Windows.Forms.dll `
    /reference:System.Drawing.dll `
    /reference:System.IO.Compression.dll `
    /reference:System.IO.Compression.FileSystem.dll `
    "/win32icon:$icoPath" `
    "/resource:$payloadZip,ArcSight.payload.zip" `
    "/out:$outExe" `
    $csFile $sessionFile

  if ($LASTEXITCODE -ne 0) {
    throw "csc.exe failed with exit code $LASTEXITCODE"
  }

  $sizeMb = [Math]::Round((Get-Item $outExe).Length / 1MB, 2)
  Write-Host "Built $outExe ($sizeMb MB) successfully."
}
finally {
  if (Test-Path $stage) {
    Remove-Item -Path $stage -Recurse -Force -ErrorAction SilentlyContinue
  }
  if (Test-Path $payloadZip) {
    Remove-Item -Path $payloadZip -Force -ErrorAction SilentlyContinue
  }
}
