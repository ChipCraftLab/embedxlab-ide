import React from 'react';
import { Trash2, AlertTriangle, X, File, Folder } from 'lucide-react';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  itemPath: string;
  isDir?: boolean;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  itemPath,
  isDir = false
}) => {
  if (!isOpen) return null;

  const fileName = itemPath.split('/').pop() || itemPath;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={styles.iconCircle}>
              <AlertTriangle size={18} color="#f85149" />
            </div>
            <span style={styles.title}>Delete {isDir ? 'Folder' : 'File'}</span>
          </div>
          <button style={styles.closeBtn} onClick={onClose}>
            <X size={16} color="#8b949e" />
          </button>
        </div>

        <div style={styles.body}>
          <p style={styles.desc}>
            Are you sure you want to permanently delete{' '}
            <strong style={{ color: '#f0f6fc' }}>{fileName}</strong>?
          </p>

          <div style={styles.itemCard}>
            {isDir ? <Folder size={16} color="#58a6ff" /> : <File size={16} color="#8b949e" />}
            <span style={styles.pathText}>{itemPath}</span>
          </div>

          {isDir && (
            <div style={styles.warningNote}>
              <AlertTriangle size={14} color="#d29922" style={{ flexShrink: 0 }} />
              <span>All nested files and subdirectories inside this folder will also be deleted.</span>
            </div>
          )}
        </div>

        <div style={styles.footer}>
          <button type="button" onClick={onClose} style={styles.cancelBtn}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            style={styles.deleteBtn}
          >
            <Trash2 size={14} style={{ marginRight: 6 }} /> Delete Permanently
          </button>
        </div>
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
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999
  },
  modal: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '10px',
    width: '440px',
    maxWidth: '90vw',
    boxShadow: '0 16px 36px rgba(0, 0, 0, 0.6)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 20px',
    borderBottom: '1px solid #21262d',
    backgroundColor: '#0d1117'
  },
  iconCircle: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: 'rgba(248, 81, 73, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: '15px',
    fontWeight: 600,
    color: '#f0f6fc'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  body: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  desc: {
    fontSize: '13px',
    color: '#c9d1d9',
    margin: 0,
    lineHeight: 1.5
  },
  itemCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '10px 14px'
  },
  pathText: {
    fontSize: '12px',
    fontFamily: 'monospace',
    color: '#58a6ff',
    wordBreak: 'break-all'
  },
  warningNote: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'rgba(210, 153, 34, 0.1)',
    border: '1px solid rgba(210, 153, 34, 0.3)',
    borderRadius: '6px',
    padding: '8px 12px',
    fontSize: '12px',
    color: '#d29922'
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '10px',
    padding: '14px 20px',
    borderTop: '1px solid #21262d',
    backgroundColor: '#0d1117'
  },
  cancelBtn: {
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    color: '#c9d1d9',
    padding: '7px 14px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer'
  },
  deleteBtn: {
    backgroundColor: '#da3633',
    border: '1px solid rgba(248, 81, 73, 0.4)',
    color: '#ffffff',
    padding: '7px 14px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center'
  }
};
