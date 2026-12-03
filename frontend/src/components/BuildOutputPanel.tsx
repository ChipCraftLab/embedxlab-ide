import React, { useState, useEffect, useRef } from 'react';
import { Terminal, AlertTriangle, Download, ChevronUp, ChevronDown, CheckCircle, XCircle, Sparkles } from 'lucide-react';
import { BuildJob, CompilerDiagnostic } from '../types';

interface BuildOutputPanelProps {
  activeJob: BuildJob | null;
  onSelectDiagnostic: (diagnostic: CompilerDiagnostic) => void;
  onFixWithAI?: (prompt: string) => void;
  onAutoFixAll?: () => void;
}

export const BuildOutputPanel: React.FC<BuildOutputPanelProps> = ({
  activeJob,
  onSelectDiagnostic,
  onFixWithAI,
  onAutoFixAll
}) => {
  const [activeTab, setActiveTab] = useState<'terminal' | 'diagnostics' | 'artifacts'>('terminal');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const logRef = useRef<HTMLPreElement>(null);

  // Auto-scroll terminal log to bottom on new log chunk
  useEffect(() => {
    if (logRef.current && activeTab === 'terminal') {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [activeJob?.outputLog, activeTab]);

  const errorCount = activeJob?.diagnostics.filter((d) => d.severity === 'error').length || 0;
  const warningCount = activeJob?.diagnostics.filter((d) => d.severity === 'warning').length || 0;

  return (
    <div style={{ ...styles.container, height: isCollapsed ? '36px' : '260px' }}>
      {/* Header Tabs */}
      <div style={styles.header}>
        <div style={styles.tabGroup}>
          <button
            onClick={() => { setActiveTab('terminal'); setIsCollapsed(false); }}
            style={{
              ...styles.tabBtn,
              borderBottom: activeTab === 'terminal' && !isCollapsed ? '2px solid var(--color-accent)' : '2px solid transparent',
              color: activeTab === 'terminal' && !isCollapsed ? 'var(--text-primary)' : 'var(--text-secondary)'
            }}
          >
            <Terminal size={14} style={{ marginRight: 6 }} /> Build Terminal
          </button>

          <button
            onClick={() => { setActiveTab('diagnostics'); setIsCollapsed(false); }}
            style={{
              ...styles.tabBtn,
              borderBottom: activeTab === 'diagnostics' && !isCollapsed ? '2px solid var(--color-accent)' : '2px solid transparent',
              color: activeTab === 'diagnostics' && !isCollapsed ? 'var(--text-primary)' : 'var(--text-secondary)'
            }}
          >
            <AlertTriangle size={14} style={{ marginRight: 6 }} /> Diagnostics
            {errorCount > 0 && <span style={styles.errorBadge}>{errorCount}</span>}
            {warningCount > 0 && <span style={styles.warnBadge}>{warningCount}</span>}
          </button>

          {activeJob && activeJob.artifacts.length > 0 && (
            <button
              onClick={() => { setActiveTab('artifacts'); setIsCollapsed(false); }}
              style={{
                ...styles.tabBtn,
                borderBottom: activeTab === 'artifacts' && !isCollapsed ? '2px solid var(--color-accent)' : '2px solid transparent',
                color: activeTab === 'artifacts' && !isCollapsed ? 'var(--text-primary)' : 'var(--text-secondary)'
              }}
            >
              <Download size={14} style={{ marginRight: 6 }} /> Artifacts ({activeJob.artifacts.length})
            </button>
          )}
        </div>

        <div style={styles.rightHeader}>
          {/* Auto-Fix All Errors banner */}
          {onAutoFixAll && errorCount > 0 && activeJob?.status === 'failed' && (
            <button
              type="button"
              onClick={onAutoFixAll}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'linear-gradient(90deg, rgba(248,81,73,0.15), rgba(88,166,255,0.15))',
                border: '1px solid rgba(88,166,255,0.4)',
                borderRadius: '6px',
                color: '#58a6ff',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '4px 12px',
                cursor: 'pointer',
                letterSpacing: '0.3px',
                transition: 'all 0.2s ease',
                animation: 'aiPulse 2s ease-in-out infinite'
              }}
              title={`Ask AI to fix all ${errorCount} build error${errorCount > 1 ? 's' : ''} automatically`}
            >
              <Sparkles size={12} />
              Auto-Fix {errorCount} Error{errorCount > 1 ? 's' : ''} with AI
            </button>
          )}
          {activeJob && (
            <span style={styles.jobInfo}>
              Job #{activeJob.id.substring(0, 8)} | Target: <strong>{activeJob.target}</strong>
            </span>
          )}
          <button onClick={() => setIsCollapsed(!isCollapsed)} style={styles.toggleBtn}>
            {isCollapsed ? <ChevronUp size={16} color="#8b949e" /> : <ChevronDown size={16} color="#8b949e" />}
          </button>
        </div>
      </div>

      {/* Body Content */}
      {!isCollapsed && (
        <div style={styles.content}>
          {activeTab === 'terminal' && (
            <pre ref={logRef} style={styles.terminalOutput}>
              {activeJob?.outputLog || 'No build logs available. Click "BUILD" to start compilation.'}
            </pre>
          )}

          {activeTab === 'diagnostics' && (
            <div style={styles.tableWrapper}>
              {!activeJob || activeJob.diagnostics.length === 0 ? (
                <div style={styles.emptyState}>No compiler errors or warnings detected.</div>
              ) : (
                <table style={styles.diagTable}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Severity</th>
                      <th style={styles.th}>File</th>
                      <th style={styles.th}>Line:Col</th>
                      <th style={styles.th}>Message</th>
                      <th style={{ ...styles.th, textAlign: 'right' }}>AI Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeJob.diagnostics.map((d, index) => (
                      <tr
                        key={index}
                        onClick={() => onSelectDiagnostic(d)}
                        style={styles.tr}
                      >
                        <td style={styles.td}>
                          {d.severity === 'error' ? (
                            <span style={styles.errorTag}><XCircle size={13} style={{ marginRight: 4 }} /> ERROR</span>
                          ) : (
                            <span style={styles.warnTag}><AlertTriangle size={13} style={{ marginRight: 4 }} /> WARN</span>
                          )}
                        </td>
                        <td style={styles.tdFile}>{d.file}</td>
                        <td style={styles.tdLine}>{d.line}:{d.column}</td>
                        <td style={styles.tdMsg}>{d.message}</td>
                        <td style={{ ...styles.td, textAlign: 'right' }}>
                          {onFixWithAI && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onFixWithAI(`Fix compiler ${d.severity || 'error'} in ${d.file || 'source'} line ${d.line || 1}: "${d.message}". Provide the corrected code replacement.`);
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                backgroundColor: 'rgba(88, 166, 255, 0.15)',
                                border: '1px solid rgba(88, 166, 255, 0.3)',
                                borderRadius: '4px',
                                color: '#58a6ff',
                                fontSize: '10.5px',
                                fontWeight: 600,
                                padding: '2px 8px',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                              title="Send this compiler diagnostic to AI Assistant for instant fix"
                            >
                              <Sparkles size={11} /> Fix with AI
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === 'artifacts' && (
            <div style={styles.artifactsWrapper}>
              {activeJob?.artifacts.map((art) => (
                <div key={art.name} style={styles.artifactCard}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <CheckCircle size={18} color="#3fb950" />
                    <div>
                      <div style={{ fontWeight: 600, color: '#f0f6fc' }}>{art.name}</div>
                      <div style={{ fontSize: '12px', color: '#8b949e' }}>
                        {(art.sizeBytes / 1024).toFixed(1)} KB | Format: {art.type.toUpperCase()}
                      </div>
                    </div>
                  </div>
                  <a
                    href={`/api/build/${activeJob.id}/artifacts/${art.name}`}
                    download
                    style={styles.downloadLinkBtn}
                  >
                    <Download size={14} style={{ marginRight: 5 }} /> Download
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    backgroundColor: '#0d1117',
    borderTop: '1px solid #30363d',
    display: 'flex',
    flexDirection: 'column',
    transition: 'height 0.2s ease',
    overflow: 'hidden'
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
  tabGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  tabBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    padding: '8px 12px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center'
  },
  rightHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  jobInfo: {
    fontSize: '11px',
    color: 'var(--text-secondary)'
  },
  toggleBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    color: 'var(--text-secondary)'
  },
  errorBadge: {
    backgroundColor: '#f85149',
    color: '#ffffff',
    fontSize: '10px',
    fontWeight: 700,
    borderRadius: '10px',
    padding: '1px 6px',
    marginLeft: '6px'
  },
  warnBadge: {
    backgroundColor: '#d29922',
    color: '#0d1117',
    fontSize: '10px',
    fontWeight: 700,
    borderRadius: '10px',
    padding: '1px 6px',
    marginLeft: '6px'
  },
  content: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  },
  terminalOutput: {
    flex: 1,
    margin: 0,
    padding: '12px',
    backgroundColor: '#0d1117',
    color: '#39d353',
    fontFamily: "'JetBrains Mono', Consolas, monospace",
    fontSize: '12px',
    lineHeight: '1.5',
    overflowY: 'auto',
    whiteSpace: 'pre-wrap'
  },
  tableWrapper: {
    flex: 1,
    overflowY: 'auto',
    padding: '8px',
    backgroundColor: 'var(--bg-app)'
  },
  emptyState: {
    padding: '24px',
    textAlign: 'center',
    color: 'var(--text-secondary)',
    fontSize: '13px'
  },
  diagTable: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '12px',
    textAlign: 'left'
  },
  th: {
    borderBottom: '1px solid var(--border-color)',
    padding: '6px 10px',
    color: 'var(--text-secondary)',
    fontWeight: 600,
    backgroundColor: 'var(--bg-surface)'
  },
  tr: {
    borderBottom: '1px solid var(--border-subtle)',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease'
  },
  td: {
    padding: '6px 10px'
  },
  tdFile: {
    padding: '6px 10px',
    color: 'var(--color-accent)',
    fontWeight: 500
  },
  tdLine: {
    padding: '6px 10px',
    color: '#d29922',
    fontFamily: 'monospace'
  },
  tdMsg: {
    padding: '6px 10px',
    color: 'var(--text-primary)'
  },
  errorTag: {
    color: '#f85149',
    fontWeight: 700,
    display: 'inline-flex',
    alignItems: 'center'
  },
  warnTag: {
    color: '#d29922',
    fontWeight: 700,
    display: 'inline-flex',
    alignItems: 'center'
  },
  artifactsWrapper: {
    flex: 1,
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    overflowY: 'auto',
    backgroundColor: 'var(--bg-app)'
  },
  artifactCard: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    padding: '12px 16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    color: 'var(--text-primary)'
  },
  downloadLinkBtn: {
    backgroundColor: '#238636',
    color: '#ffffff',
    borderRadius: '6px',
    padding: '6px 12px',
    fontSize: '12px',
    fontWeight: 600,
    textDecoration: 'none',
    display: 'inline-flex',
    alignItems: 'center'
  }
};
