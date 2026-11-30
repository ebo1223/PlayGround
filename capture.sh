#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"
if [[ ! "$CAPTURE_URL" =~ ^https?:// ]]; then
  echo "CAPTURE_URL must be an absolute HTTP(S) URL." >&2
  exit 1
fi
PROJECT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
CAPTURE_DIR="$(mkdir -p "$CAPTURE_DIR" && cd "$CAPTURE_DIR" && pwd)"
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*) echo "Capture evidence must be outside the project directory." >&2; exit 1 ;;
esac
/usr/bin/time -p test -d "$CAPTURE_DIR"

/usr/bin/time -p node <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const { createRequire } = require('node:module')
const runtime = path.join(process.env.HOME, '.local/share/omgithub-playwright')
const output = process.env.CAPTURE_DIR
const target = process.env.CAPTURE_URL
const localRequire = createRequire(path.join(runtime, 'package.json'))
let browser
const temporary = (message, cause) => Object.assign(new Error(message, { cause }), { exitCode: 75 })
const defect = message => Object.assign(new Error(message), { exitCode: 1 })

async function main() {
  let chromium, config
  try {
    ;({ chromium } = localRequire('playwright'))
    const configPath = path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json')
    config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
  } catch (error) {
    throw temporary('Browser runtime is unavailable.', error)
  }
  if (process.platform === 'linux') {
    try { process.env.DISPLAY ||= ':' + fs.readFileSync(path.join(runtime, 'display'), 'utf8').trim() }
    catch (error) { throw temporary('Browser display is unavailable.', error) }
  }
  try { browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }) }
  catch (error) { throw temporary('Could not launch the capture browser.', error) }

  const origin = new URL(target).origin
  for (const [name, width, height, mobile] of [
    ['desktop', 1280, 800, false],
    ['mobile', 390, 844, true],
  ]) {
    let page
    try { page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile }) }
    catch (error) { throw temporary(`Could not create ${name} browser view.`, error) }
    const pageErrors = []
    const badResponses = []
    page.on('pageerror', error => pageErrors.push(error.stack || error.message))
    page.on('response', response => {
      if (new URL(response.url()).origin === origin && response.status() >= 400) badResponses.push(`${response.status()} ${response.url()}`)
    })
    try {
      let response
      try { response = await page.goto(target, { waitUntil: 'load', timeout: 45000 }) }
      catch (error) {
        const msg = String(error.message || error)
        if (/ERR_(?:NAME_NOT_RESOLVED|CONNECTION|TIMED_OUT|NETWORK|TUNNEL|SSL|CERT)|Navigation timeout|Timeout.*exceeded/i.test(msg)) {
          throw temporary(`Temporary navigation failure for ${name}.`, error)
        }
        throw defect(`Navigation failed for ${name}: ${msg}`)
      }
      if (!response) throw temporary(`No navigation response for ${name}.`)
      if (response.status() >= 500 || response.status() === 429 || response.status() === 408) {
        throw temporary(`Preview temporarily returned HTTP ${response.status()}.`)
      }
      if (!response.ok()) throw defect(`Preview returned HTTP ${response.status()}.`)
      await page.locator('body').waitFor({ state: 'visible', timeout: 15000 })
      await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 15000 })
      if (pageErrors.length) throw defect(`${name} page error before render check: ${pageErrors.join('; ')}`)
      const rendered = await page.evaluate(() => {
        const canvas = document.querySelector('#arena')
        const title = document.querySelector('h1')?.innerText || document.title
        return { ok: /combat\s*force/i.test(title) && !!canvas && canvas.width >= 10 && canvas.height >= 10 && !!canvas.getContext('2d'), reason: 'Missing playable arena canvas or game title.' }
      })
      if (!rendered.ok) throw defect(`${name}: ${rendered.reason}`)
      await page.locator('#play').click({ timeout: 10000 })
      await page.waitForFunction(() => document.querySelector('#overlay')?.classList.contains('hidden'), { timeout: 10000 })
      await page.waitForTimeout(700)
      if (pageErrors.length) throw defect(`${name} page error: ${pageErrors.join('; ')}`)
      const canvasRendered = await page.evaluate(() => {
        const canvas = document.querySelector('#arena')
        if (!canvas) return false
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
        const first = [pixels[0], pixels[1], pixels[2], pixels[3]]
        for (let i = 400; i < pixels.length; i += 400) {
          if (pixels[i] !== first[0] || pixels[i + 1] !== first[1] || pixels[i + 2] !== first[2] || pixels[i + 3] !== first[3]) return true
        }
        return false
      })
      if (!canvasRendered) throw defect(`${name}: Arena canvas remained blank.`)
      if (badResponses.length) throw defect(`${name} asset failure: ${badResponses.join('; ')}`)
      await page.screenshot({ path: path.join(output, `final-${name}.png`), fullPage: false, timeout: 30000 })
      console.log(`Captured ${name} ${width}x${height}: ${path.join(output, `final-${name}.png`)}`)
    } catch (error) {
      if (error.exitCode) throw error
      if (!browser.isConnected() || /Timeout|Target closed|browser has been closed/i.test(String(error.message))) {
        throw temporary(`Capture browser infrastructure failed for ${name}.`, error)
      }
      throw error
    } finally {
      await page.close().catch(() => {})
    }
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = error.exitCode || 1
}).finally(async () => {
  if (browser) await browser.close().catch(error => {
    console.error(error)
    process.exitCode ||= 75
  })
})
NODE
