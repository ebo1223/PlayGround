#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence directory}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const started = performance.now();
const mark = (label, before) => console.log(`timing ${label}: ${((performance.now() - before) / 1000).toFixed(2)}s`);
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
let chromium, config;
try {
  ({ chromium } = require('playwright'));
  config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'));
  if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim();
} catch (error) {
  console.error(`Browser setup unavailable: ${error.message}`);
  process.exit(75);
}
let browser;
let exitCode = 0;
try {
  let t = performance.now();
  try { browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }); }
  catch (error) { console.error(`Browser launch failed: ${error.message}`); process.exitCode = 75; throw error; }
  mark('browser launch', t);

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    t = performance.now();
    let page;
    try { page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }); }
    catch (error) { error.temporaryCaptureFailure = true; throw error; }
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    const destination = process.env.CAPTURE_URL;
    let response;
    try { response = await page.goto(destination, { waitUntil: 'domcontentloaded', timeout: 45000 }); }
    catch (error) {
      error.temporaryCaptureFailure = true;
      console.error(`Navigation infrastructure failure for ${destination}: ${error.message}`);
      throw error;
    }
    if (!response || !response.ok()) {
      const status = response?.status();
      const error = new Error(`Preview returned HTTP ${status ?? 'no response'} for ${destination}`);
      error.temporaryCaptureFailure = !status || [408, 429, 500, 502, 503, 504].includes(status);
      throw error;
    }
    try {
      await page.locator('#game').waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('#world').waitFor({ state: 'visible', timeout: 10000 });
      await page.waitForFunction(() => document.fonts.status === 'loaded', undefined, { timeout: 15000 });
      await page.waitForFunction(() => {
        const canvas = document.querySelector('#world');
        if (!canvas) return false;
        try {
          const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
          const base = pixels.slice(0, 4);
          for (let i = 4096; i < pixels.length; i += 4096) {
            if (pixels[i] !== base[0] || pixels[i + 1] !== base[1] || pixels[i + 2] !== base[2]) return true;
          }
        } catch {}
        return false;
      }, undefined, { timeout: 15000 });
      const rendered = await page.evaluate(() => {
        const canvas = document.querySelector('#world');
        return { title: document.title, heading: document.body.innerText.includes('Secret Expedition'), canvas: !!canvas && canvas.width > 0 && canvas.height > 0 };
      });
      if (!rendered.heading || !rendered.canvas) throw new Error(`Rendered game check failed: ${JSON.stringify(rendered)}`);
      const begin = page.locator('#start');
      if (await begin.isVisible()) await begin.click();
      await page.waitForTimeout(700);
      mark(`${name} navigation and render`, t);
      if (pageErrors.length) throw new Error(`Page script error: ${pageErrors.join('; ')}`);

      t = performance.now();
      try { await page.screenshot({ path: join(process.env.CAPTURE_DIR, `final-${name}.png`), fullPage: true, timeout: 30000 }); }
      catch (error) { error.temporaryCaptureFailure = !browser.isConnected() || /timeout|closed|target/i.test(error.message); throw error; }
      mark(`${name} screenshot`, t);
      await page.close();
    } catch (error) {
      await page?.close().catch(() => {});
      throw error;
    }
  }
} catch (error) {
  console.error(error.stack || error);
  exitCode = error.temporaryCaptureFailure ? 75 : 1;
} finally {
  if (browser) {
    const t = performance.now();
    try { await browser.close(); }
    catch (error) { console.error(`Browser close failed: ${error.message}`); if (!exitCode) exitCode = 75; }
    mark('browser close', t);
  }
  mark('total capture', started);
}
process.exitCode = exitCode;
NODE
