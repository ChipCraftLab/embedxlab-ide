import React, { useState, useEffect } from 'react';
import {
  ShieldAlert, Activity, Users, Shield, Building2, GraduationCap,
  CreditCard, Receipt, Settings, Lock, FileText, Key, Database,
  Bell, UserCheck, HardDrive, Cpu, Flag, Wrench, RefreshCw,
  BarChart3, Scale, Crown, Search, Check, X, AlertTriangle,
  Download, Eye, ArrowRight, ToggleLeft, ToggleRight, Sparkles,
  Layers, Bug, Terminal, GitBranch, Radio, Zap, Code2, Folder,
  UserPlus, Edit3, Trash2, KeyRound, Unlock
} from 'lucide-react';
import {
  FeatureFlag, Organization, SubscriptionPlan, BillingRecord,
  AuditLogEntry, SecurityPolicy, GlobalSystemSettings, MaintenanceConfig,
  BackupRecord, ApiKey, NotificationTemplate, LegalComplianceConfig,
  SafeUser, UserRole, ROLE_PERMISSIONS
} from '../../types';

interface SuperAdminSuiteModalProps {
  isOpen: boolean;
  onClose: () => void;
  authToken: string;
  currentUser?: SafeUser | null;
  currentUserId?: string;
  initialTab?: AdminModuleTab;
}

export type AdminModuleTab =
  | 'dashboard'
  | 'users'
  | 'roles'
  | 'organizations'
  | 'institution_admins'
  | 'plans'
  | 'billing'
  | 'settings'
  | 'security'
  | 'audit_logs'
  | 'api_keys'
  | 'content'
  | 'notifications'
  | 'support'
  | 'storage'
  | 'system_health'
  | 'feature_flags'
  | 'maintenance'
  | 'backups'
  | 'reports'
  | 'compliance'
  | 'admin_management';

interface TabDefinition {
  id: AdminModuleTab;
  title: string;
  category: 'Overview' | 'Identity' | 'Multi-Tenancy' | 'Platform' | 'Governance' | 'Operations';
  icon: React.ComponentType<{ size?: number | string; color?: string; style?: React.CSSProperties }>;
  description: string;
}

const TAB_DEFINITIONS: TabDefinition[] = [
  // 1. Overview
  { id: 'dashboard', title: 'Dashboard', category: 'Overview', icon: Activity, description: 'Platform-wide statistics, health, activity, alerts' },
  { id: 'system_health', title: 'System Health', category: 'Overview', icon: Cpu, description: 'Jobs, queues, services, errors, application metrics' },
  { id: 'reports', title: 'Reports & Analytics', category: 'Overview', icon: BarChart3, description: 'Platform-wide reports and exports' },

  // 2. Identity & Access
  { id: 'users', title: 'Users Directory', category: 'Identity', icon: Users, description: 'View, search, create, edit, suspend, activate, delete, reset access' },
  { id: 'admin_management', title: 'Admin Management', category: 'Identity', icon: Crown, description: 'Create, modify, suspend and revoke other administrators' },
  { id: 'roles', title: 'Roles & Permissions', category: 'Identity', icon: Shield, description: 'Create/edit roles, assign permissions, revoke permissions' },
  { id: 'institution_admins', title: 'Institution Admins', category: 'Identity', icon: GraduationCap, description: 'Assign, change, revoke administrator roles' },
  { id: 'support', title: 'Support & Impersonation', category: 'Identity', icon: UserCheck, description: 'Impersonation/support access with mandatory audit logging' },

  // 3. Multi-Tenancy & Commerce
  { id: 'organizations', title: 'Institutions / Orgs', category: 'Multi-Tenancy', icon: Building2, description: 'Create, edit, suspend, activate, delete, configure' },
  { id: 'plans', title: 'Subscriptions / Plans', category: 'Multi-Tenancy', icon: CreditCard, description: 'Create/edit plans, limits, pricing configuration' },
  { id: 'billing', title: 'Billing & Invoices', category: 'Multi-Tenancy', icon: Receipt, description: 'View billing records, invoices, payment status, refunds where applicable' },

  // 4. Platform & Modularity
  { id: 'feature_flags', title: 'Feature Flags (Modular IDE)', category: 'Platform', icon: Flag, description: 'Enable/disable platform features modularly' },
  { id: 'settings', title: 'System Settings', category: 'Platform', icon: Settings, description: 'Global application configuration' },
  { id: 'maintenance', title: 'Maintenance Mode', category: 'Platform', icon: Wrench, description: 'Maintenance mode, system announcements' },

  // 5. Governance & Security
  { id: 'security', title: 'Security Policies', category: 'Governance', icon: Lock, description: 'MFA policies, password policies, session controls, IP restrictions' },
  { id: 'audit_logs', title: 'Audit Logs', category: 'Governance', icon: FileText, description: 'View/search/export all administrative and security activity' },
  { id: 'compliance', title: 'Legal & Compliance', category: 'Governance', icon: Scale, description: 'Privacy, retention, consent and compliance configuration' },

  // 6. Operations & Infrastructure
  { id: 'storage', title: 'Storage & Quotas', category: 'Operations', icon: HardDrive, description: 'Storage usage, quotas, files and object-management controls' },
  { id: 'api_keys', title: 'API & Integrations', category: 'Operations', icon: Key, description: 'API keys, webhooks, OAuth/integration configuration' },
  { id: 'content', title: 'Content & Retention', category: 'Operations', icon: Database, description: 'Platform-wide data management subject to retention policies' },
  { id: 'notifications', title: 'Notifications', category: 'Operations', icon: Bell, description: 'Global email/SMS/push templates and notification settings' },
  { id: 'backups', title: 'Backup & Recovery', category: 'Operations', icon: RefreshCw, description: 'Backup status and recovery controls, if applicable' },
];

export const SuperAdminSuiteModal: React.FC<SuperAdminSuiteModalProps> = ({
  isOpen,
  onClose,
  authToken,
  currentUser,
  initialTab = 'dashboard'
}) => {
  const [activeTab, setActiveTab] = useState<AdminModuleTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [alertNotice, setAlertNotice] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Module state variables
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlag[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [billingRecords, setBillingRecords] = useState<BillingRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [securityPolicy, setSecurityPolicy] = useState<SecurityPolicy | null>(null);
  const [systemSettings, setSystemSettings] = useState<GlobalSystemSettings | null>(null);
  const [maintenance, setMaintenance] = useState<MaintenanceConfig | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [notifications, setNotifications] = useState<NotificationTemplate[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [compliance, setCompliance] = useState<LegalComplianceConfig | null>(null);
  const [storageData, setStorageData] = useState<any>(null);
  const [systemHealth, setSystemHealth] = useState<any>(null);

  // Dialog inputs
  const [newOrgName, setNewOrgName] = useState('');
  const [newKeyName, setNewKeyName] = useState('');
  const [resetPassUserId, setResetPassUserId] = useState<string | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');

  // User CRUD & Access Management Dialogs State
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserData, setNewUserData] = useState({
    username: '',
    name: '',
    email: '',
    password: '',
    role: 'Developer' as UserRole,
    isEmailVerified: true
  });
  const [editingUser, setEditingUser] = useState<SafeUser | null>(null);
  const [editUserData, setEditUserData] = useState({
    name: '',
    email: '',
    role: 'Developer' as UserRole,
    isEmailVerified: true
  });
  const [resetAccessUser, setResetAccessUser] = useState<SafeUser | null>(null);
  const [resetAccessData, setResetAccessData] = useState({
    newPassword: '',
    unlock: true,
    clearSessions: true
  });
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<SafeUser | null>(null);

  const showAlert = (type: 'success' | 'error' | 'info', message: string) => {
    setAlertNotice({ type, message });
    setTimeout(() => setAlertNotice(null), 5000);
  };

  const fetchTabPayload = async (tab: AdminModuleTab) => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${authToken}` };

      switch (tab) {
        case 'dashboard': {
          const res = await fetch('http://localhost:3001/api/admin/super/dashboard', { headers });
          const json = await res.json();
          if (json.success) setDashboardData(json.data);
          break;
        }
        case 'users':
        case 'institution_admins':
        case 'admin_management':
        case 'support': {
          const res = await fetch('http://localhost:3001/api/admin/super/users', { headers });
          const json = await res.json();
          if (json.success) setUsers(json.users);
          break;
        }
        case 'feature_flags': {
          const res = await fetch('http://localhost:3001/api/admin/super/features', { headers });
          const json = await res.json();
          if (json.success) setFeatureFlags(json.features);
          break;
        }
        case 'organizations': {
          const res = await fetch('http://localhost:3001/api/admin/super/organizations', { headers });
          const json = await res.json();
          if (json.success) setOrganizations(json.organizations);
          break;
        }
        case 'plans': {
          const res = await fetch('http://localhost:3001/api/admin/super/plans', { headers });
          const json = await res.json();
          if (json.success) setPlans(json.plans);
          break;
        }
        case 'billing': {
          const res = await fetch('http://localhost:3001/api/admin/super/billing', { headers });
          const json = await res.json();
          if (json.success) setBillingRecords(json.billingRecords);
          break;
        }
        case 'audit_logs': {
          const res = await fetch('http://localhost:3001/api/admin/super/audit-logs', { headers });
          const json = await res.json();
          if (json.success) setAuditLogs(json.logs);
          break;
        }
        case 'security': {
          const res = await fetch('http://localhost:3001/api/admin/super/security', { headers });
          const json = await res.json();
          if (json.success) setSecurityPolicy(json.policy);
          break;
        }
        case 'settings': {
          const res = await fetch('http://localhost:3001/api/admin/super/settings', { headers });
          const json = await res.json();
          if (json.success) setSystemSettings(json.settings);
          break;
        }
        case 'maintenance': {
          const res = await fetch('http://localhost:3001/api/admin/super/maintenance', { headers });
          const json = await res.json();
          if (json.success) setMaintenance(json.maintenance);
          break;
        }
        case 'api_keys': {
          const res = await fetch('http://localhost:3001/api/admin/super/api-keys', { headers });
          const json = await res.json();
          if (json.success) setApiKeys(json.apiKeys);
          break;
        }
        case 'notifications': {
          const res = await fetch('http://localhost:3001/api/admin/super/notifications', { headers });
          const json = await res.json();
          if (json.success) setNotifications(json.templates);
          break;
        }
        case 'backups': {
          const res = await fetch('http://localhost:3001/api/admin/super/backups', { headers });
          const json = await res.json();
          if (json.success) setBackups(json.backups);
          break;
        }
        case 'compliance': {
          const res = await fetch('http://localhost:3001/api/admin/super/compliance', { headers });
          const json = await res.json();
          if (json.success) setCompliance(json.compliance);
          break;
        }
        case 'storage': {
          const res = await fetch('http://localhost:3001/api/admin/super/storage', { headers });
          const json = await res.json();
          if (json.success) setStorageData(json.storage);
          break;
        }
        case 'system_health': {
          const res = await fetch('http://localhost:3001/api/admin/super/health', { headers });
          const json = await res.json();
          if (json.success) setSystemHealth(json.health);
          break;
        }
      }
    } catch (e: any) {
      showAlert('error', `Failed to load module data: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchTabPayload(activeTab);
    }
  }, [isOpen, activeTab]);

  // Actions
  const handleToggleFeature = async (flagId: string, enabled: boolean) => {
    try {
      const res = await fetch(`http://localhost:3001/api/admin/super/features/${flagId}/toggle`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ enabled })
      });
      const data = await res.json();
      if (data.success) {
        setFeatureFlags(prev => prev.map(f => f.id === flagId ? { ...f, enabled } : f));
        showAlert('success', data.message);
      } else {
        showAlert('error', data.message || 'Failed to toggle feature.');
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleToggleSuspension = async (userId: string, suspend: boolean) => {
    try {
      const res = await fetch(`http://localhost:3001/api/admin/super/users/${userId}/suspend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ suspend })
      });
      const data = await res.json();
      if (data.success) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, isSuspended: suspend } as any : u));
        showAlert('success', `User ${suspend ? 'suspended' : 'activated'} successfully.`);
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleVerifyAndApproveUser = async (userId: string) => {
    try {
      const res = await fetch(`http://localhost:3001/api/admin/super/users/${userId}/verify-approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (data.success) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, isEmailVerified: true, isSuspended: false } as any : u));
        showAlert('success', data.message || 'User account verified and approved successfully.');
      } else {
        showAlert('error', data.message || 'Failed to verify user.');
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  // User CRUD & Reset Access Handlers
  const handleCreateUser = async () => {
    if (!newUserData.username || !newUserData.email) {
      showAlert('error', 'Username and email are required.');
      return;
    }
    try {
      const res = await fetch('http://localhost:3001/api/admin/super/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify(newUserData)
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUsers(prev => [data.user, ...prev]);
        setShowCreateUserModal(false);
        setNewUserData({
          username: '',
          name: '',
          email: '',
          password: '',
          role: 'Developer',
          isEmailVerified: true
        });
        showAlert('success', data.message || `User account "${data.user.username}" created successfully.`);
      } else {
        showAlert('error', data.message || 'Failed to create user account.');
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleOpenEditUser = (u: SafeUser) => {
    setEditingUser(u);
    setEditUserData({
      name: u.name,
      email: u.email,
      role: u.role,
      isEmailVerified: Boolean(u.isEmailVerified)
    });
  };

  const handleSaveEditUser = async () => {
    if (!editingUser) return;
    try {
      const res = await fetch(`http://localhost:3001/api/admin/super/users/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify(editUserData)
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUsers(prev => prev.map(u => u.id === editingUser.id ? data.user : u));
        setEditingUser(null);
        showAlert('success', data.message || `User profile "${data.user.username}" updated.`);
      } else {
        showAlert('error', data.message || 'Failed to update user profile.');
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleOpenDeleteUser = (u: SafeUser) => {
    setDeleteConfirmUser(u);
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteConfirmUser) return;
    try {
      const res = await fetch(`http://localhost:3001/api/admin/super/users/${deleteConfirmUser.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (data.success) {
        setUsers(prev => prev.filter(u => u.id !== deleteConfirmUser.id));
        showAlert('success', data.message || `User "${deleteConfirmUser.username}" permanently deleted.`);
        setDeleteConfirmUser(null);
      } else {
        showAlert('error', data.message || 'Failed to delete user.');
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleOpenResetAccess = (u: SafeUser) => {
    setResetAccessUser(u);
    setResetAccessData({
      newPassword: '',
      unlock: true,
      clearSessions: true
    });
  };

  const handleApplyResetAccess = async () => {
    if (!resetAccessUser) return;
    try {
      const res = await fetch(`http://localhost:3001/api/admin/super/users/${resetAccessUser.id}/reset-access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify(resetAccessData)
      });
      const data = await res.json();
      if (data.success) {
        setUsers(prev => prev.map(u => u.id === resetAccessUser.id ? { ...u, isSuspended: false, lockoutUntil: null } as any : u));
        showAlert('success', data.message || `Access reset for "${resetAccessUser.username}".`);
        setResetAccessUser(null);
      } else {
        showAlert('error', data.message || 'Failed to reset access.');
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleResetPassword = async () => {
    if (!resetPassUserId || !resetPassValue) return;
    try {
      const res = await fetch(`http://localhost:3001/api/admin/super/users/${resetPassUserId}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ newPassword: resetPassValue })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('success', data.message);
        setResetPassUserId(null);
        setResetPassValue('');
      } else {
        showAlert('error', data.message);
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleCreateOrg = async () => {
    if (!newOrgName) return;
    try {
      const res = await fetch('http://localhost:3001/api/admin/super/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ name: newOrgName })
      });
      const data = await res.json();
      if (data.success) {
        setOrganizations(prev => [...prev, data.organization]);
        setNewOrgName('');
        showAlert('success', `Institution "${data.organization.name}" created.`);
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleCreateApiKey = async () => {
    if (!newKeyName) return;
    try {
      const res = await fetch('http://localhost:3001/api/admin/super/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ name: newKeyName, scopes: ['build:trigger', 'artifacts:read'] })
      });
      const data = await res.json();
      if (data.success) {
        setApiKeys(prev => [...prev, data.apiKey]);
        showAlert('success', `API Key created: ${data.rawToken}`);
        setNewKeyName('');
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleMaintenanceToggle = async (isMaintenanceMode: boolean, banner: string) => {
    try {
      const res = await fetch('http://localhost:3001/api/admin/super/maintenance', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ isMaintenanceMode, announcementBanner: banner })
      });
      const data = await res.json();
      if (data.success) {
        setMaintenance(data.config);
        showAlert('success', `Maintenance mode is now ${isMaintenanceMode ? 'ACTIVE' : 'INACTIVE'}.`);
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleTriggerBackup = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/admin/super/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ description: 'Manual snapshot from Super Admin Suite.' })
      });
      const data = await res.json();
      if (data.success) {
        setBackups(prev => [data.backup, ...prev]);
        showAlert('success', `Backup archive "${data.backup.filename}" created.`);
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  const handleSupportImpersonate = async (userId: string) => {
    try {
      const res = await fetch('http://localhost:3001/api/admin/super/support/impersonate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ userId })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('success', `${data.message} Token: ${data.impersonationToken.slice(0, 16)}...`);
      }
    } catch (e: any) {
      showAlert('error', e.message);
    }
  };

  if (!isOpen) return null;

  const currentTabDef = TAB_DEFINITIONS.find(t => t.id === activeTab) || TAB_DEFINITIONS[0];
  const categories = ['Overview', 'Identity', 'Multi-Tenancy', 'Platform', 'Governance', 'Operations'] as const;

  return (
    <div style={styles.backdrop}>
      <div style={styles.modalContainer}>
        {/* TOP BAR */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={styles.badgeIcon}>
              <Crown size={22} color="#f0883e" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h1 style={styles.title}>Super Admin Command Suite</h1>
                <span style={styles.versionBadge}>22 Modules • SuperAdmin</span>
              </div>
              <p style={styles.subtitle}>
                Platform-Wide Modular Controls, Multi-Tenancy, Governance, Security &amp; Telemetry
              </p>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn} title="Close Super Admin Suite">
            <X size={18} />
          </button>
        </div>

        {/* FEEDBACK BANNER */}
        {alertNotice && (
          <div style={{
            ...styles.alertBanner,
            backgroundColor: alertNotice.type === 'success' ? 'rgba(63, 185, 80, 0.15)' : 'rgba(248, 81, 73, 0.15)',
            borderColor: alertNotice.type === 'success' ? '#238636' : '#da3633',
            color: alertNotice.type === 'success' ? '#3fb950' : '#f85149'
          }}>
            {alertNotice.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
            <span>{alertNotice.message}</span>
          </div>
        )}

        {/* MAIN BODY: SIDEBAR + CONTENT PANE */}
        <div style={styles.body}>
          {/* SIDEBAR NAVIGATION */}
          <div style={styles.sidebar}>
            {categories.map(cat => {
              const catTabs = TAB_DEFINITIONS.filter(t => t.category === cat);
              return (
                <div key={cat} style={styles.categorySection}>
                  <div style={styles.categoryTitle}>{cat}</div>
                  {catTabs.map(t => {
                    const IconComp = t.icon;
                    const isActive = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id)}
                        style={{
                          ...styles.tabBtn,
                          backgroundColor: isActive ? 'rgba(88, 166, 255, 0.12)' : 'transparent',
                          color: isActive ? '#58a6ff' : '#8b949e',
                          borderLeft: isActive ? '3px solid #58a6ff' : '3px solid transparent'
                        }}
                      >
                        <IconComp size={15} color={isActive ? '#58a6ff' : '#8b949e'} />
                        <span style={{ flex: 1, textAlign: 'left' }}>{t.title}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* CONTENT PANE */}
          <div style={styles.contentPane}>
            {/* Header of Active Tab */}
            <div style={styles.contentHeader}>
              <div>
                <h2 style={styles.activeTabTitle}>{currentTabDef.title}</h2>
                <p style={styles.activeTabDesc}>{currentTabDef.description}</p>
              </div>
              <button onClick={() => fetchTabPayload(activeTab)} disabled={loading} style={styles.refreshBtn}>
                <RefreshCw size={13} style={{ marginRight: 6 }} className={loading ? 'spin' : ''} />
                Refresh Data
              </button>
            </div>

            {/* TAB CONTENT RENDERERS */}
            <div style={styles.scrollArea}>
              {/* 1. DASHBOARD */}
              {activeTab === 'dashboard' && dashboardData && (
                <div style={styles.moduleGrid}>
                  <div style={styles.metricCard}>
                    <div style={styles.metricLabel}>Total Registered Users</div>
                    <div style={styles.metricValue}>{dashboardData.stats.totalUsers}</div>
                    <div style={styles.metricSub}>
                      {dashboardData.stats.superAdminsCount} SuperAdmin • {dashboardData.stats.adminsCount} Admin • {dashboardData.stats.developersCount} Dev
                    </div>
                  </div>
                  <div style={styles.metricCard}>
                    <div style={styles.metricLabel}>Active Modular Feature Flags</div>
                    <div style={{ ...styles.metricValue, color: '#3fb950' }}>
                      {dashboardData.stats.activeFeatureFlagsCount} / {dashboardData.stats.totalFeatureFlagsCount}
                    </div>
                    <div style={styles.metricSub}>100% Modularity Online</div>
                  </div>
                  <div style={styles.metricCard}>
                    <div style={styles.metricLabel}>Total Revenue (Invoiced)</div>
                    <div style={{ ...styles.metricValue, color: '#d29922' }}>
                      ${dashboardData.stats.totalRevenueUsd.toLocaleString()}
                    </div>
                    <div style={styles.metricSub}>{dashboardData.stats.organizationsCount} Organizations Active</div>
                  </div>
                  <div style={styles.metricCard}>
                    <div style={styles.metricLabel}>Server Health &amp; Uptime</div>
                    <div style={{ ...styles.metricValue, color: '#58a6ff' }}>
                      {Math.floor(dashboardData.health.uptimeSeconds / 60)}m uptime
                    </div>
                    <div style={styles.metricSub}>
                      RAM: {dashboardData.health.freeMemoryMb}MB / {dashboardData.health.totalMemoryMb}MB free
                    </div>
                  </div>
                </div>
              )}

              {/* 17. FEATURE FLAGS (MODULAR SOFTWARE ENGINE) */}
              {activeTab === 'feature_flags' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={styles.infoBox}>
                    <Flag size={16} color="#58a6ff" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '12px' }}>
                      Super Administrator Modular Feature Engine: Toggling any switch instantly enables or disables that runtime capability across the entire IDE and restricts access to underlying API endpoints.
                    </span>
                  </div>

                  <div style={styles.tableCard}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>Feature Module</th>
                          <th style={styles.th}>Category</th>
                          <th style={styles.th}>Description</th>
                          <th style={styles.th}>State</th>
                          <th style={styles.th}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {featureFlags.map(flag => (
                          <tr key={flag.id} style={styles.tr}>
                            <td style={styles.td}>
                              <div style={{ fontWeight: 600, color: '#f0f6fc', display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Flag size={14} color={flag.enabled ? '#3fb950' : '#8b949e'} />
                                {flag.name}
                              </div>
                              <code style={{ fontSize: '10.5px', color: '#8b949e' }}>{flag.id}</code>
                            </td>
                            <td style={styles.td}>
                              <span style={styles.categoryBadge}>{flag.category}</span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontSize: '12px', color: '#8b949e' }}>{flag.description}</span>
                            </td>
                            <td style={styles.td}>
                              <span style={{
                                fontSize: '11px',
                                fontWeight: 600,
                                color: flag.enabled ? '#3fb950' : '#f85149',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4
                              }}>
                                {flag.enabled ? '✓ Enabled' : '✕ Disabled'}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <button
                                onClick={() => handleToggleFeature(flag.id, !flag.enabled)}
                                style={{
                                  ...styles.actionBtn,
                                  backgroundColor: flag.enabled ? 'rgba(248, 81, 73, 0.15)' : 'rgba(63, 185, 80, 0.15)',
                                  color: flag.enabled ? '#f85149' : '#3fb950',
                                  borderColor: flag.enabled ? 'rgba(248, 81, 73, 0.4)' : 'rgba(63, 185, 80, 0.4)'
                                }}
                              >
                                {flag.enabled ? 'Disable' : 'Enable'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 2. USERS DIRECTORY (View, search, create, edit, suspend, activate, delete, reset access) */}
              {activeTab === 'users' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Top Bar: Search & Create */}
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={styles.searchBox}>
                      <Search size={14} color="#8b949e" />
                      <input
                        type="text"
                        placeholder="Search users by name, username, email, or role..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={styles.searchInput}
                        id="superadmin-user-search-input"
                      />
                    </div>
                    <button
                      onClick={() => setShowCreateUserModal(true)}
                      style={{
                        ...styles.primaryBtn,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 14px',
                        fontWeight: 600,
                        whiteSpace: 'nowrap'
                      }}
                      id="superadmin-create-user-btn"
                    >
                      <UserPlus size={14} />
                      <span>+ Create User</span>
                    </button>
                  </div>

                  {/* CREATE USER MODAL / DIALOG */}
                  {showCreateUserModal && (
                    <div style={{ ...styles.dialogCard, border: '1px solid #238636', backgroundColor: '#0d161f' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div style={{ fontWeight: 700, color: '#f0f6fc', display: 'flex', alignItems: 'center', gap: 8, fontSize: '14px' }}>
                          <UserPlus size={16} color="#3fb950" />
                          <span>Create New User Account</span>
                        </div>
                        <button onClick={() => setShowCreateUserModal(false)} style={{ background: 'transparent', border: 'none', color: '#8b949e', cursor: 'pointer' }}>
                          <X size={16} />
                        </button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                        <div>
                          <label style={styles.fieldLabel}>Username *</label>
                          <input
                            type="text"
                            placeholder="e.g. dev_sarah"
                            value={newUserData.username}
                            onChange={e => setNewUserData(prev => ({ ...prev, username: e.target.value }))}
                            style={styles.input}
                            id="create-user-username"
                          />
                        </div>
                        <div>
                          <label style={styles.fieldLabel}>Full Name</label>
                          <input
                            type="text"
                            placeholder="e.g. Sarah Jenkins"
                            value={newUserData.name}
                            onChange={e => setNewUserData(prev => ({ ...prev, name: e.target.value }))}
                            style={styles.input}
                            id="create-user-name"
                          />
                        </div>
                        <div>
                          <label style={styles.fieldLabel}>Email Address *</label>
                          <input
                            type="email"
                            placeholder="e.g. sarah@domain.com"
                            value={newUserData.email}
                            onChange={e => setNewUserData(prev => ({ ...prev, email: e.target.value }))}
                            style={styles.input}
                            id="create-user-email"
                          />
                        </div>
                        <div>
                          <label style={styles.fieldLabel}>Role Assignment</label>
                          <select
                            value={newUserData.role}
                            onChange={e => setNewUserData(prev => ({ ...prev, role: e.target.value as UserRole }))}
                            style={{ ...styles.input, cursor: 'pointer' }}
                            id="create-user-role"
                          >
                            <option value="Developer">Developer</option>
                            <option value="Student">Student</option>
                            <option value="Admin">Admin</option>
                            <option value="SuperAdmin">SuperAdmin</option>
                          </select>
                        </div>
                        <div style={{ gridColumn: 'span 2' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <label style={{ ...styles.fieldLabel, margin: 0 }}>Initial Password (Optional — Auto-generated if left blank)</label>
                            <button
                              type="button"
                              onClick={() => setNewUserData(prev => ({ ...prev, password: `Pass@${Math.random().toString(36).slice(-6)}!` }))}
                              style={{ background: 'transparent', border: 'none', color: '#58a6ff', fontSize: '11px', cursor: 'pointer', textDecoration: 'underline' }}
                            >
                              Generate Strong Password
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="Enter password (8+ chars) or leave empty for random"
                            value={newUserData.password}
                            onChange={e => setNewUserData(prev => ({ ...prev, password: e.target.value }))}
                            style={styles.input}
                            id="create-user-password"
                          />
                        </div>
                        <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                          <input
                            type="checkbox"
                            id="create-user-verified"
                            checked={newUserData.isEmailVerified}
                            onChange={e => setNewUserData(prev => ({ ...prev, isEmailVerified: e.target.checked }))}
                            style={{ cursor: 'pointer' }}
                          />
                          <label htmlFor="create-user-verified" style={{ fontSize: '12px', color: '#c9d1d9', cursor: 'pointer' }}>
                            Mark email as verified immediately (allow immediate login without verification email)
                          </label>
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button onClick={() => setShowCreateUserModal(false)} style={styles.secondaryBtn}>Cancel</button>
                        <button onClick={handleCreateUser} style={styles.primaryBtn} id="create-user-submit-btn">Create User Account</button>
                      </div>
                    </div>
                  )}

                  {/* EDIT USER MODAL / DIALOG */}
                  {editingUser && (
                    <div style={{ ...styles.dialogCard, border: '1px solid #1f6feb', backgroundColor: '#0d161f' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div style={{ fontWeight: 700, color: '#f0f6fc', display: 'flex', alignItems: 'center', gap: 8, fontSize: '14px' }}>
                          <Edit3 size={16} color="#58a6ff" />
                          <span>Edit User Profile: @{editingUser.username}</span>
                        </div>
                        <button onClick={() => setEditingUser(null)} style={{ background: 'transparent', border: 'none', color: '#8b949e', cursor: 'pointer' }}>
                          <X size={16} />
                        </button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                        <div>
                          <label style={styles.fieldLabel}>Full Name</label>
                          <input
                            type="text"
                            value={editUserData.name}
                            onChange={e => setEditUserData(prev => ({ ...prev, name: e.target.value }))}
                            style={styles.input}
                            id="edit-user-name"
                          />
                        </div>
                        <div>
                          <label style={styles.fieldLabel}>Email Address</label>
                          <input
                            type="email"
                            value={editUserData.email}
                            onChange={e => setEditUserData(prev => ({ ...prev, email: e.target.value }))}
                            style={styles.input}
                            id="edit-user-email"
                          />
                        </div>
                        <div>
                          <label style={styles.fieldLabel}>Role Assignment</label>
                          <select
                            value={editUserData.role}
                            onChange={e => setEditUserData(prev => ({ ...prev, role: e.target.value as UserRole }))}
                            style={{ ...styles.input, cursor: 'pointer' }}
                            id="edit-user-role"
                          >
                            <option value="Developer">Developer</option>
                            <option value="Student">Student</option>
                            <option value="Admin">Admin</option>
                            <option value="SuperAdmin">SuperAdmin</option>
                          </select>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8, paddingTop: 16 }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', color: '#c9d1d9', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={editUserData.isEmailVerified}
                              onChange={e => setEditUserData(prev => ({ ...prev, isEmailVerified: e.target.checked }))}
                            />
                            <span>Email Verified</span>
                          </label>
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button onClick={() => setEditingUser(null)} style={styles.secondaryBtn}>Cancel</button>
                        <button onClick={handleSaveEditUser} style={styles.primaryBtn} id="edit-user-save-btn">Save Changes</button>
                      </div>
                    </div>
                  )}

                  {/* RESET ACCESS MODAL / DIALOG */}
                  {resetAccessUser && (
                    <div style={{ ...styles.dialogCard, border: '1px solid #d29922', backgroundColor: '#18150f' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                        <div style={{ fontWeight: 700, color: '#f0f6fc', display: 'flex', alignItems: 'center', gap: 8, fontSize: '14px' }}>
                          <KeyRound size={16} color="#d29922" />
                          <span>Reset Access &amp; Credentials: @{resetAccessUser.username}</span>
                        </div>
                        <button onClick={() => setResetAccessUser(null)} style={{ background: 'transparent', border: 'none', color: '#8b949e', cursor: 'pointer' }}>
                          <X size={16} />
                        </button>
                      </div>
                      <p style={{ fontSize: '12px', color: '#8b949e', margin: '0 0 12px 0' }}>
                        Unlock user account, clear failed login attempts, revoke active authentication sessions, or assign a new password.
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '12px', color: '#c9d1d9', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={resetAccessData.unlock}
                            onChange={e => setResetAccessData(prev => ({ ...prev, unlock: e.target.checked }))}
                          />
                          <span>Unlock account &amp; clear failed login attempts</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '12px', color: '#c9d1d9', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={resetAccessData.clearSessions}
                            onChange={e => setResetAccessData(prev => ({ ...prev, clearSessions: e.target.checked }))}
                          />
                          <span>Revoke all active web &amp; API sessions (force immediate logout)</span>
                        </label>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <label style={{ ...styles.fieldLabel, margin: 0 }}>Set New Password (Optional, 8+ characters)</label>
                            <button
                              type="button"
                              onClick={() => setResetAccessData(prev => ({ ...prev, newPassword: `Chip@${Math.random().toString(36).slice(-6)}!` }))}
                              style={{ background: 'transparent', border: 'none', color: '#58a6ff', fontSize: '11px', cursor: 'pointer', textDecoration: 'underline' }}
                            >
                              Generate Password
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="Leave empty to keep existing password, or enter new password"
                            value={resetAccessData.newPassword}
                            onChange={e => setResetAccessData(prev => ({ ...prev, newPassword: e.target.value }))}
                            style={styles.input}
                            id="reset-access-password"
                          />
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button onClick={() => setResetAccessUser(null)} style={styles.secondaryBtn}>Cancel</button>
                        <button
                          onClick={handleApplyResetAccess}
                          style={{ ...styles.primaryBtn, backgroundColor: '#d29922' }}
                          id="reset-access-submit-btn"
                        >
                          Apply Access Reset
                        </button>
                      </div>
                    </div>
                  )}

                  {/* DELETE CONFIRMATION DIALOG */}
                  {deleteConfirmUser && (
                    <div style={{ ...styles.dialogCard, border: '1px solid #da3633', backgroundColor: '#1c1214' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                        <AlertTriangle size={18} color="#f85149" />
                        <div style={{ fontWeight: 700, color: '#f85149', fontSize: '14px' }}>
                          Confirm Permanent Deletion
                        </div>
                      </div>
                      <p style={{ fontSize: '12px', color: '#c9d1d9', margin: '0 0 14px 0' }}>
                        Are you sure you want to permanently delete user account <strong style={{ color: '#f0f6fc' }}>@{deleteConfirmUser.username}</strong> ({deleteConfirmUser.email})?
                        This will revoke all permissions, sessions, and remove user records from the platform. This action cannot be undone.
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button onClick={() => setDeleteConfirmUser(null)} style={styles.secondaryBtn}>Cancel</button>
                        <button
                          onClick={handleConfirmDeleteUser}
                          style={{ ...styles.primaryBtn, backgroundColor: '#da3633' }}
                          id="delete-user-confirm-btn"
                        >
                          Delete Account
                        </button>
                      </div>
                    </div>
                  )}

                  {/* USERS TABLE */}
                  <div style={styles.tableCard}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>User Account</th>
                          <th style={styles.th}>Role</th>
                          <th style={styles.th}>Email Verified</th>
                          <th style={styles.th}>Status</th>
                          <th style={styles.th}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users
                          .filter(u =>
                            !searchQuery ||
                            u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            u.role.toLowerCase().includes(searchQuery.toLowerCase())
                          )
                          .map(u => {
                            const isSuspended = Boolean((u as any).isSuspended);
                            const isLocked = Boolean(u.lockoutUntil && new Date(u.lockoutUntil) > new Date());
                            return (
                              <tr key={u.id} style={styles.tr}>
                                <td style={styles.td}>
                                  <div style={{ fontWeight: 600, color: '#f0f6fc' }}>{u.name}</div>
                                  <div style={{ fontSize: '11px', color: '#8b949e' }}>@{u.username} • {u.email}</div>
                                  <div style={{ fontSize: '10px', color: '#6e7681', marginTop: 2 }}>ID: {u.id}</div>
                                </td>
                                <td style={styles.td}>
                                  <span style={styles.roleBadge(u.role)}>{u.role}</span>
                                </td>
                                <td style={styles.td}>
                                  <span style={{ color: u.isEmailVerified ? '#3fb950' : '#d29922', fontSize: '11.5px', fontWeight: 600 }}>
                                    {u.isEmailVerified ? '✓ Verified' : '⚠ Pending'}
                                  </span>
                                </td>
                                <td style={styles.td}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <span style={{
                                      color: isSuspended ? '#f85149' : isLocked ? '#d29922' : '#3fb950',
                                      fontSize: '11.5px',
                                      fontWeight: 600
                                    }}>
                                      {isSuspended ? 'Suspended' : isLocked ? 'Locked Out' : 'Active'}
                                    </span>
                                    {u.failedLoginAttempts !== undefined && u.failedLoginAttempts > 0 && (
                                      <span style={{ fontSize: '10px', color: '#8b949e' }}>
                                        {u.failedLoginAttempts} failed attempt{u.failedLoginAttempts > 1 ? 's' : ''}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td style={styles.td}>
                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                                    {/* 1. ACTIVATE (Verify & Approve) */}
                                    {!u.isEmailVerified && (
                                      <button
                                        onClick={() => handleVerifyAndApproveUser(u.id)}
                                        title="Manually verify email and approve user account"
                                        style={{
                                          ...styles.smallActionBtn,
                                          backgroundColor: 'rgba(46, 160, 67, 0.2)',
                                          color: '#3fb950',
                                          borderColor: '#2ea043',
                                          fontWeight: 700
                                        }}
                                        className="btn-verify-approve"
                                      >
                                        ✓ Verify &amp; Approve
                                      </button>
                                    )}

                                    {/* 2. EDIT */}
                                    <button
                                      onClick={() => handleOpenEditUser(u)}
                                      style={{
                                        ...styles.smallActionBtn,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4
                                      }}
                                      title="Edit user details and role"
                                      className="btn-edit-user"
                                    >
                                      <Edit3 size={12} color="#58a6ff" />
                                      <span>Edit</span>
                                    </button>

                                    {/* 3. SUSPEND / ACTIVATE */}
                                    <button
                                      onClick={() => handleToggleSuspension(u.id, !isSuspended)}
                                      style={{
                                        ...styles.smallActionBtn,
                                        color: isSuspended ? '#3fb950' : '#f85149',
                                        borderColor: isSuspended ? 'rgba(63, 185, 80, 0.4)' : 'rgba(248, 81, 73, 0.4)'
                                      }}
                                      title={isSuspended ? "Activate account" : "Suspend account"}
                                      className="btn-toggle-suspend"
                                    >
                                      {isSuspended ? 'Activate' : 'Suspend'}
                                    </button>

                                    {/* 4. RESET ACCESS */}
                                    <button
                                      onClick={() => handleOpenResetAccess(u)}
                                      style={{
                                        ...styles.smallActionBtn,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        color: '#d29922',
                                        borderColor: 'rgba(210, 153, 34, 0.4)'
                                      }}
                                      title="Reset user access, unlock lockout, and change password"
                                      className="btn-reset-access"
                                    >
                                      <KeyRound size={12} color="#d29922" />
                                      <span>Reset Access</span>
                                    </button>

                                    {/* 5. DELETE */}
                                    <button
                                      onClick={() => handleOpenDeleteUser(u)}
                                      style={{
                                        ...styles.smallActionBtn,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        color: '#f85149',
                                        borderColor: 'rgba(248, 81, 73, 0.4)'
                                      }}
                                      title="Permanently delete user account"
                                      className="btn-delete-user"
                                    >
                                      <Trash2 size={12} color="#f85149" />
                                      <span>Delete</span>
                                    </button>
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

              {/* 3. ROLES & PERMISSIONS */}
              {activeTab === 'roles' && (
                <div style={styles.tableCard}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid #21262d', fontWeight: 600, color: '#f0f6fc' }}>
                    System Role Access Control Matrix
                  </div>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Permission</th>
                        <th style={styles.th}>SuperAdmin</th>
                        <th style={styles.th}>Admin</th>
                        <th style={styles.th}>Developer</th>
                        <th style={styles.th}>Student</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.keys(ROLE_PERMISSIONS.SuperAdmin).map((permKey) => (
                        <tr key={permKey} style={styles.tr}>
                          <td style={styles.td}><code>{permKey}</code></td>
                          <td style={styles.td}><Check size={14} color="#3fb950" /></td>
                          <td style={styles.td}>{(ROLE_PERMISSIONS.Admin as any)[permKey] ? <Check size={14} color="#3fb950" /> : <X size={14} color="#8b949e" />}</td>
                          <td style={styles.td}>{(ROLE_PERMISSIONS.Developer as any)[permKey] ? <Check size={14} color="#3fb950" /> : <X size={14} color="#8b949e" />}</td>
                          <td style={styles.td}>{(ROLE_PERMISSIONS.Student as any)[permKey] ? <Check size={14} color="#3fb950" /> : <X size={14} color="#8b949e" />}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 4. INSTITUTIONS / ORGANIZATIONS */}
              {activeTab === 'organizations' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={styles.dialogCard}>
                    <div style={{ fontWeight: 600, color: '#f0f6fc', marginBottom: 6 }}>Create New Institution / Organization</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        placeholder="e.g. Stanford Embedded Lab"
                        value={newOrgName}
                        onChange={(e) => setNewOrgName(e.target.value)}
                        style={{ ...styles.searchInput, border: '1px solid #30363d' }}
                      />
                      <button onClick={handleCreateOrg} style={styles.primaryBtn}>Create Institution</button>
                    </div>
                  </div>

                  <div style={styles.tableCard}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>Institution Name</th>
                          <th style={styles.th}>Plan Tier</th>
                          <th style={styles.th}>Capacity</th>
                          <th style={styles.th}>Status</th>
                          <th style={styles.th}>Admins</th>
                        </tr>
                      </thead>
                      <tbody>
                        {organizations.map(org => (
                          <tr key={org.id} style={styles.tr}>
                            <td style={styles.td}>
                              <div style={{ fontWeight: 600, color: '#f0f6fc' }}>{org.name}</div>
                              <div style={{ fontSize: '11px', color: '#8b949e' }}>ID: {org.id} • Slug: {org.slug}</div>
                            </td>
                            <td style={styles.td}><span style={styles.categoryBadge}>{org.planId}</span></td>
                            <td style={styles.td}>{org.currentUsersCount} / {org.maxUsers} users</td>
                            <td style={styles.td}><span style={{ color: '#3fb950', fontWeight: 600 }}>{org.status}</span></td>
                            <td style={styles.td}>{org.adminUserIds.length} assigned</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 6. SUBSCRIPTIONS & PLANS */}
              {activeTab === 'plans' && (
                <div style={styles.moduleGrid}>
                  {plans.map(p => (
                    <div key={p.id} style={styles.metricCard}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={styles.categoryBadge}>{p.tier}</span>
                        <span style={{ fontSize: '16px', fontWeight: 700, color: '#f0f6fc' }}>${p.priceMonthlyUsd}/mo</span>
                      </div>
                      <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f0f6fc', margin: '8px 0 4px 0' }}>{p.name}</h3>
                      <div style={{ fontSize: '12px', color: '#8b949e', marginBottom: 12 }}>
                        Up to {p.maxProjects} projects • {p.maxStorageMb}MB storage • {p.concurrentBuilds} concurrent builds
                      </div>
                      <div style={{ borderTop: '1px solid #21262d', paddingTop: 8, fontSize: '11.5px', color: '#c9d1d9' }}>
                        {p.features.map(f => <div key={f} style={{ marginBottom: 3 }}>✓ {f}</div>)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 7. BILLING */}
              {activeTab === 'billing' && (
                <div style={styles.tableCard}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Invoice #</th>
                        <th style={styles.th}>Institution</th>
                        <th style={styles.th}>Amount</th>
                        <th style={styles.th}>Status</th>
                        <th style={styles.th}>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billingRecords.map(b => (
                        <tr key={b.id} style={styles.tr}>
                          <td style={styles.td}><code>{b.invoiceNumber}</code></td>
                          <td style={styles.td}>{b.orgName}</td>
                          <td style={styles.td}>${b.amountUsd} {b.currency}</td>
                          <td style={styles.td}>
                            <span style={{ color: b.status === 'paid' ? '#3fb950' : '#d29922', fontWeight: 600 }}>{b.status}</span>
                          </td>
                          <td style={styles.td}>{new Date(b.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 8. SYSTEM SETTINGS */}
              {activeTab === 'settings' && systemSettings && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={styles.dialogCard}>
                    <div style={{ fontWeight: 600, color: '#f0f6fc', marginBottom: 8 }}>Global Platform Parameters</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div>
                        <label style={styles.fieldLabel}>Platform Display Name</label>
                        <input type="text" defaultValue={systemSettings.platformName} style={styles.input} />
                      </div>
                      <div>
                        <label style={styles.fieldLabel}>Support Contact Email</label>
                        <input type="email" defaultValue={systemSettings.supportEmail} style={styles.input} />
                      </div>
                      <div>
                        <label style={styles.fieldLabel}>Default Embedded Target Board</label>
                        <input type="text" defaultValue={systemSettings.defaultTarget} style={styles.input} />
                      </div>
                      <div>
                        <label style={styles.fieldLabel}>API Rate Limit (Requests/min)</label>
                        <input type="number" defaultValue={systemSettings.apiRateLimitPerMinute} style={styles.input} />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 9. SECURITY */}
              {activeTab === 'security' && securityPolicy && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={styles.dialogCard}>
                    <div style={{ fontWeight: 600, color: '#f0f6fc', marginBottom: 8 }}>Authentication &amp; Lockout Rules</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div>
                        <label style={styles.fieldLabel}>Minimum Password Length</label>
                        <input type="number" defaultValue={securityPolicy.passwordMinLength} style={styles.input} />
                      </div>
                      <div>
                        <label style={styles.fieldLabel}>Max Failed Attempts Before Lockout</label>
                        <input type="number" defaultValue={securityPolicy.maxFailedLoginAttempts} style={styles.input} />
                      </div>
                      <div>
                        <label style={styles.fieldLabel}>Lockout Duration (Minutes)</label>
                        <input type="number" defaultValue={securityPolicy.lockoutDurationMinutes} style={styles.input} />
                      </div>
                      <div>
                        <label style={styles.fieldLabel}>Session Inactivity Timeout (Minutes)</label>
                        <input type="number" defaultValue={securityPolicy.sessionTimeoutMinutes} style={styles.input} />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 10. AUDIT LOGS */}
              {activeTab === 'audit_logs' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '12px', color: '#8b949e' }}>Showing immutable administrative audit trail</div>
                    <a
                      href="http://localhost:3001/api/admin/super/audit-logs/export?format=csv"
                      target="_blank"
                      rel="noreferrer"
                      style={styles.secondaryBtn}
                    >
                      <Download size={13} style={{ marginRight: 6 }} /> Export Audit Logs (CSV)
                    </a>
                  </div>
                  <div style={styles.tableCard}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>Timestamp</th>
                          <th style={styles.th}>Actor</th>
                          <th style={styles.th}>Module</th>
                          <th style={styles.th}>Action</th>
                          <th style={styles.th}>Details</th>
                          <th style={styles.th}>IP</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLogs.slice(0, 50).map(log => (
                          <tr key={log.id} style={styles.tr}>
                            <td style={styles.td}><span style={{ fontSize: '11px', color: '#8b949e' }}>{new Date(log.timestamp).toLocaleTimeString()}</span></td>
                            <td style={styles.td}><span style={{ fontWeight: 600, color: '#f0f6fc' }}>{log.actorName}</span></td>
                            <td style={styles.td}><span style={styles.categoryBadge}>{log.module}</span></td>
                            <td style={styles.td}><code>{log.action}</code></td>
                            <td style={styles.td}><span style={{ fontSize: '11.5px', color: '#8b949e' }}>{log.details}</span></td>
                            <td style={styles.td}><code>{log.ip}</code></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 11. API / INTEGRATIONS */}
              {activeTab === 'api_keys' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={styles.dialogCard}>
                    <div style={{ fontWeight: 600, color: '#f0f6fc', marginBottom: 6 }}>Generate Platform Integration API Key</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        placeholder="e.g. Jenkins Automation Key"
                        value={newKeyName}
                        onChange={(e) => setNewKeyName(e.target.value)}
                        style={{ ...styles.searchInput, border: '1px solid #30363d' }}
                      />
                      <button onClick={handleCreateApiKey} style={styles.primaryBtn}>Generate Key</button>
                    </div>
                  </div>

                  <div style={styles.tableCard}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>Name</th>
                          <th style={styles.th}>Prefix</th>
                          <th style={styles.th}>Scopes</th>
                          <th style={styles.th}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {apiKeys.map(k => (
                          <tr key={k.id} style={styles.tr}>
                            <td style={styles.td}><span style={{ fontWeight: 600, color: '#f0f6fc' }}>{k.name}</span></td>
                            <td style={styles.td}><code>{k.keyPrefix}...</code></td>
                            <td style={styles.td}>{k.scopes.join(', ')}</td>
                            <td style={styles.td}><span style={{ color: '#3fb950', fontWeight: 600 }}>{k.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 14. SUPPORT & IMPERSONATION */}
              {activeTab === 'support' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={styles.infoBox}>
                    <UserCheck size={16} color="#d29922" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '12px' }}>
                      Super Admin Impersonation: Allows technical support to inspect student/developer projects for debugging. Every impersonation access is recorded in the immutable audit log.
                    </span>
                  </div>
                  <div style={styles.tableCard}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>User Account</th>
                          <th style={styles.th}>Role</th>
                          <th style={styles.th}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map(u => (
                          <tr key={u.id} style={styles.tr}>
                            <td style={styles.td}>{u.name} (@{u.username})</td>
                            <td style={styles.td}>{u.role}</td>
                            <td style={styles.td}>
                              <button onClick={() => handleSupportImpersonate(u.id)} style={styles.smallActionBtn}>
                                Impersonate User
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 15. STORAGE */}
              {activeTab === 'storage' && storageData && (
                <div style={styles.moduleGrid}>
                  <div style={styles.metricCard}>
                    <div style={styles.metricLabel}>Total Storage Quota</div>
                    <div style={styles.metricValue}>{(storageData.totalQuotaMb / 1024).toFixed(1)} GB</div>
                    <div style={styles.metricSub}>{storageData.usedMb} MB used ({storageData.availableMb} MB free)</div>
                  </div>
                  <div style={styles.metricCard}>
                    <div style={styles.metricLabel}>Firmware Binaries &amp; .elf</div>
                    <div style={styles.metricValue}>{storageData.breakdown.firmwareBinariesMb} MB</div>
                    <div style={styles.metricSub}>Compiler build outputs</div>
                  </div>
                  <div style={styles.metricCard}>
                    <div style={styles.metricLabel}>Source Code &amp; Repositories</div>
                    <div style={styles.metricValue}>{storageData.breakdown.projectSourceCodeMb} MB</div>
                    <div style={styles.metricSub}>User embedded C/C++ projects</div>
                  </div>
                </div>
              )}

              {/* 16. SYSTEM HEALTH */}
              {activeTab === 'system_health' && systemHealth && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={styles.moduleGrid}>
                    {systemHealth.services.map((s: any) => (
                      <div key={s.name} style={styles.metricCard}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: '11px', color: '#8b949e' }}>Latency: {s.latencyMs}ms</span>
                          <span style={{ color: '#3fb950', fontSize: '11px', fontWeight: 600 }}>● {s.status}</span>
                        </div>
                        <h4 style={{ color: '#f0f6fc', margin: '8px 0 0 0', fontSize: '13px' }}>{s.name}</h4>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 18. MAINTENANCE */}
              {activeTab === 'maintenance' && maintenance && (
                <div style={styles.dialogCard}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div>
                      <div style={{ fontWeight: 600, color: '#f0f6fc', fontSize: '15px' }}>Platform Maintenance Mode</div>
                      <div style={{ fontSize: '12px', color: '#8b949e' }}>
                        When activated, regular developers cannot run builds; SuperAdmins retain full access.
                      </div>
                    </div>
                    <button
                      onClick={() => handleMaintenanceToggle(!maintenance.isMaintenanceMode, maintenance.announcementBanner)}
                      style={{
                        ...styles.actionBtn,
                        backgroundColor: maintenance.isMaintenanceMode ? '#da3633' : '#238636',
                        color: '#ffffff'
                      }}
                    >
                      {maintenance.isMaintenanceMode ? 'Deactivate Maintenance' : 'Activate Maintenance'}
                    </button>
                  </div>
                  <div>
                    <label style={styles.fieldLabel}>Broadcast Announcement Message</label>
                    <input
                      type="text"
                      defaultValue={maintenance.announcementBanner}
                      placeholder="e.g. Scheduled GCC Toolchain Upgrade on Sunday at 02:00 UTC."
                      onBlur={(e) => handleMaintenanceToggle(maintenance.isMaintenanceMode, e.target.value)}
                      style={styles.input}
                    />
                  </div>
                </div>
              )}

              {/* 19. BACKUPS */}
              {activeTab === 'backups' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '12px', color: '#8b949e' }}>Automated database snapshots and recovery points</div>
                    <button onClick={handleTriggerBackup} style={styles.primaryBtn}>
                      <RefreshCw size={13} style={{ marginRight: 6 }} /> Create Snapshot Now
                    </button>
                  </div>
                  <div style={styles.tableCard}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>Archive Filename</th>
                          <th style={styles.th}>Size</th>
                          <th style={styles.th}>Status</th>
                          <th style={styles.th}>Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {backups.map(b => (
                          <tr key={b.id} style={styles.tr}>
                            <td style={styles.td}><code>{b.filename}</code></td>
                            <td style={styles.td}>{(b.sizeBytes / 1024 / 1024).toFixed(2)} MB</td>
                            <td style={styles.td}><span style={{ color: '#3fb950', fontWeight: 600 }}>{b.status}</span></td>
                            <td style={styles.td}>{new Date(b.createdAt).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 20. REPORTS */}
              {activeTab === 'reports' && (
                <div style={styles.moduleGrid}>
                  {['users', 'revenue', 'builds', 'security'].map(rep => (
                    <div key={rep} style={styles.metricCard}>
                      <div style={styles.metricLabel}>{rep.toUpperCase()} REPORT</div>
                      <div style={{ margin: '10px 0', fontSize: '13px', color: '#f0f6fc' }}>
                        Executive Summary &amp; Usage Telemetry
                      </div>
                      <a
                        href={`http://localhost:3001/api/admin/super/reports?type=${rep}`}
                        target="_blank"
                        rel="noreferrer"
                        style={styles.secondaryBtn}
                      >
                        <Download size={12} style={{ marginRight: 4 }} /> Download Report
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {/* 21. COMPLIANCE */}
              {activeTab === 'compliance' && compliance && (
                <div style={styles.dialogCard}>
                  <div style={{ fontWeight: 600, color: '#f0f6fc', marginBottom: 8 }}>Legal &amp; Privacy Compliance Settings</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={styles.fieldLabel}>Privacy Policy Version</label>
                      <input type="text" defaultValue={compliance.privacyPolicyVersion} style={styles.input} />
                    </div>
                    <div>
                      <label style={styles.fieldLabel}>Data Retention Threshold (Days)</label>
                      <input type="number" defaultValue={compliance.dataRetentionDays} style={styles.input} />
                    </div>
                  </div>
                </div>
              )}

              {/* 22. ADMIN MANAGEMENT */}
              {activeTab === 'admin_management' && (
                <div style={styles.tableCard}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid #21262d', fontWeight: 600, color: '#f0f6fc' }}>
                    Super Administrators &amp; Operations Leads
                  </div>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Administrator</th>
                        <th style={styles.th}>Role</th>
                        <th style={styles.th}>Email</th>
                        <th style={styles.th}>Last Login</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.filter(u => u.role === 'SuperAdmin' || u.role === 'Admin').map(u => (
                        <tr key={u.id} style={styles.tr}>
                          <td style={styles.td}>
                            <div style={{ fontWeight: 600, color: '#f0f6fc' }}>{u.name}</div>
                            <div style={{ fontSize: '11px', color: '#8b949e' }}>@{u.username}</div>
                          </td>
                          <td style={styles.td}><span style={styles.roleBadge(u.role)}>{u.role}</span></td>
                          <td style={styles.td}>{u.email}</td>
                          <td style={styles.td}>{u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div style={styles.footer}>
          <span style={{ fontSize: '11.5px', color: '#8b949e' }}>
            ChipCraftLab • EmbedXLab Enterprise Governance Suite • All actions audited
          </span>
          <button onClick={onClose} style={styles.secondaryBtn}>
            Close Command Center
          </button>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, any> = {
  backdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999
  },
  modalContainer: {
    width: '92vw',
    maxWidth: '1360px',
    height: '88vh',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 24px 64px rgba(0, 0, 0, 0.8)',
    overflow: 'hidden'
  },
  header: {
    padding: '16px 24px',
    borderBottom: '1px solid #21262d',
    backgroundColor: '#161b22',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  badgeIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    backgroundColor: 'rgba(240, 136, 62, 0.12)',
    border: '1px solid rgba(240, 136, 62, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: '18px',
    fontWeight: 700,
    color: '#f0f6fc',
    margin: 0
  },
  versionBadge: {
    fontSize: '11px',
    fontWeight: 600,
    backgroundColor: 'rgba(240, 136, 62, 0.15)',
    color: '#f0883e',
    border: '1px solid rgba(240, 136, 62, 0.4)',
    padding: '2px 8px',
    borderRadius: '12px'
  },
  subtitle: {
    fontSize: '12px',
    color: '#8b949e',
    margin: 0
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    color: '#8b949e',
    cursor: 'pointer',
    padding: '6px',
    borderRadius: '6px'
  },
  alertBanner: {
    padding: '8px 24px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '12.5px',
    fontWeight: 500,
    borderBottom: '1px solid'
  },
  body: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden'
  },
  sidebar: {
    width: '260px',
    borderRight: '1px solid #21262d',
    backgroundColor: '#090d13',
    overflowY: 'auto',
    padding: '12px 8px'
  },
  categorySection: {
    marginBottom: '16px'
  },
  categoryTitle: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#6e7681',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    padding: '4px 10px 6px 10px'
  },
  tabBtn: {
    width: '100%',
    padding: '7px 10px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '2px',
    transition: 'all 0.15s ease'
  },
  contentPane: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#0d1117',
    overflow: 'hidden'
  },
  contentHeader: {
    padding: '16px 24px',
    borderBottom: '1px solid #21262d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#161b22'
  },
  activeTabTitle: {
    fontSize: '16px',
    fontWeight: 600,
    color: '#f0f6fc',
    margin: 0
  },
  activeTabDesc: {
    fontSize: '12px',
    color: '#8b949e',
    margin: 0
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    borderRadius: '6px',
    color: '#c9d1d9',
    fontSize: '11.5px',
    fontWeight: 500,
    padding: '5px 12px',
    cursor: 'pointer'
  },
  scrollArea: {
    flex: 1,
    overflowY: 'auto',
    padding: '20px 24px'
  },
  moduleGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '14px'
  },
  metricCard: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    padding: '16px'
  },
  metricLabel: {
    fontSize: '11.5px',
    fontWeight: 600,
    color: '#8b949e',
    marginBottom: '6px'
  },
  metricValue: {
    fontSize: '22px',
    fontWeight: 700,
    color: '#f0f6fc',
    marginBottom: '4px'
  },
  metricSub: {
    fontSize: '11px',
    color: '#6e7681'
  },
  tableCard: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    overflow: 'hidden'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left'
  },
  th: {
    padding: '10px 14px',
    fontSize: '11.5px',
    fontWeight: 600,
    color: '#8b949e',
    borderBottom: '1px solid #30363d',
    backgroundColor: '#0d1117'
  },
  tr: {
    borderBottom: '1px solid #21262d'
  },
  td: {
    padding: '10px 14px',
    fontSize: '12px',
    color: '#c9d1d9'
  },
  categoryBadge: {
    fontSize: '10.5px',
    fontWeight: 600,
    backgroundColor: 'rgba(88, 166, 255, 0.1)',
    color: '#58a6ff',
    border: '1px solid rgba(88, 166, 255, 0.3)',
    borderRadius: '4px',
    padding: '2px 6px'
  },
  roleBadge: (role: UserRole) => ({
    fontSize: '10.5px',
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: '10px',
    backgroundColor: role === 'SuperAdmin' ? 'rgba(240, 136, 62, 0.2)' : role === 'Admin' ? 'rgba(163, 113, 247, 0.2)' : 'rgba(56, 139, 253, 0.2)',
    color: role === 'SuperAdmin' ? '#f0883e' : role === 'Admin' ? '#d2a8ff' : '#58a6ff',
    border: `1px solid ${role === 'SuperAdmin' ? '#f0883e' : role === 'Admin' ? '#d2a8ff' : '#58a6ff'}`
  }),
  actionBtn: {
    padding: '4px 10px',
    fontSize: '11px',
    fontWeight: 600,
    borderRadius: '4px',
    border: '1px solid',
    cursor: 'pointer'
  },
  smallActionBtn: {
    padding: '3px 8px',
    fontSize: '11px',
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    color: '#c9d1d9',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '6px 12px',
    flex: 1
  },
  searchInput: {
    background: 'transparent',
    border: 'none',
    color: '#f0f6fc',
    fontSize: '12.5px',
    outline: 'none',
    width: '100%'
  },
  dialogCard: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    padding: '16px'
  },
  fieldLabel: {
    fontSize: '11px',
    fontWeight: 600,
    color: '#8b949e',
    marginBottom: '4px',
    display: 'block'
  },
  input: {
    width: '100%',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '6px',
    color: '#f0f6fc',
    padding: '6px 10px',
    fontSize: '12px',
    boxSizing: 'border-box',
    outline: 'none'
  },
  infoBox: {
    backgroundColor: 'rgba(56, 139, 253, 0.08)',
    border: '1px solid rgba(56, 139, 253, 0.25)',
    borderRadius: '6px',
    padding: '10px 14px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    color: '#c9d1d9'
  },
  primaryBtn: {
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: 600,
    padding: '6px 14px',
    cursor: 'pointer'
  },
  secondaryBtn: {
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    borderRadius: '6px',
    color: '#c9d1d9',
    fontSize: '12px',
    fontWeight: 500,
    padding: '6px 14px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none'
  },
  footer: {
    padding: '12px 24px',
    borderTop: '1px solid #21262d',
    backgroundColor: '#161b22',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  }
};
