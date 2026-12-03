import { SerialPort } from 'serialport';
import { EventEmitter } from 'events';
import { flashService } from './flashService';

export interface SerialStatus {
  isOpen: boolean;
  portPath?: string;
  baudRate: number;
  error?: string;
}

export class SerialService extends EventEmitter {
  private port: SerialPort | null = null;
  private currentPath: string | null = null;
  private currentBaud: number = 115200;
  private isTemporarilyPaused: boolean = false;

  constructor() {
    super();
  }

  public async getAvailablePorts(): Promise<any[]> {
    return await SerialPort.list();
  }

  public getStatus(): SerialStatus {
    return {
      isOpen: this.port !== null && this.port.isOpen,
      portPath: this.currentPath || undefined,
      baudRate: this.currentBaud
    };
  }

  public async autoConnect(baudRate = 115200): Promise<{ success: boolean; port?: string; message: string }> {
    if (this.port && this.port.isOpen) {
      return { success: true, port: this.currentPath!, message: `Already connected to ${this.currentPath}` };
    }

    const board = await flashService.detectConnectedBoard();
    let targetPort = board.comPort;

    if (!targetPort) {
      const ports = await SerialPort.list();
      const stPort = ports.find((p: any) => 
        (p.manufacturer && p.manufacturer.includes('STMicroelectronics')) ||
        (p.vendorId && p.vendorId.toLowerCase() === '0483') ||
        (p.friendlyName && (p.friendlyName.includes('STLink') || p.friendlyName.includes('ST-Link') || p.friendlyName.includes('Mbed')))
      );
      if (stPort) {
        targetPort = stPort.path;
      } else if (ports.length > 0) {
        // Fallback to first available COM port
        targetPort = ports[0].path;
      }
    }

    if (!targetPort) {
      return { success: false, message: 'No serial COM port found. Please connect your board.' };
    }

    return await this.openPort(targetPort, baudRate);
  }

  public async openPort(portPath: string, baudRate = 115200): Promise<{ success: boolean; port?: string; message: string }> {
    if (this.port && this.port.isOpen) {
      if (this.currentPath === portPath && this.currentBaud === baudRate) {
        return { success: true, port: portPath, message: `Connected to ${portPath}` };
      }
      await this.closePort();
    }

    this.currentPath = portPath;
    this.currentBaud = baudRate;

    return new Promise((resolve) => {
      try {
        this.port = new SerialPort({
          path: portPath,
          baudRate: baudRate,
          autoOpen: false
        });

        this.port.open((err) => {
          if (err) {
            this.emit('status', { isOpen: false, portPath, baudRate, error: err.message });
            return resolve({ success: false, message: `Failed to open ${portPath}: ${err.message}` });
          }

          // Assert DTR = true (Data Terminal Ready) so Arduino Uno R4 / USB CDC / AVR begins transmitting Serial output
          this.port!.set({ dtr: true, rts: false }, () => {});

          this.emit('status', this.getStatus());
          this.emit('data', `\r\n--- Connected to ${portPath} @ ${baudRate} baud ---\r\n`);

          this.port!.on('data', (chunk: Buffer) => {
            const str = chunk.toString('utf-8');
            this.emit('data', str);
          });

          this.port!.on('error', (portErr) => {
            this.emit('status', { isOpen: false, portPath, baudRate, error: portErr.message });
          });

          this.port!.on('close', () => {
            this.emit('status', this.getStatus());
            if (!this.isTemporarilyPaused) {
              this.emit('data', `\r\n--- Disconnected from ${portPath} ---\r\n`);
            }
          });

          resolve({ success: true, port: portPath, message: `Connected to ${portPath} @ ${baudRate}` });
        });
      } catch (err: any) {
        resolve({ success: false, message: `Error opening ${portPath}: ${err.message}` });
      }
    });
  }

  public async resetBoard(): Promise<void> {
    if (!this.port || !this.port.isOpen) return;
    return new Promise((resolve) => {
      this.port!.set({ dtr: false, rts: true }, () => {
        setTimeout(() => {
          this.port!.set({ dtr: false, rts: false }, () => {
            resolve();
          });
        }, 100);
      });
    });
  }

  public async write(data: string): Promise<boolean> {
    if (!this.port || !this.port.isOpen) return false;
    return new Promise((resolve) => {
      this.port!.write(data, (err) => {
        if (err) resolve(false);
        else resolve(true);
      });
    });
  }

  public async closePort(): Promise<void> {
    await this.forceReleasePort();
  }

  /**
   * Forcefully and completely release the COM port handle for Windows OS & UART access
   */
  public async forceReleasePort(): Promise<void> {
    if (this.port) {
      try {
        // Clear all event listeners to avoid memory leaks and unhandled errors
        this.port.removeAllListeners('data');
        this.port.removeAllListeners('error');
        this.port.removeAllListeners('close');

        if (this.port.isOpen) {
          // Reset DTR & RTS to idle before closing so the target MCU isn't held in reset
          try {
            this.port.set({ dtr: false, rts: false }, () => {});
          } catch (_) {}

          await new Promise<void>((resolve) => {
            const timer = setTimeout(() => resolve(), 400);
            try {
              this.port!.close(() => {
                clearTimeout(timer);
                resolve();
              });
            } catch (_) {
              clearTimeout(timer);
              resolve();
            }
          });
        }
      } catch (_) {}
      this.port = null;
    }

    this.emit('status', { isOpen: false, portPath: this.currentPath || undefined, baudRate: this.currentBaud });

    // Windows kernel COM port driver handle release delay
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  /**
   * Temporarily releases COM port before flashing and gracefully restores or releases after flash
   */
  public async pauseForFlashing<T>(operation: () => Promise<T>): Promise<T> {
    const wasOpen = this.port !== null && this.port.isOpen;
    const savedPath = this.currentPath;
    const savedBaud = this.currentBaud;

    this.isTemporarilyPaused = true;
    await this.forceReleasePort();

    // Additional settling time before flasher tools (avrdude / esptool / arduino-cli) grab the COM port
    await new Promise((r) => setTimeout(r, 400));

    try {
      const result = await operation();
      return result;
    } finally {
      // Ensure all flashing handles are cleared
      await this.forceReleasePort();

      if (wasOpen && savedPath) {
        // Wait for board to boot firmware after reset before reconnecting UART
        await new Promise((r) => setTimeout(r, 1000));
        this.isTemporarilyPaused = false;
        try {
          await this.openPort(savedPath, savedBaud);
        } catch (_) {}
      } else {
        this.isTemporarilyPaused = false;
      }
    }
  }
}

export const serialService = new SerialService();
