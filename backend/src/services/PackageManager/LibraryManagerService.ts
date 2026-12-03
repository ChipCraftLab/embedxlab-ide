import path from 'path';
import fs from 'fs-extra';
import https from 'https';
import http from 'http';
import { EventEmitter } from 'events';
import { spawn } from 'child_process';
import { ArchiveExtractor } from './ArchiveExtractor';

export interface ArduinoLibrary {
  name: string;
  version: string;
  author: string;
  maintainer: string;
  sentence: string;
  paragraph: string;
  website: string;
  category: string;
  architectures: string[];
  types: string[];
  url: string;
  archiveFileName: string;
  size: number;
  checksum: string;
  dependencies?: { name: string; version?: string }[];
  versions: string[];
  installedVersion?: string;
  isInstalled?: boolean;
}

const CACHE_DIR = path.resolve(process.cwd(), '../cache/libraries');
const DOWNLOADS_DIR = path.resolve(process.cwd(), '../cache/downloads');
const PROJECTS_DIR = path.resolve(process.cwd(), '../projects');

// User Arduino libraries directory on Windows for instant discovery
const USER_HOME = process.env.USERPROFILE || process.env.HOME || '';
const ARDUINO_DOCS_LIBS_DIR = path.join(USER_HOME, 'Documents', 'Arduino', 'libraries');

export class LibraryManagerService extends EventEmitter {
  private libraryCatalog: Map<string, ArduinoLibrary> = new Map();
  private catalogList: ArduinoLibrary[] = [];

  constructor() {
    super();
    this.init();
  }

  private async init() {
    await fs.ensureDir(CACHE_DIR);
    await fs.ensureDir(DOWNLOADS_DIR);
    await this.seedStandardCatalog();
  }

  /**
   * Seed curated catalog of top Arduino & ESP drivers/middlewares
   */
  public async seedStandardCatalog() {
    const popularLibraries: ArduinoLibrary[] = [
      {
        name: 'Adafruit SSD1306',
        version: '2.5.13',
        versions: ['2.5.13', '2.5.11', '2.5.9', '2.5.7'],
        author: 'Adafruit',
        maintainer: 'Adafruit <info@adafruit.com>',
        sentence: 'SSD1306 OLED displays driver for monochrome 128x64 and 128x32 OLEDs',
        paragraph: 'This is a library for our Monochrome OLEDs based on SSD1306 drivers. Works with both I2C and SPI.',
        website: 'https://github.com/adafruit/Adafruit_SSD1306',
        category: 'Display',
        architectures: ['*'],
        types: ['Contributed'],
        url: 'https://github.com/adafruit/Adafruit_SSD1306/archive/refs/tags/2.5.13.zip',
        archiveFileName: 'Adafruit_SSD1306-2.5.13.zip',
        size: 85000,
        checksum: 'SHA-256:adafruitssd1306',
        dependencies: [{ name: 'Adafruit GFX Library' }, { name: 'Adafruit BusIO' }]
      },
      {
        name: 'Adafruit GFX Library',
        version: '1.11.11',
        versions: ['1.11.11', '1.11.9', '1.11.7'],
        author: 'Adafruit',
        maintainer: 'Adafruit <info@adafruit.com>',
        sentence: 'Core graphics library for all Adafruit displays, providing a common set of graphics primitives',
        paragraph: 'Adafruit GFX graphics core library, this is the ‘core’ class that all other display libraries derive from (lines, circles, text, bitmaps).',
        website: 'https://github.com/adafruit/Adafruit-GFX-Library',
        category: 'Display',
        architectures: ['*'],
        types: ['Contributed'],
        url: 'https://github.com/adafruit/Adafruit-GFX-Library/archive/refs/tags/1.11.11.zip',
        archiveFileName: 'Adafruit-GFX-Library-1.11.11.zip',
        size: 195000,
        checksum: 'SHA-256:adafruitgfx',
        dependencies: [{ name: 'Adafruit BusIO' }]
      },
      {
        name: 'ArduinoJson',
        version: '7.3.0',
        versions: ['7.3.0', '7.2.1', '6.21.5', '6.20.0'],
        author: 'Benoit Blanchon',
        maintainer: 'Benoit Blanchon <blog.benoitblanchon.fr>',
        sentence: 'A simple and efficient JSON library for embedded C++',
        paragraph: 'ArduinoJson is an efficient JSON library for Arduino, ESP8266, ESP32, and IoT devices. Supports serialization, deserialization, MessagePack, and zero-allocation parsing.',
        website: 'https://arduinojson.org/',
        category: 'Data Processing',
        architectures: ['*'],
        types: ['Contributed'],
        url: 'https://github.com/bblanchon/ArduinoJson/archive/refs/tags/v7.3.0.zip',
        archiveFileName: 'ArduinoJson-v7.3.0.zip',
        size: 420000,
        checksum: 'SHA-256:arduinojson730'
      },
      {
        name: 'PubSubClient',
        version: '2.8.0',
        versions: ['2.8.0', '2.7.0'],
        author: 'Nick O\'Leary',
        maintainer: 'Nick O\'Leary <nick.oleary@gmail.com>',
        sentence: 'A client library for MQTT messaging on Arduino and ESP devices',
        paragraph: 'Enables microcontrollers to connect to an MQTT broker, publish messages and subscribe to topics for IoT cloud streaming.',
        website: 'https://pubsubclient.knolleary.net/',
        category: 'Communication',
        architectures: ['*'],
        types: ['Contributed'],
        url: 'https://github.com/knolleary/pubsubclient/archive/refs/tags/v2.8.zip',
        archiveFileName: 'pubsubclient-2.8.zip',
        size: 72000,
        checksum: 'SHA-256:pubsubclient28'
      },
      {
        name: 'FastLED',
        version: '3.9.11',
        versions: ['3.9.11', '3.7.0', '3.6.0'],
        author: 'Daniel Garcia, Mark Kriegsman',
        maintainer: 'FastLED Community',
        sentence: 'Multi-platform library for controlling addressable RGB LEDs (WS2812, WS2811, NeoPixel, APA102)',
        paragraph: 'FastLED is a high-performance library for controlling wide variety of addressable LED strips and matrixes on AVR, ESP8266, ESP32, ARM Cortex-M.',
        website: 'https://fastled.io/',
        category: 'Display',
        architectures: ['*'],
        types: ['Contributed'],
        url: 'https://github.com/FastLED/FastLED/archive/refs/tags/3.9.11.zip',
        archiveFileName: 'FastLED-3.9.11.zip',
        size: 890000,
        checksum: 'SHA-256:fastled3911'
      },
      {
        name: 'Adafruit MPU6050',
        version: '2.2.6',
        versions: ['2.2.6', '2.2.4', '2.0.5'],
        author: 'Adafruit',
        maintainer: 'Adafruit <info@adafruit.com>',
        sentence: 'Arduino library for 6-DoF accelerometer and gyroscope sensor (MPU-6050)',
        paragraph: 'Provides I2C readings for 3-axis accelerometer and 3-axis gyroscope with integrated temperature sensor.',
        website: 'https://github.com/adafruit/Adafruit_MPU6050',
        category: 'Sensors',
        architectures: ['*'],
        types: ['Contributed'],
        url: 'https://github.com/adafruit/Adafruit_MPU6050/archive/refs/tags/2.2.6.zip',
        archiveFileName: 'Adafruit_MPU6050-2.2.6.zip',
        size: 58000,
        checksum: 'SHA-256:mpu6050',
        dependencies: [{ name: 'Adafruit BusIO' }, { name: 'Adafruit Unified Sensor' }]
      },
      {
        name: 'DHT sensor library',
        version: '1.4.6',
        versions: ['1.4.6', '1.4.4', '1.4.2'],
        author: 'Adafruit',
        maintainer: 'Adafruit <info@adafruit.com>',
        sentence: 'Arduino library for DHT11, DHT22 (AM2302, AM2321) and RHT03 temperature & humidity sensors',
        paragraph: 'Optimized digital GPIO bit-bang driver for DHT environmental sensors.',
        website: 'https://github.com/adafruit/DHT-sensor-library',
        category: 'Sensors',
        architectures: ['*'],
        types: ['Contributed'],
        url: 'https://github.com/adafruit/DHT-sensor-library/archive/refs/tags/1.4.6.zip',
        archiveFileName: 'DHT-sensor-library-1.4.6.zip',
        size: 38000,
        checksum: 'SHA-256:dhtsensor',
        dependencies: [{ name: 'Adafruit Unified Sensor' }]
      },
      {
        name: 'Servo',
        version: '1.2.2',
        versions: ['1.2.2', '1.2.0', '1.1.8'],
        author: 'Arduino, Michael Margolis',
        maintainer: 'Arduino <info@arduino.cc>',
        sentence: 'Allows Arduino/ESP boards to control RC (hobby) servo motors',
        paragraph: 'Standard hardware timer PWM angular positioning library (0 to 180 degrees).',
        website: 'https://www.arduino.cc/en/Reference/Servo',
        category: 'Device Control',
        architectures: ['*'],
        types: ['Official'],
        url: 'https://github.com/arduino-libraries/Servo/archive/refs/tags/1.2.2.zip',
        archiveFileName: 'Servo-1.2.2.zip',
        size: 45000,
        checksum: 'SHA-256:servo122'
      },
      {
        name: 'LiquidCrystal I2C',
        version: '1.1.4',
        versions: ['1.1.4', '1.1.2'],
        author: 'Frank de Brabander',
        maintainer: 'Frank de Brabander',
        sentence: 'Control LCD displays (16x2, 20x4) using PCF8574 I2C adapter backpack',
        paragraph: 'Allows driving standard HD44780 LCD character displays with only 2 I2C pins (SDA & SCL).',
        website: 'https://github.com/johnrickman/LiquidCrystal_I2C',
        category: 'Display',
        architectures: ['*'],
        types: ['Contributed'],
        url: 'https://github.com/johnrickman/LiquidCrystal_I2C/archive/refs/tags/1.1.4.zip',
        archiveFileName: 'LiquidCrystal_I2C-1.1.4.zip',
        size: 28000,
        checksum: 'SHA-256:liquidcrystal'
      },
      {
        name: 'Adafruit NeoPixel',
        version: '1.12.3',
        versions: ['1.12.3', '1.12.0', '1.11.0'],
        author: 'Adafruit',
        maintainer: 'Adafruit <info@adafruit.com>',
        sentence: 'Arduino library for controlling single-wire-based LED pixels and strip (WS2812B, SK6812)',
        paragraph: 'Supports all 800 KHz and 400 KHz NeoPixel products with low memory footprint.',
        website: 'https://github.com/adafruit/Adafruit_NeoPixel',
        category: 'Display',
        architectures: ['*'],
        types: ['Contributed'],
        url: 'https://github.com/adafruit/Adafruit_NeoPixel/archive/refs/tags/1.12.3.zip',
        archiveFileName: 'Adafruit_NeoPixel-1.12.3.zip',
        size: 110000,
        checksum: 'SHA-256:neopixel'
      }
    ];

    for (const lib of popularLibraries) {
      this.libraryCatalog.set(lib.name, lib);
    }
    this.catalogList = Array.from(this.libraryCatalog.values());
  }

  /**
   * Search libraries matching query, category, or architecture with live online Arduino database search
   */
  public async searchLibraries(query?: string, category?: string, architecture?: string): Promise<ArduinoLibrary[]> {
    let list = Array.from(this.libraryCatalog.values());

    // If query >= 3 chars, perform live search via arduino-cli to query the full official registry
    if (query && query.trim().length >= 3) {
      const q = query.trim();
      try {
        const liveLibs = await this.queryArduinoCliLibraries(q);
        for (const lib of liveLibs) {
          if (!this.libraryCatalog.has(lib.name)) {
            this.libraryCatalog.set(lib.name, lib);
          }
        }
        list = Array.from(this.libraryCatalog.values());
      } catch (err) {
        // Fallback to local catalog
      }
    }

    if (category && category !== 'ALL') {
      list = list.filter(l => l.category && l.category.toLowerCase() === category.toLowerCase());
    }

    if (architecture && architecture !== 'ALL' && architecture !== '*') {
      const archLower = architecture.toLowerCase();
      list = list.filter(l => l.architectures.includes('*') || l.architectures.some(a => a.toLowerCase().includes(archLower)));
    }

    if (query && query.trim()) {
      const q = query.toLowerCase().trim();
      list = list.filter(l => 
        l.name.toLowerCase().includes(q) ||
        (l.sentence && l.sentence.toLowerCase().includes(q)) ||
        (l.author && l.author.toLowerCase().includes(q)) ||
        (l.category && l.category.toLowerCase().includes(q))
      );
    }

    return list;
  }

  /**
   * Query full official Arduino database using arduino-cli
   */
  private queryArduinoCliLibraries(searchQuery: string): Promise<ArduinoLibrary[]> {
    return new Promise((resolve) => {
      const cliPath = 'C:\\Program Files\\Arduino IDE\\resources\\app\\lib\\backend\\resources\\arduino-cli.exe';
      const args = ['lib', 'search', searchQuery, '--format', 'json'];

      const proc = spawn(cliPath, args, { windowsHide: true });
      let output = '';

      proc.stdout.on('data', (d) => { output += d.toString(); });
      proc.on('close', (code) => {
        if (code !== 0 || !output.trim()) {
          return resolve([]);
        }
        try {
          const parsed = JSON.parse(output);
          const results: ArduinoLibrary[] = [];
          const rawList = parsed.libraries || [];

          for (const item of rawList) {
            const latest = item.latest || {};
            const versions = item.available_versions || (latest.version ? [latest.version] : ['1.0.0']);
            const resources = latest.resources || {};

            results.push({
              name: item.name,
              version: latest.version || '1.0.0',
              versions,
              author: latest.author || item.name,
              maintainer: latest.maintainer || latest.author || item.name,
              sentence: latest.sentence || latest.paragraph || 'Arduino Library',
              paragraph: latest.paragraph || latest.sentence || '',
              website: latest.website || '',
              category: latest.category || 'Contributed',
              architectures: latest.architectures || ['*'],
              types: latest.types || ['Contributed'],
              url: resources.url || `https://downloads.arduino.cc/libraries/${encodeURIComponent(item.name)}.zip`,
              archiveFileName: resources.archive_filename || `${item.name}.zip`,
              size: resources.size || 0,
              checksum: resources.checksum || ''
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
   * Import custom library from a 3rd-party .ZIP archive (e.g. from GitHub Download ZIP)
   */
  public async importZipLibrary(projectId: string, zipBuffer: Buffer, originalFilename?: string): Promise<{ success: boolean; library: ArduinoLibrary }> {
    const projDir = path.join(PROJECTS_DIR, projectId);
    const projLibDir = path.join(projDir, 'lib');
    await fs.ensureDir(projLibDir);
    await fs.ensureDir(DOWNLOADS_DIR);

    const tempZipName = `import-lib-${Date.now()}.zip`;
    const tempZipPath = path.join(DOWNLOADS_DIR, tempZipName);
    await fs.writeFile(tempZipPath, zipBuffer);

    // Staging extraction
    const stagingDir = path.join(DOWNLOADS_DIR, `staging-${Date.now()}`);
    await fs.ensureDir(stagingDir);
    await ArchiveExtractor.extract(tempZipPath, stagingDir);

    // Inspect staging folder: check for library.properties
    let libName = (originalFilename || 'CustomLibrary').replace(/\.zip$/i, '').replace(/[^a-zA-Z0-9_\-]/g, '_');
    let libVersion = '1.0.0';
    let libAuthor = 'Third-Party / Custom';
    let libSentence = 'Imported 3rd-party Arduino Library (.ZIP)';
    let libCategory = 'Custom';

    // Find library.properties if present anywhere in the top folders of staging
    const findPropFile = async (dir: string): Promise<string | null> => {
      const p = path.join(dir, 'library.properties');
      if (await fs.pathExists(p)) return p;
      const sub = await fs.readdir(dir);
      for (const s of sub) {
        const full = path.join(dir, s);
        if ((await fs.stat(full)).isDirectory()) {
          const subP = path.join(full, 'library.properties');
          if (await fs.pathExists(subP)) return subP;
        }
      }
      return null;
    };

    const propPath = await findPropFile(stagingDir);
    let rootToCopy = stagingDir;

    if (propPath) {
      rootToCopy = path.dirname(propPath);
      const propText = await fs.readFile(propPath, 'utf-8');
      const nameM = propText.match(/^name=([^\r\n]+)/m);
      if (nameM) libName = nameM[1].trim();
      const verM = propText.match(/^version=([^\r\n]+)/m);
      if (verM) libVersion = verM[1].trim();
      const authM = propText.match(/^author=([^\r\n]+)/m);
      if (authM) libAuthor = authM[1].trim();
      const sentM = propText.match(/^sentence=([^\r\n]+)/m);
      if (sentM) libSentence = sentM[1].trim();
      const catM = propText.match(/^category=([^\r\n]+)/m);
      if (catM) libCategory = catM[1].trim();
    } else {
      // If single root folder in staging, use it
      const subs = await fs.readdir(stagingDir);
      if (subs.length === 1 && (await fs.stat(path.join(stagingDir, subs[0]))).isDirectory()) {
        rootToCopy = path.join(stagingDir, subs[0]);
      }
    }

    const sanitizedDirName = libName.replace(/[^a-zA-Z0-9_\-]/g, '_');
    const finalDestDir = path.join(projLibDir, sanitizedDirName);

    await fs.remove(finalDestDir);
    await fs.copy(rootToCopy, finalDestDir);

    // Clean up staging & temp zip
    await fs.remove(stagingDir);
    await fs.remove(tempZipPath);

    // Update project.json
    const projMetaPath = path.join(projDir, 'project.json');
    if (await fs.pathExists(projMetaPath)) {
      const meta = await fs.readJson(projMetaPath);
      meta.dependencies = meta.dependencies || {};
      meta.dependencies[libName] = libVersion;
      await fs.writeJson(projMetaPath, meta, { spaces: 2 });
    }

    const importedLib: ArduinoLibrary = {
      name: libName,
      version: libVersion,
      versions: [libVersion],
      author: libAuthor,
      maintainer: libAuthor,
      sentence: libSentence,
      paragraph: `Imported from custom .ZIP archive into lib/${sanitizedDirName}`,
      website: '',
      category: libCategory,
      architectures: ['*'],
      types: ['Custom'],
      url: '',
      archiveFileName: `${sanitizedDirName}.zip`,
      size: zipBuffer.length,
      checksum: '',
      installedVersion: libVersion,
      isInstalled: true
    };

    this.libraryCatalog.set(libName, importedLib);

    return {
      success: true,
      library: importedLib
    };
  }

  /**
   * Get libraries currently installed in a project's `lib/` directory
   */
  public async getProjectLibraries(projectId: string): Promise<ArduinoLibrary[]> {
    const projLibDir = path.join(PROJECTS_DIR, projectId, 'lib');
    if (!(await fs.pathExists(projLibDir))) {
      return [];
    }

    const entries = await fs.readdir(projLibDir);
    const installed: ArduinoLibrary[] = [];

    for (const name of entries) {
      const libPath = path.join(projLibDir, name);
      const stat = await fs.stat(libPath);
      if (!stat.isDirectory()) continue;

      // Check if known in catalog
      const catalogEntry = this.libraryCatalog.get(name);
      let version = '1.0.0';

      // Parse library.properties if present
      const propPath = path.join(libPath, 'library.properties');
      if (await fs.pathExists(propPath)) {
        const propContent = await fs.readFile(propPath, 'utf-8');
        const vMatch = propContent.match(/version=([^\r\n]+)/);
        if (vMatch) version = vMatch[1].trim();
      }

      if (catalogEntry) {
        installed.push({
          ...catalogEntry,
          installedVersion: version,
          isInstalled: true
        });
      } else {
        installed.push({
          name,
          version,
          installedVersion: version,
          isInstalled: true,
          author: 'Custom / Installed',
          maintainer: 'Custom',
          sentence: 'Installed Project Library',
          paragraph: `Local library folder at lib/${name}`,
          website: '',
          category: 'Other',
          architectures: ['*'],
          types: ['Contributed'],
          url: '',
          archiveFileName: '',
          size: 0,
          checksum: '',
          versions: [version]
        });
      }
    }

    return installed;
  }

  /**
   * Install a library directly into a project's `lib/` directory
   */
  public async installLibrary(projectId: string, libraryName: string, version?: string): Promise<{ success: boolean; library: ArduinoLibrary }> {
    const lib = this.libraryCatalog.get(libraryName);
    if (!lib) {
      throw new Error(`Library "${libraryName}" not found in catalog.`);
    }

    const targetVersion = version || lib.version;
    const projDir = path.join(PROJECTS_DIR, projectId);
    const projLibDir = path.join(projDir, 'lib');
    const targetDirName = lib.name.replace(/[^a-zA-Z0-9_\-]/g, '_');
    const destLibDir = path.join(projLibDir, targetDirName);

    await fs.ensureDir(projLibDir);

    // 1. Check if archive is in local cache, if not download
    const archivePath = path.join(DOWNLOADS_DIR, `${targetDirName}-${targetVersion}.zip`);
    if (!(await fs.pathExists(archivePath))) {
      await this.downloadFile(lib.url, archivePath);
    }

    // 2. Extract into destLibDir
    await fs.remove(destLibDir); // Clean existing version if present
    await ArchiveExtractor.extract(archivePath, destLibDir);

    // 3. Update project.json metadata dependencies
    const projMetaPath = path.join(projDir, 'project.json');
    if (await fs.pathExists(projMetaPath)) {
      const meta = await fs.readJson(projMetaPath);
      meta.dependencies = meta.dependencies || {};
      meta.dependencies[lib.name] = targetVersion;
      await fs.writeJson(projMetaPath, meta, { spaces: 2 });
    }

    // 4. Install required dependencies recursively (e.g. Adafruit GFX for SSD1306)
    if (lib.dependencies && lib.dependencies.length > 0) {
      for (const dep of lib.dependencies) {
        if (this.libraryCatalog.has(dep.name)) {
          const depDir = path.join(projLibDir, dep.name.replace(/[^a-zA-Z0-9_\-]/g, '_'));
          if (!(await fs.pathExists(depDir))) {
            try {
              await this.installLibrary(projectId, dep.name);
            } catch (_) {}
          }
        }
      }
    }

    return {
      success: true,
      library: {
        ...lib,
        installedVersion: targetVersion,
        isInstalled: true
      }
    };
  }

  /**
   * Uninstall / remove a library from a project's `lib/` directory
   */
  public async uninstallLibrary(projectId: string, libraryName: string): Promise<{ success: boolean }> {
    const projDir = path.join(PROJECTS_DIR, projectId);
    const projLibDir = path.join(projDir, 'lib');
    const targetDirName = libraryName.replace(/[^a-zA-Z0-9_\-]/g, '_');
    const destLibDir = path.join(projLibDir, targetDirName);

    if (await fs.pathExists(destLibDir)) {
      await fs.remove(destLibDir);
    }

    // Update project.json
    const projMetaPath = path.join(projDir, 'project.json');
    if (await fs.pathExists(projMetaPath)) {
      const meta = await fs.readJson(projMetaPath);
      if (meta.dependencies && meta.dependencies[libraryName]) {
        delete meta.dependencies[libraryName];
        await fs.writeJson(projMetaPath, meta, { spaces: 2 });
      }
    }

    return { success: true };
  }

  /**
   * Download helper
   */
  private downloadFile(url: string, destPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const file = fs.createWriteStream(destPath);
      const getter = url.startsWith('https') ? https : http;

      const request = getter.get(url, { headers: { 'User-Agent': 'EmbedXLab-IDE-LibraryManager' } }, (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          file.close();
          fs.unlinkSync(destPath);
          return resolve(this.downloadFile(res.headers.location, destPath));
        }

        if (res.statusCode !== 200) {
          file.close();
          fs.unlinkSync(destPath);
          return reject(new Error(`Server returned HTTP status ${res.statusCode}`));
        }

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

export const libraryManager = new LibraryManagerService();
