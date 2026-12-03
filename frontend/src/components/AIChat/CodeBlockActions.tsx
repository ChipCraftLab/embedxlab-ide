import React, { useState } from 'react';
import { Copy, Check, ArrowDownToLine, FileCode, Play } from 'lucide-react';

interface CodeBlockActionsProps {
  code: string;
  language?: string;
  onInsertAtCursor?: (code: string) => void;
  onReplaceFile?: (code: string) => void;
  onBuild?: () => void;
}

export const CodeBlockActions: React.FC<CodeBlockActionsProps> = ({
  code,
  language = 'cpp',
  onInsertAtCursor,
  onReplaceFile,
  onBuild
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={styles.container}>
      <span style={styles.langBadge}>{language.toUpperCase()}</span>

      <div style={styles.buttonGroup}>
        {onInsertAtCursor && (
          <button
            type="button"
            onClick={() => onInsertAtCursor(code)}
            style={styles.actionBtn}
            title="Insert this code snippet at the active editor cursor position"
          >
            <ArrowDownToLine size={12} style={{ marginRight: 4 }} color="#58a6ff" />
            <span>Insert</span>
          </button>
        )}

        {onReplaceFile && (
          <button
            type="button"
            onClick={() => onReplaceFile(code)}
            style={styles.actionBtn}
            title="Replace entire active file content with this code"
          >
            <FileCode size={12} style={{ marginRight: 4 }} color="#7ee787" />
            <span>Replace File</span>
          </button>
        )}

        {onBuild && (
          <button
            type="button"
            onClick={onBuild}
            style={styles.actionBtn}
            title="Trigger project build with current code"
          >
            <Play size={12} style={{ marginRight: 4 }} color="#ffc53d" />
            <span>Build</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleCopy}
          style={{ ...styles.actionBtn, minWidth: '64px' }}
          title="Copy code snippet to clipboard"
        >
          {copied ? (
            <>
              <Check size={12} style={{ marginRight: 4 }} color="#7ee787" />
              <span style={{ color: '#7ee787' }}>Copied</span>
            </>
          ) : (
            <>
              <Copy size={12} style={{ marginRight: 4 }} />
              <span>Copy</span>
            </>
          )}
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
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderBottom: '1px solid var(--border-color, #30363d)',
    padding: '4px 8px',
    borderTopLeftRadius: '6px',
    borderTopRightRadius: '6px',
    userSelect: 'none'
  },
  langBadge: {
    fontSize: '10px',
    fontWeight: 700,
    color: 'var(--color-accent, #58a6ff)',
    letterSpacing: '0.5px'
  },
  buttonGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  actionBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '4px',
    color: 'var(--text-primary, #c9d1d9)',
    fontSize: '11px',
    fontWeight: 500,
    padding: '2px 7px',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  }
};
