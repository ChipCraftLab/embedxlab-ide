import React, { useState } from 'react';
import { X, Save, FileCode } from 'lucide-react';

interface SaveAsModalProps {
  isOpen: boolean;
  initialFileName?: string;
  onClose: () => void;
  onSave: (fileName: string) => void;
}

export const SaveAsModal: React.FC<SaveAsModalProps> = ({
  isOpen,
  initialFileName = 'main.cpp',
  onClose,
  onSave
}) => {
  if (!isOpen) return null;

  const [fileName, setFileName] = useState(initialFileName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName.trim()) return;
    onSave(fileName.trim());
    onClose();
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileCode size={16} color="#79c0ff" />
            <h3 style={styles.title}>Save File As...</h3>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={16} color="#8b949e" />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={styles.body}>
          <div style={styles.field}>
            <label style={styles.label}>File Name (in active project directory)</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="e.g. main.cpp, sensor_driver.h, app.cpp"
              style={styles.input}
              autoFocus
              required
            />
          </div>

          <div style={styles.footer}>
            <button type="button" onClick={onClose} style={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" style={styles.submitBtn}>
              <Save size={14} style={{ marginRight: 6 }} /> Save File
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(1, 4, 9, 0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2500,
    backdropFilter: 'blur(3px)'
  },
  modal: {
    width: '420px',
    maxWidth: '92vw',
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '10px',
    boxShadow: '0 16px 36px rgba(0,0,0,0.7)',
    overflow: 'hidden'
  },
  header: {
    padding: '12px 16px',
    borderBottom: '1px solid #30363d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  title: {
    margin: 0,
    fontSize: '13.5px',
    color: '#f0f6fc',
    fontWeight: 600
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  body: {
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px'
  },
  label: {
    fontSize: '11.5px',
    color: '#8b949e',
    fontWeight: 500
  },
  input: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '7px 10px',
    color: '#f0f6fc',
    fontSize: '13px',
    outline: 'none'
  },
  footer: {
    marginTop: '6px',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '8px'
  },
  cancelBtn: {
    backgroundColor: '#21262d',
    color: '#c9d1d9',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '6px 12px',
    fontSize: '12px',
    cursor: 'pointer'
  },
  submitBtn: {
    backgroundColor: '#238636',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    padding: '6px 14px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center'
  }
};
