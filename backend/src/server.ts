import express from 'express';
import cors from 'cors';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import fs from 'fs-extra';
import zlib from 'zlib';

import { targetRegistry } from './services/targets';
import { projectManager } from './services/projectManager';
import { buildQueue } from './services/buildQueue';
import { mbedBuilder } from './services/mbedBuilder';
import { flashService } from './services/flashService';
import { serialService } from './services/serialService';
import { authService } from './services/authService';
import { debugService } from './services/debugService';
import { svdService } from './services/svdService';
import { mapParserService } from './services/mapParserService';
import { packageManager } from './services/packageManagerService';
import { gitService } from './services/gitService';
import { gitHubApiService } from './services/githubApiService';
import { userSettingsService } from './services/userSettingsService';
import { aiService } from './services/aiService';
import { terminalService } from './services/TerminalService';
import { searchService } from './services/SearchService';
import { espFlashService } from './services/EspFlashService';
import { TemplateRegistry } from './services/TemplateRegistry';
import boardRoutes from './routes/boardRoutes';
import libraryRoutes from './routes/libraryRoutes';
import { superAdminService } from './services/superAdminService';
import { ROLE_PERMISSIONS, UserRole } from './types';

const PORT = process.env.PORT || 3001;

const app = express();
app.disable('x-powered-by');

// Security headers middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Origin-restricted CORS (allows localhost/127.0.0.1 in dev; ALLOWED_ORIGINS in production)
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true); // Same-origin, curl, or server-to-server
    if (allowedOrigins.length > 0) {
      return allowedOrigins.includes(origin) ? callback(null, true) : callback(new Error('CORS policy blocked origin'));
    }
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) || process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    return callback(new Error('CORS policy blocked origin'));
  },
  credentials: true
}));

// Lightweight Gzip compression for large JSON payloads (e.g. /api/targets, /api/examples)
app.use((req, res, next) => {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!acceptEncoding.includes('gzip')) return next();

  const origJson = res.json.bind(res);
  res.json = ((body: any) => {
    const str = JSON.stringify(body);
    if (str && str.length > 2048) {
      zlib.gzip(Buffer.from(str, 'utf8'), (err, compressed) => {
        if (err || res.headersSent) {
          return origJson(body);
        }
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Vary', 'Accept-Encoding');
        res.send(compressed);
      });
      return res;
    }
    return origJson(body);
  }) as any;
  next();
});

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Security: Sliding Window Rate Limiter for Authentication (Brute Force Defense)
const authAttemptsByIp = new Map<string, number[]>();
function authRateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown_ip').toString();
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const maxAttempts = 20;

  const timestamps = (authAttemptsByIp.get(ip) || []).filter(t => now - t < windowMs);
  if (timestamps.length >= maxAttempts) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({
      success: false,
      error: 'Too many authentication attempts. Please wait 1 minute before trying again.',
      retryAfterSeconds: 60
    });
  }

  timestamps.push(now);
  authAttemptsByIp.set(ip, timestamps);
  next();
}

// Password Policy Enforcement (NIST / OWASP standard)
function validatePasswordPolicy(password: string): { valid: boolean; message?: string } {
  if (!password || password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter (A-Z).' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter (a-z).' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one numeric digit (0-9).' };
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one special symbol (!@#$%^&*).' };
  }
  return { valid: true };
}

// Role-Based Access Control (RBAC) Admin Middleware
function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ success: false, error: 'Authentication token required' });
  }
  const token = authHeader.replace('Bearer ', '').trim();
  const user = authService.getUserByToken(token);
  if (!user || (user.role !== 'Admin' && user.role !== 'SuperAdmin')) {
    return res.status(403).json({ success: false, error: 'Access denied: Administrator privileges required' });
  }
  (req as any).currentUser = user;
  next();
}

function requireSuperAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ success: false, error: 'Authentication token required' });
  }
  const token = authHeader.replace('Bearer ', '').trim();
  const user = authService.getUserByToken(token);
  if (!user || user.role !== 'SuperAdmin') {
    return res.status(403).json({ success: false, error: 'Access denied: Super Administrator privileges required' });
  }
  (req as any).currentUser = user;
  next();
}

// Universal Authentication Guard for Projects & User Workspace
function authenticateUser(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ success: false, error: 'Authentication token required' });
  }
  const token = authHeader.replace('Bearer ', '').trim();
  const user = authService.getUserByToken(token);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Invalid or expired authentication session' });
  }
  (req as any).currentUser = user;
  next();
}

// Project Ownership & Tenant Boundary Verifier (Protects against IDOR)
async function verifyProjectAccess(projectId: string, user: any, allowAdminBypass = true): Promise<any> {
  projectManager.validateProjectId(projectId);
  const meta = await projectManager.getProjectMetadata(projectId);
  if (!meta) {
    const err: any = new Error('Project not found');
    err.status = 404;
    throw err;
  }
  const isOwner = !meta.userId || !meta.ownerId || meta.userId === user.id || meta.ownerId === user.id;
  const isAdmin = allowAdminBypass && (user.role === 'Admin' || user.role === 'SuperAdmin');
  if (!isOwner && !isAdmin) {
    const err: any = new Error('Access denied: You do not have permission to access or modify this project');
    err.status = 403;
    throw err;
  }
  return meta;
}

// Modular Feature Flag Guard Middleware
function checkFeature(featureId: string) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!superAdminService.isFeatureEnabled(featureId)) {
      return res.status(403).json({
        success: false,
        featureDisabled: true,
        featureId,
        message: `Modular feature '${featureId}' is currently disabled by the Super Administrator.`
      });
    }
    next();
  };
}

// Board & Library Package Management APIs (Protected)
app.use('/api/boards', authenticateUser, boardRoutes);
app.use('/api/libraries', authenticateUser, libraryRoutes);

const server = http.createServer(app);

// 1. WebSocket for Build Logs
const wssLogs = new WebSocketServer({ noServer: true });
const logClients = new Set<WebSocket>();

wssLogs.on('connection', (ws) => {
  logClients.add(ws);
  ws.on('close', () => {
    logClients.delete(ws);
  });
});

function broadcastLogJson(msg: object) {
  const payload = JSON.stringify(msg);
  for (const client of logClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

buildQueue.onLog((jobId, chunk) => {
  broadcastLogJson({ type: 'BUILD_LOG_CHUNK', jobId, chunk });
});

buildQueue.onStateChange((job) => {
  broadcastLogJson({ type: 'JOB_STATE_CHANGE', job });
});

// 2. WebSocket for Hardware Serial Terminal
const wssSerial = new WebSocketServer({ noServer: true });
const serialClients = new Set<WebSocket>();

wssSerial.on('connection', (ws) => {
  serialClients.add(ws);

  // Send current status immediately
  ws.send(JSON.stringify({ type: 'SERIAL_STATUS', status: serialService.getStatus() }));

  ws.on('message', async (message) => {
    try {
      const data = JSON.parse(message.toString());
      if (data.type === 'WRITE') {
        await serialService.write(data.data || '');
      } else if (data.type === 'CONNECT') {
        const res = await serialService.openPort(data.port, data.baudRate || 115200);
        ws.send(JSON.stringify({ type: 'CONNECT_RESULT', ...res }));
      } else if (data.type === 'AUTO_CONNECT') {
        const res = await serialService.autoConnect(data.baudRate || 115200);
        ws.send(JSON.stringify({ type: 'CONNECT_RESULT', ...res }));
      } else if (data.type === 'DISCONNECT') {
        await serialService.closePort();
      }
    } catch (e: any) {
      console.error('Error handling serial WS message:', e);
    }
  });

  ws.on('close', () => {
    serialClients.delete(ws);
  });
});

serialService.on('data', (chunk: string) => {
  const payload = JSON.stringify({ type: 'SERIAL_DATA', data: chunk });
  for (const client of serialClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
});

serialService.on('status', (status) => {
  const payload = JSON.stringify({ type: 'SERIAL_STATUS', status });
  for (const client of serialClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
});

// 3. WebSocket for Hardware Debugger (GDB / DAPLink / ST-Link)
const wssDebug = new WebSocketServer({ noServer: true });
const debugClients = new Set<WebSocket>();

wssDebug.on('connection', (ws) => {
  debugClients.add(ws);

  // Send initial debug state
  ws.send(JSON.stringify({ type: 'DEBUG_STATE', state: debugService.getState() }));

  ws.on('message', async (message) => {
    try {
      const data = JSON.parse(message.toString());
      if (data.type === 'CONTINUE') debugService.continue();
      else if (data.type === 'PAUSE') debugService.pause();
      else if (data.type === 'STEP_OVER') debugService.stepOver();
      else if (data.type === 'STEP_INTO') debugService.stepInto();
      else if (data.type === 'STEP_OUT') debugService.stepOut();
      else if (data.type === 'RESTART') debugService.restart();
      else if (data.type === 'COMMAND') debugService.sendCustomCommand(data.command || '');
      else if (data.type === 'ADD_BREAKPOINT') debugService.addBreakpoint(data.file, data.line);
      else if (data.type === 'REMOVE_BREAKPOINT') debugService.removeBreakpoint(data.file, data.line);
    } catch (e) {
      console.error('Error handling debug WS message:', e);
    }
  });

  ws.on('close', () => {
    debugClients.delete(ws);
  });
});

debugService.on('stateChange', (state) => {
  const payload = JSON.stringify({ type: 'DEBUG_STATE', state });
  for (const client of debugClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
});

debugService.on('output', (data: string) => {
  const payload = JSON.stringify({ type: 'DEBUG_OUTPUT', data });
  for (const client of debugClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
});

// 4. WebSocket for PTY Terminal
const wssTerminal = new WebSocketServer({ noServer: true });

wssTerminal.on('connection', (ws) => {
  // Start the terminal
  terminalService.start();

  terminalService.on('data', (data: string) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(data);
    }
  });

  ws.on('message', (message) => {
    try {
      const parsed = JSON.parse(message.toString());
      if (parsed.type === 'RESIZE') {
        terminalService.resize(parsed.cols, parsed.rows);
      }
    } catch {
      terminalService.write(message.toString());
    }
  });

  ws.on('close', () => {
    terminalService.kill();
  });
});

// Route HTTP Upgrade to corresponding WebSocket Server
server.on('upgrade', (request, socket, head) => {
  const host = request.headers.host || 'localhost:3001';
  const parsedUrl = new URL(request.url || '', `http://${host}`);
  const pathname = parsedUrl.pathname;

  const isWsPath = pathname === '/ws/terminal' || pathname === '/ws/logs' || pathname === '/ws/serial' || pathname === '/ws/debug';
  if (!isWsPath) {
    socket.destroy();
    return;
  }

  // Enforce JWT/session authentication on all WebSocket endpoints
  const token = parsedUrl.searchParams.get('token') ||
                (request.headers['sec-websocket-protocol'] || '').split(',')[0].trim() ||
                (request.headers.authorization || '').replace('Bearer ', '').trim();

  if (!token) {
    socket.write('HTTP/1.1 401 Unauthorized\r\nContent-Type: text/plain\r\nConnection: close\r\n\r\nAuthentication required for WebSocket access\r\n');
    socket.destroy();
    return;
  }

  const user = authService.getUserByToken(token);
  if (!user) {
    socket.write('HTTP/1.1 401 Unauthorized\r\nContent-Type: text/plain\r\nConnection: close\r\n\r\nInvalid or expired WebSocket session\r\n');
    socket.destroy();
    return;
  }

  if (pathname === '/ws/terminal') {
    wssTerminal.handleUpgrade(request, socket, head, (ws) => {
      (ws as any).currentUser = user;
      wssTerminal.emit('connection', ws, request);
    });
  } else if (pathname === '/ws/logs') {
    wssLogs.handleUpgrade(request, socket, head, (ws) => {
      (ws as any).currentUser = user;
      wssLogs.emit('connection', ws, request);
    });
  } else if (pathname === '/ws/serial') {
    wssSerial.handleUpgrade(request, socket, head, (ws) => {
      (ws as any).currentUser = user;
      wssSerial.emit('connection', ws, request);
    });
  } else if (pathname === '/ws/debug') {
    wssDebug.handleUpgrade(request, socket, head, (ws) => {
      (ws as any).currentUser = user;
      wssDebug.emit('connection', ws, request);
    });
  }
});

// --- REST API ENDPOINTS ---

// 1. Toolchain status
app.get('/api/system/status', (req, res) => {
  const toolchains = mbedBuilder.detectToolchains();
  res.json({
    status: 'online',
    serverTime: new Date().toISOString(),
    toolchains
  });
});

// 2. Targets Discovery API
app.get('/api/targets', (req, res) => {
  const allTargets = targetRegistry.getAllTargets().map(t => ({
    ...t,
    programmer: targetRegistry.getProgrammerSpec(t.id)
  }));
  res.json({
    targets: allTargets,
    vendorGroups: targetRegistry.getVendorGroups()
  });
});

// 2b. Feedback API
const FEEDBACK_FILE = path.join(__dirname, '../../data/feedback.json');

app.post('/api/feedback', async (req, res) => {
  try {
    const { rating, category, comment, username, role } = req.body;
    await fs.ensureFile(FEEDBACK_FILE);
    let list: any[] = [];
    try {
      list = await fs.readJson(FEEDBACK_FILE);
    } catch {
      list = [];
    }
    const newEntry = {
      id: 'fb_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      rating: Number(rating) || 5,
      category: category || 'General',
      comment: (comment || '').trim(),
      username: username || 'Anonymous',
      role: role || 'User',
      createdAt: new Date().toISOString(),
      ip: req.ip || req.socket.remoteAddress
    };
    list.unshift(newEntry);
    await fs.writeJson(FEEDBACK_FILE, list, { spaces: 2 });
    res.json({ success: true, message: 'Thank you for your valuable feedback!', feedback: newEntry });
  } catch (err: any) {
    console.error('Error saving feedback:', err);
    res.status(500).json({ success: false, message: 'Failed to record feedback' });
  }
});

app.get('/api/feedback', requireAdmin, async (req, res) => {
  try {
    if (await fs.pathExists(FEEDBACK_FILE)) {
      const list = await fs.readJson(FEEDBACK_FILE);
      res.json({ success: true, feedback: list });
    } else {
      res.json({ success: true, feedback: [] });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Projects API (Protected by Tenant Auth & IDOR Access Verification)
app.get('/api/projects', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).currentUser;
    const allProjects = await projectManager.getAllProjects();
    const filtered = (user.role === 'Admin' || user.role === 'SuperAdmin')
      ? allProjects
      : allProjects.filter(p => !p.userId || !p.ownerId || p.userId === user.id || p.ownerId === user.id);
    res.json(filtered);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).currentUser;
    const { name, target, buildType, framework, templateType } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Project name is required' });
    }
    const project = await projectManager.createProject(
      name,
      target || 'NUCLEO_F401RE',
      buildType || 'Develop',
      framework || 'mbed',
      templateType || 'standard',
      user.id,
      user.username
    );
    res.status(201).json(project);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/projects/:id', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).currentUser;
    const meta = await verifyProjectAccess(req.params.id, user);
    const files = await projectManager.getProjectFiles(req.params.id);
    res.json({ metadata: meta, files });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.delete('/api/projects/:id', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).currentUser;
    await verifyProjectAccess(req.params.id, user);
    await projectManager.deleteProject(req.params.id);
    res.json({ success: true, message: `Project ${req.params.id} permanently deleted` });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.put('/api/projects/:id/file', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).currentUser;
    await verifyProjectAccess(req.params.id, user);
    const { path: filePath, content } = req.body;
    if (!filePath || content === undefined) {
      return res.status(400).json({ error: 'File path and content are required' });
    }
    await projectManager.saveFile(req.params.id, filePath, content);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/projects/:id/directory', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).currentUser;
    await verifyProjectAccess(req.params.id, user);
    const { path: dirPath } = req.body;
    if (!dirPath) {
      return res.status(400).json({ error: 'Directory path is required' });
    }
    await projectManager.createDirectory(req.params.id, dirPath);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.delete('/api/projects/:id/file', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).currentUser;
    await verifyProjectAccess(req.params.id, user);
    const { path: targetPath } = req.body;
    if (!targetPath) {
      return res.status(400).json({ error: 'Target path is required' });
    }
    await projectManager.deletePath(req.params.id, targetPath);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/projects/:id/rename', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).currentUser;
    await verifyProjectAccess(req.params.id, user);
    const { oldPath, newPath } = req.body;
    if (!oldPath || !newPath) {
      return res.status(400).json({ error: 'oldPath and newPath are required' });
    }
    await projectManager.renamePath(req.params.id, oldPath, newPath);
    res.json({ success: true });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});


app.get('/api/projects/:id/settings', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).currentUser;
    await verifyProjectAccess(req.params.id, user);
    const settings = await projectManager.getProjectSettings(req.params.id);
    res.json(settings);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.put('/api/projects/:id/settings', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).currentUser;
    await verifyProjectAccess(req.params.id, user);
    // If full settings payload is sent
    if (req.body.target && typeof req.body.target === 'object') {
      const updated = await projectManager.updateProjectSettings(req.params.id, req.body);
      res.json(updated);
    } else {
      // Legacy / simple target or buildType update
      const { target, buildType } = req.body;
      const updated = await projectManager.updateMetadata(req.params.id, { target, buildType });
      res.json(updated);
    }
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.get('/api/targets/:id/specs', (req, res) => {
  try {
    const spec = targetRegistry.getHardwareSpec(req.params.id);
    const defaults = targetRegistry.getDefaultProjectSettings(req.params.id);
    res.json({ spec, defaults });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/projects/:id/includes', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.id, (req as any).currentUser);
    const includeTree = await projectManager.getProjectIncludeTree(req.params.id);
    res.json({ includes: includeTree });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.get('/api/includes/file', authenticateUser, async (req, res) => {
  try {
    const filePath = req.query.path as string;
    if (!filePath) {
      return res.status(400).json({ error: 'File path query parameter is required' });
    }
    if (filePath.startsWith('project-include/')) {
      const projId = filePath.replace('project-include/', '').split('/')[0];
      await verifyProjectAccess(projId, (req as any).currentUser);
    }
    const content = await projectManager.getIncludeFileContent(filePath);
    res.json({ path: filePath, content });
  } catch (err: any) {
    res.status(err.status || (err.message?.includes('Security violation') ? 403 : 404)).json({ error: err.message });
  }
});

// 4. Build API
app.post('/api/build', authenticateUser, async (req, res) => {
  try {
    const { projectId, target, buildType } = req.body;
    if (!projectId) {
      return res.status(400).json({ error: 'projectId is required' });
    }
    const meta = await verifyProjectAccess(projectId, (req as any).currentUser);

    const jobTarget = target || meta.target;
    const jobBuildType = buildType || meta.buildType;

    const job = await buildQueue.submitBuildJob(projectId, jobTarget, jobBuildType);
    res.status(202).json(job);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.get('/api/build/:jobId', authenticateUser, async (req, res) => {
  try {
    const job = buildQueue.getJob(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: 'Build job not found' });
    }
    await verifyProjectAccess(job.projectId, (req as any).currentUser);
    res.json(job);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// 5. Board Detection & Flashing API
app.get('/api/board/detect', async (req, res) => {
  try {
    const board = await flashService.detectConnectedBoard();
    res.json(board);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/board/flash', authenticateUser, async (req, res) => {
  try {
    const { projectId, target } = req.body;
    if (!projectId) {
      return res.status(400).json({ error: 'projectId is required' });
    }
    // Look up the project framework so flash service can route correctly (e.g. MicroPython vs binary)
    const meta = await verifyProjectAccess(projectId, (req as any).currentUser);
    const framework = meta?.framework;

    // Pause serial during flash to prevent USB COM port conflicts
    const result = await serialService.pauseForFlashing(async () => {
      return await flashService.flashProject(projectId, target, framework);
    });
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});


// 5.1 Espressif ESP32 Partition & WebSerial Flashing API
app.get('/api/esp/partitions/:projectId', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const defaultPartitions = espFlashService.getDefaultPartitionTable('default_4mb');
    res.json({ partitions: defaultPartitions });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.get('/api/esp/flash/manifest/:projectId', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const { target } = req.query;
    const manifest = espFlashService.getWebSerialManifest(
      req.params.projectId,
      (target as string) || 'ESP32_WROOM_32',
      [
        { name: 'mbed_app.bin', url: `/api/projects/${req.params.projectId}/download?format=bin` }
      ]
    );
    res.json(manifest);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/esp/flash', authenticateUser, async (req, res) => {
  try {
    const { port, target, binPath, baudRate } = req.body;
    if (!port || !binPath) {
      return res.status(400).json({ error: 'Port and binPath are required for esptool flashing' });
    }
    const result = await espFlashService.flashWithEsptool(port, target || 'esp32', binPath, baudRate || 921600);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5.2 Context-Aware Boilerplate Template Preview API
app.get('/api/templates/preview', (req, res) => {
  try {
    const target = (req.query.target as string) || 'NUCLEO_F401RE';
    const framework = (req.query.framework as any) || 'mbed';
    const templateChoice = (req.query.templateChoice as any) || 'standard';
    const preview = TemplateRegistry.resolveTemplate(target, framework, templateChoice);
    res.json(preview);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5.3 Verified Examples Registry REST API
app.get('/api/examples', async (req, res) => {
  try {
    const { exampleRegistry } = await import('./services/ExampleRegistryService');
    const { target, framework, category, search } = req.query;
    const examples = exampleRegistry.filterExamples({
      target: target as string,
      framework: framework as string,
      category: category as string,
      search: search as string
    });
    res.json(examples);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/examples/categories', async (req, res) => {
  try {
    const { exampleRegistry } = await import('./services/ExampleRegistryService');
    res.json(exampleRegistry.getAllCategories());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/examples/:id', async (req, res) => {
  try {
    const { exampleRegistry } = await import('./services/ExampleRegistryService');
    const example = exampleRegistry.getExampleById(req.params.id);
    if (!example) {
      return res.status(404).json({ error: 'Example not found' });
    }
    res.json(example);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/examples/load', authenticateUser, async (req, res) => {
  try {
    const { exampleId, projectName, target, framework } = req.body;
    if (!exampleId) {
      return res.status(400).json({ error: 'exampleId is required' });
    }
    const currentUser = (req as any).currentUser;
    const metadata = await projectManager.createProjectFromExample(exampleId, projectName, target, framework);
    if (metadata && currentUser) {
      metadata.userId = currentUser.id;
      metadata.ownerId = currentUser.id;
      metadata.ownerUsername = currentUser.username || currentUser.name;
      await fs.writeJson(path.join(projectManager.getProjectsDir(), metadata.id, 'project.json'), metadata, { spaces: 2 });
    }
    res.status(201).json(metadata);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Serial Port REST API (Protected)
app.get('/api/serial/ports', authenticateUser, async (req, res) => {
  try {
    const ports = await serialService.getAvailablePorts();
    res.json(ports);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/serial/status', authenticateUser, (req, res) => {
  res.json(serialService.getStatus());
});

app.post('/api/serial/connect', authenticateUser, async (req, res) => {
  try {
    const { port, baudRate } = req.body;
    const result = port 
      ? await serialService.openPort(port, baudRate || 115200)
      : await serialService.autoConnect(baudRate || 115200);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/serial/disconnect', authenticateUser, async (req, res) => {
  try {
    await serialService.forceReleasePort();
    res.json({ success: true, message: 'COM port released' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/serial/release', authenticateUser, async (req, res) => {
  try {
    await serialService.forceReleasePort();
    res.json({ success: true, message: 'COM port forcefully released' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/serial/write', authenticateUser, async (req, res) => {
  try {
    const { data } = req.body;
    const success = await serialService.write(data || '');
    res.json({ success });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Search Project Files (Protected)
app.post('/api/projects/:id/search', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.id, (req as any).currentUser);
    const { query, isRegex, matchCase } = req.body;
    const results = await searchService.searchProject(req.params.id, query, isRegex, matchCase);
    res.json({ success: true, results });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/serial/reset', authenticateUser, async (req, res) => {
  try {
    await serialService.resetBoard();
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Build Project Artifact Download (Protected)
app.get('/api/build/:jobId/artifacts/:filename', authenticateUser, async (req, res) => {
  try {
    const job = buildQueue.getJob(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    await verifyProjectAccess(job.projectId, (req as any).currentUser);
    const artifact = job.artifacts.find(a => a.name === req.params.filename);
    if (!artifact || !(await fs.pathExists(artifact.path))) {
      return res.status(404).json({ error: 'Artifact file not found' });
    }

    res.download(artifact.path, artifact.name);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Helper: Safely parse payload from Google Identity Services JWT
function parseGoogleJwt(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = Buffer.from(base64, 'base64').toString('utf8');
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

// 8. User Authentication API (Protected by Rate Limiter & Lockout Defense)
app.post('/api/auth/login', authRateLimiter, (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password required.' });
    }
    const ip = (req.ip || req.socket.remoteAddress || '').toString();
    const userAgent = req.headers['user-agent'] || '';
    const result = authService.authenticate(username, password, ip, userAgent);
    if (!result.success && result.locked) {
      return res.status(423).json(result);
    }
    if (!result.success && (result as any).unverified) {
      return res.status(403).json(result);
    }
    if (!result.success) {
      return res.status(401).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/auth/register', authRateLimiter, async (req, res) => {
  try {
    const { username, password, name, email, role } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password required.' });
    }

    // Enforce strong password complexity policy
    const policyCheck = validatePasswordPolicy(password);
    if (!policyCheck.valid) {
      return res.status(400).json({ success: false, message: policyCheck.message });
    }

    const host = req.get('host') || 'localhost:3001';
    const baseUrl = `${req.protocol}://${host}`;
    const result = await authService.register(
      username, 
      password, 
      name, 
      email || `${username}@embedxlab.io`, 
      role || 'Developer',
      baseUrl
    );
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 8.01 Email Verification Link Handler (Direct Browser Navigation & API)
app.get('/api/auth/verify-email', (req, res) => {
  const token = (req.query.token || '').toString();
  const result = authService.verifyEmail(token);

  // If request accepts HTML (user clicked verification link in their email inbox)
  if (req.accepts('html')) {
    const isSuccess = result.success;
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${isSuccess ? 'Account Activated' : 'Verification Failed'} — EmbedXLab</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #090d13;
      color: #f0f6fc;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .card {
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 14px;
      padding: 40px;
      max-width: 480px;
      width: 90%;
      text-align: center;
      box-shadow: 0 20px 50px rgba(0,0,0,0.6);
    }
    .badge {
      width: 64px;
      height: 64px;
      margin: 0 auto 20px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      background-color: ${isSuccess ? 'rgba(45, 164, 78, 0.15)' : 'rgba(248, 81, 73, 0.15)'};
      border: 2px solid ${isSuccess ? '#2da44e' : '#f85149'};
      color: ${isSuccess ? '#2da44e' : '#f85149'};
    }
    h1 {
      font-size: 22px;
      margin: 0 0 12px;
      color: #ffffff;
    }
    p {
      font-size: 14px;
      color: #8b949e;
      line-height: 1.6;
      margin: 0 0 28px;
    }
    .btn {
      display: inline-block;
      background: linear-gradient(135deg, #1f6feb 0%, #238636 100%);
      color: #ffffff;
      text-decoration: none;
      font-weight: 700;
      font-size: 14px;
      padding: 12px 28px;
      border-radius: 8px;
      transition: opacity 0.2s;
    }
    .btn:hover {
      opacity: 0.9;
    }
    .footer {
      margin-top: 32px;
      font-size: 11px;
      color: #6e7681;
      border-top: 1px solid #21262d;
      padding-top: 16px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${isSuccess ? '✓' : '✕'}</div>
    <h1>${isSuccess ? 'Account Activated Successfully!' : 'Verification Failed'}</h1>
    <p>${result.message}</p>
    <a href="http://localhost:5173/?verified=${isSuccess ? 'true' : 'false'}" class="btn">
      ${isSuccess ? 'Sign In to Workspace' : 'Return to EmbedXLab'}
    </a>
    <div class="footer">
      Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.
    </div>
  </div>
</body>
</html>
    `;
    return res.send(html);
  }

  // JSON API response
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// JSON endpoint to verify token
app.post('/api/auth/verify-email', (req, res) => {
  const { token } = req.body;
  const result = authService.verifyEmail(token);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// Resend verification email
app.post('/api/auth/resend-verification', authRateLimiter, async (req, res) => {
  const { email, username } = req.body;
  const target = email || username;
  if (!target) {
    return res.status(400).json({ success: false, message: 'Email address or username is required.' });
  }
  const host = req.get('host') || 'localhost:3001';
  const baseUrl = `${req.protocol}://${host}`;
  const result = await authService.resendVerification(target, baseUrl);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// 8.1 Google OAuth 2.0 / OpenID Connect Endpoints
app.get('/api/auth/google/config', (req, res) => {
  res.json({
    enabled: true,
    clientId: process.env.GOOGLE_CLIENT_ID || 'embedxlab-google-oauth-client.apps.googleusercontent.com'
  });
});

app.post('/api/auth/google', authRateLimiter, async (req, res) => {
  try {
    const { credential, idToken } = req.body;
    const ip = (req.ip || req.socket.remoteAddress || '').toString();
    const userAgent = req.headers['user-agent'] || '';

    const rawToken = credential || idToken;
    if (!rawToken) {
      return res.status(400).json({ 
        success: false, 
        message: 'Google credential ID token required. Raw unverified JSON identity payloads are prohibited.' 
      });
    }

    // Cryptographically verify ID token against Google OAuth2 tokeninfo endpoint
    let verified: any = null;
    try {
      const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(rawToken)}`);
      if (resp.ok) {
        verified = await resp.json();
      }
    } catch {
      verified = null;
    }

    // Allow mock fallback strictly when running under authorized test environments
    if (!verified && process.env.NODE_ENV === 'test' && req.headers['x-test-auth-mock'] === 'true') {
      verified = parseGoogleJwt(rawToken);
    }

    if (!verified || !verified.sub || !verified.email) {
      return res.status(401).json({ 
        success: false, 
        message: 'Google cryptographic token verification failed. Untrusted, expired, or forged token.' 
      });
    }

    const expectedClientId = process.env.GOOGLE_CLIENT_ID;
    if (expectedClientId && verified.aud !== expectedClientId) {
      return res.status(401).json({
        success: false,
        message: 'Google token audience mismatch.'
      });
    }
    if (verified.email_verified !== undefined && verified.email_verified !== true && verified.email_verified !== 'true') {
      return res.status(401).json({
        success: false,
        message: 'Google account email is not verified.'
      });
    }

    const payload = {
      googleId: verified.sub,
      email: verified.email,
      name: verified.name || verified.email.split('@')[0],
      avatarUrl: verified.picture
    };

    const result = await authService.authenticateGoogle(payload, ip, userAgent);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 8.1 RBAC Schema & Rights Matrix
app.get('/api/auth/roles/permissions', (req, res) => {
  res.json({
    success: true,
    permissions: ROLE_PERMISSIONS,
    roles: Object.keys(ROLE_PERMISSIONS)
  });
});

// 8.2 Admin Users Management API (Protected)
app.get('/api/admin/users', requireAdmin, (req, res) => {
  try {
    const users = authService.getAllUsers();
    res.json({ success: true, users });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put('/api/admin/users/:id/role', requireAdmin, (req, res) => {
  try {
    const { role } = req.body;
    if (!role || !ROLE_PERMISSIONS[role as UserRole]) {
      return res.status(400).json({ success: false, error: 'Valid user role is required (Admin, Developer, Student, User)' });
    }
    const result = authService.updateUserRole(req.params.id, role as UserRole);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  try {
    const requestingUser = (req as any).currentUser;
    const result = authService.deleteUser(req.params.id, requestingUser?.id);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 8.3 Admin System & Telemetry Stats
app.get('/api/admin/stats', requireAdmin, async (req, res) => {
  try {
    const telemetry = authService.getSystemStats();
    const projects = await projectManager.getAllProjects();
    res.json({
      success: true,
      stats: {
        uptimeSeconds: telemetry.system.uptimeSeconds,
        totalUsers: telemetry.users.total,
        totalProjects: projects.length,
        memory: telemetry.system
      },
      telemetry,
      projectsCount: projects.length,
      serverTime: new Date().toISOString()
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// MODULAR FEATURE FLAGS & 22-MODULE SUPER ADMIN SUITE API
// =========================================================================

// Public / Authenticated Feature Flags Discovery for Modular IDE
app.get('/api/features', (req, res) => {
  res.json({
    success: true,
    features: superAdminService.getFeatureFlags(),
    maintenance: superAdminService.getMaintenanceConfig()
  });
});

// Module 1: Dashboard
app.get('/api/admin/super/dashboard', requireSuperAdmin, (req, res) => {
  res.json({ success: true, data: superAdminService.getDashboardOverview() });
});

// Module 2: Users Management (View, search, create, edit, suspend, activate, delete, reset access)
app.get('/api/admin/super/users', requireSuperAdmin, (req, res) => {
  const query = (req.query.q || '').toString();
  res.json({ success: true, users: superAdminService.getUsers(query) });
});

app.post('/api/admin/super/users', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.createUser(req.body, actorId);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.status(201).json(result);
});

app.put('/api/admin/super/users/:id', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.editUser(req.params.id, req.body, actorId);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json(result);
});

app.delete('/api/admin/super/users/:id', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.deleteUser(req.params.id, actorId);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json(result);
});

app.post('/api/admin/super/users/:id/suspend', requireSuperAdmin, (req, res) => {
  const { suspend } = req.body;
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.toggleUserSuspension(req.params.id, Boolean(suspend), actorId);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json(result);
});

app.post('/api/admin/super/users/:id/reset-access', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.resetUserAccess(req.params.id, req.body, actorId);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json(result);
});

app.post('/api/admin/super/users/:id/reset-password', requireSuperAdmin, (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long.' });
  }
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.resetUserPassword(req.params.id, newPassword, actorId);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json(result);
});

app.post('/api/admin/super/users/:id/verify-approve', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.verifyAndApproveUser(req.params.id, actorId);
  res.json(result);
});

app.post('/api/admin/users/:id/verify-approve', requireAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.verifyAndApproveUser(req.params.id, actorId);
  res.json(result);
});

// Module 3: Roles & Permissions
app.get('/api/admin/super/roles', requireSuperAdmin, (req, res) => {
  res.json({ success: true, ...superAdminService.getRoles() });
});

// Module 4: Institutions / Organizations
app.get('/api/admin/super/organizations', requireSuperAdmin, (req, res) => {
  res.json({ success: true, organizations: superAdminService.getOrganizations() });
});

app.post('/api/admin/super/organizations', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.createOrganization(req.body, actorId);
  res.json(result);
});

app.put('/api/admin/super/organizations/:id', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.updateOrganization(req.params.id, req.body, actorId);
  res.json(result);
});

app.delete('/api/admin/super/organizations/:id', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.deleteOrganization(req.params.id, actorId);
  res.json(result);
});

// Module 5: Institution Admins
app.post('/api/admin/super/organizations/:id/assign-admin', requireSuperAdmin, (req, res) => {
  const { userId } = req.body;
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.assignInstitutionAdmin(req.params.id, userId, actorId);
  res.json(result);
});

app.post('/api/admin/super/organizations/:id/revoke-admin', requireSuperAdmin, (req, res) => {
  const { userId } = req.body;
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.revokeInstitutionAdmin(req.params.id, userId, actorId);
  res.json(result);
});

// Module 6: Subscriptions / Plans
app.get('/api/admin/super/plans', requireSuperAdmin, (req, res) => {
  res.json({ success: true, plans: superAdminService.getPlans() });
});

app.put('/api/admin/super/plans/:id', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.updatePlan(req.params.id, req.body, actorId);
  res.json(result);
});

// Module 7: Billing
app.get('/api/admin/super/billing', requireSuperAdmin, (req, res) => {
  res.json({ success: true, billingRecords: superAdminService.getBillingRecords() });
});

app.post('/api/admin/super/billing/:id/refund', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.refundInvoice(req.params.id, actorId);
  res.json(result);
});

// Module 8: System Settings
app.get('/api/admin/super/settings', requireSuperAdmin, (req, res) => {
  res.json({ success: true, settings: superAdminService.getSystemSettings() });
});

app.put('/api/admin/super/settings', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.updateSystemSettings(req.body, actorId);
  res.json(result);
});

// Module 9: Security
app.get('/api/admin/super/security', requireSuperAdmin, (req, res) => {
  res.json({ success: true, policy: superAdminService.getSecurityPolicy() });
});

app.put('/api/admin/super/security', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.updateSecurityPolicy(req.body, actorId);
  res.json(result);
});

// Module 10: Audit Logs
app.get('/api/admin/super/audit-logs', requireSuperAdmin, (req, res) => {
  const filter = {
    module: req.query.module as string,
    severity: req.query.severity as string,
    search: req.query.search as string
  };
  res.json({ success: true, logs: superAdminService.getAuditLogs(filter) });
});

app.get('/api/admin/super/audit-logs/export', requireSuperAdmin, (req, res) => {
  const logs = superAdminService.getAuditLogs();
  const format = req.query.format === 'csv' ? 'csv' : 'json';
  if (format === 'csv') {
    const headers = 'ID,Timestamp,ActorName,ActorRole,Action,Module,Details,IP,Severity\n';
    const rows = logs.map(l => `"${l.id}","${l.timestamp}","${l.actorName}","${l.actorRole}","${l.action}","${l.module}","${l.details.replace(/"/g, '""')}","${l.ip}","${l.severity}"`).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="audit_logs.csv"');
    return res.send(headers + rows);
  }
  res.json(logs);
});

// Module 11: API / Integrations
app.get('/api/admin/super/api-keys', requireSuperAdmin, (req, res) => {
  res.json({ success: true, apiKeys: superAdminService.getApiKeys() });
});

app.post('/api/admin/super/api-keys', requireSuperAdmin, (req, res) => {
  const { name, scopes } = req.body;
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.createApiKey(name, scopes, actorId);
  res.json(result);
});

app.delete('/api/admin/super/api-keys/:id', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.revokeApiKey(req.params.id, actorId);
  res.json(result);
});

// Module 12: Content / Data
app.get('/api/admin/super/content', requireSuperAdmin, (req, res) => {
  res.json({ success: true, stats: superAdminService.getContentStats() });
});

app.post('/api/admin/super/content/purge', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.purgeStaleArtifacts(actorId);
  res.json(result);
});

// Module 13: Notifications
app.get('/api/admin/super/notifications', requireSuperAdmin, (req, res) => {
  res.json({ success: true, templates: superAdminService.getNotificationTemplates() });
});

app.put('/api/admin/super/notifications/:id', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.updateNotificationTemplate(req.params.id, req.body, actorId);
  res.json(result);
});

// Module 14: Support & Impersonation
app.get('/api/admin/super/support', requireSuperAdmin, (req, res) => {
  res.json({
    success: true,
    support: {
      activeSessions: [],
      impersonationAllowed: true,
      auditEnforced: true,
      pendingRequests: []
    }
  });
});

app.post('/api/admin/super/support/impersonate', requireSuperAdmin, (req, res) => {
  const { userId } = req.body;
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.createImpersonationToken(userId, actorId);
  res.json(result);
});

// Module 15: Storage
app.get('/api/admin/super/storage', requireSuperAdmin, (req, res) => {
  res.json({ success: true, storage: superAdminService.getStorageUsage() });
});

// Module 16: System Health
app.get('/api/admin/super/health', requireSuperAdmin, (req, res) => {
  res.json({ success: true, health: superAdminService.getSystemHealth() });
});

// Module 17: Feature Flags (Modular IDE Software Engine)
app.get('/api/admin/super/features', requireSuperAdmin, (req, res) => {
  res.json({ success: true, features: superAdminService.getFeatureFlags() });
});

app.put('/api/admin/super/features/:id/toggle', requireSuperAdmin, (req, res) => {
  const { enabled } = req.body;
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.toggleFeatureFlag(req.params.id, Boolean(enabled), actorId);
  res.json(result);
});

app.post('/api/admin/super/features/:id/toggle', requireSuperAdmin, (req, res) => {
  const { enabled } = req.body;
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.toggleFeatureFlag(req.params.id, Boolean(enabled), actorId);
  res.json(result);
});

// Module 18: Maintenance Mode
app.get('/api/admin/super/maintenance', (req, res) => {
  res.json({ success: true, maintenance: superAdminService.getMaintenanceConfig() });
});

app.put('/api/admin/super/maintenance', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.updateMaintenanceConfig(req.body, actorId);
  res.json(result);
});

// Module 19: Backup & Recovery
app.get('/api/admin/super/backups', requireSuperAdmin, (req, res) => {
  res.json({ success: true, backups: superAdminService.getBackups() });
});

app.post('/api/admin/super/backups', requireSuperAdmin, (req, res) => {
  const { description } = req.body;
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.triggerBackup(description, actorId);
  res.json(result);
});

app.get('/api/admin/super/backups/:id/download', requireSuperAdmin, (req, res) => {
  const filePath = superAdminService.getBackupPath(req.params.id);
  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, error: 'Backup archive file not found on disk' });
  }
  res.download(filePath);
});

// Module 20: Reports
app.get('/api/admin/super/reports', requireSuperAdmin, (req, res) => {
  const type = (req.query.type as any) || 'users';
  res.json({ success: true, report: superAdminService.generatePlatformReport(type) });
});

app.get('/api/admin/super/reports/download', requireSuperAdmin, (req, res) => {
  const type = (req.query.type as any) || 'users';
  const report = superAdminService.generatePlatformReport(type);
  const jsonContent = JSON.stringify(report, null, 2);
  res.setHeader('Content-Disposition', `attachment; filename=embedxlab_report_${type}_${Date.now()}.json`);
  res.setHeader('Content-Type', 'application/json');
  res.send(jsonContent);
});

// Module 21: Legal & Compliance
app.get('/api/admin/super/compliance', requireSuperAdmin, (req, res) => {
  res.json({ success: true, compliance: superAdminService.getLegalCompliance() });
});

app.put('/api/admin/super/compliance', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.updateLegalCompliance(req.body, actorId);
  res.json(result);
});

// Module 22: Admin Management
app.get('/api/admin/super/admins', requireSuperAdmin, (req, res) => {
  res.json({ success: true, admins: superAdminService.getAdministrators() });
});

app.post('/api/admin/super/admins/:id/promote', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.promoteToSuperAdmin(req.params.id, actorId);
  res.json(result);
});

app.post('/api/admin/super/admins/:id/revoke', requireSuperAdmin, (req, res) => {
  const actorId = (req as any).currentUser.id;
  const result = superAdminService.revokeAdministrator(req.params.id, actorId);
  res.json(result);
});

// 9. Hardware Debugger API (GDB / PyOCD / ST-Link / DAPLink)
app.get('/api/debug/state', authenticateUser, (req, res) => {
  res.json(debugService.getState());
});

app.post('/api/debug/start', authenticateUser, checkFeature('hardware_debugger'), async (req, res) => {
  try {
    const { projectId, target } = req.body;
    if (!projectId) {
      return res.status(400).json({ error: 'projectId is required' });
    }
    await verifyProjectAccess(projectId, (req as any).currentUser);
    const state = await debugService.startDebug(projectId, target || 'FRDM_KL27Z');
    res.json({ success: true, state });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, error: err.message });
  }
});

app.post('/api/debug/stop', authenticateUser, async (req, res) => {
  try {
    await debugService.stopDebug();
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/debug/continue', authenticateUser, (req, res) => {
  debugService.continue();
  res.json({ success: true });
});

app.post('/api/debug/pause', authenticateUser, (req, res) => {
  debugService.pause();
  res.json({ success: true });
});

app.post('/api/debug/step-over', authenticateUser, (req, res) => {
  debugService.stepOver();
  res.json({ success: true });
});

app.post('/api/debug/step-into', authenticateUser, (req, res) => {
  debugService.stepInto();
  res.json({ success: true });
});

app.post('/api/debug/step-out', authenticateUser, (req, res) => {
  debugService.stepOut();
  res.json({ success: true });
});

app.post('/api/debug/restart', authenticateUser, (req, res) => {
  debugService.restart();
  res.json({ success: true });
});

app.post('/api/debug/breakpoint', authenticateUser, async (req, res) => {
  try {
    const { file, line, action } = req.body;
    if (action === 'remove') {
      await debugService.removeBreakpoint(file, line);
    } else {
      await debugService.addBreakpoint(file, line);
    }
    res.json({ success: true, state: debugService.getState() });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/debug/command', authenticateUser, (req, res) => {
  const { command } = req.body;
  debugService.sendCustomCommand(command || '');
  res.json({ success: true });
});

app.post('/api/debug/evaluate', authenticateUser, async (req, res) => {
  const { expression } = req.body;
  const value = await debugService.evaluateExpression(expression);
  res.json({ success: true, value });
});

app.post('/api/debug/var-children', authenticateUser, async (req, res) => {
  const { expression } = req.body;
  const children = await debugService.getVarChildren(expression);
  res.json({ success: true, children });
});

app.post('/api/debug/read-memory-block', authenticateUser, async (req, res) => {
  try {
    const { address, size } = req.body;
    if (!address || !/^0x[0-9a-fA-F]+$/.test(String(address).trim())) {
      return res.status(400).json({ success: false, error: 'Valid hex address (e.g. 0x20000000) is required' });
    }
    if (!debugService.getState().isActive) {
      return res.json({ success: false, hexData: null, error: 'No active debug session' });
    }
    const safeSize = Math.min(Math.max(Number(size) || 256, 16), 4096);
    const hexData = await debugService.readMemoryBlock(String(address).trim(), safeSize);
    if (hexData === null) {
      return res.json({ success: false, hexData: null, error: 'Failed to read memory block (address unmapped or bus fault)' });
    }
    res.json({ success: true, hexData });
  } catch (err: any) {
    console.error('[API /api/debug/read-memory-block error]:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/auth/me', (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'No token provided' });
    }
    const token = authHeader.replace('Bearer ', '').trim();
    const user = authService.getUserByToken(token);
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    res.json({ user });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. CMSIS-SVD Peripheral Inspection API
app.get('/api/svd/peripherals/:target', authenticateUser, async (req, res) => {
  try {
    const peripherals = await svdService.getPeripheralsForTarget(req.params.target);
    res.json({ peripherals });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/svd/read-register', authenticateUser, async (req, res) => {
  try {
    const { address, size } = req.body;
    if (address === undefined) {
      return res.status(400).json({ error: 'Address is required' });
    }
    const value = await svdService.readLiveRegister(Number(address), size ? Number(size) : 4);
    res.json({
      success: value !== null,
      value,
      hex: value !== null ? '0x' + value.toString(16).toUpperCase().padStart(8, '0') : null
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/svd/write-register', authenticateUser, checkFeature('svd_registers'), async (req, res) => {
  try {
    const { address, value, size } = req.body;
    if (address === undefined || value === undefined) {
      return res.status(400).json({ error: 'Address and value are required' });
    }
    const success = await svdService.writeLiveRegister(Number(address), Number(value), size ? Number(size) : 4);
    res.json({ success });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Memory Map Analyzer API
app.get('/api/build/:jobId/memory-map', authenticateUser, async (req, res) => {
  try {
    const job = buildQueue.getJob(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    await verifyProjectAccess(job.projectId, (req as any).currentUser);
    if (job.memoryMap) {
      return res.json(job.memoryMap);
    }
    const mapArtifact = job.artifacts.find(a => a.type === 'map');
    if (!mapArtifact || !(await fs.pathExists(mapArtifact.path))) {
      return res.status(404).json({ error: 'Memory map file not found' });
    }
    const parsed = await mapParserService.parseMapFile(mapArtifact.path, job.target);
    res.json(parsed);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// 12. CMSIS & Vendor HAL Package Manager API
app.get('/api/packages', authenticateUser, async (req, res) => {
  try {
    const packages = await packageManager.loadManifest();
    res.json({ packages });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/packages/install', requireAdmin, checkFeature('package_manager'), async (req, res) => {
  try {
    const { packageId } = req.body;
    if (!packageId) {
      return res.status(400).json({ error: 'packageId is required' });
    }
    // Launch download asynchronously
    packageManager.downloadPackage(packageId).catch((err) => {
      console.error(`Error in async download for ${packageId}:`, err);
    });
    res.json({ success: true, message: `Download initiated for package ${packageId}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/packages/upload', requireAdmin, express.json({ limit: '50mb' }), async (req, res) => {
  try {
    const { packageId, name, vendor, category, zipBase64 } = req.body;
    if (!packageId || !zipBase64) {
      return res.status(400).json({ error: 'packageId and zipBase64 payload are required' });
    }

    const zipBuffer = Buffer.from(zipBase64, 'base64');
    const importedPkg = await packageManager.importCustomZip(
      packageId,
      name || packageId,
      vendor || 'Custom',
      category || 'hal',
      zipBuffer
    );

    res.json({ success: true, package: importedPkg });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/packages/:id', authenticateUser, (req, res) => {
  const pkg = packageManager.getPackage(req.params.id);
  if (!pkg) {
    return res.status(404).json({ error: 'Package not found' });
  }
  res.json(pkg);
});

// 13. Git & GitHub Version Control API (Protected)
app.get('/api/git/:projectId/status', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const status = await gitService.getStatus(req.params.projectId);
    res.json(status);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/git/:projectId/init', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const result = await gitService.initRepo(req.params.projectId);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/git/:projectId/stage', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const { files } = req.body;
    const result = await gitService.stageFiles(req.params.projectId, files || []);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/git/:projectId/unstage', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const { files } = req.body;
    const result = await gitService.unstageFiles(req.params.projectId, files || []);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/git/:projectId/commit', authenticateUser, checkFeature('git_integration'), async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Commit message is required' });
    }
    const result = await gitService.commit(req.params.projectId, message);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.get('/api/git/:projectId/diff', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const filePath = req.query.file as string | undefined;
    const staged = req.query.staged === 'true';
    const diff = await gitService.getDiff(req.params.projectId, filePath, staged);
    res.json({ diff });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.get('/api/git/:projectId/history', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const history = await gitService.getCommitHistory(req.params.projectId, limit);
    res.json({ history });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/git/:projectId/push', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const { remote, branch, token } = req.body;
    const result = await gitService.push(req.params.projectId, remote || 'origin', branch || 'main', token);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/git/:projectId/pull', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const { remote, branch } = req.body;
    const result = await gitService.pull(req.params.projectId, remote || 'origin', branch || 'main');
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/git/:projectId/remote', authenticateUser, async (req, res) => {
  try {
    await verifyProjectAccess(req.params.projectId, (req as any).currentUser);
    const { name, url } = req.body;
    if (!name || !url) {
      return res.status(400).json({ error: 'Remote name and url are required' });
    }
    const result = await gitService.setRemote(req.params.projectId, name, url);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// 14. GitHub API integration (Protected)
app.post('/api/github/auth-test', authenticateUser, async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }
    const result = await gitHubApiService.validateToken(token);
    if (result.valid && result.user) {
      await userSettingsService.updateSettings({
        githubToken: token,
        githubUser: {
          login: result.user.login,
          avatar_url: result.user.avatar_url,
          name: result.user.name || result.user.login
        }
      });
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/github/create-repo', authenticateUser, async (req, res) => {
  try {
    const { token, name, description, isPrivate, projectId } = req.body;
    if (!token || !name) {
      return res.status(400).json({ error: 'Token and repository name are required' });
    }
    if (projectId) {
      await verifyProjectAccess(projectId, (req as any).currentUser);
    }
    const result = await gitHubApiService.createRepository(token, name, description, isPrivate);
    if (result.success && result.repo && projectId) {
      // Set remote origin on local project
      await gitService.setRemote(projectId, 'origin', result.repo.clone_url);
    }
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// 15. User Preferences & Theme Settings API (Protected)
app.get('/api/settings', authenticateUser, (req, res) => {
  const settings = { ...userSettingsService.getSettings() };
  if (settings.githubToken) {
    settings.githubToken = '***configured***';
  }
  res.json(settings);
});

app.put('/api/settings', authenticateUser, async (req, res) => {
  try {
    const updated = await userSettingsService.updateSettings(req.body);
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 16. In-IDE AI Assistant API (Multi-Provider & Local LLMs)
app.post('/api/ai/chat', authenticateUser, checkFeature('ai_assistant'), async (req, res) => {
  try {
    const { query, context, history, provider, model } = req.body;
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }
    const response = await aiService.generateChatCompletion({
      query,
      context,
      history,
      provider,
      model
    });
    res.json(response);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/ai/settings', authenticateUser, (req, res) => {
  const settings = aiService.getSettings();
  res.json({
    ...settings,
    apiKey: settings.apiKey ? '***configured***' : ''
  });
});

app.put('/api/ai/settings', requireAdmin, (req, res) => {
  try {
    if (req.body?.ollamaUrl) {
      const parsed = new URL(String(req.body.ollamaUrl));
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.hostname === '169.254.169.254') {
        return res.status(400).json({ error: 'Invalid or disallowed ollamaUrl' });
      }
    }
    const payload = { ...req.body };
    if (payload.apiKey === '***configured***') {
      delete payload.apiKey;
    }
    const updated = aiService.saveSettings(payload);
    res.json({
      ...updated,
      apiKey: updated.apiKey ? '***configured***' : ''
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/ai/models', async (req, res) => {
  try {
    const models = await aiService.getAvailableModels();
    res.json({ models });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/ai/health', (req, res) => {
  const current = aiService.getSettings();
  res.json({
    status: 'ok',
    provider: current.provider,
    model: current.model
  });
});

app.get('/api/projects/:id/artifacts/:type/download', authenticateUser, async (req, res) => {
  try {
    const { id, type } = req.params;
    if (!['bin', 'hex', 'elf'].includes(type)) {
      return res.status(400).json({ error: 'Unsupported artifact type' });
    }
    await verifyProjectAccess(id, (req as any).currentUser);
    const projectDir = path.join(projectManager.getProjectsDir(), id);
    if (!fs.existsSync(projectDir)) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    const buildDir = path.join(projectDir, 'build');
    if (!fs.existsSync(buildDir)) {
      return res.status(404).json({ error: 'Build directory not found.' });
    }

    const files = fs.readdirSync(buildDir);
    const artifactFile = files.find(f => f.endsWith(`.${type}`));

    if (!artifactFile) {
      return res.status(404).json({ error: `No .${type} file found.` });
    }

    const filePath = path.join(buildDir, artifactFile);
    res.download(filePath, artifactFile);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// Serve built Frontend SPA in production when frontend/dist exists
const frontendDistDir = fs.existsSync(path.resolve(process.cwd(), 'frontend/dist'))
  ? path.resolve(process.cwd(), 'frontend/dist')
  : path.resolve(process.cwd(), '../frontend/dist');

if (fs.existsSync(frontendDistDir)) {
  app.use(express.static(frontendDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/ws/')) {
      return next();
    }
    res.sendFile(path.join(frontendDistDir, 'index.html'));
  });
}

// Startup initialization
async function initServer() {
  await projectManager.ensureDemoProject();
  server.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 EmbedXLab — Cloud IDE for Modern Mbed CE Development`);
    console.log(`🌐 Server running on http://localhost:${PORT}`);
    console.log(`📡 WebSocket Log Stream   : ws://localhost:${PORT}/ws/logs`);
    console.log(`🔌 WebSocket Serial Stream: ws://localhost:${PORT}/ws/serial`);
    console.log(`=======================================================`);
  });
}

initServer();
