import path from 'path';
import fs from 'fs-extra';
import { spawn } from 'child_process';

export interface EspPartitionEntry {
  name: string;
  type: 'app' | 'data';
  subtype: 'factory' | 'ota_0' | 'ota_1' | 'nvs' | 'nvs_keys' | 'otadata' | 'phy' | 'spiffs' | 'fat' | 'littlefs';
  offset: string;
  size: string;
  flags?: string;
}

export interface WebSerialFlashFile {
  offset: number;
  dataBase64?: string;
  url: string;
  name: string;
}

export interface WebSerialFlashManifest {
  chip: 'esp32' | 'esp32s3' | 'esp32c3' | 'esp32c6' | 'auto';
  flashSize: string;
  flashMode: 'dio' | 'qio' | 'dout' | 'qout';
  flashFreq: '40m' | '80m';
  baudRate: number;
  files: WebSerialFlashFile[];
}

export class EspFlashService {
  /**
   * Default Partition Tables
   */
  public getDefaultPartitionTable(type: 'default_4mb' | 'ota_4mb' | 'spiffs_8mb' = 'default_4mb'): EspPartitionEntry[] {
    switch (type) {
      case 'ota_4mb':
        return [
          { name: 'nvs', type: 'data', subtype: 'nvs', offset: '0x9000', size: '0x4000' },
          { name: 'otadata', type: 'data', subtype: 'otadata', offset: '0xd000', size: '0x2000' },
          { name: 'phy_init', type: 'data', subtype: 'phy', offset: '0xf000', size: '0x1000' },
          { name: 'ota_0', type: 'app', subtype: 'ota_0', offset: '0x10000', size: '0x180000' },
          { name: 'ota_1', type: 'app', subtype: 'ota_1', offset: '0x190000', size: '0x180000' },
          { name: 'storage', type: 'data', subtype: 'spiffs', offset: '0x310000', size: '0xF0000' }
        ];
      case 'spiffs_8mb':
        return [
          { name: 'nvs', type: 'data', subtype: 'nvs', offset: '0x9000', size: '0x6000' },
          { name: 'phy_init', type: 'data', subtype: 'phy', offset: '0xf000', size: '0x1000' },
          { name: 'factory', type: 'app', subtype: 'factory', offset: '0x10000', size: '0x300000' },
          { name: 'storage', type: 'data', subtype: 'spiffs', offset: '0x310000', size: '0x4F0000' }
        ];
      case 'default_4mb':
      default:
        return [
          { name: 'nvs', type: 'data', subtype: 'nvs', offset: '0x9000', size: '0x6000' },
          { name: 'phy_init', type: 'data', subtype: 'phy', offset: '0xf000', size: '0x1000' },
          { name: 'factory', type: 'app', subtype: 'factory', offset: '0x10000', size: '0x1E0000' },
          { name: 'storage', type: 'data', subtype: 'spiffs', offset: '0x1F0000', size: '0x210000' }
        ];
    }
  }

  /**
   * Generates CSV format partition table for ESP-IDF / esptool gen_esp32part.py
   */
  public generatePartitionCsv(partitions: EspPartitionEntry[]): string {
    let csv = `# ESP-IDF Partition Table\n# Name, Type, SubType, Offset, Size, Flags\n`;
    for (const p of partitions) {
      csv += `${p.name}, ${p.type}, ${p.subtype}, ${p.offset}, ${p.size}${p.flags ? ', ' + p.flags : ''}\n`;
    }
    return csv;
  }

  /**
   * Generates WebSerial Flash Manifest for in-browser client side WebSerial flashing
   */
  public getWebSerialManifest(
    projectId: string,
    target: string = 'ESP32_WROOM_32',
    artifacts: Array<{ name: string; url: string }>
  ): WebSerialFlashManifest {
    const isEsp8266 = target.toUpperCase().includes('ESP8266') || target.toUpperCase().includes('NODEMCU');
    const isS3 = target.toUpperCase().includes('S3');
    const isC3 = target.toUpperCase().includes('C3');
    const chip = isEsp8266 ? 'auto' : isS3 ? 'esp32s3' : isC3 ? 'esp32c3' : 'esp32';

    // Offsets
    const bootloaderOffset = (chip === 'esp32s3' || chip === 'esp32c3') ? 0x0000 : 0x1000;
    const partitionOffset = 0x8000;
    const appOffset = isEsp8266 ? 0x0000 : 0x10000;

    const files: WebSerialFlashFile[] = [];

    // Find bootloader (ESP32 only)
    if (!isEsp8266) {
      const boot = artifacts.find(a => a.name.includes('bootloader'));
      if (boot) {
        files.push({ offset: bootloaderOffset, url: boot.url, name: boot.name });
      }

      // Find partition table (ESP32 only)
      const part = artifacts.find(a => a.name.includes('partition'));
      if (part) {
        files.push({ offset: partitionOffset, url: part.url, name: part.name });
      }
    }

    // Main App binary
    const app = artifacts.find(a => a.name.endsWith('.bin') && !a.name.includes('bootloader') && !a.name.includes('partition')) || artifacts[0];
    if (app) {
      files.push({ offset: appOffset, url: app.url, name: app.name });
    }

    return {
      chip,
      flashSize: '4MB',
      flashMode: 'dio',
      flashFreq: '40m',
      baudRate: isEsp8266 ? 115200 : 921600,
      files
    };
  }

  private findEsptool(): string {
    if (process.env.ESPTOOL_PATH && fs.existsSync(process.env.ESPTOOL_PATH)) {
      return process.env.ESPTOOL_PATH;
    }

    const isWin = process.platform === 'win32';
    const ext = isWin ? '.exe' : '';
    const localCandidates = [
      path.resolve(process.cwd(), 'tools', 'bin', `esptool${ext}`),
      path.resolve(process.cwd(), 'tools', `esptool${ext}`),
      path.resolve(process.cwd(), '../tools', 'bin', `esptool${ext}`),
      path.resolve(process.cwd(), '../tools', `esptool${ext}`)
    ];
    for (const cand of localCandidates) {
      if (fs.existsSync(cand)) return cand;
    }

    const pathDirs = (process.env.PATH || '').split(path.delimiter);
    for (const p of pathDirs) {
      const candidate = path.join(p, isWin ? 'esptool.exe' : 'esptool');
      if (fs.existsSync(candidate)) return candidate;
      const pyCandidate = path.join(p, isWin ? 'esptool.py.exe' : 'esptool.py');
      if (fs.existsSync(pyCandidate)) return pyCandidate;
    }

    const cloudPaths = ['/usr/local/bin/esptool.py', '/usr/local/bin/esptool', '/usr/bin/esptool.py', '/usr/bin/esptool'];
    for (const cp of cloudPaths) {
      if (fs.existsSync(cp)) return cp;
    }

    const candidates = [
      path.join(process.env.LOCALAPPDATA || '', 'Arduino15\\packages\\esp32\\tools\\esptool_py\\5.1.0\\esptool.exe'),
      'C:\\Program Files\\Arduino IDE\\resources\\app\\lib\\backend\\resources\\esptool.exe',
      path.join(process.env.LOCALAPPDATA || '', 'Programs\\Python\\Python311\\Scripts\\esptool.exe'),
      path.join(process.env.LOCALAPPDATA || '', 'Programs\\Python\\Python313\\Scripts\\esptool.exe')
    ];
    for (const cand of candidates) {
      if (fs.existsSync(cand)) return cand;
    }
    return 'esptool';
  }

  /**
   * Runs local esptool.py flash via backend
   */
  public async flashWithEsptool(
    port: string,
    target: string,
    binPath: string,
    baudRate: number = 460800
  ): Promise<{ success: boolean; log: string }> {
    return new Promise((resolve) => {
      const isEsp8266 = target.toLowerCase().includes('esp8266') || target.toLowerCase().includes('nodemcu');
      const chip = isEsp8266 ? 'esp8266' : target.toLowerCase().includes('s3') ? 'esp32s3' : target.toLowerCase().includes('c3') ? 'esp32c3' : 'esp32';
      const offset = isEsp8266 ? '0x00000' : '0x10000';
      const flashMode = 'dio';
      const baud = isEsp8266 ? 115200 : baudRate;
      const esptoolCmd = this.findEsptool();

      const args = [
        '--chip', chip,
        '--port', port,
        '--baud', baud.toString(),
        '--before', 'default-reset',
        '--after', 'hard-reset',
        'write-flash',
        '-z',
        '--flash-mode', flashMode,
        '--flash-freq', '40m',
        '--flash-size', 'detect',
        offset, binPath
      ];

      let outputLog = '';
      const proc = spawn(esptoolCmd, args, { shell: false });

      proc.stdout.on('data', (data) => {
        outputLog += data.toString();
      });

      proc.stderr.on('data', (data) => {
        outputLog += data.toString();
      });

      proc.on('close', (code) => {
        resolve({
          success: code === 0,
          log: outputLog || (code === 0 ? 'ESP flashed successfully via esptool.' : `esptool failed with exit code ${code}`)
        });
      });

      proc.on('error', (err) => {
        resolve({
          success: false,
          log: `Failed to invoke ${esptoolCmd}: ${err.message}. Please use in-browser WebSerial Flasher.`
        });
      });
    });
  }
  private findAvrdude(): string {
    if (process.env.AVRDUDE_PATH && fs.existsSync(process.env.AVRDUDE_PATH)) {
      return process.env.AVRDUDE_PATH;
    }

    const isWin = process.platform === 'win32';
    const ext = isWin ? '.exe' : '';
    const localCandidates = [
      path.resolve(process.cwd(), 'tools', 'bin', `avrdude${ext}`),
      path.resolve(process.cwd(), 'tools', `avrdude${ext}`),
      path.resolve(process.cwd(), '../tools', 'bin', `avrdude${ext}`),
      path.resolve(process.cwd(), '../tools', `avrdude${ext}`)
    ];
    for (const cand of localCandidates) {
      if (fs.existsSync(cand)) return cand;
    }

    const pathDirs = (process.env.PATH || '').split(path.delimiter);
    for (const p of pathDirs) {
      const candidate = path.join(p, isWin ? 'avrdude.exe' : 'avrdude');
      if (fs.existsSync(candidate)) return candidate;
    }

    const cloudPaths = ['/usr/local/bin/avrdude', '/usr/bin/avrdude'];
    for (const cp of cloudPaths) {
      if (fs.existsSync(cp)) return cp;
    }

    const candidates = [
      path.join(process.env.LOCALAPPDATA || '', 'Arduino15\\packages\\arduino\\tools\\avrdude\\6.3.0-arduino17\\bin\\avrdude.exe'),
      'C:\\Program Files (x86)\\Arduino\\hardware\\tools\\avr\\bin\\avrdude.exe',
      'C:\\Program Files\\Arduino\\hardware\\tools\\avr\\bin\\avrdude.exe'
    ];
    for (const cand of candidates) {
      if (fs.existsSync(cand)) return cand;
    }
    return 'avrdude';
  }

  private getAvrdudeConfig(target: string): { programmer: string; mcu: string; baud: number } {
    const t = target.toUpperCase();
    if (t === 'ARDUINO_MEGA')          return { programmer: 'wiring',   mcu: 'atmega2560', baud: 115200 };
    if (t === 'ARDUINO_LEONARDO')      return { programmer: 'avr109',   mcu: 'atmega32u4', baud: 57600  };
    if (t === 'ARDUINO_MICRO')         return { programmer: 'avr109',   mcu: 'atmega32u4', baud: 57600  };
    if (t === 'ARDUINO_NANO_EVERY')    return { programmer: 'jtag2updi',mcu: 'atmega4809', baud: 115200 };
    if (t === 'ARDUINO_PRO_MINI_3V3')  return { programmer: 'arduino',  mcu: 'atmega328p', baud: 57600  };
    // Default: Uno, Nano (old bootloader), Pro Mini 5V
    return { programmer: 'arduino', mcu: 'atmega328p', baud: 115200 };
  }

  /**
   * Flashes an AVR Arduino board using avrdude (requires a .hex file, not .bin)
   */
  public async flashWithAvrdude(
    port: string,
    target: string,
    hexPath: string
  ): Promise<{ success: boolean; log: string }> {
    return new Promise((resolve) => {
      const { programmer, mcu, baud } = this.getAvrdudeConfig(target);
      const avrdudeCmd = this.findAvrdude();

      // Find the avrdude.conf alongside the avrdude binary
      const confPath = avrdudeCmd.replace(/avrdude(\.exe)?$/i, 'avrdude.conf');
      const confExists = fs.existsSync(confPath);

      const args = [
        ...(confExists ? ['-C', confPath] : []),
        `-c${programmer}`,
        `-p${mcu}`,
        `-P${port}`,
        `-b${baud}`,
        '-D',                        // disable auto-erase (let bootloader handle it)
        `-Uflash:w:${hexPath}:i`     // Intel HEX write
      ];

      let outputLog = '';
      const proc = spawn(avrdudeCmd, args, { shell: false });

      proc.stdout.on('data', (data) => { outputLog += data.toString(); });
      proc.stderr.on('data', (data) => { outputLog += data.toString(); });

      proc.on('close', (code) => {
        resolve({
          success: code === 0,
          log: outputLog || (code === 0 ? 'AVR flashed successfully via avrdude.' : `avrdude failed with exit code ${code}`)
        });
      });

      proc.on('error', (err) => {
        resolve({
          success: false,
          log: `Failed to invoke avrdude: ${err.message}. Make sure Arduino IDE is installed.`
        });
      });
    });
  }
}

export const espFlashService = new EspFlashService();
