#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact page URL to capture.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"
case "$CAPTURE_URL" in http://*|https://*) ;; *) echo "CAPTURE_URL must be an absolute HTTP(S) URL" >&2; exit 1 ;; esac

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node - <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const url = process.env.CAPTURE_URL;
const output = process.env.CAPTURE_DIR;
const runtime = path.join(process.env.HOME, '.local/share/omgithub-playwright');
const configPath = path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
const timings = [];
let browser;
let exitCode = 0;
const timed = async (label, action) => {
  const start = performance.now();
  try { return await action(); }
  finally { timings.push(`${label}: ${((performance.now() - start) / 1000).toFixed(2)}s`); }
};
const fail = (message, code) => { const error = new Error(message); error.exitCode = code; throw error; };
(async () => {
  try {
    if (!fs.existsSync(configPath)) fail(`Browser configuration is unavailable: ${configPath}`, 75);
    const { chromium } = require(path.join(runtime, 'node_modules', 'playwright'));
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    if (process.platform === 'linux' && !process.env.DISPLAY) {
      const displayFile = path.join(runtime, 'display');
      if (!fs.existsSync(displayFile)) fail('Browser display configuration is unavailable.', 75);
      process.env.DISPLAY = ':' + fs.readFileSync(displayFile, 'utf8').trim();
    }
    browser = await timed('browser launch', () => chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => {
      error.exitCode = 75;
      throw error;
    }));
    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      const page = await timed(`${name} page creation`, () => browser.newPage({ viewport: { width, height } }).catch(error => {
        error.exitCode = 75;
        throw error;
      }));
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      let response;
      try {
        response = await timed(`${name} navigation`, () => page.goto(url, { waitUntil: 'load', timeout: 45000 }));
      } catch (error) {
        error.exitCode = error.exitCode || 75;
        throw error;
      }
      if (!response) fail(`Navigation returned no response for ${url}`, 75);
      if (!response.ok()) {
        const status = response.status();
        fail(`Page returned HTTP ${status}: ${url}`, [408, 425, 429, 500, 502, 503, 504].includes(status) ? 75 : 1);
      }
      try {
        await timed(`${name} content readiness`, async () => {
          await page.locator('body').waitFor({ state: 'visible', timeout: 20000 });
          await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 20000 });
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        });
      } catch (error) {
        error.exitCode = error.exitCode || 1;
        throw error;
      }
      const rendered = await page.evaluate(() => {
        const body = document.body;
        const visibleText = (body.innerText || '').trim().length > 0;
        const canvas = [...document.querySelectorAll('canvas')].some(item => {
          const box = item.getBoundingClientRect();
          return box.width > 0 && box.height > 0;
        });
        const visibleElement = [...body.querySelectorAll('*')].some(item => {
          const box = item.getBoundingClientRect();
          const style = getComputedStyle(item);
          return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
        });
        return visibleText || canvas || visibleElement;
      });
      if (!rendered) fail(`${name} page loaded but rendered no visible content.`, 1);
      if (pageErrors.length) fail(`${name} page runtime error: ${pageErrors.join('; ')}`, 1);
      await timed(`${name} screenshot`, () => page.screenshot({ path: path.join(output, `final-${name}.png`), fullPage: false, timeout: 30000 }).catch(error => {
        error.exitCode = browser.isConnected() ? 1 : 75;
        throw error;
      }));
      await timed(`${name} page close`, () => page.close());
      console.log(`Captured ${name} at ${width}x${height}: ${path.join(output, `final-${name}.png`)}`);
    }
  } catch (error) {
    console.error(error.stack || error);
    exitCode = error.exitCode || 1;
  } finally {
    if (browser) {
      try { await timed('browser close', () => browser.close()); }
      catch (error) { console.error(error); if (!exitCode) exitCode = 75; }
    }
    for (const timing of timings) console.log(`time ${timing}`);
  }
  process.exitCode = exitCode;
})();
NODE
