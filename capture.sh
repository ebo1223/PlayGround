#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node - "$CAPTURE_URL" "$CAPTURE_DIR" <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const { createRequire } = require('node:module')
const { performance } = require('node:perf_hooks')
const runtime = path.join(process.env.HOME, '.local/share/omgithub-playwright')
const moduleRequire = createRequire(path.join(runtime, 'package.json'))
const { chromium } = moduleRequire('playwright')
const configPath = path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json')
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
const url = process.argv[2]
const output = path.resolve(process.argv[3])
const elapsed = (label, start) => console.log(`${label}: ${(performance.now() - start).toFixed(0)}ms`)
const temporary = error => Object.assign(error, { exitCode: 75 })
let browser
let exitCode = 0
;(async () => {
  const launchStart = performance.now()
  if (process.platform === 'linux') {
    const display = path.join(runtime, 'display')
    if (fs.existsSync(display)) process.env.DISPLAY ||= ':' + fs.readFileSync(display, 'utf8').trim()
  }
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(temporary)
  elapsed('Browser launch', launchStart)
  for (const [name, width, height] of [['desktop', 1280, 800], ['mobile', 390, 844]]) {
    const pageStart = performance.now()
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }).catch(temporary)
    page.setDefaultTimeout(30000)
    const pageErrors = []
    page.on('pageerror', error => pageErrors.push(error.message))
    const navStart = performance.now()
    let response
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
    } catch (error) {
      await page.close().catch(() => {})
      throw temporary(error)
    }
    elapsed(`${name} navigation`, navStart)
    if (!response || !response.ok()) {
      const status = response?.status()
      await page.close().catch(() => {})
      const error = new Error(`Preview navigation returned HTTP ${status || 'no response'}`)
      error.exitCode = !status || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1
      throw error
    }
    try {
      await page.locator('body').waitFor({ state: 'visible', timeout: 15000 })
      await page.waitForFunction(() => document.readyState === 'complete' && document.body && document.body.innerText.trim().length > 20, { timeout: 15000 })
      await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 15000 })
      await page.waitForTimeout(900)
    } catch (error) {
      await page.close().catch(() => {})
      throw error
    }
    const rendered = await page.evaluate(() => ({
      title: document.title,
      text: document.body.innerText.trim().length,
      canvas: [...document.querySelectorAll('canvas')].some(c => c.width > 0 && c.height > 0),
      viewport: [innerWidth, innerHeight]
    }))
    if (!rendered.title || rendered.text < 20 || pageErrors.length) {
      await page.close().catch(() => {})
      throw new Error(`Rendered page check failed (${JSON.stringify(rendered)}${pageErrors.length ? `; ${pageErrors.join('; ')}` : ''})`)
    }
    if (rendered.canvas) {
      const painted = await page.evaluate(() => {
        const c = document.querySelector('canvas'), x = c.getContext('2d')
        if (!x || !c.width || !c.height) return false
        try {
          const d = x.getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data
          return d[3] > 0
        } catch { return true }
      })
      if (!painted) { await page.close().catch(() => {}); throw new Error(`${name} canvas is blank`) }
    }
    const shotStart = performance.now()
    await page.screenshot({ path: path.join(output, `final-${name}.png`), fullPage: false, timeout: 30000 }).catch(error => {
      if (error.name === 'TimeoutError' || !browser.isConnected()) throw temporary(error)
      throw error
    })
    elapsed(`${name} screenshot`, shotStart)
    await page.close()
    elapsed(`${name} total`, pageStart)
  }
})().catch(error => {
  console.error(error)
  exitCode = error.exitCode || 1
}).finally(async () => {
  if (browser) {
    const closeStart = performance.now()
    try { await browser.close() } catch (error) { console.error(error); exitCode ||= 75 }
    elapsed('Browser close', closeStart)
  }
  process.exitCode = exitCode
})
NODE
