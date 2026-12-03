import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Users, Activity, Trash2, CheckCircle2, 
  X, AlertTriangle, RefreshCw, Crown, Code2, GraduationCap, 
  UserCheck, Shield, Key, Server, Cpu, Database, Check
} from 'lucide-react';
import { UserRole, RolePermissions } from '../../types';

interface SafeUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: RolePermissions;
  createdAt: string;
  isEmailVerified?: boolean;
  lastLogin?: string;
}

interface SystemStats {
  users: {
    total: number;
    admins: number;
    developers: number;
    students: number;
  };
  system: {
    platform: string;
    arch: string;
    nodeVersion: string;
    uptimeSeconds: number;
    freeMemoryMb: number;
    totalMemoryMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
  };
}

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  authToken: string;
  currentUserId?: string;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  authToken,
  currentUserId
}) => {
  const [activeTab, setActiveTab] = useState<'users' | 'permissions' | 'telemetry'>('users');
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [projectsCount, setProjectsCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('http://localhost:3001/api/admin/users', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        setUsers(data.users);
      } else {
        setErrorMsg(data.error || 'Failed to load user accounts.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to connect to admin API.');
    }
    setLoading(false);
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/admin/stats', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (data.success) {
        setStats(data.telemetry);
        setProjectsCount(data.projectsCount || 0);
      }
    } catch {}
  };

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      fetchStats();
    }
  }, [isOpen]);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`http://localhost:3001/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ role: newRole })
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole, permissions: data.user.permissions } : u));
        setSuccessMsg(`User role updated to ${newRole}`);
        setTimeout(() => setSuccessMsg(null), 3000);
      } else {
        setErrorMsg(data.message || data.error || 'Failed to update role.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error updating role.');
    }
  };

  const handleDeleteUser = async (userId: string, username: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete account "${username}"?`)) {
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`http://localhost:3001/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (data.success) {
        setUsers(prev => prev.filter(u => u.id !== userId));
        setSuccessMsg(`User "${username}" deleted successfully.`);
        setTimeout(() => setSuccessMsg(null), 3000);
      } else {
        setErrorMsg(data.message || data.error || 'Failed to delete user.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error deleting user.');
    }
  };

  const handleVerifyAndApproveUser = async (userId: string, username: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`http://localhost:3001/api/admin/users/${userId}/verify-approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (data.success) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, isEmailVerified: true } : u));
        setSuccessMsg(data.message || `User "${username}" verified and approved successfully.`);
        setTimeout(() => setSuccessMsg(null), 3000);
      } else {
        setErrorMsg(data.message || 'Failed to verify user.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error verifying user.');
    }
  };

  if (!isOpen) return null;

  const roleColors: Record<UserRole, { bg: string; text: string; border: string }> = {
    SuperAdmin: { bg: '#361b2e', text: '#f0883e', border: '#f0883e' },
    Admin: { bg: '#381619', text: '#f85149', border: '#da3633' },
    Developer: { bg: '#1c2d42', text: '#58a6ff', border: '#1f6feb' },
    Student: { bg: '#1b3826', text: '#7ee787', border: '#238636' },
    User: { bg: '#2b2313', text: '#d29922', border: '#9e6a03' }
  };

  return (
    <div style={{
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
      backdropFilter: 'blur(4px)'
    }}>
      <div style={{
        backgroundColor: '#0d1117',
        border: '1px solid #30363d',
        borderRadius: '12px',
        width: '880px',
        maxWidth: '94vw',
        height: '620px',
        maxHeight: '92vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 20px 45px rgba(0,0,0,0.8)',
        color: '#c9d1d9'
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #30363d',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'linear-gradient(180deg, #161b22 0%, #0d1117 100%)',
          borderTopLeftRadius: '12px',
          borderTopRightRadius: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              backgroundColor: '#da3633',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <div style={{ fontSize: '16px', fontWeight: 600, color: '#f0f6fc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                EmbedXLab Admin Portal
                <span style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '10px', backgroundColor: '#da3633', color: '#fff', fontWeight: 700 }}>
                  ADMIN ACCESS
                </span>
              </div>
              <div style={{ fontSize: '12px', color: '#8b949e' }}>
                Role-Based Access Control (RBAC), User Management & System Telemetry
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#8b949e',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs Bar */}
        <div style={{
          display: 'flex',
          gap: '8px',
          padding: '10px 20px 0 20px',
          borderBottom: '1px solid #21262d',
          backgroundColor: '#0d1117'
        }}>
          <button
            onClick={() => setActiveTab('users')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'users' ? '2px solid #58a6ff' : '2px solid transparent',
              color: activeTab === 'users' ? '#f0f6fc' : '#8b949e',
              fontWeight: activeTab === 'users' ? 600 : 400,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            <Users size={15} /> User Management ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('permissions')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'permissions' ? '2px solid #58a6ff' : '2px solid transparent',
              color: activeTab === 'permissions' ? '#f0f6fc' : '#8b949e',
              fontWeight: activeTab === 'permissions' ? 600 : 400,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            <Shield size={15} /> Role Permissions Matrix
          </button>
          <button
            onClick={() => setActiveTab('telemetry')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'telemetry' ? '2px solid #58a6ff' : '2px solid transparent',
              color: activeTab === 'telemetry' ? '#f0f6fc' : '#8b949e',
              fontWeight: activeTab === 'telemetry' ? 600 : 400,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            <Activity size={15} /> System Telemetry
          </button>
          <div style={{ flex: 1 }} />
          <button
            onClick={() => { fetchUsers(); fetchStats(); }}
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              marginBottom: '6px',
              backgroundColor: '#21262d',
              border: '1px solid #30363d',
              borderRadius: '6px',
              color: '#c9d1d9',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={12} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>

        {/* Status Alerts */}
        {errorMsg && (
          <div style={{ margin: '12px 20px 0 20px', padding: '8px 12px', backgroundColor: '#381619', border: '1px solid #da3633', borderRadius: '6px', color: '#f85149', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={14} /> {errorMsg}
          </div>
        )}
        {successMsg && (
          <div style={{ margin: '12px 20px 0 20px', padding: '8px 12px', backgroundColor: '#1b3826', border: '1px solid #238636', borderRadius: '6px', color: '#7ee787', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={14} /> {successMsg}
          </div>
        )}

        {/* Tab 1: User Management */}
        {activeTab === 'users' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
            <div style={{ border: '1px solid #30363d', borderRadius: '8px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#161b22', borderBottom: '1px solid #30363d', color: '#8b949e', fontSize: '12px' }}>
                    <th style={{ padding: '10px 14px' }}>User</th>
                    <th style={{ padding: '10px 14px' }}>Email</th>
                    <th style={{ padding: '10px 14px' }}>Role / Rights</th>
                    <th style={{ padding: '10px 14px' }}>Created</th>
                    <th style={{ padding: '10px 14px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => {
                    const isSelf = u.id === currentUserId;
                    const c = roleColors[u.role] || roleColors.Developer;
                    return (
                      <tr key={u.id} style={{ borderBottom: '1px solid #21262d', backgroundColor: isSelf ? '#161b22' : 'transparent' }}>
                        <td style={{ padding: '10px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              backgroundColor: c.bg,
                              border: `1px solid ${c.border}`,
                              color: c.text,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '11px'
                            }}>
                              {u.username[0].toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, color: '#f0f6fc' }}>
                                {u.username} {isSelf && <span style={{ color: '#8b949e', fontSize: '11px' }}>(You)</span>}
                              </div>
                              <div style={{ fontSize: '11px', color: '#8b949e' }}>{u.name}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '10px 14px', color: '#8b949e', fontSize: '12px' }}>{u.email}</td>
                        <td style={{ padding: '10px 14px' }}>
                          <select
                            value={u.role}
                            onChange={e => handleRoleChange(u.id, e.target.value as UserRole)}
                            style={{
                              backgroundColor: c.bg,
                              color: c.text,
                              border: `1px solid ${c.border}`,
                              borderRadius: '6px',
                              padding: '4px 8px',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            <option value="Admin" style={{ backgroundColor: '#0d1117', color: '#f85149' }}>👑 Admin</option>
                            <option value="Developer" style={{ backgroundColor: '#0d1117', color: '#58a6ff' }}>💻 Developer</option>
                            <option value="Student" style={{ backgroundColor: '#0d1117', color: '#7ee787' }}>🎓 Student</option>
                            <option value="User" style={{ backgroundColor: '#0d1117', color: '#d29922' }}>👤 User</option>
                          </select>
                        </td>
                        <td style={{ padding: '10px 14px', color: '#8b949e', fontSize: '12px' }}>
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                            {!u.isEmailVerified && (
                              <button
                                onClick={() => handleVerifyAndApproveUser(u.id, u.username)}
                                title="Verify Email & Approve Account"
                                style={{
                                  backgroundColor: 'rgba(46, 160, 67, 0.15)',
                                  border: '1px solid #2ea043',
                                  color: '#3fb950',
                                  padding: '4px 8px',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '11px',
                                  fontWeight: 600
                                }}
                              >
                                <Check size={12} /> Verify &amp; Approve
                              </button>
                            )}
                            {!isSelf && (
                              <button
                                onClick={() => handleDeleteUser(u.id, u.username)}
                                title="Delete User"
                                style={{
                                  backgroundColor: 'transparent',
                                  border: '1px solid #da3633',
                                  color: '#f85149',
                                  padding: '4px 8px',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '11px'
                                }}
                              >
                                <Trash2 size={12} /> Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Role Permissions Matrix */}
        {activeTab === 'permissions' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
            <div style={{ fontSize: '13px', color: '#8b949e', marginBottom: '12px' }}>
              EmbedXLab implements Role-Based Access Control (RBAC). Below is the active rights and permissions schema:
            </div>
            <div style={{ border: '1px solid #30363d', borderRadius: '8px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#161b22', borderBottom: '1px solid #30363d', color: '#8b949e', fontSize: '12px' }}>
                    <th style={{ padding: '10px 14px' }}>Feature / Capability</th>
                    <th style={{ padding: '10px 14px', textAlign: 'center', color: '#f85149' }}>👑 Admin</th>
                    <th style={{ padding: '10px 14px', textAlign: 'center', color: '#58a6ff' }}>💻 Developer</th>
                    <th style={{ padding: '10px 14px', textAlign: 'center', color: '#7ee787' }}>🎓 Student</th>
                    <th style={{ padding: '10px 14px', textAlign: 'center', color: '#d29922' }}>👤 User</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: 'Manage & Promote Users', perm: 'canManageUsers' },
                    { label: 'Delete User Accounts', perm: 'canDeleteUsers' },
                    { label: 'View System Telemetry & Audits', perm: 'canViewSystemStats' },
                    { label: 'System Settings & Core Packages', perm: 'canManageSystemSettings' },
                    { label: 'Delete Any Workspace Project', perm: 'canDeleteAnyProject' },
                    { label: 'Install Global SDK / HAL Packages', perm: 'canInstallGlobalPackages' },
                    { label: 'Create Projects & File Management', perm: 'canCreateProjects' },
                    { label: 'Edit & Manage Own Projects', perm: 'canEditOwnProjects' },
                    { label: 'Build & Flash Embedded Hardware', perm: 'canBuildAndFlash' },
                    { label: 'In-Circuit Hardware Debugger (GDB)', perm: 'canDebug' }
                  ].map((row, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #21262d' }}>
                      <td style={{ padding: '10px 14px', fontWeight: 500 }}>{row.label}</td>
                      <td style={{ padding: '10px 14px', textAlign: 'center', color: '#7ee787' }}>✅ Granted</td>
                      <td style={{ padding: '10px 14px', textAlign: 'center', color: ['canManageUsers', 'canDeleteUsers', 'canViewSystemStats', 'canManageSystemSettings', 'canDeleteAnyProject', 'canInstallGlobalPackages'].includes(row.perm) ? '#8b949e' : '#7ee787' }}>
                        {['canManageUsers', 'canDeleteUsers', 'canViewSystemStats', 'canManageSystemSettings', 'canDeleteAnyProject', 'canInstallGlobalPackages'].includes(row.perm) ? '❌ Restricted' : '✅ Granted'}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'center', color: ['canManageUsers', 'canDeleteUsers', 'canViewSystemStats', 'canManageSystemSettings', 'canDeleteAnyProject', 'canInstallGlobalPackages', 'canDebug'].includes(row.perm) ? '#8b949e' : '#7ee787' }}>
                        {['canManageUsers', 'canDeleteUsers', 'canViewSystemStats', 'canManageSystemSettings', 'canDeleteAnyProject', 'canInstallGlobalPackages', 'canDebug'].includes(row.perm) ? '❌ Restricted' : '✅ Granted'}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'center', color: ['canManageUsers', 'canDeleteUsers', 'canViewSystemStats', 'canManageSystemSettings', 'canDeleteAnyProject', 'canInstallGlobalPackages'].includes(row.perm) ? '#8b949e' : '#7ee787' }}>
                        {['canManageUsers', 'canDeleteUsers', 'canViewSystemStats', 'canManageSystemSettings', 'canDeleteAnyProject', 'canInstallGlobalPackages'].includes(row.perm) ? '❌ Restricted' : '✅ Granted'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Telemetry */}
        {activeTab === 'telemetry' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
              <div style={{ backgroundColor: '#161b22', border: '1px solid #30363d', borderRadius: '8px', padding: '14px' }}>
                <div style={{ fontSize: '11px', color: '#8b949e', textTransform: 'uppercase' }}>Total Users</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#f0f6fc', marginTop: '4px' }}>{stats?.users.total || users.length}</div>
                <div style={{ fontSize: '11px', color: '#f85149', marginTop: '4px' }}>{stats?.users.admins || 1} Admins</div>
              </div>
              <div style={{ backgroundColor: '#161b22', border: '1px solid #30363d', borderRadius: '8px', padding: '14px' }}>
                <div style={{ fontSize: '11px', color: '#8b949e', textTransform: 'uppercase' }}>Workspace Projects</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#f0f6fc', marginTop: '4px' }}>{projectsCount}</div>
                <div style={{ fontSize: '11px', color: '#58a6ff', marginTop: '4px' }}>Active Projects</div>
              </div>
              <div style={{ backgroundColor: '#161b22', border: '1px solid #30363d', borderRadius: '8px', padding: '14px' }}>
                <div style={{ fontSize: '11px', color: '#8b949e', textTransform: 'uppercase' }}>Node Heap Memory</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#f0f6fc', marginTop: '4px' }}>{stats?.system.heapUsedMb || 0} MB</div>
                <div style={{ fontSize: '11px', color: '#7ee787', marginTop: '4px' }}>of {stats?.system.heapTotalMb || 0} MB Total</div>
              </div>
              <div style={{ backgroundColor: '#161b22', border: '1px solid #30363d', borderRadius: '8px', padding: '14px' }}>
                <div style={{ fontSize: '11px', color: '#8b949e', textTransform: 'uppercase' }}>Host Free Memory</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#f0f6fc', marginTop: '4px' }}>{stats?.system.freeMemoryMb || 0} MB</div>
                <div style={{ fontSize: '11px', color: '#8b949e', marginTop: '4px' }}>of {stats?.system.totalMemoryMb || 0} MB</div>
              </div>
            </div>

            <div style={{ backgroundColor: '#161b22', border: '1px solid #30363d', borderRadius: '8px', padding: '16px' }}>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#f0f6fc', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Server size={16} color="#58a6ff" /> Server Environment Details
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', fontSize: '12px' }}>
                <div><span style={{ color: '#8b949e' }}>Platform:</span> {stats?.system.platform} ({stats?.system.arch})</div>
                <div><span style={{ color: '#8b949e' }}>Node.js Version:</span> {stats?.system.nodeVersion}</div>
                <div><span style={{ color: '#8b949e' }}>Process Uptime:</span> {Math.floor((stats?.system.uptimeSeconds || 0) / 60)} minutes</div>
                <div><span style={{ color: '#8b949e' }}>Security Engine:</span> HMAC SHA-256 JWT</div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid #30363d',
          backgroundColor: '#161b22',
          display: 'flex',
          justifyContent: 'flex-end',
          borderBottomLeftRadius: '12px',
          borderBottomRightRadius: '12px'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '6px 16px',
              backgroundColor: '#21262d',
              border: '1px solid #30363d',
              borderRadius: '6px',
              color: '#c9d1d9',
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            Close Portal
          </button>
        </div>
      </div>
    </div>
  );
};
