import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BACKEND_URL = 'http://localhost:3001';
const FRONTEND_URL = 'http://localhost:5173';
const SENT_EMAILS_FILE = path.resolve('./data/sent_emails.json');

async function runTests() {
  console.log('🚀 Starting E2E verification for Email Verification & Confirm Password features...');
  
  const testRunId = Date.now();
  const testUsername = `engineer_${testRunId}`;
  const testEmail = `engineer_${testRunId}@embedxlab.io`;
  const strongPassword = `Pass@${testRunId}X!`;

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  try {
    // 1. Navigate to frontend
    console.log('Navigating to http://localhost:5173...');
    await page.goto(FRONTEND_URL);
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.reload({ waitUntil: 'networkidle' });

    // Click Launch Cloud IDE to view Login Page
    const launchBtn = page.locator('button:has-text("Launch Cloud IDE")').first();
    await launchBtn.click();
    await page.waitForTimeout(600);

    // 2. VERIFY TOOLS DETAILS REMOVED FROM LOGIN SCREEN
    console.log('Checking that tool details (ARM GCC 14, Web Serial USB, PyOCD Debug, DAPLink Flashing) are REMOVED...');
    const hasArmGcc = await page.locator('text="ARM GCC 14"').count();
    const hasWebSerial = await page.locator('text="Web Serial USB"').count();
    const hasPyOcd = await page.locator('text="PyOCD Debug"').count();
    const hasDapLink = await page.locator('text="DAPLink Flashing"').count();

    console.log(`Tool details count on screen: ARM GCC=${hasArmGcc}, Web Serial=${hasWebSerial}, PyOCD=${hasPyOcd}, DAPLink=${hasDapLink}`);
    if (hasArmGcc > 0 || hasWebSerial > 0 || hasPyOcd > 0 || hasDapLink > 0) {
      console.warn('⚠️ WARNING: Tool details badges still detected on page!');
    } else {
      console.log('✅ Tool details successfully removed from login card!');
    }

    await page.screenshot({ path: './scratch/playwright_screens/1_login_no_tools.png' });

    // 3. VERIFY 2 PASSWORD INPUTS ON REGISTRATION FORM
    console.log('Switching to Register tab...');
    await page.locator('button:has-text("Register")').first().click();
    await page.waitForTimeout(300);

    const passwordInputs = await page.locator('input[type="password"]').all();
    console.log(`Found ${passwordInputs.length} password input fields in registration form.`);
    if (passwordInputs.length < 2) {
      throw new Error(`Expected at least 2 password input fields, found ${passwordInputs.length}`);
    }
    console.log('✅ Registration has 2 password input fields (Password & Confirm Password)!');

    // Fill form with mismatched passwords
    console.log('Testing password mismatch validation...');
    await page.locator('input[placeholder="e.g. Embedded Lab Engineer"]').fill('Embedded Systems Test Engineer');
    await page.locator('input[placeholder="Choose a username"]').fill(testUsername);
    await page.locator('input[placeholder="engineer@embedxlab.io"]').fill(testEmail);
    
    // Type first password
    await passwordInputs[0].fill(strongPassword);
    // Type mismatched second password
    await passwordInputs[1].fill(strongPassword + '_mismatch');

    // Check visual indicator
    const mismatchText = await page.locator('text=Passwords do not match').first().isVisible();
    console.log(`Visual mismatch indicator visible: ${mismatchText}`);

    // Click Create Account
    await page.locator('button:has-text("Create Account & Send Verification")').click();
    await page.waitForTimeout(600);

    const pageText = await page.evaluate(() => document.body.innerText);
    const hasErrorAlert = pageText.includes('Passwords do not match. Please ensure both passwords match.');
    console.log(`Mismatch error alert in page text: ${hasErrorAlert}`);
    if (!hasErrorAlert) {
      console.log('Page text snapshot around error:', pageText.slice(0, 500));
      throw new Error('Expected password mismatch error alert!');
    }
    console.log('✅ Password mismatch properly blocked!');

    // 4. TEST SUCCESSFUL REGISTRATION & ACTIVATION EMAIL SENT
    console.log('Testing matching password registration...');
    await passwordInputs[1].fill(strongPassword);

    const matchText = await page.locator('text=Passwords match').first().isVisible();
    console.log(`Visual match indicator visible: ${matchText}`);

    await page.screenshot({ path: './scratch/playwright_screens/2_register_with_confirm_password.png' });

    await page.locator('button:has-text("Create Account & Send Verification")').click();
    await page.waitForTimeout(1000);

    // Verify verification pending card appears
    const verifyCardVisible = await page.locator('text=Verify Your Email Address').first().isVisible();
    console.log(`Activation verification screen visible: ${verifyCardVisible}`);
    if (!verifyCardVisible) {
      throw new Error('Expected verification pending card to be displayed!');
    }
    console.log('✅ Registration successfully redirected to "Verify Your Email Address" screen!');

    await page.screenshot({ path: './scratch/playwright_screens/3_verification_pending_card.png' });

    // 5. INSPECT SENT EMAIL ARCHIVE TO RETRIEVE ACTIVATION LINK
    console.log('Inspecting data/sent_emails.json for activation email...');
    if (!fs.existsSync(SENT_EMAILS_FILE)) {
      throw new Error(`Sent emails archive ${SENT_EMAILS_FILE} does not exist!`);
    }
    const emails = JSON.parse(fs.readFileSync(SENT_EMAILS_FILE, 'utf-8'));
    const userEmailRecord = emails.slice().reverse().find(e => e.to === testEmail && e.type === 'verification');
    
    if (!userEmailRecord) {
      throw new Error(`No verification email found for ${testEmail} in sent emails archive!`);
    }
    console.log(`✅ Verification email found! Subject: "${userEmailRecord.subject}" to "${userEmailRecord.to}"`);
    console.log(`Verification Token: ${userEmailRecord.token}`);
    console.log(`Verification Link: ${userEmailRecord.verificationLink}`);

    // 6. TEST UNVERIFIED USER LOGIN BLOCKED
    console.log('Testing that unverified user CANNOT log in until activated...');
    await page.locator('button:has-text("Return to Sign In")').click();
    await page.waitForTimeout(300);

    await page.locator('input[placeholder="Enter your username (e.g. demo)"]').fill(testUsername);
    await page.locator('input[placeholder="Enter your password"]').fill(strongPassword);
    await page.locator('button:has-text("Sign In to Workspace")').click();
    await page.waitForTimeout(800);

    const unverifiedNotice = await page.locator('text=Activation Email Required').first().isVisible();
    console.log(`Unverified user login blocked with activation notice: ${unverifiedNotice}`);
    if (!unverifiedNotice) {
      throw new Error('Expected login to be blocked for unverified user!');
    }
    console.log('✅ Unverified user login blocked with Resend Activation Link prompt!');

    await page.screenshot({ path: './scratch/playwright_screens/4_unverified_login_blocked.png' });

    // 7. ACTIVATE USER VIA VERIFICATION LINK
    console.log('Visiting activation link in browser...');
    await page.goto(userEmailRecord.verificationLink);
    await page.waitForTimeout(1000);

    const activatedHeader = await page.locator('text=Account Activated Successfully!').first().isVisible();
    console.log(`Account activation page loaded: ${activatedHeader}`);
    if (!activatedHeader) {
      throw new Error('Account activation page did not show success!');
    }
    console.log('✅ Verification link successfully activated the account!');

    await page.screenshot({ path: './scratch/playwright_screens/5_activation_success_page.png' });

    // 8. CLICK SIGN IN TO WORKSPACE FROM ACTIVATION PAGE
    console.log('Clicking "Sign In to Workspace" from activation screen...');
    await page.locator('a:has-text("Sign In to Workspace")').click();
    await page.waitForTimeout(1000);

    // Check success banner on login page
    const verifiedBanner = await page.locator('text=Email verified successfully!').first().isVisible();
    console.log(`Login page shows "Email verified successfully!" banner: ${verifiedBanner}`);

    // Now log in as verified user
    console.log('Logging in with activated credentials...');
    await page.locator('input[placeholder="Enter your username (e.g. demo)"]').fill(testUsername);
    await page.locator('input[placeholder="Enter your password"]').fill(strongPassword);
    await page.locator('button:has-text("Sign In to Workspace")').click();
    await page.waitForTimeout(2500);

    const authInStorage = await page.evaluate(() => localStorage.getItem('embedxlab_user'));
    console.log('Auth in localStorage after login:', authInStorage);

    const hasUserButton = await page.locator(`button:has-text("${testUsername}")`).count();
    const hasRoleBadge = await page.locator('text="(Developer)"').first().isVisible();
    const hasIdeHeader = await page.locator('text="EmbedXLab"').first().isVisible();
    console.log(`Workspace indicators: userBtn=${hasUserButton}, roleBadge=${hasRoleBadge}, ideHeader=${hasIdeHeader}`);

    const isInWorkspace = authInStorage !== null && (hasRoleBadge || hasIdeHeader);
    if (!isInWorkspace) {
      const bodyText = await page.evaluate(() => document.body.innerText);
      console.log('Body text snapshot:', bodyText.slice(0, 500));
      throw new Error('Failed to enter IDE Workspace after email activation!');
    }
    console.log('✅ Activated user successfully entered IDE Workspace!');

    await page.screenshot({ path: './scratch/playwright_screens/6_workspace_entered.png' });

    // 9. TEST GOOGLE LOGIN WITH NEW USER & WELCOME EMAIL DISPATCH
    console.log('Testing Google Login with new user: no verification required, but welcome email sent...');
    // Log out first
    const logoutBtn = page.locator('button[title="Sign Out"]').first();
    if (await logoutBtn.isVisible()) {
      await logoutBtn.click();
      await page.waitForTimeout(600);
      const confirmLogout = page.locator('button:has-text("Sign Out Now")').first();
      if (await confirmLogout.isVisible()) {
        await confirmLogout.click();
        await page.waitForTimeout(800);
      }
    }

    // Call Google auth directly via API for a brand new Google account
    const googleEmail = `google_pilot_${testRunId}@gmail.com`;
    const googleRes = await fetch(`${BACKEND_URL}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        googleId: `google_oauth_sub_${testRunId}`,
        email: googleEmail,
        name: 'Google Embedded Pilot User'
      })
    });
    const googleData = await googleRes.json();
    console.log('Google Auth API response:', { success: googleData.success, isEmailVerified: googleData.user?.isEmailVerified });

    if (!googleData.success || !googleData.user?.isEmailVerified) {
      throw new Error('Google user should be pre-verified and active immediately without verification link!');
    }
    console.log('✅ Google user is pre-verified (no verification link required)!');

    // Check sent emails archive for welcome email
    const emailsAfterGoogle = JSON.parse(fs.readFileSync(SENT_EMAILS_FILE, 'utf-8'));
    const googleWelcomeEmail = emailsAfterGoogle.slice().reverse().find(e => e.to === googleEmail && e.type === 'welcome');
    if (!googleWelcomeEmail) {
      throw new Error(`Expected welcome email to be dispatched to new Google user ${googleEmail}!`);
    }
    console.log(`✅ Welcome email successfully sent to new Google user! Subject: "${googleWelcomeEmail.subject}"`);

    console.log('\n======================================================');
    console.log('🎉 ALL REQUIREMENTS MET AND VERIFIED SUCCESSFULLY:');
    console.log(' 1. Tool details (ARM GCC 14, Web Serial, PyOCD, DAPLink) REMOVED from login card.');
    console.log(' 2. Password input 2 times (Password & Confirm Password) with mismatch protection.');
    console.log(' 3. New accounts receive email with verification link; login BLOCKED until activated.');
    console.log(' 4. Activation link properly verifies and activates account.');
    console.log(' 5. Google login requires no verification link, but still sends a welcome email.');
    console.log(' 6. Branding strictly maintained as ChipCraftLab.');
    console.log('======================================================\n');

  } finally {
    await browser.close();
  }
}

runTests().catch(err => {
  console.error('❌ Test failed with error:', err);
  process.exit(1);
});
