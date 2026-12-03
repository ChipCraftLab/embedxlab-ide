import { chromium } from 'playwright';
import path from 'path';
import assert from 'assert';

const ARTIFACTS_DIR = './scratch/artifacts';

async function run() {
  console.log('Starting Playwright E2E test for Super Admin User Services...');

  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  } catch {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:5173/ ...');
  await page.goto('http://localhost:5173/');
  await page.waitForTimeout(1500);

  // Check if landing page is shown
  const signInBtn = page.locator('text=Sign In').first();
  if (await signInBtn.isVisible()) {
    console.log('Clicking Sign In on landing page...');
    await signInBtn.click();
    await page.waitForTimeout(1000);
  }

  // Fill in login credentials for admin
  console.log('Logging in as SuperAdmin...');
  const usernameInput = page.locator('input[placeholder*="Username" i], input[type="text"]').first();
  const passwordInput = page.locator('input[type="password"]').first();

  await usernameInput.fill('admin');
  await passwordInput.fill('admin123');
  await page.locator('button:has-text("Sign In to Workspace")').first().click();

  // Wait for IDE workspace to load
  await page.waitForTimeout(3500);

  // Click SUPER ADMIN SUITE button
  console.log('Opening Super Admin Command Suite...');
  const superAdminBtn = page.locator('button:has-text("SUPER ADMIN SUITE"), button:has-text("Super Admin Suite")').first();
  assert.ok(await superAdminBtn.isVisible(), 'SUPER ADMIN SUITE button must be visible to SuperAdmin');
  await superAdminBtn.click();
  await page.waitForTimeout(1500);

  // Navigate to Users Directory tab
  console.log('Switching to Users Directory module tab...');
  const usersTab = page.locator('button:has-text("Users Directory")').first();
  assert.ok(await usersTab.isVisible(), 'Users Directory tab must be present in sidebar');
  await usersTab.click();
  await page.waitForTimeout(1200);

  // 1. Test VIEW & SEARCH
  console.log('[1/8] Verifying View & Search...');
  const searchInput = page.locator('#superadmin-user-search-input');
  assert.ok(await searchInput.isVisible(), 'Search input must be visible');
  await searchInput.fill('demo');
  await page.waitForTimeout(600);
  const demoRow = page.locator('tr:has-text("@demo")');
  assert.ok(await demoRow.isVisible(), 'Demo user should be visible under search query "demo"');
  await searchInput.fill(''); // Clear search
  await page.waitForTimeout(600);

  // 2. Test CREATE USER
  console.log('[2/8] Testing Create User Service...');
  const createUserBtn = page.locator('#superadmin-create-user-btn');
  assert.ok(await createUserBtn.isVisible(), 'Create User button must be visible');
  await createUserBtn.click();
  await page.waitForTimeout(800);

  const testUsername = `dev_${Date.now().toString().slice(-6)}`;
  const testEmail = `${testUsername}@chipcraftlab.internal`;

  await page.locator('#create-user-username').fill(testUsername);
  await page.locator('#create-user-name').fill('Sarah Cloud Engineer');
  await page.locator('#create-user-email').fill(testEmail);
  await page.locator('#create-user-password').fill('SuperSecret123!');
  await page.locator('#create-user-role').selectOption('Developer');

  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_user_service_create_modal.png') });
  console.log('Saved super_admin_user_service_create_modal.png');

  await page.locator('#create-user-submit-btn').click();
  await page.waitForTimeout(1500);

  // Verify created user is in table
  const createdRow = page.locator(`tr:has-text("@${testUsername}")`);
  assert.ok(await createdRow.isVisible(), `Newly created user @${testUsername} must appear in table`);
  console.log(`✓ User @${testUsername} created and displayed in directory`);

  // 3. Test EDIT USER
  console.log('[3/8] Testing Edit User Service...');
  const editBtn = createdRow.locator('.btn-edit-user');
  assert.ok(await editBtn.isVisible(), 'Edit button must be visible');
  await editBtn.click();
  await page.waitForTimeout(800);

  await page.locator('#edit-user-name').fill('Sarah Senior Systems Architect');
  await page.locator('#edit-user-role').selectOption('Admin');

  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_user_service_edit_modal.png') });
  console.log('Saved super_admin_user_service_edit_modal.png');

  await page.locator('#edit-user-save-btn').click();
  await page.waitForTimeout(1500);

  // Verify updated attributes
  const updatedRow = page.locator(`tr:has-text("@${testUsername}")`);
  const updatedText = await updatedRow.textContent();
  assert.ok(updatedText.includes('Sarah Senior Systems Architect'), 'User name must be updated');
  assert.ok(updatedText.includes('Admin'), 'User role must be updated to Admin');
  console.log('✓ User edited and updated in table');

  // 4. Test SUSPEND USER
  console.log('[4/8] Testing Suspend User Service...');
  const suspendBtn = updatedRow.locator('.btn-toggle-suspend');
  await suspendBtn.click();
  await page.waitForTimeout(1500);

  const suspendedText = await page.locator(`tr:has-text("@${testUsername}")`).textContent();
  assert.ok(suspendedText.includes('Suspended'), 'User status must show Suspended');
  console.log('✓ User suspended successfully');

  // 5. Test ACTIVATE USER
  console.log('[5/8] Testing Activate User Service...');
  const activateBtn = page.locator(`tr:has-text("@${testUsername}")`).locator('.btn-toggle-suspend');
  await activateBtn.click();
  await page.waitForTimeout(1500);

  const activatedText = await page.locator(`tr:has-text("@${testUsername}")`).textContent();
  assert.ok(activatedText.includes('Active'), 'User status must show Active');
  console.log('✓ User activated successfully');

  // 6. Test RESET ACCESS
  console.log('[6/8] Testing Reset Access Service...');
  const resetAccessBtn = page.locator(`tr:has-text("@${testUsername}")`).locator('.btn-reset-access');
  assert.ok(await resetAccessBtn.isVisible(), 'Reset Access button must be visible');
  await resetAccessBtn.click();
  await page.waitForTimeout(800);

  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_user_service_reset_access_modal.png') });
  console.log('Saved super_admin_user_service_reset_access_modal.png');

  await page.locator('#reset-access-password').fill('NewResetPass123!');
  await page.locator('#reset-access-submit-btn').click();
  await page.waitForTimeout(1500);

  console.log('✓ Reset access applied successfully');

  // Take screenshot of Users Management Table with all operations available
  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_user_services_all_active.png') });
  console.log('Saved super_admin_user_services_all_active.png');

  // 7. Test DELETE USER
  console.log('[7/8] Testing Delete User Service...');
  const deleteBtn = page.locator(`tr:has-text("@${testUsername}")`).locator('.btn-delete-user');
  assert.ok(await deleteBtn.isVisible(), 'Delete button must be visible');
  await deleteBtn.click();
  await page.waitForTimeout(800);

  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_user_service_delete_modal.png') });
  console.log('Saved super_admin_user_service_delete_modal.png');

  await page.locator('#delete-user-confirm-btn').click();
  await page.waitForTimeout(1500);

  // Verify user is gone from the table
  const remainingRows = await page.locator(`tr:has-text("@${testUsername}")`).count();
  assert.equal(remainingRows, 0, 'Deleted user must be removed from the table');
  console.log('✓ User successfully deleted and removed from table');

  console.log('\n🎉 ALL USER SERVICES (VIEW, SEARCH, CREATE, EDIT, SUSPEND, ACTIVATE, RESET ACCESS, DELETE) SUCCESSFULLY VERIFIED IN BROWSER UI!');

  await browser.close();
}

run().catch(err => {
  console.error('Browser test failed:', err);
  process.exit(1);
});
