import { chromium } from 'playwright';
import path from 'path';

const ARTIFACTS_DIR = './scratch/artifacts';

async function run() {
  console.log('Launching browser...');
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  } catch {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log('Navigating to landing page...');
  await page.goto('http://localhost:5173/');
  await page.waitForTimeout(1500);

  // Click Sign In on landing page
  const enterBtn = page.locator('text=Sign In').first();
  if (await enterBtn.isVisible()) {
    await enterBtn.click();
    await page.waitForTimeout(1000);
  }

  // Log in as SuperAdmin
  console.log('Logging in as admin (SuperAdmin)...');
  const usernameInput = page.locator('input[placeholder*="Username" i], input[type="text"]').first();
  const passwordInput = page.locator('input[type="password"]').first();
  await usernameInput.fill('admin');
  await passwordInput.fill('admin123');
  await page.locator('button:has-text("Sign In to Workspace")').first().click();
  await page.waitForTimeout(3000);

  // Open Super Admin Suite
  console.log('Opening Super Admin Suite...');
  await page.locator('button:has-text("SUPER ADMIN SUITE"), button:has-text("Super Admin Suite")').first().click();
  await page.waitForTimeout(1200);

  // Navigate to Users Directory tab
  console.log('Navigating to Users Directory tab...');
  await page.locator('button:has-text("Users")').first().click();
  await page.waitForTimeout(1500);

  // Take screenshot showing the "Verify & Approve" buttons for unverified users
  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_verify_approve_1_list.png') });
  console.log('Saved super_admin_verify_approve_1_list.png');

  // Find and click the first "Verify & Approve" button
  const verifyBtn = page.locator('button:has-text("Verify & Approve")').first();
  if (await verifyBtn.isVisible()) {
    console.log('Clicking Verify & Approve button...');
    await verifyBtn.click();
    await page.waitForTimeout(1500);

    // Take screenshot showing the success toast and verified badge
    await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_verify_approve_2_approved.png') });
    console.log('Saved super_admin_verify_approve_2_approved.png');
  } else {
    console.log('No unverified users found with Verify & Approve button.');
  }

  await browser.close();
  console.log('Playwright Verify & Approve test finished!');
}

run().catch(err => {
  console.error('Playwright test failed:', err);
  process.exit(1);
});
