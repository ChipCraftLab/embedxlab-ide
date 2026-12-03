import React, { useState, useEffect } from 'react';
import { 
  FileCode, FileJson, Folder, FolderOpen, FileText, ChevronRight, ChevronDown, 
  FilePlus, FolderPlus, RefreshCw, Trash2, Edit2, Check, X, Search, 
  Layers, Terminal, Cpu, BookOpen, Sparkles, ExternalLink, ShieldCheck 
} from 'lucide-react';
import { ProjectFile, IncludeNode } from '../types';
import { fetchProjectIncludes, fetchIncludeFileContent } from '../api';
import { DeleteConfirmModal } from './Modals/DeleteConfirmModal';

interface ProjectTreeProps {
  projectId?: string;
  projectName?: string;
  framework?: string;
  target?: string;
  files: ProjectFile[];
  activeFile: string | null;
  onSelectFile: (filePath: string) => void;
  onSelectIncludeFile?: (includePath: string, fileName: string) => void;
  onCreateFile: (filePath: string) => void;
  onCreateFolder: (folderPath: string) => void;
  onDeletePath: (path: string) => void;
  onRenamePath: (oldPath: string, newPath: string) => void;
  onRefresh: () => void;
}

export const ProjectTree: React.FC<ProjectTreeProps> = ({
  projectId,
  projectName,
  framework,
  target,
  files,
  activeFile,
  onSelectFile,
  onSelectIncludeFile,
  onCreateFile,
  onCreateFolder,
  onDeletePath,
  onRenamePath,
  onRefresh
}) => {
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newPathInput, setNewPathInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [includeTree, setIncludeTree] = useState<IncludeNode[]>([]);
  const [isIncludesOpen, setIsIncludesOpen] = useState(true);
  const [isProjectRootOpen, setIsProjectRootOpen] = useState(true);
  const [loadingIncludes, setLoadingIncludes] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ path: string; isDir: boolean } | null>(null);

  useEffect(() => {
    if (!projectId) return;
    async function loadIncludes() {
      setLoadingIncludes(true);
      try {
        const data = await fetchProjectIncludes(projectId!);
        setIncludeTree(data);
      } catch (err) {
        console.error('Failed to load project includes:', err);
      } finally {
        setLoadingIncludes(false);
      }
    }
    loadIncludes();
  }, [projectId, framework, target]);

  const handleStartCreateFile = () => {
    setIsCreatingFolder(false);
    setIsCreatingFile(true);
    setNewPathInput('');
  };

  const handleStartCreateFolder = () => {
    setIsCreatingFile(false);
    setIsCreatingFolder(true);
    setNewPathInput('');
  };

  const handleSubmitNew = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = newPathInput.trim();
    if (!clean) {
      setIsCreatingFile(false);
      setIsCreatingFolder(false);
      return;
    }

    if (isCreatingFile) {
      onCreateFile(clean);
    } else if (isCreatingFolder) {
      onCreateFolder(clean);
    }

    setIsCreatingFile(false);
    setIsCreatingFolder(false);
    setNewPathInput('');
  };

  const handleCancelNew = () => {
    setIsCreatingFile(false);
    setIsCreatingFolder(false);
    setNewPathInput('');
  };

  // Filter project files based on search query
  const filterNodes = (nodes: ProjectFile[]): ProjectFile[] => {
    if (!searchQuery.trim()) return nodes;
    const query = searchQuery.toLowerCase();

    return nodes.reduce<ProjectFile[]>((acc, node) => {
      if (node.isDir) {
        const filteredChildren = node.children ? filterNodes(node.children) : [];
        if (node.name.toLowerCase().includes(query) || filteredChildren.length > 0) {
          acc.push({ ...node, children: filteredChildren });
        }
      } else if (node.name.toLowerCase().includes(query) || node.path.toLowerCase().includes(query)) {
        acc.push(node);
      }
      return acc;
    }, []);
  };

  const filteredFiles = filterNodes(files);

  return (
    <div style={styles.container}>
      {/* Header Bar */}
      <div style={styles.header}>
        <span style={styles.headerTitle}>PROJECT EXPLORER</span>
        <div style={styles.headerActions}>
          <button onClick={handleStartCreateFile} style={styles.actionBtn} title="New File">
            <FilePlus size={14} color="var(--text-secondary)" />
          </button>
          <button onClick={handleStartCreateFolder} style={styles.actionBtn} title="New Folder">
            <FolderPlus size={14} color="var(--text-secondary)" />
          </button>
          <button onClick={onRefresh} style={styles.actionBtn} title="Refresh Explorer">
            <RefreshCw size={13} color="var(--text-secondary)" />
          </button>
        </div>
      </div>

      {/* Quick Search Filter */}
      <div style={styles.searchBox}>
        <Search size={12} color="#8b949e" style={{ marginRight: 6 }} />
        <input
          type="text"
          placeholder="Filter files (e.g. main.cpp, .h)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={styles.searchInput}
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} style={styles.clearSearchBtn}>
            <X size={11} color="#8b949e" />
          </button>
        )}
      </div>

      {/* Inline New File / Folder Input Form */}
      {(isCreatingFile || isCreatingFolder) && (
        <form onSubmit={handleSubmitNew} style={styles.inlineCreateForm}>
          <span style={{ display: 'flex', alignItems: 'center', marginRight: 4 }}>
            {isCreatingFile ? <FileCode size={14} color="#79c0ff" /> : <Folder size={14} color="#58a6ff" />}
          </span>
          <input
            type="text"
            autoFocus
            placeholder={isCreatingFile ? "filename.cpp / header.h" : "folder_name"}
            value={newPathInput}
            onChange={(e) => setNewPathInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') handleCancelNew();
            }}
            style={styles.inlineInput}
          />
          <button type="submit" style={styles.smallIconBtn} title="Confirm">
            <Check size={12} color="#3fb950" />
          </button>
          <button type="button" onClick={handleCancelNew} style={styles.smallIconBtn} title="Cancel">
            <X size={12} color="#f85149" />
          </button>
        </form>
      )}

      {/* Main Tree List */}
      <div style={styles.treeList}>
        {/* 1. Project Root Directory Branch */}
        <div
          onClick={() => setIsProjectRootOpen(!isProjectRootOpen)}
          style={styles.sectionHeaderRow}
        >
          <span style={{ display: 'flex', alignItems: 'center', marginRight: 4 }}>
            {isProjectRootOpen ? <ChevronDown size={13} color="#8b949e" /> : <ChevronRight size={13} color="#8b949e" />}
          </span>
          <FolderOpen size={14} color="#58a6ff" style={{ marginRight: 6 }} />
          <span style={styles.sectionTitle}>{projectName || 'Active Project'}</span>
        </div>

        {isProjectRootOpen && (
          <div style={{ paddingLeft: '4px' }}>
            {filteredFiles.length === 0 && includeTree.length === 0 ? (
              <div style={styles.emptyState}>No files in project</div>
            ) : (
              <>
                {/* 1. Project Source & Header Files */}
                {filteredFiles.map((file) => (
                  <FileTreeNode
                    key={file.path}
                    node={file}
                    activeFile={activeFile}
                    onSelectFile={onSelectFile}
                    onRequestDelete={(path, isDir) => setDeleteTarget({ path, isDir })}
                    onRenamePath={onRenamePath}
                    depth={1}
                  />
                ))}

                {/* 2. Framework Core & Standard Libraries (Directly inside Project Explorer) */}
                {includeTree.map((node) => (
                  <IncludeTreeNode
                    key={node.path}
                    node={node}
                    activeFile={activeFile}
                    onSelectInclude={onSelectIncludeFile}
                    depth={1}
                  />
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Confirmation Modal for File / Folder Deletion */}
      <DeleteConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeletePath(deleteTarget.path);
            setDeleteTarget(null);
          }
        }}
        itemPath={deleteTarget?.path || ''}
        isDir={deleteTarget?.isDir || false}
      />
    </div>
  );
};

interface FileTreeNodeProps {
  node: ProjectFile;
  activeFile: string | null;
  onSelectFile: (filePath: string) => void;
  onRequestDelete: (path: string, isDir: boolean) => void;
  onRenamePath: (oldPath: string, newPath: string) => void;
  depth: number;
}

const FileTreeNode: React.FC<FileTreeNodeProps> = ({
  node,
  activeFile,
  onSelectFile,
  onRequestDelete,
  onRenamePath,
  depth
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameInput, setRenameInput] = useState(node.name);

  const isActive = activeFile === node.path;

  const handleClick = () => {
    if (isRenaming) return;
    if (node.isDir) {
      setIsOpen(!isOpen);
    } else {
      onSelectFile(node.path);
    }
  };

  const handleStartRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRenaming(true);
    setRenameInput(node.name);
  };

  const handleConfirmRename = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = renameInput.trim();
    if (clean && clean !== node.name) {
      const parentDir = node.path.includes('/') ? node.path.substring(0, node.path.lastIndexOf('/')) : '';
      const newPath = parentDir ? `${parentDir}/${clean}` : clean;
      onRenamePath(node.path, newPath);
    }
    setIsRenaming(false);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRequestDelete(node.path, node.isDir);
  };

  const getFileIcon = (name: string, isDir: boolean, open: boolean) => {
    if (isDir) {
      return open ? <FolderOpen size={14} color="#58a6ff" /> : <Folder size={14} color="#58a6ff" />;
    }
    const lower = name.toLowerCase();
    if (lower.endsWith('.cpp') || lower.endsWith('.cc') || lower.endsWith('.cxx')) {
      return <FileCode size={14} color="#58a6ff" />;
    }
    if (lower.endsWith('.c')) {
      return <FileCode size={14} color="#79c0ff" />;
    }
    if (lower.endsWith('.h') || lower.endsWith('.hpp')) {
      return <FileCode size={14} color="#d2a8ff" />;
    }
    if (lower.endsWith('.s') || lower.endsWith('.asm')) {
      return <Terminal size={14} color="#f0883e" />;
    }
    if (lower.endsWith('.ld') || lower.endsWith('.scatter')) {
      return <Layers size={14} color="#d29922" />;
    }
    if (lower === 'cmakelists.txt' || lower.endsWith('.cmake')) {
      return <FileCode size={14} color="#7ee787" />;
    }
    if (lower.endsWith('.json') || lower.endsWith('.json5')) {
      return <FileJson size={14} color="#d29922" />;
    }
    return <FileText size={14} color="#8b949e" />;
  };

  return (
    <div>
      <div
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          ...styles.nodeRow,
          paddingLeft: `${8 + depth * 12}px`,
          backgroundColor: isActive ? 'rgba(88, 166, 255, 0.15)' : isHovered ? 'var(--bg-hover)' : 'transparent',
          color: isActive ? 'var(--color-accent)' : 'var(--text-primary)',
          fontWeight: isActive ? 600 : 400
        }}
      >
        {node.isDir && (
          <span style={{ marginRight: 4, display: 'flex', alignItems: 'center' }}>
            {isOpen ? <ChevronDown size={13} color="#8b949e" /> : <ChevronRight size={13} color="#8b949e" />}
          </span>
        )}
        <span style={{ marginRight: 6, display: 'flex', alignItems: 'center' }}>
          {getFileIcon(node.name, node.isDir, isOpen)}
        </span>

        {isRenaming ? (
          <form onSubmit={handleConfirmRename} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
            <input
              type="text"
              autoFocus
              value={renameInput}
              onChange={(e) => setRenameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setIsRenaming(false);
              }}
              onBlur={() => handleConfirmRename()}
              style={styles.renameInput}
            />
          </form>
        ) : (
          <span style={styles.fileName}>{node.name}</span>
        )}

        {/* Hover Actions */}
        {isHovered && !isRenaming && (
          <div style={styles.hoverActions}>
            <button onClick={handleStartRename} style={styles.rowBtn} title="Rename">
              <Edit2 size={11} color="#8b949e" />
            </button>
            <button onClick={handleDelete} style={styles.rowBtn} title="Delete">
              <Trash2 size={11} color="#f85149" />
            </button>
          </div>
        )}
      </div>

      {node.isDir && isOpen && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeNode
              key={child.path}
              node={child}
              activeFile={activeFile}
              onSelectFile={onSelectFile}
              onRequestDelete={onRequestDelete}
              onRenamePath={onRenamePath}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface IncludeTreeNodeProps {
  node: IncludeNode;
  activeFile: string | null;
  onSelectInclude?: (includePath: string, fileName: string) => void;
  depth: number;
}

const IncludeTreeNode: React.FC<IncludeTreeNodeProps> = ({
  node,
  activeFile,
  onSelectInclude,
  depth
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const isActive = activeFile === node.path;

  const handleClick = () => {
    if (node.isDir) {
      setIsOpen(!isOpen);
    } else if (onSelectInclude) {
      onSelectInclude(node.path, node.name);
    }
  };

  const getCategoryIcon = (cat?: string, isDir?: boolean, open?: boolean) => {
    if (isDir) {
      if (cat === 'cmsis') return <Cpu size={13} color="#7ee787" />;
      if (cat === 'mbed') return <Layers size={13} color="#58a6ff" />;
      if (cat === 'target') return <Terminal size={13} color="#d29922" />;
      return open ? <FolderOpen size={13} color="#bc8cff" /> : <Folder size={13} color="#bc8cff" />;
    }
    if (cat === 'cmsis') return <FileCode size={13} color="#7ee787" />;
    if (cat === 'target') return <FileCode size={13} color="#d29922" />;
    return <FileCode size={13} color="#d2a8ff" />;
  };

  return (
    <div>
      <div
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        title={node.description || node.path}
        style={{
          ...styles.nodeRow,
          paddingLeft: `${8 + depth * 12}px`,
          backgroundColor: isActive ? 'rgba(88, 166, 255, 0.15)' : isHovered ? 'var(--bg-hover)' : 'transparent',
          color: isActive ? 'var(--color-accent)' : 'var(--text-secondary)',
          fontSize: '11.5px'
        }}
      >
        {node.isDir && (
          <span style={{ marginRight: 4, display: 'flex', alignItems: 'center' }}>
            {isOpen ? <ChevronDown size={12} color="var(--text-secondary)" /> : <ChevronRight size={12} color="var(--text-secondary)" />}
          </span>
        )}
        <span style={{ marginRight: 6, display: 'flex', alignItems: 'center' }}>
          {getCategoryIcon(node.category, node.isDir, isOpen)}
        </span>

        <span style={{ ...styles.fileName, color: isActive ? 'var(--color-accent)' : node.isDir ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
          {node.name}
        </span>

        {!node.isDir && (
          <span style={styles.readOnlyBadge}>RO</span>
        )}
      </div>

      {node.isDir && isOpen && node.children && (
        <div>
          {node.children.map((child) => (
            <IncludeTreeNode
              key={child.path}
              node={child}
              activeFile={activeFile}
              onSelectInclude={onSelectInclude}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    userSelect: 'none',
    overflow: 'hidden'
  },
  header: {
    height: '34px',
    padding: '0 10px',
    borderBottom: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'var(--bg-surface)'
  },
  headerTitle: {
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--text-secondary)',
    letterSpacing: '0.5px'
  },
  headerActions: {
    display: 'flex',
    gap: '2px'
  },
  actionBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    color: 'var(--text-secondary)'
  },
  searchBox: {
    padding: '6px 10px',
    borderBottom: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'var(--bg-app)'
  },
  searchInput: {
    flex: 1,
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--text-primary)',
    fontSize: '11px',
    outline: 'none'
  },
  clearSearchBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '2px',
    display: 'flex',
    alignItems: 'center'
  },
  inlineCreateForm: {
    display: 'flex',
    alignItems: 'center',
    padding: '6px 10px',
    borderBottom: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-surface)'
  },
  inlineInput: {
    flex: 1,
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--color-accent)',
    borderRadius: '3px',
    color: 'var(--text-primary)',
    fontSize: '12px',
    padding: '2px 6px',
    outline: 'none'
  },
  smallIconBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '2px 4px',
    display: 'flex',
    alignItems: 'center'
  },
  treeList: {
    flex: 1,
    overflowY: 'auto',
    padding: '6px 0'
  },
  sectionHeaderRow: {
    display: 'flex',
    alignItems: 'center',
    padding: '4px 8px',
    cursor: 'pointer',
    borderRadius: '4px',
    margin: '0 4px',
    transition: 'background-color 0.1s ease'
  },
  sectionTitle: {
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
    flex: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  includeCountBadge: {
    fontSize: '9.5px',
    fontWeight: 700,
    color: '#bc8cff',
    backgroundColor: 'rgba(188, 140, 255, 0.15)',
    padding: '1px 5px',
    borderRadius: '8px'
  },
  nodeRow: {
    display: 'flex',
    alignItems: 'center',
    padding: '4px 6px',
    cursor: 'pointer',
    borderRadius: '4px',
    margin: '1px 4px',
    fontSize: '12.5px',
    position: 'relative'
  },
  fileName: {
    flex: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  renameInput: {
    flex: 1,
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--color-accent)',
    borderRadius: '3px',
    color: 'var(--text-primary)',
    fontSize: '12px',
    padding: '1px 4px',
    outline: 'none'
  },
  hoverActions: {
    display: 'flex',
    gap: '2px',
    marginLeft: 'auto'
  },
  rowBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '2px',
    borderRadius: '3px',
    display: 'flex',
    alignItems: 'center'
  },
  readOnlyBadge: {
    fontSize: '8.5px',
    fontWeight: 700,
    color: 'var(--text-secondary)',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    padding: '1px 4px',
    borderRadius: '3px',
    marginLeft: '6px'
  },
  emptyState: {
    padding: '8px 16px',
    fontSize: '11px',
    color: 'var(--text-secondary)',
    fontStyle: 'italic'
  }
};
