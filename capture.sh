#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence directory}"
export CAPTURE_URL CAPTURE_DIR

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
if (process.platform === 'linux') {
  const displayFile = join(runtime, 'display')
  process.env.DISPLAY ||= ':' + readFileSync(displayFile, 'utf8').trim()
}
const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
mkdirSync(output, { recursive: true })
let browser
let exitCode = 1
const transientCodes = new Set(['ECONNRESET', 'ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'ETIMEDOUT', 'ERR_NETWORK', 'ERR_TUNNEL_CONNECTION_FAILED'])
function isTemporary(error) {
  return error?.name === 'TimeoutError' || transientCodes.has(error?.code) || /browser.*(?:launch|closed|disconnected)|executable.*not found/i.test(error?.message || '')
}
try {
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })
  for (const [view, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } })
    page.setDefaultTimeout(30000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === new URL(url).origin) {
        errors.push(`HTTP ${response.status()} ${response.url()}`)
      }
    })
    let response
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
    } catch (error) {
      if (isTemporary(error)) {
        console.error(`Temporary navigation/browser failure (${view}): ${error.message}`)
        exitCode = 75
      } else {
        console.error(`Navigation failed (${view}): ${error.message}`)
      }
      throw error
    }
    if (!response?.ok()) {
      const status = response?.status()
      const temporary = !response || [408, 429, 500, 502, 503, 504].includes(status)
      exitCode = temporary ? 75 : 1
      throw new Error(`Preview returned HTTP ${status ?? 'no response'} (${view})`)
    }
    try {
      await page.locator('#game').waitFor({ state: 'visible', timeout: 30000 })
      await page.waitForFunction(() => {
        const canvas = document.querySelector('#game')
        const title = document.querySelector('#topbar')
        return !!canvas && canvas.width > 100 && canvas.height > 100 && !!title && title.getBoundingClientRect().height > 0
      }, { timeout: 30000 })
      await page.waitForTimeout(1000)
    } catch (error) {
      if (isTemporary(error)) exitCode = 75
      else exitCode = 1
      console.error(`Rendered-game check failed (${view}): ${error.message}`)
      throw error
    }
    if (errors.length) {
      exitCode = 1
      throw new Error(`Page rendering errors (${view}): ${errors.join('; ')}`)
    }
    await page.screenshot({ path: join(output, `final-${view}.png`), timeout: 30000 })
    console.log(`Captured ${view} (${width}x${height}) from ${url}`)
    await page.close()
  }
  exitCode = 0
} catch (error) {
  console.error(error)
  if (exitCode === 1 && isTemporary(error)) exitCode = 75
} finally {
  try { await browser?.close() } catch (error) {
    console.error(`Browser cleanup failed: ${error.message}`)
    if (exitCode === 0) exitCode = 75
  }
}
process.exitCode = exitCode
NODE
