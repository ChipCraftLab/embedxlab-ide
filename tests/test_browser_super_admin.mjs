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

  // If on landing page, click Sign In / Launch
  const enterBtn = page.locator('text=Sign In').first();
  if (await enterBtn.isVisible()) {
    console.log('Clicking Sign In on landing page...');
    await enterBtn.click();
    await page.waitForTimeout(1000);
  }

  // Fill in login form
  console.log('Logging in as admin (SuperAdmin)...');
  const usernameInput = page.locator('input[placeholder*="Username" i], input[type="text"]').first();
  const passwordInput = page.locator('input[type="password"]').first();

  await usernameInput.fill('admin');
  await passwordInput.fill('admin123');
  await page.locator('button:has-text("Sign In to Workspace")').first().click();

  // Wait for IDE workspace to load
  await page.waitForTimeout(4000);

  // Take screenshot of IDE workspace with Super Admin button
  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_1_ide_workspace.png') });
  console.log('Saved super_admin_1_ide_workspace.png');

  // Look for SUPER ADMIN SUITE button
  const superAdminBtn = page.locator('button:has-text("SUPER ADMIN SUITE"), button:has-text("Super Admin Suite")').first();
  console.log('Is Super Admin button visible?', await superAdminBtn.isVisible());
  if (await superAdminBtn.isVisible()) {
    await superAdminBtn.click();
    await page.waitForTimeout(1500);
    
    // Screenshot Super Admin Suite Modal (Dashboard tab)
    await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_2_dashboard.png') });
    console.log('Saved super_admin_2_dashboard.png');

    // Click Feature Flags module tab
    const featureFlagsTab = page.locator('button:has-text("Feature Flags")').first();
    if (await featureFlagsTab.isVisible()) {
      await featureFlagsTab.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_3_feature_flags.png') });
      console.log('Saved super_admin_3_feature_flags.png');

      // Click the first Disable button (AI Assistant)
      const disableBtn = page.locator('button:has-text("Disable")').first();
      if (await disableBtn.isVisible()) {
        console.log('Disabling AI Assistant feature flag...');
        await disableBtn.click();
        await page.waitForTimeout(1200);
      }
    }

    // Close the Super Admin Suite modal
    const closeBtn = page.locator('button:has-text("Close Command Center")').first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
      await page.waitForTimeout(1000);
    }

    // Take screenshot showing AI Assistant is removed/disabled in IDE
    await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_7_ai_disabled_in_ide.png') });
    console.log('Saved super_admin_7_ai_disabled_in_ide.png');

    // Open Super Admin Suite again and Re-enable AI Assistant
    await page.locator('button:has-text("SUPER ADMIN SUITE"), button:has-text("Super Admin Suite")').first().click();
    await page.waitForTimeout(1000);
    await page.locator('button:has-text("Feature Flags")').first().click();
    await page.waitForTimeout(800);
    const enableBtn = page.locator('button:has-text("Enable")').first();
    if (await enableBtn.isVisible()) {
      console.log('Re-enabling AI Assistant feature flag...');
      await enableBtn.click();
      await page.waitForTimeout(1200);
    }

    // Now test Maintenance Mode
    const maintenanceTab = page.locator('button:has-text("Maintenance Mode")').first();
    if (await maintenanceTab.isVisible()) {
      console.log('Navigating to Maintenance Mode...');
      await maintenanceTab.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_8_maintenance_tab.png') });
      console.log('Saved super_admin_8_maintenance_tab.png');

      // Turn on Maintenance Mode
      const toggleMaintBtn = page.locator('button:has-text("Activate Maintenance")').first();
      if (await toggleMaintBtn.isVisible()) {
        console.log('Activating Maintenance Mode...');
        await toggleMaintBtn.click();
        await page.waitForTimeout(1500);
      }
    }

    // Close modal to see maintenance banner
    await page.locator('button:has-text("Close Command Center")').first().click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'super_admin_9_maintenance_banner_active.png') });
    console.log('Saved super_admin_9_maintenance_banner_active.png');

    // Turn off maintenance mode to leave system clean
    await page.locator('button:has-text("SUPER ADMIN SUITE"), button:has-text("Super Admin Suite")').first().click();
    await page.waitForTimeout(1000);
    await page.locator('button:has-text("Maintenance Mode")').first().click();
    await page.waitForTimeout(800);
    const disableMaintBtn = page.locator('button:has-text("Deactivate Maintenance")').first();
    if (await disableMaintBtn.isVisible()) {
      console.log('Deactivating Maintenance Mode...');
      await disableMaintBtn.click();
      await page.waitForTimeout(1200);
    }
  }

  await browser.close();
  console.log('All Playwright verification tests complete!');
}

run().catch(err => {
  console.error('Playwright test failed:', err);
  process.exit(1);
});
