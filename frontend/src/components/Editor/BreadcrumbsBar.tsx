import React from 'react';
import { ChevronRight, FileCode, Folder, Download } from 'lucide-react';

interface BreadcrumbsBarProps {
  filePath?: string;
  projectName?: string;
  projectId?: string;
}

export const BreadcrumbsBar: React.FC<BreadcrumbsBarProps> = ({ filePath, projectName, projectId }) => {
  if (!filePath && !projectName) return null;

  const parts = filePath ? filePath.replace(/\\/g, '/').split('/') : [];
  
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      padding: '4px 12px',
      backgroundColor: 'var(--bg-app)',
      borderBottom: '1px solid var(--border-subtle)',
      color: 'var(--text-secondary)',
      fontSize: '12px',
      height: '28px',
      boxSizing: 'border-box',
      overflowX: 'auto',
      whiteSpace: 'nowrap'
    }}>
      {projectName && (
        <>
          <Folder size={12} style={{ marginRight: '4px', color: 'var(--color-accent)' }} />
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{projectName}</span>
          {parts.length > 0 && <ChevronRight size={14} style={{ margin: '0 4px', opacity: 0.5 }} />}
        </>
      )}
      
      {parts.map((part, idx) => {
        const isLast = idx === parts.length - 1;
        return (
          <React.Fragment key={idx}>
            {isLast && <FileCode size={12} color="var(--color-accent)" style={{ marginRight: '4px' }} />}
            <span style={{ 
              color: isLast ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: isLast ? 600 : 400,
              cursor: 'pointer' 
            }}
            onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
            onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
            >
              {part}
            </span>
            {!isLast && <ChevronRight size={14} style={{ margin: '0 4px', opacity: 0.5 }} />}
          </React.Fragment>
        );
      })}

      <div style={{ flex: 1 }} />

      {projectId && (
        <div style={{ display: 'flex', gap: '8px' }}>
          {(['bin', 'hex', 'elf'] as const).map((ext) => {
            const color = ext === 'bin' ? '#58a6ff' : ext === 'hex' ? '#d29922' : '#7ee787';
            return (
              <button
                key={ext}
                onClick={async () => {
                  try {
                    const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}/artifacts/${ext}/download`);
                    if (!res.ok) return;
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `firmware.${ext}`;
                    a.click();
                    URL.revokeObjectURL(url);
                  } catch {}
                }}
                title={`Download .${ext} artifact`}
                style={{
                  background: 'none', border: 'none', color, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600
                }}
              >
                <Download size={12} /> .{ext}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
