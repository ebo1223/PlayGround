#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
PLAYWRIGHT_ROOT="${HOME}/.local/share/omgithub-playwright"
run() { /usr/bin/time -p "$@"; }
run mkdir -p "$CAPTURE_DIR"
run node --input-type=module - "$CAPTURE_URL" "$CAPTURE_DIR" "$PLAYWRIGHT_ROOT" <<'NODE'
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const [url, output, runtime] = process.argv.slice(2);
const require = createRequire(join(runtime, 'package.json'));
let browser;
const started = Date.now();
const timed = async (label, task) => {
  const begin = Date.now();
  try { return await task(); }
  finally { console.log(`${label}: ${(Date.now() - begin) / 1000}s`); }
};
const fail = (message, code = 1) => Object.assign(new Error(message), { exitCode: code });
try {
  let target;
  try { target = new URL(url); } catch { throw fail(`Invalid CAPTURE_URL: ${url}`); }
  if (!['http:', 'https:'].includes(target.protocol)) throw fail('CAPTURE_URL must use HTTP or HTTPS.');
  const { chromium } = require('playwright');
  const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  if (process.platform === 'linux') {
    const displayFile = join(runtime, 'display');
    process.env.DISPLAY ||= `:${readFileSync(displayFile, 'utf8').trim()}`;
  }
  browser = await timed('browser launch', () => chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => { throw fail(`Browser launch failed: ${error.message}`, 75); }));
  for (const [name, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
    const page = await timed(`${name} page creation`, () => browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }).catch(error => { throw fail(`Browser page creation failed: ${error.message}`, 75); }));
    page.setDefaultTimeout(30000);
    const runtimeErrors = [];
    page.on('pageerror', error => runtimeErrors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === target.origin) runtimeErrors.push(`HTTP ${response.status()} ${response.url()}`);
    });
    try {
      const response = await timed(`${name} navigation`, () => page.goto(url, { waitUntil: 'load', timeout: 45000 }).catch(error => {
        const transient = /timeout|net::|navigation|browser has been closed|target closed/i.test(error.message);
        throw fail(`Could not navigate to ${url}: ${error.message}`, transient ? 75 : 1);
      }));
      if (!response) throw fail(`${name} navigation returned no HTTP response.` , 75);
      if (!response.ok()) throw fail(`${name} preview returned HTTP ${response.status()}.`, response.status() >= 500 || response.status() === 429 ? 75 : 1);
      await timed(`${name} rendered-content wait`, async () => {
        await page.locator('body').waitFor({ state: 'visible' });
        await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 15000 });
        await page.waitForFunction(() => {
          const body = document.body;
          return Boolean(body && (body.innerText.trim().length > 0 || body.querySelector('canvas,svg,img,video,iframe')));
        }, null, { timeout: 15000 });
        await page.waitForTimeout(800);
      }).catch(error => { if (error.exitCode) throw error; throw fail(`${name} page rendered no visible content: ${error.message}`); });
      if (runtimeErrors.length) throw fail(`${name} rendering errors: ${runtimeErrors.join('; ')}`);
      await timed(`${name} screenshot`, () => page.screenshot({ path: join(output, `final-${name}.png`), fullPage: false, timeout: 30000 }).catch(error => {
        const transient = /timeout|browser has been closed|target closed/i.test(error.message);
        throw fail(`Could not save ${name} screenshot: ${error.message}`, transient ? 75 : 1);
      }));
      console.log(`Saved ${join(output, `final-${name}.png`)} (${width}x${height}).`);
    } finally {
      await timed(`${name} page close`, () => page.close().catch(error => { throw fail(`Could not close capture page: ${error.message}`, 75); }));
    }
  }
} catch (error) {
  console.error(error.stack || error);
  process.exitCode = error.exitCode || 1;
} finally {
  if (browser) {
    try { await timed('browser close', () => browser.close()); }
    catch (error) { console.error(error); process.exitCode ||= 75; }
  }
  console.log(`Total capture time: ${(Date.now() - started) / 1000}s`);
}
NODE
