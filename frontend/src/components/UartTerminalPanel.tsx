import React, { useState, useEffect, useRef } from 'react';
import { 
  RadioTower, 
  Trash2, 
  Send, 
  RefreshCw, 
  Terminal as TermIcon,
  Cpu,
  Power,
  ChevronDown,
  Globe,
  Zap,
  RotateCcw,
  Unlock
} from 'lucide-react';
import { 
  fetchSerialPorts, 
  connectSerial, 
  disconnectSerial, 
  releaseSerialPort,
  connectSerialWebSocket,
  resetSerialBoard
} from '../api';
import { webHardwareService } from '../services/webHardwareService';

export interface SerialPortInfo {
  path: string;
  friendlyName?: string;
  manufacturer?: string;
}

export interface SerialStatus {
  isOpen: boolean;
  portPath?: string;
  baudRate: number;
  error?: string;
}

interface UartTerminalPanelProps {
}

export const UartTerminalPanel: React.FC<UartTerminalPanelProps> = () => {
  const [logText, setLogText] = useState<string>(
    webHardwareService.isConnected() ? webHardwareService.getLogBuffer() : ''
  );
  const [inputText, setInputText] = useState<string>('');
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [mode, setMode] = useState<'webserial' | 'hardware'>('hardware');
  const [baudRate, setBaudRate] = useState<number>(115200);
  const [availablePorts, setAvailablePorts] = useState<SerialPortInfo[]>([]);
  const [selectedPort, setSelectedPort] = useState<string>('');
  
  // Local Backend Serial Status
  const [serialStatus, setSerialStatus] = useState<SerialStatus>({ isOpen: false, baudRate: 115200 });
  
  // Direct Web Serial Status
  const [isWebSerialOpen, setIsWebSerialOpen] = useState<boolean>(webHardwareService.isConnected());
  const [webSerialInfo, setWebSerialInfo] = useState<string>(webHardwareService.getPortInfo());

  const logRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const isWebSerialAvailable = webHardwareService.isWebSerialSupported();

  // Load available local ports on mount and auto-select
  const refreshPorts = async () => {
    try {
      const ports = await fetchSerialPorts();
      setAvailablePorts(ports);
      if (ports.length > 0 && !selectedPort) {
        setSelectedPort(ports[0].path);
      }
    } catch {
      // Ignore if running pure cloud mode
    }
  };

  useEffect(() => {
    refreshPorts();
  }, []);

  // Connect to Local Backend Hardware Serial WebSocket Bridge
  useEffect(() => {
    const ws = connectSerialWebSocket(
      (chunk) => {
        // Stream all incoming hardware UART data directly into terminal log
        setLogText((prev) => prev + chunk);
      },
      (status) => {
        setSerialStatus(status);
        if (status.portPath) {
          setSelectedPort(status.portPath);
        }
      }
    );
    wsRef.current = ws;

    return () => {
      ws.close();
    };
  }, []);

  // Web Serial Data Subscription
  useEffect(() => {
    const handleWebSerialData = (chunk: string) => {
      setLogText((prev) => prev + chunk);
    };
    
    const handleWebSerialDisconnect = () => {
      setIsWebSerialOpen(false);
      setWebSerialInfo('');
      setLogText((prev) => prev + '\n🔌 [Web Serial Disconnected by hardware/service]\n');
    };

    webHardwareService.subscribe(handleWebSerialData);
    webHardwareService.subscribeDisconnect(handleWebSerialDisconnect);

    return () => {
      webHardwareService.unsubscribe(handleWebSerialData);
      webHardwareService.unsubscribeDisconnect(handleWebSerialDisconnect);
    };
  }, []);

  // Auto-scroll log
  useEffect(() => {
    if (autoScroll && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logText, autoScroll]);

  // Handle Web Serial Connect / Disconnect
  const handleToggleWebSerial = async () => {
    if (isWebSerialOpen) {
      await webHardwareService.disconnect();
      setIsWebSerialOpen(false);
      setWebSerialInfo('');
      setLogText((prev) => prev + '\n🔌 [Web Serial Disconnected]\n');
    } else {
      // 1. Proactively release any local backend serial port locks
      try {
        await disconnectSerial();
      } catch {}

      setLogText((prev) => prev + `\n🌐 [Requesting Web Serial port at ${baudRate} baud...]\n`);
      const res = await webHardwareService.requestAndConnect(
        baudRate,
        () => {}, // Handled by global data listener
        () => {
          setIsWebSerialOpen(false);
          setWebSerialInfo('');
        }
      );

      if (res.success) {
        setIsWebSerialOpen(true);
        setWebSerialInfo(res.message);
        setLogText((prev) => prev + `⚡ [${res.message}]\n`);
      } else {
        setLogText((prev) => prev + `❌ [Web Serial Error: ${res.message}]\n`);
      }
    }
  };

  // Handle Local Host Connect / Disconnect
  const handleToggleLocalConnection = async () => {
    if (serialStatus.isOpen) {
      await releaseSerialPort();
    } else {
      await connectSerial(selectedPort || undefined, baudRate);
    }
  };

  // Forcefully release COM port so external tools or other modes can immediately access it
  const handleReleasePort = async () => {
    try {
      if (isWebSerialOpen) {
        await webHardwareService.disconnect();
        setIsWebSerialOpen(false);
      }
      await releaseSerialPort();
      await refreshPorts();
      setLogText((prev) => prev + '\n🔓 [COM port forcefully released & unlocked for UART access]\n');
    } catch (err: any) {
      setLogText((prev) => prev + `\n❌ [Release Error: ${err.message}]\n`);
    }
  };

  const handleBaudChange = async (newBaud: number) => {
    setBaudRate(newBaud);
    if (mode === 'hardware' && serialStatus.isOpen) {
      await connectSerial(selectedPort || serialStatus.portPath, newBaud);
    } else if (mode === 'webserial' && isWebSerialOpen) {
      const res = await webHardwareService.changeBaudRate(
        newBaud,
        (chunk) => {
          setLogText((prev) => prev + chunk);
        },
        () => {
          setIsWebSerialOpen(false);
          setWebSerialInfo('');
        }
      );
      if (res.success) {
        setLogText((prev) => prev + `\n⚡ [${res.message}]\n`);
      } else {
        setLogText((prev) => prev + `\n❌ [Baud rate switch error: ${res.message}]\n`);
      }
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText) return;

    const dataToSend = inputText + '\r\n';

    if (mode === 'webserial') {
      if (isWebSerialOpen) {
        await webHardwareService.write(dataToSend);
        setLogText((prev) => prev + `\n[TX > WebSerial] ${inputText}\n`);
      } else {
        setLogText((prev) => prev + `\n⚠️ Web Serial port is not connected. Click "Connect Board" first.\n`);
      }
    } else if (mode === 'hardware') {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'WRITE', data: dataToSend }));
      }
      setLogText((prev) => prev + `\n[TX > Local HW] ${inputText}\n`);
    }

    setInputText('');
  };

  const handleResetBoard = async () => {
    if (mode === 'webserial') {
      await webHardwareService.resetBoard();
      setLogText((prev) => prev + '\n⚡ [Hardware Reset Pulse Sent (EN/RST)]\n');
    } else {
      await resetSerialBoard();
      setLogText((prev) => prev + '\n⚡ [Hardware Reset Pulse Sent (EN/RST)]\n');
    }
  };

  const isConnected = (mode === 'webserial' && isWebSerialOpen) || (mode === 'hardware' && serialStatus.isOpen);

  return (
    <div style={styles.container}>
      {/* Header Toolbar */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <TermIcon size={15} color="#58a6ff" />
          <span style={styles.title}>UART Serial Terminal</span>

          {/* Mode Switcher */}
          <div style={styles.modeToggle}>
            {isWebSerialAvailable && (
              <button
                onClick={() => setMode('webserial')}
                style={{
                  ...styles.modeBtn,
                  backgroundColor: mode === 'webserial' ? '#1f6feb' : 'transparent',
                  color: mode === 'webserial' ? '#ffffff' : '#8b949e'
                }}
                title="Direct Chrome In-Browser Web Serial (Cloud Hosted Mode)"
              >
                <Globe size={12} style={{ marginRight: 4 }} /> Web Serial (Cloud)
              </button>
            )}
            <button
              onClick={() => setMode('hardware')}
              style={{
                ...styles.modeBtn,
                backgroundColor: mode === 'hardware' ? '#1f6feb' : 'transparent',
                color: mode === 'hardware' ? '#ffffff' : '#8b949e'
              }}
              title="Local Server Serial Port Bridge"
            >
              <RadioTower size={12} style={{ marginRight: 4 }} /> Local Host
            </button>
          </div>
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Web Serial Direct Controls */}
          {mode === 'webserial' && (
            <>
              {/* Baud Rate Selector */}
              <div style={styles.baudWrapper}>
                <select
                  value={baudRate}
                  onChange={(e) => handleBaudChange(parseInt(e.target.value, 10))}
                  style={styles.baudSelect}
                >
                  <option value="9600">9600 Baud</option>
                  <option value="19200">19200 Baud</option>
                  <option value="38400">38400 Baud</option>
                  <option value="57600">57600 Baud</option>
                  <option value="74880">74880 Baud (ESP8266 Boot ROM)</option>
                  <option value="115200">115200 Baud (Default)</option>
                  <option value="230400">230400 Baud</option>
                  <option value="460800">460800 Baud</option>
                  <option value="921600">921600 Baud</option>
                </select>
              </div>

              {/* Web Serial Connect Button */}
              <button
                onClick={handleToggleWebSerial}
                style={{
                  ...styles.connectBtn,
                  backgroundColor: isWebSerialOpen ? '#21262d' : '#238636',
                  color: isWebSerialOpen ? '#f85149' : '#ffffff',
                  borderColor: isWebSerialOpen ? '#30363d' : '#2ea043'
                }}
                title={isWebSerialOpen ? 'Disconnect Web Serial Port' : 'Select and Connect USB Serial Port via Chrome'}
              >
                <Power size={12} style={{ marginRight: 4 }} />
                {isWebSerialOpen ? 'Disconnect Web Serial' : 'Connect Board (Chrome)'}
              </button>
            </>
          )}

          {/* Local Host Controls */}
          {mode === 'hardware' && (
            <>
              {/* Port Selector */}
              <div style={styles.baudWrapper}>
                <select
                  value={selectedPort}
                  onChange={(e) => setSelectedPort(e.target.value)}
                  style={styles.portSelect}
                >
                  {availablePorts.length > 0 ? (
                    availablePorts.map((p) => (
                      <option key={p.path} value={p.path}>
                        {p.path} {p.friendlyName ? `(${p.friendlyName.substring(0, 20)})` : ''}
                      </option>
                    ))
                  ) : (
                    <option value="COM9">COM9 (ST-Link)</option>
                  )}
                </select>
                <button onClick={refreshPorts} style={styles.iconBtn} title="Refresh COM Ports">
                  <RefreshCw size={12} color="#8b949e" />
                </button>
              </div>

              {/* Baud Rate Selector */}
              <div style={styles.baudWrapper}>
                <select
                  value={baudRate}
                  onChange={(e) => handleBaudChange(parseInt(e.target.value, 10))}
                  style={styles.baudSelect}
                >
                  <option value="9600">9600 Baud</option>
                  <option value="19200">19200 Baud</option>
                  <option value="38400">38400 Baud</option>
                  <option value="57600">57600 Baud</option>
                  <option value="74880">74880 Baud (ESP8266 Boot ROM)</option>
                  <option value="115200">115200 Baud (Default)</option>
                  <option value="230400">230400 Baud</option>
                  <option value="460800">460800 Baud</option>
                  <option value="921600">921600 Baud</option>
                </select>
              </div>

              {/* Connect/Disconnect Button */}
              <button
                onClick={handleToggleLocalConnection}
                style={{
                  ...styles.connectBtn,
                  backgroundColor: serialStatus.isOpen ? '#21262d' : '#238636',
                  color: serialStatus.isOpen ? '#f85149' : '#ffffff',
                  borderColor: serialStatus.isOpen ? '#30363d' : '#2ea043'
                }}
                title={serialStatus.isOpen ? 'Disconnect Serial Port' : 'Connect to Serial Port'}
              >
                <Power size={12} style={{ marginRight: 4 }} />
                {serialStatus.isOpen ? `Disconnect (${serialStatus.portPath || 'COM'})` : 'Connect'}
              </button>
            </>
          )}

          {/* Status Dot */}
          <div style={styles.statusGroup}>
            <div
              style={{
                ...styles.statusDot,
                backgroundColor: isConnected ? '#3fb950' : '#8b949e',
                boxShadow: isConnected ? '0 0 6px rgba(63, 185, 80, 0.6)' : 'none'
              }}
            />
            <span style={styles.statusText}>
              {mode === 'webserial' && (isWebSerialOpen ? 'Web Serial Linked' : 'Web Serial Idle')}
              {mode === 'hardware' && (serialStatus.isOpen ? `Local ${serialStatus.portPath} (${serialStatus.baudRate})` : 'Local Disconnected')}
            </span>
          </div>

          <button 
            onClick={handleReleasePort} 
            style={{ ...styles.iconBtn, color: '#38bdf8' }} 
            title="Force Release & Unlock COM Port for other apps / UART"
          >
            <Unlock size={13} color="#38bdf8" />
          </button>

          <button 
            onClick={handleResetBoard} 
            style={{ ...styles.iconBtn, color: '#f0883e' }} 
            title="Reset Board MCU (Pulse RST/EN)"
          >
            <RotateCcw size={13} color="#f0883e" />
          </button>

          <button onClick={() => setLogText('')} style={styles.iconBtn} title="Clear Terminal Log">
            <Trash2 size={13} color="#8b949e" />
          </button>
        </div>
      </div>

      {/* Terminal Output Log Area */}
      <div ref={logRef} style={styles.logContainer}>
        {logText ? (
          <pre style={styles.logText}>{logText}</pre>
        ) : (
          <div style={styles.emptyState}>
            {mode === 'webserial' && (
              <>
                <Globe size={28} color="#58a6ff" style={{ marginBottom: 8 }} />
                <span><b>Cloud-Ready Direct Web Serial</b></span>
                <span style={{ fontSize: '11px', color: '#8b949e', marginTop: 4, maxWidth: '400px' }}>
                  Click <b>"Connect Board (Chrome)"</b> to grant browser serial permission to your connected STM32, NXP, or Raspberry Pi Pico board.
                </span>
              </>
            )}
            {mode === 'hardware' && (
              <>
                <RadioTower size={28} color="#58a6ff" style={{ marginBottom: 8 }} />
                <span>Local COM Port bridge waiting for connection. Select COM port and click Connect.</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Interactive Input Prompt Bar */}
      <form onSubmit={handleSend} style={styles.inputContainer}>
        <span style={styles.promptLabel}>&gt;</span>
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={
            mode === 'webserial'
              ? isWebSerialOpen
                ? 'Send ASCII / command to microcontroller over Web Serial...'
                : 'Connect Web Serial to send live inputs to hardware...'
              : mode === 'hardware'
              ? serialStatus.isOpen
                ? 'Send command to physical hardware...'
                : 'Connect serial port to send data...'
              : 'Send input to simulator UART...'
          }
          style={styles.input}
        />
        <button
          type="submit"
          disabled={!inputText}
          style={{
            ...styles.sendBtn,
            opacity: inputText ? 1 : 0.5,
            cursor: inputText ? 'pointer' : 'default'
          }}
        >
          <Send size={13} style={{ marginRight: 4 }} /> Send
        </button>
      </form>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    fontFamily: "'JetBrains Mono', 'Fira Code', monospace"
  },
  header: {
    height: '36px',
    backgroundColor: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 12px',
    userSelect: 'none'
  },
  title: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    marginRight: 6
  },
  modeToggle: {
    display: 'flex',
    backgroundColor: 'var(--bg-app)',
    padding: '2px',
    borderRadius: '6px',
    border: '1px solid var(--border-color)',
    gap: '2px'
  },
  modeBtn: {
    border: 'none',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: 500,
    padding: '3px 8px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    transition: 'all 0.15s ease'
  },
  baudWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  portSelect: {
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    fontSize: '11px',
    padding: '3px 6px',
    outline: 'none',
    maxWidth: '180px'
  },
  baudSelect: {
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    fontSize: '11px',
    padding: '3px 6px',
    outline: 'none'
  },
  connectBtn: {
    border: '1px solid',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: 600,
    padding: '3px 10px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    transition: 'all 0.15s ease'
  },
  statusGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  statusDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%'
  },
  statusText: {
    fontSize: '11px',
    color: 'var(--text-secondary)'
  },
  iconBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-secondary)'
  },
  logContainer: {
    flex: 1,
    padding: '10px 14px',
    overflowY: 'auto',
    backgroundColor: '#090d13'
  },
  logText: {
    margin: 0,
    fontSize: '12px',
    lineHeight: '1.45',
    color: '#7ee787',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all'
  },
  emptyState: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-secondary)',
    fontSize: '12px',
    textAlign: 'center'
  },
  inputContainer: {
    height: '36px',
    backgroundColor: 'var(--bg-surface)',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    padding: '0 8px',
    gap: '6px'
  },
  promptLabel: {
    color: 'var(--color-accent)',
    fontWeight: 700,
    fontSize: '14px',
    marginLeft: '4px'
  },
  input: {
    flex: 1,
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    padding: '4px 8px',
    color: 'var(--text-primary)',
    fontSize: '12px',
    outline: 'none',
    fontFamily: 'inherit'
  },
  sendBtn: {
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '4px',
    color: '#ffffff',
    fontSize: '11px',
    fontWeight: 600,
    padding: '4px 10px',
    display: 'flex',
    alignItems: 'center'
  }
};
