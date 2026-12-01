// Emberkeeper — screenshot capture (builder tool, not part of the entry).
// Serves game/ locally, opens each ?shot= scene in headless Chromium via
// Playwright, waits for window.__shotReady, saves a JPEG per shot.

import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/n8n-local/node_modules/playwright');

const dir = dirname(fileURLToPath(import.meta.url));
const entryDir = join(dir, '..');
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const PORT = 8080;

const shots = [
  { name: 'title', seed: 1, file: '1-title.jpg' },
  { name: 'play', seed: 7, file: '2-play.jpg' },
  { name: 'combo', seed: 11, file: '3-combo.jpg' },
  { name: 'over', seed: 4, file: '4-gameover.jpg' },
];

const server = spawn('node', ['serve.ts', String(PORT)], { cwd: entryDir, stdio: 'pipe' });
await new Promise((resolve) => setTimeout(resolve, 1200));

let browser;
try {
  browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (err) => console.error('PAGE ERROR:', String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
  });
  for (const shot of shots) {
    const url = `http://localhost:${PORT}/?shot=${shot.name}&seed=${shot.seed}`;
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 10000 });
    const path = join(entryDir, 'screenshots', shot.file);
    await page.screenshot({ path, type: 'jpeg', quality: 82 });
    const size = statSync(path).size;
    console.log(`${shot.file}: ${size} bytes${size > 262144 ? '  OVER 256 KiB!' : ''}`);
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
console.log('done');
