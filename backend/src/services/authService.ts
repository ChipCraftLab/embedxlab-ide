import fs from 'fs-extra';
import path from 'path';
import crypto from 'crypto';
import os from 'os';
import { UserAccount, SafeUser, UserRole, RolePermissions, ROLE_PERMISSIONS, AuthSession } from '../types';
import { emailService } from './emailService';

const DB_DIR = path.resolve(process.cwd(), '../data');
const USERS_FILE = path.join(DB_DIR, 'users.json');
const SESSIONS_FILE = path.join(DB_DIR, 'sessions.json');

// Dummy salt & hash for timing attack mitigation on nonexistent users
const DUMMY_SALT = crypto.randomBytes(16).toString('hex');
const DUMMY_HASH = crypto.pbkdf2Sync('dummy_password_timing_pad', DUMMY_SALT, 10000, 64, 'sha512').toString('hex');

class AuthService {
  private users: UserAccount[] = [];
  private sessions: Map<string, AuthSession> = new Map();

  constructor() {
    fs.ensureDirSync(DB_DIR);
    this.loadUsers();
    this.loadSessions();
  }

  private loadUsers() {
    if (fs.existsSync(USERS_FILE)) {
      try {
        const rawUsers: any[] = fs.readJsonSync(USERS_FILE);
        this.users = rawUsers.map(u => {
          const role: UserRole = u.role && ROLE_PERMISSIONS[u.role as UserRole] ? (u.role as UserRole) : 'Developer';
          return {
            ...u,
            role,
            permissions: u.permissions || ROLE_PERMISSIONS[role],
            authProvider: u.authProvider || 'local',
            isEmailVerified: u.isEmailVerified !== undefined ? u.isEmailVerified : (u.role === 'Admin'),
            failedLoginAttempts: u.failedLoginAttempts || 0,
            lockoutUntil: u.lockoutUntil || null
          };
        });
      } catch (e) {
        console.error('Failed to load users DB, reinitializing:', e);
        this.users = [];
      }
    }

    let modified = false;

    // 1. Ensure default Admin account exists with SuperAdmin role
    let adminUser = this.users.find(u => u.username.toLowerCase() === 'admin');
    if (!adminUser) {
      const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
      if (process.env.NODE_ENV === 'production' && !process.env.ADMIN_PASSWORD) {
        console.warn('[SECURITY WARNING] ADMIN_PASSWORD not set in production! Using default seed password — change immediately.');
      }
      const salt = this.generateSalt();
      adminUser = {
        id: 'usr_admin_001',
        username: 'admin',
        name: 'System Administrator',
        email: 'admin@embedxlab.io',
        passwordSalt: salt,
        passwordHash: this.hashPassword(adminPassword, salt),
        authProvider: 'local',
        role: 'SuperAdmin',
        permissions: ROLE_PERMISSIONS.SuperAdmin,
        isEmailVerified: true,
        failedLoginAttempts: 0,
        lockoutUntil: null,
        createdAt: new Date().toISOString()
      };
      this.users.unshift(adminUser);
      modified = true;
    } else if (adminUser.role !== 'SuperAdmin') {
      adminUser.role = 'SuperAdmin';
      adminUser.permissions = ROLE_PERMISSIONS.SuperAdmin;
      modified = true;
    }

    // 2. Ensure default Demo developer user exists (unless disabled in production)
    let demoUser = this.users.find(u => u.username.toLowerCase() === 'demo');
    if (!demoUser && process.env.DISABLE_DEMO_USER !== 'true') {
      const demoPassword = process.env.DEMO_PASSWORD || 'demo';
      const salt = this.generateSalt();
      demoUser = {
        id: 'usr_demo_001',
        username: 'demo',
        name: 'EmbedXLab Demo Engineer',
        email: 'demo@embedxlab.io',
        passwordSalt: salt,
        passwordHash: this.hashPassword(demoPassword, salt),
        authProvider: 'local',
        role: 'Developer',
        permissions: ROLE_PERMISSIONS.Developer,
        isEmailVerified: true,
        failedLoginAttempts: 0,
        lockoutUntil: null,
        createdAt: new Date().toISOString()
      };
      this.users.push(demoUser);
      modified = true;
    }

    if (modified) {
      this.saveUsers();
    }
  }

  private loadSessions() {
    if (fs.existsSync(SESSIONS_FILE)) {
      try {
        const rawSessions: AuthSession[] = fs.readJsonSync(SESSIONS_FILE);
        const now = new Date().toISOString();
        for (const sess of rawSessions) {
          if (sess.expiresAt > now) {
            this.sessions.set(sess.token, sess);
          }
        }
      } catch {
        this.sessions.clear();
      }
    }
  }

  private saveUsers() {
    try {
      fs.writeJsonSync(USERS_FILE, this.users, { spaces: 2 });
    } catch (e) {
      console.error('Failed to save users DB:', e);
    }
  }

  private saveSessions() {
    try {
      const list = Array.from(this.sessions.values());
      fs.writeJsonSync(SESSIONS_FILE, list, { spaces: 2 });
    } catch (e) {
      console.error('Failed to save sessions DB:', e);
    }
  }

  public generateSalt(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  public hashPassword(password: string, salt: string): string {
    return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  }

  // Constant-time hash verification against timing attacks
  private verifyPassword(password: string, user?: UserAccount): boolean {
    if (!user || !user.passwordHash) {
      // Execute dummy hash calculation so execution duration is indistinguishable
      const dummyCalc = crypto.pbkdf2Sync(password, DUMMY_SALT, 10000, 64, 'sha512').toString('hex');
      try {
        crypto.timingSafeEqual(Buffer.from(dummyCalc, 'hex'), Buffer.from(DUMMY_HASH, 'hex'));
      } catch {}
      return false;
    }

    // Support migration from legacy unsalted SHA256
    if (!user.passwordSalt && user.passwordHash.length === 64) {
      const legacySha256 = crypto.createHash('sha256').update(password).digest('hex');
      const isLegacyMatch = crypto.timingSafeEqual(
        Buffer.from(legacySha256, 'utf-8'),
        Buffer.from(user.passwordHash, 'utf-8')
      );
      if (isLegacyMatch) {
        // Upgrade user transparently to salted PBKDF2
        user.passwordSalt = this.generateSalt();
        user.passwordHash = this.hashPassword(password, user.passwordSalt);
        this.saveUsers();
        return true;
      }
      return false;
    }

    const salt = user.passwordSalt || DUMMY_SALT;
    const computedHash = this.hashPassword(password, salt);
    try {
      return crypto.timingSafeEqual(
        Buffer.from(computedHash, 'hex'),
        Buffer.from(user.passwordHash, 'hex')
      );
    } catch {
      return false;
    }
  }

  private toSafeUser(user: UserAccount): SafeUser {
    const { passwordHash, passwordSalt, verificationToken, ...safeUser } = user;
    return safeUser;
  }

  private createSession(userId: string, ip?: string, userAgent?: string): string {
    const token = `usr_sess_${crypto.randomBytes(32).toString('hex')}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days

    const session: AuthSession = {
      token,
      userId,
      createdAt: now.toISOString(),
      expiresAt,
      ip,
      userAgent
    };

    this.sessions.set(token, session);
    this.saveSessions();
    return token;
  }

  public getPermissionsForRole(role: UserRole): RolePermissions {
    return ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.Developer;
  }

  public authenticate(
    username: string, 
    password: string, 
    ip?: string, 
    userAgent?: string
  ): { 
    success: boolean; 
    user?: SafeUser; 
    token?: string; 
    message: string; 
    locked?: boolean;
    unverified?: boolean;
    email?: string;
  } {
    const normalizedUsername = (username || '').trim().toLowerCase();
    const user = this.users.find(
      u => u.username.toLowerCase() === normalizedUsername || u.email.toLowerCase() === normalizedUsername
    );

    // 1. Account Lockout Check (Brute Force Defense)
    if (user && user.lockoutUntil) {
      const lockDate = new Date(user.lockoutUntil);
      if (lockDate > new Date()) {
        const remainingMinutes = Math.ceil((lockDate.getTime() - Date.now()) / 60000);
        return {
          success: false,
          locked: true,
          message: `Account is temporarily locked due to excessive failed attempts. Please retry in ${remainingMinutes} minute(s).`
        };
      } else {
        // Cooldown has expired, clear lockout
        user.lockoutUntil = null;
        user.failedLoginAttempts = 0;
      }
    }

    // 2. Constant-time Password Verification (Timing Attack Defense)
    const isValid = this.verifyPassword(password, user);

    if (!user || !isValid) {
      if (user) {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= 5) {
          // Lock account for 15 minutes
          user.lockoutUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        }
        this.saveUsers();
      }
      // Uniform generic response prevents user enumeration attacks
      return { 
        success: false, 
        message: 'Invalid credentials. Please verify your username and password.' 
      };
    }

    // 2.1 Email Verification Enforcement (Non-admin accounts must be activated via email verification)
    if (user.isEmailVerified === false && user.role !== 'Admin') {
      return {
        success: false,
        unverified: true,
        email: user.email,
        message: `Your account is not activated yet. Please verify your email address via the activation link sent to ${user.email}.`
      };
    }

    // 3. Successful Login
    user.failedLoginAttempts = 0;
    user.lockoutUntil = null;
    user.lastLogin = new Date().toISOString();
    if (ip) user.lastLoginIp = ip;
    this.saveUsers();

    const token = this.createSession(user.id, ip, userAgent);

    return {
      success: true,
      user: this.toSafeUser(user),
      token,
      message: `Welcome back, ${user.name} (${user.role})!`
    };
  }

  // Google OAuth 2.0 / OpenID Connect Sign-In & User Provisioning
  public async authenticateGoogle(
    payload: { googleId: string; email: string; name: string; avatarUrl?: string },
    ip?: string,
    userAgent?: string
  ): Promise<{ success: boolean; user?: SafeUser; token?: string; message: string }> {
    if (!payload.email || !payload.googleId) {
      return { success: false, message: 'Invalid Google identity payload.' };
    }

    const email = payload.email.trim().toLowerCase();
    let user = this.users.find(u => u.googleId === payload.googleId || u.email.toLowerCase() === email);

    if (user) {
      // Link Google ID & update avatar if not present
      if (!user.googleId) user.googleId = payload.googleId;
      if (payload.avatarUrl) user.avatarUrl = payload.avatarUrl;
      user.isEmailVerified = true;
      user.lastLogin = new Date().toISOString();
      if (ip) user.lastLoginIp = ip;
      this.saveUsers();
    } else {
      // Provision new user from Google profile
      let baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_');
      let finalUsername = baseUsername;
      let counter = 1;
      while (this.users.some(u => u.username.toLowerCase() === finalUsername.toLowerCase())) {
        finalUsername = `${baseUsername}_${counter++}`;
      }

      const role: UserRole = 'Developer';
      user = {
        id: `usr_g_${Date.now()}`,
        username: finalUsername,
        name: payload.name.trim() || baseUsername,
        email,
        authProvider: 'google',
        googleId: payload.googleId,
        avatarUrl: payload.avatarUrl,
        role,
        permissions: this.getPermissionsForRole(role),
        isEmailVerified: true,
        failedLoginAttempts: 0,
        lockoutUntil: null,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
        lastLoginIp: ip
      };

      this.users.push(user);
      this.saveUsers();

      // Send welcome email to new Google users (Google accounts are pre-verified)
      emailService.sendWelcomeEmail(email, user.name).catch((err) => {
        console.error('[AuthService] Error sending welcome email to Google user:', err);
      });
    }

    const token = this.createSession(user.id, ip, userAgent);

    return {
      success: true,
      user: this.toSafeUser(user),
      token,
      message: `Signed in with Google as ${user.name} (${user.role})!`
    };
  }

  public async register(
    username: string, 
    password: string, 
    name: string, 
    email: string, 
    requestedRole: UserRole = 'Developer',
    baseUrl: string = 'http://localhost:3001'
  ): Promise<{ 
    success: boolean; 
    user?: SafeUser; 
    requiresVerification?: boolean; 
    verificationLink?: string; 
    message: string 
  }> {
    const normUsername = username.trim();
    const normEmail = email.trim().toLowerCase();

    // Enforce email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normEmail)) {
      return { success: false, message: 'Invalid email address format.' };
    }

    // Enforce username rules (alphanumeric, underscores, hyphens, 3-30 chars)
    if (!/^[a-zA-Z0-9_\-]{3,30}$/.test(normUsername)) {
      return { success: false, message: 'Username must be 3-30 characters and contain only letters, numbers, hyphens, or underscores.' };
    }

    const existing = this.users.find(
      u => u.username.toLowerCase() === normUsername.toLowerCase() || u.email.toLowerCase() === normEmail
    );
    if (existing) {
      return { success: false, message: 'Username or email already exists.' };
    }

    // Protect Admin role from direct self-registration unless no admin exists
    const hasAdmin = this.users.some(u => u.role === 'Admin');
    const role: UserRole = (requestedRole === 'Admin' && hasAdmin) ? 'Developer' : requestedRole;
    const permissions = this.getPermissionsForRole(role);
    const salt = this.generateSalt();
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const newUser: UserAccount = {
      id: `usr_${Date.now()}`,
      username: normUsername,
      name: name.trim() || normUsername,
      email: normEmail,
      passwordSalt: salt,
      passwordHash: this.hashPassword(password, salt),
      authProvider: 'local',
      role,
      permissions,
      isEmailVerified: false,
      verificationToken,
      verificationTokenExpires,
      failedLoginAttempts: 0,
      lockoutUntil: null,
      createdAt: new Date().toISOString()
    };

    this.users.push(newUser);
    this.saveUsers();

    // Send account activation email with verification link
    const emailResult = await emailService.sendVerificationEmail(
      normEmail,
      newUser.name,
      verificationToken,
      baseUrl
    );

    return {
      success: true,
      requiresVerification: true,
      verificationLink: emailResult.verificationLink,
      user: this.toSafeUser(newUser),
      message: `Account created successfully! An activation email has been sent to ${normEmail}. Please click the verification link in your email to activate your account.`
    };
  }

  public verifyEmail(token: string): { success: boolean; user?: SafeUser; message: string } {
    if (!token) {
      return { success: false, message: 'Verification token is required.' };
    }

    const user = this.users.find(u => u.verificationToken === token);
    if (!user) {
      return { success: false, message: 'Invalid or already activated verification link.' };
    }

    if (user.verificationTokenExpires && new Date(user.verificationTokenExpires) < new Date()) {
      return { success: false, message: 'Verification link has expired. Please request a new activation email.' };
    }

    user.isEmailVerified = true;
    user.verificationToken = null;
    user.verificationTokenExpires = null;
    user.updatedAt = new Date().toISOString();
    this.saveUsers();

    return {
      success: true,
      user: this.toSafeUser(user),
      message: `Email verified successfully! Your account (${user.username}) is now activated. You may now sign in.`
    };
  }

  public adminVerifyAndApproveUser(userId: string, adminActorId?: string): { success: boolean; user?: SafeUser; message: string } {
    const user = this.users.find(u => u.id === userId);
    if (!user) {
      return { success: false, message: 'User not found.' };
    }

    user.isEmailVerified = true;
    user.verificationToken = null;
    user.verificationTokenExpires = null;
    (user as any).isSuspended = false;
    user.lockoutUntil = null;
    user.failedLoginAttempts = 0;
    user.updatedAt = new Date().toISOString();
    this.saveUsers();

    return {
      success: true,
      user: this.toSafeUser(user),
      message: `User ${user.username} (${user.email}) has been verified and approved by the administrator.`
    };
  }

  public async resendVerification(
    emailOrUsername: string,
    baseUrl: string = 'http://localhost:3001'
  ): Promise<{ success: boolean; verificationLink?: string; message: string }> {
    const query = (emailOrUsername || '').trim().toLowerCase();
    const user = this.users.find(
      u => u.email.toLowerCase() === query || u.username.toLowerCase() === query
    );

    if (!user) {
      return { success: false, message: 'No account found matching this username or email.' };
    }

    if (user.isEmailVerified) {
      return { success: false, message: 'Your account is already activated and verified. Please sign in.' };
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    user.verificationToken = verificationToken;
    user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    this.saveUsers();

    const emailResult = await emailService.sendVerificationEmail(
      user.email,
      user.name,
      verificationToken,
      baseUrl
    );

    return {
      success: true,
      verificationLink: emailResult.verificationLink,
      message: `A new activation email has been dispatched to ${user.email}. Please check your inbox.`
    };
  }

  public getUserByToken(token: string): SafeUser | null {
    try {
      const session = this.sessions.get(token);
      if (session) {
        if (new Date(session.expiresAt) > new Date()) {
          const user = this.users.find(u => u.id === session.userId);
          if (user) return this.toSafeUser(user);
        } else {
          this.sessions.delete(token);
          this.saveSessions();
        }
      }
    } catch {}
    return null;
  }

  public getUserById(id: string): SafeUser | null {
    const user = this.users.find(u => u.id === id);
    return user ? this.toSafeUser(user) : null;
  }

  public getAllUsers(): SafeUser[] {
    return this.users.map(u => this.toSafeUser(u));
  }

  public adminCreateUser(data: {
    username: string;
    name?: string;
    email: string;
    password?: string;
    role?: UserRole;
    isEmailVerified?: boolean;
  }): { success: boolean; user?: SafeUser; message: string; generatedPassword?: string } {
    const username = (data.username || '').trim();
    const name = (data.name || '').trim();
    const email = (data.email || '').trim().toLowerCase();

    if (!username || username.length < 3) {
      return { success: false, message: 'Username must be at least 3 characters long.' };
    }
    if (!email || !email.includes('@')) {
      return { success: false, message: 'A valid email address is required.' };
    }
    if (this.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return { success: false, message: `Username "${username}" is already taken.` };
    }
    if (this.users.some(u => u.email.toLowerCase() === email)) {
      return { success: false, message: `Email "${email}" is already registered.` };
    }

    const role: UserRole = data.role && ROLE_PERMISSIONS[data.role] ? data.role : 'Developer';
    const rawPass = data.password && data.password.length >= 6 ? data.password : `Chip@${crypto.randomBytes(4).toString('hex')}!`;
    const salt = this.generateSalt();
    const passwordHash = this.hashPassword(rawPass, salt);

    const newUser: UserAccount = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      username,
      name: name || username,
      email,
      passwordSalt: salt,
      passwordHash,
      authProvider: 'local',
      role,
      permissions: this.getPermissionsForRole(role),
      isEmailVerified: data.isEmailVerified !== undefined ? Boolean(data.isEmailVerified) : true,
      verificationToken: null,
      verificationTokenExpires: null,
      failedLoginAttempts: 0,
      lockoutUntil: null,
      isSuspended: false,
      createdAt: new Date().toISOString()
    };

    this.users.push(newUser);
    this.saveUsers();

    return {
      success: true,
      user: this.toSafeUser(newUser),
      generatedPassword: data.password ? undefined : rawPass,
      message: `User "${newUser.username}" created successfully.`
    };
  }

  public adminEditUser(
    userId: string,
    data: {
      name?: string;
      email?: string;
      role?: UserRole;
      isEmailVerified?: boolean;
      isSuspended?: boolean;
    }
  ): { success: boolean; user?: SafeUser; message: string } {
    const user = this.users.find(u => u.id === userId);
    if (!user) {
      return { success: false, message: 'User not found.' };
    }

    if (data.email) {
      const email = data.email.trim().toLowerCase();
      if (!email.includes('@')) {
        return { success: false, message: 'A valid email address is required.' };
      }
      const duplicate = this.users.find(u => u.id !== userId && u.email.toLowerCase() === email);
      if (duplicate) {
        return { success: false, message: `Email "${email}" is already in use by another account.` };
      }
      user.email = email;
    }

    if (data.name !== undefined) {
      user.name = data.name.trim() || user.username;
    }

    if (data.role && ROLE_PERMISSIONS[data.role]) {
      if (user.role === 'SuperAdmin' && data.role !== 'SuperAdmin') {
        const superAdminCount = this.users.filter(u => u.role === 'SuperAdmin').length;
        if (superAdminCount <= 1) {
          return { success: false, message: 'Cannot demote the only remaining SuperAdmin.' };
        }
      }
      user.role = data.role;
      user.permissions = this.getPermissionsForRole(data.role);
    }

    if (data.isEmailVerified !== undefined) {
      user.isEmailVerified = Boolean(data.isEmailVerified);
      if (user.isEmailVerified) {
        user.verificationToken = null;
        user.verificationTokenExpires = null;
      }
    }

    if (data.isSuspended !== undefined) {
      const suspend = Boolean(data.isSuspended);
      (user as any).isSuspended = suspend;
      if (suspend) {
        user.lockoutUntil = new Date(Date.now() + 86400000 * 3650).toISOString();
        for (const [token, sess] of this.sessions.entries()) {
          if (sess.userId === userId) {
            this.sessions.delete(token);
          }
        }
        this.saveSessions();
      } else {
        user.lockoutUntil = null;
        user.failedLoginAttempts = 0;
      }
    }

    user.updatedAt = new Date().toISOString();
    this.saveUsers();

    return {
      success: true,
      user: this.toSafeUser(user),
      message: `User "${user.username}" updated successfully.`
    };
  }

  public adminSetUserSuspension(
    userId: string,
    suspend: boolean,
    actorId?: string
  ): { success: boolean; isSuspended?: boolean; user?: SafeUser; message: string } {
    const user = this.users.find(u => u.id === userId);
    if (!user) {
      return { success: false, message: 'User not found.' };
    }

    if (suspend && actorId && user.id === actorId) {
      return { success: false, message: 'Administrators cannot suspend their own active account.' };
    }

    if (suspend && user.role === 'SuperAdmin') {
      const superAdminCount = this.users.filter(u => u.role === 'SuperAdmin' && !(u as any).isSuspended).length;
      if (superAdminCount <= 1) {
        return { success: false, message: 'Cannot suspend the only active SuperAdmin.' };
      }
    }

    (user as any).isSuspended = suspend;
    if (suspend) {
      user.lockoutUntil = new Date(Date.now() + 86400000 * 3650).toISOString();
      for (const [token, sess] of this.sessions.entries()) {
        if (sess.userId === userId) {
          this.sessions.delete(token);
        }
      }
      this.saveSessions();
    } else {
      user.lockoutUntil = null;
      user.failedLoginAttempts = 0;
    }

    user.updatedAt = new Date().toISOString();
    this.saveUsers();

    return {
      success: true,
      isSuspended: suspend,
      user: this.toSafeUser(user),
      message: `User ${user.username} has been ${suspend ? 'suspended' : 'activated'}.`
    };
  }

  public adminResetUserAccess(
    userId: string,
    options: {
      newPassword?: string;
      unlock?: boolean;
      clearSessions?: boolean;
    } = {}
  ): { success: boolean; message: string; tempPassword?: string } {
    const user = this.users.find(u => u.id === userId);
    if (!user) {
      return { success: false, message: 'User not found.' };
    }

    const unlock = options.unlock !== false;
    const clearSessions = options.clearSessions !== false;

    if (unlock) {
      user.failedLoginAttempts = 0;
      user.lockoutUntil = null;
      (user as any).isSuspended = false;
    }

    if (clearSessions) {
      for (const [token, sess] of this.sessions.entries()) {
        if (sess.userId === userId) {
          this.sessions.delete(token);
        }
      }
      this.saveSessions();
    }

    let tempPassword = '';
    if (options.newPassword) {
      if (options.newPassword.length < 8) {
        return { success: false, message: 'Password must be at least 8 characters long.' };
      }
      const salt = this.generateSalt();
      user.passwordSalt = salt;
      user.passwordHash = this.hashPassword(options.newPassword, salt);
      tempPassword = options.newPassword;
    }

    user.updatedAt = new Date().toISOString();
    this.saveUsers();

    return {
      success: true,
      tempPassword: tempPassword || undefined,
      message: `Access successfully reset for user "${user.username}".`
    };
  }

  public updateUserRole(userId: string, newRole: UserRole): { success: boolean; user?: SafeUser; message: string } {
    const user = this.users.find(u => u.id === userId);
    if (!user) {
      return { success: false, message: 'User not found' };
    }

    // Prevent demoting the last remaining SuperAdmin or Admin
    if (user.role === 'SuperAdmin' && newRole !== 'SuperAdmin') {
      const superAdminCount = this.users.filter(u => u.role === 'SuperAdmin').length;
      if (superAdminCount <= 1) {
        return { success: false, message: 'Cannot demote the only system Super Administrator.' };
      }
    } else if (user.role === 'Admin' && newRole !== 'Admin') {
      const adminCount = this.users.filter(u => u.role === 'Admin' || u.role === 'SuperAdmin').length;
      if (adminCount <= 1) {
        return { success: false, message: 'Cannot demote the only system Administrator.' };
      }
    }

    user.role = newRole;
    user.permissions = this.getPermissionsForRole(newRole);
    this.saveUsers();

    const { passwordHash, ...safeUser } = user;
    return { success: true, user: safeUser, message: `User role updated to ${newRole}` };
  }

  public deleteUser(userId: string, requestingUserId?: string): { success: boolean; message: string } {
    if (requestingUserId && userId === requestingUserId) {
      return { success: false, message: 'Administrators cannot delete their own active account.' };
    }

    const index = this.users.findIndex(u => u.id === userId);
    if (index === -1) {
      return { success: false, message: 'User not found' };
    }

    const user = this.users[index];
    if (user.role === 'SuperAdmin') {
      const superAdminCount = this.users.filter(u => u.role === 'SuperAdmin').length;
      if (superAdminCount <= 1) {
        return { success: false, message: 'Cannot delete the only Super Administrator.' };
      }
    } else if (user.role === 'Admin') {
      const adminCount = this.users.filter(u => u.role === 'Admin' || u.role === 'SuperAdmin').length;
      if (adminCount <= 1) {
        return { success: false, message: 'Cannot delete the only system Administrator.' };
      }
    }

    // Revoke any active sessions
    for (const [token, sess] of this.sessions.entries()) {
      if (sess.userId === userId) {
        this.sessions.delete(token);
      }
    }
    this.saveSessions();

    this.users.splice(index, 1);
    this.saveUsers();
    return { success: true, message: `User "${user.username}" successfully removed.` };
  }

  public getSystemStats() {
    const totalUsers = this.users.length;
    const adminCount = this.users.filter(u => u.role === 'Admin').length;
    const developerCount = this.users.filter(u => u.role === 'Developer' || u.role === 'User').length;
    const studentCount = this.users.filter(u => u.role === 'Student').length;

    const mem = process.memoryUsage();
    return {
      users: {
        total: totalUsers,
        admins: adminCount,
        developers: developerCount,
        students: studentCount
      },
      system: {
        platform: process.platform,
        arch: process.arch,
        nodeVersion: process.version,
        uptimeSeconds: Math.floor(process.uptime()),
        freeMemoryMb: Math.round(os.freemem() / 1024 / 1024),
        totalMemoryMb: Math.round(os.totalmem() / 1024 / 1024),
        heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024)
      }
    };
  }
}

export const authService = new AuthService();
