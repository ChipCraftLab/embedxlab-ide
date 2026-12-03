import React from 'react';
import { 
  Play, Pause, StepForward, ArrowDown, ArrowUp, 
  RotateCcw, Square, Bug, Radio, Loader2 
} from 'lucide-react';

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

interface DebugControlBarProps {
  debugState: DebugState;
  probeType?: string;
  onContinue: () => void;
  onPause: () => void;
  onStepOver: () => void;
  onStepInto: () => void;
  onStepOut: () => void;
  onRestart: () => void;
  onStop: () => void;
}

export const DebugControlBar: React.FC<DebugControlBarProps> = ({
  debugState,
  probeType = 'GDB Server',
  onContinue,
  onPause,
  onStepOver,
  onStepInto,
  onStepOut,
  onRestart,
  onStop
}) => {
  if (!debugState.isActive) return null;

  return (
    <div style={styles.container}>
      <div style={styles.badge}>
        <Bug size={13} color="#f0883e" />
        <span style={{ color: '#f0883e', fontWeight: 700, fontSize: '11px' }}>DEBUGGER</span>
        <span style={styles.badgeDot} />
        <span style={{ color: '#c9d1d9', fontSize: '11px' }}>
          {debugState.isPaused ? (
            debugState.currentFile ? (
              <span>Paused at <b>{debugState.currentFile}:{debugState.currentLine}</b> ({debugState.currentFunction || 'unknown'}())</span>
            ) : (
              <span>Execution Paused</span>
            )
          ) : (
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Loader2 size={11} className="spin" color="#58a6ff" /> Running target via {probeType}...
            </span>
          )}
        </span>
      </div>

      <div style={styles.divider} />

      <div style={styles.btnGroup}>
        {debugState.isPaused ? (
          <button style={{ ...styles.btn, backgroundColor: '#238636' }} onClick={onContinue} title="Continue (F5)">
            <Play size={13} color="#ffffff" style={{ fill: '#ffffff' }} />
            <span>Continue</span>
          </button>
        ) : (
          <button style={{ ...styles.btn, backgroundColor: '#d29922' }} onClick={onPause} title="Pause / Interrupt (F6)">
            <Pause size={13} color="#ffffff" style={{ fill: '#ffffff' }} />
            <span>Pause</span>
          </button>
        )}

        <button 
          style={{ ...styles.btn, opacity: debugState.isPaused ? 1 : 0.4 }} 
          onClick={onStepOver} 
          disabled={!debugState.isPaused}
          title="Step Over (F10)"
        >
          <StepForward size={13} color="#58a6ff" />
          <span>Step Over</span>
        </button>

        <button 
          style={{ ...styles.btn, opacity: debugState.isPaused ? 1 : 0.4 }} 
          onClick={onStepInto} 
          disabled={!debugState.isPaused}
          title="Step Into (F11)"
        >
          <ArrowDown size={13} color="#7ee787" />
          <span>Step Into</span>
        </button>

        <button 
          style={{ ...styles.btn, opacity: debugState.isPaused ? 1 : 0.4 }} 
          onClick={onStepOut} 
          disabled={!debugState.isPaused}
          title="Step Out (Shift+F11)"
        >
          <ArrowUp size={13} color="#a371f7" />
          <span>Step Out</span>
        </button>

        <button style={styles.btn} onClick={onRestart} title="Restart Target (Ctrl+Shift+F5)">
          <RotateCcw size={13} color="#79c0ff" />
          <span>Restart</span>
        </button>

        <button style={{ ...styles.btn, backgroundColor: 'rgba(248, 81, 73, 0.15)', borderColor: 'rgba(248, 81, 73, 0.4)' }} onClick={onStop} title="Stop Debugging (Shift+F5)">
          <Square size={13} color="#f85149" style={{ fill: '#f85149' }} />
          <span style={{ color: '#f85149' }}>Stop</span>
        </button>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#161b22',
    borderBottom: '1px solid #f0883e66',
    boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
    padding: '4px 16px',
    height: '34px',
    zIndex: 90
  },
  badge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  badgeDot: {
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    backgroundColor: '#8b949e'
  },
  divider: {
    width: '1px',
    height: '18px',
    backgroundColor: '#30363d',
    margin: '0 10px'
  },
  btnGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  btn: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    borderRadius: '4px',
    color: '#f0f6fc',
    fontSize: '11px',
    fontWeight: 600,
    padding: '3px 9px',
    cursor: 'pointer',
    transition: 'all 0.1s ease'
  }
};
