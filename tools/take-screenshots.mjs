// Takes the entry's screenshots: opens each ?shot=<pose>&seed=1 page in headless
// Chromium (the game plays itself to the pose with its real logic) and saves a JPEG.
// Usage: NODE_PATH=<dir with playwright> node tools/take-screenshots.mjs
import { mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { serveGame, launchChromium } from './static-server.mjs';

const SHOTS = [
  { name: '1-trading-day.jpg', pose: 'trading' },
  { name: '2-how-to-play.jpg', pose: 'howto' },
  { name: '3-sale-receipt.jpg', pose: 'receipt' },
  { name: '4-closing-summary.jpg', pose: 'summary' },
];
const VIEWPORT = { width: 1280, height: 800 };
const MAX_BYTES = 256 * 1024;

const outDir = fileURLToPath(new URL('../screenshots', import.meta.url));
mkdirSync(outDir, { recursive: true });

const { origin, close } = await serveGame();
const browser = await launchChromium();
let failed = false;
try {
  for (const shot of SHOTS) {
    const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
    const problems = [];
    page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'error') problems.push(`console error: ${message.text()}`); });
    await page.goto(`${origin}/index.html?shot=${shot.pose}&seed=1`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelectorAll('.market-tile').length === 26);
    const path = join(outDir, shot.name);
    let quality = 90;
    await page.screenshot({ path, type: 'jpeg', quality });
    while (statSync(path).size > MAX_BYTES && quality > 50) {
      quality -= 8;
      await page.screenshot({ path, type: 'jpeg', quality });
    }
    const bytes = statSync(path).size;
    if (bytes > MAX_BYTES || problems.length > 0) failed = true;
    console.log(`${shot.name}: ${VIEWPORT.width}x${VIEWPORT.height}, ${bytes} bytes, jpeg quality ${quality}${problems.length ? ` PROBLEMS: ${problems.join('; ')}` : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
  await close();
}
process.exit(failed ? 1 : 0);
