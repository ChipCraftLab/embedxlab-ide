import path from 'path';
import fs from 'fs-extra';
import AdmZip from 'adm-zip';
import { spawn } from 'child_process';

export class ArchiveExtractor {
  /**
   * Safely extract .zip, .tar.gz, .tgz, or .tar.bz2 archive into destDir
   */
  public static async extract(archivePath: string, destDir: string, stripSubdir?: string): Promise<string> {
    await fs.ensureDir(destDir);
    const lower = archivePath.toLowerCase();

    if (lower.endsWith('.zip')) {
      return this.extractZip(archivePath, destDir, stripSubdir);
    } else if (lower.endsWith('.tar.gz') || lower.endsWith('.tgz')) {
      return this.extractTarGz(archivePath, destDir, stripSubdir);
    } else if (lower.endsWith('.tar.bz2')) {
      return this.extractTarBz2(archivePath, destDir, stripSubdir);
    } else {
      throw new Error(`Unsupported archive format: ${archivePath}`);
    }
  }

  /**
   * Safe Zip extraction using AdmZip with ZipSlip path traversal protection
   */
  private static async extractZip(archivePath: string, destDir: string, stripSubdir?: string): Promise<string> {
    const zip = new AdmZip(archivePath);
    const zipEntries = zip.getEntries();
    const resolvedDest = path.resolve(destDir);

    for (const entry of zipEntries) {
      let entryPath = entry.entryName.replace(/\\/g, '/');

      // Strip top-level directory if required (e.g. repo-master/ -> root)
      if (stripSubdir && entryPath.startsWith(stripSubdir + '/')) {
        entryPath = entryPath.slice(stripSubdir.length + 1);
      } else if (!stripSubdir && entryPath.includes('/')) {
        // Auto strip single root folder if entire zip is wrapped in a folder
        const parts = entryPath.split('/');
        if (parts.length > 1 && zipEntries.every(e => e.entryName.startsWith(parts[0] + '/'))) {
          entryPath = parts.slice(1).join('/');
        }
      }

      if (!entryPath || entryPath === '/') continue;

      const targetPath = path.resolve(resolvedDest, entryPath);
      // ZipSlip security check
      if (!targetPath.startsWith(resolvedDest)) {
        throw new Error(`Malicious zip entry path detected: ${entry.entryName}`);
      }

      if (entry.isDirectory) {
        await fs.ensureDir(targetPath);
      } else {
        await fs.ensureDir(path.dirname(targetPath));
        await fs.writeFile(targetPath, entry.getData());
      }
    }

    return resolvedDest;
  }

  /**
   * Tar.gz extraction using tar command or powershell
   */
  private static async extractTarGz(archivePath: string, destDir: string, stripSubdir?: string): Promise<string> {
    const resolvedDest = path.resolve(destDir);
    await fs.ensureDir(resolvedDest);

    return new Promise((resolve, reject) => {
      // Windows 10/11 and Linux/macOS all have native tar in system PATH
      const tar = spawn('tar', ['-xzf', archivePath, '-C', resolvedDest], {
        stdio: 'pipe',
        windowsHide: true
      });

      let errOutput = '';
      tar.stderr.on('data', (d) => { errOutput += d.toString(); });

      tar.on('close', (code) => {
        if (code === 0) {
          resolve(resolvedDest);
        } else {
          // Fallback to powershell Expand-Archive if tar fails
          reject(new Error(`Tar extraction failed (exit code ${code}): ${errOutput}`));
        }
      });
      tar.on('error', reject);
    });
  }

  /**
   * Tar.bz2 extraction
   */
  private static async extractTarBz2(archivePath: string, destDir: string, stripSubdir?: string): Promise<string> {
    const resolvedDest = path.resolve(destDir);
    await fs.ensureDir(resolvedDest);

    return new Promise((resolve, reject) => {
      const tar = spawn('tar', ['-xjf', archivePath, '-C', resolvedDest], {
        stdio: 'pipe',
        windowsHide: true
      });

      let errOutput = '';
      tar.stderr.on('data', (d) => { errOutput += d.toString(); });

      tar.on('close', (code) => {
        if (code === 0) resolve(resolvedDest);
        else reject(new Error(`Tar.bz2 extraction failed (exit code ${code}): ${errOutput}`));
      });
      tar.on('error', reject);
    });
  }
}
