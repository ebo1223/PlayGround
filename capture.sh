#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence output directory.}"

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed node -e 'new URL(process.argv[1])' "$CAPTURE_URL"
CAPTURE_DIR="$(run_timed realpath -m "$CAPTURE_DIR")"
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*) echo "CAPTURE_DIR must be outside the project source tree." >&2; exit 1 ;;
esac
run_timed mkdir -p "$CAPTURE_DIR"
export PROJECT_DIR CAPTURE_URL CAPTURE_DIR

run_timed node --input-type=module <<'NODE'
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

const started = performance.now();
const logTime = (label, from) => console.log(`${label}: ${(performance.now() - from).toFixed(0)}ms`);
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
let browser;
let resultCode = 1;
const transient = error => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 });
try {
  const target = new URL(process.env.CAPTURE_URL);
  const output = resolve(process.env.CAPTURE_DIR);
  const project = resolve(process.env.PROJECT_DIR);
  if (!isAbsolute(process.env.CAPTURE_DIR)) throw new Error('CAPTURE_DIR must be an absolute path.');
  const relativeOutput = relative(project, output);
  if (!relativeOutput.startsWith('..') && relativeOutput !== '') throw new Error('CAPTURE_DIR must be outside the project source tree.');
  mkdirSync(output, { recursive: true });

  const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
  const config = await import('node:fs/promises').then(fs => fs.readFile(configPath, 'utf8')).then(JSON.parse);
  if (process.platform === 'linux') {
    const display = await import('node:fs/promises').then(fs => fs.readFile(join(runtime, 'display'), 'utf8')).then(value => value.trim());
    process.env.DISPLAY ||= `:${display}`;
  }
  const { chromium } = require('playwright');
  const launchAt = performance.now();
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(transient);
  logTime('Browser launch', launchAt);

  for (const [name, width, height] of [['desktop', 1280, 800], ['mobile', 390, 844]]) {
    const pageAt = performance.now();
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }).catch(transient);
    page.setDefaultTimeout(20000);
    const failures = [];
    page.on('pageerror', error => failures.push(`JavaScript error: ${error.message}`));
    page.on('requestfailed', request => {
      try {
        if (new URL(request.url()).origin === target.origin) failures.push(`Request failed: ${request.url()} (${request.failure()?.errorText || 'unknown error'})`);
      } catch {}
    });
    page.on('response', response => {
      try {
        if (response.status() >= 400 && new URL(response.url()).origin === target.origin) failures.push(`HTTP ${response.status()}: ${response.url()}`);
      } catch {}
    });

    const navigationAt = performance.now();
    let response;
    try {
      response = await page.goto(target.href, { waitUntil: 'load', timeout: 45000 });
    } catch (error) {
      await page.close().catch(() => {});
      throw transient(error);
    }
    logTime(`${name} navigation`, navigationAt);
    if (!response) {
      await page.close().catch(() => {});
      throw Object.assign(new Error(`Navigation returned no response for ${target.href}`), { exitCode: 75 });
    }
    if (!response.ok()) {
      await page.close().catch(() => {});
      const status = response.status();
      throw Object.assign(new Error(`Preview returned HTTP ${status}: ${target.href}`), { exitCode: [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1 });
    }

    const renderAt = performance.now();
    await page.locator('body').waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 15000 });
    const rendered = await page.evaluate(() => {
      const text = document.body?.innerText?.trim() || '';
      const visibleCanvas = [...document.querySelectorAll('canvas')].some(canvas => {
        const box = canvas.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(canvas).visibility !== 'hidden';
      });
      const visibleContent = [...document.querySelectorAll('img, svg, video, [role="main"]')].some(el => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      });
      return { title: document.title, text, visibleCanvas, visibleContent };
    });
    if (!rendered.text && !rendered.visibleCanvas && !rendered.visibleContent) {
      await page.close().catch(() => {});
      throw new Error(`${name} view rendered an empty page (no visible text, canvas, image, SVG, video, or main content).`);
    }
    if (failures.length) {
      await page.close().catch(() => {});
      throw new Error(`${name} view has rendering failures: ${failures.join('; ')}`);
    }
    logTime(`${name} render validation`, renderAt);

    const screenshotAt = performance.now();
    try {
      await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: false, timeout: 30000 });
    } catch (error) {
      await page.close().catch(() => {});
      if (error.name === 'TimeoutError' || !browser.isConnected()) throw transient(error);
      throw error;
    }
    logTime(`${name} screenshot`, screenshotAt);
    await page.close();
    console.log(`Captured ${name} (${width}x${height}) at ${target.href}`);
  }
  resultCode = 0;
} catch (error) {
  console.error(error);
  resultCode = error.exitCode || 1;
} finally {
  if (browser) {
    try { await browser.close(); }
    catch (error) { console.error(`Browser cleanup failed: ${error.message}`); if (resultCode === 0) resultCode = 75; }
  }
  logTime('Capture total', started);
}
process.exitCode = resultCode;
NODE
