import React, { useState, useEffect } from 'react';
import { 
  Cpu, Lock, User, Mail, LogIn, UserPlus, Sparkles, 
  CheckCircle2, AlertCircle, Zap, Terminal, HardDrive, 
  ShieldCheck, ArrowRight, BookOpen, ExternalLink, Code2, 
  GraduationCap, Bug, Layers, Globe, Compass, Check, X as CloseIcon,
  RefreshCw, Send
} from 'lucide-react';
import { AuthUser } from './AuthModal';
import { LegalTab } from './Modals/LegalModal';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" style={{ marginRight: 10, flexShrink: 0 }}>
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

interface LoginPageProps {
  onLoginSuccess: (user: AuthUser, token: string) => void;
  onBackToLanding?: () => void;
  onOpenLegal?: (tab: LegalTab) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onBackToLanding, onOpenLegal }) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('verified') === 'true') {
        setSuccessMsg('Email verified successfully! Your account is now active. Please sign in.');
        setTab('login');
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (params.get('verified') === 'false') {
        setErrorMsg('Email verification link is invalid or has expired. Please sign in to resend.');
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

  const handleResendVerification = async (targetEmail?: string) => {
    const toSend = targetEmail || unverifiedEmail || email || username;
    if (!toSend) {
      setErrorMsg('Please enter your email or username to resend verification.');
      return;
    }
    setResendingEmail(true);
    setResendStatus(null);
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: toSend, username: toSend })
      });
      const data = await res.json();
      if (data.success) {
        setResendStatus('Verification link sent! Please check your inbox.');
      } else {
        setResendStatus(data.message || 'Failed to resend verification email.');
      }
    } catch (err: any) {
      setResendStatus('Failed to communicate with server.');
    } finally {
      setResendingEmail(false);
    }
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
        setSuccessMsg(data.message || 'Google account verified! Entering workspace...');
        setTimeout(() => {
          onLoginSuccess(data.user, data.token);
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

  const fillAndLoginDemo = async () => {
    setUsername('demo');
    setPassword('demo');
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'demo', password: 'demo' })
      });
      const data = await res.json();
      if (data.success && data.user && data.token) {
        setSuccessMsg('Demo credentials verified! Entering workspace...');
        setTimeout(() => {
          onLoginSuccess(data.user, data.token);
        }, 500);
      } else {
        setErrorMsg(data.message || 'Demo login failed.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Connection error.');
    } finally {
      setLoading(false);
    }
  };

  const fillAndLoginAdmin = async () => {
    setUsername('admin');
    setPassword('admin123');
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: 'admin123' })
      });
      const data = await res.json();
      if (data.success && data.user && data.token) {
        setSuccessMsg('Administrator authorized! Launching admin suite...');
        setTimeout(() => {
          onLoginSuccess(data.user, data.token);
        }, 500);
      } else {
        setErrorMsg(data.message || 'Admin login failed.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Connection error.');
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
    setUnverifiedEmail(null);
    setResendStatus(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (data.unverified) {
        setUnverifiedEmail(data.email || username);
        setErrorMsg(data.message || 'Your account is not activated yet. Please click the verification link sent to your email.');
      } else if (data.success && data.user && data.token) {
        setSuccessMsg('Authentication successful! Loading IDE...');
        setTimeout(() => {
          onLoginSuccess(data.user, data.token);
        }, 500);
      } else {
        setErrorMsg(data.message || 'Invalid username or password.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password || !confirmPassword) {
      setErrorMsg('Please provide username, password, and confirm password.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please ensure both passwords match.');
      return;
    }

    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      setErrorMsg('Password must include uppercase, lowercase, numbers, and a special symbol.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    setResendStatus(null);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, name, email })
      });
      const data = await res.json();
      if (data.requiresVerification) {
        setVerificationPending(true);
        setUnverifiedEmail(data.email || email);
        setSuccessMsg(data.message || 'Verification email sent! Please activate your account.');
      } else if (data.success && data.user && data.token) {
        setSuccessMsg('Account created successfully! Entering workspace...');
        setTimeout(() => {
          onLoginSuccess(data.user, data.token);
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
    <div style={styles.container}>
      {/* Background ambient lighting effects */}
      <div style={styles.bgGlowTop} />
      <div style={styles.bgGlowBottom} />

      <div style={styles.mainWrapper}>
        <div style={styles.cardsRow}>
          {/* LEFT COLUMN: AUTHENTICATION CARD */}
          <div style={styles.card}>
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              style={{
                alignSelf: 'flex-start',
                background: 'rgba(88, 166, 255, 0.08)',
                border: '1px solid rgba(88, 166, 255, 0.2)',
                color: '#58a6ff',
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                marginBottom: '16px',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(88, 166, 255, 0.16)';
                e.currentTarget.style.borderColor = 'rgba(88, 166, 255, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(88, 166, 255, 0.08)';
                e.currentTarget.style.borderColor = 'rgba(88, 166, 255, 0.2)';
              }}
            >
              ← Back to Product Overview
            </button>
          )}

          {/* Brand Banner */}
          <div style={styles.brandHeader}>
            <div style={styles.logoBadge}>
              <Cpu size={28} color="#58a6ff" />
            </div>
            <h1 style={styles.appTitle}>EmbedXLab</h1>
            <div style={styles.taglineBadge}>Cloud IDE for Mbed CE</div>
            <p style={styles.description}>
              Compile, burn, and debug ARM Cortex-M microcontrollers directly in your browser with high-speed GCC 14 toolchain, PyOCD GDB, and Web Serial.
            </p>
          </div>

          {/* Quick Demo Access Action Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px' }}>
            <div style={styles.demoBox}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={16} color="#e3b341" />
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Developer Demo</div>
                  <div style={{ fontSize: '11px', color: '#8b949e' }}>Account: <b>demo</b> • Role: <b>Developer</b></div>
                </div>
              </div>
              <button
                type="button"
                onClick={fillAndLoginDemo}
                disabled={loading}
                style={styles.demoLoginBtn}
              >
                Launch Demo <ArrowRight size={13} style={{ marginLeft: 4 }} />
              </button>
            </div>

            <div style={{ ...styles.demoBox, marginBottom: 0, borderColor: 'rgba(163, 113, 247, 0.35)', backgroundColor: 'rgba(163, 113, 247, 0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={16} color="#a371f7" />
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#d2a8ff' }}>Administrator Portal</div>
                  <div style={{ fontSize: '11px', color: '#8b949e' }}>Account: <b>admin</b> • Role: <b>Admin</b></div>
                </div>
              </div>
              <button
                type="button"
                onClick={fillAndLoginAdmin}
                disabled={loading}
                style={{ ...styles.demoLoginBtn, backgroundColor: '#8957e5' }}
              >
                Launch Admin <ArrowRight size={13} style={{ marginLeft: 4 }} />
              </button>
            </div>

            {/* Google Sign-in Action Button */}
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
                borderRadius: '8px',
                padding: '9px 14px',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                transition: 'all 0.15s ease'
              }}
            >
              <GoogleIcon /> Continue with Google
            </button>
          </div>

          {/* Tab Switcher */}
          <div style={styles.tabs}>

            <button
              onClick={() => { setTab('login'); setErrorMsg(''); setSuccessMsg(''); setVerificationPending(false); }}
              style={{
                ...styles.tab,
                borderBottomColor: tab === 'login' ? '#58a6ff' : 'transparent',
                color: tab === 'login' ? '#f0f6fc' : '#8b949e',
                fontWeight: tab === 'login' ? 600 : 400
              }}
            >
              <LogIn size={14} style={{ marginRight: 6 }} /> Sign In
            </button>
            <button
              onClick={() => { setTab('register'); setErrorMsg(''); setSuccessMsg(''); setVerificationPending(false); }}
              style={{
                ...styles.tab,
                borderBottomColor: tab === 'register' ? '#58a6ff' : 'transparent',
                color: tab === 'register' ? '#f0f6fc' : '#8b949e',
                fontWeight: tab === 'register' ? 600 : 400
              }}
            >
              <UserPlus size={14} style={{ marginRight: 6 }} /> Register
            </button>
          </div>

          {/* Feedback Alerts */}
          {errorMsg && (
            <div style={styles.errorAlert}>
              <AlertCircle size={15} color="#f85149" style={{ marginRight: 8, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>{errorMsg}</div>
            </div>
          )}
          {unverifiedEmail && tab === 'login' && (
            <div style={{
              backgroundColor: 'rgba(56, 139, 253, 0.1)',
              border: '1px solid rgba(56, 139, 253, 0.3)',
              borderRadius: '6px',
              padding: '10px 12px',
              fontSize: '12px',
              color: '#c9d1d9',
              marginBottom: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#58a6ff', fontWeight: 600 }}>
                <Mail size={14} /> Activation Email Required
              </div>
              <div>
                Account for <strong style={{ color: '#f0f6fc' }}>{unverifiedEmail}</strong> requires email activation.
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => handleResendVerification(unverifiedEmail)}
                  disabled={resendingEmail}
                  style={{
                    backgroundColor: 'rgba(88, 166, 255, 0.15)',
                    border: '1px solid #58a6ff',
                    color: '#58a6ff',
                    borderRadius: '4px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {resendingEmail ? 'Sending...' : 'Resend Activation Link'}
                </button>
                {resendStatus && (
                  <span style={{ fontSize: '11px', color: '#7ee787' }}>{resendStatus}</span>
                )}
              </div>
            </div>
          )}
          {successMsg && (
            <div style={styles.successAlert}>
              <CheckCircle2 size={15} color="#3fb950" style={{ marginRight: 8, flexShrink: 0 }} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          {tab === 'login' ? (
            <form onSubmit={handleLogin} style={styles.form}>
              <div style={styles.field}>
                <label style={styles.label}>Username or Email</label>
                <div style={styles.inputWrapper}>
                  <User size={15} color="#8b949e" style={{ marginRight: 10 }} />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username (e.g. demo)"
                    style={styles.input}
                    autoFocus
                  />
                </div>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Password</label>
                <div style={styles.inputWrapper}>
                  <Lock size={15} color="#8b949e" style={{ marginRight: 10 }} />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    style={styles.input}
                  />
                </div>
              </div>

              <button type="submit" disabled={loading} style={styles.submitBtn}>
                <LogIn size={15} style={{ marginRight: 6 }} /> {loading ? 'Authenticating...' : 'Sign In to Workspace'}
              </button>
            </form>
          ) : verificationPending ? (
            <div style={{
              backgroundColor: '#0d1117',
              border: '1px solid #30363d',
              borderRadius: '8px',
              padding: '24px 20px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px'
            }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                backgroundColor: 'rgba(88, 166, 255, 0.12)',
                border: '1px solid rgba(88, 166, 255, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#58a6ff'
              }}>
                <Mail size={24} />
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f0f6fc', margin: 0 }}>
                Verify Your Email Address
              </h3>
              <p style={{ fontSize: '12.5px', color: '#8b949e', margin: 0, lineHeight: 1.5, maxWidth: '340px' }}>
                We have sent an activation link to <strong style={{ color: '#58a6ff' }}>{unverifiedEmail || email}</strong>. Please check your inbox and click the link to activate your account.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => handleResendVerification(unverifiedEmail || email)}
                  disabled={resendingEmail}
                  style={{
                    backgroundColor: '#238636',
                    border: 'none',
                    color: '#ffffff',
                    borderRadius: '6px',
                    padding: '8px 16px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {resendingEmail ? 'Sending...' : 'Resend Verification Email'}
                </button>
                {resendStatus && (
                  <div style={{ fontSize: '11.5px', color: '#7ee787' }}>{resendStatus}</div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setVerificationPending(false);
                    setTab('login');
                  }}
                  style={{
                    background: 'transparent',
                    border: '1px solid #30363d',
                    color: '#8b949e',
                    borderRadius: '6px',
                    padding: '8px 16px',
                    fontSize: '12px',
                    cursor: 'pointer',
                    marginTop: 4
                  }}
                >
                  Return to Sign In
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleRegister} style={styles.form}>
              <div style={styles.field}>
                <label style={styles.label}>Full Name</label>
                <div style={styles.inputWrapper}>
                  <User size={15} color="#8b949e" style={{ marginRight: 10 }} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Embedded Lab Engineer"
                    style={styles.input}
                    autoFocus
                  />
                </div>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Username *</label>
                <div style={styles.inputWrapper}>
                  <User size={15} color="#8b949e" style={{ marginRight: 10 }} />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Choose a username"
                    style={styles.input}
                    required
                  />
                </div>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Email Address * (For Account Activation Link)</label>
                <div style={styles.inputWrapper}>
                  <Mail size={15} color="#8b949e" style={{ marginRight: 10 }} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="engineer@embedxlab.io"
                    style={styles.input}
                    required
                  />
                </div>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Password *</label>
                <div style={styles.inputWrapper}>
                  <Lock size={15} color="#8b949e" style={{ marginRight: 10 }} />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choose a strong password"
                    style={styles.input}
                    required
                  />
                </div>

                {/* Live Password Security Requirements Checklist */}
                <div style={{ marginTop: '8px', padding: '10px 12px', backgroundColor: '#0d1117', borderRadius: '6px', border: '1px solid #30363d', fontSize: '11px' }}>
                  <div style={{ fontWeight: 600, color: '#8b949e', marginBottom: 6 }}>Password Security Requirements:</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                    <span style={{ color: password.length >= 8 ? '#3fb950' : '#8b949e', display: 'flex', alignItems: 'center', gap: 4 }}>
                      {password.length >= 8 ? <Check size={11} color="#3fb950" /> : <CloseIcon size={11} color="#8b949e" />} 8+ characters
                    </span>
                    <span style={{ color: /[A-Z]/.test(password) ? '#3fb950' : '#8b949e', display: 'flex', alignItems: 'center', gap: 4 }}>
                      {/[A-Z]/.test(password) ? <Check size={11} color="#3fb950" /> : <CloseIcon size={11} color="#8b949e" />} Uppercase (A-Z)
                    </span>
                    <span style={{ color: /[a-z]/.test(password) ? '#3fb950' : '#8b949e', display: 'flex', alignItems: 'center', gap: 4 }}>
                      {/[a-z]/.test(password) ? <Check size={11} color="#3fb950" /> : <CloseIcon size={11} color="#8b949e" />} Lowercase (a-z)
                    </span>
                    <span style={{ color: /[0-9]/.test(password) ? '#3fb950' : '#8b949e', display: 'flex', alignItems: 'center', gap: 4 }}>
                      {/[0-9]/.test(password) ? <Check size={11} color="#3fb950" /> : <CloseIcon size={11} color="#8b949e" />} Number (0-9)
                    </span>
                    <span style={{ color: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) ? '#3fb950' : '#8b949e', display: 'flex', alignItems: 'center', gap: 4, gridColumn: 'span 2' }}>
                      {/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) ? <Check size={11} color="#3fb950" /> : <CloseIcon size={11} color="#8b949e" />} Special symbol (!@#$%^&*)
                    </span>
                  </div>
                </div>
              </div>

              {/* Confirm Password field to prevent typos */}
              <div style={styles.field}>
                <label style={styles.label}>Confirm Password *</label>
                <div style={styles.inputWrapper}>
                  <Lock size={15} color="#8b949e" style={{ marginRight: 10 }} />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    style={styles.input}
                    required
                  />
                </div>
                {confirmPassword.length > 0 && (
                  <div style={{
                    marginTop: '4px',
                    fontSize: '11px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    color: password === confirmPassword ? '#3fb950' : '#f85149'
                  }}>
                    {password === confirmPassword ? <Check size={12} color="#3fb950" /> : <CloseIcon size={12} color="#f85149" />}
                    {password === confirmPassword ? 'Passwords match' : 'Passwords do not match'}
                  </div>
                )}
              </div>

              <button type="submit" disabled={loading} style={styles.submitBtn}>
                <UserPlus size={15} style={{ marginRight: 6 }} /> {loading ? 'Creating Account...' : 'Create Account & Send Verification'}
              </button>
            </form>
          )}
        </div>

        {/* RIGHT COLUMN: MICROCONTROLLER & ARM GCC STUDY & RESOURCE HUB */}
        <div style={styles.resourceCard}>
          <div style={styles.resourceHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={styles.resourceIconBadge}>
                <GraduationCap size={20} color="#7ee787" />
              </div>
              <div>
                <h2 style={styles.resourceTitle}>Microcontroller &amp; ARM GCC Study Hub</h2>
                <p style={styles.resourceSubtitle}>Essential Technical Documentation, Compiler Guides &amp; Architecture Manuals</p>
              </div>
            </div>
          </div>

          <div style={styles.resourceGrid}>
            {/* 1. ARM GCC Embedded Toolchain Guide */}
            <div style={styles.studyCard}>
              <div style={styles.studyCardTop}>
                <Code2 size={16} color="#58a6ff" />
                <h3 style={styles.studyCardTitle}>GNU ARM Embedded Toolchain (GCC)</h3>
              </div>
              <p style={styles.studyCardText}>
                The official compiler toolchain for bare-metal Cortex-M development. Key flags: <code>-mcpu=cortex-m0plus / m3 / m4</code>, <code>-mthumb</code>, <code>-Os</code>, <code>--specs=nano.specs</code>.
              </p>
              <div style={styles.linkList}>
                <a href="https://gcc.gnu.org/onlinedocs/" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>GNU GCC Official Documentation</span>
                  <ExternalLink size={12} />
                </a>
                <a href="https://developer.arm.com/Tools%20and%20Software/GNU%20Toolchain" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>Arm GNU Toolchain Downloads &amp; Manuals</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {/* 2. ARM Cortex-M Architecture & CMSIS */}
            <div style={styles.studyCard}>
              <div style={styles.studyCardTop}>
                <Cpu size={16} color="#7ee787" />
                <h3 style={styles.studyCardTitle}>ARM Cortex-M Architecture &amp; CMSIS</h3>
              </div>
              <p style={styles.studyCardText}>
                Learn Cortex-M vector tables, SysTick timers, NVIC interrupt controllers, Memory Protection Units (MPU), and CMSIS Core hardware register abstraction.
              </p>
              <div style={styles.linkList}>
                <a href="https://developer.arm.com/documentation/dui0497a/latest/" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>Cortex-M0+ / M3 / M4 Generic User Guide</span>
                  <ExternalLink size={12} />
                </a>
                <a href="https://arm-software.github.io/CMSIS_5/Core/html/index.html" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>CMSIS-Core (Cortex Microcontroller Software Interface)</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {/* 3. Mbed OS Community Edition (CE) */}
            <div style={styles.studyCard}>
              <div style={styles.studyCardTop}>
                <Layers size={16} color="#d29922" />
                <h3 style={styles.studyCardTitle}>Mbed OS Community Edition (CE)</h3>
              </div>
              <p style={styles.studyCardText}>
                Modern C++ embedded runtime for IoT. Study standard drivers: <code>DigitalOut</code>, <code>DigitalIn</code>, <code>InterruptIn</code>, <code>PwmOut</code>, <code>AnalogIn</code>, <code>Ticker</code>, and <code>ThisThread::sleep_for</code>.
              </p>
              <div style={styles.linkList}>
                <a href="https://mbed-ce.github.io/" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>Mbed OS Community Edition Homepage</span>
                  <ExternalLink size={12} />
                </a>
                <a href="https://os.mbed.com/docs/mbed-os/v6.16/apis/index.html" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>Mbed OS 6 Drivers &amp; RTOS API Reference</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {/* 4. Hardware Reference Manuals (NXP, ST, Raspberry Pi) */}
            <div style={styles.studyCard}>
              <div style={styles.studyCardTop}>
                <HardDrive size={16} color="#bc8cff" />
                <h3 style={styles.studyCardTitle}>Board Reference Manuals &amp; Pinouts</h3>
              </div>
              <p style={styles.studyCardText}>
                Complete hardware registers, pin multiplexing, clock trees, and schematic references for supported development boards:
              </p>
              <div style={styles.linkList}>
                <a href="https://www.nxp.com/docs/en/reference-manual/KL27P64M48SF2RM.pdf" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>NXP FRDM-KL27Z Reference Manual (PDF)</span>
                  <ExternalLink size={12} />
                </a>
                <a href="https://www.nxp.com/docs/en/user-guide/UM10360.pdf" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>NXP LPC1768 Cortex-M3 User Manual (PDF)</span>
                  <ExternalLink size={12} />
                </a>
                <a href="https://www.st.com/resource/en/reference_manual/rm0368-stm32f401xbc-and-stm32f401xde-advanced-armbased-32bit-mcus-stmicroelectronics.pdf" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>STM32F401RE Reference Manual (PDF)</span>
                  <ExternalLink size={12} />
                </a>
                <a href="https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>Raspberry Pi RP2040 Datasheet (PDF)</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {/* 5. GDB & PyOCD Hardware Debugging Reference */}
            <div style={styles.studyCard}>
              <div style={styles.studyCardTop}>
                <Bug size={16} color="#f0883e" />
                <h3 style={styles.studyCardTitle}>GDB &amp; PyOCD Hardware Debugging</h3>
              </div>
              <p style={styles.studyCardText}>
                Learn how GDB talks to hardware through CMSIS-DAP/DAPLink and OpenSDA using SWD. Common GDB commands: <code>break main</code>, <code>next</code>, <code>step</code>, <code>info registers</code>, <code>x/4xw</code>.
              </p>
              <div style={styles.linkList}>
                <a href="https://pyocd.io/docs/" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>PyOCD Cortex-M GDB Server Guide</span>
                  <ExternalLink size={12} />
                </a>
                <a href="https://sourceware.org/gdb/current/onlinedocs/gdb/" target="_blank" rel="noreferrer" style={styles.studyLink}>
                  <span>GNU GDB Complete Debugging Manual</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

        {/* Footer Copyright Banner */}
        <footer style={styles.footerBanner}>
          <div>Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.</div>
          <div style={styles.footerLinks}>
            <button
              type="button"
              onClick={() => onOpenLegal ? onOpenLegal('terms') : undefined}
              style={styles.footerLinkBtn}
            >
              Terms of Use
            </button>
            <span style={{ opacity: 0.4 }}>•</span>
            <button
              type="button"
              onClick={() => onOpenLegal ? onOpenLegal('privacy') : undefined}
              style={styles.footerLinkBtn}
            >
              Privacy Policy
            </button>
            <span style={{ opacity: 0.4 }}>•</span>
            <button
              type="button"
              onClick={() => onOpenLegal ? onOpenLegal('acceptable-use') : undefined}
              style={styles.footerLinkBtn}
            >
              Acceptable Use
            </button>
            <span style={{ opacity: 0.4 }}>•</span>
            <button
              type="button"
              onClick={() => onOpenLegal ? onOpenLegal('cookies') : undefined}
              style={styles.footerLinkBtn}
            >
              Cookie Policy
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100vw',
    height: '100vh',
    backgroundColor: '#090d13',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    overflowY: 'auto',
    padding: '24px'
  },
  bgGlowTop: {
    position: 'absolute',
    top: '-15%',
    left: '20%',
    width: '45vw',
    height: '45vw',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(56, 139, 253, 0.15) 0%, rgba(9, 13, 19, 0) 70%)',
    pointerEvents: 'none'
  },
  bgGlowBottom: {
    position: 'absolute',
    bottom: '-15%',
    right: '15%',
    width: '45vw',
    height: '45vw',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(63, 185, 80, 0.1) 0%, rgba(9, 13, 19, 0) 70%)',
    pointerEvents: 'none'
  },
  mainWrapper: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    maxWidth: '1280px',
    width: '100%',
    position: 'relative',
    zIndex: 10,
    margin: 'auto 0'
  },
  cardsRow: {
    display: 'flex',
    gap: '24px',
    width: '100%',
    maxHeight: '84vh',
    position: 'relative'
  },
  card: {
    width: '420px',
    flexShrink: 0,
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '12px',
    padding: '28px 24px',
    boxShadow: '0 16px 48px rgba(0, 0, 0, 0.6)',
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto'
  },
  brandHeader: {
    textAlign: 'center',
    marginBottom: '18px'
  },
  logoBadge: {
    width: '52px',
    height: '52px',
    borderRadius: '12px',
    backgroundColor: 'rgba(56, 139, 253, 0.15)',
    border: '1px solid rgba(56, 139, 253, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 10px auto'
  },
  appTitle: {
    fontSize: '22px',
    fontWeight: 800,
    color: '#f0f6fc',
    margin: '0 0 4px 0',
    letterSpacing: '-0.5px'
  },
  taglineBadge: {
    display: 'inline-block',
    fontSize: '11px',
    fontWeight: 600,
    color: '#58a6ff',
    backgroundColor: 'rgba(56, 139, 253, 0.12)',
    padding: '2px 8px',
    borderRadius: '10px',
    marginBottom: '8px'
  },
  description: {
    fontSize: '12px',
    color: '#8b949e',
    lineHeight: '1.45',
    margin: 0
  },
  demoBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '8px',
    padding: '10px 14px',
    marginBottom: '18px'
  },
  demoLoginBtn: {
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '5px 10px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center'
  },
  tabs: {
    display: 'flex',
    borderBottom: '1px solid #21262d',
    marginBottom: '16px'
  },
  tab: {
    flex: 1,
    padding: '8px 0',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2px solid transparent',
    fontSize: '13px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease'
  },
  errorAlert: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'rgba(248, 81, 73, 0.15)',
    border: '1px solid rgba(248, 81, 73, 0.4)',
    color: '#f85149',
    borderRadius: '6px',
    padding: '8px 12px',
    fontSize: '12px',
    marginBottom: '14px'
  },
  successAlert: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'rgba(63, 185, 80, 0.15)',
    border: '1px solid rgba(63, 185, 80, 0.4)',
    color: '#3fb950',
    borderRadius: '6px',
    padding: '8px 12px',
    fontSize: '12px',
    marginBottom: '14px'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  label: {
    fontSize: '11.5px',
    fontWeight: 600,
    color: '#c9d1d9'
  },
  inputWrapper: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '0 12px',
    height: '36px'
  },
  input: {
    flex: 1,
    backgroundColor: 'transparent',
    border: 'none',
    color: '#f0f6fc',
    fontSize: '13px',
    outline: 'none'
  },
  submitBtn: {
    marginTop: '6px',
    backgroundColor: '#1f6feb',
    border: 'none',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '13px',
    fontWeight: 600,
    padding: '9px 0',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.15s ease'
  },

  resourceCard: {
    flex: 1,
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '12px',
    padding: '24px 28px',
    boxShadow: '0 16px 48px rgba(0, 0, 0, 0.6)',
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto'
  },
  resourceHeader: {
    borderBottom: '1px solid #21262d',
    paddingBottom: '16px',
    marginBottom: '20px'
  },
  resourceIconBadge: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    backgroundColor: 'rgba(126, 231, 135, 0.15)',
    border: '1px solid rgba(126, 231, 135, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  resourceTitle: {
    fontSize: '18px',
    fontWeight: 700,
    color: '#f0f6fc',
    margin: '0 0 3px 0'
  },
  resourceSubtitle: {
    fontSize: '12px',
    color: '#8b949e',
    margin: 0
  },
  resourceGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  studyCard: {
    backgroundColor: '#0d1117',
    border: '1px solid #21262d',
    borderRadius: '8px',
    padding: '14px 16px'
  },
  studyCardTop: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '6px'
  },
  studyCardTitle: {
    fontSize: '13.5px',
    fontWeight: 600,
    color: '#f0f6fc',
    margin: 0
  },
  studyCardText: {
    fontSize: '12px',
    color: '#8b949e',
    margin: '0 0 10px 0',
    lineHeight: '1.45'
  },
  linkList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  },
  studyLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '5px',
    color: '#58a6ff',
    fontSize: '11.5px',
    fontWeight: 500,
    padding: '4px 10px',
    textDecoration: 'none',
    transition: 'all 0.15s ease'
  },
  footerBanner: {
    marginTop: '20px',
    paddingTop: '14px',
    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    color: '#8b949e',
    fontSize: '11.5px',
    textAlign: 'center',
    width: '100%'
  },
  footerLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#58a6ff',
    fontSize: '11px'
  },
  footerLinkBtn: {
    background: 'transparent',
    border: 'none',
    color: '#58a6ff',
    cursor: 'pointer',
    fontSize: '11px',
    padding: '0 2px',
    textDecoration: 'none',
    transition: 'color 0.15s ease'
  }
};
