param(
  [string]$InstallDir = "D:\Download\BirdNET-Go",
  [string]$WatchBirdingDir = (Split-Path -Parent $PSScriptRoot),
  [int]$BridgePort = 8081
)

$ErrorActionPreference = "Stop"

# Verifica che il disco D: esista e mantieni TUTTI i file temporanei/dati su D: (per non occupare C:)
$driveRoot = [System.IO.Path]::GetPathRoot($InstallDir)
if (-not (Test-Path $driveRoot)) {
  throw "Il disco $driveRoot non e' disponibile. Specifica un percorso valido su D:."
}

$binDir    = Join-Path $InstallDir "bin"
$dataDir   = Join-Path $InstallDir "data"
$configDir = Join-Path $InstallDir "config"
$tmpDir    = Join-Path $InstallDir "tmp"

foreach ($d in @($InstallDir, $binDir, $dataDir, $configDir, $tmpDir)) {
  New-Item -ItemType Directory -Force -Path $d | Out-Null
}

# Sposta temporanei della sessione corrente su D:
$env:TEMP = $tmpDir
$env:TMP  = $tmpDir

Write-Host "=== Setup BirdNET-Go su $InstallDir ===" -ForegroundColor Cyan
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$releaseApi = "https://api.github.com/repos/tphakala/birdnet-go/releases/latest"
Write-Host "Controllo ultima release su GitHub..."
$release = Invoke-RestMethod -Uri $releaseApi -Headers @{ "User-Agent" = "WatchBirding-Setup" }

$asset = $release.assets | Where-Object { $_.name -match "windows-amd64.*\.tar\.gz$" } | Select-Object -First 1
if (-not $asset) {
  throw "Asset windows-amd64 .tar.gz non trovato nella release $($release.tag_name)."
}

$archivePath = Join-Path $tmpDir $asset.name
$sizeMb = [math]::Round($asset.size / 1MB, 1)
Write-Host "Download $($asset.name) ($sizeMb MB) in $tmpDir ..."
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $archivePath -UseBasicParsing

Write-Host "Estrazione archivio in $binDir ..."
& tar.exe -xzf $archivePath -C $binDir
if ($LASTEXITCODE -ne 0) {
  throw "Estrazione tar.exe fallita con codice $LASTEXITCODE."
}

Remove-Item -Path $archivePath -Force -ErrorAction SilentlyContinue

$exe = Get-ChildItem -Path $binDir -Filter "birdnet-go*.exe" -Recurse | Select-Object -First 1
if (-not $exe) {
  throw "Eseguibile birdnet-go.exe non trovato dentro $binDir."
}

$bridgeScript = Join-Path $WatchBirdingDir "scripts\birdnet_cors_bridge.py"

$batBirdNet = @"
@echo off
title BirdNET-Go Locale (D:)
set "TEMP=$tmpDir"
set "TMP=$tmpDir"
set "HOME=$configDir"
set "USERPROFILE=$configDir"
set "APPDATA=$configDir"
set "LOCALAPPDATA=$configDir"
cd /d "$dataDir"
echo Avvio BirdNET-Go realtime su http://127.0.0.1:8080 (dati salvati in $dataDir)
"$($exe.FullName)" realtime
pause
"@

$batBridge = @"
@echo off
title WatchBirding <-> BirdNET-Go Bridge (Porta $BridgePort)
cd /d "$WatchBirdingDir"
py "$bridgeScript" --port $BridgePort --birdnet http://127.0.0.1:8080
pause
"@

$batAll = @"
@echo off
start "BirdNET-Go Locale" cmd /k ""$InstallDir\avvia_birdnet_go.bat""
timeout /t 3 /nobreak >nul
start "WatchBirding Bridge" cmd /k ""$InstallDir\avvia_bridge_watchbirding.bat""
"@

Set-Content -Path (Join-Path $InstallDir "avvia_birdnet_go.bat") -Value $batBirdNet -Encoding ASCII
Set-Content -Path (Join-Path $InstallDir "avvia_bridge_watchbirding.bat") -Value $batBridge -Encoding ASCII
Set-Content -Path (Join-Path $InstallDir "avvia_tutto.bat") -Value $batAll -Encoding ASCII

Write-Host ""
Write-Host "Installazione completata su $InstallDir!" -ForegroundColor Green
Write-Host "Eseguibile : $($exe.FullName)"
Write-Host "Dati/DB    : $dataDir"
Write-Host "Avvio rapido: doppio click su $InstallDir\avvia_tutto.bat"
