<div align="center">

# ⚡ EmbedXLab IDE

**Cloud-Native Embedded Firmware Development, Native Multi-Architecture Compilation, Hardware Debugging, and In-Browser Device Flashing.**

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg?style=for-the-badge)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%20LTS-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![ARM GCC](https://img.shields.io/badge/ARM%20GCC-14.x-0091BD?style=for-the-badge&logo=arm&logoColor=white)](https://developer.arm.com/)
[![Arduino CLI](https://img.shields.io/badge/Arduino%20CLI-1.5+-00979D?style=for-the-badge&logo=arduino&logoColor=white)](https://arduino.github.io/arduino-cli/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](./Dockerfile)

[![Buy Me A Coffee](https://img.buymeacoffee.com/button-api/?text=Buy%20me%20a%20coffee&emoji=☕&slug=chipcraftlab&button_colour=FFDD00&font_colour=000000&font_family=Cookie&outline_colour=000000&coffee_colour=ffffff)](https://www.buymeacoffee.com/chipcraftlab)

> **Copyright © 2026 Naina Sharma / ChipCraftLab**

</div>

---

## Overview

**EmbedXLab IDE** is a web-based embedded engineering environment built with React 18, Monaco Editor, Xterm.js, Express, and WebSockets. It compiles real C/C++ firmware using native toolchains (`arm-none-eabi-gcc`, CMake, Ninja, and `arduino-cli`), supports hardware debugging via GDB/PyOCD/OpenOCD/ST-Link, and enables direct in-browser USB flashing via the Web Serial API.

### Key Capabilities
- **Code Workspace:** Monaco Editor with C/C++ syntax highlighting, breadcrumbs, artifact downloads (`.bin`, `.hex`, `.elf`), global full-text/regex search, and integrated Git/GitHub workflows.
- **Native Multi-Architecture Compilation:**
  - **ARM Cortex-M (Mbed OS / Mbed CE / CMSIS):** `arm-none-eabi-gcc` + CMake + Ninja (`NUCLEO_F401RE`, `NUCLEO_L476RG`, `DISCO_F407VG`, `DISCO_L475VG_IOT01A`, `LPC1768`, `NRF52840_DK`, and more).
  - **Arduino AVR:** `arduino-cli` (`arduino:avr:uno`, `nano`, `mega`, `leonardo`).
  - **Espressif ESP32:** `arduino-cli` with `esp32:esp32` Xtensa & RISC-V cores.
- **Hardware & Diagnostics Tooling:**
  - Interactive PTY terminal (`Xterm.js` + `node-pty` over authenticated WebSocket)
  - UART Serial Terminal & real-time Serial Plotter
  - Linker `.map` Memory Map Analyzer & live Memory Inspector
  - CMSIS-SVD Peripheral Register Inspector & Hardware Debugger (GDB)
  - Board & Core Manager + Arduino Library Manager
- **Enterprise & Multi-Tenant Controls:**
  - Session-based authentication, email verification, brute-force lockout, and sliding-window auth rate limiting
  - Role-Based Access Control (`SuperAdmin`, `Admin`, `Developer`, `Student`)
  - Project ownership / IDOR isolation (`verifyProjectAccess`) and path-traversal containment
  - SuperAdmin Suite (22 management modules, dynamic feature flags, maintenance mode, physical `.zip` backups with SHA-256 checksums)

---

## Architecture Mind Map

```mermaid
mindmap
  root((EmbedXLab IDE))
    Frontend["Frontend (React 18 + Vite)"]
      Editor["Monaco C/C++ Editor & Breadcrumbs"]
      Terminal["Xterm.js PTY Terminal"]
      HardwareUI["Serial Monitor, Plotter & SVD"]
      MemoryUI["Linker .map & Memory Inspector"]
      Flasher["Web Serial ESP32/AVR Flasher"]
    Gateway["API & Real-Time Gateway"]
      REST["Express REST API (:3001)"]
      WS["Authenticated WebSockets"]
        wsTerm["/ws/terminal"]
        wsLogs["/ws/logs"]
        wsSerial["/ws/serial"]
        wsDebug["/ws/debug"]
    Security["Security & Multi-Tenancy"]
      Auth["Session Auth & Email Verification"]
      RBAC["RBAC (SuperAdmin, Admin, Dev, Student)"]
      Isolation["IDOR & Path-Traversal Guards"]
      Hardening["CORS, Rate Limit, Gzip & Headers"]
    Toolchains["Native Toolchains & Hardware"]
      ARM["ARM GNU GCC 14 + CMake + Ninja"]
      Arduino["Arduino CLI (AVR & ESP32)"]
      Debugger["GDB, PyOCD, OpenOCD & ST-Link"]
    Admin["SuperAdmin Suite"]
      Modules["22 Management Modules"]
      Flags["Dynamic Feature Flags"]
      Backups["SHA-256 Zip Backups"]
```

### Color-Coded System Flow

```mermaid
flowchart LR
    UI["🖥️ React 18 + Monaco + Xterm.js"] -->|HTTPS /api/*| GW["🛡️ Express Gateway + Auth/RBAC"]
    UI -->|WSS ?token=| WS["⚡ WebSocket Hub"]
    GW --> CORE["⚙️ Project, Build & Search Engines"]
    WS --> CORE
    CORE --> ARM["🔧 ARM GCC + CMake + Ninja"]
    CORE --> ARD["🔌 Arduino CLI (AVR / ESP32)"]
    CORE --> DBG["🐞 GDB / PyOCD / Serial"]
    UI -. Web Serial USB .-> HW(("📟 Target MCU"))
    DBG -. SWD / JTAG .-> HW

    classDef ui fill:#1f6feb,stroke:#58a6ff,color:#ffffff,stroke-width:2px;
    classDef sec fill:#8957e5,stroke:#d2a8ff,color:#ffffff,stroke-width:2px;
    classDef core fill:#238636,stroke:#3fb950,color:#ffffff,stroke-width:2px;
    classDef tool fill:#d29922,stroke:#f0883e,color:#0d1117,stroke-width:2px;
    classDef hw fill:#da3633,stroke:#ff7b72,color:#ffffff,stroke-width:2px;

    class UI ui;
    class GW,WS sec;
    class CORE core;
    class ARM,ARD,DBG tool;
    class HW hw;
```

---

## Quick Start

### 1. Docker Compose (Recommended for Production)

1. Copy the environment template and configure strong secrets:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set `JWT_SECRET`, `ADMIN_PASSWORD`, `DISABLE_DEMO_USER=true`, `ALLOWED_ORIGINS`, and `SMTP_*` credentials.

2. Build and start the container:
   ```bash
   docker-compose up -d --build
   ```

3. Access the IDE at `http://localhost:3001` (or behind your TLS reverse proxy at `https://your-domain`).

### 2. Native Host Development

#### Prerequisites
- Node.js 20 LTS (`npm`)
- Native toolchains: `arm-none-eabi-gcc`, `cmake`, `ninja`, and `arduino-cli` (see `scripts/setup-toolchains.ps1` for Windows or `scripts/setup-toolchains.sh` for Linux/macOS)

#### Install & Run
```bash
# Install backend and frontend dependencies
npm install --prefix backend
npm install --prefix frontend

# Run backend (port 3001) and frontend (port 5173) in development
npm run dev
```

#### Production Build & Single-Port Start
```bash
npm run build
npm start
```
When `frontend/dist` is built, the Express backend serves both the API/WebSockets and the React SPA on port `3001`.

---

## Environment Variables

See [`.env.example`](./.env.example) for the complete template:

| Variable | Description |
| :--- | :--- |
| `NODE_ENV` | Set to `production` for production deployments |
| `PORT` | HTTP/WebSocket listen port (default: `3001`) |
| `JWT_SECRET` | Cryptographic session secret (required in Docker Compose) |
| `ADMIN_PASSWORD` | Initial SuperAdmin seed password |
| `DISABLE_DEMO_USER` | Set to `true` to disable seeding the default `demo` account |
| `ALLOWED_ORIGINS` | Comma-separated list of allowed CORS origins |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID (verified against token `aud` claim) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | SMTP settings for account verification emails |

---

## Project Structure

```text
.
├── backend/                # Express + WebSocket API server & native build/debug services
│   └── src/
│       ├── routes/         # Board & library manager routes
│       └── services/       # Auth, ProjectManager, BuildQueue, MbedBuilder, EspFlash, Search, Terminal, SuperAdmin
├── frontend/               # React 18 + Vite + Monaco + Xterm.js web IDE
│   └── src/
│       ├── components/     # Editor, Terminal, HardwareTooling, Sidebar, Drawers, SuperAdmin
│       └── contexts/       # FeatureFlagContext
├── docs/                   # Technical & user documentation (docs/USER_MANUAL.md)
├── legal/                  # Terms of Use, Privacy Policy, Cookie Policy, Acceptable Use Policy
├── mbed-ce-core/           # Mbed CE CMake & target core files
├── scripts/                # Toolchain setup scripts (Windows / Linux / macOS)
├── tests/                  # API, security, compiler regression, and Playwright E2E tests
├── Dockerfile              # Multi-arch production container (Ubuntu 22.04 + ARM GCC + Arduino CLI)
├── docker-compose.yml      # Production container orchestration
└── .env.example            # Production environment template
```

---

## Testing & Verification

```bash
# Typecheck & build production bundles
npm run build

# Security & production remediation suite (requires running server on port 3001)
node tests/comprehensive_production_remediation_test.mjs

# STM32 ARM GCC / Mbed CE native compilation regression
node tests/test_stm32_regression.mjs

# SuperAdmin CRUD & module checks
node tests/test_super_admin_user_crud.mjs
node tests/test_super_admin_and_features.mjs

# Playwright browser E2E
node tests/e2e_playwright_landing_logout.mjs
```

---

## License

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)** — see the [LICENSE](./LICENSE) file for the full text.

Under AGPL-3.0, if you modify this software and run it as a network service (including public SaaS deployments), you must make the corresponding source code of your modified version available to users under the AGPL-3.0 license.

---

## Support the Project

If you find **EmbedXLab IDE** useful, consider supporting **ChipCraftLab**:

[![Buy Me A Coffee](https://img.buymeacoffee.com/button-api/?text=Buy%20me%20a%20coffee&emoji=☕&slug=chipcraftlab&button_colour=FFDD00&font_colour=000000&font_family=Cookie&outline_colour=000000&coffee_colour=ffffff)](https://www.buymeacoffee.com/chipcraftlab)
