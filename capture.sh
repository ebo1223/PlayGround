#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR for screenshot evidence}"
run() { /usr/bin/time -p "$@"; }
run mkdir -p "$CAPTURE_DIR"

node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const timed = async (label, operation) => {
  const start = process.hrtime.bigint()
  try { return await operation() }
  finally { console.log(`timing ${label}: ${((Number(process.hrtime.bigint() - start)) / 1e9).toFixed(3)}s`) }
}
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()
const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
const origin = new URL(url).origin
let browser
let exitCode = 0
const transient = error => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 })
try {
  browser = await timed('browser launch', () => chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => { throw transient(error) }))
  for (const [name, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
    const page = await timed(`${name} page create`, () => browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }).catch(error => { throw transient(error) }))
    page.setDefaultTimeout(30000)
    const defects = []
    page.on('pageerror', error => defects.push(`JavaScript error: ${error.message}`))
    page.on('response', response => {
      try { if (response.status() >= 400 && new URL(response.url()).origin === origin) defects.push(`HTTP ${response.status()}: ${response.url()}`) } catch {}
    })
    let response
    try {
      response = await timed(`${name} navigate`, () => page.goto(url, { waitUntil: 'load', timeout: 45000 }))
    } catch (error) { throw transient(error) }
    if (!response?.ok()) {
      const status = response?.status()
      throw Object.assign(new Error(`Preview returned HTTP ${status ?? 'no response'} at ${url}`), { exitCode: !status || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1 })
    }
    await timed(`${name} rendered content`, async () => {
      await page.locator('body').waitFor({ state: 'visible' })
      await page.waitForFunction(() => document.body && document.body.innerText.trim().length > 20, { timeout: 15000 })
      await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 15000 })
    }).catch(error => { throw Object.assign(error, { exitCode: ['TargetClosedError', 'BrowserClosedError', 'DisconnectedError'].includes(error.name) ? 75 : 1 }) })
    await page.waitForTimeout(500)
    if (defects.length) throw Object.assign(new Error(`${name} render defects: ${defects.join('; ')}`), { exitCode: 1 })
    await timed(`${name} screenshot`, () => page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 }).catch(error => {
      if (['TimeoutError', 'TargetClosedError', 'BrowserClosedError', 'DisconnectedError'].includes(error.name) || !browser.isConnected()) throw transient(error)
      throw error
    }))
    await timed(`${name} page close`, () => page.close())
    console.log(`Captured ${name} at ${width}x${height}: ${join(output, `final-${name}.png`)}`)
  }
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  if (browser) {
    try { await timed('browser close', () => browser.close()) }
    catch (error) { console.error(error); exitCode ||= 75 }
  }
}
process.exitCode = exitCode
NODE
