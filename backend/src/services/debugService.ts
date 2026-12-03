import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs-extra';
import { EventEmitter } from 'events';

export interface DebugState {
  isActive: boolean;
  isPaused: boolean;
  target?: string;
  projectId?: string;
  currentFile?: string;
  currentFileFull?: string;
  currentLine?: number;
  currentFunction?: string;
  registers: { [reg: string]: string };
  variables: { name: string; value: string; type?: string }[];
  callStack: { level: number; func: string; file: string; line: number; addr?: string }[];
  breakpoints: { id: number; file: string; line: number; enabled: boolean }[];
  statusMessage?: string;
}

export class DebugService extends EventEmitter {
  private gdbServerProcess: ChildProcess | null = null;
  private gdbClientProcess: ChildProcess | null = null;
  private state: DebugState = {
    isActive: false,
    isPaused: false,
    registers: {},
    variables: [],
    callStack: [],
    breakpoints: []
  };

  private gdbBuffer: string = '';
  private nextBreakpointId: number = 1;
  private resolveTool(name: string, envVar: string, fallbacks: string[]): string {
    if (process.env[envVar] && fs.existsSync(process.env[envVar]!)) {
      return process.env[envVar]!;
    }
    const isWin = process.platform === 'win32';
    const binaryName = isWin && !name.endsWith('.exe') ? `${name}.exe` : name;
    const pathDirs = (process.env.PATH || '').split(path.delimiter);
    for (const p of pathDirs) {
      const cand = path.join(p, binaryName);
      if (fs.existsSync(cand)) return cand;
    }
    for (const fb of fallbacks) {
      if (fs.existsSync(fb)) return fb;
    }
    return binaryName;
  }

  private get gdbPath(): string {
    return this.resolveTool('arm-none-eabi-gdb', 'GDB_PATH', [
      'C:/Program Files (x86)/Arm GNU Toolchain arm-none-eabi/14.2 rel1/bin/arm-none-eabi-gdb.exe',
      '/usr/bin/arm-none-eabi-gdb',
      '/usr/local/bin/arm-none-eabi-gdb'
    ]);
  }

  private get pythonPath(): string {
    return this.resolveTool('python3', 'PYTHON_PATH', [
      this.resolveTool('python', 'PYTHON_PATH', []),
      '/usr/bin/python3',
      '/usr/local/bin/python3'
    ]);
  }

  private get projectsDir(): string {
    const candidates = [
      path.resolve(process.cwd(), 'projects'),
      path.resolve(process.cwd(), '../projects'),
      path.resolve(__dirname, '../../projects'),
      path.resolve(__dirname, '../../../projects')
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
    return path.resolve(process.cwd(), 'projects');
  }

  constructor() {
    super();
  }

  public getState(): DebugState {
    return { ...this.state };
  }

  public mapTargetToPyocd(targetId: string): string {
    const id = targetId.toUpperCase();
    if (id.includes('KL25Z')) return 'kl25z';
    if (id.includes('KL27Z')) return 'kl27z';
    if (id.includes('LPC1768')) return 'lpc1768';
    if (id.includes('RP2040') || id.includes('PICO')) return 'rp2040';
    // Fall back to generic cortex_m for STM32 since packs are not installed
    if (id.includes('F401')) return 'cortex_m';
    if (id.includes('F429')) return 'cortex_m';
    return 'cortex_m';
  }

  public async startDebug(projectId: string, targetId: string = 'FRDM_KL27Z'): Promise<DebugState> {
    if (this.state.isActive) {
      await this.stopDebug();
    }

    const targetLower = targetId.toLowerCase();
    const buildDir = path.join(this.projectsDir, projectId, 'build', targetLower);
    const elfPath = path.join(buildDir, 'mbed_app.elf');

    if (!await fs.pathExists(elfPath)) {
      throw new Error(`Debug symbol file not found: ${elfPath}. Please build the project for ${targetId} first.`);
    }

    const pyocdTarget = this.mapTargetToPyocd(targetId);
    let isOpenOCD = targetId.includes('NUCLEO') || targetId.includes('STM32');

    if (isOpenOCD) {
      try {
        require('child_process').execSync('openocd --version', { stdio: 'ignore' });
      } catch {
        isOpenOCD = false; // Fallback to PyOCD if OpenOCD is not installed
      }
    }

    this.emit('output', `[DEBUG] Starting ${isOpenOCD ? 'OpenOCD' : 'PyOCD'} GDB Server for target: ${targetId}...\r\n`);

    // 1. Launch GDB Server on port 3333
    try {
      if (isOpenOCD) {
        this.gdbServerProcess = spawn(
          'openocd',
          ['-f', 'interface/stlink.cfg', '-f', 'target/stm32f4x.cfg'],
          { stdio: ['pipe', 'pipe', 'pipe'] }
        );
      } else {
        this.gdbServerProcess = spawn(
          this.pythonPath,
          ['-m', 'pyocd', 'gdbserver', '--port', '3333', '--target', pyocdTarget],
          { stdio: ['pipe', 'pipe', 'pipe'] }
        );
      }

      this.gdbServerProcess.stdout?.on('data', (data) => {
        this.emitOutput(`[GDB-SERVER] ${data.toString()}`);
      });

      this.gdbServerProcess.stderr?.on('data', (data) => {
        this.emitOutput(`[GDB-SERVER] ${data.toString()}`);
      });

      this.gdbServerProcess.on('error', (err: any) => {
        this.emitOutput(`[ERROR] Debug Server failed to start: ${err.message}\r\n`);
        this.stopDebug();
      });

      this.gdbServerProcess.on('exit', (code) => {
        this.emitOutput(`[GDB-SERVER] Exited with code ${code}\r\n`);
        if (code !== 0 && this.state.isActive && !this.state.isPaused) {
          this.emitOutput(`[ERROR] Debug Server failed to start: Target ${pyocdTarget} not recognized or probe not connected.\r\n`);
          this.stopDebug();
        }
      });
    } catch (err: any) {
      this.emitOutput(`[DEBUG WARNING] GDB Server launch notice: ${err.message}\r\n`);
    }

    // Give GDB server a moment to bind socket
    await new Promise((resolve) => setTimeout(resolve, 800));

    // 2. Launch ARM GDB Client with GDB/MI2 interpreter
    this.emitOutput(`[DEBUG] Launching ARM GDB Client with ${elfPath}...\r\n`);

    this.gdbClientProcess = spawn(
      this.gdbPath,
      ['-q', '--interpreter=mi2', elfPath],
      { stdio: ['pipe', 'pipe', 'pipe'] }
    );

    this.gdbClientProcess.stdout?.on('data', (data) => {
      this.handleGdbOutput(data.toString());
    });

    this.gdbClientProcess.stderr?.on('data', (data) => {
      this.emitOutput(`[GDB-ERR] ${data.toString()}`);
    });

    this.gdbClientProcess.on('error', (err: any) => {
      this.emitOutput(`[ERROR] GDB Client failed to start: ${err.message}\r\n`);
      this.stopDebug();
    });

    this.gdbClientProcess.stdin?.on('error', (err: any) => {
      console.warn('[GDB stdin stream error]:', err.message);
    });

    this.gdbClientProcess.on('exit', (code) => {
      this.state.isActive = false;
      this.state.isPaused = false;
      this.emitOutput(`[DEBUG] GDB session terminated (code ${code})\r\n`);
      this.emit('stateChange', this.getState());
    });

    this.state.isActive = true;
    this.state.isPaused = false;
    this.state.projectId = projectId;
    this.state.target = targetId;

    // 3. Connect to GDB server and set initial breakpoint at main
    this.sendRaw('-gdb-set target-async on');
    this.sendRaw('-gdb-set mi-async on');
    this.sendRaw('-gdb-set pagination off');
    this.sendRaw('target remote localhost:3333');
    this.sendRaw('monitor reset halt');
    this.sendRaw('-break-insert main');
    this.sendRaw('-exec-continue');

    this.emit('stateChange', this.getState());
    return this.getState();
  }

  public async stopDebug(): Promise<void> {
    if (this.gdbClientProcess) {
      try {
        this.sendRaw('-gdb-exit');
      } catch {}
      setTimeout(() => {
        try {
          this.gdbClientProcess?.kill('SIGKILL');
        } catch {}
      }, 500);
    }
    if (this.gdbServerProcess) {
      setTimeout(() => {
        try {
          this.gdbServerProcess?.kill('SIGKILL');
        } catch {}
      }, 500);
    }

    this.state.isActive = false;
    this.state.isPaused = false;
    this.state.currentFile = undefined;
    this.state.currentFileFull = undefined;
    this.state.currentLine = undefined;
    this.state.currentFunction = undefined;
    this.state.variables = [];
    this.state.callStack = [];

    this.emit('output', '[DEBUG] Debug session stopped.\r\n');
    this.emit('stateChange', this.getState());
  }

  public continue(): void {
    if (!this.state.isActive) return;
    this.state.isPaused = false;
    this.sendRaw('-exec-continue');
    this.emit('stateChange', this.getState());
  }

  public pause(): void {
    if (!this.state.isActive) return;
    this.sendRaw('-exec-interrupt');
  }

  public stepOver(): void {
    if (!this.state.isActive) return;
    this.state.isPaused = false;
    this.sendRaw('-exec-next');
  }

  public stepInto(): void {
    if (!this.state.isActive) return;
    this.state.isPaused = false;
    this.sendRaw('-exec-step');
  }

  public stepOut(): void {
    if (!this.state.isActive) return;
    this.state.isPaused = false;
    this.sendRaw('-exec-finish');
  }

  public restart(): void {
    if (!this.state.isActive) return;
    this.sendRaw('-exec-interrupt');
    setTimeout(() => {
      this.sendRaw('monitor reset halt');
      this.sendRaw('-break-insert main');
      this.sendRaw('-exec-continue');
    }, 500);
  }

  public async addBreakpoint(file: string, line: number): Promise<void> {
    const filename = path.basename(file);
    const existing = this.state.breakpoints.find((b) => b.file === filename && b.line === line);
    if (existing) return;

    this.state.breakpoints.push({ id: this.state.breakpoints.length + 1, file: filename, line, enabled: true });
    this.sendRaw(`-break-insert ${filename}:${line}`);
    this.emit('stateChange', this.getState());
  }

  public async removeBreakpoint(file: string, line: number): Promise<void> {
    const filename = path.basename(file);
    const idx = this.state.breakpoints.findIndex((b) => b.file === filename && b.line === line);
    if (idx !== -1) {
      this.state.breakpoints.splice(idx, 1);
      this.sendRaw(`-break-delete ${filename}:${line}`);
      this.emit('stateChange', this.getState());
    }
  }

  public sendCustomCommand(cmd: string): void {
    this.sendRaw(cmd);
  }

  private emitOutput(msg: string) {
    console.log(msg.trim());
    this.emit('output', msg);
  }

  public sendRaw(cmd: string): void {
    try {
      if (this.gdbClientProcess && this.gdbClientProcess.stdin && this.gdbClientProcess.stdin.writable) {
        this.emitOutput(`[GDB-TX] ${cmd}\r\n`);
        this.gdbClientProcess.stdin.write(cmd + '\n', (err) => {
          if (err) console.warn('[GDB stdin write ignored]:', err.message);
        });
      }
    } catch (err: any) {
      console.warn('[GDB sendRaw error]:', err?.message);
    }
  }

  private handleGdbOutput(output: string): void {
    this.gdbBuffer += output;
    const lines = this.gdbBuffer.split('\n');
    this.gdbBuffer = lines.pop() || '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      this.emitOutput(line + '\r\n');

      if (line.includes('^error,msg="could not connect')) {
        this.emitOutput(`[ERROR] Debug Server failed to start: Target not recognized or probe not connected.\r\n`);
        this.stopDebug();
        return;
      }

      // Parse GDB/MI output notifications
      // Stopped event: *stopped,reason="breakpoint-hit",frame={...}
      if (line.startsWith('*stopped')) {
        this.state.isPaused = true;

        const fileMatch = line.match(/file="([^"]+)"/);
        const fullnameMatch = line.match(/fullname="([^"]+)"/);
        const lineMatch = line.match(/line="(\d+)"/);
        const funcMatch = line.match(/func="([^"]+)"/);

        if (fileMatch) this.state.currentFile = path.basename(fileMatch[1]);
        if (fullnameMatch) {
          // GDB often escapes backslashes in fullname (e.g. F:\\path\\to\\file)
          this.state.currentFileFull = fullnameMatch[1].replace(/\\\\/g, '\\').replace(/\\\\/g, '\\');
        }
        if (lineMatch) this.state.currentLine = parseInt(lineMatch[1], 10);
        if (funcMatch) this.state.currentFunction = funcMatch[1];

        // Fetch fresh state on pause
        this.sendRaw('-data-list-register-values x');
        this.sendRaw('-stack-list-variables --all-values');
        this.sendRaw('-stack-list-frames');

        this.emit('stateChange', this.getState());
      } else if (line.startsWith('^done,register-values=')) {
        // Registers list: ^done,register-values=[{number="0",value="0x1000"},...]
        this.parseRegisters(line);
      } else if (line.startsWith('^done,variables=')) {
        // Variables list: ^done,variables=[{name="count",value="5"},...]
        this.parseLocals(line);
      } else if (line.startsWith('^done,stack=')) {
        // Call stack frames: ^done,stack=[frame={level="0",addr="0x0",func="main",file="main.cpp",line="15"}]
        this.parseStack(line);
      } else if (line.startsWith('*running')) {
        this.state.isPaused = false;
        this.emit('stateChange', this.getState());
      }
    }
  }

  private parseRegisters(line: string): void {
    const regNames = ['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10', 'r11', 'r12', 'sp', 'lr', 'pc', 'xpsr'];
    const regMap: { [key: string]: string } = {};

    const matches = line.matchAll(/number="(\d+)",value="([^"]+)"/g);
    for (const m of matches) {
      const idx = parseInt(m[1], 10);
      const val = m[2];
      if (idx < regNames.length) {
        regMap[regNames[idx].toUpperCase()] = val;
      }
    }

    this.state.registers = regMap;
    this.emit('stateChange', this.getState());
  }

  private parseLocals(line: string): void {
    const vars: { name: string; value: string; type?: string }[] = [];
    const matches = line.matchAll(/name="([^"]+)",(?:type="([^"]+)",)?value="([^"]+)"/g);
    for (const m of matches) {
      vars.push({
        name: m[1],
        type: m[2] || 'auto',
        value: m[3]
      });
    }
    this.state.variables = vars;
    this.emit('stateChange', this.getState());
  }

  private parseStack(line: string): void {
    const frames: { level: number; func: string; file: string; line: number; addr?: string }[] = [];
    const matches = line.matchAll(/level="(\d+)",addr="([^"]+)",func="([^"]+)",file="([^"]+)",line="(\d+)"/g);
    for (const m of matches) {
      frames.push({
        level: parseInt(m[1], 10),
        addr: m[2],
        func: m[3],
        file: path.basename(m[4]),
        line: parseInt(m[5], 10)
      });
    }
    this.state.callStack = frames;
    this.emit('stateChange', this.getState());
  }

  public async readMemoryAddress(address: number, sizeBytes = 4): Promise<number | null> {
    if (!this.gdbClientProcess || !this.state.isActive) {
      return null;
    }

    return new Promise((resolve) => {
      const hexAddr = '0x' + address.toString(16);
      const token = Math.floor(Math.random() * 90000 + 10000);
      const cmd = `${token}-data-read-memory-bytes ${hexAddr} ${sizeBytes}\n`;

      const onData = (data: Buffer) => {
        const text = data.toString();
        if (text.includes(`${token}^done,memory=`)) {
          this.gdbClientProcess?.stdout?.removeListener('data', onData);
          const match = text.match(/contents="([0-9a-fA-F]+)"/);
          if (match) {
            const hex = match[1];
            let val = 0;
            for (let i = hex.length - 2; i >= 0; i -= 2) {
              val = (val * 256) + parseInt(hex.substring(i, i + 2), 16);
            }
            resolve(val >>> 0);
          } else {
            resolve(null);
          }
        } else if (text.includes(`${token}^error`)) {
          this.gdbClientProcess?.stdout?.removeListener('data', onData);
          resolve(null);
        }
      };

      this.gdbClientProcess?.stdout?.on('data', onData);
      this.sendRaw(cmd);

      setTimeout(() => {
        this.gdbClientProcess?.stdout?.removeListener('data', onData);
        resolve(null);
      }, 1500);
    });
  }

  public async readMemoryBlock(address: string, sizeBytes: number): Promise<string | null> {
    if (!this.gdbClientProcess || !this.state.isActive) return null;

    const cleanAddr = String(address).trim();
    if (!/^0x[0-9a-fA-F]+$/i.test(cleanAddr) && !/^[0-9]+$/i.test(cleanAddr)) {
      console.warn('[readMemoryBlock] Invalid address format:', address);
      return null;
    }
    const safeSize = Math.max(1, Math.min(Number(sizeBytes) || 256, 4096));

    return new Promise((resolve) => {
      try {
        const token = Math.floor(Math.random() * 90000 + 10000);
        const cmd = `${token}-data-read-memory-bytes ${cleanAddr} ${safeSize}\n`;

        let bufferAccum = '';
        let timer: NodeJS.Timeout | null = null;

        const cleanup = () => {
          if (timer) {
            clearTimeout(timer);
            timer = null;
          }
          this.gdbClientProcess?.stdout?.removeListener('data', onData);
        };

        const onData = (data: Buffer) => {
          bufferAccum += data.toString();
          if (bufferAccum.includes(`${token}^done,memory=`)) {
            cleanup();
            const match = bufferAccum.match(/contents="([0-9a-fA-F]+)"/);
            resolve(match ? match[1] : null);
          } else if (bufferAccum.includes(`${token}^error`)) {
            cleanup();
            resolve(null);
          }
        };

        this.gdbClientProcess?.stdout?.on('data', onData);
        this.sendRaw(cmd);

        timer = setTimeout(() => {
          cleanup();
          resolve(null);
        }, 2000);
      } catch (err) {
        console.warn('[readMemoryBlock exception]:', err);
        resolve(null);
      }
    });
  }

  public async writeMemoryAddress(address: number, value: number, sizeBytes = 4): Promise<boolean> {
    if (!this.gdbClientProcess || !this.state.isActive) {
      return false;
    }

    return new Promise((resolve) => {
      const hexAddr = '0x' + address.toString(16);
      let hexBytes = '';
      let temp = value;
      for (let i = 0; i < sizeBytes; i++) {
        const byte = temp & 0xFF;
        hexBytes += byte.toString(16).padStart(2, '0');
        temp = temp >> 8;
      }

      const token = Math.floor(Math.random() * 90000 + 10000);
      const cmd = `${token}-data-write-memory-bytes ${hexAddr} ${hexBytes}\n`;

      const onData = (data: Buffer) => {
        const text = data.toString();
        if (text.includes(`${token}^done`)) {
          this.gdbClientProcess?.stdout?.removeListener('data', onData);
          resolve(true);
        } else if (text.includes(`${token}^error`)) {
          this.gdbClientProcess?.stdout?.removeListener('data', onData);
          resolve(false);
        }
      };

      this.gdbClientProcess?.stdout?.on('data', onData);
      this.sendRaw(cmd);

      setTimeout(() => {
        this.gdbClientProcess?.stdout?.removeListener('data', onData);
        resolve(false);
      }, 1500);
    });
  }

  public async evaluateExpression(expr: string): Promise<string | null> {
    if (!this.gdbClientProcess || !this.state.isActive) {
      return null;
    }

    return new Promise((resolve) => {
      const token = Math.floor(Math.random() * 90000 + 10000);
      const cmd = `${token}-data-evaluate-expression "${expr.replace(/"/g, '\\"')}"\n`;

      const onData = (data: Buffer) => {
        const text = data.toString();
        if (text.includes(`${token}^done`)) {
          this.gdbClientProcess?.stdout?.removeListener('data', onData);
          const match = text.match(/value="([^"]+)"/);
          resolve(match ? match[1] : null);
        } else if (text.includes(`${token}^error`)) {
          this.gdbClientProcess?.stdout?.removeListener('data', onData);
          resolve(null);
        }
      };

      this.gdbClientProcess?.stdout?.on('data', onData);
      setTimeout(() => {
        this.gdbClientProcess?.stdout?.removeListener('data', onData);
        resolve(null);
      }, 1500);
    });
  }

  public async getVarChildren(expression: string): Promise<any[]> {
    if (!this.gdbClientProcess || !this.state.isActive) return [];

    return new Promise((resolve) => {
      // 1. First, create a varobj for the expression if we don't have one
      const varName = 'var_' + Math.random().toString(36).substring(2, 9);
      const token1 = Math.floor(Math.random() * 90000 + 10000);
      const cmd1 = `${token1}-var-create ${varName} * "${expression.replace(/"/g, '\\"')}"\n`;

      const onData1 = (data: Buffer) => {
        const text1 = data.toString();
        if (text1.includes(`${token1}^done`)) {
          this.gdbClientProcess?.stdout?.removeListener('data', onData1);
          
          // 2. Now list its children
          const token2 = Math.floor(Math.random() * 90000 + 10000);
          const cmd2 = `${token2}-var-list-children --all-values ${varName}\n`;
          
          const onData2 = (data2: Buffer) => {
            const text2 = data2.toString();
            if (text2.includes(`${token2}^done`)) {
              this.gdbClientProcess?.stdout?.removeListener('data', onData2);
              
              // Parse children
              const children: any[] = [];
              const matches = text2.matchAll(/child={name="([^"]+)",exp="([^"]+)",numchild="(\d+)",value="([^"]*)",type="([^"]+)"/g);
              for (const m of matches) {
                children.push({
                  name: m[2],
                  expr: m[1], // varobj name
                  hasChildren: parseInt(m[3], 10) > 0,
                  value: m[4],
                  type: m[5]
                });
              }
              resolve(children);
            } else if (text2.includes(`${token2}^error`)) {
              this.gdbClientProcess?.stdout?.removeListener('data', onData2);
              resolve([]);
            }
          };
          this.gdbClientProcess?.stdout?.on('data', onData2);
          this.sendRaw(cmd2);

        } else if (text1.includes(`${token1}^error`)) {
          this.gdbClientProcess?.stdout?.removeListener('data', onData1);
          resolve([]);
        }
      };

      this.gdbClientProcess?.stdout?.on('data', onData1);
      this.sendRaw(cmd1);

      setTimeout(() => {
        this.gdbClientProcess?.stdout?.removeListener('data', onData1);
        resolve([]);
      }, 1500);
    });
  }
}

export const debugService = new DebugService();
