import React, { useState, useRef, useEffect } from 'react';
import { 
  Variable, Cpu, Layers, CircleDot, Terminal, 
  Send, Trash2, CheckCircle2, ChevronRight, ChevronDown, Plus, RefreshCw 
} from 'lucide-react';
import { DebugState } from './DebugControlBar';

interface DebugPanelProps {
  debugState: DebugState;
  debugLogs: string[];
  onSendCommand: (cmd: string) => void;
  onRemoveBreakpoint: (file: string, line: number) => void;
  onSelectFrame?: (file: string, line: number) => void;
}

const VariableNode: React.FC<{ name: string; expr: string; value: string; type: string; depth?: number }> = ({ name, expr, value, type, depth = 0 }) => {
  const [expanded, setExpanded] = useState(false);
  const [children, setChildren] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const toggleExpand = async () => {
    if (!expanded && children.length === 0) {
      setLoading(true);
      try {
        const res = await fetch('/api/debug/var-children', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ expression: expr })
        });
        const data = await res.json();
        if (data.success && data.children) {
          setChildren(data.children);
        }
      } catch (err) {}
      setLoading(false);
    }
    setExpanded(!expanded);
  };

  const isExpandable = type && (type.includes('*') || type.includes('struct') || type.includes('class') || type.includes('['));

  return (
    <>
      <tr style={styles.tr}>
        <td style={{ ...styles.td, color: '#58a6ff', fontWeight: 600, paddingLeft: `${8 + depth * 16}px` }}>
          {isExpandable ? (
            <span onClick={toggleExpand} style={{ cursor: 'pointer', marginRight: '4px', display: 'inline-flex', alignItems: 'center' }}>
              {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              {name}
            </span>
          ) : (
            <span style={{ marginLeft: '18px', color: 'var(--text-primary)' }}>{name}</span>
          )}
        </td>
        <td style={{ ...styles.td, color: '#2da44e', fontFamily: 'monospace' }}>
          {loading ? <span style={{ color: 'var(--text-secondary)' }}>loading...</span> : value}
        </td>
        <td style={{ ...styles.td, color: 'var(--text-secondary)', fontSize: '11px' }}>{type}</td>
      </tr>
      {expanded && children.map((c, i) => (
        <VariableNode 
          key={`${c.expr}-${i}`} 
          name={c.name} 
          expr={c.expr} 
          value={c.value} 
          type={c.type} 
          depth={depth + 1} 
        />
      ))}
    </>
  );
};

export const DebugPanel: React.FC<DebugPanelProps> = ({
  debugState,
  debugLogs,
  onSendCommand,
  onRemoveBreakpoint,
  onSelectFrame
}) => {
  const [activeTab, setActiveTab] = useState<'variables' | 'watch' | 'registers' | 'callstack' | 'breakpoints' | 'console'>('variables');
  const [cmdInput, setCmdInput] = useState('');
  const [watchInput, setWatchInput] = useState('');
  const [watches, setWatches] = useState<{ expr: string; value: string | null }[]>([]);
  const consoleEndRef = useRef<HTMLDivElement>(null);

  // Evaluate watches when debug state pauses
  useEffect(() => {
    if (debugState.isPaused) {
      watches.forEach((w, i) => {
        fetch('/api/debug/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ expression: w.expr })
        })
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setWatches(prev => {
                const nw = [...prev];
                nw[i].value = data.value;
                return nw;
              });
            }
          });
      });
    }
  }, [debugState.isPaused, debugState.callStack]);

  const handleAddWatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!watchInput.trim()) return;
    const expr = watchInput.trim();
    setWatches(prev => [...prev, { expr, value: 'evaluating...' }]);
    setWatchInput('');
    
    if (debugState.isPaused) {
      fetch('/api/debug/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expression: expr })
      })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setWatches(prev => prev.map(w => w.expr === expr ? { ...w, value: data.value } : w));
          }
        });
    } else {
      setWatches(prev => prev.map(w => w.expr === expr ? { ...w, value: 'not paused' } : w));
    }
  };

  const handleRemoveWatch = (expr: string) => {
    setWatches(prev => prev.filter(w => w.expr !== expr));
  };

  useEffect(() => {
    if (activeTab === 'console') {
      consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [debugLogs, activeTab]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmdInput.trim()) return;
    onSendCommand(cmdInput.trim());
    setCmdInput('');
  };

  return (
    <div style={styles.container}>
      {/* Tab Navigation */}
      <div style={styles.tabHeader}>
        <button
          style={{
            ...styles.tabBtn,
            ...(activeTab === 'variables' ? styles.tabBtnActive : {})
          }}
          onClick={() => setActiveTab('variables')}
        >
          <Variable size={13} color={activeTab === 'variables' ? '#58a6ff' : '#8b949e'} />
          <span>Variables ({debugState.variables.length})</span>
        </button>

        <button
          style={{
            ...styles.tabBtn,
            ...(activeTab === 'watch' ? styles.tabBtnActive : {})
          }}
          onClick={() => setActiveTab('watch')}
        >
          <Variable size={13} color={activeTab === 'watch' ? '#bc8cff' : '#8b949e'} />
          <span>Watch</span>
        </button>

        <button
          style={{
            ...styles.tabBtn,
            ...(activeTab === 'registers' ? styles.tabBtnActive : {})
          }}
          onClick={() => setActiveTab('registers')}
        >
          <Cpu size={13} color={activeTab === 'registers' ? '#7ee787' : '#8b949e'} />
          <span>CPU Registers</span>
        </button>

        <button
          style={{
            ...styles.tabBtn,
            ...(activeTab === 'callstack' ? styles.tabBtnActive : {})
          }}
          onClick={() => setActiveTab('callstack')}
        >
          <Layers size={13} color={activeTab === 'callstack' ? '#d29922' : '#8b949e'} />
          <span>Call Stack ({debugState.callStack.length})</span>
        </button>

        <button
          style={{
            ...styles.tabBtn,
            ...(activeTab === 'breakpoints' ? styles.tabBtnActive : {})
          }}
          onClick={() => setActiveTab('breakpoints')}
        >
          <CircleDot size={13} color={activeTab === 'breakpoints' ? '#f85149' : '#8b949e'} />
          <span>Breakpoints ({debugState.breakpoints.length})</span>
        </button>

        <button
          style={{
            ...styles.tabBtn,
            ...(activeTab === 'console' ? styles.tabBtnActive : {})
          }}
          onClick={() => setActiveTab('console')}
        >
          <Terminal size={13} color={activeTab === 'console' ? '#58a6ff' : '#8b949e'} />
          <span>GDB Console</span>
        </button>
      </div>

      {/* Tab Content */}
      <div style={styles.content}>
        {/* 1. VARIABLES */}
        {activeTab === 'variables' && (
          <div style={styles.viewContainer}>
            {debugState.variables.length === 0 ? (
              <div style={styles.emptyNotice}>
                {debugState.isPaused ? 'No local variables in current scope.' : 'Pause execution to inspect variables.'}
              </div>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Value</th>
                    <th style={styles.th}>Type</th>
                  </tr>
                </thead>
                <tbody>
                  {debugState.variables.map((v, i) => (
                    <VariableNode 
                      key={i} 
                      name={v.name} 
                      expr={v.name} 
                      value={v.value} 
                      type={v.type || 'auto'} 
                    />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* 1b. WATCH EXPRESSIONS */}
        {activeTab === 'watch' && (
          <div style={styles.viewContainer}>
            <form onSubmit={handleAddWatch} style={{ display: 'flex', gap: '8px', padding: '8px 0', borderBottom: '1px solid var(--border-color)', marginBottom: '8px' }}>
              <input 
                type="text" 
                value={watchInput} 
                onChange={e => setWatchInput(e.target.value)} 
                placeholder="Expression to watch (e.g. *ptr, &var)" 
                style={styles.consoleInput}
              />
              <button type="submit" style={styles.sendBtn}><Plus size={14} /></button>
            </form>
            {watches.length === 0 ? (
              <div style={styles.emptyNotice}>No watch expressions.</div>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Expression</th>
                    <th style={styles.th}>Value</th>
                    <th style={styles.th}></th>
                  </tr>
                </thead>
                <tbody>
                  {watches.map((w, i) => (
                    <tr key={i} style={styles.tr}>
                      <td style={{ ...styles.td, color: 'var(--color-accent)', fontWeight: 600 }}>{w.expr}</td>
                      <td style={{ ...styles.td, color: '#2da44e', fontFamily: 'monospace' }}>{w.value}</td>
                      <td style={{ ...styles.td, textAlign: 'right' }}>
                        <button onClick={() => handleRemoveWatch(w.expr)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                          <Trash2 size={13} color="#f85149" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* 2. CPU REGISTERS */}
        {activeTab === 'registers' && (
          <div style={styles.viewContainer}>
            {Object.keys(debugState.registers).length === 0 ? (
              <div style={styles.emptyNotice}>
                {debugState.isPaused ? 'Registers not loaded.' : 'Pause execution to inspect Cortex-M CPU registers.'}
              </div>
            ) : (
              <div style={styles.regGrid}>
                {Object.entries(debugState.registers).map(([reg, val]) => (
                  <div key={reg} style={styles.regBox}>
                    <span style={styles.regName}>{reg}</span>
                    <span style={styles.regVal}>{val}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. CALL STACK */}
        {activeTab === 'callstack' && (
          <div style={styles.viewContainer}>
            {debugState.callStack.length === 0 ? (
              <div style={styles.emptyNotice}>No active call frames.</div>
            ) : (
              <div style={styles.stackList}>
                {debugState.callStack.map((frame) => (
                  <div
                    key={frame.level}
                    style={styles.stackItem}
                    onClick={() => onSelectFrame && onSelectFrame(frame.file, frame.line)}
                  >
                    <div style={styles.stackLevel}>#{frame.level}</div>
                    <div style={styles.stackInfo}>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{frame.func}()</span>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '11.5px', marginLeft: '6px' }}>
                        {frame.file}:{frame.line}
                      </span>
                    </div>
                    {frame.addr && <span style={styles.stackAddr}>{frame.addr}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. BREAKPOINTS */}
        {activeTab === 'breakpoints' && (
          <div style={styles.viewContainer}>
            {debugState.breakpoints.length === 0 ? (
              <div style={styles.emptyNotice}>
                No breakpoints set. Click the editor gutter next to any line to set a breakpoint.
              </div>
            ) : (
              <div style={styles.bpList}>
                {debugState.breakpoints.map((bp) => (
                  <div key={bp.id} style={styles.bpItem}>
                    <div style={styles.bpDot} />
                    <div style={{ flex: 1, color: 'var(--text-primary)', fontSize: '12px' }}>
                      <b>{bp.file}</b> : Line {bp.line}
                    </div>
                    <button
                      style={styles.delBpBtn}
                      onClick={() => onRemoveBreakpoint(bp.file, bp.line)}
                      title="Remove Breakpoint"
                    >
                      <Trash2 size={13} color="#f85149" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 5. GDB CONSOLE */}
        {activeTab === 'console' && (
          <div style={styles.consoleContainer}>
            <div style={styles.consoleLog}>
              {debugLogs.map((log, i) => (
                <div key={i} style={styles.logLine}>{log}</div>
              ))}
              <div ref={consoleEndRef} />
            </div>

            <form onSubmit={handleSend} style={styles.consoleInputRow}>
              <span style={{ color: 'var(--color-accent)', fontWeight: 700, fontSize: '12px' }}>(gdb)</span>
              <input
                type="text"
                placeholder="Enter GDB command (e.g. info threads, print led, x/4xw 0x20000000)..."
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                style={styles.consoleInput}
              />
              <button type="submit" style={styles.sendBtn} title="Send GDB Command">
                <Send size={13} color="#ffffff" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-app)'
  },
  tabHeader: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border-color)',
    padding: '0 8px',
    gap: '2px',
    height: '32px'
  },
  tabBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    fontSize: '11.5px',
    fontWeight: 500,
    padding: '4px 10px',
    cursor: 'pointer',
    borderRadius: '4px 4px 0 0',
    transition: 'all 0.1s ease'
  },
  tabBtnActive: {
    backgroundColor: 'var(--bg-app)',
    color: 'var(--color-accent)',
    fontWeight: 600,
    borderBottom: '2px solid var(--color-accent)'
  },
  content: {
    flex: 1,
    overflowY: 'auto'
  },
  viewContainer: {
    padding: '12px 16px',
    height: '100%'
  },
  emptyNotice: {
    color: 'var(--text-secondary)',
    fontSize: '12px',
    fontStyle: 'italic',
    padding: '20px 0',
    textAlign: 'center'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '12px'
  },
  th: {
    textAlign: 'left',
    color: 'var(--text-secondary)',
    padding: '6px 10px',
    borderBottom: '1px solid var(--border-color)',
    fontSize: '11px',
    fontWeight: 600
  },
  tr: {
    borderBottom: '1px solid var(--border-subtle)'
  },
  td: {
    padding: '6px 10px',
    color: 'var(--text-primary)'
  },
  regGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
    gap: '8px'
  },
  regBox: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    padding: '6px 10px',
    fontSize: '11.5px'
  },
  regName: {
    color: 'var(--color-accent)',
    fontWeight: 700
  },
  regVal: {
    color: '#2da44e',
    fontFamily: 'monospace',
    fontSize: '11px'
  },
  stackList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  stackItem: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    padding: '6px 12px',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease'
  },
  stackLevel: {
    color: '#d29922',
    fontWeight: 700,
    fontSize: '11px',
    width: '28px'
  },
  stackInfo: {
    flex: 1,
    fontSize: '12px'
  },
  stackAddr: {
    color: 'var(--text-secondary)',
    fontFamily: 'monospace',
    fontSize: '11px'
  },
  bpList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  bpItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    padding: '6px 12px'
  },
  bpDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    backgroundColor: '#f85149',
    boxShadow: '0 0 6px rgba(248, 81, 73, 0.6)'
  },
  delBpBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '3px',
    borderRadius: '3px',
    display: 'flex',
    alignItems: 'center'
  },
  consoleContainer: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%'
  },
  consoleLog: {
    flex: 1,
    padding: '10px',
    overflowY: 'auto',
    fontFamily: 'Consolas, monospace',
    fontSize: '11.5px',
    color: 'var(--text-primary)',
    lineHeight: '1.4'
  },
  logLine: {
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all'
  },
  consoleInputRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 12px',
    backgroundColor: 'var(--bg-surface)',
    borderTop: '1px solid var(--border-color)'
  },
  consoleInput: {
    flex: 1,
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    padding: '4px 8px',
    fontSize: '12px',
    fontFamily: 'Consolas, monospace',
    outline: 'none'
  },
  sendBtn: {
    backgroundColor: 'var(--color-accent)',
    border: 'none',
    borderRadius: '4px',
    padding: '5px 10px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    color: '#ffffff'
  }
};
