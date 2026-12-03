import path from 'path';
import fs from 'fs-extra';
import { spawn } from 'child_process';
import os from 'os';
import https from 'https';
import http from 'http';

export interface ToolchainStatus {
  name: string;
  category: 'arm' | 'arduino' | 'esp' | 'build-tools';
  installed: boolean;
  version?: string;
  path?: string;
  details?: string;
}

export interface InstalledCore {
  id: string;
  installedVersion: string;
  latestVersion?: string;
  name: string;
}

export class ToolchainManagerService {
  private toolsDir: string;
  private binDir: string;
  private cachedArduinoCliPath: string | null = null;

  constructor() {
    // Standard workspace tools directory: <root>/tools/bin
    this.toolsDir = path.resolve(process.cwd(), 'tools');
    this.binDir = path.join(this.toolsDir, 'bin');
  }

  public getToolsBinDir(): string {
    return this.binDir;
  }

  /**
   * Universal detection of arduino-cli binary across:
   * 1. Environment variable ARDUINO_CLI_PATH
   * 2. Local workspace tools/bin/
   * 3. System PATH
   * 4. Standard OS installation paths (Windows, Linux, macOS)
   */
  public findArduinoCli(): string | null {
    if (this.cachedArduinoCliPath && fs.existsSync(this.cachedArduinoCliPath)) {
      return this.cachedArduinoCliPath;
    }

    const isWin = process.platform === 'win32';
    const binaryName = isWin ? 'arduino-cli.exe' : 'arduino-cli';

    // 1. Check environment variable override
    if (process.env.ARDUINO_CLI_PATH && fs.existsSync(process.env.ARDUINO_CLI_PATH)) {
      this.cachedArduinoCliPath = process.env.ARDUINO_CLI_PATH;
      return this.cachedArduinoCliPath;
    }

    // 2. Check local workspace tools/bin directory
    const localCandidates = [
      path.join(this.binDir, binaryName),
      path.join(this.toolsDir, binaryName),
      path.resolve(process.cwd(), '../tools/bin', binaryName),
      path.resolve(process.cwd(), '../tools', binaryName)
    ];

    for (const cand of localCandidates) {
      if (fs.existsSync(cand)) {
        this.cachedArduinoCliPath = cand;
        return cand;
      }
    }

    // 3. Check system PATH
    const pathDirs = (process.env.PATH || '').split(path.delimiter);
    for (const p of pathDirs) {
      const candidate = path.join(p, binaryName);
      if (fs.existsSync(candidate)) {
        this.cachedArduinoCliPath = candidate;
        return candidate;
      }
    }

    // 4. Standard Linux / Container / macOS paths
    const standardPaths = [
      `/usr/local/bin/${binaryName}`,
      `/usr/bin/${binaryName}`,
      `/opt/arduino-cli/${binaryName}`,
      `/opt/tools/bin/${binaryName}`,
      path.join(os.homedir(), '.local/bin', binaryName),
      path.join(os.homedir(), 'bin', binaryName)
    ];

    if (isWin) {
      const localAppData = process.env.LOCALAPPDATA || '';
      const progFiles = process.env['ProgramFiles'] || 'C:\\Program Files';
      const progFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

      standardPaths.push(
        path.join(progFiles, 'Arduino IDE\\resources\\app\\lib\\backend\\resources', binaryName),
        path.join(progFilesX86, 'Arduino IDE\\resources\\app\\lib\\backend\\resources', binaryName),
        path.join(progFiles, 'Arduino', binaryName),
        path.join(localAppData, 'Programs\\Arduino IDE\\resources\\app\\lib\\backend\\resources', binaryName)
      );
    }

    for (const sp of standardPaths) {
      if (fs.existsSync(sp)) {
        this.cachedArduinoCliPath = sp;
        return sp;
      }
    }

    return null;
  }

  /**
   * Returns complete overview of all installed toolchains
   */
  public async getComprehensiveStatus(): Promise<{
    toolchains: ToolchainStatus[];
    installedCores: InstalledCore[];
    cloudReady: boolean;
  }> {
    const arduinoCliPath = this.findArduinoCli();
    const isWin = process.platform === 'win32';
    const ext = isWin ? '.exe' : '';

    const toolchains: ToolchainStatus[] = [];

    // 1. Arduino CLI
    if (arduinoCliPath) {
      const ver = await this.getToolchainVersion(arduinoCliPath, ['version']);
      toolchains.push({
        name: 'Arduino CLI',
        category: 'arduino',
        installed: true,
        version: ver,
        path: arduinoCliPath,
        details: 'Unified build engine for AVR, ESP32, ESP8266, RP2040'
      });
    } else {
      toolchains.push({
        name: 'Arduino CLI',
        category: 'arduino',
        installed: false,
        details: 'Not found. Use auto-install or provision in tools/bin.'
      });
    }

    // 2. ARM GNU Toolchain
    const armGcc = this.findInPath(`arm-none-eabi-gcc${ext}`);
    if (armGcc) {
      const ver = await this.getToolchainVersion(armGcc, ['--version']);
      toolchains.push({
        name: 'Arm GNU Toolchain',
        category: 'arm',
        installed: true,
        version: ver,
        path: armGcc,
        details: 'C/C++ compiler for ARM Cortex-M microcontrollers'
      });
    } else {
      toolchains.push({
        name: 'Arm GNU Toolchain',
        category: 'arm',
        installed: false,
        details: 'arm-none-eabi-gcc not found'
      });
    }

    // 3. CMake & Ninja
    const cmake = this.findInPath(`cmake${ext}`);
    toolchains.push({
      name: 'CMake',
      category: 'build-tools',
      installed: !!cmake,
      path: cmake || undefined,
      version: cmake ? await this.getToolchainVersion(cmake, ['--version']) : undefined
    });

    const ninja = this.findInPath(`ninja${ext}`);
    toolchains.push({
      name: 'Ninja',
      category: 'build-tools',
      installed: !!ninja,
      path: ninja || undefined,
      version: ninja ? await this.getToolchainVersion(ninja, ['--version']) : undefined
    });

    // 4. Installed Arduino / ESP Cores
    const installedCores = await this.listInstalledCores();

    const cloudReady = !!(arduinoCliPath && armGcc && cmake && ninja);

    return {
      toolchains,
      installedCores,
      cloudReady
    };
  }

  /**
   * Helper to query installed cores from arduino-cli
   */
  public async listInstalledCores(): Promise<InstalledCore[]> {
    const arduinoCli = this.findArduinoCli();
    if (!arduinoCli) return [];

    try {
      const output = await this.runProcessCapture(arduinoCli, ['core', 'list', '--format', 'json']);
      const parsed = JSON.parse(output);
      if (Array.isArray(parsed)) {
        return parsed.map((c: any) => ({
          id: c.id || c.ID,
          installedVersion: c.installed_version || c.installedVersion || 'installed',
          latestVersion: c.latest_version || c.latestVersion,
          name: c.name || c.Name || c.id
        }));
      }
      return [];
    } catch {
      return [];
    }
  }

  /**
   * Initialize arduino-cli configuration with ESP32 & ESP8266 package indices
   */
  public async initArduinoConfig(arduinoCliPath: string): Promise<void> {
    const additionalUrls = [
      'https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json',
      'https://arduino.esp8266.com/stable/package_esp8266com_index.json'
    ].join(',');

    try {
      await this.runProcessCapture(arduinoCliPath, [
        'config',
        'init',
        '--additional-urls',
        additionalUrls,
        '--overwrite'
      ]);
    } catch (err: any) {
      // If config already exists, set the URLs
      await this.runProcessCapture(arduinoCliPath, [
        'config',
        'set',
        'board_manager.additional_urls',
        `["https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json","https://arduino.esp8266.com/stable/package_esp8266com_index.json"]`
      ]).catch(() => {});
    }
  }

  /**
   * Automated download and native installation of arduino-cli for current OS platform
   */
  public async downloadAndInstallArduinoCli(onLog?: (msg: string) => void): Promise<string> {
    const log = (msg: string) => {
      if (onLog) onLog(msg);
      console.log(`[ToolchainManager] ${msg}`);
    };

    await fs.ensureDir(this.binDir);

    const platform = process.platform;
    const arch = process.arch;
    const isWin = platform === 'win32';
    const binaryName = isWin ? 'arduino-cli.exe' : 'arduino-cli';
    const finalBinPath = path.join(this.binDir, binaryName);

    // Determine download URL
    let downloadUrl = '';
    let archiveName = '';

    if (platform === 'win32') {
      archiveName = 'arduino-cli_Windows_64bit.zip';
      downloadUrl = 'https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_Windows_64bit.zip';
    } else if (platform === 'linux') {
      if (arch === 'arm64') {
        archiveName = 'arduino-cli_Linux_ARM64.tar.gz';
        downloadUrl = 'https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_Linux_ARM64.tar.gz';
      } else {
        archiveName = 'arduino-cli_Linux_64bit.tar.gz';
        downloadUrl = 'https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_Linux_64bit.tar.gz';
      }
    } else if (platform === 'darwin') {
      archiveName = 'arduino-cli_macOS_64bit.tar.gz';
      downloadUrl = 'https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_macOS_64bit.tar.gz';
    } else {
      throw new Error(`Unsupported operating system: ${platform} ${arch}`);
    }

    log(`Downloading native Arduino CLI for ${platform} (${arch})...`);
    log(`Source URL: ${downloadUrl}`);

    const tempDir = path.join(this.toolsDir, 'temp_' + Date.now());
    await fs.ensureDir(tempDir);
    const archivePath = path.join(tempDir, archiveName);

    await this.downloadFile(downloadUrl, archivePath, (percent) => {
      log(`Download progress: ${percent.toFixed(1)}%`);
    });

    log(`Extracting ${archiveName} to ${this.binDir}...`);

    if (archiveName.endsWith('.zip')) {
      // Use PowerShell Expand-Archive on Windows
      const psCmd = `Expand-Archive -LiteralPath "${archivePath}" -DestinationPath "${tempDir}\\unzipped" -Force`;
      await this.runProcessCapture('powershell.exe', ['-NoProfile', '-Command', psCmd]);
      const extractedBin = path.join(tempDir, 'unzipped', binaryName);
      if (await fs.pathExists(extractedBin)) {
        await fs.copyFile(extractedBin, finalBinPath);
      } else {
        throw new Error(`Could not find ${binaryName} in downloaded archive`);
      }
    } else {
      // Use tar on Linux/macOS
      await this.runProcessCapture('tar', ['-xzf', archivePath, '-C', tempDir]);
      const extractedBin = path.join(tempDir, binaryName);
      if (await fs.pathExists(extractedBin)) {
        await fs.copyFile(extractedBin, finalBinPath);
        await fs.chmod(finalBinPath, 0o755);
      } else {
        throw new Error(`Could not find ${binaryName} in extracted archive`);
      }
    }

    // Cleanup temp
    await fs.remove(tempDir).catch(() => {});

    // Ensure final binary is executable
    if (!isWin) {
      await fs.chmod(finalBinPath, 0o755).catch(() => {});
    }

    this.cachedArduinoCliPath = finalBinPath;
    log(`Native Arduino CLI installed successfully at: ${finalBinPath}`);

    // Initialize config
    log(`Configuring package manager URLs for ESP32 and ESP8266...`);
    await this.initArduinoConfig(finalBinPath);

    return finalBinPath;
  }

  /**
   * Install specific core package (e.g. arduino:avr, esp32:esp32, esp8266:esp8266)
   */
  public async installCore(core: string, onLog?: (chunk: string) => void): Promise<boolean> {
    const arduinoCli = this.findArduinoCli();
    if (!arduinoCli) {
      throw new Error('Arduino CLI is not installed. Install Arduino CLI first.');
    }

    const log = (chunk: string) => {
      if (onLog) onLog(chunk);
      console.log(`[ToolchainManager] ${chunk.trim()}`);
    };

    log(`[STEP 1/2] Updating core indices...\n`);
    await this.runProcessStreaming(arduinoCli, ['core', 'update-index'], log);

    log(`\n[STEP 2/2] Installing core platform "${core}"...\n`);
    const code = await this.runProcessStreaming(arduinoCli, ['core', 'install', core], log);

    return code === 0;
  }

  private findInPath(name: string): string | null {
    const pathDirs = (process.env.PATH || '').split(path.delimiter);
    for (const p of pathDirs) {
      const cand = path.join(p, name);
      if (fs.existsSync(cand)) return cand;
    }
    return null;
  }

  private async getToolchainVersion(cmd: string, args: string[]): Promise<string> {
    try {
      const out = await this.runProcessCapture(cmd, args);
      const firstLine = out.split('\n')[0].trim();
      return firstLine.slice(0, 80);
    } catch {
      return 'installed';
    }
  }

  private runProcessCapture(cmd: string, args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      const proc = spawn(cmd, args, { shell: false });
      let out = '';
      let err = '';
      proc.stdout.on('data', (d) => { out += d.toString(); });
      proc.stderr.on('data', (d) => { err += d.toString(); });
      proc.on('close', (code) => {
        if (code === 0) resolve(out);
        else reject(new Error(err || `Command exited with code ${code}`));
      });
      proc.on('error', reject);
    });
  }

  private runProcessStreaming(cmd: string, args: string[], onChunk: (data: string) => void): Promise<number> {
    return new Promise((resolve, reject) => {
      const proc = spawn(cmd, args, { shell: false });
      proc.stdout.on('data', (d) => onChunk(d.toString()));
      proc.stderr.on('data', (d) => onChunk(d.toString()));
      proc.on('close', (code) => resolve(code ?? 0));
      proc.on('error', reject);
    });
  }

  private downloadFile(url: string, dest: string, onProgress?: (pct: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const getWithRedirect = (currentUrl: string) => {
        const client = currentUrl.startsWith('https') ? https : http;
        client.get(currentUrl, (res) => {
          if (res.statusCode && [301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
            getWithRedirect(res.headers.location);
            return;
          }

          if (res.statusCode !== 200) {
            reject(new Error(`Failed to download: HTTP ${res.statusCode}`));
            return;
          }

          const totalBytes = parseInt(res.headers['content-length'] || '0', 10);
          let receivedBytes = 0;
          const fileStream = fs.createWriteStream(dest);

          res.on('data', (chunk) => {
            receivedBytes += chunk.length;
            if (totalBytes > 0 && onProgress) {
              onProgress((receivedBytes / totalBytes) * 100);
            }
          });

          res.pipe(fileStream);

          fileStream.on('finish', () => {
            fileStream.close();
            resolve();
          });

          fileStream.on('error', (err) => {
            fs.unlink(dest, () => {});
            reject(err);
          });
        }).on('error', reject);
      };

      getWithRedirect(url);
    });
  }
}

export const toolchainManager = new ToolchainManagerService();
