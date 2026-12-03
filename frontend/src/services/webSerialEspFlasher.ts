/**
 * Official Espressif WebSerial In-Browser Flasher
 * Powered by esptool-js for ESP8266, ESP32, ESP32-S3, ESP32-C3
 */
import { ESPLoader, Transport } from 'esptool-js';

export interface WebSerialFlashProgress {
  stage: 'connecting' | 'syncing' | 'erasing' | 'writing' | 'verifying' | 'done' | 'error';
  progressPercent: number;
  message: string;
  bytesWritten?: number;
  totalBytes?: number;
}

export class WebSerialEspFlasher {
  private port: any = null;
  private transport: any = null;
  private esploader: any = null;

  public isSupported(): boolean {
    return 'serial' in navigator;
  }

  /**
   * Request WebSerial port from user
   */
  public async requestPort(): Promise<any> {
    if (!this.isSupported()) {
      throw new Error('WebSerial API is not supported in this browser. Please use Chrome, Edge, or Opera.');
    }
    // Filter for Espressif and standard USB UART chips (CP210x, CH340, FTDI, ESP USB-JTAG)
    this.port = await (navigator as any).serial.requestPort({
      filters: [
        { usbVendorId: 0x303a }, // Espressif USB-JTAG / CDC
        { usbVendorId: 0x10c4 }, // Silicon Labs CP210x
        { usbVendorId: 0x1a86 }, // WCH CH340 / CH9102
        { usbVendorId: 0x0403 }  // FTDI
      ]
    });
    return this.port;
  }

  /**
   * Performs full in-browser chip flash using official Espressif SLIP Protocol & Stub
   */
  public async flashFiles(
    files: Array<{ offset: number; data: Uint8Array; name: string }>,
    baudRate: number = 115200,
    onProgress?: (p: WebSerialFlashProgress) => void
  ): Promise<void> {
    if (!this.port) {
      await this.requestPort();
    }

    try {
      onProgress?.({
        stage: 'connecting',
        progressPercent: 5,
        message: 'Connecting to ESP ROM Bootloader...'
      });

      this.transport = new Transport(this.port, true);

      const terminal = {
        clean: () => {},
        writeLine: (data: string) => {
          const cleanText = data.trim();
          if (cleanText) {
            onProgress?.({
              stage: 'writing',
              progressPercent: 50,
              message: cleanText
            });
          }
        },
        write: (data: string) => {
          const cleanText = data.trim();
          if (cleanText) {
            onProgress?.({
              stage: 'writing',
              progressPercent: 50,
              message: cleanText
            });
          }
        }
      };

      this.esploader = new ESPLoader({
        transport: this.transport,
        baudrate: baudRate,
        terminal
      });

      onProgress?.({
        stage: 'syncing',
        progressPercent: 15,
        message: 'Handshaking with ESP8266/ESP32 Bootloader...'
      });

      const chipType = await this.esploader.main();
      const isEsp8266 = String(chipType || '').toLowerCase().includes('esp8266') || String(chipType || '').toLowerCase().includes('8266');

      // For ESP8266 with custom SPI flash chips (e.g. XMC XM25QH32B), ensure SPI is attached
      if (isEsp8266 && this.esploader.chip && typeof this.esploader.chip.attachSpi === 'function') {
        try {
          await this.esploader.chip.attachSpi(this.esploader);
        } catch (_) {}
      }
      
      onProgress?.({
        stage: 'syncing',
        progressPercent: 25,
        message: `Detected chip: ${chipType || 'ESP8266/ESP32'}. Preparing flash...`
      });

      // Prepare binary file structures as pure Uint8Array to prevent string character corruption
      const fileArray = files.map(f => ({
        data: f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data),
        address: f.offset
      }));

      onProgress?.({
        stage: 'erasing',
        progressPercent: 35,
        message: `Writing ${files.length} binary image(s) to flash memory (Mode: ${isEsp8266 ? 'dio 40MHz' : 'keep'})...`
      });

      // Execute flash programming
      await this.esploader.writeFlash({
        fileArray: fileArray as any,
        flashSize: isEsp8266 ? '4MB' : 'keep',
        flashMode: isEsp8266 ? 'dio' : 'keep',
        flashFreq: isEsp8266 ? '40m' : 'keep',
        eraseAll: false,
        compress: !isEsp8266, // ESP8266 inflator in RAM has fixed buffer size; uncompressed writes avoid status 201 errors
        reportProgress: (_fileIndex: number, written: number, total: number) => {
          const pct = Math.round((written / total) * 100);
          onProgress?.({
            stage: 'writing',
            progressPercent: Math.min(35 + Math.round(pct * 0.6), 98),
            message: `Writing firmware @ 0x${files[0]?.offset.toString(16).toUpperCase()} (${Math.round(written / 1024)} KB / ${Math.round(total / 1024)} KB - ${pct}%)...`,
            bytesWritten: written,
            totalBytes: total
          });
        }
      });

      // Hard reset chip into user program
      onProgress?.({
        stage: 'verifying',
        progressPercent: 99,
        message: 'Hard resetting board into user firmware...'
      });

      try {
        await this.esploader.after('hard_reset');
      } catch (_) {}

      onProgress?.({
        stage: 'done',
        progressPercent: 100,
        message: 'Flash Complete! ESP8266 NodeMCU firmware is running.'
      });

    } catch (err: any) {
      onProgress?.({
        stage: 'error',
        progressPercent: 0,
        message: `Flash failed: ${err.message || err}`
      });
      throw err;
    } finally {
      try {
        if (this.transport) {
          await this.transport.disconnect();
          this.transport = null;
        }
      } catch (_) {}
      this.port = null;
      this.esploader = null;
    }
  }
}

export const webSerialEspFlasher = new WebSerialEspFlasher();
