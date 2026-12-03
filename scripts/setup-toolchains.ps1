# ==============================================================================
# EmbedXLab IDE — Automated Native Toolchain Provisioning (Windows)
# ==============================================================================

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir
$ToolsBin = Join-Path $RootDir "tools\bin"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " EmbedXLab IDE Native Toolchain Setup (Windows)" -ForegroundColor Cyan
Write-Host " Workspace: $RootDir"
Write-Host " Tools Dir : $ToolsBin"
Write-Host "============================================================" -ForegroundColor Cyan

if (!(Test-Path $ToolsBin)) {
    New-Item -ItemType Directory -Force -Path $ToolsBin | Out-Null
}

$CliExe = Join-Path $ToolsBin "arduino-cli.exe"

# 1. Download & Extract if not present
if (!(Test-Path $CliExe) -and !(Get-Command "arduino-cli.exe" -ErrorAction SilentlyContinue)) {
    Write-Host "[-] Downloading standalone Arduino CLI Windows 64-bit..." -ForegroundColor Yellow
    $ZipPath = Join-Path $RootDir "tools\arduino-cli.zip"
    curl.exe -L -o $ZipPath "https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_Windows_64bit.zip"
    Expand-Archive -LiteralPath $ZipPath -DestinationPath $ToolsBin -Force
    Remove-Item $ZipPath -Force
    Write-Host "[+] Extracted Arduino CLI to $CliExe" -ForegroundColor Green
} else {
    Write-Host "[+] Arduino CLI already available." -ForegroundColor Green
}

if (!(Test-Path $CliExe)) {
    $CliExe = (Get-Command "arduino-cli.exe").Source
}

# 2. Configure board URLs
Write-Host "[-] Configuring ESP32 and ESP8266 board manager URLs..." -ForegroundColor Yellow
& $CliExe config init --additional-urls "https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json,https://arduino.esp8266.com/stable/package_esp8266com_index.json" --overwrite

# 3. Update indices and install core
Write-Host "[-] Updating core index..." -ForegroundColor Yellow
& $CliExe core update-index

Write-Host "[-] Installing core: arduino:avr..." -ForegroundColor Yellow
& $CliExe core install arduino:avr

Write-Host "============================================================" -ForegroundColor Green
Write-Host " [SUCCESS] Toolchain provisioning complete!" -ForegroundColor Green
& $CliExe version
Write-Host "============================================================" -ForegroundColor Green
