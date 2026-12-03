import * as os from 'os';

let ptyProcess: any;

process.on('message', (msg: any) => {
  if (msg.type === 'start') {
    try {
      const pty = require('node-pty');
      const shell = os.platform() === 'win32' ? 'powershell.exe' : 'bash';
      
      ptyProcess = pty.spawn(shell, [], {
        name: 'xterm-color',
        cols: msg.cols || 80,
        rows: msg.rows || 24,
        cwd: process.cwd(),
        env: process.env
      });

      ptyProcess.onData((data: string) => {
        if (process.send) {
          process.send({ type: 'data', data });
        }
      });

      ptyProcess.onExit(() => {
        if (process.send) {
          process.send({ type: 'exit' });
        }
        process.exit(0);
      });
    } catch (err: any) {
      if (process.send) {
        process.send({ type: 'error', error: err.message });
      }
      process.exit(1);
    }
  } else if (msg.type === 'write') {
    if (ptyProcess) {
      ptyProcess.write(msg.data);
    }
  } else if (msg.type === 'resize') {
    if (ptyProcess) {
      try {
        ptyProcess.resize(msg.cols, msg.rows);
      } catch (e) {}
    }
  } else if (msg.type === 'kill') {
    if (ptyProcess) {
      ptyProcess.kill();
    }
    process.exit(0);
  }
});
