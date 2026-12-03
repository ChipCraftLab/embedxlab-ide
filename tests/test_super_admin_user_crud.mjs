import assert from 'assert';

async function runTest() {
  console.log('Testing Super Admin User Management Services (8 Services)...');

  // 1. Login as SuperAdmin
  const loginRes = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'adminpassword' })
  });
  let authData = await loginRes.json();
  if (!authData.success) {
    // Try fallback default
    const loginRes2 = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    authData = await loginRes2.json();
  }
  assert.ok(authData.success, 'SuperAdmin login must succeed');
  const token = authData.token;
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  // 1. VIEW Service
  console.log('[1/8] Testing VIEW users...');
  const viewRes = await fetch('http://localhost:3001/api/admin/super/users', { headers });
  const viewData = await viewRes.json();
  assert.ok(viewData.success, 'View users must succeed');
  assert.ok(Array.isArray(viewData.users), 'Users must be an array');
  console.log(`✓ VIEW passed. Total users: ${viewData.users.length}`);

  // 2. SEARCH Service
  console.log('[2/8] Testing SEARCH users...');
  const searchRes = await fetch('http://localhost:3001/api/admin/super/users?q=demo', { headers });
  const searchData = await searchRes.json();
  assert.ok(searchData.success, 'Search users must succeed');
  assert.ok(searchData.users.some(u => u.username === 'demo'), 'Search must find demo user');
  console.log(`✓ SEARCH passed. Matching users for "demo": ${searchData.users.length}`);

  // 3. CREATE Service
  console.log('[3/8] Testing CREATE user...');
  const testUsername = `user_crud_${Date.now()}`;
  const testEmail = `${testUsername}@chipcraftlab.internal`;
  const createRes = await fetch('http://localhost:3001/api/admin/super/users', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      username: testUsername,
      name: 'Test SuperAdmin User',
      email: testEmail,
      role: 'Developer',
      password: 'TestPassword123!',
      isEmailVerified: true
    })
  });
  const createData = await createRes.json();
  assert.ok(createData.success, `Create user must succeed: ${createData.message}`);
  const createdUser = createData.user;
  assert.equal(createdUser.username, testUsername);
  assert.equal(createdUser.role, 'Developer');
  assert.equal(createdUser.isEmailVerified, true);
  console.log(`✓ CREATE passed. Created user id: ${createdUser.id}`);

  // 4. EDIT Service
  console.log('[4/8] Testing EDIT user...');
  const editRes = await fetch(`http://localhost:3001/api/admin/super/users/${createdUser.id}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      name: 'Updated SuperAdmin User Name',
      role: 'Student'
    })
  });
  const editData = await editRes.json();
  assert.ok(editData.success, `Edit user must succeed: ${editData.message}`);
  assert.equal(editData.user.name, 'Updated SuperAdmin User Name');
  assert.equal(editData.user.role, 'Student');
  console.log(`✓ EDIT passed. Updated user name to: ${editData.user.name}, role to: ${editData.user.role}`);

  // 5. SUSPEND Service
  console.log('[5/8] Testing SUSPEND user...');
  const suspendRes = await fetch(`http://localhost:3001/api/admin/super/users/${createdUser.id}/suspend`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ suspend: true })
  });
  const suspendData = await suspendRes.json();
  assert.ok(suspendData.success, 'Suspend user must succeed');
  assert.equal(suspendData.isSuspended, true);
  console.log(`✓ SUSPEND passed. User is suspended: ${suspendData.isSuspended}`);

  // 6. ACTIVATE Service
  console.log('[6/8] Testing ACTIVATE user...');
  const activateRes = await fetch(`http://localhost:3001/api/admin/super/users/${createdUser.id}/suspend`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ suspend: false })
  });
  const activateData = await activateRes.json();
  assert.ok(activateData.success, 'Activate user must succeed');
  assert.equal(activateData.isSuspended, false);
  console.log(`✓ ACTIVATE passed. User is suspended: ${activateData.isSuspended}`);

  // 7. RESET ACCESS Service
  console.log('[7/8] Testing RESET ACCESS for user...');
  const resetRes = await fetch(`http://localhost:3001/api/admin/super/users/${createdUser.id}/reset-access`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      unlock: true,
      clearSessions: true,
      newPassword: 'BrandNewSecurePassword123!'
    })
  });
  const resetData = await resetRes.json();
  assert.ok(resetData.success, `Reset access must succeed: ${resetData.message}`);
  console.log(`✓ RESET ACCESS passed: ${resetData.message}`);

  // Verify that the user can now login with the new password
  const newLoginRes = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: testUsername, password: 'BrandNewSecurePassword123!' })
  });
  const newLoginData = await newLoginRes.json();
  assert.ok(newLoginData.success, 'User must be able to log in with new password after access reset');
  console.log(`✓ Login with reset password verified for ${testUsername}!`);

  // 8. DELETE Service
  console.log('[8/8] Testing DELETE user...');
  const deleteRes = await fetch(`http://localhost:3001/api/admin/super/users/${createdUser.id}`, {
    method: 'DELETE',
    headers
  });
  const deleteData = await deleteRes.json();
  assert.ok(deleteData.success, `Delete user must succeed: ${deleteData.message}`);
  console.log(`✓ DELETE passed: ${deleteData.message}`);

  // Verify user is gone
  const verifyDelRes = await fetch(`http://localhost:3001/api/admin/super/users?q=${testUsername}`, { headers });
  const verifyDelData = await verifyDelRes.json();
  assert.equal(verifyDelData.users.filter(u => u.id === createdUser.id).length, 0, 'User should no longer exist');
  console.log('✓ Verified user removed from directory!');

  console.log('\n🎉 ALL 8 USER SERVICES (VIEW, SEARCH, CREATE, EDIT, SUSPEND, ACTIVATE, RESET ACCESS, DELETE) SUCCESSFULLY VERIFIED ON BACKEND!');
}

runTest().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
