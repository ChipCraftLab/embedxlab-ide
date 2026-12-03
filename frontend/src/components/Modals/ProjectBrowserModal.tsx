import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  FolderOpen, 
  FileCode, 
  FileText, 
  Trash2, 
  ExternalLink, 
  Search, 
  X, 
  Cpu, 
  Layers, 
  Clock, 
  HardDrive, 
  Plus, 
  ChevronRight, 
  Check,
  File,
  Copy
} from 'lucide-react';
import { ProjectMetadata, ProjectFile } from '../../types';
import { fetchProject, fetchProjects } from '../../api';

interface ProjectBrowserModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectMetadata[];
  activeProjectId?: string;
  onSelectProject: (projectId: string) => void;
  onDeleteProject: (project: ProjectMetadata) => void;
  onNewProject: () => void;
}

export const ProjectBrowserModal: React.FC<ProjectBrowserModalProps> = ({
  isOpen,
  onClose,
  projects,
  activeProjectId,
  onSelectProject,
  onDeleteProject,
  onNewProject
}) => {
  if (!isOpen) return null;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(activeProjectId || (projects[0]?.id || ''));
  const [selectedProjectDetails, setSelectedProjectDetails] = useState<{ metadata: ProjectMetadata; files: ProjectFile[] } | null>(null);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Filter projects by search
  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.target.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.framework && p.framework.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Load selected project files on selection change
  useEffect(() => {
    if (!selectedProjectId) return;
    let isMounted = true;
    setIsLoadingFiles(true);

    fetchProject(selectedProjectId)
      .then(data => {
        if (isMounted) {
          setSelectedProjectDetails(data);
          setIsLoadingFiles(false);
        }
      })
      .catch(err => {
        console.error('Failed to load project files:', err);
        if (isMounted) setIsLoadingFiles(false);
      });

    return () => { isMounted = false; };
  }, [selectedProjectId]);

  const selectedProjMeta = projects.find(p => p.id === selectedProjectId) || selectedProjectDetails?.metadata;

  const handleOpenSelected = () => {
    if (selectedProjectId) {
      onSelectProject(selectedProjectId);
      onClose();
    }
  };

  const handleCopyPath = (id: string) => {
    const loc = `projects/${id}`;
    navigator.clipboard.writeText(loc);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // Render file tree recursively
  const renderFileTree = (nodes: ProjectFile[], depth = 0) => {
    return nodes.map(node => (
      <div key={node.path} style={{ paddingLeft: `${depth * 14}px` }}>
        <div style={styles.fileNodeRow}>
          {node.isDir ? (
            <Folder size={13} color="#58a6ff" style={{ flexShrink: 0 }} />
          ) : node.name.endsWith('.cpp') || node.name.endsWith('.c') ? (
            <FileCode size={13} color="#79c0ff" style={{ flexShrink: 0 }} />
          ) : node.name.endsWith('.h') || node.name.endsWith('.hpp') ? (
            <FileText size={13} color="#bc8cff" style={{ flexShrink: 0 }} />
          ) : (
            <File size={13} color="#8b949e" style={{ flexShrink: 0 }} />
          )}
          <span style={{ 
            fontSize: '12px', 
            color: node.isDir ? '#f0f6fc' : '#c9d1d9',
            fontWeight: node.isDir ? 600 : 400
          }}>
            {node.name}
          </span>
        </div>
        {node.isDir && node.children && renderFileTree(node.children, depth + 1)}
      </div>
    ));
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={styles.iconCircle}>
              <FolderOpen size={18} color="#58a6ff" />
            </div>
            <div>
              <div style={styles.title}>Project Workspace &amp; Directory Explorer</div>
              <div style={styles.subtitle}>Browse saved project directories, inspect source files, and open or delete projects</div>
            </div>
          </div>
          <button style={styles.closeBtn} onClick={onClose}>
            <X size={16} color="#8b949e" />
          </button>
        </div>

        {/* Toolbar & Search */}
        <div style={styles.toolbar}>
          <div style={styles.searchWrapper}>
            <Search size={14} color="#8b949e" style={{ marginRight: 8 }} />
            <input
              type="text"
              placeholder="Search projects by name, target (ESP8266, ESP32, STM32...), or framework..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={styles.searchInput}
              autoFocus
            />
          </div>
          <button 
            style={styles.newProjectBtn}
            onClick={() => {
              onClose();
              onNewProject();
            }}
          >
            <Plus size={13} style={{ marginRight: 4 }} /> New Project
          </button>
        </div>

        {/* Two-Column Explorer Layout */}
        <div style={styles.contentSplit}>
          {/* Left Column: Project Directory List */}
          <div style={styles.projectListCol}>
            <div style={styles.colHeader}>
              <span>SAVED PROJECTS ({filteredProjects.length})</span>
            </div>

            <div style={styles.projectScrollList}>
              {filteredProjects.length === 0 ? (
                <div style={styles.emptyList}>
                  <HardDrive size={24} color="#484f58" style={{ marginBottom: 8 }} />
                  <div>No projects found matching search.</div>
                </div>
              ) : (
                filteredProjects.map(p => {
                  const isSelected = p.id === selectedProjectId;
                  const isActive = p.id === activeProjectId;

                  return (
                    <div
                      key={p.id}
                      style={{
                        ...styles.projectItem,
                        backgroundColor: isSelected ? 'rgba(88, 166, 255, 0.15)' : 'transparent',
                        borderColor: isSelected ? '#58a6ff' : 'var(--border-subtle)'
                      }}
                      onClick={() => setSelectedProjectId(p.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                        <Folder size={18} color={isSelected ? '#58a6ff' : '#8b949e'} style={{ flexShrink: 0 }} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ 
                              fontSize: '13px', 
                              fontWeight: 600, 
                              color: isSelected ? '#58a6ff' : '#f0f6fc',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}>
                              {p.name}
                            </span>
                            {isActive && (
                              <span style={styles.activePill}>CURRENT</span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2, fontSize: '11px', color: '#8b949e' }}>
                            <span>{p.target}</span>
                            <span>•</span>
                            <span style={{ textTransform: 'uppercase', color: '#7ee787' }}>
                              {p.framework || 'mbed'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <button
                          style={styles.deleteItemBtn}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteProject(p);
                          }}
                          title={`Delete ${p.name}`}
                        >
                          <Trash2 size={13} color="#f85149" />
                        </button>
                        <ChevronRight size={14} color={isSelected ? '#58a6ff' : '#484f58'} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Project Inspection & File Directory Tree */}
          <div style={styles.projectDetailsCol}>
            {selectedProjMeta ? (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                {/* Project Metadata Card */}
                <div style={styles.detailsMetaCard}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={styles.detailsProjectName}>{selectedProjMeta.name}</div>
                      <div style={styles.detailsLocation}>
                        <HardDrive size={12} color="#8b949e" style={{ marginRight: 4 }} />
                        <span>projects/{selectedProjMeta.id}</span>
                        <button 
                          style={styles.copyBtn} 
                          onClick={() => handleCopyPath(selectedProjMeta.id)}
                          title="Copy project location path"
                        >
                          {copiedId ? <Check size={11} color="#7ee787" /> : <Copy size={11} />}
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        style={styles.deleteFullBtn}
                        onClick={() => onDeleteProject(selectedProjMeta)}
                      >
                        <Trash2 size={13} style={{ marginRight: 4 }} /> Delete
                      </button>
                      <button
                        style={styles.openFullBtn}
                        onClick={handleOpenSelected}
                      >
                        <ExternalLink size={13} style={{ marginRight: 4 }} /> Open Project
                      </button>
                    </div>
                  </div>

                  {/* Chips */}
                  <div style={styles.metaChipsRow}>
                    <div style={styles.metaChip}>
                      <Cpu size={12} color="#58a6ff" />
                      <span>Target: <strong>{selectedProjMeta.target}</strong></span>
                    </div>
                    <div style={styles.metaChip}>
                      <Layers size={12} color="#bc8cff" />
                      <span>Framework: <strong style={{ textTransform: 'uppercase' }}>{selectedProjMeta.framework || 'Mbed-CE'}</strong></span>
                    </div>
                    <div style={styles.metaChip}>
                      <Clock size={12} color="#7ee787" />
                      <span>Build: <strong>{selectedProjMeta.buildType || 'Develop'}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Directory Files Header */}
                <div style={styles.colHeader}>
                  <span>PROJECT DIRECTORY FILES &amp; STRUCTURE</span>
                </div>

                {/* File Tree View */}
                <div style={styles.fileTreeScroll}>
                  {isLoadingFiles ? (
                    <div style={styles.loadingFiles}>
                      Loading directory files...
                    </div>
                  ) : selectedProjectDetails?.files && selectedProjectDetails.files.length > 0 ? (
                    renderFileTree(selectedProjectDetails.files)
                  ) : (
                    <div style={styles.emptyFiles}>
                      No source files found in this project folder.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div style={styles.noSelection}>
                Select a project from the left list to view directory files
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div style={styles.footer}>
          <div style={{ fontSize: '11.5px', color: '#8b949e' }}>
            Location: <code style={styles.codeText}>./projects/</code>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={styles.cancelBtn} onClick={onClose}>
              Close
            </button>
            <button 
              style={styles.openPrimaryBtn} 
              onClick={handleOpenSelected}
              disabled={!selectedProjectId}
            >
              <FolderOpen size={14} style={{ marginRight: 6 }} /> Open in EmbedXLab IDE
            </button>
          </div>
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
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    backdropFilter: 'blur(4px)',
    padding: 20
  },
  modal: {
    width: '900px',
    maxWidth: '96vw',
    height: '620px',
    maxHeight: '90vh',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 20px 48px rgba(0, 0, 0, 0.6)'
  },
  header: {
    padding: '16px 20px',
    borderBottom: '1px solid #30363d',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#161b22'
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: '8px',
    backgroundColor: 'rgba(88, 166, 255, 0.12)',
    border: '1px solid rgba(88, 166, 255, 0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: '15px',
    fontWeight: 600,
    color: '#f0f6fc'
  },
  subtitle: {
    fontSize: '12px',
    color: '#8b949e',
    marginTop: 2
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 6,
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  toolbar: {
    padding: '12px 20px',
    borderBottom: '1px solid #21262d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: '#0d1117'
  },
  searchWrapper: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '6px 12px'
  },
  searchInput: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: '#f0f6fc',
    fontSize: '12.5px'
  },
  newProjectBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#238636',
    border: '1px solid rgba(240, 246, 252, 0.1)',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: 600,
    padding: '7px 14px',
    cursor: 'pointer'
  },
  contentSplit: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden'
  },
  projectListCol: {
    width: '42%',
    borderRight: '1px solid #21262d',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#0d1117'
  },
  colHeader: {
    padding: '8px 16px',
    fontSize: '10.5px',
    fontWeight: 700,
    letterSpacing: '0.5px',
    color: '#8b949e',
    backgroundColor: '#161b22',
    borderBottom: '1px solid #21262d'
  },
  projectScrollList: {
    flex: 1,
    overflowY: 'auto',
    padding: '8px'
  },
  projectItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid transparent',
    marginBottom: '4px',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  activePill: {
    fontSize: '9.5px',
    fontWeight: 700,
    padding: '1px 5px',
    borderRadius: '4px',
    backgroundColor: 'rgba(63, 185, 80, 0.15)',
    color: '#3fb950',
    border: '1px solid rgba(63, 185, 80, 0.3)'
  },
  deleteItemBtn: {
    background: 'none',
    border: 'none',
    padding: '4px',
    borderRadius: '4px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.7
  },
  projectDetailsCol: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#090d13',
    overflow: 'hidden'
  },
  detailsMetaCard: {
    padding: '16px',
    backgroundColor: '#161b22',
    borderBottom: '1px solid #21262d'
  },
  detailsProjectName: {
    fontSize: '16px',
    fontWeight: 600,
    color: '#f0f6fc'
  },
  detailsLocation: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '11.5px',
    color: '#8b949e',
    marginTop: 4
  },
  copyBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#8b949e',
    marginLeft: 6,
    display: 'inline-flex',
    alignItems: 'center',
    padding: 2
  },
  metaChipsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12
  },
  metaChip: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '4px 10px',
    fontSize: '11.5px',
    color: '#c9d1d9'
  },
  deleteFullBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'rgba(248, 81, 73, 0.1)',
    border: '1px solid rgba(248, 81, 73, 0.3)',
    borderRadius: '6px',
    color: '#f85149',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '5px 10px',
    cursor: 'pointer'
  },
  openFullBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#238636',
    border: '1px solid rgba(240, 246, 252, 0.1)',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '5px 12px',
    cursor: 'pointer'
  },
  fileTreeScroll: {
    flex: 1,
    overflowY: 'auto',
    padding: '12px 16px'
  },
  fileNodeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '4px 6px',
    borderRadius: '4px',
    margin: '1px 0'
  },
  loadingFiles: {
    padding: '24px',
    textAlign: 'center',
    fontSize: '12px',
    color: '#8b949e'
  },
  emptyFiles: {
    padding: '24px',
    textAlign: 'center',
    fontSize: '12px',
    color: '#8b949e'
  },
  emptyList: {
    padding: '40px 16px',
    textAlign: 'center',
    fontSize: '12px',
    color: '#8b949e'
  },
  noSelection: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    fontSize: '13px',
    color: '#8b949e'
  },
  footer: {
    padding: '12px 20px',
    borderTop: '1px solid #30363d',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#161b22'
  },
  codeText: {
    color: '#79c0ff',
    backgroundColor: '#0d1117',
    padding: '2px 6px',
    borderRadius: '4px'
  },
  cancelBtn: {
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    borderRadius: '6px',
    color: '#c9d1d9',
    fontSize: '12px',
    fontWeight: 600,
    padding: '7px 14px',
    cursor: 'pointer'
  },
  openPrimaryBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#1f6feb',
    border: '1px solid rgba(240, 246, 252, 0.1)',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: 600,
    padding: '7px 16px',
    cursor: 'pointer'
  }
};
