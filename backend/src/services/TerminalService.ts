import { EventEmitter } from 'events';
import * as os from 'os';
import * as child_process from 'child_process';
import * as path from 'path';

export class TerminalService extends EventEmitter {
  private worker?: child_process.ChildProcess;
  private childProcessFallback?: child_process.ChildProcessWithoutNullStreams;

  constructor() {
    super();
  }

  public start(cols: number = 80, rows: number = 24) {
    const workerPath = path.join(__dirname, __filename.endsWith('.ts') ? 'ptyWorker.ts' : 'ptyWorker.js');
    
    try {
      this.worker = child_process.fork(workerPath, [], {
        cwd: process.cwd(),
        env: process.env,
        // When using ts-node, fork needs to pass the execArgv so the child uses ts-node as well
        execArgv: process.execArgv
      });

      this.worker.on('message', (msg: any) => {
        if (msg.type === 'data') {
          this.emit('data', msg.data);
        } else if (msg.type === 'exit') {
          this.emit('exit');
        } else if (msg.type === 'error') {
          console.warn('PTY Worker Error:', msg.error);
          this.fallbackStart();
        }
      });

      this.worker.on('exit', (code) => {
        // If it crashed unexpectedly, we might want to fallback or restart
        if (code !== 0 && code !== null) {
          console.warn(`PTY Worker exited with code ${code}. Falling back to basic child_process.`);
          this.fallbackStart();
        } else {
          this.emit('exit');
        }
      });

      this.worker.send({ type: 'start', cols, rows });
    } catch (err) {
      console.warn('Failed to fork PTY worker, falling back:', err);
      this.fallbackStart();
    }
  }

  private fallbackStart() {
    if (this.childProcessFallback) return; // Already running fallback

    const shell = os.platform() === 'win32' ? 'powershell.exe' : 'bash';
    this.childProcessFallback = child_process.spawn(shell, [], {
      cwd: process.cwd(),
      env: process.env
    });

    this.childProcessFallback.stdout.on('data', (data) => {
      this.emit('data', data.toString());
    });

    this.childProcessFallback.stderr.on('data', (data) => {
      this.emit('data', data.toString());
    });

    this.childProcessFallback.on('exit', () => {
      this.emit('exit');
    });
  }

  public write(data: string) {
    if (this.worker && this.worker.connected) {
      this.worker.send({ type: 'write', data });
    } else if (this.childProcessFallback) {
      this.childProcessFallback.stdin.write(data);
    }
  }

  public resize(cols: number, rows: number) {
    if (this.worker && this.worker.connected) {
      this.worker.send({ type: 'resize', cols, rows });
    }
  }

  public kill() {
    if (this.worker) {
      if (this.worker.connected) {
        this.worker.send({ type: 'kill' });
      }
      this.worker.kill();
      this.worker = undefined;
    }
    if (this.childProcessFallback) {
      this.childProcessFallback.kill();
      this.childProcessFallback = undefined;
    }
  }
}

export const terminalService = new TerminalService();
