#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:-}"
CAPTURE_DIR="${CAPTURE_DIR:-}"
export CAPTURE_URL CAPTURE_DIR
if [[ -z "$CAPTURE_URL" || -z "$CAPTURE_DIR" ]]; then
  echo 'Set CAPTURE_URL and CAPTURE_DIR.' >&2
  exit 1
fi
if [[ "$CAPTURE_DIR" == "$PROJECT_DIR" || "$CAPTURE_DIR" == "$PROJECT_DIR/"* ]]; then
  echo 'CAPTURE_DIR must be outside the project source directory.' >&2
  exit 1
fi

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

const url = process.env.CAPTURE_URL
const output = resolve(process.env.CAPTURE_DIR)
const project = resolve(process.cwd())
if (!url || !output) throw new Error('Set CAPTURE_URL and CAPTURE_DIR.')
if (output === project || output.startsWith(`${project}/`)) throw new Error('CAPTURE_DIR must be outside the project source directory.')
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse((await import('node:fs/promises')).readFile
  ? await (await import('node:fs/promises')).readFile(join(runtime, 'linux.json'), 'utf8')
  : '{}')
if (process.platform === 'linux') {
  const { readFile } = await import('node:fs/promises')
  process.env.DISPLAY ||= `:${(await readFile(join(runtime, 'display'), 'utf8')).trim()}`
}
mkdirSync(output, { recursive: true })
const temporary = error => Object.assign(error, { exitCode: 75 })
let browser
let exitCode = 0
try {
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(temporary)
  for (const [name, width, height] of [['desktop', 1280, 800], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }).catch(temporary)
    page.setDefaultTimeout(30000)
    const pageErrors = []
    const failedResponses = []
    page.on('pageerror', error => pageErrors.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === new URL(url).origin) {
        failedResponses.push(`HTTP ${response.status()}: ${response.url()}`)
      }
    })
    let response
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
    } catch (error) {
      throw temporary(new Error(`Navigation/browser infrastructure failure for ${name}: ${error.message}`))
    }
    if (!response?.ok()) {
      const status = response?.status()
      const error = new Error(`Preview returned HTTP ${status ?? 'no response'} at ${url}`)
      error.exitCode = !status || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1
      throw error
    }
    await page.locator(process.env.CAPTURE_READY_SELECTOR || 'body').waitFor({ state: 'visible' })
    await page.evaluate(async () => {
      if (document.fonts?.ready) await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    const begin = page.locator('#start-button')
    if (await begin.isVisible().catch(() => false)) {
      await begin.click({ timeout: 10000 })
      await page.locator('#start.hidden').waitFor({ state: 'attached', timeout: 10000 }).catch(() => {})
      await page.waitForTimeout(600)
    }
    const rendered = await page.evaluate(() => {
      const body = document.body
      const text = (body?.innerText || '').trim()
      const visual = [...(body?.querySelectorAll('canvas,img,svg,[role="img"]') || [])]
        .some(node => { const r = node.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
      return { title: document.title, text, visual }
    })
    if ((!rendered.text && !rendered.visual) || pageErrors.length) {
      throw new Error(`Rendering defect in ${name}: ${pageErrors.join('; ') || 'page has no visible text or graphics'}`)
    }
    if (failedResponses.length) throw new Error(`Failed same-origin resources in ${name}: ${failedResponses.join('; ')}`)
    const destination = join(output, `final-${name}.png`)
    try {
      await page.screenshot({ path: destination, fullPage: false, timeout: 30000 })
    } catch (error) {
      if (error.name === 'TimeoutError' || !browser.isConnected()) throw temporary(error)
      throw error
    }
    console.log(`Captured ${name} (${width}x${height}) at ${destination}; rendered “${rendered.title}”.`)
    await page.close()
  }
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  try { await browser?.close() }
  catch (error) { console.error(`Could not close capture browser: ${error.message}`); exitCode ||= 75 }
}
process.exitCode = exitCode
NODE
