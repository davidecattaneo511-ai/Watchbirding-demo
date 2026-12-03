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

$binDir      = Join-Path $InstallDir "bin"
$mediamtxDir = Join-Path $binDir "mediamtx"
$dataDir     = Join-Path $InstallDir "data"
$configDir   = Join-Path $InstallDir "config"
$tmpDir      = Join-Path $InstallDir "tmp"

foreach ($d in @($InstallDir, $binDir, $mediamtxDir, $dataDir, $configDir, $tmpDir)) {
  New-Item -ItemType Directory -Force -Path $d | Out-Null
}

# Sposta temporanei della sessione corrente su D:
$env:TEMP = $tmpDir
$env:TMP  = $tmpDir

Write-Host "=== Setup BirdNET-Go + MediaMTX + Tunnel HTTPS su $InstallDir ===" -ForegroundColor Cyan
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$headers = @{ "User-Agent" = "WatchBirding-Setup" }

# 1. BirdNET-Go
Write-Host "[1/3] Controllo ultima release BirdNET-Go su GitHub..."
$release = Invoke-RestMethod -Uri "https://api.github.com/repos/tphakala/birdnet-go/releases/latest" -Headers $headers
$asset = $release.assets | Where-Object { $_.name -match "windows-amd64.*\.tar\.gz$" } | Select-Object -First 1
if (-not $asset) {
  throw "Asset windows-amd64 .tar.gz non trovato nella release $($release.tag_name)."
}
$archivePath = Join-Path $tmpDir $asset.name
$sizeMb = [math]::Round($asset.size / 1MB, 1)
Write-Host "Download $($asset.name) ($sizeMb MB) in $tmpDir ..."
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $archivePath -UseBasicParsing
Write-Host "Estrazione BirdNET-Go in $binDir ..."
& tar.exe -xzf $archivePath -C $binDir
if ($LASTEXITCODE -ne 0) { throw "Estrazione tar.exe fallita con codice $LASTEXITCODE." }
Remove-Item -Path $archivePath -Force -ErrorAction SilentlyContinue

$exe = Get-ChildItem -Path $binDir -Filter "birdnet-go*.exe" -Recurse | Select-Object -First 1
if (-not $exe) { throw "Eseguibile birdnet-go.exe non trovato dentro $binDir." }

# 2. MediaMTX (riceve lo stream RTSP rtsp://127.0.0.1:8554/phone dal microfono del telefono)
Write-Host "[2/3] Download MediaMTX (server RTSP locale per microfono telefono)..."
$mtxRelease = Invoke-RestMethod -Uri "https://api.github.com/repos/bluenviron/mediamtx/releases/latest" -Headers $headers
$mtxAsset = $mtxRelease.assets | Where-Object { $_.name -match "windows_amd64\.zip$" } | Select-Object -First 1
if ($mtxAsset) {
  $mtxZip = Join-Path $tmpDir $mtxAsset.name
  Invoke-WebRequest -Uri $mtxAsset.browser_download_url -OutFile $mtxZip -UseBasicParsing
  Expand-Archive -Path $mtxZip -DestinationPath $mediamtxDir -Force
  Remove-Item -Path $mtxZip -Force -ErrorAction SilentlyContinue
}
$mtxExe = Get-ChildItem -Path $mediamtxDir -Filter "mediamtx.exe" -Recurse | Select-Object -First 1

# 3. Cloudflared (tunnel HTTPS per sbloccare getUserMedia / microfono su iPhone Safari)
Write-Host "[3/3] Download Cloudflared (tunnel HTTPS gratuito per microfono iPhone)..."
$cfRelease = Invoke-RestMethod -Uri "https://api.github.com/repos/cloudflare/cloudflared/releases/latest" -Headers $headers
$cfAsset = $cfRelease.assets | Where-Object { $_.name -eq "cloudflared-windows-amd64.exe" } | Select-Object -First 1
$cfExePath = Join-Path $binDir "cloudflared.exe"
if ($cfAsset) {
  Invoke-WebRequest -Uri $cfAsset.browser_download_url -OutFile $cfExePath -UseBasicParsing
}

$bridgeScript = Join-Path $WatchBirdingDir "scripts\birdnet_cors_bridge.py"

$batMediaMtx = if ($mtxExe) {
@"
@echo off
title MediaMTX RTSP Server (Porta 8554)
cd /d "$($mtxExe.DirectoryName)"
echo Server RTSP locale attivo: rtsp://127.0.0.1:8554/phone
"$($mtxExe.FullName)"
pause
"@
} else {
@"
@echo off
echo mediamtx.exe non trovato in $mediamtxDir
pause
"@
}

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
echo Per ascoltare dal telefono aggiungi in BirdNET-Go Settings -> RTSP: rtsp://127.0.0.1:8554/phone
"$($exe.FullName)" realtime
pause
"@

$batBridge = @"
@echo off
title WatchBirding <-> BirdNET-Go Bridge (Porta $BridgePort)
cd /d "$WatchBirdingDir"
py "$bridgeScript" --port $BridgePort --birdnet http://127.0.0.1:8080 --rtsp rtsp://127.0.0.1:8554/phone
pause
"@

$batTunnel = @"
@echo off
title WatchBirding Tunnel HTTPS per Microfono iPhone
echo ====================================================================
echo Copia l'URL https://....trycloudflare.com qui sotto e incollalo:
echo 1) Nella barra indirizzi di Safari su iPhone
echo 2) In WatchBirding -> eBird -> BirdNET-Go Locale (Live Reale)
echo ====================================================================
"$cfExePath" tunnel --url http://127.0.0.1:$BridgePort
pause
"@

$batAll = @"
@echo off
start "MediaMTX RTSP" cmd /k ""$InstallDir\avvia_mediamtx.bat""
timeout /t 1 /nobreak >nul
start "BirdNET-Go Locale" cmd /k ""$InstallDir\avvia_birdnet_go.bat""
timeout /t 2 /nobreak >nul
start "WatchBirding Bridge" cmd /k ""$InstallDir\avvia_bridge_watchbirding.bat""
timeout /t 1 /nobreak >nul
start "Tunnel HTTPS iPhone" cmd /k ""$InstallDir\avvia_tunnel_https.bat""
"@

Set-Content -Path (Join-Path $InstallDir "avvia_mediamtx.bat") -Value $batMediaMtx -Encoding ASCII
Set-Content -Path (Join-Path $InstallDir "avvia_birdnet_go.bat") -Value $batBirdNet -Encoding ASCII
Set-Content -Path (Join-Path $InstallDir "avvia_bridge_watchbirding.bat") -Value $batBridge -Encoding ASCII
Set-Content -Path (Join-Path $InstallDir "avvia_tunnel_https.bat") -Value $batTunnel -Encoding ASCII
Set-Content -Path (Join-Path $InstallDir "avvia_tutto.bat") -Value $batAll -Encoding ASCII

Write-Host ""
Write-Host "Installazione completata su $InstallDir!" -ForegroundColor Green
Write-Host "BirdNET-Go : $($exe.FullName)"
if ($mtxExe) { Write-Host "MediaMTX   : $($mtxExe.FullName)" }
if (Test-Path $cfExePath) { Write-Host "Cloudflared: $cfExePath" }
Write-Host "Avvio rapido: doppio click su $InstallDir\avvia_tutto.bat"
