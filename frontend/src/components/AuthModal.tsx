import React, { useState } from 'react';
import { X, Lock, User, Mail, LogIn, UserPlus, KeyRound, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string;
  authProvider?: string;
}

const GoogleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" style={{ marginRight: 8, flexShrink: 0 }}>
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: AuthUser, token: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  if (!isOpen) return null;

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const fillDemo = () => {
    setUsername('demo');
    setPassword('demo');
    setErrorMsg('');
  };

  const fillAdmin = () => {
    setUsername('admin');
    setPassword('admin123');
    setErrorMsg('');
  };

  const handleGoogleSignIn = async (mockGoogle: boolean = true) => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const payload = mockGoogle ? {
        googleId: 'google_user_demo_987654',
        email: 'developer.google@embedxlab.io',
        name: 'Google Embedded Developer',
        avatarUrl: 'https://lh3.googleusercontent.com/a/default-user=s96-c'
      } : {
        googleId: `google_${Date.now()}`,
        email: 'developer.google@embedxlab.io',
        name: 'Google Embedded Developer'
      };

      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success && data.user && data.token) {
        setSuccessMsg(data.message);
        setTimeout(() => {
          onLoginSuccess(data.user, data.token);
          onClose();
        }, 500);
      } else {
        setErrorMsg(data.message || 'Google authentication failed.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to connect to Google authentication service.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setErrorMsg('Please enter username and password.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (data.success && data.user && data.token) {
        setSuccessMsg(data.message);
        setTimeout(() => {
          onLoginSuccess(data.user, data.token);
          onClose();
        }, 600);
      } else {
        setErrorMsg(data.message || 'Login failed.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setErrorMsg('Please fill in required fields.');
      return;
    }

    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setErrorMsg('Password must be at least 8 characters with at least one uppercase letter and one number.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, name, email })
      });
      const data = await res.json();
      if (data.success && data.user && data.token) {
        setSuccessMsg(data.message);
        setTimeout(() => {
          onLoginSuccess(data.user, data.token);
          onClose();
        }, 600);
      } else {
        setErrorMsg(data.message || 'Registration failed.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={18} color="#58a6ff" />
            <div>
              <div style={styles.title}>EmbedXLab Account</div>
              <div style={styles.subtitle}>Cloud Mbed CE Development Workspace</div>
            </div>
          </div>
          <button style={styles.closeBtn} onClick={onClose}>
            <X size={16} color="#8b949e" />
          </button>
        </div>

        {/* Tabs */}
        <div style={styles.tabRow}>
          <button
            onClick={() => { setTab('login'); setErrorMsg(''); setSuccessMsg(''); }}
            style={{
              ...styles.tabBtn,
              borderBottomColor: tab === 'login' ? '#58a6ff' : 'transparent',
              color: tab === 'login' ? '#f0f6fc' : '#8b949e',
              fontWeight: tab === 'login' ? 600 : 400
            }}
          >
            <LogIn size={14} style={{ marginRight: 6 }} /> Sign In
          </button>
          <button
            onClick={() => { setTab('register'); setErrorMsg(''); setSuccessMsg(''); }}
            style={{
              ...styles.tabBtn,
              borderBottomColor: tab === 'register' ? '#58a6ff' : 'transparent',
              color: tab === 'register' ? '#f0f6fc' : '#8b949e',
              fontWeight: tab === 'register' ? 600 : 400
            }}
          >
            <UserPlus size={14} style={{ marginRight: 6 }} /> Register
          </button>
        </div>

        {/* Google OAuth & Quick Credentials Banner */}
        {tab === 'login' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            {/* Google Sign-in Button */}
            <button
              type="button"
              onClick={() => handleGoogleSignIn(true)}
              disabled={loading}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#ffffff',
                color: '#1f1f1f',
                border: '1px solid #dadce0',
                borderRadius: '6px',
                padding: '9px 16px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                transition: 'all 0.15s ease'
              }}
            >
              <GoogleIcon /> Sign in with Google
            </button>

            <div style={{ display: 'flex', alignItems: 'center', margin: '4px 0', gap: 8 }}>
              <div style={{ flex: 1, height: '1px', backgroundColor: '#30363d' }} />
              <span style={{ fontSize: '11px', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '0.5px' }}>or credentials</span>
              <div style={{ flex: 1, height: '1px', backgroundColor: '#30363d' }} />
            </div>

            <div style={styles.demoBanner}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={13} color="#e3b341" />
                <span style={{ fontSize: '11.5px', color: '#c9d1d9' }}>Demo: <b>demo</b> / <b>demo</b></span>
              </div>
              <button type="button" onClick={fillDemo} style={styles.fillDemoBtn}>
                Auto Fill
              </button>
            </div>
            <div style={{ ...styles.demoBanner, border: '1px solid rgba(163, 113, 247, 0.4)', backgroundColor: 'rgba(163, 113, 247, 0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={13} color="#a371f7" />
                <span style={{ fontSize: '11.5px', color: '#d2a8ff' }}>Admin: <b>admin</b> / <b>admin123</b></span>
              </div>
              <button type="button" onClick={fillAdmin} style={{ ...styles.fillDemoBtn, borderColor: '#a371f7', color: '#d2a8ff' }}>
                Auto Fill Admin
              </button>
            </div>
          </div>
        )}

        {/* Status Messages */}
        {errorMsg && (
          <div style={styles.errorAlert}>
            <AlertCircle size={14} color="#f85149" style={{ marginRight: 6, flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div style={styles.successAlert}>
            <CheckCircle2 size={14} color="#3fb950" style={{ marginRight: 6, flexShrink: 0 }} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form Body */}
        {tab === 'login' ? (
          <form onSubmit={handleLogin} style={styles.form}>
            <div style={styles.field}>
              <label style={styles.label}>Username or Email</label>
              <div style={styles.inputWrapper}>
                <User size={14} color="#8b949e" style={{ marginRight: 8 }} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. demo"
                  style={styles.input}
                  autoFocus
                />
              </div>
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Password</label>
              <div style={styles.inputWrapper}>
                <Lock size={14} color="#8b949e" style={{ marginRight: 8 }} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={styles.input}
                />
              </div>
            </div>

            <button type="submit" disabled={loading} style={styles.submitBtn}>
              <LogIn size={14} style={{ marginRight: 6 }} /> {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} style={styles.form}>
            <div style={styles.field}>
              <label style={styles.label}>Full Name</label>
              <div style={styles.inputWrapper}>
                <User size={14} color="#8b949e" style={{ marginRight: 8 }} />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Embedded Developer"
                  style={styles.input}
                  autoFocus
                />
              </div>
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Username *</label>
              <div style={styles.inputWrapper}>
                <User size={14} color="#8b949e" style={{ marginRight: 8 }} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. john_dev"
                  style={styles.input}
                  required
                />
              </div>
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Email</label>
              <div style={styles.inputWrapper}>
                <Mail size={14} color="#8b949e" style={{ marginRight: 8 }} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="developer@example.com"
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Password *</label>
              <div style={styles.inputWrapper}>
                <Lock size={14} color="#8b949e" style={{ marginRight: 8 }} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={styles.input}
                  required
                />
              </div>
            </div>

            <button type="submit" disabled={loading} style={styles.submitBtn}>
              <UserPlus size={14} style={{ marginRight: 6 }} /> {loading ? 'Registering...' : 'Create Account'}
            </button>
          </form>
        )}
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
    zIndex: 3000,
    backdropFilter: 'blur(4px)'
  },
  modal: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '10px',
    width: '420px',
    maxWidth: '92vw',
    boxShadow: '0 16px 36px rgba(0, 0, 0, 0.8)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  },
  header: {
    height: '52px',
    backgroundColor: '#161b22',
    borderBottom: '1px solid #30363d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 16px'
  },
  title: {
    fontSize: '14px',
    fontWeight: 700,
    color: '#f0f6fc'
  },
  subtitle: {
    fontSize: '11px',
    color: '#8b949e'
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
  tabRow: {
    display: 'flex',
    borderBottom: '1px solid #21262d',
    backgroundColor: '#161b22'
  },
  tabBtn: {
    flex: 1,
    padding: '10px 0',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2px solid transparent',
    cursor: 'pointer',
    fontSize: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease'
  },
  demoBanner: {
    margin: '12px 16px 0 16px',
    padding: '8px 12px',
    backgroundColor: 'rgba(227, 179, 65, 0.1)',
    border: '1px solid rgba(227, 179, 65, 0.3)',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  fillDemoBtn: {
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    color: '#e3b341',
    fontSize: '11px',
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  errorAlert: {
    margin: '12px 16px 0 16px',
    padding: '8px 12px',
    backgroundColor: 'rgba(248, 81, 73, 0.15)',
    border: '1px solid rgba(248, 81, 73, 0.4)',
    borderRadius: '6px',
    color: '#f85149',
    fontSize: '11.5px',
    display: 'flex',
    alignItems: 'center'
  },
  successAlert: {
    margin: '12px 16px 0 16px',
    padding: '8px 12px',
    backgroundColor: 'rgba(46, 160, 67, 0.15)',
    border: '1px solid rgba(46, 160, 67, 0.4)',
    borderRadius: '6px',
    color: '#3fb950',
    fontSize: '11.5px',
    display: 'flex',
    alignItems: 'center'
  },
  form: {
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
  inputWrapper: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#090d13',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '6px 10px'
  },
  input: {
    flex: 1,
    backgroundColor: 'transparent',
    border: 'none',
    color: '#f0f6fc',
    fontSize: '12px',
    outline: 'none',
    fontFamily: 'inherit'
  },
  submitBtn: {
    marginTop: '6px',
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '12.5px',
    fontWeight: 600,
    padding: '8px 0',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.15s ease'
  }
};
