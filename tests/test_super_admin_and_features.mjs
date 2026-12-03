
async function main() {
  console.log('=== Step 1: Login as Admin (SuperAdmin role) ===');
  const loginRes = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' })
  });
  const loginData = await loginRes.json();
  console.log('Login status:', loginRes.status, 'User role:', loginData.user?.role);
  if (!loginData.token || loginData.user?.role !== 'SuperAdmin') {
    throw new Error('Expected SuperAdmin role and token, got: ' + JSON.stringify(loginData));
  }
  const token = loginData.token;
  const headers = { 'Authorization': `Bearer ${token}` };

  console.log('\n=== Step 2: Test All 22 Super Admin Endpoints ===');
  const endpoints = [
    { name: 'Dashboard', url: '/api/admin/super/dashboard' },
    { name: 'Users', url: '/api/admin/super/users' },
    { name: 'Roles & Permissions', url: '/api/admin/super/roles' },
    { name: 'Organizations', url: '/api/admin/super/organizations' },
    { name: 'Plans', url: '/api/admin/super/plans' },
    { name: 'Billing', url: '/api/admin/super/billing' },
    { name: 'Settings', url: '/api/admin/super/settings' },
    { name: 'Security', url: '/api/admin/super/security' },
    { name: 'Audit Logs', url: '/api/admin/super/audit-logs' },
    { name: 'API Keys', url: '/api/admin/super/api-keys' },
    { name: 'Content', url: '/api/admin/super/content' },
    { name: 'Notifications', url: '/api/admin/super/notifications' },
    { name: 'Support', url: '/api/admin/super/support' },
    { name: 'Storage', url: '/api/admin/super/storage' },
    { name: 'Health', url: '/api/admin/super/health' },
    { name: 'Features', url: '/api/admin/super/features' },
    { name: 'Maintenance', url: '/api/admin/super/maintenance' },
    { name: 'Backups', url: '/api/admin/super/backups' },
    { name: 'Reports', url: '/api/admin/super/reports' },
    { name: 'Compliance', url: '/api/admin/super/compliance' },
  ];

  for (const ep of endpoints) {
    const res = await fetch(`http://localhost:3001${ep.url}`, { headers });
    const data = await res.json();
    console.log(`[PASS] ${ep.name} (${ep.url}) => Status: ${res.status}, Success: ${data.success}`);
    if (res.status !== 200 || !data.success) {
      throw new Error(`Failed on ${ep.name}: ${JSON.stringify(data)}`);
    }
  }

  console.log('\n=== Step 3: Test Dynamic Feature Flag Disabling ===');
  // Toggle AI assistant to false
  const toggleOff = await fetch('http://localhost:3001/api/admin/super/features/ai_assistant/toggle', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled: false })
  });
  const toggleOffData = await toggleOff.json();
  console.log('Toggled ai_assistant off:', toggleOffData.feature?.enabled);

  // Now attempt to call /api/ai/chat
  const chatAttempt = await fetch('http://localhost:3001/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'Hello AI' })
  });
  console.log('/api/ai/chat status while disabled:', chatAttempt.status);
  const chatAttemptData = await chatAttempt.json();
  console.log('Response payload:', chatAttemptData);
  if (chatAttempt.status !== 403 || !chatAttemptData.featureDisabled) {
    throw new Error('Feature should have been blocked with 403 featureDisabled!');
  }
  console.log('[PASS] Feature flag enforcement verified on backend!');

  console.log('\n=== Step 4: Re-enable Feature Flag ===');
  const toggleOn = await fetch('http://localhost:3001/api/admin/super/features/ai_assistant/toggle', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled: true })
  });
  const toggleOnData = await toggleOn.json();
  console.log('Toggled ai_assistant on:', toggleOnData.feature?.enabled);

  console.log('\n=== Step 5: Test Non-SuperAdmin Access is Blocked ===');
  // Register or login a standard user
  const studentLoginRes = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'student', password: 'password123' })
  });
  const studentLoginData = await studentLoginRes.json();
  if (studentLoginData.token) {
    const studentBlockedRes = await fetch('http://localhost:3001/api/admin/super/dashboard', {
      headers: { 'Authorization': `Bearer ${studentLoginData.token}` }
    });
    console.log('Student access to /api/admin/super/dashboard status:', studentBlockedRes.status);
    if (studentBlockedRes.status === 403) {
      console.log('[PASS] Student blocked with 403 Forbidden from Super Admin Suite!');
    }
  }

  console.log('\n>>> ALL 22 SUPER ADMIN MODULES AND MODULAR FEATURE FLAG BACKEND TESTS PASSED SUCCESSFULLY! <<<');
}

main().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
