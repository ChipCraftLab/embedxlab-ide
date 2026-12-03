# EmbedXLab IDE — Comprehensive Technical & User Manual

> **Version:** 2.0.0 (Production Release)  
> **Core Purpose:** High-Performance Embedded Firmware Development, Native Multi-Architecture Compilation, Hardware Debugging, and In-Browser Device Flashing  
> **Target Audience:** Embedded Systems Engineers, Firmware Developers, Students, Educators, and DevOps Administrators  
> **Platform Support:** Linux (Ubuntu/Debian), Windows (10/11), macOS (Apple Silicon / Intel), Docker & Cloud Containers  
> **Important Note:** *EmbedXLab IDE is a dedicated professional **Build, Debug, and Flash Tool IDE** operating on bare-metal toolchains and physical target hardware — it is not a software simulator.*

---

## 1. System Overview & Architecture

**EmbedXLab IDE** provides a cloud-native, zero-install embedded engineering environment that executes native compiler toolchains, provides hardware-level GDB debugging, and flashes physical microcontroller boards directly from modern web browsers.

```mermaid
graph TB
    subgraph Client [Browser Client / Frontend]
        UI[React 18 + Modern Responsive UI]
        Editor[Monaco Code Editor - C/C++ IntelliSense]
        Terminal[Xterm.js Interactive Shell]
        HardwareTools[Pinout Viewer & Memory Map Analyzer]
        Flasher[Web Serial API Browser Flasher]
    end

    subgraph Gateway [API Gateway & Transport]
        HTTP[Express HTTP REST API - Port 3001]
        WS[RFC 6455 WebSocket Server]
    end

    subgraph Security [Security & Tenant Isolation]
        JWT[JWT Bearer Authentication]
        OAuth[Google OAuth Cryptographic Verifier]
        RBAC[Role-Based Access Control]
        PathCheck[Strict Path Traversal Barrier]
    end

    subgraph Core [Backend Engines & Services]
        ProjMgr[Project & File Manager]
        AdminSvc[SuperAdmin Administration Suite]
        BackupSvc[Physical Zip Backup Engine]
        BuildSvc[Multi-Architecture Build Orchestrator]
        DebugSvc[Hardware GDB & OpenOCD Bridge]
        ToolMgr[Native Toolchain Manager]
    end

    subgraph Toolchains [Native Embedded Toolchains]
        ARM[ARM GNU GCC 14.x + CMake + Ninja]
        Arduino[Native Arduino-CLI Engine v1.5.2]
        AVR[arduino:avr Core - Uno, Nano, Mega]
        ESP[esp32:esp32 Xtensa & RISC-V Cores]
        GDB[arm-none-eabi-gdb / PyOCD / ST-Link]
    end

    subgraph Storage [Persistent Storage]
        ProjData[(Projects & Source Files)]
        DB[(JSON Datastores: Users, Policies)]
        Backups[(Physical Backup Archives - SHA-256)]
    end

    UI --> HTTP
    Terminal --> WS
    Flasher -. Direct USB Web Serial .-> TargetDevice((Physical Hardware Target))
    HTTP --> Security
    WS --> Security
    Security --> Core
    Core --> Storage
    BuildSvc --> ToolMgr
    ToolMgr --> Toolchains
    DebugSvc --> GDB
    GDB -. SWD / JTAG .-> TargetDevice
```

### Core System Capabilities:
1. **Native Compilation Throughput**: Compiles real C/C++ firmware using host or container CPU acceleration (multi-threaded Ninja and Arduino CLI), generating production `.bin`, `.hex`, `.elf`, and `.map` binaries.
2. **Hardware In-Circuit Debugging**: Integrates with GDB, PyOCD, and ST-Link for real-time breakpoints, variable watching, call-stack tracing, and peripheral register inspection on physical boards over SWD/JTAG.
3. **Browser-Direct USB Flashing**: Uses the HTML5 Web Serial API to flash ESP32 and AVR microcontrollers directly from the web browser without installing vendor desktop tools.
4. **Strict Tenant Security**: Every project and file is protected with tenant ownership validation (`project.userId === req.user.id`), path traversal sanitization, and cryptographic Google OAuth token verification.

---

## 2. Supported Embedded Toolchains & Hardware Targets

EmbedXLab IDE natively provisions and manages three primary embedded toolchain families:

### 2.1. ARM Cortex-M Ecosystem (Mbed OS / Mbed CE / CMSIS)
* **Compiler**: `arm-none-eabi-gcc` (ARM GNU Toolchain 13.x / 14.x)
* **Build System**: CMake 3.25+ & Ninja Build 1.11+
* **Target Architectures**: ARM Cortex-M0, M0+, M3, M4F, M7, M33
* **Supported Boards**:
  - STMicroelectronics: `NUCLEO_F401RE`, `NUCLEO_L476RG`, `DISCO_F407VG`, `DISCO_L475VG_IOT01A`
  - NXP Semiconductors: `LPC1768`
  - Nordic Semiconductor: `NRF52840_DK`
* **Generated Output Artifacts**:
  - `mbed_app.bin`: Raw flash binary for direct SWD flashing or mass storage drag-and-drop.
  - `mbed_app.hex`: Intel HEX file formatted for external device programmers.
  - `mbed_app.elf`: Complete Executable and Linkable Format binary with full DWARF symbol table for GDB debugging.
  - `mbed_app.map`: Detailed memory map analysis showing exact section boundaries for Flash ROM and SRAM.

### 2.2. Arduino AVR Ecosystem
* **Compiler**: Native `arduino-cli` (v1.5.2+) with `arduino:avr` (v1.8.8+)
* **Target Architecture**: 8-bit AVR RISC Microcontrollers
* **Supported Boards**:
  - `arduino:avr:uno` (ATmega328P)
  - `arduino:avr:nano` (ATmega328P)
  - `arduino:avr:mega` (ATmega2560)
  - `arduino:avr:leonardo` (ATmega32U4)
* **Generated Output Artifacts**: Flashable `.hex` and `.elf` files.

### 2.3. Espressif ESP32 Ecosystem
* **Compiler**: Native `arduino-cli` with official `esp32:esp32` core (v3.x)
* **Target Architectures**: Xtensa Dual-Core (LX6 / LX7), RISC-V 32-bit (ESP32-C3)
* **Supported Boards**:
  - `esp32:esp32:esp32` (Standard ESP32 NodeMCU / DevKit)
  - `esp32:esp32:esp32s2` / `esp32s3`
  - `esp32:esp32:esp32c3`
* **Generated Output Artifacts**: Application `.bin`, bootloader, and partition tables.

### 2.4. Hardware Debugging & Flashing Tools
* **In-Circuit Debugging**: Hardware breakpoints, step-into, step-over, memory dump inspector, and CMSIS-SVD register view via PyOCD, OpenOCD, and ST-Link.
* **Direct Web Serial Flashing**: Browser-native Web Serial communication for flashing ESP32 microcontrollers and serial UART monitoring without local software drivers.

---

## 3. Getting Started Guide (Step-by-Step)

### Step 1: Accessing EmbedXLab
Navigate to your EmbedXLab IDE installation (e.g., `http://<host>:5173` or your organization's domain). The portal introduces you to the toolchains, boards, and build capabilities.

---

### Step 2: Account Registration
1. Click **Sign Up** on the top right navigation bar.
2. Complete the registration form:
   - **Full Name**: Your developer name.
   - **Username**: Unique alphanumeric identifier.
   - **Email Address**: Institutional or work email.
   - **Password & Confirm Password**: Evaluated live by the password complexity engine.
   - **Role**: Select `Student`, `Instructor`, or `Developer`.
3. Submit the form. Accounts are created with security controls enabled.

---

### Step 3: Account Verification & Admin Approval
EmbedXLab enforces an enterprise verification policy:
1. **Email Token Verification**: Users receive an activation link to verify ownership of the registered address.
2. **SuperAdmin Fast-Track Approval**: In laboratory or classroom environments, administrators can open the SuperAdmin Suite, view the unverified user list, and click **Verify & Approve** to immediately activate access.

---

### Step 4: Login & Single Sign-On
* **Standard Login**: Authenticate with username/email and password.
* **Google Single Sign-On (OAuth)**: Click **Sign in with Google**. EmbedXLab cryptographically validates Google ID tokens against Google Identity Services, ensuring verified single sign-on.

---

### Step 5: The IDE Workspace
After logging in, you enter the full development workspace:

* **Activity Bar (Left)**:
  - 📁 **File Explorer**: Browse project source files (`main.cpp`, `sketch.ino`), headers, and libraries.
  - 🔍 **Global Search**: Full-text and regex search across all project files.
  - ⚙️ **Board Manager**: View installed toolchains (`arduino:avr`, `esp32:esp32`, `arm-none-eabi-gcc`) and install new cores.
  - 📚 **Library Manager**: Search and install official Arduino and Mbed driver libraries.
  - 🌿 **Git Integration**: Built-in status, diffs, commits, and GitHub synchronization.
* **Center Editor**: Monaco Editor (VS Code engine) featuring C/C++ syntax highlighting, auto-completion, parameter hints, and error diagnostics.
* **Bottom Panel**:
  - **Terminal**: Interactive PTY shell with full terminal emulation.
  - **Build Output**: Live compilation stream from `ninja` or `arduino-cli`.
  - **Serial Monitor**: Web Serial UART monitor for physical hardware serial logging.
  - **Memory Map**: Visual breakdown of Flash ROM and SRAM consumption.

---

### Step 6: Creating a Project
1. In the top menu, select **File > New Project** (or press `Ctrl+N`).
2. Configure project parameters:
   - **Project Name**: e.g., `STM32_Nucleo_Blink` or `ESP32_WiFi_Scanner`.
   - **Framework**: Select `Mbed OS`, `Arduino AVR`, or `ESP32`.
   - **Target Board**: Choose your physical hardware target (e.g., `NUCLEO_F401RE` or `Arduino Uno`).
   - **Template**: Choose `Blink LED`, `Serial UART Echo`, or `Empty Project`.
3. Click **Create Project**. The workspace initializes the source files and dependencies.

---

### Step 7: Compiling Firmware
1. Click the **Build** button in the header toolbar (or press `Ctrl+B`).
2. The **Build Console** displays the real-time compiler invocation:
   ```text
   [Build] Invoking native toolchain for NUCLEO_F401RE...
   [1/4] Building CXX object CMakeFiles/mbed_app.dir/main.cpp.obj
   [2/4] Linking CXX executable mbed_app.elf
   [3/4] Generating binary mbed_app.bin
   [4/4] Generating hex mbed_app.hex
   [SUCCESS] Build finished with exit code 0.
   Artifacts:
     - mbed_app.bin (15.5 KB)
     - mbed_app.hex (43.8 KB)
     - mbed_app.elf (186.7 KB)
     - mbed_app.map (200.7 KB)
   ```

---

### Step 8: Flashing & Hardware Debugging
* **Drag-and-Drop Flashing**: Click **Download Firmware** to obtain `mbed_app.bin` or `mbed_app.hex`. Drag and drop the binary into your development board's USB mass storage volume (e.g., `NODE_F401RE`).
* **Web Serial Direct Flashing (ESP32)**: Click **Flash via Web Serial**, select your board's COM port in the browser popup, and the in-browser flasher writes the binary directly into SPI flash memory.
* **Serial Telemetry**: Open the **Serial Monitor** tab, set the baud rate (e.g., `115200`), and view serial output transmitted by your running physical microcontroller.
* **Hardware Debugging**: Connect your ST-Link or DAPLink probe, click **Start Debugging**, set breakpoints in `main.cpp`, and step through code execution on the physical silicon.

---

## 4. SuperAdmin Administration Suite

Users with `SuperAdmin` privileges have access to an enterprise administration console accessible from the user menu.

### 4.1. Telemetry Dashboard
* Live operational indicators: Registered Users, Active Projects, System Status, CPU/RAM Utilization, and Running Compiler Jobs.

### 4.2. Feature Flags & Kill-Switches
* Toggle platform features dynamically with zero server restarts:
  - **AI Assistant**: Enable/disable automated code generation and auto-fix.
  - **Interactive Terminal**: Restrict command-line access during laboratory evaluations.
  - **Web Serial Flasher**: Toggle browser-direct flashing capabilities.
  - **Memory Map Analyzer**: Enable/disable linker map visualization.

### 4.3. Comprehensive User Management
* **Search & Filter**: Search user directory by name, username, email, or role.
* **Create User**: Provision developer accounts with preset credentials.
* **Verify & Approve**: Instantly verify unverified registrations with a single click.
* **Edit Profile**: Modify user details, roles, or quota allocations.
* **Suspend / Activate**: Temporarily restrict access without deleting user data.
* **Reset Access**: Issue immediate password reset tokens or assign temporary passwords.
* **Delete User**: Purge user accounts and associated project trees.

### 4.4. Security Policies
* **Password Complexity**: Enforce length, case sensitivity, numbers, and special symbols.
* **Brute-Force Lockout**: Set maximum consecutive failed login attempts before automated account lockout.
* **Session Lifetimes**: Configure JWT token expiration windows (e.g., 24 hours).

### 4.5. Maintenance Mode
* Toggle **Maintenance Mode** with a custom broadcast message. All active user IDE sessions display a high-visibility warning banner in real time.

### 4.6. Physical Database Backups & Disaster Recovery
* **Real Physical Archive**: Generates compressed `.zip` archives on disk containing projects, users, and configuration stores.
* **SHA-256 Integrity Verification**: Calculates and displays an immutable cryptographic hash for each archive.
* **Secure Download**: Authenticated endpoint (`GET /api/admin/super/backups/:id/download`) for off-site cold backup retention.

---

## 5. Deployment & Configuration Guide

### Method A: Cloud Container Deployment (Docker Compose)

The recommended deployment method for cloud instances (AWS EC2, GCP, Azure, DigitalOcean):

```bash
# 1. Clone the repository
git clone https://github.com/embedxlab/embedxlab-ide.git
cd embedxlab-ide

# 2. Build and launch container stack
docker-compose up -d --build

# 3. Check health
docker-compose ps
docker-compose logs -f
```

* Backend API: `http://<host>:3001`
* Frontend Web IDE: `http://<host>:5173`
* Persistent Data: Stored in mounted volumes (`backend/projects`, `backend/data`).

---

### Method B: Native Host Deployment

#### 1. Automated Toolchain Setup Scripts:
* **Linux / macOS**:
  ```bash
  chmod +x scripts/setup-toolchains.sh
  ./scripts/setup-toolchains.sh
  ```
* **Windows (PowerShell as Admin)**:
  ```powershell
  Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  .\scripts\setup-toolchains.ps1
  ```

#### 2. Start Application Services:
```bash
# Terminal 1: Start Backend
npm run dev --prefix backend

# Terminal 2: Start Frontend
npm run dev --prefix frontend
```

---

## 6. Security Architecture & Threat Protections

| Security Layer | Implementation Detail | Protection |
| :--- | :--- | :--- |
| **Authentication** | JWT Bearer Tokens (HMAC-SHA256) with strict session expiry | Prevents unauthenticated API access |
| **OAuth Security** | Server-side cryptographic token validation with Google Identity APIs | Blocks token forgery and identity spoofing |
| **IDOR Protection** | Strict tenant ownership check (`project.userId === req.user.id`) | Eliminates horizontal privilege escalation between users |
| **Path Traversal Barrier** | Strict regex validation (`/^[a-zA-Z0-9_-]+$/`) and `path.resolve` boundary containment | Blocks directory breakout (`../../`) and unauthorized file access |
| **WebSocket Guard** | JWT ticket validation during HTTP upgrade (`/ws/terminal?token=...`) | Blocks unauthenticated shell injection |
| **Backup Integrity** | True SHA-256 cryptographic hashing of compressed archive streams | Detects file tampering, bit-rot, and corrupted archives |

---

## 7. Keyboard Shortcuts & Quick Reference

| Shortcut / Command | Action |
| :--- | :--- |
| `Ctrl + B` / `Cmd + B` | Trigger active project firmware build |
| `Ctrl + S` / `Cmd + S` | Save active file |
| `Ctrl + P` / `Cmd + P` | Quick file switcher |
| `Ctrl + Shift + F` | Search across all project files |
| `Ctrl + \`` | Toggle bottom terminal panel |
| `npm run dev --prefix backend` | Start backend development server |
| `npm run dev --prefix frontend` | Start frontend development server |
| `node tests/comprehensive_production_remediation_test.mjs` | Run full automated production verification suite |

---
*EmbedXLab IDE — Engineered for Professional Embedded Systems Firmware Development, Debugging, and Flashing.*
