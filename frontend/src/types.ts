export type FrameworkType = 'mbed' | 'cmsis' | 'hal' | 'esp-idf' | 'arduino' | 'baremetal' | 'micropython';

export interface TargetProgrammerSpec {
  id: string;
  name: string;
  tool: 'esptool' | 'avrdude' | 'arduino-cli' | 'dfu-util' | 'stlink' | 'cmsis-dap' | 'uf2' | 'jlink';
  protocol: string;
  baudRate?: number;
  interface: 'serial' | 'mass-storage' | 'swd' | 'dfu' | 'jtag';
  description: string;
}

export interface MbedTarget {
  id: string;
  name: string;
  vendor: string;
  mcu: string;
  description: string;
  programmer?: TargetProgrammerSpec;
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

export interface MemorySection {
  name: string;
  address: string;
  size: number;
  type: 'flash' | 'ram';
}

export interface SymbolEntry {
  name: string;
  size: number;
  address: string;
  file?: string;
}

export interface MemoryMapAnalysis {
  target: string;
  totalFlash: number;
  usedFlash: number;
  freeFlash: number;
  flashPercent: number;

  totalRam: number;
  usedRam: number;
  freeRam: number;
  ramPercent: number;

  sections: MemorySection[];
  topSymbols: SymbolEntry[];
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
  memoryMap?: MemoryMapAnalysis;
  errorSummary?: string;
}

// CMSIS-SVD Types
export interface SvdField {
  name: string;
  description?: string;
  bitOffset: number;
  bitWidth: number;
  value?: number;
}

export interface SvdRegister {
  name: string;
  description?: string;
  addressOffset: number;
  absoluteAddress: number;
  size: number;
  access: 'read-only' | 'write-only' | 'read-write';
  resetValue: number;
  currentValue?: number;
  fields: SvdField[];
}

export interface SvdPeripheral {
  name: string;
  description?: string;
  groupName?: string;
  baseAddress: number;
  registers: SvdRegister[];
}

export interface SvdDevice {
  name: string;
  vendor?: string;
  description?: string;
  peripherals: SvdPeripheral[];
}

export interface IncludeNode {
  name: string;
  path: string;
  isDir: boolean;
  category?: 'cmsis' | 'mbed' | 'target' | 'driver' | 'user';
  description?: string;
  children?: IncludeNode[];
}

export interface SdkPackage {
  id: string;
  name: string;
  vendor: string;
  version: string;
  description: string;
  category: 'cmsis' | 'hal' | 'middleware';
  url: string;
  repo: string;
  targetFilter: string[];
  extractSubdir?: string;
  includes: string[];
  status?: 'installed' | 'available' | 'downloading' | 'error';
  progressPercent?: number;
  statusMessage?: string;
  sizeBytes?: number;
  installedPath?: string;
  isCustom?: boolean;
}

// Git & Version Control Types
export interface GitFileStatus {
  path: string;
  indexStatus: string;
  workingTreeStatus: string;
  isStaged: boolean;
}

export interface GitRepoStatus {
  isRepo: boolean;
  branch: string;
  ahead: number;
  behind: number;
  files: GitFileStatus[];
  stagedCount: number;
  unstagedCount: number;
  untrackedCount: number;
  isClean: boolean;
  remoteUrl?: string;
}

export interface GitCommitEntry {
  hash: string;
  author: string;
  date: string;
  message: string;
}

export interface GitHubUser {
  login: string;
  id: number;
  avatar_url: string;
  name: string;
  html_url: string;
  public_repos: number;
}

export type ThemePreset = 'dark' | 'tokyo-night' | 'cyberpunk' | 'light' | 'high-contrast';

export interface UserSettings {
  theme: ThemePreset;
  accentColor: string;
  editorFontSize: number;
  editorTabSize: number;
  monacoTheme: string;
  githubToken?: string;
  githubUser?: {
    login: string;
    avatar_url: string;
    name: string;
  };
}

// In-IDE AI Assistant Types
export type AIProvider = 'gemini' | 'openai' | 'anthropic' | 'ollama' | 'offline' | 'offline-expert';

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  error?: string;
  model?: string;
  provider?: AIProvider;
  isOffline?: boolean;
  source?: string;
}

export interface AISettings {
  provider: AIProvider;
  model: string;
  apiKey?: string;
  ollamaUrl?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AIChatContext {
  target?: string;
  framework?: string;
  filePath?: string;
  fileContent?: string;
  selectedCode?: string;
  compilerDiagnostics?: CompilerDiagnostic[];
  compilerErrorLog?: string;
}

export interface AIModelCategory {
  provider: AIProvider;
  models: string[];
  connected: boolean;
}

export interface SearchResult {
  file: string;
  line: number;
  content: string;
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
  failedLoginAttempts: number;
  lockoutUntil?: string | null;
  isSuspended?: boolean;
  createdAt: string;
  lastLogin?: string;
  lastLoginIp?: string;
  updatedAt?: string;
}

export type SafeUser = Omit<UserAccount, 'passwordHash' | 'passwordSalt'>;
