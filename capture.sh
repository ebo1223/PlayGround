#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

RUNTIME_PLAYWRIGHT="${HOME}/.local/share/omgithub-playwright"

cat > "$CAPTURE_DIR/capture.mjs" <<'EOF'
import { createRequire } from 'node:module'
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const runtime = process.env.RUNTIME_PLAYWRIGHT
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()

const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
mkdirSync(output, { recursive: true })

const transient = error => Object.assign(error, { exitCode: 75 })
let browser
try {
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(transient)
  for (const [name, width, height] of [
    ['desktop', 1440, 900],
    ['mobile', 390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: name === 'mobile' ? 2 : 1,
      isMobile: name === 'mobile',
      hasTouch: name === 'mobile',
    })
    const page = await context.newPage()
    let response
    try {
      response = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 })
    } catch (error) {
      throw transient(error)
    }
    if (!response || !response.ok()) throw new Error(`Navigation failed: HTTP ${response?.status() ?? 'no response'} for ${url}`)
    await page.waitForTimeout(2500)
    await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: true })
    await context.close()
  }
} finally {
  if (browser) await browser.close().catch(() => {})
}
EOF

export RUNTIME_PLAYWRIGHT="$RUNTIME_PLAYWRIGHT" CAPTURE_URL="$CAPTURE_URL" CAPTURE_DIR="$CAPTURE_DIR"
/usr/bin/time -p node "$CAPTURE_DIR/capture.mjs"
