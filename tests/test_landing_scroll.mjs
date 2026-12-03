import { chromium } from 'playwright';
import path from 'path';

async function testLandingScroll() {
  console.log('Testing Landing Page scrollability...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:5173');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: 'networkidle' });

  // 1. Initial State
  const initial = await page.evaluate(() => ({
    bodyOverflow: window.getComputedStyle(document.body).overflow,
    docScrollHeight: document.documentElement.scrollHeight,
    bodyScrollHeight: document.body.scrollHeight,
    windowHeight: window.innerHeight,
    scrollY: window.scrollY
  }));
  console.log('1. Initial Dimensions:', initial);

  // 2. Test Mouse Wheel Scroll
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(600);
  const scrollAfterWheel = await page.evaluate(() => window.scrollY || document.documentElement.scrollTop);
  console.log('2. Scroll Y after 800px mouse wheel:', scrollAfterWheel);

  // 3. Test Scroll to Bottom
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(600);
  const scrollAtBottom = await page.evaluate(() => window.scrollY || document.documentElement.scrollTop);
  console.log('3. Scroll Y at bottom:', scrollAtBottom);

  const isFooterVisible = await page.locator('footer').isVisible();
  console.log('4. Footer visible at bottom:', isFooterVisible);

  await page.screenshot({ path: './scratch/playwright_screens/scroll_bottom.png' });

  // 5. Test Nav Link to #features
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.locator('nav a[href="#features"]').click();
  await page.waitForTimeout(600);
  const featuresScrollY = await page.evaluate(() => window.scrollY || document.documentElement.scrollTop);
  console.log('5. Scroll Y after clicking #features nav link:', featuresScrollY);

  // 6. Test Nav Link to #architecture
  await page.locator('nav a[href="#architecture"]').click();
  await page.waitForTimeout(600);
  const archScrollY = await page.evaluate(() => window.scrollY || document.documentElement.scrollTop);
  console.log('6. Scroll Y after clicking #architecture nav link:', archScrollY);

  await page.screenshot({ path: './scratch/playwright_screens/scroll_architecture.png' });

  await browser.close();

  const isScrollable = scrollAfterWheel > 0 && scrollAtBottom > 1500 && isFooterVisible;
  console.log('\n================ SCROLL TEST RESULT ================');
  console.log(`Landing Page Scrollable: ${isScrollable ? 'YES - 100% WORKING ✅' : 'NO ❌'}`);
  console.log(`Max Scroll Depth: ${scrollAtBottom}px`);
  console.log('====================================================\n');
}

testLandingScroll();
