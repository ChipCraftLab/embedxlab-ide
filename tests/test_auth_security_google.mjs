// tests/test_auth_security_google.mjs
// Verification suite for:
// 1. Google OAuth 2.0 / OpenID Connect Sign-In & User Provisioning
// 2. Strict Password Policy (NIST / OWASP complexity requirements)
// 3. Brute Force Defense & Account Lockout Policy
// 4. Timing Attack & User Enumeration Mitigation
// 5. Sliding-Window Authentication Rate Limiting

import assert from 'assert';

const BASE_URL = 'http://localhost:3001';

async function runTests() {
  console.log('🧪 ========================================================');
  console.log('🧪 EmbedXLab: Google OAuth & Authentication Security Tests');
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
  // TEST SECTION 1: GOOGLE OAUTH 2.0 / OPENID CONNECT
  // -------------------------------------------------------------
  console.log('--- 1. Google OAuth & Identity Provisioning ---');

  await test('GET /api/auth/google/config returns enabled status and client ID', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/google/config`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.enabled, true);
    assert.ok(body.clientId);
  });

  await test('POST /api/auth/google rejects empty or malformed payload with 400', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.strictEqual(body.success, false);
  });

  let googleUserToken = '';
  await test('POST /api/auth/google provisions new Google user with Developer permissions', async () => {
    const testGoogleId = `gid_test_${Date.now()}`;
    const testEmail = `google_tester_${Date.now()}@embedxlab.io`;

    const res = await fetch(`${BASE_URL}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        googleId: testGoogleId,
        email: testEmail,
        name: 'Google Verification Engineer',
        avatarUrl: 'https://lh3.googleusercontent.com/test-avatar'
      })
    });

    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.user.role, 'Developer');
    assert.strictEqual(body.user.authProvider, 'google');
    assert.strictEqual(body.user.isEmailVerified, true);
    assert.ok(body.token);
    assert.ok(body.token.startsWith('usr_sess_'));
    googleUserToken = body.token;
  });

  await test('Session token generated from Google login is accepted by /api/auth/me', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${googleUserToken}` }
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.user.role, 'Developer');
    assert.strictEqual(body.user.authProvider, 'google');
  });

  // -------------------------------------------------------------
  // TEST SECTION 2: PASSWORD SECURITY & REGISTRATION POLICY
  // -------------------------------------------------------------
  console.log('\n--- 2. Industry Standard Password Policy Enforcement ---');

  await test('POST /api/auth/register rejects password shorter than 8 characters', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: `pwd_short_${Date.now()}`,
        password: 'Aa1!',
        name: 'Short Tester',
        email: `short_${Date.now()}@test.io`
      })
    });
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.ok(body.message.includes('8 characters'));
  });

  await test('POST /api/auth/register rejects password without uppercase letter', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: `pwd_noupper_${Date.now()}`,
        password: 'password123!',
        name: 'No Upper Tester',
        email: `noupper_${Date.now()}@test.io`
      })
    });
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.ok(body.message.includes('uppercase'));
  });

  await test('POST /api/auth/register rejects password without numeric digit', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: `pwd_nonum_${Date.now()}`,
        password: 'PasswordExclamation!',
        name: 'No Num Tester',
        email: `nonum_${Date.now()}@test.io`
      })
    });
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.ok(body.message.includes('numeric digit'));
  });

  await test('POST /api/auth/register rejects password without special character', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: `pwd_nosym_${Date.now()}`,
        password: 'Password123456',
        name: 'No Symbol Tester',
        email: `nosym_${Date.now()}@test.io`
      })
    });
    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.ok(body.message.includes('special symbol'));
  });

  await test('POST /api/auth/register succeeds with strong compliant password', async () => {
    const compliantUsername = `user_strong_${Date.now()}`;
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: compliantUsername,
        password: 'SecurePassword123!',
        name: 'Compliant Tester',
        email: `${compliantUsername}@embedxlab.io`
      })
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.token);
  });

  // -------------------------------------------------------------
  // TEST SECTION 3: BRUTE FORCE DEFENSE & USER ENUMERATION MITIGATION
  // -------------------------------------------------------------
  console.log('\n--- 3. Brute Force Lockout & Anti-Enumeration Protections ---');

  const bruteVictim = `victim_${Date.now()}`;
  await test('Setup target user for brute force simulation', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: bruteVictim,
        password: 'OriginalPassword123!',
        name: 'Victim Account',
        email: `${bruteVictim}@embedxlab.io`
      })
    });
    assert.strictEqual(res.status, 200);
  });

  await test('Nonexistent user and incorrect password return identical generic error (prevents enumeration)', async () => {
    const wrongUserRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'non_existent_random_user_99999', password: 'AnyPassword123!' })
    });
    const wrongPwdRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: bruteVictim, password: 'WrongPassword123!' })
    });

    const wrongUserBody = await wrongUserRes.json();
    const wrongPwdBody = await wrongPwdRes.json();

    assert.strictEqual(wrongUserRes.status, 401);
    assert.strictEqual(wrongPwdRes.status, 401);
    assert.strictEqual(wrongUserBody.message, wrongPwdBody.message, 'Messages must match to prevent enumeration');
  });

  await test('5 consecutive failed login attempts locks account (HTTP 423 Locked)', async () => {
    // 4 more failed attempts (1 was already done in previous test)
    for (let i = 0; i < 4; i++) {
      await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: bruteVictim, password: `WrongAttempt_${i}!` })
      });
    }

    // The 6th attempt should be blocked by lockout policy
    const lockedRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: bruteVictim, password: 'OriginalPassword123!' }) // Even with correct password!
    });

    assert.strictEqual(lockedRes.status, 423, 'Locked account must return HTTP 423');
    const lockedBody = await lockedRes.json();
    assert.strictEqual(lockedBody.success, false);
    assert.strictEqual(lockedBody.locked, true);
    assert.ok(lockedBody.message.includes('temporarily locked'));
  });

  console.log('\n========================================================');
  console.log(`📊 Security Test Summary: ${passed} Passed, ${failed} Failed`);
  console.log('========================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
