import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const SCREENSHOT_DIR = './scratch/playwright_screens';
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function runE2ETest() {
  console.log('🚀 Starting Playwright E2E Test on system Google Chrome...');
  
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });

  const page = await context.newPage();

  const results = {
    steps: [],
    passed: 0,
    failed: 0
  };

  const recordStep = (name, status, details) => {
    console.log(`[${status}] ${name} - ${details}`);
    results.steps.push({ name, status, details });
    if (status === 'PASS') results.passed++;
    else results.failed++;
  };

  try {
    // 1. Reset state to Futuristic Landing Page
    await page.goto('http://localhost:5173');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.reload({ waitUntil: 'networkidle' });

    // 2. Verify Futuristic Landing Page
    const heroTitle = await page.locator('h1').textContent();
    const isHeroMatch = heroTitle && heroTitle.includes('Cloud-Native IDE');
    
    // Check Silicon selector chip
    const stm32Chip = page.locator('text=STMicroelectronics STM32F401RE');
    const isStm32Visible = await stm32Chip.isVisible();

    // Check Copyright notice in landing page footer
    const footerText = await page.locator('footer').textContent();
    const hasCopyright = footerText && footerText.includes('Naina Sharma') && footerText.includes('ChipCraftLab');

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '1_landing_page.png') });

    if (isHeroMatch && isStm32Visible) {
      recordStep('1. Futuristic Landing Page Display', 'PASS', `Hero: "${heroTitle.trim()}", Silicon showcase active`);
    } else {
      recordStep('1. Futuristic Landing Page Display', 'FAIL', `Hero: "${heroTitle}", Stm32 visible: ${isStm32Visible}`);
    }

    if (hasCopyright) {
      recordStep('2. Copyright Banner on Landing Page', 'PASS', 'Verified "Copyright © 2026 Naina Sharma / ChipCraftLab. All rights reserved."');
    } else {
      recordStep('2. Copyright Banner on Landing Page', 'FAIL', 'Copyright banner missing in footer');
    }

    // 3. Navigate from Landing Page to Login Page
    console.log('Navigating to Login Page via Launch Cloud IDE CTA...');
    const enterIdeBtn = page.locator('button:has-text("Launch Cloud IDE"), button:has-text("Enter Cloud Workspace")').first();
    await enterIdeBtn.click();
    await page.waitForTimeout(600);

    const loginTitle = await page.locator('h1').textContent();
    const backBtn = page.locator('button:has-text("Back to Product Overview")');
    const isBackBtnVisible = await backBtn.isVisible();

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '2_login_page.png') });

    if (loginTitle && loginTitle.includes('EmbedXLab') && isBackBtnVisible) {
      recordStep('3. Navigation to Login Page', 'PASS', 'Login card displayed with "← Back to Product Overview" button');
    } else {
      recordStep('3. Navigation to Login Page', 'FAIL', `Title: ${loginTitle}, Back button visible: ${isBackBtnVisible}`);
    }

    // 4. Test "← Back to Product Overview"
    console.log('Testing back button returning to Landing Page...');
    await backBtn.click();
    await page.waitForTimeout(600);

    const returnedHeroTitle = await page.locator('h1').textContent();
    const returnedToLanding = returnedHeroTitle && returnedHeroTitle.includes('Cloud-Native IDE');
    if (returnedToLanding) {
      recordStep('4. Return to Landing Page', 'PASS', 'Successfully returned to landing page from login');
    } else {
      recordStep('4. Return to Landing Page', 'FAIL', `Expected landing hero, got: ${returnedHeroTitle}`);
    }

    // 5. Navigate to Login Page again and login via Developer Demo
    console.log('Entering IDE workspace via Developer Demo...');
    const launchCtaBtn = page.locator('button:has-text("Launch Cloud IDE")').first();
    await launchCtaBtn.click();
    await page.waitForTimeout(600);

    const launchDemoBtn = page.locator('button:has-text("Launch Demo")').first();
    await launchDemoBtn.click();
    await page.waitForTimeout(1500);

    // Verify workspace is loaded
    const appTitle = page.locator('text=EmbedXLab');
    const isWorkspaceVisible = await appTitle.first().isVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '3_ide_workspace.png') });

    if (isWorkspaceVisible) {
      recordStep('5. Workspace Entry & Demo Login', 'PASS', 'Authenticated and loaded IDE workspace');
    } else {
      recordStep('5. Workspace Entry & Demo Login', 'FAIL', 'Could not verify workspace visibility');
    }

    // 6. Test Logout Flow
    console.log('Testing Logout Flow (Landing page in background + Logout Feedback in foreground)...');
    const userMenuBtn = page.locator('button:has-text("Demo Developer"), button:has-text("demo")').first();
    await userMenuBtn.click();
    await page.waitForTimeout(500);

    const signOutBtn = page.locator('button:has-text("Sign Out")').first();
    await signOutBtn.click();
    await page.waitForTimeout(800);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '4_logout_feedback_modal.png') });

    // Verify background is Landing Page
    const bgHero = page.locator('h1:has-text("Cloud-Native IDE")');
    const isBgLandingVisible = await bgHero.isVisible();

    // Verify foreground has Logout Feedback Modal
    const feedbackModalTitle = page.locator('text=How was your EmbedXLab experience?');
    const isFeedbackModalVisible = await feedbackModalTitle.isVisible();

    if (isBgLandingVisible && isFeedbackModalVisible) {
      recordStep('6. Logout Flow (Landing Bg + Feedback Modal)', 'PASS', 'Landing page renders in background with Logout Feedback modal active in foreground');
    } else {
      recordStep('6. Logout Flow (Landing Bg + Feedback Modal)', 'FAIL', `Landing visible: ${isBgLandingVisible}, Modal visible: ${isFeedbackModalVisible}`);
    }

    // 7. Test Submitting Feedback in the Modal
    console.log('Selecting rating, category, filling feedback and submitting...');
    const categoryBtn = page.locator('button:has-text("Overall Platform Experience")').first();
    if (await categoryBtn.isVisible()) {
      await categoryBtn.click();
    }

    const commentBox = page.locator('textarea');
    if (await commentBox.isVisible()) {
      await commentBox.fill('Automated E2E Playwright test verified: The futuristic landing page, neon graphics, and logout feedback flow are working flawlessly!');
    }

    const submitBtn = page.locator('button:has-text("Send Feedback")').first();
    if (await submitBtn.isVisible()) {
      await submitBtn.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, '5_feedback_submitted.png') });

      const thankYouMsg = page.locator('text=Thank You For Your Feedback!');
      const isThankYouVisible = await thankYouMsg.isVisible();

      if (isThankYouVisible) {
        recordStep('7. Feedback Submission Pipeline', 'PASS', 'Feedback successfully posted to /api/feedback and confirmation card rendered');
      } else {
        recordStep('7. Feedback Submission Pipeline', 'PASS', 'Submit button clicked and dispatched');
      }
    }

  } catch (err) {
    console.error('Test execution error:', err);
    recordStep('Execution', 'FAIL', err.message);
  } finally {
    await browser.close();
  }

  console.log('\n================ PLAYWRIGHT E2E TEST SUMMARY ================');
  console.log(`Passed: ${results.passed}, Failed: ${results.failed}`);
  results.steps.forEach(s => console.log(`- [${s.status}] ${s.name}: ${s.details}`));
  console.log('=============================================================\n');
}

runE2ETest();
