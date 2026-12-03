export interface MbedTarget {
  id: string;
  name: string;
  vendor: string;
  mcu: string;
  description: string;
  supportedProfiles?: string[];
}

export interface TargetVendorGroup {
  vendor: string;
  targets: MbedTarget[];
}

export interface ProjectFile {
  name: string;
  path: string;
  isDir: boolean;
  content?: string;
  children?: ProjectFile[];
}

export type FrameworkType = 'mbed' | 'cmsis' | 'hal' | 'esp-idf' | 'arduino' | 'baremetal' | 'micropython';

export interface ProjectTargetOptions {
  target: string;
  mcu: string;
  vendor: string;
  core: string;
  clockSpeedMhz: number;
  fpuType: 'none' | 'softfp' | 'fpv4-sp-d16' | 'fpv5-d16' | 'hardfp';
  instructionSet: 'thumb' | 'arm';
  endianness: 'little' | 'big';
  flashSizeKb: number;
  ramSizeKb: number;
  flashBaseAddress: string;
  ramBaseAddress: string;
}

export interface ProjectCppOptions {
  optimizationLevel: '-O0' | '-O1' | '-O2' | '-O3' | '-Os' | '-Og';
  cStandard: 'c99' | 'c11' | 'c17' | 'gnu99' | 'gnu11';
  cppStandard: 'c++11' | 'c++14' | 'c++17' | 'c++20' | 'gnu++14' | 'gnu++17';
  warnings: {
    all: boolean;
    extra: boolean;
    error: boolean;
    pedantic: boolean;
    shadow: boolean;
  };
  defines: string[];
  includePaths: string[];
  strictIso: boolean;
  enableExceptions: boolean;
  enableRtti: boolean;
  floatPrintf: boolean;
  charIsSigned: boolean;
}

export interface ProjectLinkerOptions {
  linkerScriptMode: 'auto' | 'custom';
  customLinkerScript: string;
  garbageCollectSections: boolean;
  generateMapFile: boolean;
  printMemoryUsage: boolean;
  linkMathLib: boolean;
  enableSemihosting: boolean;
  nanoSpecs: boolean;
  customLinkerFlags: string;
}

export interface ProjectDebuggerOptions {
  probeType: 'stlink' | 'cmsis-dap' | 'jlink' | 'openocd' | 'pyocd';
  gdbPort: number;
  interfaceSpeedKhz: number;
  resetType: 'sysresetreq' | 'vectreset' | 'hardware' | 'software';
  verifyFlash: boolean;
  runToMainOnHalt: boolean;
  enableRttLogging: boolean;
  svdFile: string;
}

export interface ProjectUserCustomOptions {
  preBuildCommand: string;
  postBuildCommand: string;
  customCmakeFlags: string;
  customCompilerFlags: string;
  generateHex: boolean;
  generateBin: boolean;
  generateDisassembly: boolean;
}

export interface ProjectSettings {
  target: ProjectTargetOptions;
  cpp: ProjectCppOptions;
  linker: ProjectLinkerOptions;
  debugger: ProjectDebuggerOptions;
  user: ProjectUserCustomOptions;
}

export interface ProjectMetadata {
  id: string;
  name: string;
  target: string;
  framework?: FrameworkType;
  buildType: 'Develop' | 'Debug' | 'Release';
  settings?: ProjectSettings;
  ownerId?: string;
  userId?: string;
  ownerUsername?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompilerDiagnostic {
  file: string;
  line: number;
  column: number;
  severity: 'error' | 'warning' | 'info' | 'note';
  message: string;
  raw: string;
}

export interface BuildJobArtifact {
  name: string;
  type: 'elf' | 'hex' | 'bin' | 'map';
  path: string;
  sizeBytes: number;
}

export interface DebugState {
  isActive: boolean;
  isPaused: boolean;
  projectId?: string;
  target?: string;
  currentFile?: string;
  currentFileFull?: string;
  currentLine?: number;
}

export interface BuildJob {
  id: string;
  projectId: string;
  projectName: string;
  target: string;
  framework?: FrameworkType;
  buildType: 'Develop' | 'Debug' | 'Release';
  status: 'queued' | 'building' | 'successful' | 'failed' | 'cancelled' | 'timeout';
  startTime?: string;
  endTime?: string;
  durationMs?: number;
  exitCode?: number | null;
  outputLog: string;
  diagnostics: CompilerDiagnostic[];
  artifacts: BuildJobArtifact[];
  memoryMap?: any;
  errorSummary?: string;
}

export interface IncludeNode {
  name: string;
  path: string;
  isDir: boolean;
  category?: 'cmsis' | 'mbed' | 'target' | 'driver' | 'user';
  description?: string;
  children?: IncludeNode[];
}

export type UserRole = 'SuperAdmin' | 'Admin' | 'Developer' | 'Student' | 'User';

export interface RolePermissions {
  canAccessSuperAdminSuite: boolean;
  canManageFeatureFlags: boolean;
  canManageOrganizations: boolean;
  canManageBilling: boolean;
  canViewAuditLogs: boolean;
  canManageUsers: boolean;
  canDeleteUsers: boolean;
  canViewSystemStats: boolean;
  canManageSystemSettings: boolean;
  canDeleteAnyProject: boolean;
  canInstallGlobalPackages: boolean;
  canCreateProjects: boolean;
  canEditOwnProjects: boolean;
  canBuildAndFlash: boolean;
  canDebug: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  SuperAdmin: {
    canAccessSuperAdminSuite: true,
    canManageFeatureFlags: true,
    canManageOrganizations: true,
    canManageBilling: true,
    canViewAuditLogs: true,
    canManageUsers: true,
    canDeleteUsers: true,
    canViewSystemStats: true,
    canManageSystemSettings: true,
    canDeleteAnyProject: true,
    canInstallGlobalPackages: true,
    canCreateProjects: true,
    canEditOwnProjects: true,
    canBuildAndFlash: true,
    canDebug: true
  },
  Admin: {
    canAccessSuperAdminSuite: false,
    canManageFeatureFlags: false,
    canManageOrganizations: false,
    canManageBilling: false,
    canViewAuditLogs: true,
    canManageUsers: true,
    canDeleteUsers: true,
    canViewSystemStats: true,
    canManageSystemSettings: true,
    canDeleteAnyProject: true,
    canInstallGlobalPackages: true,
    canCreateProjects: true,
    canEditOwnProjects: true,
    canBuildAndFlash: true,
    canDebug: true
  },
  Developer: {
    canAccessSuperAdminSuite: false,
    canManageFeatureFlags: false,
    canManageOrganizations: false,
    canManageBilling: false,
    canViewAuditLogs: false,
    canManageUsers: false,
    canDeleteUsers: false,
    canViewSystemStats: false,
    canManageSystemSettings: false,
    canDeleteAnyProject: false,
    canInstallGlobalPackages: false,
    canCreateProjects: true,
    canEditOwnProjects: true,
    canBuildAndFlash: true,
    canDebug: true
  },
  User: {
    canAccessSuperAdminSuite: false,
    canManageFeatureFlags: false,
    canManageOrganizations: false,
    canManageBilling: false,
    canViewAuditLogs: false,
    canManageUsers: false,
    canDeleteUsers: false,
    canViewSystemStats: false,
    canManageSystemSettings: false,
    canDeleteAnyProject: false,
    canInstallGlobalPackages: false,
    canCreateProjects: true,
    canEditOwnProjects: true,
    canBuildAndFlash: true,
    canDebug: true
  },
  Student: {
    canAccessSuperAdminSuite: false,
    canManageFeatureFlags: false,
    canManageOrganizations: false,
    canManageBilling: false,
    canViewAuditLogs: false,
    canManageUsers: false,
    canDeleteUsers: false,
    canViewSystemStats: false,
    canManageSystemSettings: false,
    canDeleteAnyProject: false,
    canInstallGlobalPackages: false,
    canCreateProjects: true,
    canEditOwnProjects: true,
    canBuildAndFlash: true,
    canDebug: false
  }
};

// ==========================================
// 22 SUPER ADMIN MODULE DATA MODELS
// ==========================================

export interface FeatureFlag {
  id: string;
  name: string;
  category: 'Editor & IDE' | 'Hardware & Debug' | 'Compiler & Build' | 'Version Control' | 'Intelligence & AI' | 'Learning & Resources';
  description: string;
  enabled: boolean;
  iconName?: string;
  affectedRoutes?: string[];
  requiresRestart?: boolean;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  planId: string;
  status: 'active' | 'suspended' | 'pending';
  contactEmail: string;
  maxUsers: number;
  currentUsersCount: number;
  adminUserIds: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  tier: 'Free' | 'Academic' | 'Professional' | 'Enterprise';
  priceMonthlyUsd: number;
  priceAnnualUsd: number;
  maxProjects: number;
  maxStorageMb: number;
  concurrentBuilds: number;
  aiTokensPerDay: number;
  features: string[];
  isActive: boolean;
}

export interface BillingRecord {
  id: string;
  orgId: string;
  orgName: string;
  amountUsd: number;
  currency: string;
  status: 'paid' | 'pending' | 'failed' | 'refunded';
  invoiceNumber: string;
  paymentMethod: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  createdAt: string;
  paidAt?: string;
  refundedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  details: string;
  ip: string;
  severity: 'info' | 'warn' | 'critical';
}

export interface SecurityPolicy {
  mfaRequired: boolean;
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireNumbers: boolean;
  passwordRequireSymbols: boolean;
  sessionTimeoutMinutes: number;
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  ipRestrictionsEnabled: boolean;
  ipAllowlist: string[];
}

export interface GlobalSystemSettings {
  platformName: string;
  supportEmail: string;
  defaultTheme: string;
  defaultTarget: string;
  allowPublicRegistration: boolean;
  requireEmailVerification: boolean;
  maxUploadSizeBytes: number;
  defaultProjectQuota: number;
  apiRateLimitPerMinute: number;
}

export interface MaintenanceConfig {
  isMaintenanceMode: boolean;
  announcementBanner: string;
  announcementType: 'info' | 'warning' | 'critical';
  scheduledMaintenanceStart?: string | null;
  scheduledMaintenanceEnd?: string | null;
  allowedRolesDuringMaintenance: UserRole[];
}

export interface BackupRecord {
  id: string;
  filename: string;
  createdAt: string;
  sizeBytes: number;
  status: 'completed' | 'in_progress' | 'failed';
  checksum: string;
  description: string;
  modulesIncluded: string[];
}

export interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  keyHash: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  status: 'active' | 'revoked';
}

export interface NotificationTemplate {
  id: string;
  code: string;
  title: string;
  channel: 'email' | 'in_app' | 'sms';
  subject: string;
  bodyTemplate: string;
  lastEditedBy?: string;
  updatedAt: string;
}

export interface LegalComplianceConfig {
  privacyPolicyVersion: string;
  termsOfServiceVersion: string;
  cookiePolicyVersion: string;
  gdprConsentRequired: boolean;
  telemetryOptOutAllowed: boolean;
  dataRetentionDays: number;
  lastAuditDate: string;
}

export type AuthProvider = 'local' | 'google' | 'github';

export interface UserAccount {
  id: string;
  username: string;
  name: string;
  email: string;
  passwordHash?: string;
  passwordSalt?: string;
  authProvider: AuthProvider;
  googleId?: string;
  avatarUrl?: string;
  role: UserRole;
  permissions: RolePermissions;
  isEmailVerified: boolean;
  verificationToken?: string | null;
  verificationTokenExpires?: string | null;
  failedLoginAttempts: number;
  lockoutUntil?: string | null;
  isSuspended?: boolean;
  createdAt: string;
  lastLogin?: string;
  lastLoginIp?: string;
  updatedAt?: string;
}

export type SafeUser = Omit<UserAccount, 'passwordHash' | 'passwordSalt' | 'verificationToken'>;

export interface AuthSession {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  ip?: string;
  userAgent?: string;
}

