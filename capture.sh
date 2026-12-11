#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_DIR="${PROJECT_DIR:-$SCRIPT_DIR}"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to an output directory outside the project.}"
[[ "$CAPTURE_DIR" == /* ]] || { echo 'CAPTURE_DIR must be absolute.' >&2; exit 1; }
PROJECT_DIR="$(/usr/bin/time -p realpath "$PROJECT_DIR")"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
CAPTURE_DIR="$(/usr/bin/time -p realpath "$CAPTURE_DIR")"
[[ "$CAPTURE_DIR" != "$PROJECT_DIR" && "$CAPTURE_DIR" != "$PROJECT_DIR/"* ]] || { echo 'Capture evidence must be stored outside PROJECT_DIR.' >&2; exit 1; }
RUNTIME_DIR="${RUNTIME_DIR:-${RUNNER_TEMP:-/home/runner/work/_temp}/omgithub-runtime}"
[[ -d "$RUNTIME_DIR" ]] || { echo "Worker runtime not found: $RUNTIME_DIR" >&2; exit 1; }
export CAPTURE_URL CAPTURE_DIR PROJECT_DIR RUNTIME_DIR

/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
const { chromium } = require('playwright');
const config = JSON.parse(await readFile(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'));
const url = process.env.CAPTURE_URL;
const output = process.env.CAPTURE_DIR;
const project = process.env.PROJECT_DIR;
let parsed;
try { parsed = new URL(url); } catch { throw new Error('CAPTURE_URL must be an absolute URL.'); }
if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('CAPTURE_URL must use HTTP or HTTPS.');
if (output === project || output.startsWith(project + '/')) throw new Error('CAPTURE_DIR must be outside the project.');
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + (await readFile(join(runtime, 'display'), 'utf8')).trim();

let browser;
let exitCode = 1;
try {
  try { browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }); }
  catch (error) { error.exitCode = 75; throw error; }

  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(20000);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && new URL(response.url()).origin === parsed.origin) {
      pageErrors.push(`HTTP ${response.status()} ${response.url()}`);
    }
  });

  let response;
  try { response = await page.goto(url, { waitUntil: 'load', timeout: 45000 }); }
  catch (error) { error.exitCode = 75; throw error; }
  if (!response?.ok()) {
    const status = response?.status();
    const error = new Error(`Preview navigation failed with HTTP ${status ?? 'no response'}: ${url}`);
    error.exitCode = !response || status >= 500 || [408, 429].includes(status) ? 75 : 1;
    throw error;
  }

  try {
    await page.locator('#game[data-ready="true"]').waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 15000 });
    const rendered = await page.evaluate(() => ({
      title: document.querySelector('h1')?.textContent?.trim(),
      tiles: document.querySelectorAll('#board .tile').length,
      text: document.querySelector('#game')?.innerText?.trim().length ?? 0,
      visible: !!document.querySelector('#board')?.getClientRects().length,
    }));
    if (rendered.title !== 'The Forgotten Map' || rendered.tiles !== 25 || rendered.text < 100 || !rendered.visible) {
      throw new Error(`Rendered game check failed: ${JSON.stringify(rendered)}`);
    }
  } catch (error) {
    if (error.name === 'TimeoutError' && !await page.locator('#game').count()) error.exitCode = 75;
    throw error;
  }
  if (pageErrors.length) throw new Error(`Page rendering errors: ${pageErrors.join('; ')}`);

  for (const [name, viewport] of [
    ['desktop', { width: 1280, height: 900 }],
    ['mobile', { width: 390, height: 844 }],
  ]) {
    try {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(300);
      await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: false, timeout: 30000 });
      console.log(`Captured ${name} at ${viewport.width}×${viewport.height}: ${join(output, `final-${name}.png`)}`);
    } catch (error) { error.exitCode = 75; throw error; }
  }

  // Verify a real move and the reset control, then leave the preview untouched.
  const before = await page.locator('#steps').textContent();
  await page.locator('#board .tile:not(:disabled)').first().click();
  if ((await page.locator('#steps').textContent()) === before) throw new Error('Game interaction check failed: moving did not advance the expedition.');
  await page.locator('#reset-btn').click();
  if ((await page.locator('#steps').textContent()) !== '00') throw new Error('Game interaction check failed: reset did not restart the expedition.');
  if (pageErrors.length) throw new Error(`Page rendering errors: ${pageErrors.join('; ')}`);
  await page.close();
  exitCode = 0;
} catch (error) {
  console.error(error);
  exitCode = error.exitCode || 1;
} finally {
  if (browser) {
    try { await browser.close(); }
    catch (error) { console.error(`Browser cleanup failed: ${error.message}`); if (exitCode === 0) exitCode = 75; }
  }
}
process.exitCode = exitCode;
NODE
