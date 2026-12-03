import http from 'http';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://localhost:3001';

async function req(url, options = {}) {
  const res = await fetch(`${BASE_URL}${url}`, options);
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

async function runTests() {
  console.log('================================================================');
  console.log(' EMBEDXLAB IDE — PRODUCTION REMEDIATION & VALIDATION SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(name, condition, details = '') {
    if (condition) {
      console.log(`[PASS] ${name}`);
      passed++;
    } else {
      console.error(`[FAIL] ${name} — ${details}`);
      failed++;
    }
  }

  // ---------------------------------------------------------------------------
  // TEST 1: System Toolchains Discovery & Native Detection
  // ---------------------------------------------------------------------------
  console.log('--- TEST 1: Native Embedded Toolchains Detection ---');
  const sysRes = await req('/api/system/status');
  assert('System status is online', sysRes.status === 200 && sysRes.data.status === 'online');
  const tcs = sysRes.data.toolchains || {};
  assert('ARM GNU Toolchain (arm-none-eabi-gcc) detected', !!tcs.armGcc, tcs.armGcc);
  assert('CMake detected', !!tcs.cmake, tcs.cmake);
  assert('Ninja detected', !!tcs.ninja, tcs.ninja);
  assert('Native Arduino CLI detected in tools/bin', !!tcs.arduinoCli && tcs.arduinoCli.includes('arduino-cli'), tcs.arduinoCli);

  // ---------------------------------------------------------------------------
  // TEST 2: SEC-001 — Google OAuth Cryptographic Verification
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 2: SEC-001 Google OAuth Cryptographic Verification ---');
  // 2a: Send fake unverified payload with raw email and googleId
  const fakeOAuthRes = await req('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@embedxlab.io',
      googleId: 'forged_attacker_id_9999',
      name: 'Attacker'
    })
  });
  assert('Fake unverified Google OAuth payload is rejected', fakeOAuthRes.status === 400 || fakeOAuthRes.status === 401, `Status: ${fakeOAuthRes.status}`);

  // 2b: Send forged/invalid raw token
  const forgedTokenRes = await req('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      credential: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NSIsImVtYWlsIjoidmljdGltQHRlc3QuY29tIn0.fake_signature'
    })
  });
  assert('Forged Google ID token signature is rejected cryptographically', forgedTokenRes.status === 401, `Status: ${forgedTokenRes.status}`);

  // ---------------------------------------------------------------------------
  // TEST 3: SEC-002 — Project Authentication & IDOR Protection
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 3: SEC-002 Project Auth & IDOR Protection ---');
  
  // 3a: Unauthenticated access to /api/projects must be blocked
  const anonProjList = await req('/api/projects');
  assert('Anonymous GET /api/projects is blocked (HTTP 401)', anonProjList.status === 401, `Status: ${anonProjList.status}`);

  const anonProjCreate = await req('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Hacked_Project' })
  });
  assert('Anonymous POST /api/projects is blocked (HTTP 401)', anonProjCreate.status === 401, `Status: ${anonProjCreate.status}`);

  // Login as SuperAdmin to get authentic admin token
  let adminLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'adminpassword' })
  });
  if (!adminLogin.data?.token) {
    adminLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
  }
  const adminToken = adminLogin.data?.token;
  assert('SuperAdmin login succeeds', !!adminToken, JSON.stringify(adminLogin.data));

  // Register and login as Student User A
  const tsA = Date.now();
  const regARes = await req('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: `student_a_${tsA}`,
      name: 'Student User A',
      email: `student_a_${tsA}@embedxlab.io`,
      password: 'Password123!',
      role: 'Student'
    })
  });
  const userAId = regARes.data?.user?.id;
  assert('User A registered', !!userAId, JSON.stringify(regARes.data));

  // Verify and approve User A via Admin
  await req(`/api/admin/super/users/${userAId}/verify-approve`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });

  // Login as User A
  const userALogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: `student_a_${tsA}`, password: 'Password123!' })
  });
  const userAToken = userALogin.data?.token;
  assert('User A authenticated successfully', !!userAToken, JSON.stringify(userALogin.data));

  // User A creates Project A
  const projARes = await req('/api/projects', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userAToken}`
    },
    body: JSON.stringify({
      name: 'UserA_Private_Firmware',
      target: 'ARDUINO_UNO',
      framework: 'arduino'
    })
  });
  const projectA = projARes.data;
  assert('User A creates Project A', projARes.status === 201 && !!projectA?.id, `ID: ${projectA?.id}`);

  // Register and login as Student User B
  const tsB = Date.now() + 1;
  const regBRes = await req('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: `student_b_${tsB}`,
      name: 'Student User B',
      email: `student_b_${tsB}@embedxlab.io`,
      password: 'Password123!',
      role: 'Student'
    })
  });
  const userBId = regBRes.data?.user?.id;
  assert('User B registered', !!userBId, JSON.stringify(regBRes.data));

  await req(`/api/admin/super/users/${userBId}/verify-approve`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });

  const userBLogin = await req('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: `student_b_${tsB}`, password: 'Password123!' })
  });
  const userBToken = userBLogin.data?.token;
  assert('User B authenticated successfully', !!userBToken, JSON.stringify(userBLogin.data));

  // User B tries to view User A's project (IDOR attack)
  const idorReadRes = await req(`/api/projects/${projectA.id}`, {
    headers: { 'Authorization': `Bearer ${userBToken}` }
  });
  assert('IDOR Attack Blocked: User B cannot read User A project (HTTP 403)', idorReadRes.status === 403, `Status: ${idorReadRes.status}`);

  // User B tries to overwrite User A's project file (IDOR tampering)
  const idorWriteRes = await req(`/api/projects/${projectA.id}/file`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userBToken}`
    },
    body: JSON.stringify({ path: 'main.cpp', content: '// Hacked by User B' })
  });
  assert('IDOR Attack Blocked: User B cannot modify User A file (HTTP 403)', idorWriteRes.status === 403, `Status: ${idorWriteRes.status}`);

  // User B tries to delete User A's project
  const idorDeleteRes = await req(`/api/projects/${projectA.id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${userBToken}` }
  });
  assert('IDOR Attack Blocked: User B cannot delete User A project (HTTP 403)', idorDeleteRes.status === 403, `Status: ${idorDeleteRes.status}`);

  // ---------------------------------------------------------------------------
  // TEST 4: SEC-003 — Path Traversal Prevention
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 4: SEC-003 Path Traversal Prevention ---');
  const pathTraversalRes = await req(`/api/projects/..%2F..%2Fevil`, {
    headers: { 'Authorization': `Bearer ${userAToken}` }
  });
  assert('Directory traversal in project ID is rejected (HTTP 400/404/500)', pathTraversalRes.status >= 400);

  const fileTraversalRes = await req(`/api/projects/${projectA.id}/file`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userAToken}`
    },
    body: JSON.stringify({ path: '../../evil.txt', content: 'escape' })
  });
  assert('Path traversal in file path is rejected (HTTP 500)', fileTraversalRes.status >= 400);

  // ---------------------------------------------------------------------------
  // TEST 5: SEC-004 — Terminal WebSocket Authentication Handshake
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 5: SEC-004 Terminal WebSocket Authentication ---');
  // Attempt unauthenticated HTTP Upgrade to /ws/terminal
  const wsAuthCheck = await new Promise((resolve) => {
    const request = http.request({
      hostname: 'localhost',
      port: 3001,
      path: '/ws/terminal',
      headers: {
        'Connection': 'Upgrade',
        'Upgrade': 'websocket',
        'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==',
        'Sec-WebSocket-Version': '13'
      }
    });

    request.on('response', (res) => {
      resolve({ status: res.statusCode });
    });

    request.on('error', (err) => {
      resolve({ error: err.message });
    });

    request.end();
  });
  assert('Unauthenticated WebSocket upgrade to /ws/terminal is rejected (HTTP 401)', wsAuthCheck.status === 401, `Status: ${wsAuthCheck.status}`);

  // ---------------------------------------------------------------------------
  // TEST 6: OPS-001 & BUG-007 — Real Physical Backups & Report Downloads
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 6: OPS-001 Real Physical Backups & Reports ---');
  const backupTrigger = await req('/api/admin/super/backups', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({ description: 'Pre-production validation backup' })
  });
  assert('Trigger backup succeeds', backupTrigger.status === 200 && backupTrigger.data.success);
  const createdBackup = backupTrigger.data.backup;
  assert('Backup has non-zero size', createdBackup.sizeBytes > 0, `${createdBackup.sizeBytes} bytes`);
  assert('Backup has SHA-256 checksum', createdBackup.checksum.startsWith('sha256:'), createdBackup.checksum);

  // Verify backup archive file exists physically on disk
  const backupDownloadRes = await req(`/api/admin/super/backups/${createdBackup.id}/download`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  assert('Backup archive file is physically downloadable (HTTP 200)', backupDownloadRes.status === 200);

  // Test report download (BUG-007 fix)
  const reportDownloadRes = await req('/api/admin/super/reports/download?type=users', {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  assert('Report download route works (HTTP 200)', reportDownloadRes.status === 200);

  // ---------------------------------------------------------------------------
  // TEST 7: Native Arduino Build Compilation Flow
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST 7: Native Arduino Compilation Execution ---');
  // Write sketch to Project A
  await req(`/api/projects/${projectA.id}/file`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userAToken}`
    },
    body: JSON.stringify({
      path: 'main.cpp',
      content: '#include <Arduino.h>\nvoid setup(){pinMode(13, OUTPUT);} void loop(){digitalWrite(13, HIGH); delay(100); digitalWrite(13, LOW); delay(100);}'
    })
  });

  const buildSubmitRes = await req('/api/build', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userAToken}`
    },
    body: JSON.stringify({ projectId: projectA.id })
  });
  assert('Build job submitted by owner', buildSubmitRes.status === 202 && !!buildSubmitRes.data.id);
  const jobId = buildSubmitRes.data.id;

  // Poll for completion
  let jobData = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const poll = await req(`/api/build/${jobId}`, {
      headers: { 'Authorization': `Bearer ${userAToken}` }
    });
    if (poll.data.status === 'successful' || poll.data.status === 'failed') {
      jobData = poll.data;
      break;
    }
  }
  assert('Arduino build completes successfully', jobData?.status === 'successful', `Status: ${jobData?.status}`);
  assert('Arduino build produces .bin, .elf, and .hex artifacts', jobData?.artifacts?.length >= 3);

  // Clean up test project
  await req(`/api/projects/${projectA.id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${userAToken}` }
  });

  console.log('\n================================================================');
  console.log(` VALIDATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
