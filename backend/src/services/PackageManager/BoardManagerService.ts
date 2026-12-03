import path from 'path';
import fs from 'fs-extra';
import https from 'https';
import http from 'http';
import { EventEmitter } from 'events';
import { spawn } from 'child_process';
import { ArchiveExtractor } from './ArchiveExtractor';

export interface BoardPlatform {
  id: string;
  name: string;
  architecture: string;
  category: string;
  version: string;
  versions: string[];
  maintainer: string;
  website: string;
  url: string;
  archiveFileName: string;
  checksum: string;
  size: number;
  boards: { name: string; fqbn: string }[];
  toolsDependencies?: { name: string; version: string; packager: string }[];
  status: 'installed' | 'available' | 'installing' | 'error';
  progressPercent?: number;
  statusMessage?: string;
  installedPath?: string;
  isCustom?: boolean;
}

const CACHE_DIR = path.resolve(process.cwd(), '../cache/boards');
const DOWNLOADS_DIR = path.resolve(process.cwd(), '../cache/downloads');
const DEFAULT_INDEX_PATH = path.resolve(__dirname, '../../config/package_index.json');

// User Arduino15 packages directory on Windows for zero-download local discovery
const USER_HOME = process.env.USERPROFILE || process.env.HOME || '';
const ARDUINO15_PACKAGES_DIR = path.join(USER_HOME, 'AppData', 'Local', 'Arduino15', 'packages');

export class BoardManagerService extends EventEmitter {
  private platforms: Map<string, BoardPlatform> = new Map();
  private activeJobs: Map<string, { percent: number; message: string }> = new Map();

  constructor() {
    super();
    this.init();
  }

  private async init() {
    await fs.ensureDir(CACHE_DIR);
    await fs.ensureDir(DOWNLOADS_DIR);
    await this.loadPlatforms();
  }

  public async loadPlatforms(searchQuery?: string): Promise<BoardPlatform[]> {
    // 1. Seed standard known high-performance cores
    const defaultPlatforms: BoardPlatform[] = [
      {
        id: 'esp8266:esp8266',
        name: 'ESP8266 Community Core',
        architecture: 'esp8266',
        category: 'Espressif',
        version: '3.1.2',
        versions: ['3.1.2', '3.1.1', '3.0.2'],
        maintainer: 'ESP8266 Community',
        website: 'https://github.com/esp8266/Arduino',
        url: 'https://github.com/esp8266/Arduino/releases/download/3.1.2/esp8266-3.1.2.zip',
        archiveFileName: 'esp8266-3.1.2.zip',
        checksum: 'SHA-256:esp8266core312',
        size: 38400000,
        boards: [
          { name: 'NodeMCU 1.0 (ESP-12E Module)', fqbn: 'esp8266:esp8266:nodemcuv2' },
          { name: 'NodeMCU 0.9 (ESP-12 Module)', fqbn: 'esp8266:esp8266:nodemcu' },
          { name: 'Generic ESP8266 Module', fqbn: 'esp8266:esp8266:generic' },
          { name: 'WeMos D1 R1 / R2 / Mini', fqbn: 'esp8266:esp8266:d1_mini' }
        ],
        status: 'available'
      },
      {
        id: 'esp32:esp32',
        name: 'ESP32 Arduino Core',
        architecture: 'esp32',
        category: 'Espressif',
        version: '3.0.7',
        versions: ['3.0.7', '3.0.4', '2.0.17'],
        maintainer: 'Espressif Systems',
        website: 'https://github.com/espressif/arduino-esp32',
        url: 'https://github.com/espressif/arduino-esp32/releases/download/3.0.7/esp32-3.0.7.zip',
        archiveFileName: 'esp32-3.0.7.zip',
        checksum: 'SHA-256:esp32core307',
        size: 89000000,
        boards: [
          { name: 'ESP32-WROOM-32 Dev Module', fqbn: 'esp32:esp32:esp32' },
          { name: 'ESP32-CAM (AI-Thinker)', fqbn: 'esp32:esp32:esp32cam' },
          { name: 'ESP32-S3 Dev Module', fqbn: 'esp32:esp32:esp32s3' },
          { name: 'ESP32-C3 Dev Module', fqbn: 'esp32:esp32:esp32c3' },
          { name: 'ESP32-C6 Dev Module', fqbn: 'esp32:esp32:esp32c6' }
        ],
        status: 'available'
      },
      {
        id: 'arduino:avr',
        name: 'Arduino AVR Boards (Official)',
        architecture: 'avr',
        category: 'Arduino',
        version: '1.8.7',
        versions: ['1.8.7', '1.8.6', '1.8.5'],
        maintainer: 'Arduino LLC',
        website: 'https://www.arduino.cc/',
        url: 'https://downloads.arduino.cc/cores/avr-1.8.7.tar.bz2',
        archiveFileName: 'avr-1.8.7.tar.bz2',
        checksum: 'SHA-256:avrcore187',
        size: 5200000,
        boards: [
          { name: 'Arduino Uno R3', fqbn: 'arduino:avr:uno' },
          { name: 'Arduino Nano (ATmega328P)', fqbn: 'arduino:avr:nano' },
          { name: 'Arduino Mega 2560', fqbn: 'arduino:avr:mega' },
          { name: 'Arduino Leonardo', fqbn: 'arduino:avr:leonardo' }
        ],
        status: 'available'
      },
      {
        id: 'STMicroelectronics:stm32',
        name: 'STM32 MCU Core (STM32Duino)',
        architecture: 'stm32',
        category: 'STMicroelectronics',
        version: '2.8.1',
        versions: ['2.8.1', '2.7.1', '2.6.0'],
        maintainer: 'STMicroelectronics',
        website: 'https://github.com/stm32duino/Arduino_Core_STM32',
        url: 'https://github.com/stm32duino/Arduino_Core_STM32/archive/refs/tags/2.8.1.zip',
        archiveFileName: 'Arduino_Core_STM32-2.8.1.zip',
        checksum: 'SHA-256:stm32core281',
        size: 42000000,
        boards: [
          { name: 'Nucleo-64 F401RE', fqbn: 'STMicroelectronics:stm32:Nucleo_64:pnum=NUCLEO_F401RE' },
          { name: 'Nucleo-144 F429ZI', fqbn: 'STMicroelectronics:stm32:Nucleo_144:pnum=NUCLEO_F429ZI' },
          { name: 'Discovery F407VG', fqbn: 'STMicroelectronics:stm32:DISCO_F407VG' },
          { name: 'Generic STM32F103C8 (BluePill)', fqbn: 'STMicroelectronics:stm32:GenF1:pnum=BLUEPILL_F103C8' }
        ],
        status: 'available'
      },
      {
        id: 'rp2040:rp2040',
        name: 'Raspberry Pi Pico RP2040 Core (Earle Philhower)',
        architecture: 'rp2040',
        category: 'Raspberry Pi',
        version: '4.4.1',
        versions: ['4.4.1', '3.9.5', '3.7.2'],
        maintainer: 'Earle F. Philhower, III',
        website: 'https://github.com/earlephilhower/arduino-pico',
        url: 'https://github.com/earlephilhower/arduino-pico/releases/download/4.4.1/rp2040-4.4.1.zip',
        archiveFileName: 'rp2040-4.4.1.zip',
        checksum: 'SHA-256:rp2040core441',
        size: 32000000,
        boards: [
          { name: 'Raspberry Pi Pico (RP2040)', fqbn: 'rp2040:rp2040:rpipico' },
          { name: 'Raspberry Pi Pico W', fqbn: 'rp2040:rp2040:rpipicow' },
          { name: 'Adafruit Feather RP2040', fqbn: 'rp2040:rp2040:adafruit_feather' }
        ],
        status: 'available'
      }
    ];

    for (const p of defaultPlatforms) {
      this.platforms.set(p.id, p);
    }

    // 2. Discover locally installed cores on the server
    await this.detectLocalCores();

    // 3. If searchQuery >= 3 chars, perform live search via arduino-cli
    if (searchQuery && searchQuery.trim().length >= 3) {
      try {
        const livePlatforms = await this.queryArduinoCliCores(searchQuery.trim());
        for (const lp of livePlatforms) {
          if (!this.platforms.has(lp.id)) {
            this.platforms.set(lp.id, lp);
          }
        }
      } catch (_) {}
    }

    return this.getAllPlatforms();
  }

  /**
   * Query official Arduino board package registry using arduino-cli
   */
  private queryArduinoCliCores(searchQuery: string): Promise<BoardPlatform[]> {
    return new Promise((resolve) => {
      const cliPath = 'C:\\Program Files\\Arduino IDE\\resources\\app\\lib\\backend\\resources\\arduino-cli.exe';
      const args = ['core', 'search', searchQuery, '--format', 'json'];

      const proc = spawn(cliPath, args, { windowsHide: true });
      let output = '';

      proc.stdout.on('data', (d) => { output += d.toString(); });
      proc.on('close', (code) => {
        if (code !== 0 || !output.trim()) {
          return resolve([]);
        }
        try {
          const parsed = JSON.parse(output);
          const results: BoardPlatform[] = [];
          const rawList = Array.isArray(parsed) ? parsed : (parsed.platforms || []);

          for (const item of rawList) {
            const releases = item.releases || {};
            const releaseKeys = Object.keys(releases).sort().reverse();
            const latestKey = releaseKeys[0] || item.latest_version || '1.0.0';
            const latest = releases[latestKey] || {};
            const boards = (latest.boards || []).map((b: any) => ({
              name: b.name || 'Board',
              fqbn: b.fqbn || `${item.id}:${b.name?.toLowerCase().replace(/[^a-z0-9]/g, '_')}`
            }));

            const arch = item.id.includes(':') ? item.id.split(':')[1] : item.id;

            results.push({
              id: item.id,
              name: latest.name || item.id,
              architecture: arch,
              category: item.maintainer || 'Community',
              version: latestKey,
              versions: releaseKeys.length > 0 ? releaseKeys : [latestKey],
              maintainer: item.maintainer || 'Community',
              website: item.website || '',
              url: `https://downloads.arduino.cc/cores/${arch}-${latestKey}.tar.bz2`,
              archiveFileName: `${arch}-${latestKey}.tar.bz2`,
              checksum: '',
              size: 25000000,
              boards: boards.length > 0 ? boards : [{ name: `${arch.toUpperCase()} Generic`, fqbn: `${item.id}:generic` }],
              status: item.installed_version ? 'installed' : 'available',
              statusMessage: item.installed_version ? `Installed (v${item.installed_version})` : 'Available'
            });
          }
          resolve(results);
        } catch (_) {
          resolve([]);
        }
      });

      proc.on('error', () => resolve([]));
    });
  }

  /**
   * Import custom hardware core platform from a 3rd-party .ZIP archive
   */
  public async importZipPlatform(zipBuffer: Buffer, originalFilename?: string): Promise<{ success: boolean; platform: BoardPlatform }> {
    await fs.ensureDir(CACHE_DIR);
    await fs.ensureDir(DOWNLOADS_DIR);

    const tempZipName = `import-board-${Date.now()}.zip`;
    const tempZipPath = path.join(DOWNLOADS_DIR, tempZipName);
    await fs.writeFile(tempZipPath, zipBuffer);

    const stagingDir = path.join(DOWNLOADS_DIR, `staging-board-${Date.now()}`);
    await fs.ensureDir(stagingDir);
    await ArchiveExtractor.extract(tempZipPath, stagingDir);

    let boardName = (originalFilename || 'CustomBoardCore').replace(/\.zip$/i, '').replace(/[^a-zA-Z0-9_\-]/g, '_');
    let boardArch = boardName.toLowerCase();
    let boardMaintainer = 'Third-Party / Custom';
    let boardsList: { name: string; fqbn: string }[] = [];

    // Check for boards.txt or platform.txt in staging
    const findBoardTxt = async (dir: string): Promise<string | null> => {
      const p = path.join(dir, 'boards.txt');
      if (await fs.pathExists(p)) return p;
      const sub = await fs.readdir(dir);
      for (const s of sub) {
        const full = path.join(dir, s);
        if ((await fs.stat(full)).isDirectory()) {
          const subP = path.join(full, 'boards.txt');
          if (await fs.pathExists(subP)) return subP;
        }
      }
      return null;
    };

    const boardsTxtPath = await findBoardTxt(stagingDir);
    let rootToCopy = stagingDir;

    if (boardsTxtPath) {
      rootToCopy = path.dirname(boardsTxtPath);
      const txt = await fs.readFile(boardsTxtPath, 'utf-8');
      const lines = txt.split('\n');
      for (const line of lines) {
        const m = line.match(/^([a-zA-Z0-9_]+)\.name=([^\r\n]+)/);
        if (m) {
          boardsList.push({ name: m[2].trim(), fqbn: `custom:${boardArch}:${m[1]}` });
        }
      }
    } else {
      const subs = await fs.readdir(stagingDir);
      if (subs.length === 1 && (await fs.stat(path.join(stagingDir, subs[0]))).isDirectory()) {
        rootToCopy = path.join(stagingDir, subs[0]);
      }
    }

    if (boardsList.length === 0) {
      boardsList.push({ name: `${boardName} Board`, fqbn: `custom:${boardArch}:board` });
    }

    const finalDestDir = path.join(CACHE_DIR, boardArch);
    await fs.remove(finalDestDir);
    await fs.copy(rootToCopy, finalDestDir);

    await fs.remove(stagingDir);
    await fs.remove(tempZipPath);

    const platformId = `custom:${boardArch}`;
    const importedPlatform: BoardPlatform = {
      id: platformId,
      name: boardName,
      architecture: boardArch,
      category: 'Custom / Imported',
      version: '1.0.0',
      versions: ['1.0.0'],
      maintainer: boardMaintainer,
      website: '',
      url: '',
      archiveFileName: `${boardArch}.zip`,
      checksum: '',
      size: zipBuffer.length,
      boards: boardsList,
      status: 'installed',
      statusMessage: 'Installed from custom .ZIP',
      installedPath: finalDestDir,
      isCustom: true
    };

    this.platforms.set(platformId, importedPlatform);

    return {
      success: true,
      platform: importedPlatform
    };
  }

  /**
   * Detect installed hardware cores in Arduino15 or local cache via arduino-cli
   */
  private async detectLocalCores() {
    // 1. Run arduino-cli core list to discover ALL installed platform cores
    try {
      const cliPath = 'C:\\Program Files\\Arduino IDE\\resources\\app\\lib\\backend\\resources\\arduino-cli.exe';
      const proc = spawn(cliPath, ['core', 'list', '--format', 'json'], { windowsHide: true });
      let output = '';

      proc.stdout.on('data', (d) => { output += d.toString(); });
      await new Promise<void>((resolve) => {
        proc.on('close', (code) => {
          if (code === 0 && output.trim()) {
            try {
              const parsed = JSON.parse(output);
              const list = Array.isArray(parsed) ? parsed : (parsed.platforms || []);
              for (const item of list) {
                const arch = item.id.includes(':') ? item.id.split(':')[1] : item.id;
                const releases = item.releases || {};
                const installedVer = item.installed_version || Object.keys(releases)[0] || '1.0.0';
                const releaseInfo = releases[installedVer] || {};
                const boards = (releaseInfo.boards || []).map((b: any) => ({
                  name: b.name || 'Board',
                  fqbn: b.fqbn || `${item.id}:${b.name?.toLowerCase().replace(/[^a-z0-9]/g, '_')}`
                }));

                // If Renesas RA4M1 Arduino Uno R4 core is detected
                if (item.id === 'arduino:renesas_uno' && boards.length === 0) {
                  boards.push(
                    { name: 'Arduino Uno R4 Minima', fqbn: 'arduino:renesas_uno:minima' },
                    { name: 'Arduino Uno R4 WiFi', fqbn: 'arduino:renesas_uno:unor4wifi' }
                  );
                }

                this.platforms.set(item.id, {
                  id: item.id,
                  name: releaseInfo.name || item.id,
                  architecture: arch,
                  category: item.maintainer || 'Arduino',
                  version: installedVer,
                  versions: [installedVer],
                  maintainer: item.maintainer || 'Official',
                  website: item.website || '',
                  url: '',
                  archiveFileName: '',
                  checksum: '',
                  size: 50000000,
                  boards: boards.length > 0 ? boards : [{ name: `${arch.toUpperCase()} Board`, fqbn: `${item.id}:generic` }],
                  status: 'installed',
                  statusMessage: `Installed (v${installedVer})`
                });
              }
            } catch (_) {}
          }
          resolve();
        });
        proc.on('error', () => resolve());
      });
    } catch (_) {}

    // 2. Direct filesystem fallback check for ESP8266
    const esp8266Local = path.join(ARDUINO15_PACKAGES_DIR, 'esp8266', 'hardware', 'esp8266', '3.1.2');
    if (await fs.pathExists(esp8266Local)) {
      const p = this.platforms.get('esp8266:esp8266');
      if (p) {
        p.status = 'installed';
        p.installedPath = esp8266Local;
        p.statusMessage = 'Installed & Active (Core v3.1.2)';
      }
    }

    // 3. Direct filesystem fallback check for Renesas Uno R4
    const renesasLocal = path.join(ARDUINO15_PACKAGES_DIR, 'arduino', 'hardware', 'renesas_uno');
    if (await fs.pathExists(renesasLocal)) {
      const subDirs = await fs.readdir(renesasLocal);
      const ver = subDirs[0] || '1.2.0';
      this.platforms.set('arduino:renesas_uno', {
        id: 'arduino:renesas_uno',
        name: 'Arduino Renesas RA4M1 Boards (Uno R4)',
        architecture: 'renesas_uno',
        category: 'Arduino',
        version: ver,
        versions: [ver],
        maintainer: 'Arduino LLC',
        website: 'https://www.arduino.cc/',
        url: '',
        archiveFileName: '',
        checksum: '',
        size: 65000000,
        boards: [
          { name: 'Arduino Uno R4 Minima', fqbn: 'arduino:renesas_uno:minima' },
          { name: 'Arduino Uno R4 WiFi', fqbn: 'arduino:renesas_uno:unor4wifi' }
        ],
        status: 'installed',
        statusMessage: `Installed & Active (Renesas RA4M1 v${ver})`,
        installedPath: path.join(renesasLocal, ver)
      });
    }

    // 4. Check CACHE_DIR for downloaded/installed packages
    for (const [id, platform] of this.platforms.entries()) {
      const cachedDir = path.join(CACHE_DIR, platform.architecture);
      if (await fs.pathExists(cachedDir)) {
        platform.status = 'installed';
        platform.installedPath = cachedDir;
        platform.statusMessage = `Installed in local cache (${platform.version})`;
      }
    }
  }

  public getAllPlatforms(): BoardPlatform[] {
    return Array.from(this.platforms.values());
  }

  public getPlatform(id: string): BoardPlatform | undefined {
    return this.platforms.get(id);
  }

  /**
   * Download and install a board core platform
   */
  public async installPlatform(id: string, version?: string): Promise<BoardPlatform> {
    const platform = this.platforms.get(id);
    if (!platform) {
      throw new Error(`Board platform "${id}" not found.`);
    }

    const targetVersion = version || platform.version;
    const destDir = path.join(CACHE_DIR, platform.architecture);
    const archivePath = path.join(DOWNLOADS_DIR, `${platform.architecture}-${targetVersion}.zip`);

    platform.status = 'installing';
    platform.progressPercent = 0;
    platform.statusMessage = `Starting download for ${platform.name} v${targetVersion}...`;
    this.emit('progress', { id, percent: 0, message: platform.statusMessage });

    try {
      // 1. Check if archive exists in downloads cache, if not download
      if (!(await fs.pathExists(archivePath))) {
        await this.downloadFile(platform.url, archivePath, (percent) => {
          platform.progressPercent = Math.round(percent * 0.8);
          platform.statusMessage = `Downloading core archive (${platform.progressPercent}%)...`;
          this.emit('progress', { id, percent: platform.progressPercent, message: platform.statusMessage });
        });
      }

      // 2. Extract into destDir
      platform.statusMessage = 'Extracting toolchain & hardware core files...';
      this.emit('progress', { id, percent: 85, message: platform.statusMessage });

      await ArchiveExtractor.extract(archivePath, destDir);

      platform.status = 'installed';
      platform.version = targetVersion;
      platform.progressPercent = 100;
      platform.installedPath = destDir;
      platform.statusMessage = `Installed successfully (v${targetVersion})`;
      this.emit('progress', { id, percent: 100, message: platform.statusMessage });

      return platform;
    } catch (err: any) {
      platform.status = 'error';
      platform.statusMessage = `Install failed: ${err.message}`;
      this.emit('error', { id, message: err.message });
      throw err;
    }
  }

  /**
   * Uninstall / remove a board core platform
   */
  public async uninstallPlatform(id: string): Promise<BoardPlatform> {
    const platform = this.platforms.get(id);
    if (!platform) throw new Error(`Board platform "${id}" not found.`);

    if (platform.installedPath && (await fs.pathExists(platform.installedPath))) {
      // Don't delete system AppData if pre-installed, only delete CACHE_DIR
      if (platform.installedPath.includes(CACHE_DIR)) {
        await fs.remove(platform.installedPath);
      }
    }

    platform.status = 'available';
    platform.progressPercent = 0;
    platform.statusMessage = 'Not installed';
    platform.installedPath = undefined;
    this.emit('uninstalled', { id });
    return platform;
  }

  /**
   * Safe streaming file download
   */
  private downloadFile(url: string, destPath: string, onProgress: (percent: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const file = fs.createWriteStream(destPath);
      const getter = url.startsWith('https') ? https : http;

      const request = getter.get(url, { headers: { 'User-Agent': 'EmbedXLab-IDE-PackageManager' } }, (res) => {
        // Handle HTTP redirects (301, 302, 307)
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          file.close();
          fs.unlinkSync(destPath);
          return resolve(this.downloadFile(res.headers.location, destPath, onProgress));
        }

        if (res.statusCode !== 200) {
          file.close();
          fs.unlinkSync(destPath);
          return reject(new Error(`Server returned HTTP status ${res.statusCode}`));
        }

        const totalBytes = parseInt(res.headers['content-length'] || '0', 10);
        let receivedBytes = 0;

        res.on('data', (chunk) => {
          receivedBytes += chunk.length;
          if (totalBytes > 0) {
            onProgress((receivedBytes / totalBytes) * 100);
          }
        });

        res.pipe(file);

        file.on('finish', () => {
          file.close();
          resolve();
        });
      });

      request.on('error', (err) => {
        file.close();
        if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
        reject(err);
      });
    });
  }
}

export const boardManager = new BoardManagerService();
