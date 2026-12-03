import React, { useState, useEffect } from 'react';
import { 
  GitBranch, GitCommit, GitPullRequest, GitMerge, ArrowUp, ArrowDown, 
  Plus, Minus, RefreshCw, FileCode, CheckCircle2, AlertCircle, 
  ExternalLink, Github, Eye, EyeOff, Layers, Sparkles 
} from 'lucide-react';
import { GitRepoStatus, GitFileStatus } from '../types';
import { 
  fetchGitStatus, initGitRepo, stageGitFiles, unstageGitFiles, 
  commitGit, fetchGitDiff, pushGit, pullGit 
} from '../api';

interface GitControlDrawerProps {
  projectId: string;
  projectName?: string;
  onOpenGitHubModal?: () => void;
}

export const GitControlDrawer: React.FC<GitControlDrawerProps> = ({
  projectId,
  projectName,
  onOpenGitHubModal
}) => {
  const [status, setStatus] = useState<GitRepoStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [commitMsg, setCommitMsg] = useState<string>('');
  const [isCommitting, setIsCommitting] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string>('');
  const [diffContent, setDiffContent] = useState<{ file: string; diff: string; staged: boolean } | null>(null);

  useEffect(() => {
    loadStatus();
  }, [projectId]);

  const loadStatus = async () => {
    try {
      setLoading(true);
      const res = await fetchGitStatus(projectId);
      setStatus(res);
    } catch (err) {
      console.error('Failed to load git status:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInitRepo = async () => {
    try {
      setLoading(true);
      await initGitRepo(projectId);
      await loadStatus();
      setActionNotice('Git repository initialized on branch main.');
      setTimeout(() => setActionNotice(''), 3500);
    } catch (err: any) {
      setActionNotice(`Init failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleStageFile = async (filePath: string) => {
    try {
      await stageGitFiles(projectId, [filePath]);
      await loadStatus();
    } catch (err: any) {
      setActionNotice(`Stage error: ${err.message}`);
    }
  };

  const handleStageAll = async () => {
    try {
      await stageGitFiles(projectId, []);
      await loadStatus();
    } catch (err: any) {
      setActionNotice(`Stage all error: ${err.message}`);
    }
  };

  const handleUnstageFile = async (filePath: string) => {
    try {
      await unstageGitFiles(projectId, [filePath]);
      await loadStatus();
    } catch (err: any) {
      setActionNotice(`Unstage error: ${err.message}`);
    }
  };

  const handleCommit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitMsg.trim() || isCommitting) return;

    setIsCommitting(true);
    try {
      const res = await commitGit(projectId, commitMsg.trim());
      if (res.success) {
        setCommitMsg('');
        setActionNotice('Commit created successfully!');
        setDiffContent(null);
        await loadStatus();
      } else {
        setActionNotice(`Commit failed: ${res.message}`);
      }
    } catch (err: any) {
      setActionNotice(`Commit error: ${err.message}`);
    } finally {
      setIsCommitting(false);
      setTimeout(() => setActionNotice(''), 3500);
    }
  };

  const handleViewDiff = async (filePath: string, staged: boolean) => {
    if (diffContent?.file === filePath && diffContent.staged === staged) {
      setDiffContent(null);
      return;
    }
    try {
      const diff = await fetchGitDiff(projectId, filePath, staged);
      setDiffContent({ file: filePath, diff, staged });
    } catch (err: any) {
      console.error('Failed to load diff:', err);
    }
  };

  const handlePush = async () => {
    setIsSyncing(true);
    try {
      const res = await pushGit(projectId);
      setActionNotice(res.success ? 'Pushed commits to remote repository!' : `Push failed: ${res.message}`);
      await loadStatus();
    } catch (err: any) {
      setActionNotice(`Push error: ${err.message}`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setActionNotice(''), 3500);
    }
  };

  const handlePull = async () => {
    setIsSyncing(true);
    try {
      const res = await pullGit(projectId);
      setActionNotice(res.success ? 'Pulled latest commits from remote!' : `Pull failed: ${res.message}`);
      await loadStatus();
    } catch (err: any) {
      setActionNotice(`Pull error: ${err.message}`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setActionNotice(''), 3500);
    }
  };

  if (loading && !status) {
    return <div style={styles.emptyContainer}>Loading Git source control status...</div>;
  }

  if (!status?.isRepo) {
    return (
      <div style={styles.emptyContainer}>
        <GitBranch size={32} color="#8b949e" style={{ marginBottom: 10 }} />
        <h4 style={{ margin: '0 0 6px 0', color: '#f0f6fc', fontSize: '13.5px' }}>
          No Git Repository Initialized
        </h4>
        <p style={{ margin: '0 0 14px 0', color: '#8b949e', fontSize: '12px', textAlign: 'center', maxWidth: '400px' }}>
          Initialize a local Git repository to track firmware changes, create versioned commits, and sync with GitHub.
        </p>
        <button onClick={handleInitRepo} style={styles.initBtn}>
          <GitBranch size={13} style={{ marginRight: 6 }} /> Initialize Git Repository
        </button>
      </div>
    );
  }

  const stagedFiles = status.files.filter((f) => f.isStaged);
  const unstagedFiles = status.files.filter((f) => !f.isStaged);

  return (
    <div style={styles.container}>
      {/* Top Source Control Status Header */}
      <div style={styles.toolbar}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={styles.branchPill}>
            <GitBranch size={12} color="#58a6ff" />
            <span style={{ color: '#f0f6fc', fontWeight: 600 }}>{status.branch}</span>
          </div>

          {status.ahead > 0 && (
            <span style={styles.aheadBadge}>
              <ArrowUp size={11} /> {status.ahead}
            </span>
          )}
          {status.behind > 0 && (
            <span style={styles.behindBadge}>
              <ArrowDown size={11} /> {status.behind}
            </span>
          )}

          {status.remoteUrl && (
            <a
              href={status.remoteUrl.replace(/\.git$/, '')}
              target="_blank"
              rel="noreferrer"
              style={styles.remoteLink}
              title={status.remoteUrl}
            >
              <Github size={12} style={{ marginRight: 4 }} />
              <span>{status.remoteUrl.split('/').slice(-2).join('/')}</span>
              <ExternalLink size={10} style={{ marginLeft: 3 }} />
            </a>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={handlePull}
            disabled={isSyncing}
            style={styles.toolBtn}
            title="Pull latest changes from remote"
          >
            <ArrowDown size={12} /> Pull
          </button>
          <button
            onClick={handlePush}
            disabled={isSyncing}
            style={styles.toolBtn}
            title="Push commits to remote"
          >
            <ArrowUp size={12} /> Push
          </button>

          {!status.remoteUrl && onOpenGitHubModal && (
            <button
              onClick={onOpenGitHubModal}
              style={{ ...styles.toolBtn, backgroundColor: 'rgba(88, 166, 255, 0.15)', borderColor: '#58a6ff', color: '#58a6ff' }}
            >
              <Github size={12} /> Publish to GitHub
            </button>
          )}

          <button onClick={loadStatus} style={styles.iconBtn} title="Refresh Git Status">
            <RefreshCw size={12} />
          </button>
        </div>
      </div>

      {actionNotice && <div style={styles.actionNotice}>{actionNotice}</div>}

      {/* Main Content: Split between Changes List & Diff Viewer */}
      <div style={styles.contentSplit}>
        {/* Left: Commit Box & File Changes Trees */}
        <div style={styles.leftPane}>
          {/* Commit Message Box */}
          <form onSubmit={handleCommit} style={styles.commitForm}>
            <textarea
              placeholder="Commit message (e.g. Add ADC sampling driver)..."
              value={commitMsg}
              onChange={(e) => setCommitMsg(e.target.value)}
              rows={2}
              style={styles.commitInput}
            />
            <button
              type="submit"
              disabled={!commitMsg.trim() || stagedFiles.length === 0 || isCommitting}
              style={{
                ...styles.commitBtn,
                opacity: !commitMsg.trim() || stagedFiles.length === 0 || isCommitting ? 0.5 : 1
              }}
            >
              <GitCommit size={13} style={{ marginRight: 6 }} />
              {isCommitting ? 'Committing...' : `Commit (${stagedFiles.length} staged)`}
            </button>
          </form>

          {/* Staged Changes Section */}
          <div style={styles.sectionHeader}>
            <span style={styles.sectionTitle}>
              STAGED CHANGES ({stagedFiles.length})
            </span>
          </div>

          <div style={styles.fileList}>
            {stagedFiles.length === 0 ? (
              <div style={styles.emptyFiles}>No changes staged. Stage files below to commit.</div>
            ) : (
              stagedFiles.map((file) => (
                <div key={file.path} style={styles.fileRow}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, overflow: 'hidden' }}>
                    <span style={styles.statusBadgeStaged}>{file.indexStatus}</span>
                    <span style={styles.fileName}>{file.path}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      onClick={() => handleViewDiff(file.path, true)}
                      style={styles.miniBtn}
                      title="View Staged Diff"
                    >
                      <Eye size={11} />
                    </button>
                    <button
                      onClick={() => handleUnstageFile(file.path)}
                      style={styles.miniBtn}
                      title="Unstage file"
                    >
                      <Minus size={11} color="#d29922" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Unstaged / Modified Changes Section */}
          <div style={{ ...styles.sectionHeader, marginTop: 8 }}>
            <span style={styles.sectionTitle}>
              CHANGES ({unstagedFiles.length})
            </span>
            {unstagedFiles.length > 0 && (
              <button onClick={handleStageAll} style={styles.stageAllBtn} title="Stage All Changes">
                <Plus size={11} style={{ marginRight: 2 }} /> Stage All
              </button>
            )}
          </div>

          <div style={styles.fileList}>
            {unstagedFiles.length === 0 ? (
              <div style={styles.emptyFiles}>Working tree clean. No modified files.</div>
            ) : (
              unstagedFiles.map((file) => (
                <div key={file.path} style={styles.fileRow}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, overflow: 'hidden' }}>
                    <span style={file.indexStatus === '?' ? styles.statusBadgeUntracked : styles.statusBadgeModified}>
                      {file.indexStatus === '?' ? '?' : file.workingTreeStatus || 'M'}
                    </span>
                    <span style={styles.fileName}>{file.path}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      onClick={() => handleViewDiff(file.path, false)}
                      style={styles.miniBtn}
                      title="View Working Tree Diff"
                    >
                      <Eye size={11} />
                    </button>
                    <button
                      onClick={() => handleStageFile(file.path)}
                      style={styles.miniBtn}
                      title="Stage file"
                    >
                      <Plus size={11} color="#3fb950" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: In-Place Unified Diff Viewer */}
        <div style={styles.rightPane}>
          <div style={styles.diffHeader}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
              {diffContent ? `DIFF: ${diffContent.file} (${diffContent.staged ? 'Staged' : 'Working Tree'})` : 'DIFF VIEWER'}
            </span>
            {diffContent && (
              <button onClick={() => setDiffContent(null)} style={styles.iconBtn}>
                <EyeOff size={12} />
              </button>
            )}
          </div>

          <div style={styles.diffBody}>
            {!diffContent ? (
              <div style={styles.emptyDiffNotice}>
                Click the eye icon next to any modified file to view unified line diffs.
              </div>
            ) : !diffContent.diff ? (
              <div style={styles.emptyDiffNotice}>No textual changes (binary or empty file).</div>
            ) : (
              <pre style={styles.diffCode}>
                {diffContent.diff.split('\n').map((line, idx) => {
                  let color = 'var(--text-primary)';
                  let bg = 'transparent';
                  if (line.startsWith('+') && !line.startsWith('+++')) {
                    color = '#2da44e';
                    bg = 'rgba(45, 164, 78, 0.15)';
                  } else if (line.startsWith('-') && !line.startsWith('---')) {
                    color = '#cf222e';
                    bg = 'rgba(207, 34, 46, 0.15)';
                  } else if (line.startsWith('@@')) {
                    color = 'var(--color-accent)';
                    bg = 'rgba(88, 166, 255, 0.1)';
                  }
                  return (
                    <div key={idx} style={{ color, backgroundColor: bg, padding: '1px 8px' }}>
                      {line || ' '}
                    </div>
                  );
                })}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    backgroundColor: 'var(--bg-app)'
  },
  toolbar: {
    padding: '6px 14px',
    backgroundColor: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px'
  },
  branchPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '11.5px',
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-primary)',
    borderRadius: '4px',
    padding: '2px 8px'
  },
  aheadBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
    fontSize: '10.5px',
    color: '#3fb950',
    backgroundColor: 'rgba(63, 185, 80, 0.15)',
    border: '1px solid rgba(63, 185, 80, 0.3)',
    borderRadius: '3px',
    padding: '1px 5px'
  },
  behindBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
    fontSize: '10.5px',
    color: '#d29922',
    backgroundColor: 'rgba(210, 153, 34, 0.15)',
    border: '1px solid rgba(210, 153, 34, 0.3)',
    borderRadius: '3px',
    padding: '1px 5px'
  },
  remoteLink: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '11px',
    color: 'var(--color-accent)',
    textDecoration: 'none'
  },
  toolBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: 'var(--bg-surface-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '11px',
    fontWeight: 600,
    padding: '3px 8px',
    cursor: 'pointer'
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-secondary)',
    padding: '3px'
  },
  actionNotice: {
    fontSize: '11px',
    color: 'var(--color-accent)',
    backgroundColor: 'rgba(88, 166, 255, 0.1)',
    borderBottom: '1px solid var(--border-color)',
    padding: '3px 14px'
  },
  contentSplit: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden'
  },
  leftPane: {
    width: '320px',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-surface)',
    overflowY: 'auto',
    padding: '8px'
  },
  commitForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    marginBottom: '8px'
  },
  commitInput: {
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '11.5px',
    padding: '6px 8px',
    outline: 'none',
    resize: 'none',
    fontFamily: 'inherit'
  },
  commitBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '4px',
    color: '#ffffff',
    fontSize: '11px',
    fontWeight: 600,
    padding: '5px 10px',
    cursor: 'pointer'
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '4px 2px'
  },
  sectionTitle: {
    fontSize: '10.5px',
    fontWeight: 700,
    color: 'var(--text-secondary)',
    letterSpacing: '0.4px'
  },
  stageAllBtn: {
    display: 'flex',
    alignItems: 'center',
    background: 'none',
    border: 'none',
    color: 'var(--color-accent)',
    fontSize: '10.5px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  fileList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    marginBottom: '6px'
  },
  fileRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '3px 6px',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-subtle)',
    fontSize: '11.5px'
  },
  fileName: {
    color: 'var(--text-primary)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  statusBadgeStaged: {
    fontSize: '9.5px',
    fontWeight: 700,
    color: '#3fb950',
    backgroundColor: 'rgba(63, 185, 80, 0.15)',
    padding: '1px 4px',
    borderRadius: '2px'
  },
  statusBadgeModified: {
    fontSize: '9.5px',
    fontWeight: 700,
    color: '#d29922',
    backgroundColor: 'rgba(210, 153, 34, 0.15)',
    padding: '1px 4px',
    borderRadius: '2px'
  },
  statusBadgeUntracked: {
    fontSize: '9.5px',
    fontWeight: 700,
    color: '#79c0ff',
    backgroundColor: 'rgba(121, 192, 255, 0.15)',
    padding: '1px 4px',
    borderRadius: '2px'
  },
  miniBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '2px',
    color: 'var(--text-secondary)',
    display: 'flex',
    alignItems: 'center'
  },
  rightPane: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-app)',
    overflow: 'hidden'
  },
  diffHeader: {
    padding: '6px 12px',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-surface)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  diffBody: {
    flex: 1,
    overflowY: 'auto'
  },
  diffCode: {
    margin: 0,
    fontFamily: 'Consolas, monospace',
    fontSize: '11.5px',
    lineHeight: 1.45
  },
  emptyContainer: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px'
  },
  initBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: 600,
    padding: '7px 16px',
    cursor: 'pointer'
  },
  emptyFiles: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    fontStyle: 'italic',
    padding: '4px 6px'
  },
  emptyDiffNotice: {
    textAlign: 'center',
    color: 'var(--text-secondary)',
    fontSize: '11.5px',
    fontStyle: 'italic',
    padding: '30px'
  }
};
