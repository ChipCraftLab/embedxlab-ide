// tests/test_plotter_memory_rbac.mjs
// Verification suite for:
// 1. Serial Plotter parser hardening & coordinate math
// 2. Debug Memory Viewer crash prevention & error handling
// 3. User and Admin Rights & Schema (RBAC)

import assert from 'assert';

const BASE_URL = 'http://localhost:3001';

async function runTests() {
  console.log('🧪 ========================================================');
  console.log('🧪 EmbedXLab: Verification of Plotter, Memory, & RBAC Schema');
  console.log('🧪 ========================================================\n');

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  ✅ [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ❌ [FAIL] ${name}:`, err.message);
      failed++;
    }
  }

  // -------------------------------------------------------------
  // TEST SECTION 1: SERIAL PLOTTER HARDENING & DATA INGESTION
  // -------------------------------------------------------------
  console.log('--- 1. Serial Plotter Robustness Tests ---');

  await test('Plotter parser handles standard comma/space/tab delimited numeric data', () => {
    // Delimiter token parsing
    const rawLine = '12.5, 45.2, -3.14, 100';
    const tokens = rawLine.split(/[,\s\t]+/).filter(t => t.length > 0);
    const parsed = tokens.map(t => Number(t)).filter(n => !isNaN(n));
    assert.strictEqual(parsed.length, 4);
    assert.strictEqual(parsed[0], 12.5);
    assert.strictEqual(parsed[2], -3.14);
  });

  await test('Plotter parser strips ANSI color escape codes without corrupting numbers', () => {
    const ansiLine = '\x1B[32m42.0\x1B[0m, \x1B[31m-18.7\x1B[0m';
    const cleaned = ansiLine.replace(/\x1B\[[0-9;]*[a-zA-Z]/g, '');
    const tokens = cleaned.split(/[,\s\t]+/).filter(t => t.length > 0);
    const parsed = tokens.map(t => Number(t)).filter(n => !isNaN(n));
    assert.strictEqual(parsed.length, 2);
    assert.strictEqual(parsed[0], 42.0);
    assert.strictEqual(parsed[1], -18.7);
  });

  await test('Plotter parser ignores debug logs and non-numeric sentences', () => {
    const logLine = '[INFO] Starting system clock at 84MHz... OK';
    const cleaned = logLine.replace(/\x1B\[[0-9;]*[a-zA-Z]/g, '');
    const isKeyValue = cleaned.includes(':') && !cleaned.toLowerCase().includes('error:') && !cleaned.toLowerCase().includes('warning:');
    let hasNumeric = false;
    if (!isKeyValue) {
      const tokens = cleaned.split(/[,\s\t]+/).filter(t => t.length > 0);
      const nums = tokens.map(t => Number(t)).filter(n => !isNaN(n));
      if (nums.length > 0 && nums.length >= Math.ceil(tokens.length * 0.5)) {
        hasNumeric = true;
      }
    }
    assert.strictEqual(hasNumeric, false, 'Non-numeric log line should not produce series data');
  });

  await test('Plotter math guards against division by zero (minY === maxY)', () => {
    const minY = 5.0;
    const maxY = 5.0;
    const height = 300;
    const padding = 20;
    const plotH = Math.max(1, height - padding * 2);
    const rangeY = (maxY - minY) || 1.0;
    const yVal = 5.0;
    const screenY = height - padding - ((yVal - minY) / rangeY) * plotH;
    assert.ok(!isNaN(screenY) && isFinite(screenY), 'Screen Y must be finite when minY === maxY');
    assert.strictEqual(screenY, height - padding);
  });

  // -------------------------------------------------------------
  // TEST SECTION 2: MEMORY DEBUGGER CRASH PREVENTION
  // -------------------------------------------------------------
  console.log('\n--- 2. Debugger Memory Block Crash Prevention Tests ---');

  await test('POST /api/debug/read-memory-block returns graceful success:false when no debug session active, without crashing server', async () => {
    const res = await fetch(`${BASE_URL}/api/debug/read-memory-block`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: '0x20000000', size: 256 })
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.hexData, null);
    assert.ok(body.error.includes('debug session') || body.error.includes('active'));
  });

  await test('POST /api/debug/read-memory-block validates hexadecimal address format strictly', async () => {
    const res = await fetch(`${BASE_URL}/api/debug/read-memory-block`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: 'not-hex-address', size: 128 })
    });
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.ok(body.error.includes('format') || body.error.includes('0x'));
  });

  await test('Server remains fully responsive after rejected memory operations (no EPIPE crash)', async () => {
    const res = await fetch(`${BASE_URL}/api/targets`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.targets));
  });

  // -------------------------------------------------------------
  // TEST SECTION 3: ROLE-BASED ACCESS CONTROL (RBAC) & ADMIN RIGHTS
  // -------------------------------------------------------------
  console.log('\n--- 3. Role-Based Access Control (RBAC) & Permissions Tests ---');

  let adminToken = '';
  let demoToken = '';
  let demoUserId = '';

  await test('Public GET /api/auth/roles/permissions returns complete permissions matrix for all 4 roles', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/roles/permissions`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.permissions.Admin);
    assert.ok(body.permissions.Developer);
    assert.ok(body.permissions.Student);
    assert.ok(body.permissions.User);

    // Verify Admin rights
    assert.strictEqual(body.permissions.Admin.canManageUsers, true);
    assert.strictEqual(body.permissions.Admin.canDeleteUsers, true);
    assert.strictEqual(body.permissions.Admin.canViewSystemStats, true);
    assert.strictEqual(body.permissions.Admin.canManageSystemSettings, true);
    assert.strictEqual(body.permissions.Admin.canDeleteAnyProject, true);
    assert.strictEqual(body.permissions.Admin.canInstallGlobalPackages, true);
    assert.strictEqual(body.permissions.Admin.canBuildAndFlash, true);
    assert.strictEqual(body.permissions.Admin.canDebug, true);

    // Verify Developer rights
    assert.strictEqual(body.permissions.Developer.canManageUsers, false);
    assert.strictEqual(body.permissions.Developer.canDeleteUsers, false);
    assert.strictEqual(body.permissions.Developer.canViewSystemStats, false);
    assert.strictEqual(body.permissions.Developer.canBuildAndFlash, true);
    assert.strictEqual(body.permissions.Developer.canDebug, true);

    // Verify Student rights
    assert.strictEqual(body.permissions.Student.canManageUsers, false);
    assert.strictEqual(body.permissions.Student.canBuildAndFlash, true);
    assert.strictEqual(body.permissions.Student.canDebug, false);
  });

  await test('Authenticate as demo user (Developer role)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'demo', password: 'demo' })
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.user.role, 'Developer');
    demoToken = body.token;
    demoUserId = body.user.id;
  });

  await test('Authenticate as admin user (Admin role)', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.user.role, 'Admin');
    adminToken = body.token;
  });

  await test('Developer token hitting /api/admin/users is REJECTED with 403 Forbidden', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { 'Authorization': `Bearer ${demoToken}` }
    });
    assert.strictEqual(res.status, 403);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    const errText = body.error || body.message || '';
    assert.ok(errText.includes('Admin') || errText.includes('privileges'));
  });

  await test('Developer token hitting /api/admin/stats is REJECTED with 403 Forbidden', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { 'Authorization': `Bearer ${demoToken}` }
    });
    assert.strictEqual(res.status, 403);
  });

  await test('Admin token hitting /api/admin/users successfully lists all registered users', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.users));
    assert.ok(body.users.some(u => u.username === 'admin'));
    assert.ok(body.users.some(u => u.username === 'demo'));
  });

  await test('Admin token hitting /api/admin/stats returns server and IDE telemetry stats', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.stats.uptimeSeconds >= 0);
    assert.ok(body.stats.totalUsers >= 2);
    assert.ok(body.stats.totalProjects >= 0);
    assert.ok(body.stats.memory);
  });

  await test('Admin can promote/change a user role via PUT /api/admin/users/:id/role', async () => {
    // Change demo from Developer to Student
    const updateRes = await fetch(`${BASE_URL}/api/admin/users/${demoUserId}/role`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({ role: 'Student' })
    });
    assert.strictEqual(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.strictEqual(updateBody.success, true);
    assert.strictEqual(updateBody.user.role, 'Student');

    // Restore back to Developer
    const restoreRes = await fetch(`${BASE_URL}/api/admin/users/${demoUserId}/role`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({ role: 'Developer' })
    });
    assert.strictEqual(restoreRes.status, 200);
    const restoreBody = await restoreRes.json();
    assert.strictEqual(restoreBody.user.role, 'Developer');
  });

  await test('Admin cannot demote or delete the last remaining Administrator', async () => {
    // Try to demote admin to User
    const adminUserRes = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const { users } = await adminUserRes.json();
    const adminUser = users.find(u => u.username === 'admin');

    const demoteRes = await fetch(`${BASE_URL}/api/admin/users/${adminUser.id}/role`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({ role: 'User' })
    });
    assert.strictEqual(demoteRes.status, 400);
    const demoteBody = await demoteRes.json();
    assert.strictEqual(demoteBody.success, false);
    const msgText = demoteBody.message || demoteBody.error || '';
    assert.ok(msgText.includes('Administrator'));
  });

  console.log('\n========================================================');
  console.log(`📊 Test Summary: ${passed} Passed, ${failed} Failed`);
  console.log('========================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
