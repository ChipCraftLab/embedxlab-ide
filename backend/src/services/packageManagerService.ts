import path from 'path';
import fs from 'fs-extra';
import { spawn } from 'child_process';
import { EventEmitter } from 'events';

export interface SdkPackage {
  id: string;
  name: string;
  vendor: string;
  version: string;
  description: string;
  category: 'cmsis' | 'hal' | 'middleware';
  url: string;
  repo: string;
  targetFilter: string[];
  extractSubdir?: string;
  includes: string[];
  status?: 'installed' | 'available' | 'downloading' | 'error';
  progressPercent?: number;
  statusMessage?: string;
  sizeBytes?: number;
  installedPath?: string;
  isCustom?: boolean;
}

const CACHE_DIR = path.resolve(process.cwd(), 'cache/packages');
const DOWNLOADS_DIR = path.resolve(process.cwd(), 'cache/downloads');
const MANIFEST_PATH = path.resolve(__dirname, '../config/packageManifest.json');
const CORE_DIR = path.resolve(process.cwd(), '../mbed-ce-core');

export class PackageManagerService extends EventEmitter {
  private packages: Map<string, SdkPackage> = new Map();
  private activeDownloads: Map<string, { percent: number; message: string }> = new Map();

  constructor() {
    super();
    this.init();
  }

  private async init() {
    await fs.ensureDir(CACHE_DIR);
    await fs.ensureDir(DOWNLOADS_DIR);
    await this.loadManifest();
    await this.seedPreinstalledPackages();
  }

  public async loadManifest(): Promise<SdkPackage[]> {
    try {
      if (await fs.pathExists(MANIFEST_PATH)) {
        const list: SdkPackage[] = await fs.readJson(MANIFEST_PATH);
        for (const pkg of list) {
          const pkgDir = path.join(CACHE_DIR, pkg.id);
          const isInstalled = (await fs.pathExists(pkgDir)) && (await fs.readdir(pkgDir)).length > 0;
          
          let sizeBytes = 0;
          if (isInstalled) {
            sizeBytes = await this.getDirSize(pkgDir);
          }

          const active = this.activeDownloads.get(pkg.id);
          this.packages.set(pkg.id, {
            ...pkg,
            status: active ? 'downloading' : isInstalled ? 'installed' : 'available',
            progressPercent: active ? active.percent : isInstalled ? 100 : 0,
            statusMessage: active ? active.message : isInstalled ? 'Ready' : 'Not installed',
            sizeBytes,
            installedPath: isInstalled ? pkgDir : undefined
          });
        }
      }
    } catch (err) {
      console.error('Failed to load package manifest:', err);
    }
    return this.getAllPackages();
  }

  public getAllPackages(): SdkPackage[] {
    return Array.from(this.packages.values());
  }

  public getPackage(id: string): SdkPackage | undefined {
    return this.packages.get(id);
  }

  /**
   * Seed pre-installed core CMSIS & vendor files from local workspace so that
   * the IDE is 100% operational offline immediately.
   */
  public async seedPreinstalledPackages() {
    try {
      const mbedOsDir = path.join(CORE_DIR, 'mbed-os');
      if (!(await fs.pathExists(mbedOsDir))) return;

      // 1. Seed cmsis-core package
      const cmsisDir = path.join(CACHE_DIR, 'cmsis-core');
      if (!(await fs.pathExists(cmsisDir)) || (await fs.readdir(cmsisDir)).length === 0) {
        await fs.ensureDir(cmsisDir);
        const files = await fs.readdir(mbedOsDir);
        for (const f of files) {
          if (f.startsWith('core_') || f.startsWith('cmsis_')) {
            await fs.copy(path.join(mbedOsDir, f), path.join(cmsisDir, f));
          }
        }
      }

      // 2. Seed nxp-mcux-kl27z package
      const nxpDir = path.join(CACHE_DIR, 'nxp-mcux-kl27z');
      if (!(await fs.pathExists(nxpDir)) || (await fs.readdir(nxpDir)).length === 0) {
        await fs.ensureDir(nxpDir);
        const driversDir = path.join(mbedOsDir, 'drivers');
        if (await fs.pathExists(driversDir)) {
          await fs.copy(driversDir, path.join(nxpDir, 'drivers'));
        }
        const kl27Files = ['MKL27Z644.h', 'MKL27Z644_features.h', 'board.h', 'pin_mux.h', 'clock_config.h', 'system_MKL27Z644.h'];
        for (const f of kl27Files) {
          if (await fs.pathExists(path.join(mbedOsDir, f))) {
            await fs.copy(path.join(mbedOsDir, f), path.join(nxpDir, f));
          }
        }
      }

      // 3. Seed lpc1768-cmsis package
      const lpcDir = path.join(CACHE_DIR, 'lpc1768-cmsis');
      if (!(await fs.pathExists(lpcDir)) || (await fs.readdir(lpcDir)).length === 0) {
        await fs.ensureDir(lpcDir);
        const targetsDir = path.join(mbedOsDir, 'targets');
        if (await fs.pathExists(targetsDir)) {
          await fs.copy(targetsDir, path.join(lpcDir, 'targets'));
        }
      }

      // 4. Seed stm32f4-hal package
      const stmDir = path.join(CACHE_DIR, 'stm32f4-hal');
      if (!(await fs.pathExists(stmDir)) || (await fs.readdir(stmDir)).length === 0) {
        await fs.ensureDir(stmDir);
        await fs.ensureDir(path.join(stmDir, 'Drivers/STM32F4xx_HAL_Driver/Inc'));
        await fs.ensureDir(path.join(stmDir, 'Drivers/CMSIS/Device/ST/STM32F4xx/Include'));
        // Copy core CMSIS to stm32 include
        const files = await fs.readdir(mbedOsDir);
        for (const f of files) {
          if (f.startsWith('core_cm4') || f.startsWith('cmsis_')) {
            await fs.copy(path.join(mbedOsDir, f), path.join(stmDir, 'Drivers/CMSIS/Include', f));
          }
        }
      }

      await this.loadManifest();
    } catch (err) {
      console.error('Error seeding pre-installed packages:', err);
    }
  }

  /**
   * Download package from public repository with progress reporting
   */
  public async downloadPackage(packageId: string): Promise<boolean> {
    const pkg = this.packages.get(packageId);
    if (!pkg) throw new Error(`Package ${packageId} not found in manifest`);

    const destDir = path.join(CACHE_DIR, packageId);
    const zipPath = path.join(DOWNLOADS_DIR, `${packageId}.zip`);

    this.activeDownloads.set(packageId, { percent: 10, message: 'Connecting to repository...' });
    pkg.status = 'downloading';
    pkg.progressPercent = 10;
    pkg.statusMessage = 'Connecting to repository...';
    this.emit('progress', { packageId, percent: 10, message: 'Connecting to repository...' });

    try {
      // 1. Download ZIP
      this.updateProgress(packageId, 25, `Downloading ${pkg.name} from ${pkg.repo}...`);

      const response = await fetch(pkg.url);
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status} downloading ${pkg.url}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      await fs.writeFile(zipPath, buffer);

      this.updateProgress(packageId, 70, `Extracting ${pkg.name} archive...`);

      // 2. Extract Archive via native Windows Expand-Archive
      await fs.ensureDir(destDir);
      await this.extractZip(zipPath, destDir);

      // Clean up download archive
      await fs.remove(zipPath);

      const size = await this.getDirSize(destDir);
      pkg.status = 'installed';
      pkg.progressPercent = 100;
      pkg.statusMessage = 'Installation Complete';
      pkg.sizeBytes = size;
      pkg.installedPath = destDir;
      this.activeDownloads.delete(packageId);

      this.emit('progress', { packageId, percent: 100, message: 'Installed' });
      return true;
    } catch (err: any) {
      console.error(`Download failed for ${packageId}:`, err);
      pkg.status = 'error';
      pkg.statusMessage = `Failed: ${err.message}`;
      this.activeDownloads.delete(packageId);
      this.emit('error', { packageId, error: err.message });
      throw err;
    }
  }

  /**
   * Import custom offline ZIP archive uploaded by user
   */
  public async importCustomZip(
    customId: string,
    name: string,
    vendor: string,
    category: 'cmsis' | 'hal',
    zipBuffer: Buffer
  ): Promise<SdkPackage> {
    const pkgId = customId.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const destDir = path.join(CACHE_DIR, pkgId);
    const tempZip = path.join(DOWNLOADS_DIR, `${pkgId}_custom.zip`);

    await fs.writeFile(tempZip, zipBuffer);
    await fs.ensureDir(destDir);
    await this.extractZip(tempZip, destDir);
    await fs.remove(tempZip);

    const size = await this.getDirSize(destDir);

    const newPkg: SdkPackage = {
      id: pkgId,
      name: name || `Custom SDK (${pkgId})`,
      vendor: vendor || 'Custom',
      version: 'Custom-1.0',
      description: `User-imported custom ${category.toUpperCase()} package archive.`,
      category,
      url: '',
      repo: 'Local Custom Archive',
      targetFilter: ['*'],
      includes: ['.', 'include', 'Inc', 'Drivers'],
      status: 'installed',
      progressPercent: 100,
      statusMessage: 'Custom Package Ready',
      sizeBytes: size,
      installedPath: destDir,
      isCustom: true
    };

    this.packages.set(pkgId, newPkg);
    this.emit('packageAdded', newPkg);
    return newPkg;
  }

  private extractZip(zipPath: string, destDir: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // Use PowerShell Expand-Archive for native, rock-solid extraction on Windows
      const psCmd = `Expand-Archive -LiteralPath "${zipPath}" -DestinationPath "${destDir}" -Force`;
      const proc = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psCmd]);

      let errOutput = '';
      proc.stderr?.on('data', (d) => {
        errOutput += d.toString();
      });

      proc.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Extraction failed with code ${code}: ${errOutput}`));
        }
      });

      proc.on('error', (err) => {
        reject(err);
      });
    });
  }

  private updateProgress(packageId: string, percent: number, message: string) {
    this.activeDownloads.set(packageId, { percent, message });
    const pkg = this.packages.get(packageId);
    if (pkg) {
      pkg.progressPercent = percent;
      pkg.statusMessage = message;
    }
    this.emit('progress', { packageId, percent, message });
  }

  private async getDirSize(dirPath: string): Promise<number> {
    let total = 0;
    try {
      const items = await fs.readdir(dirPath, { withFileTypes: true });
      for (const item of items) {
        const full = path.join(dirPath, item.name);
        if (item.isDirectory()) {
          total += await this.getDirSize(full);
        } else {
          const stat = await fs.stat(full);
          total += stat.size;
        }
      }
    } catch {
      // ignore
    }
    return total;
  }
}

export const packageManager = new PackageManagerService();
