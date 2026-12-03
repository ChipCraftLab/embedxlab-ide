// Web Hardware Bridge for Cloud-Hosted EmbedXLab IDE
// Supports direct in-browser Web Serial API (navigator.serial) & Web File System Access API for USB Mass Storage Burning

export interface WebSerialState {
  connected: boolean;
  portName?: string;
  baudRate: number;
  error?: string;
}

class WebHardwareService {
  private port: any = null;
  private reader: any = null;
  private isReading = false;
  private currentBaud = 115200;
  private directoryHandle: any = null;
  private dataListeners: Set<(chunk: string) => void> = new Set();
  private disconnectListeners: Set<() => void> = new Set();
  private logBuffer: string = '';

  public getLogBuffer(): string {
    return this.logBuffer;
  }

  public clearLogBuffer(): void {
    this.logBuffer = '';
  }

  public subscribe(listener: (chunk: string) => void) {
    this.dataListeners.add(listener);
  }

  public unsubscribe(listener: (chunk: string) => void) {
    this.dataListeners.delete(listener);
  }

  public subscribeDisconnect(listener: () => void) {
    this.disconnectListeners.add(listener);
  }

  public unsubscribeDisconnect(listener: () => void) {
    this.disconnectListeners.delete(listener);
  }

  public isConnected(): boolean {
    return this.port !== null && this.isReading;
  }

  public getPortInfo(): string {
    if (!this.port || !this.port.getInfo) return '';
    const info = this.port.getInfo();
    const vid = info.usbVendorId ? `0x${info.usbVendorId.toString(16).padStart(4, '0')}` : 'USB';
    const pid = info.usbProductId ? `0x${info.usbProductId.toString(16).padStart(4, '0')}` : 'VCP';
    return `${vid}:${pid}`;
  }

  // 1. Web Serial Detection
  public isWebSerialSupported(): boolean {
    return typeof navigator !== 'undefined' && 'serial' in navigator;
  }

  public isFileSystemAccessSupported(): boolean {
    return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
  }

  // 2. Connect to Board via Web Serial API
  public async requestAndConnect(
    baudRate = 115200,
    onData: (chunk: string) => void,
    onDisconnect?: () => void
  ): Promise<{ success: boolean; message: string }> {
    if (!this.isWebSerialSupported()) {
      return {
        success: false,
        message: 'Web Serial API is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Opera.'
      };
    }

    try {
      // 1. If any port is currently open, clean it up completely
      if (this.port) {
        await this.disconnect();
      }

      // 2. Always open Chrome's native device picker so user selects their active board (KL27Z, KL25Z, Nucleo, Pico, etc.)
      const selectedPort = await (navigator as any).serial.requestPort();
      if (!selectedPort) {
        return { success: false, message: 'No serial device selected.' };
      }

      this.port = selectedPort;
      this.currentBaud = baudRate;

      // 3. Open port with standard 8-N-1 UART framing
      await this.port.open({ 
        baudRate,
        dataBits: 8,
        stopBits: 1,
        parity: 'none',
        flowControl: 'none',
        bufferSize: 16384
      });

      // 4. Assert DTR=true so Arduino Uno R4 / USB CDC / AVR begins sending Serial data, keep RTS=false
      if (this.port.setSignals) {
        try {
          await this.port.setSignals({ dataTerminalReady: true, requestToSend: false });
        } catch {}
      }

      // 5. Start direct reader loop
      this.startReading(onData, onDisconnect);

      const info = this.port.getInfo ? this.port.getInfo() : {};
      const vid = info.usbVendorId ? `0x${info.usbVendorId.toString(16).padStart(4, '0')}` : 'USB';
      const pid = info.usbProductId ? `0x${info.usbProductId.toString(16).padStart(4, '0')}` : 'VCP';

      return {
        success: true,
        message: `Web Serial Connected (${vid}:${pid} @ ${baudRate} baud)`
      };
    } catch (err: any) {
      if (err.name === 'NotFoundError') {
        return { success: false, message: 'No serial device selected.' };
      }
      
      const isLocked = err.message && (err.message.includes('Failed to open') || err.message.includes('Access denied'));
      if (isLocked) {
        return {
          success: false,
          message: `COM port is busy or locked by another application. Please close other serial monitors (PuTTY, Arduino IDE, etc.) and try again.`
        };
      }

      return { success: false, message: `Failed to connect via Web Serial: ${err.message}` };
    }
  }

  // 2.1 Seamlessly change baud rate without re-prompting device picker
  public async changeBaudRate(
    newBaud: number,
    onData: (chunk: string) => void,
    onDisconnect?: () => void
  ): Promise<{ success: boolean; message: string }> {
    if (!this.port) {
      return this.requestAndConnect(newBaud, onData, onDisconnect);
    }

    try {
      const activePort = this.port;
      this.isReading = false;
      if (this.reader) {
        try {
          await this.reader.cancel();
          this.reader.releaseLock();
        } catch {}
        this.reader = null;
      }
      try {
        await activePort.close();
      } catch {}

      this.port = activePort;
      this.currentBaud = newBaud;

      await this.port.open({
        baudRate: newBaud,
        dataBits: 8,
        stopBits: 1,
        parity: 'none',
        flowControl: 'none',
        bufferSize: 16384
      });

      if (this.port.setSignals) {
        try {
          await this.port.setSignals({ dataTerminalReady: true, requestToSend: false });
        } catch {}
      }

      this.startReading(onData, onDisconnect);

      const info = this.port.getInfo ? this.port.getInfo() : {};
      const vid = info.usbVendorId ? `0x${info.usbVendorId.toString(16).padStart(4, '0')}` : 'USB';
      const pid = info.usbProductId ? `0x${info.usbProductId.toString(16).padStart(4, '0')}` : 'VCP';

      return {
        success: true,
        message: `Web Serial switched to ${vid}:${pid} @ ${newBaud} baud`
      };
    } catch (err: any) {
      return this.requestAndConnect(newBaud, onData, onDisconnect);
    }
  }

  public async resetBoard(): Promise<void> {
    if (!this.port || !this.port.setSignals) return;
    try {
      await this.port.setSignals({ dataTerminalReady: false, requestToSend: true });
      await new Promise((r) => setTimeout(r, 100));
      await this.port.setSignals({ dataTerminalReady: false, requestToSend: false });
    } catch {}
  }

  private async startReading(onData: (chunk: string) => void, onDisconnect?: () => void) {
    this.isReading = true;
    const textDecoder = new TextDecoder();

    try {
      while (this.port && this.port.readable && this.isReading) {
        this.reader = this.port.readable.getReader();
        try {
          while (this.isReading) {
            const { value, done } = await this.reader.read();
            if (done) break;
            if (value) {
              const text = textDecoder.decode(value);
              this.logBuffer += text;
              if (this.logBuffer.length > 50000) {
                this.logBuffer = this.logBuffer.slice(-50000);
              }
              onData(text);
              this.dataListeners.forEach((listener) => listener(text));
            }
          }
        } catch (readErr) {
          console.warn('Web Serial stream chunk error:', readErr);
        } finally {
          if (this.reader) {
            try { this.reader.releaseLock(); } catch {}
            this.reader = null;
          }
        }
      }
    } catch (error) {
      console.warn('Web Serial stream closed:', error);
    } finally {
      this.isReading = false;
      this.disconnectListeners.forEach((listener) => listener());
      if (onDisconnect) onDisconnect();
    }
  }

  // 3. Send Serial Data to Board TX (Instant writer acquisition and release)
  public async write(data: string): Promise<boolean> {
    if (!this.port || !this.port.writable) return false;
    try {
      const encoder = new TextEncoder();
      const encoded = encoder.encode(data);
      const writer = this.port.writable.getWriter();
      await writer.write(encoded);
      writer.releaseLock();
      return true;
    } catch (err) {
      console.error('Web Serial write error:', err);
      return false;
    }
  }

  // 4. Disconnect Serial Port cleanly
  public async disconnect(): Promise<void> {
    this.isReading = false;
    try {
      if (this.reader) {
        try { await this.reader.cancel(); } catch {}
        try { this.reader.releaseLock(); } catch {}
        this.reader = null;
      }
      if (this.port) {
        await this.port.close();
        this.port = null;
      }
    } catch (e) {
      console.warn('Error closing Web Serial port:', e);
      this.port = null;
    }
  }

  // 5. Cloud Direct-To-Board Web Flasher (File System Access API)
  public async flashFirmwareDirect(
    binArrayBuffer: ArrayBuffer,
    target: string,
    onProgress?: (msg: string) => void
  ): Promise<{ success: boolean; message: string }> {
    if (!this.isFileSystemAccessSupported()) {
      return {
        success: false,
        message: 'Direct USB drive writing requires Chrome/Edge with File System Access. Please save the downloaded binary to your board drive.'
      };
    }

    try {
      // Check if we have a cached handle and if it's still valid
      if (this.directoryHandle) {
        try {
          const perm = await this.directoryHandle.queryPermission({ mode: 'readwrite' });
          if (perm !== 'granted') {
            this.directoryHandle = null;
          } else {
            // Test if the drive is still physically mounted by reading its contents
            const iter = this.directoryHandle.values();
            await iter.next();
          }
        } catch (e) {
          // Handle is stale (e.g. board rebooted/unmounted)
          this.directoryHandle = null;
        }
      }

      if (!this.directoryHandle) {
        if (onProgress) onProgress('Select your board USB drive in the folder picker (e.g. G:\\, MBED, or RPI-RP2)...');
        this.directoryHandle = await (window as any).showDirectoryPicker({
          id: 'embedxlab-board-drive',
          mode: 'readwrite',
          startIn: 'desktop'
        });
      }

      const isRP2040 = target.toUpperCase().includes('RP2040') || target.toUpperCase().includes('PICO');
      const filename = isRP2040 ? 'mbed_app.uf2' : 'mbed_app.bin';

      let fileData: Uint8Array;
      if (isRP2040) {
        if (onProgress) onProgress('Converting binary to UF2 format for Raspberry Pi Pico...');
        fileData = this.binToUF2(new Uint8Array(binArrayBuffer));
      } else {
        fileData = new Uint8Array(binArrayBuffer);
      }

      if (onProgress) onProgress(`Writing ${filename} (${(fileData.length / 1024).toFixed(1)} KB) directly into board drive...`);

      const fileHandle = await this.directoryHandle.getFileHandle(filename, { create: true });
      const writable = await fileHandle.createWritable();
      
      try {
        await writable.write(fileData);
        await writable.close();
      } catch (writeErr: any) {
        // UF2/Mbed bootloaders intentionally unmount the USB mass storage device as soon as they 
        // finish receiving the firmware. This causes Chrome to throw a DOMException:
        // "The requested file could not be read, typically due to permission problems..."
        // because the drive disappeared before Chrome could finish its atomic write/close.
        if (writeErr.message && (writeErr.message.includes('could not be read') || writeErr.message.includes('permission problems') || writeErr.name === 'NotAllowedError')) {
          this.directoryHandle = null; // Invalidate handle since drive rebooted
          return {
            success: true,
            message: `Firmware (${(fileData.length / 1024).toFixed(1)} KB) transmitted! Board rebooted successfully.`
          };
        }
        throw writeErr;
      }

      return {
        success: true,
        message: `Firmware (${(fileData.length / 1024).toFixed(1)} KB) successfully burned directly to board via Web Access!`
      };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return { success: false, message: 'Drive selection cancelled.' };
      }
      this.directoryHandle = null;
      return { success: false, message: `Direct Flash Error: ${err.message}` };
    }
  }

  // Convert raw binary to Raspberry Pi Pico UF2 block format
  private binToUF2(binData: Uint8Array, baseAddress = 0x10000000, familyId = 0xe48bff56): Uint8Array {
    const numBlocks = Math.ceil(binData.length / 256);
    const out = new Uint8Array(numBlocks * 512);
    const view = new DataView(out.buffer);

    for (let i = 0; i < numBlocks; i++) {
      const blockOffset = i * 512;
      const dataOffset = i * 256;
      const dataLen = Math.min(256, binData.length - dataOffset);

      view.setUint32(blockOffset, 0x0A324655, true);        // Magic 1
      view.setUint32(blockOffset + 4, 0x9E5D5157, true);    // Magic 2
      view.setUint32(blockOffset + 8, 0x00002000, true);    // Flags (familyID)
      view.setUint32(blockOffset + 12, baseAddress + dataOffset, true); // Target address
      view.setUint32(blockOffset + 16, 256, true);          // Payload size
      view.setUint32(blockOffset + 20, i, true);            // Block sequence
      view.setUint32(blockOffset + 24, numBlocks, true);    // Total blocks
      view.setUint32(blockOffset + 28, familyId, true);     // Family ID (RP2040)

      out.set(binData.subarray(dataOffset, dataOffset + dataLen), blockOffset + 32);
      view.setUint32(blockOffset + 508, 0x0AB16F30, true);  // Magic 3
    }

    return out;
  }
}

export const webHardwareService = new WebHardwareService();
