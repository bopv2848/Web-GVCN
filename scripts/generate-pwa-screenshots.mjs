import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const outDir = path.join(projectRoot, 'public', 'screenshots');
const BASE_URL = process.env.SCREENSHOT_URL || 'http://localhost:3000';

async function waitForPageReady(page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(1200);
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Desktop screenshots (1280x720 - form_factor: "wide")
    const desktopContext = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
    });
    const desktopPage = await desktopContext.newPage();

    await desktopPage.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await waitForPageReady(desktopPage);
    await desktopPage.screenshot({
      path: path.join(outDir, 'desktop-dashboard.png'),
      type: 'png',
    });
    console.log('[OK] Captured desktop-dashboard.png (1280x720)');

    await desktopPage.goto(`${BASE_URL}/points?action=award`, { waitUntil: 'domcontentloaded' });
    await waitForPageReady(desktopPage);
    const fullscreenToggle = desktopPage.locator('[data-testid="modal-fullscreen-toggle"]');
    if (await fullscreenToggle.isVisible().catch(() => false)) {
      await fullscreenToggle.click();
      await desktopPage.waitForTimeout(400);
    }
    await desktopPage.screenshot({
      path: path.join(outDir, 'desktop-points.png'),
      type: 'png',
    });
    console.log('[OK] Captured desktop-points.png (1280x720)');

    await desktopContext.close();

    // 2. Mobile screenshots (390x844 - form_factor: "narrow")
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
    });
    const mobilePage = await mobileContext.newPage();

    await mobilePage.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await waitForPageReady(mobilePage);
    await mobilePage.screenshot({
      path: path.join(outDir, 'mobile-dashboard.png'),
      type: 'png',
    });
    console.log('[OK] Captured mobile-dashboard.png (390x844)');

    await mobilePage.goto(`${BASE_URL}/seating`, { waitUntil: 'domcontentloaded' });
    await waitForPageReady(mobilePage);
    await mobilePage.screenshot({
      path: path.join(outDir, 'mobile-seating.png'),
      type: 'png',
    });
    console.log('[OK] Captured mobile-seating.png (390x844)');

    await mobileContext.close();
    console.log('[OK] All 4 PWA screenshots generated successfully.');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[X] Error generating PWA screenshots:', err);
  process.exit(1);
});
