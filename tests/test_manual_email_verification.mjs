async function run() {
  console.log('=== Step 1: Register new unverified user ===');
  const timestamp = Date.now();
  const regRes = await fetch('http://localhost:3001/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: `unverified_${timestamp}`,
      name: 'Unverified Test User',
      email: `unverified_${timestamp}@testdomain.io`,
      password: 'Password123!',
      role: 'Developer'
    })
  });
  const regData = await regRes.json();
  console.log('Register response:', regRes.status, regData.success, 'isEmailVerified:', regData.user?.isEmailVerified);
  if (!regData.user || regData.user.isEmailVerified !== false) {
    throw new Error('Expected new user to be unverified!');
  }
  const targetUserId = regData.user.id;

  console.log('\n=== Step 2: Confirm unverified login is blocked ===');
  const loginAttempt = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: `unverified_${timestamp}`, password: 'Password123!' })
  });
  const loginAttemptData = await loginAttempt.json();
  console.log('Login attempt status:', loginAttempt.status, loginAttemptData.message);
  if (loginAttempt.status !== 403 || !loginAttemptData.unverified) {
    throw new Error('Expected login to be blocked due to unverified email!');
  }
  console.log('[PASS] Unverified user login blocked as expected.');

  console.log('\n=== Step 3: Login as SuperAdmin ===');
  const adminLogin = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' })
  });
  const adminData = await adminLogin.json();
  const token = adminData.token;
  console.log('SuperAdmin logged in:', adminData.user?.role);

  console.log('\n=== Step 4: Super Admin calls /api/admin/super/users/:id/verify-approve ===');
  const approveRes = await fetch(`http://localhost:3001/api/admin/super/users/${targetUserId}/verify-approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  const approveData = await approveRes.json();
  console.log('Approve response status:', approveRes.status, approveData.message);
  console.log('User status after approval:', approveData.user?.isEmailVerified);
  if (!approveData.success || approveData.user?.isEmailVerified !== true) {
    throw new Error('Approval failed: ' + JSON.stringify(approveData));
  }
  console.log('[PASS] Super Admin successfully verified and approved user!');

  console.log('\n=== Step 5: Verify user can now log in without activation link ===');
  const nowLogin = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: `unverified_${timestamp}`, password: 'Password123!' })
  });
  const nowLoginData = await nowLogin.json();
  console.log('Login after admin approval status:', nowLogin.status, 'Token granted:', !!nowLoginData.token);
  if (nowLogin.status !== 200 || !nowLoginData.token) {
    throw new Error('Login failed after approval: ' + JSON.stringify(nowLoginData));
  }
  console.log('[PASS] Approved user successfully logged in!');

  console.log('\n>>> MANUAL ADMIN EMAIL VERIFICATION & APPROVAL VERIFIED WITH 100% SUCCESS! <<<');
}

run().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
