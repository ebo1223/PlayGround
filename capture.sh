#!/usr/bin/env bash
set -euo pipefail

project_dir="${PROJECT_DIR:-$(cd "$(dirname "$0")" && pwd)}"
cd "$project_dir"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory outside the project}"

run_timed() {
  local label="$1"
  shift
  TIMEFORMAT="[timing] ${label}: %3R seconds"
  time "$@"
}

run_timed 'capture directory' mkdir -p "$CAPTURE_DIR"
run_timed 'browser capture' node --input-type=commonjs - "$CAPTURE_URL" "$CAPTURE_DIR" "$project_dir" <<'NODE'
const { createRequire } = require('node:module');
const { readFileSync } = require('node:fs');
const { join, resolve, sep } = require('node:path');
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const requireFromRuntime = createRequire(join(runtime, 'package.json'));
const { chromium } = requireFromRuntime('playwright');
const [url, outputDir, projectDir] = process.argv.slice(2);
const output = resolve(outputDir), project = resolve(projectDir);
if (output === project || output.startsWith(project + sep)) {
  console.error('CAPTURE_DIR must be outside the project so evidence is not added to source.');
  process.exit(1);
}
if (!/^https?:\/\//i.test(url)) {
  console.error('CAPTURE_URL must be an absolute HTTP(S) URL.');
  process.exit(1);
}
const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
let config;
try { config = JSON.parse(readFileSync(configPath, 'utf8')); }
catch (error) { console.error(`Browser configuration unavailable: ${error.message}`); process.exit(75); }
if (process.platform === 'linux') {
  try { process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim(); }
  catch (error) { console.error(`Browser display unavailable: ${error.message}`); process.exit(75); }
}

(async () => {
  let browser;
  let result = 0;
  try {
    try { browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }); }
    catch (error) { error.exitCode = 75; throw error; }
    for (const [name, width, height, mobile] of [
      ['desktop', 1440, 900, false],
      ['mobile', 390, 844, true]
    ]) {
      let context;
      try {
        context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
        const page = await context.newPage();
        const pageErrors = [];
        page.on('pageerror', error => pageErrors.push(error.message));
        let response;
        try { response = await page.goto(url, { waitUntil: 'load', timeout: 45000 }); }
        catch (error) { error.exitCode = 75; throw error; }
        if (!response) throw Object.assign(new Error(`No document response loading ${url}`), { exitCode: 75 });
        if (!response.ok()) {
          const code = response.status();
          throw Object.assign(new Error(`HTTP ${code} loading ${url}`), { exitCode: [408, 429, 500, 502, 503, 504].includes(code) ? 75 : 1 });
        }
        if (page.url() !== url) console.log(`Navigation resolved to ${page.url()}`);
        try {
          await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });
          await page.waitForFunction(() => {
            const canvas = document.querySelector('canvas');
            if (!canvas || canvas.width < 2 || canvas.height < 2) return false;
            const context = canvas.getContext('2d');
            if (!context) return false;
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
            let first = -1, varied = false;
            const stride = Math.max(4, Math.floor((canvas.width * canvas.height) / 16000) * 4);
            for (let i = 0; i < pixels.length; i += stride) {
              const color = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
              if (first < 0) first = color;
              else if (color !== first) { varied = true; break; }
            }
            return varied;
          }, null, { timeout: 15000 });
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(1000);
        } catch (error) {
          throw Object.assign(new Error(`Rendered game canvas was not ready (${name}): ${error.message}`), { exitCode: 1 });
        }
        if (pageErrors.length) throw Object.assign(new Error(`Page script error (${name}): ${pageErrors.join('; ')}`), { exitCode: 1 });
        try { await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 }); }
        catch (error) { error.exitCode = 75; throw error; }
        console.log(`Captured ${name} (${width}x${height}) from ${url}`);
      } catch (error) {
        if (!error.exitCode) {
          if (error.name === 'TimeoutError' || !browser?.isConnected()) error.exitCode = 75;
          else error.exitCode = 1;
        }
        throw error;
      } finally {
        await context?.close().catch(error => console.error(`Context close failed: ${error.message}`));
      }
    }
  } catch (error) {
    console.error(error);
    result = error.exitCode || 1;
  } finally {
    try { await browser?.close(); }
    catch (error) { console.error(`Browser close failed: ${error.message}`); if (!result) result = 75; }
  }
  process.exitCode = result;
})();
NODE
