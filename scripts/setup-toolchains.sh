#!/usr/bin/env bash
# ==============================================================================
# EmbedXLab IDE — Automated Native Toolchain Provisioning (Linux / macOS)
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
TOOLS_BIN="${ROOT_DIR}/tools/bin"

mkdir -p "${TOOLS_BIN}"

echo "============================================================"
echo " EmbedXLab IDE Native Toolchain Setup (Linux / macOS)"
echo " Workspace: ${ROOT_DIR}"
echo " Tools Dir : ${TOOLS_BIN}"
echo "============================================================"

# 1. Install / Detect arduino-cli
if ! command -v arduino-cli &> /dev/null && [ ! -f "${TOOLS_BIN}/arduino-cli" ]; then
    echo "[-] Downloading standalone Arduino CLI..."
    curl -fsSL https://raw.githubusercontent.com/arduino/arduino-cli/master/install.sh | BINDIR="${TOOLS_BIN}" sh
    chmod +x "${TOOLS_BIN}/arduino-cli"
    echo "[+] Installed Arduino CLI at ${TOOLS_BIN}/arduino-cli"
else
    echo "[+] Arduino CLI already available."
fi

ARDUINO_CMD="${TOOLS_BIN}/arduino-cli"
if command -v arduino-cli &> /dev/null; then
    ARDUINO_CMD="arduino-cli"
fi

# 2. Configure package index URLs
echo "[-] Configuring ESP32 and ESP8266 board manager URLs..."
"${ARDUINO_CMD}" config init --additional-urls "https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json,https://arduino.esp8266.com/stable/package_esp8266com_index.json" --overwrite || true

# 3. Update Indices & Install Cores
echo "[-] Updating core indices..."
"${ARDUINO_CMD}" core update-index

echo "[-] Installing core: arduino:avr..."
"${ARDUINO_CMD}" core install arduino:avr

echo "============================================================"
echo " [SUCCESS] Toolchain provisioning complete!"
echo " arduino-cli : $("${ARDUINO_CMD}" version)"
echo "============================================================"
