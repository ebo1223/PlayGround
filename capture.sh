#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
export CAPTURE_URL CAPTURE_DIR RUNTIME_DIR

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const output = process.env.CAPTURE_DIR
const url = process.env.CAPTURE_URL
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json')
let config
try {
  config = JSON.parse(readFileSync(configPath, 'utf8'))
} catch (error) {
  console.error(`Unable to load browser configuration: ${error.message}`)
  process.exit(75)
}
if (process.platform === 'linux') {
  try { process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim() }
  catch (error) { console.error(`Browser display is unavailable: ${error.message}`); process.exit(75) }
}

let browser
let exitCode = 0
try {
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })
  } catch (error) {
    console.error(`Browser launch failed: ${error.message}`)
    process.exitCode = 75
    throw error
  }

  for (const view of [
    { name: 'desktop', width: 1440, height: 900, isMobile: false, hasTouch: false },
    { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
  ]) {
    let page
    try {
      page = await browser.newPage({
        viewport: { width: view.width, height: view.height },
        deviceScaleFactor: 1,
        isMobile: view.isMobile,
        hasTouch: view.hasTouch,
      })
    } catch (error) {
      console.error(`Could not create ${view.name} browser page: ${error.message}`)
      process.exitCode = 75
      throw error
    }

    const pageErrors = []
    page.on('pageerror', error => pageErrors.push(error.message))
    const parsedUrl = new URL(url)
    page.on('response', response => {
      try {
        const responseUrl = new URL(response.url())
        if (responseUrl.origin === parsedUrl.origin && response.status() >= 400 && responseUrl.pathname !== '/favicon.ico') {
          pageErrors.push(`HTTP ${response.status()} ${responseUrl.pathname}`)
        }
      } catch {}
    })

    let response
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
    } catch (error) {
      console.error(`Navigation failed for ${view.name}: ${error.message}`)
      process.exitCode = 75
      throw error
    }
    if (!response) {
      console.error(`No response received for ${view.name} navigation`)
      process.exitCode = 75
      throw new Error('Navigation returned no response')
    }
    if (response.status() >= 500) {
      console.error(`Preview temporarily returned HTTP ${response.status()}`)
      process.exitCode = 75
      throw new Error('Temporary preview response failure')
    }
    if (!response.ok()) {
      console.error(`Preview returned HTTP ${response.status()}`)
      process.exitCode = 1
      throw new Error('Preview response is not successful')
    }

    try {
      await page.locator('#start').waitFor({ state: 'visible', timeout: 10000 })
      await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 10000 })
      // Require the game's actual canvas to have drawn a non-uniform frame.
      await page.waitForFunction(() => {
        const canvas = document.querySelector('canvas')
        if (!canvas || canvas.width < 2 || canvas.height < 2) return false
        const context = canvas.getContext('2d')
        if (!context) return false
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
        const first = [pixels[0], pixels[1], pixels[2]]
        for (let i = 4; i < pixels.length; i += 1600) {
          if (pixels[i] !== first[0] || pixels[i + 1] !== first[1] || pixels[i + 2] !== first[2]) return true
        }
        return false
      }, { timeout: 10000 })
      if (!await page.locator('#start .title').isVisible()) throw new Error('Midnight Drift title screen is not visible')
      if (!await page.getByText('MIDNIGHT', { exact: false }).count()) throw new Error('Game title content is missing')
    } catch (error) {
      console.error(`Rendered-content check failed for ${view.name}: ${error.message}`)
      process.exitCode = 1
      throw error
    }

    try {
      await page.screenshot({ path: join(output, `final-${view.name}.png`), timeout: 30000 })
    } catch (error) {
      console.error(`Screenshot failed for ${view.name}: ${error.message}`)
      process.exitCode = browser.isConnected() ? 1 : 75
      throw error
    }
    if (pageErrors.length) {
      console.error(`${view.name} page reported defects: ${pageErrors.join('; ')}`)
      process.exitCode = 1
    }
    await page.close()
    console.log(`Saved ${view.name} capture: ${join(output, `final-${view.name}.png`)}`)
  }
} catch (error) {
  console.error(error.message)
  exitCode = process.exitCode || 1
} finally {
  if (browser) {
    try { await browser.close() }
    catch (error) {
      console.error(`Browser close failed: ${error.message}`)
      process.exitCode ||= 75
    }
  }
}
process.exitCode = process.exitCode || exitCode
NODE
