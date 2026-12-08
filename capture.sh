#!/usr/bin/env bash
set -Eeuo pipefail

CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"
run_timed() {
  /usr/bin/time -p "$@"
}

run_timed node -e 'const u=new URL(process.argv[1]); if (!/^https?:$/.test(u.protocol)) throw new Error("CAPTURE_URL must use HTTP or HTTPS.")' "$CAPTURE_URL"
run_timed mkdir -p "$CAPTURE_DIR"

run_timed node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
const transient = error => Object.assign(error, { exitCode: 75 })
const timed = async (label, operation) => {
  const started = process.hrtime.bigint()
  try { return await operation() }
  finally { console.log(`${label}: real ${(Number(process.hrtime.bigint() - started) / 1e9).toFixed(2)}s`) }
}
let browser
let exitCode = 0

try {
  if (!url || !output) throw new Error('CAPTURE_URL and CAPTURE_DIR are required.')
  if (process.platform === 'linux') {
    try { process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim() }
    catch (error) { throw transient(new Error(`Unable to read browser display configuration: ${error.message}`)) }
  }
  try { browser = await timed('browser launch', () => chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })) }
  catch (error) { throw transient(new Error(`Unable to launch capture browser: ${error.message}`)) }

  for (const [name, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
    let page
    try {
      page = await timed(`${name} page creation`, () => browser.newPage({ viewport: { width, height } }))
      page.setDefaultTimeout(30000)
      const pageErrors = []
      page.on('pageerror', error => pageErrors.push(error.message))

      let response
      try { response = await timed(`${name} navigation`, () => page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })) }
      catch (error) { throw transient(new Error(`Temporary navigation failure for ${name}: ${error.message}`)) }
      if (!response) throw transient(new Error(`No response while navigating to ${url}`))
      if (!response.ok()) {
        const status = response.status()
        const retryable = status === 408 || status === 429 || status >= 500
        throw Object.assign(new Error(`Preview returned HTTP ${status}: ${url}`), { exitCode: retryable ? 75 : 1 })
      }

      try {
        await timed(`${name} render wait`, async () => {
          await page.locator('body').waitFor({ state: 'visible', timeout: 30000 })
          await page.evaluate(() => document.fonts?.ready)
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        })
      } catch (error) {
        throw new Error(`The page did not finish rendering in ${name}: ${error.message}`)
      }

      const rendered = await timed(`${name} content check`, () => page.evaluate(() => {
        const body = document.body
        if (!body) return false
        const text = (body.innerText || '').trim()
        const visibleGraphic = [...body.querySelectorAll('canvas, img, svg, video, iframe')].some(element => {
          const box = element.getBoundingClientRect()
          const style = getComputedStyle(element)
          return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
        })
        return text.length > 0 || visibleGraphic
      }))
      if (!rendered) throw new Error(`Rendering defect: ${name} page is blank.`)
      if (pageErrors.length) throw new Error(`Rendering defect in ${name}: ${pageErrors.join('; ')}`)

      try { await timed(`${name} screenshot`, () => page.screenshot({ path: join(output, `final-${name}.png`), fullPage: true, timeout: 30000 })) }
      catch (error) {
        if (!browser.isConnected() || error.name === 'TimeoutError') throw transient(error)
        throw error
      }
      console.log(`Saved ${join(output, `final-${name}.png`)} (${width}x${height} viewport)`)
    } catch (error) {
      console.error(error)
      exitCode = error.exitCode || 1
      break
    } finally {
      if (page) await timed(`${name} page close`, () => page.close()).catch(error => {
        console.error(`Failed to close ${name} page: ${error.message}`)
        exitCode ||= 75
      })
    }
  }
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  if (browser) await timed('browser close', () => browser.close()).catch(error => {
    console.error(`Failed to close capture browser: ${error.message}`)
    exitCode ||= 75
  })
}
process.exitCode = exitCode
NODE
