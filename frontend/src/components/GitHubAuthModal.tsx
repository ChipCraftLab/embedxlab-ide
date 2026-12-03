import React, { useState, useEffect } from 'react';
import { 
  X, Github, Key, CheckCircle2, AlertCircle, RefreshCw, 
  ExternalLink, Lock, Globe, Plus, ArrowUpRight 
} from 'lucide-react';
import { GitHubUser } from '../types';
import { testGitHubAuth, createGitHubRepo, fetchUserSettings, pushGit } from '../api';

interface GitHubAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProjectId?: string;
  activeProjectName?: string;
  onRepoCreated?: (repoUrl: string) => void;
}

export const GitHubAuthModal: React.FC<GitHubAuthModalProps> = ({
  isOpen,
  onClose,
  activeProjectId,
  activeProjectName,
  onRepoCreated
}) => {
  const [tokenInput, setTokenInput] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [user, setUser] = useState<GitHubUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // New Repo form state
  const [repoName, setRepoName] = useState<string>(activeProjectName ? activeProjectName.replace(/\s+/g, '-') : '');
  const [repoDescription, setRepoDescription] = useState<string>('Embedded firmware developed in EmbedXLab IDE');
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [createStatus, setCreateStatus] = useState<{ type: 'success' | 'error'; message: string; url?: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    async function loadSavedAuth() {
      try {
        const settings = await fetchUserSettings();
        if (settings.githubToken) {
          setTokenInput(settings.githubToken);
          if (settings.githubUser) {
            setUser({
              login: settings.githubUser.login,
              id: 0,
              avatar_url: settings.githubUser.avatar_url,
              name: settings.githubUser.name,
              html_url: `https://github.com/${settings.githubUser.login}`,
              public_repos: 0
            });
          }
        }
      } catch (err) {
        console.error('Failed to load user settings:', err);
      }
    }
    loadSavedAuth();
    if (activeProjectName) {
      setRepoName(activeProjectName.replace(/\s+/g, '-'));
    }
  }, [isOpen, activeProjectName]);

  const handleVerifyToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = tokenInput.trim();
    if (!token) return;

    setIsVerifying(true);
    setAuthError(null);

    try {
      const res = await testGitHubAuth(token);
      if (res.valid && res.user) {
        setUser(res.user);
      } else {
        setAuthError(res.error || 'Invalid or expired GitHub Personal Access Token');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Failed to communicate with GitHub API');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCreateAndPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput || !repoName.trim()) return;

    setIsCreating(true);
    setCreateStatus(null);

    try {
      const res = await createGitHubRepo(
        tokenInput.trim(),
        repoName.trim(),
        repoDescription.trim(),
        isPrivate,
        activeProjectId
      );

      if (res.success && res.repo) {
        // Automatically push initial project files
        if (activeProjectId) {
          await pushGit(activeProjectId, 'origin', 'main', tokenInput.trim());
        }

        setCreateStatus({
          type: 'success',
          message: `Repository '${res.repo.full_name}' published and pushed successfully!`,
          url: res.repo.html_url
        });

        if (onRepoCreated) onRepoCreated(res.repo.html_url);
      } else {
        setCreateStatus({ type: 'error', message: res.error || 'Failed to create remote repository.' });
      }
    } catch (err: any) {
      setCreateStatus({ type: 'error', message: err.message || 'Error creating repository.' });
    } finally {
      setIsCreating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Github size={18} color="#f0f6fc" />
            <div>
              <h3 style={styles.title}>GitHub Version Control &amp; Publish Hub</h3>
              <div style={{ fontSize: '11px', color: '#8b949e' }}>
                Connect GitHub account, create remote repos &amp; sync firmware commits
              </div>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={16} color="#8b949e" />
          </button>
        </div>

        <div style={styles.body}>
          {/* 1. GitHub PAT Token Section */}
          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Key size={14} color="#58a6ff" />
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#f0f6fc' }}>
                  Personal Access Token (Classic / Fine-Grained)
                </span>
              </div>
              <a
                href="https://github.com/settings/tokens/new?scopes=repo,workflow"
                target="_blank"
                rel="noreferrer"
                style={styles.tokenLink}
              >
                <span>Generate Token on GitHub</span>
                <ExternalLink size={10} style={{ marginLeft: 3 }} />
              </a>
            </div>

            <form onSubmit={handleVerifyToken} style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
              <input
                type="password"
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                style={styles.input}
              />
              <button
                type="submit"
                disabled={!tokenInput.trim() || isVerifying}
                style={styles.verifyBtn}
              >
                {isVerifying ? <RefreshCw size={13} className="spin-icon" /> : <CheckCircle2 size={13} />}
                <span>{isVerifying ? 'Verifying...' : user ? 'Re-Verify' : 'Connect'}</span>
              </button>
            </form>

            {authError && (
              <div style={styles.errorBanner}>
                <AlertCircle size={13} style={{ marginRight: 6 }} />
                <span>{authError}</span>
              </div>
            )}

            {user && (
              <div style={styles.userPill}>
                <img src={user.avatar_url} alt={user.login} style={styles.avatar} />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#7ee787' }}>
                    Connected as @{user.login}
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#8b949e' }}>
                    {user.name || user.login} · Ready to push &amp; sync repositories
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. Publish Project to GitHub Section */}
          <div style={styles.card}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#f0f6fc', marginBottom: '10px' }}>
              Publish Project '{activeProjectName || 'Current Project'}' to GitHub
            </div>

            <form onSubmit={handleCreateAndPublish} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={styles.field}>
                <label style={styles.label}>Remote Repository Name</label>
                <input
                  type="text"
                  placeholder="e.g. embedxlab-firmware-kl27z"
                  value={repoName}
                  onChange={(e) => setRepoName(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Description</label>
                <input
                  type="text"
                  placeholder="Firmware description..."
                  value={repoDescription}
                  onChange={(e) => setRepoDescription(e.target.value)}
                  style={styles.input}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', color: '#c9d1d9', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="visibility"
                    checked={!isPrivate}
                    onChange={() => setIsPrivate(false)}
                    style={{ accentColor: '#58a6ff' }}
                  />
                  <Globe size={13} color="#58a6ff" />
                  <span>Public</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', color: '#c9d1d9', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="visibility"
                    checked={isPrivate}
                    onChange={() => setIsPrivate(true)}
                    style={{ accentColor: '#58a6ff' }}
                  />
                  <Lock size={13} color="#d29922" />
                  <span>Private</span>
                </label>
              </div>

              {createStatus && (
                <div style={{
                  ...styles.statusBox,
                  backgroundColor: createStatus.type === 'success' ? 'rgba(126, 231, 135, 0.1)' : 'rgba(248, 81, 73, 0.1)',
                  borderColor: createStatus.type === 'success' ? '#7ee787' : '#f85149',
                  color: createStatus.type === 'success' ? '#7ee787' : '#f85149'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {createStatus.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                    <span>{createStatus.message}</span>
                  </div>
                  {createStatus.url && (
                    <a
                      href={createStatus.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: '#58a6ff', fontSize: '11px', display: 'flex', alignItems: 'center', marginTop: 4 }}
                    >
                      View on GitHub <ArrowUpRight size={11} style={{ marginLeft: 2 }} />
                    </a>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                <button
                  type="submit"
                  disabled={!tokenInput.trim() || !repoName.trim() || isCreating}
                  style={{
                    ...styles.publishBtn,
                    opacity: !tokenInput.trim() || !repoName.trim() || isCreating ? 0.5 : 1
                  }}
                >
                  {isCreating ? <RefreshCw size={13} className="spin-icon" style={{ marginRight: 6 }} /> : <Plus size={13} style={{ marginRight: 6 }} />}
                  {isCreating ? 'Creating & Pushing...' : 'Create Remote Repository & Push'}
                </button>
              </div>
            </form>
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
    backgroundColor: 'rgba(1, 4, 9, 0.8)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(3px)'
  },
  modal: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '10px',
    width: '580px',
    maxWidth: '92vw',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '88vh'
  },
  header: {
    padding: '14px 18px',
    borderBottom: '1px solid #30363d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0d1117',
    borderTopLeftRadius: '10px',
    borderTopRightRadius: '10px'
  },
  title: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 700,
    color: '#f0f6fc'
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    alignItems: 'center'
  },
  body: {
    padding: '16px 18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    overflowY: 'auto'
  },
  card: {
    backgroundColor: '#0d1117',
    border: '1px solid #21262d',
    borderRadius: '8px',
    padding: '14px'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  tokenLink: {
    fontSize: '11px',
    color: '#58a6ff',
    display: 'flex',
    alignItems: 'center',
    textDecoration: 'none'
  },
  input: {
    flex: 1,
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '5px',
    color: '#f0f6fc',
    fontSize: '12px',
    padding: '6px 10px',
    outline: 'none',
    boxSizing: 'border-box'
  },
  verifyBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    borderRadius: '5px',
    color: '#f0f6fc',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '6px 12px',
    cursor: 'pointer'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    color: '#f85149',
    backgroundColor: 'rgba(248, 81, 73, 0.1)',
    border: '1px solid rgba(248, 81, 73, 0.3)',
    borderRadius: '4px',
    padding: '6px 10px',
    fontSize: '11px',
    marginTop: '8px'
  },
  userPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginTop: '10px',
    padding: '8px 12px',
    backgroundColor: 'rgba(126, 231, 135, 0.08)',
    border: '1px solid rgba(126, 231, 135, 0.25)',
    borderRadius: '6px'
  },
  avatar: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    border: '1px solid #7ee787'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  label: {
    fontSize: '11px',
    fontWeight: 600,
    color: '#8b949e'
  },
  publishBtn: {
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
  statusBox: {
    padding: '8px 12px',
    borderRadius: '6px',
    border: '1px solid',
    fontSize: '12px'
  }
};
