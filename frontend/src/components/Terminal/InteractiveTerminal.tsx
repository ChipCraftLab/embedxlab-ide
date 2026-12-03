import React, { useEffect, useRef } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';
import 'xterm/css/xterm.css';

interface InteractiveTerminalProps {
  wsUrl?: string;
}

export const InteractiveTerminal: React.FC<InteractiveTerminalProps> = ({ 
  wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws/terminal` 
}) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!terminalRef.current) return;

    // Initialize xterm.js
    const terminal = new Terminal({
      cursorBlink: true,
      fontFamily: "'JetBrains Mono', Consolas, 'Courier New', monospace",
      fontSize: 13,
      theme: {
        background: '#0d1117',
        foreground: '#e6edf3',
        cursor: '#58a6ff',
        black: '#484f58',
        red: '#ff7b72',
        green: '#3fb950',
        yellow: '#d29922',
        blue: '#58a6ff',
        magenta: '#bc8cff',
        cyan: '#39c5cf',
        white: '#b1bac4',
      }
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();

    terminal.loadAddon(fitAddon);
    terminal.loadAddon(webLinksAddon);
    
    terminal.open(terminalRef.current);
    
    // Slight delay to ensure parent container has sized properly before fitting
    setTimeout(() => {
      fitAddon.fit();
    }, 50);

    xtermRef.current = terminal;
    fitAddonRef.current = fitAddon;

    // Initialize WebSocket with JWT authentication token
    const token = localStorage.getItem('embedxlab_token') || '';
    const authenticatedWsUrl = wsUrl + (wsUrl.includes('?') ? '&' : '?') + (token ? `token=${encodeURIComponent(token)}` : '');
    const ws = new WebSocket(authenticatedWsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      // Send initial dimensions
      ws.send(JSON.stringify({ type: 'RESIZE', cols: terminal.cols, rows: terminal.rows }));
    };

    ws.onmessage = (event) => {
      // Xterm takes string data
      terminal.write(event.data);
    };

    ws.onclose = () => {
      terminal.write('\r\n\x1b[31m[Process Exited - Connection Closed]\x1b[0m\r\n');
    };

    // Forward terminal input to backend
    terminal.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    });

    // Handle window resize
    const handleResize = () => {
      if (fitAddonRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
        fitAddonRef.current.fit();
        wsRef.current.send(JSON.stringify({ 
          type: 'RESIZE', 
          cols: xtermRef.current?.cols || 80, 
          rows: xtermRef.current?.rows || 24 
        }));
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      ws.close();
      terminal.dispose();
    };
  }, [wsUrl]);

  return (
    <div 
      ref={terminalRef} 
      style={{ 
        width: '100%', 
        height: '100%', 
        overflow: 'hidden', 
        backgroundColor: '#0d1117',
        padding: '8px',
        boxSizing: 'border-box'
      }} 
    />
  );
};
