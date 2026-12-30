import { createRequire } from 'node:module'
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()
const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
if (!url || !output) throw new Error('Set CAPTURE_URL and CAPTURE_DIR.')
mkdirSync(output, { recursive: true })

let browser
let renderingErrors = []
let infrastructureError = false
try {
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => {
    infrastructureError = true
    throw error
  })
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } }).catch(error => {
      infrastructureError = true
      throw error
    })
    page.setDefaultTimeout(15000)
    page.on('pageerror', error => renderingErrors.push(`${name}: ${error.message}`))
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === new URL(url).origin) {
        renderingErrors.push(`${name}: HTTP ${response.status()} for ${response.url()}`)
      }
    })
    let response
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
    } catch (error) {
      infrastructureError = true
      throw error
    }
    if (!response?.ok()) {
      if (!response || [408, 429, 500, 502, 503, 504].includes(response.status())) infrastructureError = true
      else renderingErrors.push(`${name}: HTTP ${response.status()} loading preview`)
    }
    await page.locator(process.env.CAPTURE_READY_SELECTOR || 'canvas').waitFor({ state: 'visible' }).catch(error => {
      renderingErrors.push(`${name}: expected game surface did not become visible (${error.message})`)
    })
    await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 15000 }).catch(error => {
      renderingErrors.push(`${name}: document fonts did not finish loading (${error.message})`)
    })
    await page.waitForTimeout(1200)
    const painted = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      if (!canvas || canvas.width < 2 || canvas.height < 2) return false
      try {
        const pixels = canvas.getContext('2d').getImageData(8, 8, 1, 1).data
        return pixels[3] > 0
      } catch { return false }
    }).catch(error => {
      renderingErrors.push(`${name}: could not inspect rendered game surface (${error.message})`)
      return false
    })
    if (!painted) renderingErrors.push(`${name}: game canvas remained blank`)
    await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 }).catch(error => {
      infrastructureError = true
      throw error
    })
    await page.close()
  }
} catch (error) {
  console.error(error)
  process.exitCode = infrastructureError ? 75 : 1
} finally {
  await browser?.close().catch(error => {
    console.error(error)
    process.exitCode ||= 75
  })
}
if (!process.exitCode && renderingErrors.length) {
  for (const error of renderingErrors) console.error(error)
  process.exitCode = 1
}
