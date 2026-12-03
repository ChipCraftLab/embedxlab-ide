import fs from 'fs-extra';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { SerialPort } from 'serialport';

const execAsync = promisify(exec);
const PROJECTS_DIR = path.resolve(process.cwd(), '../projects');

export interface DetectedBoard {
  connected: boolean;
  drive?: string;
  boardName?: string;
  targetId?: string;
  version?: string;
  comPort?: string;
}

export class FlashService {
  public async detectConnectedBoard(): Promise<DetectedBoard> {
    // 1. Scan drive letters for Mbed / ST-Link / RP2040 Mass Storage volumes
    const drives = 'DEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    let detectedDrive: string | undefined;
    let boardName: string | undefined;
    let targetId: string | undefined;
    let version = '';

    for (const d of drives) {
      const root = `${d}:\\`;
      try {
        const mbedHtm = path.join(root, 'MBED.HTM');
        const detailsTxt = path.join(root, 'DETAILS.TXT');
        const infoUf2 = path.join(root, 'INFO_UF2.TXT');

        if (await fs.pathExists(infoUf2)) {
          // Raspberry Pi Pico RP2040 Bootloader Drive (RPI-RP2)
          detectedDrive = root;
          boardName = 'Raspberry Pi Pico (RP2040)';
          targetId = 'RP2040';
          break;
        }

        if (await fs.pathExists(mbedHtm) || await fs.pathExists(detailsTxt)) {
          detectedDrive = root;

          let contentToScan = '';
          if (await fs.pathExists(detailsTxt)) {
            const details = await fs.readFile(detailsTxt, 'utf-8');
            contentToScan += details + '\n';
            const versionMatch = details.match(/Version:\s*([^\r\n]+)/i);
            if (versionMatch) version = versionMatch[1].trim();
          }

          const prodInfoHtm = path.join(root, 'PRODINFO.HTM');
          if (await fs.pathExists(prodInfoHtm)) {
            contentToScan += await fs.readFile(prodInfoHtm, 'utf-8') + '\n';
          }

          if (await fs.pathExists(mbedHtm)) {
            contentToScan += await fs.readFile(mbedHtm, 'utf-8') + '\n';
          }

          const upper = contentToScan.toUpperCase();
          if (upper.includes('KL27Z') || upper.includes('0261') || upper.includes('0204')) {
            boardName = 'NXP FRDM-KL27Z';
            targetId = 'FRDM_KL27Z';
          } else if (upper.includes('KL25Z') || upper.includes('0200')) {
            boardName = 'NXP FRDM-KL25Z';
            targetId = 'FRDM_KL25Z';
          } else if (upper.includes('F401') || upper.includes('0720')) {
            boardName = 'ST Nucleo F401RE';
            targetId = 'NUCLEO_F401RE';
          } else if (upper.includes('F429') || upper.includes('0740')) {
            boardName = 'ST Nucleo F429ZI';
            targetId = 'NUCLEO_F429ZI';
          } else if (upper.includes('LPC1768') || upper.includes('1010')) {
            boardName = 'NXP LPC1768';
            targetId = 'LPC1768';
          } else {
            boardName = 'Mbed DAPLink Board';
            targetId = 'NUCLEO_F401RE';
          }
          break;
        }
      } catch {
        // Continue scanning other drives
      }
    }

    // 2. Comprehensive COM Port Scan via serialport enumeration
    let comPort: string | undefined;
    try {
      const ports = await SerialPort.list();
      
      // Filter out standard internal PC serial ports (e.g. Intel AMT SOL)
      const validPorts = ports.filter(p => {
        const fn = ((p as any).friendlyName || '').toUpperCase();
        const mfg = (p.manufacturer || '').toUpperCase();
        if (fn.includes('ACTIVE MANAGEMENT TECHNOLOGY') || fn.includes('SOL (COM')) return false;
        return true;
      });

      if (validPorts.length > 0) {
        // Find best match
        let bestPort = validPorts[0];

        // Specific chip inspection
        for (const p of validPorts) {
          const vid = (p.vendorId || '').toUpperCase();
          const pid = (p.productId || '').toUpperCase();
          const fn = ((p as any).friendlyName || '').toUpperCase();
          const mfg = (p.manufacturer || '').toUpperCase();
          const pnp = (p.pnpId || '').toUpperCase();

          // 1. ESP8266 NodeMCU / CH340 / CH341
          if (vid === '1A86' || fn.includes('CH340') || fn.includes('CH341') || pnp.includes('VID_1A86')) {
            comPort = p.path;
            if (!boardName) {
              boardName = 'ESP8266 NodeMCU (CH340)';
              targetId = 'ESP8266_NODEMCU';
            }
            break;
          }

          // 2. ESP8266 NodeMCU / ESP32 CP2102 / CP210x
          if (vid === '10C4' || fn.includes('CP210') || mfg.includes('SILICON LABS') || pnp.includes('VID_10C4')) {
            comPort = p.path;
            if (!boardName) {
              boardName = 'ESP8266 NodeMCU / ESP32 (CP2102)';
              targetId = 'ESP8266_NODEMCU';
            }
            break;
          }

          // 3. Espressif Native USB-JTAG / USB-Serial (ESP32-S3 / ESP32-C3 / ESP32-C6)
          if (vid === '303A' || fn.includes('ESPRESSIF') || fn.includes('ESP32') || pnp.includes('VID_303A')) {
            comPort = p.path;
            if (!boardName) {
              boardName = 'ESP32-S3/C3 (Espressif USB)';
              targetId = 'ESP32_S3_DEVKITC';
            }
            break;
          }

          // 4. ST-Link Virtual COM Port
          if (vid === '0483' || fn.includes('STLINK') || fn.includes('ST-LINK') || mfg.includes('STMICRO')) {
            comPort = p.path;
            if (!boardName) {
              boardName = 'ST Nucleo (ST-Link)';
              targetId = 'NUCLEO_F401RE';
            }
            break;
          }

          // 5. Raspberry Pi Pico Serial
          if (vid === '2E8A' || fn.includes('PICO') || fn.includes('RP2040')) {
            comPort = p.path;
            if (!boardName) {
              boardName = 'Raspberry Pi Pico (RP2040)';
              targetId = 'RP2040';
            }
            break;
          }

          // 6. FTDI USB UART
          if (vid === '0403' || fn.includes('FTDI')) {
            comPort = p.path;
            if (!boardName) {
              boardName = 'ESP8266 / FTDI UART';
              targetId = 'ESP8266_NODEMCU';
            }
            break;
          }
        }

        // If no specialized chip pattern matched, fallback to the first valid COM port
        if (!comPort && bestPort) {
          comPort = bestPort.path;
          if (!boardName) {
            boardName = (bestPort as any).friendlyName || `Serial Board (${bestPort.path})`;
            targetId = 'ESP8266_NODEMCU';
          }
        }
      }
    } catch {
      // Fallback
    }

    if (!detectedDrive && !comPort) {
      return { connected: false };
    }

    return {
      connected: true,
      drive: detectedDrive,
      boardName: boardName || 'Connected Target Board',
      targetId: targetId || 'ESP8266_NODEMCU',
      version,
      comPort
    };
  }

  public binToUF2(binBuffer: Buffer, baseAddress = 0x10000000, familyId = 0xe48bff56): Buffer {
    const numBlocks = Math.ceil(binBuffer.length / 256);
    const outBuffer = Buffer.alloc(numBlocks * 512);

    for (let i = 0; i < numBlocks; i++) {
      const blockOffset = i * 512;
      const dataOffset = i * 256;
      const dataLen = Math.min(256, binBuffer.length - dataOffset);

      outBuffer.writeUInt32LE(0x0A324655, blockOffset);        // Magic 1
      outBuffer.writeUInt32LE(0x9E5D5157, blockOffset + 4);    // Magic 2
      outBuffer.writeUInt32LE(0x00002000, blockOffset + 8);    // Flags (familyID present)
      outBuffer.writeUInt32LE(baseAddress + dataOffset, blockOffset + 12); // Target address
      outBuffer.writeUInt32LE(256, blockOffset + 16);          // Payload size
      outBuffer.writeUInt32LE(i, blockOffset + 20);            // Block sequence
      outBuffer.writeUInt32LE(numBlocks, blockOffset + 24);    // Total blocks
      outBuffer.writeUInt32LE(familyId, blockOffset + 28);     // Family ID (RP2040)

      binBuffer.copy(outBuffer, blockOffset + 32, dataOffset, dataOffset + dataLen);
      outBuffer.writeUInt32LE(0x0AB16F30, blockOffset + 508);  // Magic 3 (final word)
    }

    return outBuffer;
  }

  public async flashProject(
    projectId: string,
    target: string = 'NUCLEO_F401RE',
    framework?: string
  ): Promise<{ success: boolean; message: string; destPath?: string }> {
    const board = await this.detectConnectedBoard();
    if (!board.connected) {
      throw new Error('No hardware board detected. Connect your board via USB.');
    }

    const targetDir = target.toLowerCase();
    const buildDir = path.join(PROJECTS_DIR, projectId, 'build', targetDir);
    const projDir  = path.join(PROJECTS_DIR, projectId);

    // ──────────────────────────────────────────────────────────────────
    // MicroPython deployment path (RP2040 + framework === 'micropython')
    // ──────────────────────────────────────────────────────────────────
    const isRP2040Target = target.toUpperCase().includes('RP2040') || target.toUpperCase().includes('PICO');
    if (framework === 'micropython' || (isRP2040Target && !framework)) {
      // Resolve .py files from the build dir (packaged by compileMicroPythonProject)
      let pyFiles: string[] = [];
      if (await fs.pathExists(buildDir)) {
        const buildFiles = await fs.readdir(buildDir);
        pyFiles = buildFiles.filter(f => f.endsWith('.py') && !f.startsWith('_'));
      }
      // Also look in project root for any .py files if build dir is empty
      if (pyFiles.length === 0) {
        const projFiles = await fs.readdir(projDir);
        pyFiles = projFiles.filter(f => f.endsWith('.py') && !f.startsWith('_'));
        if (pyFiles.length > 0) {
          // Use project root as source dir
          buildDir; // re-use variable (source will be projDir)
        }
      }

      if (pyFiles.length === 0) {
        throw new Error('No .py files found to deploy. Build the project first.');
      }

      const srcDir = (await fs.pathExists(buildDir) && (await fs.readdir(buildDir)).some(f => f.endsWith('.py'))) ? buildDir : projDir;

      // Case 1: Board in REPL mode — use mpremote to copy files
      if (board.comPort) {
        const mpremotePaths = [
          'mpremote',
          path.join(process.env.LOCALAPPDATA || '', 'Programs\\Python\\Python311\\Scripts\\mpremote.exe'),
          path.join(process.env.LOCALAPPDATA || '', 'Programs\\Python\\Python313\\Scripts\\mpremote.exe'),
          path.join(process.env.USERPROFILE || '', 'AppData\\Roaming\\Python\\Python311\\Scripts\\mpremote.exe'),
          '/usr/local/bin/mpremote',
          '/usr/bin/mpremote'
        ];

        let mpremoteCmd: string | null = null;
        for (const p of mpremotePaths) {
          if (p === 'mpremote') { mpremoteCmd = 'mpremote'; break; } // will be validated by exec
          if (await fs.pathExists(p)) { mpremoteCmd = p; break; }
        }

        if (mpremoteCmd) {
          try {
            const copyArgs: string[] = [`connect`, board.comPort];
            for (const pyFile of pyFiles) {
              const srcFile = path.join(srcDir, pyFile);
              copyArgs.push('cp', srcFile, `:${pyFile}`);
            }
            copyArgs.push('reset');

            const { stdout, stderr } = await execAsync(`"${mpremoteCmd}" ${copyArgs.join(' ')}`);
            return {
              success: true,
              message: `MicroPython files deployed to Raspberry Pi Pico on ${board.comPort} via mpremote.\nFiles: ${pyFiles.join(', ')}\n${stdout || stderr || ''}`.trim(),
              destPath: board.comPort
            };
          } catch (err: any) {
            // mpremote failed — try mass storage if drive available
            if (!board.drive) {
              throw new Error(
                `mpremote deployment failed: ${err.message}\n\nTip: Hold BOOTSEL while plugging USB to enter bootloader mode, then Flash again.`
              );
            }
            // Fall through to mass-storage path
          }
        } else if (!board.drive) {
          throw new Error(
            'mpremote is not installed. Install it with: pip install mpremote\n' +
            'Or hold BOOTSEL while plugging USB to enter bootloader mode, then Flash again.'
          );
        }
      }

      // Case 2: Board in bootloader (RPI-RP2 mass storage) mode — copy .py files directly
      if (board.drive) {
        const copiedFiles: string[] = [];
        for (const pyFile of pyFiles) {
          const srcFile = path.join(srcDir, pyFile);
          const destFile = path.join(board.drive, pyFile);
          await fs.copyFile(srcFile, destFile);
          copiedFiles.push(pyFile);
        }
        return {
          success: true,
          message: `MicroPython files copied to ${board.boardName} (${board.drive}) via RPI-RP2 Mass Storage.\nFiles: ${copiedFiles.join(', ')}\nThe Pico will auto-boot and run main.py.`,
          destPath: board.drive
        };
      }

      throw new Error('No board COM port or bootloader drive found for MicroPython deployment.');
    }

    // ──────────────────────────────────────────────────────────────────
    // Standard binary firmware path (C/C++ targets)
    // ──────────────────────────────────────────────────────────────────
    const binPath = path.join(buildDir, 'mbed_app.bin');
    const hexPath = path.join(buildDir, 'mbed_app.hex');

    let srcPath: string | null = null;
    let destFilename = 'mbed_app.bin';

    if (await fs.pathExists(binPath)) {
      srcPath = binPath;
      destFilename = 'mbed_app.bin';
    } else if (await fs.pathExists(hexPath)) {
      srcPath = hexPath;
      destFilename = 'mbed_app.hex';
    } else {
      throw new Error(`Firmware binary not found in ${buildDir}. Build the project for ${target} first.`);
    }

    // Handle UART / Serial / DFU / CDC flashing when COM port is detected
    if (!board.drive && board.comPort) {
      const { targetRegistry } = await import('./targets');
      const progSpec = targetRegistry.getProgrammerSpec(target);
      const t = target.toUpperCase();

      // 1. Arduino Uno R4 (Renesas RA4M1) or any core with arduino-cli upload support
      if (t.includes('UNO_R4') || t.includes('UNOR4') || t.includes('MINIMA') || t.includes('RENESAS') || progSpec.tool === 'dfu-util') {
        const { mbedBuilder } = await import('./mbedBuilder');
        const fqbn = mbedBuilder.getArduinoFqbn(target) || 'arduino:renesas_uno:minima';
        try {
          const cliPath = 'C:\\Program Files\\Arduino IDE\\resources\\app\\lib\\backend\\resources\\arduino-cli.exe';
          const { stdout, stderr } = await execAsync(`"${cliPath}" upload -p ${board.comPort} --fqbn ${fqbn} "${projDir}"`);
          return {
            success: true,
            message: `Firmware successfully uploaded to ${board.boardName || target} on ${board.comPort} via ${progSpec.name}.\n${stdout || stderr}`,
            destPath: board.comPort
          };
        } catch (err: any) {
          throw new Error(`Upload failed via ${progSpec.name}: ${err.message}`);
        }
      }

      // 2. AVR boards (Uno R3, Nano, Mega, Leonardo) -> avrdude
      const isAvr = t.startsWith('ARDUINO_') || t.includes('AVR');
      if (isAvr) {
        const { espFlashService } = await import('./EspFlashService');
        const hexSrc = await fs.pathExists(hexPath) ? hexPath
                     : (srcPath?.endsWith('.hex') ? srcPath : null);
        if (!hexSrc) {
          throw new Error(`No .hex firmware file found in ${buildDir}. Re-build the project to generate one.`);
        }
        const res = await espFlashService.flashWithAvrdude(board.comPort, target, hexSrc);
        if (!res.success) throw new Error(res.log);
        return {
          success: true,
          message: `Firmware flashed to ${board.boardName || target} on ${board.comPort} via ${progSpec.name}.`,
          destPath: board.comPort
        };
      }

      // 3. ESP8266 / ESP32 Family -> esptool
      const { espFlashService } = await import('./EspFlashService');
      const res = await espFlashService.flashWithEsptool(board.comPort, target, srcPath!);
      if (!res.success) throw new Error(res.log);
      return {
        success: true,
        message: `Firmware successfully flashed to ${board.boardName} on ${board.comPort} via ${progSpec.name}.`,
        destPath: board.comPort
      };
    }

    if (!board.drive) {
      throw new Error('No Mbed / ST-Link / Raspberry Pi bootloader drive detected. Connect your board via USB.');
    }

    // Check if target or connected board is Raspberry Pi Pico (RP2040) — C/C++ binary UF2 path
    const isRP2040 = target.toUpperCase().includes('RP2040') || board.targetId === 'RP2040';
    let destPath = path.join(board.drive, destFilename);

    if (isRP2040) {
      const rawBin = await fs.readFile(srcPath);
      const uf2Buffer = this.binToUF2(rawBin);
      destPath = path.join(board.drive, 'mbed_app.uf2');
      await fs.writeFile(destPath, uf2Buffer);
      return {
        success: true,
        message: `Firmware (UF2 format, ${(uf2Buffer.length / 1024).toFixed(1)} KB) successfully burned to ${board.boardName} (${board.drive}) via RPI-RP2 Mass Storage.`,
        destPath
      };
    } else {
      const binStat = await fs.stat(srcPath);
      await fs.copyFile(srcPath, destPath);
      return {
        success: true,
        message: `Firmware (${(binStat.size / 1024).toFixed(1)} KB) successfully burned to ${board.boardName} (${board.drive}) via ST-Link / DAPLink.`,
        destPath
      };
    }
  }
}

export const flashService = new FlashService();
