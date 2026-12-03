import { chromium } from 'playwright';

async function verifyLoginFooter() {
  console.log('Verifying Login Page Footer position and ChipCraftLab branding...');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://localhost:5173');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: 'networkidle' });

  // Navigate to login page
  const launchBtn = page.locator('button:has-text("Launch Cloud IDE")').first();
  await launchBtn.click();
  await page.waitForTimeout(800);

  // Check footer position and dimensions
  const footerBox = await page.locator('footer').boundingBox();
  const loginSubmitBtn = await page.locator('button:has-text("Sign In to Workspace")').boundingBox();
  const studyHeader = await page.locator('h2:has-text("Study Hub")').boundingBox();

  console.log('Footer Box:', footerBox);
  console.log('Login Submit Button Box:', loginSubmitBtn);
  console.log('Study Hub Header Box:', studyHeader);

  const footerText = await page.locator('footer').textContent();
  console.log('Footer Text:', footerText);

  // Take screenshot of the fixed login page
  const screenshotPath = './scratch/playwright_screens/fixed_login_footer.png';
  await page.screenshot({ path: screenshotPath });
  console.log('Saved screenshot to:', screenshotPath);

  // Test clicking Terms of Use
  const termsBtn = page.locator('footer button:has-text("Terms of Use")');
  await termsBtn.click();
  await page.waitForTimeout(600);

  const isLegalModalOpen = await page.locator('text=Legal & Compliance Documentation').first().isVisible();
  console.log('Legal Modal opened from footer link:', isLegalModalOpen);

  await page.screenshot({ path: './scratch/playwright_screens/fixed_login_legal_modal.png' });

  await browser.close();

  // Footer must be vertically positioned below the login submit button
  const isBelowCards = footerBox && loginSubmitBtn && footerBox.y > (loginSubmitBtn.y + loginSubmitBtn.height);
  const hasCorrectSpelling = footerText && footerText.includes('ChipCraftLab');

  console.log('\n================ VERIFICATION REPORT ================');
  console.log(`Footer positioned below cards (not on right side): ${isBelowCards ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`Name spelling is "ChipCraftLab": ${hasCorrectSpelling ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`Legal modal clickable from footer: ${isLegalModalOpen ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log('=====================================================\n');
}

verifyLoginFooter();
