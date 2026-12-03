import { MbedTarget, TargetVendorGroup, ProjectSettings, FrameworkType } from '../types';

export interface TargetHardwareSpec {
  id: string;
  name: string;
  vendor: string;
  mcu: string;
  core: string;
  clockSpeedMhz: number;
  fpuType: 'none' | 'softfp' | 'fpv4-sp-d16' | 'fpv5-d16' | 'hardfp';
  instructionSet: 'thumb' | 'arm';
  endianness: 'little' | 'big';
  flashSizeKb: number;
  ramSizeKb: number;
  flashBaseAddress: string;
  ramBaseAddress: string;
  defaultProbe: 'stlink' | 'cmsis-dap' | 'jlink' | 'openocd' | 'pyocd';
  gdbPort: number;
  svdFile: string;
  description: string;
}

export const TARGET_HARDWARE_SPECS: Record<string, TargetHardwareSpec> = {
  NUCLEO_F401RE: {
    id: 'NUCLEO_F401RE',
    name: 'ST Nucleo F401RE',
    vendor: 'STMicroelectronics',
    mcu: 'STM32F401RET6',
    core: 'Cortex-M4',
    clockSpeedMhz: 84,
    fpuType: 'fpv4-sp-d16',
    instructionSet: 'thumb',
    endianness: 'little',
    flashSizeKb: 512,
    ramSizeKb: 96,
    flashBaseAddress: '0x08000000',
    ramBaseAddress: '0x20000000',
    defaultProbe: 'stlink',
    gdbPort: 3333,
    svdFile: 'STM32F401.svd',
    description: 'Popular educational board with Arduino Uno R3 header compatibility.'
  },
  NUCLEO_F429ZI: {
    id: 'NUCLEO_F429ZI',
    name: 'ST Nucleo F429ZI',
    vendor: 'STMicroelectronics',
    mcu: 'STM32F429ZIT6',
    core: 'Cortex-M4',
    clockSpeedMhz: 180,
    fpuType: 'fpv4-sp-d16',
    instructionSet: 'thumb',
    endianness: 'little',
    flashSizeKb: 2048,
    ramSizeKb: 256,
    flashBaseAddress: '0x08000000',
    ramBaseAddress: '0x20000000',
    defaultProbe: 'stlink',
    gdbPort: 3333,
    svdFile: 'STM32F429.svd',
    description: 'High-performance Nucleo-144 board with Ethernet and USB support.'
  },
  DISCO_F407VG: {
    id: 'DISCO_F407VG',
    name: 'ST Discovery F407VG',
    vendor: 'STMicroelectronics',
    mcu: 'STM32F407VGT6',
    core: 'Cortex-M4',
    clockSpeedMhz: 168,
    fpuType: 'fpv4-sp-d16',
    instructionSet: 'thumb',
    endianness: 'little',
    flashSizeKb: 1024,
    ramSizeKb: 192,
    flashBaseAddress: '0x08000000',
    ramBaseAddress: '0x20000000',
    defaultProbe: 'stlink',
    gdbPort: 3333,
    svdFile: 'STM32F407.svd',
    description: 'Classic Discovery board with audio DAC, motion sensor, and user LEDs.'
  },
  FRDM_KL25Z: {
    id: 'FRDM_KL25Z',
    name: 'NXP FRDM-KL25Z',
    vendor: 'NXP Semiconductors',
    mcu: 'MKL25Z128VLK4',
    core: 'Cortex-M0+',
    clockSpeedMhz: 48,
    fpuType: 'none',
    instructionSet: 'thumb',
    endianness: 'little',
    flashSizeKb: 128,
    ramSizeKb: 16,
    flashBaseAddress: '0x00000000',
    ramBaseAddress: '0x1FFFF000',
    defaultProbe: 'cmsis-dap',
    gdbPort: 3333,
    svdFile: 'MKL25Z4.svd',
    description: 'Freedom development platform for Kinetis L series with capacitive touch and RGB LED.'
  },
  FRDM_KL27Z: {
    id: 'FRDM_KL27Z',
    name: 'NXP FRDM-KL27Z',
    vendor: 'NXP Semiconductors',
    mcu: 'MKL27Z64VLH4',
    core: 'Cortex-M0+',
    clockSpeedMhz: 48,
    fpuType: 'none',
    instructionSet: 'thumb',
    endianness: 'little',
    flashSizeKb: 64,
    ramSizeKb: 16,
    flashBaseAddress: '0x00000000',
    ramBaseAddress: '0x1FFFFC00',
    defaultProbe: 'cmsis-dap',
    gdbPort: 3333,
    svdFile: 'MKL27Z644.svd',
    description: 'NXP Freedom platform for Kinetis KL27 MCUs with full-speed USB 2.0.'
  },
  LPC1768: {
    id: 'LPC1768',
    name: 'NXP LPC1768',
    vendor: 'NXP Semiconductors',
    mcu: 'LPC1768',
    core: 'Cortex-M3',
    clockSpeedMhz: 96,
    fpuType: 'none',
    instructionSet: 'thumb',
    endianness: 'little',
    flashSizeKb: 512,
    ramSizeKb: 64,
    flashBaseAddress: '0x00000000',
    ramBaseAddress: '0x10000000',
    defaultProbe: 'cmsis-dap',
    gdbPort: 3333,
    svdFile: 'LPC176x.svd',
    description: 'The iconic classic Mbed DIP board.'
  },
  K64F: {
    id: 'K64F',
    name: 'NXP FRDM-K64F',
    vendor: 'NXP Semiconductors',
    mcu: 'MK64FN1M0VLL12',
    core: 'Cortex-M4',
    clockSpeedMhz: 120,
    fpuType: 'fpv4-sp-d16',
    instructionSet: 'thumb',
    endianness: 'little',
    flashSizeKb: 1024,
    ramSizeKb: 256,
    flashBaseAddress: '0x00000000',
    ramBaseAddress: '0x1FFF0000',
    defaultProbe: 'cmsis-dap',
    gdbPort: 3333,
    svdFile: 'MK64F12.svd',
    description: 'Freedom platform with Ethernet, SD card, and accelerometer/magnetometer.'
  },
  RP2040: {
    id: 'RP2040',
    name: 'Raspberry Pi Pico (RP2040)',
    vendor: 'Raspberry Pi',
    mcu: 'RP2040',
    core: 'Dual Cortex-M0+',
    clockSpeedMhz: 133,
    fpuType: 'none',
    instructionSet: 'thumb',
    endianness: 'little',
    flashSizeKb: 2048,
    ramSizeKb: 264,
    flashBaseAddress: '0x10000000',
    ramBaseAddress: '0x20000000',
    defaultProbe: 'cmsis-dap',
    gdbPort: 3333,
    svdFile: 'rp2040.svd',
    description: 'Dual-core Cortex-M0+ microcontroller board with 8 Programmable I/O (PIO) state machines.'
  },
  NRF52840_DK: {
    id: 'NRF52840_DK',
    name: 'Nordic nRF52840 DK',
    vendor: 'Nordic Semiconductor',
    mcu: 'nRF52840',
    core: 'Cortex-M4',
    clockSpeedMhz: 64,
    fpuType: 'fpv4-sp-d16',
    instructionSet: 'thumb',
    endianness: 'little',
    flashSizeKb: 1024,
    ramSizeKb: 256,
    flashBaseAddress: '0x00000000',
    ramBaseAddress: '0x20000000',
    defaultProbe: 'jlink',
    gdbPort: 2331,
    svdFile: 'nrf52840.svd',
    description: 'Bluetooth 5, Bluetooth mesh, and Thread/Zigbee development board.'
  },
  ESP32_WROOM_32: {
    id: 'ESP32_WROOM_32',
    name: 'Espressif ESP32 (DevKit v1 / WROOM-32)',
    vendor: 'Espressif Systems',
    mcu: 'ESP32-D0WDQ6',
    core: 'Xtensa Dual-Core LX6',
    clockSpeedMhz: 240,
    fpuType: 'hardfp',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 4096,
    ramSizeKb: 520,
    flashBaseAddress: '0x3F400000',
    ramBaseAddress: '0x3FFAE000',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'esp32.svd',
    description: 'Flagship 2.4 GHz Wi-Fi and Bluetooth combo chip with dual-core Xtensa 32-bit LX6 MCU.'
  },
  ESP32_S3_DEVKITC: {
    id: 'ESP32_S3_DEVKITC',
    name: 'Espressif ESP32-S3 (DevKitC-1)',
    vendor: 'Espressif Systems',
    mcu: 'ESP32-S3',
    core: 'Xtensa Dual-Core LX7 (Vector AI)',
    clockSpeedMhz: 240,
    fpuType: 'hardfp',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 8192,
    ramSizeKb: 512,
    flashBaseAddress: '0x3C000000',
    ramBaseAddress: '0x3FC88000',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'esp32s3.svd',
    description: 'Dual-core Xtensa LX7 MCU with vector instructions for AI machine learning and built-in USB-JTAG.'
  },
  ESP32_C3_DEVKITM: {
    id: 'ESP32_C3_DEVKITM',
    name: 'Espressif ESP32-C3 (DevKitM-1)',
    vendor: 'Espressif Systems',
    mcu: 'ESP32-C3',
    core: 'RISC-V 32-bit Single-Core (RV32IMC)',
    clockSpeedMhz: 160,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 4096,
    ramSizeKb: 400,
    flashBaseAddress: '0x3C000000',
    ramBaseAddress: '0x3FC80000',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'esp32c3.svd',
    description: 'Ultra-low-power, high-security 32-bit RISC-V SoC with Wi-Fi and Bluetooth 5 (LE).'
  },
  ESP32_C6_DEVKITC: {
    id: 'ESP32_C6_DEVKITC',
    name: 'Espressif ESP32-C6 (DevKitC-1)',
    vendor: 'Espressif Systems',
    mcu: 'ESP32-C6',
    core: 'RISC-V 32-bit RV32IMAC',
    clockSpeedMhz: 160,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 4096,
    ramSizeKb: 512,
    flashBaseAddress: '0x42000000',
    ramBaseAddress: '0x40800000',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'esp32c6.svd',
    description: 'Wi-Fi 6 (802.11ax), Bluetooth 5, 802.15.4 (Zigbee 3.0 and Thread) RISC-V SoC.'
  },
  ESP32_CAM: {
    id: 'ESP32_CAM',
    name: 'AI-Thinker ESP32-CAM (OV2640)',
    vendor: 'Espressif Systems',
    mcu: 'ESP32-S',
    core: 'Xtensa Dual-Core LX6',
    clockSpeedMhz: 240,
    fpuType: 'hardfp',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 4096,
    ramSizeKb: 520,
    flashBaseAddress: '0x3F400000',
    ramBaseAddress: '0x3FFAE000',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'esp32.svd',
    description: 'Small-form-factor camera module with OV2640 2MP sensor, on-board flash LED, and 4MB PSRAM.'
  },
  ESP8266_NODEMCU: {
    id: 'ESP8266_NODEMCU',
    name: 'NodeMCU v2 (ESP8266 ESP-12E)',
    vendor: 'Espressif Systems',
    mcu: 'ESP8266EX',
    core: 'Xtensa Single-Core L106',
    clockSpeedMhz: 80,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 4096,
    ramSizeKb: 80,
    flashBaseAddress: '0x40200000',
    ramBaseAddress: '0x3FFE8000',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'esp8266.svd',
    description: 'Wi-Fi enabled IoT board powered by 32-bit Xtensa L106 MCU.'
  },

  // ============================================================
  // Classic Arduino AVR Boards
  // ============================================================
  ARDUINO_UNO: {
    id: 'ARDUINO_UNO',
    name: 'Arduino Uno R3 (ATmega328P)',
    vendor: 'Arduino',
    mcu: 'ATmega328P',
    core: 'AVR 8-bit',
    clockSpeedMhz: 16,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 32,
    ramSizeKb: 2,
    flashBaseAddress: '0x0000',
    ramBaseAddress: '0x0100',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'atmega328p.svd',
    description: 'The classic Arduino Uno with ATmega328P @ 16 MHz. 32KB Flash, 2KB SRAM, 1KB EEPROM.'
  },
  ARDUINO_NANO: {
    id: 'ARDUINO_NANO',
    name: 'Arduino Nano (ATmega328P)',
    vendor: 'Arduino',
    mcu: 'ATmega328P',
    core: 'AVR 8-bit',
    clockSpeedMhz: 16,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 32,
    ramSizeKb: 2,
    flashBaseAddress: '0x0000',
    ramBaseAddress: '0x0100',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'atmega328p.svd',
    description: 'Compact Arduino Nano with ATmega328P. Same CPU as Uno in a mini form factor. CH340 or FTDI USB.'
  },
  ARDUINO_MEGA: {
    id: 'ARDUINO_MEGA',
    name: 'Arduino Mega 2560 R3',
    vendor: 'Arduino',
    mcu: 'ATmega2560',
    core: 'AVR 8-bit',
    clockSpeedMhz: 16,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 256,
    ramSizeKb: 8,
    flashBaseAddress: '0x0000',
    ramBaseAddress: '0x0200',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'atmega2560.svd',
    description: 'Arduino Mega 2560 with 256KB Flash, 8KB RAM, 54 digital I/O pins, 4 UARTs. Ideal for large projects.'
  },
  ARDUINO_NANO_EVERY: {
    id: 'ARDUINO_NANO_EVERY',
    name: 'Arduino Nano Every (ATmega4809)',
    vendor: 'Arduino',
    mcu: 'ATmega4809',
    core: 'AVR 8-bit (megaAVR-0 series)',
    clockSpeedMhz: 20,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 48,
    ramSizeKb: 6,
    flashBaseAddress: '0x4000',
    ramBaseAddress: '0x3C00',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'atmega4809.svd',
    description: 'Modern Arduino Nano replacement with ATmega4809 @ 20MHz, 48KB Flash, 6KB RAM. 5V tolerant.'
  },
  ARDUINO_LEONARDO: {
    id: 'ARDUINO_LEONARDO',
    name: 'Arduino Leonardo (ATmega32U4)',
    vendor: 'Arduino',
    mcu: 'ATmega32U4',
    core: 'AVR 8-bit',
    clockSpeedMhz: 16,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 32,
    ramSizeKb: 2,
    flashBaseAddress: '0x0000',
    ramBaseAddress: '0x0100',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'atmega32u4.svd',
    description: 'Arduino Leonardo with built-in USB HID. Can act as a keyboard, mouse, or joystick. CDC bootloader.'
  },
  ARDUINO_MICRO: {
    id: 'ARDUINO_MICRO',
    name: 'Arduino Micro (ATmega32U4)',
    vendor: 'Arduino',
    mcu: 'ATmega32U4',
    core: 'AVR 8-bit',
    clockSpeedMhz: 16,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 32,
    ramSizeKb: 2,
    flashBaseAddress: '0x0000',
    ramBaseAddress: '0x0100',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'atmega32u4.svd',
    description: 'Compact Arduino Micro with native USB HID (ATmega32U4). Compatible with Adafruit Pro Trinket footprint.'
  },
  ARDUINO_PRO_MINI_5V: {
    id: 'ARDUINO_PRO_MINI_5V',
    name: 'Arduino Pro Mini 5V 16MHz (ATmega328P)',
    vendor: 'Arduino',
    mcu: 'ATmega328P',
    core: 'AVR 8-bit',
    clockSpeedMhz: 16,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 32,
    ramSizeKb: 2,
    flashBaseAddress: '0x0000',
    ramBaseAddress: '0x0100',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'atmega328p.svd',
    description: 'Bare-bones 5V/16MHz Pro Mini. No USB — requires external FTDI/CH340 adapter to program via UART.'
  },
  ARDUINO_PRO_MINI_3V3: {
    id: 'ARDUINO_PRO_MINI_3V3',
    name: 'Arduino Pro Mini 3.3V 8MHz (ATmega328P)',
    vendor: 'Arduino',
    mcu: 'ATmega328P',
    core: 'AVR 8-bit',
    clockSpeedMhz: 8,
    fpuType: 'none',
    instructionSet: 'arm',
    endianness: 'little',
    flashSizeKb: 32,
    ramSizeKb: 2,
    flashBaseAddress: '0x0000',
    ramBaseAddress: '0x0100',
    defaultProbe: 'openocd',
    gdbPort: 3333,
    svdFile: 'atmega328p.svd',
    description: 'Low-power 3.3V/8MHz Pro Mini. Ideal for battery applications and interfacing with 3.3V peripherals.'
  }
};

export const MBED_TARGETS: MbedTarget[] = Object.values(TARGET_HARDWARE_SPECS).map(spec => ({
  id: spec.id,
  name: spec.name,
  vendor: spec.vendor,
  mcu: `${spec.mcu} (${spec.core} @ ${spec.clockSpeedMhz}MHz, ${spec.flashSizeKb}KB Flash, ${spec.ramSizeKb}KB RAM)`,
  description: spec.description
}));

import { boardManager } from './PackageManager/BoardManagerService';

export interface TargetProgrammerSpec {
  id: string;
  name: string;
  tool: 'esptool' | 'avrdude' | 'arduino-cli' | 'dfu-util' | 'stlink' | 'cmsis-dap' | 'uf2' | 'jlink';
  protocol: string;
  baudRate?: number;
  interface: 'serial' | 'mass-storage' | 'swd' | 'dfu' | 'jtag';
  description: string;
}

export class TargetRegistryService {
  public getAllTargets(): MbedTarget[] {
    const list = [...MBED_TARGETS];
    const existingIds = new Set(list.map(t => t.id.toUpperCase()));

    // Dynamically discover and merge installed board cores
    try {
      const installedPlatforms = boardManager.getAllPlatforms().filter(p => p.status === 'installed');
      for (const platform of installedPlatforms) {
        for (const board of platform.boards) {
          const boardId = board.fqbn 
            ? board.fqbn.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase()
            : `${platform.architecture.toUpperCase()}_${board.name.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase()}`;

          if (!existingIds.has(boardId)) {
            existingIds.add(boardId);
            list.push({
              id: boardId,
              name: board.name,
              vendor: platform.category || platform.maintainer || 'Custom',
              mcu: `${platform.architecture.toUpperCase()} Core (v${platform.version})`,
              description: `Installed via Board Manager (${platform.name})`
            });
          }
        }
      }
    } catch (_) {}

    return list;
  }

  public getTargetById(id: string): MbedTarget | undefined {
    return this.getAllTargets().find(t => t.id === id || t.id.toLowerCase() === id.toLowerCase());
  }

  public getHardwareSpec(id: string): TargetHardwareSpec {
    const key = id.toUpperCase();
    return TARGET_HARDWARE_SPECS[key] || TARGET_HARDWARE_SPECS['NUCLEO_F401RE'];
  }

  public getProgrammerSpec(targetId: string): TargetProgrammerSpec {
    const id = targetId.toUpperCase();

    // ── Arduino UNO R4 (Renesas RA4M1) ───────────────────────
    if (id.includes('UNO_R4') || id.includes('UNOR4') || id.includes('MINIMA') || id.includes('RENESAS')) {
      return {
        id: 'dfu_renesas',
        name: 'dfu-util / Renesas RA4M1 Bootloader',
        tool: 'dfu-util',
        protocol: 'USB DFU / CDC',
        baudRate: 115200,
        interface: 'dfu',
        description: 'Arduino Uno R4 Renesas RA4M1 USB Bootloader'
      };
    }

    // ── ESP8266 ──────────────────────────────────────────────
    if (id.includes('ESP8266') || id.includes('NODEMCU')) {
      return {
        id: 'esptool_8266',
        name: 'esptool.py (ESP8266 Serial Bootloader)',
        tool: 'esptool',
        protocol: 'ESP UART ROM Bootloader',
        baudRate: 115200,
        interface: 'serial',
        description: 'UART bootloader with auto-reset (DTR/RTS)'
      };
    }

    // ── ESP32 Family ─────────────────────────────────────────
    if (id.includes('ESP32')) {
      return {
        id: 'esptool_32',
        name: 'esptool.py (ESP32 ROM Bootloader)',
        tool: 'esptool',
        protocol: 'ESP-IDF Native USB-JTAG / UART',
        baudRate: 460800,
        interface: 'serial',
        description: 'High-speed UART / Native USB-CDC flasher'
      };
    }

    // ── Classic Arduino AVR ───────────────────────────────────
    if (id === 'ARDUINO_NANO' || id === 'ARDUINO_AVR_NANO') {
      return {
        id: 'avrdude_nano',
        name: 'avrdude (ATmega328P Old Bootloader @ 57600)',
        tool: 'avrdude',
        protocol: 'STK500v1',
        baudRate: 57600,
        interface: 'serial',
        description: 'Classic Arduino Nano 57.6k baud bootloader'
      };
    }
    if (id === 'ARDUINO_MEGA' || id === 'ARDUINO_AVR_MEGA') {
      return {
        id: 'avrdude_mega',
        name: 'avrdude (Wiring / STK500v2 @ 115200)',
        tool: 'avrdude',
        protocol: 'Wiring / STK500v2',
        baudRate: 115200,
        interface: 'serial',
        description: 'Arduino Mega 2560 115.2k baud bootloader'
      };
    }
    if (id === 'ARDUINO_LEONARDO' || id === 'ARDUINO_MICRO' || id.includes('LEONARDO')) {
      return {
        id: 'avrdude_avr109',
        name: 'avrdude (AVR109 / Caterina CDC)',
        tool: 'avrdude',
        protocol: 'AVR109',
        baudRate: 57600,
        interface: 'serial',
        description: 'Native USB 1200bps touch-reset bootloader'
      };
    }
    if (id.startsWith('ARDUINO_') || id.includes('AVR')) {
      return {
        id: 'avrdude_uno',
        name: 'avrdude (Optiboot STK500v1 @ 115200)',
        tool: 'avrdude',
        protocol: 'STK500v1',
        baudRate: 115200,
        interface: 'serial',
        description: 'Classic Arduino Uno 115.2k baud bootloader'
      };
    }

    // ── Raspberry Pi Pico (RP2040) ───────────────────────────
    if (id.includes('RP2040') || id.includes('PICO')) {
      return {
        id: 'uf2_rp2040',
        name: 'RPI-RP2 Mass Storage UF2 / Picotool',
        tool: 'uf2',
        protocol: 'UF2 USB Mass Storage',
        interface: 'mass-storage',
        description: 'Raspberry Pi Pico USB UF2 bootloader drive'
      };
    }

    // ── NXP Freedom / LPC ────────────────────────────────────
    if (id.includes('KL25Z') || id.includes('KL27Z') || id.includes('LPC1768') || id.includes('K64F')) {
      return {
        id: 'cmsis_dap',
        name: 'OpenSDA / CMSIS-DAP DAPLink',
        tool: 'cmsis-dap',
        protocol: 'CMSIS-DAP / Mass Storage',
        interface: 'swd',
        description: 'NXP OpenSDA / ARM CMSIS-DAP probe'
      };
    }

    // ── Nordic nRF52 ─────────────────────────────────────────
    if (id.includes('NRF52')) {
      return {
        id: 'jlink_nrf',
        name: 'SEGGER J-Link / nrfjprog',
        tool: 'jlink',
        protocol: 'SWD',
        interface: 'swd',
        description: 'SEGGER J-Link onboard debug probe'
      };
    }

    // ── STM32 / Default ──────────────────────────────────────
    return {
      id: 'stlink_v2',
      name: 'ST-Link V2/V3 / DAPLink Mass Storage',
      tool: 'stlink',
      protocol: 'SWD / Mass Storage',
      interface: 'swd',
      description: 'Onboard ST-Link V2-1 / V3 debugger & probe'
    };
  }

  public getSupportedFrameworks(targetId: string): FrameworkType[] {
    const id = targetId.toUpperCase();
    if (id.includes('ESP32') || id.includes('ESP8266') || id.includes('NODEMCU')) {
      return ['esp-idf', 'arduino', 'baremetal', 'micropython'];
    }
    if (id.startsWith('ARDUINO_') || id.includes('AVR') || id.includes('MEGA')) {
      return ['arduino', 'baremetal'];
    }
    if (id.includes('RP2040') || id.includes('PICO')) {
      return ['arduino', 'mbed', 'cmsis', 'micropython'];
    }
    if (id.includes('STM32') || id.includes('NUCLEO') || id.includes('DISCO')) {
      return ['arduino', 'mbed', 'cmsis', 'hal', 'micropython'];
    }
    return ['arduino', 'mbed', 'cmsis', 'hal', 'micropython'];
  }

  public getVendorGroups(): TargetVendorGroup[] {
    const groupsMap = new Map<string, MbedTarget[]>();
    const all = this.getAllTargets();
    for (const target of all) {
      if (!groupsMap.has(target.vendor)) {
        groupsMap.set(target.vendor, []);
      }
      groupsMap.get(target.vendor)!.push(target);
    }

    return Array.from(groupsMap.entries()).map(([vendor, targets]) => ({
      vendor,
      targets
    }));
  }

  public getArchitecture(targetId: string): 'arm' | 'xtensa' | 'riscv' | 'avr' {
    const id = targetId.toUpperCase();
    if (id.includes('ESP32_C3') || id.includes('ESP32_C6') || id.includes('ESP32C3') || id.includes('ESP32C6')) {
      return 'riscv';
    }
    if (id.includes('ESP32') || id.includes('ESP8266') || id.includes('XTENSA')) {
      return 'xtensa';
    }
    if (id.startsWith('ARDUINO_')) {
      return 'avr';
    }
    return 'arm';
  }

  public getCpuFlags(targetId: string): string {
    const id = targetId.toUpperCase();
    switch (id) {
      case 'ESP8266_NODEMCU':
        return '-DESP8266 -DARDUINO_ARCH_ESP8266 -DF_CPU=80000000L';
      case 'ESP32_WROOM_32':
      case 'ESP32_CAM':
        return '-DESP32 -DARDUINO_ARCH_ESP32 -DIDF_VER=\\"v5.1\\"';
      case 'ESP32_S3_DEVKITC':
        return '-DESP32_S3 -DARDUINO_ARCH_ESP32 -DIDF_VER=\\"v5.1\\"';
      case 'ESP32_C3_DEVKITM':
      case 'ESP32_C6_DEVKITC':
        return '-march=rv32imc -mabi=ilp32 -DESP32_C3 -DIDF_VER=\\"v5.1\\"';
      case 'FRDM_KL25Z':
      case 'KL25Z':
      case 'FRDM_KL27Z':
      case 'KL27Z':
      case 'RP2040':
      case 'PICO':
        return '-mcpu=cortex-m0plus -mthumb';
      case 'LPC1768':
        return '-mcpu=cortex-m3 -mthumb';
      case 'NUCLEO_F401RE':
      case 'NUCLEO_F429ZI':
      case 'DISCO_F407VG':
      case 'K64F':
      case 'NRF52840_DK':
      default:
        return '-mcpu=cortex-m4 -mthumb -mfloat-abi=softfp -mfpu=fpv4-sp-d16';
    }
  }

  public getLinkerScript(targetId: string, corePath: string): string {
    const id = targetId.toUpperCase();
    if (id.includes('KL25Z')) {
      return `${corePath}/targets/kl25z.ld`;
    } else if (id.includes('KL27Z')) {
      return `${corePath}/targets/kl27z.ld`;
    } else if (id.includes('LPC1768')) {
      return `${corePath}/targets/lpc1768.ld`;
    } else if (id.includes('RP2040') || id.includes('PICO')) {
      return `${corePath}/targets/rp2040.ld`;
    }
    return `${corePath}/targets/stm32f401xe.ld`;
  }

  public getStartupSrc(targetId: string, corePath: string): string {
    const id = targetId.toUpperCase();
    if (id.includes('ESP8266') || id.includes('ESP32')) {
      return `"${corePath}/../frameworks/arduino/Arduino.cpp"`;
    } else if (id.includes('KL25Z')) {
      return `"${corePath}/targets/startup_kl25z.c"`;
    } else if (id.includes('KL27Z')) {
      return `"${corePath}/targets/startup_kl27z.S"
    "${corePath}/targets/system_kl27z.c"
    "${corePath}/targets/board_kl27z.c"
    "${corePath}/targets/clock_config_kl27z.c"
    "${corePath}/targets/pin_mux_kl27z.c"
    "${corePath}/drivers/fsl_clock.c"
    "${corePath}/drivers/fsl_common.c"
    "${corePath}/drivers/fsl_gpio.c"
    "${corePath}/drivers/fsl_lpuart.c"
    "${corePath}/drivers/fsl_smc.c"
    "${corePath}/drivers/fsl_uart.c"
    "${corePath}/components/uart/fsl_adapter_lpuart.c"
    "${corePath}/components/lists/fsl_component_generic_list.c"
    "${corePath}/utilities/debug_console_lite/fsl_debug_console.c"
    "${corePath}/utilities/debug_console_lite/fsl_assert.c"`;
    } else if (id.includes('LPC1768')) {
      return `"${corePath}/targets/startup_lpc1768.c"`;
    } else if (id.includes('RP2040') || id.includes('PICO')) {
      return `"${corePath}/targets/startup_rp2040.c"`;
    }
    return `"${corePath}/targets/startup_stm32f401xe.c"`;
  }

  public getTargetIncludes(targetId: string, corePath: string): string[] {
    const id = targetId.toUpperCase();
    if (id.includes('ESP8266') || id.includes('ESP32')) {
      return [
        `"${corePath}/../frameworks/arduino"`,
        `"${corePath}/../frameworks/esp-idf"`
      ];
    } else if (id.includes('KL27Z')) {
      return [
        `"${corePath}/targets"`,
        `"${corePath}/drivers"`,
        `"${corePath}/components/uart"`,
        `"${corePath}/components/lists"`,
        `"${corePath}/utilities/debug_console_lite"`,
        `"${corePath}/utilities/str"`
      ];
    }
    return [];
  }

  public getTargetDefines(targetId: string): string[] {
    const id = targetId.toUpperCase();
    if (id.includes('ESP8266')) {
      return ['TARGET_ESP8266', 'ESP8266', 'ARDUINO_ARCH_ESP8266', 'F_CPU=80000000L'];
    } else if (id.includes('ESP32')) {
      return ['TARGET_ESP32', 'ESP32', 'ARDUINO_ARCH_ESP32', 'IDF_VER=\\"v5.1\\"'];
    } else if (id === 'ARDUINO_MEGA') {
      return ['ARDUINO_AVR_MEGA2560', 'ARDUINO_ARCH_AVR', 'F_CPU=16000000L'];
    } else if (id === 'ARDUINO_NANO_EVERY') {
      return ['ARDUINO_AVR_NANO_EVERY', 'ARDUINO_ARCH_MEGAAVR', 'F_CPU=20000000L'];
    } else if (id === 'ARDUINO_LEONARDO' || id === 'ARDUINO_MICRO') {
      return ['ARDUINO_AVR_LEONARDO', 'ARDUINO_ARCH_AVR', 'F_CPU=16000000L', 'USB_VID=0x2341', 'USB_PID=0x8036'];
    } else if (id === 'ARDUINO_PRO_MINI_3V3') {
      return ['ARDUINO_AVR_PRO', 'ARDUINO_ARCH_AVR', 'F_CPU=8000000L'];
    } else if (id.startsWith('ARDUINO_')) {
      // UNO, NANO, PRO_MINI_5V and any other AVR
      return ['ARDUINO_AVR_UNO', 'ARDUINO_ARCH_AVR', 'F_CPU=16000000L'];
    } else if (id.includes('KL25Z')) {
      return ['TARGET_KL25Z', 'TARGET_FRDM_KL25Z', 'TARGET_KINETIS'];
    } else if (id.includes('KL27Z')) {
      return ['TARGET_KL27Z', 'TARGET_FRDM_KL27Z', 'TARGET_KINETIS', 'CPU_MKL27Z64VLH4', 'FRDM_KL27Z', 'FREEDOM', 'SDK_DEBUGCONSOLE=1'];
    } else if (id.includes('LPC1768')) {
      return ['TARGET_LPC1768', 'TARGET_NXP'];
    } else if (id.includes('RP2040') || id.includes('PICO')) {
      return ['TARGET_RP2040', 'TARGET_RASPBERRYPI'];
    }
    return ['TARGET_NUCLEO_F401RE', 'TARGET_STM32F4'];
  }

  public getDefaultProjectSettings(targetId: string, framework?: FrameworkType, buildType = 'Develop'): ProjectSettings {
    const spec = this.getHardwareSpec(targetId);
    const targetDefines = this.getTargetDefines(targetId);

    // Add framework specific defines
    const defines = [...targetDefines];
    if (buildType === 'Debug' || buildType === 'Develop') {
      defines.push('DEBUG=1', '_DEBUG');
    } else {
      defines.push('NDEBUG=1');
    }

    const optimizationLevel = buildType === 'Release' ? '-Os' : buildType === 'Debug' ? '-O0' : '-Og';

    return {
      target: {
        target: spec.id,
        mcu: spec.mcu,
        vendor: spec.vendor,
        core: spec.core,
        clockSpeedMhz: spec.clockSpeedMhz,
        fpuType: spec.fpuType,
        instructionSet: spec.instructionSet,
        endianness: spec.endianness,
        flashSizeKb: spec.flashSizeKb,
        ramSizeKb: spec.ramSizeKb,
        flashBaseAddress: spec.flashBaseAddress,
        ramBaseAddress: spec.ramBaseAddress
      },
      cpp: {
        optimizationLevel: optimizationLevel as any,
        cStandard: 'c11',
        cppStandard: 'c++14',
        warnings: {
          all: true,
          extra: false,
          error: false,
          pedantic: false,
          shadow: false
        },
        defines,
        includePaths: ['include'],
        strictIso: false,
        enableExceptions: false,
        enableRtti: false,
        floatPrintf: true,
        charIsSigned: true
      },
      linker: {
        linkerScriptMode: 'auto',
        customLinkerScript: '',
        garbageCollectSections: true,
        generateMapFile: true,
        printMemoryUsage: true,
        linkMathLib: true,
        enableSemihosting: false,
        nanoSpecs: true,
        customLinkerFlags: ''
      },
      debugger: {
        probeType: spec.defaultProbe,
        gdbPort: spec.gdbPort,
        interfaceSpeedKhz: 4000,
        resetType: 'sysresetreq',
        verifyFlash: true,
        runToMainOnHalt: true,
        enableRttLogging: false,
        svdFile: spec.svdFile
      },
      user: {
        preBuildCommand: '',
        postBuildCommand: '',
        customCmakeFlags: '',
        customCompilerFlags: '',
        generateHex: true,
        generateBin: true,
        generateDisassembly: false
      }
    };
  }
}

export const targetRegistry = new TargetRegistryService();
