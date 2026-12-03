// Dev-only screenshot capture: renders the real game in headless Chromium at 1280x720.
import pw from '/home/hatch/workspace/make-fun/node_modules/playwright-core/index.js';
const { chromium } = pw;
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const outDir = path.join(ROOT, 'screenshots');
mkdirSync(outDir, { recursive: true });

// The first screenshot by name is the cover, so the race shot is numbered first.
const shots = [
  ['1-race', 'race'],
  ['2-start', 'start'],
  ['3-finish', 'finish'],
  ['4-night', 'night']
];

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--font-render-hinting=none']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text());
});
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

for (const [file, param] of shots) {
  const url = 'file://' + path.join(ROOT, 'game', 'index.html') + '?shot=' + param;
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__dgReady === true, { timeout: 15000 });
  await page.waitForTimeout(350);
  const out = path.join(outDir, file + '.jpg');
  await page.screenshot({ path: out, type: 'jpeg', quality: 84 });
  console.log('wrote', out);
}
await browser.close();
if (errors.length) {
  console.log('ERRORS:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('no console errors');
}
