import React, { useState } from 'react';
import { Trash2, AlertOctagon, X, Cpu, FolderX } from 'lucide-react';
import { ProjectMetadata } from '../../types';
import { deleteProject } from '../../api';

interface DeleteProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProjectMetadata | null;
  onProjectDeleted: (projectId: string) => void;
}

export const DeleteProjectModal: React.FC<DeleteProjectModalProps> = ({
  isOpen,
  onClose,
  project,
  onProjectDeleted
}) => {
  if (!isOpen || !project) return null;

  const [confirmInput, setConfirmInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isConfirmed = confirmInput.trim() === project.name.trim();

  const handleDelete = async () => {
    if (!isConfirmed) return;
    setIsDeleting(true);
    setErrorMsg(null);
    try {
      await deleteProject(project.id);
      onProjectDeleted(project.id);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete project');
      setIsDeleting(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={styles.iconCircle}>
              <AlertOctagon size={18} color="#f85149" />
            </div>
            <span style={styles.title}>Delete Entire Project</span>
          </div>
          <button style={styles.closeBtn} onClick={onClose}>
            <X size={16} color="#8b949e" />
          </button>
        </div>

        <div style={styles.body}>
          <div style={styles.dangerNotice}>
            <AlertOctagon size={18} color="#f85149" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 600, color: '#f85149', marginBottom: 2 }}>
                Permanent Action
              </div>
              <div style={{ fontSize: '12px', color: '#c9d1d9', lineHeight: 1.4 }}>
                This will permanently remove the project directory, build cache, and configuration files from the workspace. This action cannot be undone.
              </div>
            </div>
          </div>

          <div style={styles.projectCard}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <FolderX size={16} color="#f85149" />
              <span style={{ fontWeight: 600, color: '#f0f6fc', fontSize: '13px' }}>
                {project.name}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '11px', color: '#8b949e' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Cpu size={12} color="#58a6ff" /> {project.target}
              </span>
              <span>•</span>
              <span style={{ textTransform: 'uppercase', color: '#7ee787' }}>
                {project.framework || 'mbed'}
              </span>
            </div>
          </div>

          {errorMsg && (
            <div style={styles.errorBanner}>
              {errorMsg}
            </div>
          )}

          <div style={styles.field}>
            <label style={styles.label}>
              Please type <code style={styles.codeHighlight}>{project.name}</code> to confirm:
            </label>
            <input
              type="text"
              value={confirmInput}
              onChange={e => setConfirmInput(e.target.value)}
              placeholder="Enter project name..."
              style={styles.input}
              autoFocus
            />
          </div>
        </div>

        <div style={styles.footer}>
          <button type="button" onClick={onClose} style={styles.cancelBtn} disabled={isDeleting}>
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={!isConfirmed || isDeleting}
            style={{
              ...styles.deleteBtn,
              opacity: !isConfirmed || isDeleting ? 0.5 : 1,
              cursor: !isConfirmed || isDeleting ? 'not-allowed' : 'pointer'
            }}
          >
            <Trash2 size={14} style={{ marginRight: 6 }} />
            {isDeleting ? 'Deleting...' : 'Delete Project Permanently'}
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
    backgroundColor: 'rgba(1, 4, 9, 0.8)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999
  },
  modal: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '10px',
    width: '480px',
    maxWidth: '90vw',
    boxShadow: '0 20px 48px rgba(0, 0, 0, 0.7)',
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
    gap: '14px'
  },
  dangerNotice: {
    display: 'flex',
    gap: '10px',
    backgroundColor: 'rgba(248, 81, 73, 0.1)',
    border: '1px solid rgba(248, 81, 73, 0.3)',
    borderRadius: '8px',
    padding: '12px'
  },
  projectCard: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '12px 14px'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  label: {
    fontSize: '12px',
    color: '#c9d1d9',
    lineHeight: 1.4
  },
  codeHighlight: {
    backgroundColor: '#21262d',
    padding: '2px 6px',
    borderRadius: '4px',
    color: '#f85149',
    fontWeight: 600
  },
  input: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '6px',
    color: '#f0f6fc',
    padding: '8px 12px',
    fontSize: '13px',
    outline: 'none'
  },
  errorBanner: {
    backgroundColor: 'rgba(248, 81, 73, 0.15)',
    border: '1px solid rgba(248, 81, 73, 0.4)',
    borderRadius: '6px',
    padding: '8px 12px',
    color: '#f85149',
    fontSize: '12px'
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
    display: 'flex',
    alignItems: 'center'
  }
};
