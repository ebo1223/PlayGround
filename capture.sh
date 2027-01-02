#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory}"

run_timed() { /usr/bin/time -p "$@"; }
run_timed mkdir -p "$CAPTURE_DIR"
run_timed node - "$CAPTURE_URL" "$CAPTURE_DIR" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const started = Date.now();
const logTime = label => console.log(`timing ${label}: ${((Date.now() - started) / 1000).toFixed(3)}s`);
const url = process.argv[2];
const output = path.resolve(process.argv[3]);
let browser;
let exitCode = 0;
const transient = error => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 });
(async () => {
  const runtime = path.join(process.env.HOME, '.local/share/omgithub-playwright');
  const require = createRequire(path.join(runtime, 'package.json'));
  const { chromium } = require('playwright');
  const configPath = path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (process.platform === 'linux') process.env.DISPLAY ||= ':' + fs.readFileSync(path.join(runtime, 'display'), 'utf8').trim();
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(transient);
    logTime('browser launch');
    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }).catch(transient);
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(transient);
      logTime(`${name} navigation`);
      if (!response) throw transient(new Error(`${name} navigation returned no response`));
      if (!response.ok()) {
        const retryable = response.status() >= 500 || [408, 425, 429].includes(response.status());
        throw Object.assign(new Error(`${name} URL returned HTTP ${response.status()}: ${url}`), { exitCode: retryable ? 75 : 1 });
      }
      try {
        await page.locator('body').waitFor({ state: 'visible', timeout: 15000 });
        await page.waitForFunction(() => {
          const body = document.body;
          return !!body && (body.innerText.trim().length > 0 || [...document.querySelectorAll('canvas')].some(c => c.width > 0 && c.height > 0));
        }, { timeout: 15000 });
      } catch (error) {
        throw Object.assign(new Error(`${name} page loaded but rendered content did not become visible: ${error.message}`), { exitCode: 1 });
      }
      const start = page.locator('#start');
      if (await start.count()) {
        try { await start.click({ timeout: 5000 }); } catch (error) { throw Object.assign(new Error(`${name} start control is not usable: ${error.message}`), { exitCode: 1 }); }
      }
      await page.waitForTimeout(900);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      if (pageErrors.length) throw Object.assign(new Error(`${name} page errors: ${pageErrors.join('; ')}`), { exitCode: 1 });
      const screenshot = path.join(output, `final-${name}.png`);
      await page.screenshot({ path: screenshot, timeout: 30000 }).catch(error => {
        throw browser?.isConnected() ? error : transient(error);
      });
      console.log(`Captured ${name}: ${screenshot}`);
      logTime(`${name} render and screenshot`);
      await page.close();
    }
  } finally {
    if (browser) {
      await browser.close().catch(error => { console.error(`Browser close failed: ${error.message}`); exitCode ||= 75; });
      logTime('browser close');
    }
  }
})().catch(error => {
  console.error(error);
  exitCode = error.exitCode || (error.name === 'TimeoutError' ? 75 : 1);
}).finally(() => {
  logTime('capture total');
  process.exitCode = exitCode;
});
NODE
