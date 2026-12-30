import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectDir = dirname(fileURLToPath(import.meta.url))
const url = process.env.CAPTURE_URL
const outputDir = resolve(process.env.CAPTURE_DIR || '')
const runtime = join(process.env.HOME || '', '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
if (!url) throw new Error('CAPTURE_URL is required.')
if (outputDir === projectDir || outputDir.startsWith(projectDir + sep)) throw new Error('CAPTURE_DIR must be outside the project source tree.')
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()
mkdirSync(outputDir, { recursive: true })

let browser
let exitCode = 1
try {
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })
  } catch (error) {
    error.exitCode = 75
    throw error
  }

  for (const [name, width, height] of [['desktop', 1440, 960], ['mobile', 390, 844]]) {
    let page
    try {
      page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
      page.setDefaultTimeout(30000)
    } catch (error) {
      error.exitCode = 75
      throw error
    }
    const defects = []
    page.on('pageerror', error => defects.push(`JavaScript error: ${error.message}`))
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === new URL(url).origin) {
        defects.push(`HTTP ${response.status()} for ${response.url()}`)
      }
    })
    let response
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
    } catch (error) {
      error.exitCode = 75
      throw error
    }
    if (!response?.ok()) {
      const error = new Error(`Preview returned HTTP ${response?.status() ?? 'no response'}`)
      error.exitCode = response && response.status() >= 500 ? 75 : 1
      throw error
    }
    try {
      await page.locator('[data-game-ready="true"]').waitFor({ state: 'visible', timeout: 15000 })
      await page.waitForFunction(() => document.fonts.status === 'loaded', undefined, { timeout: 15000 })
      await page.waitForTimeout(900)
    } catch (error) {
      throw new Error(`Rendered game did not become ready: ${error.message}`)
    }
    if (defects.length) throw new Error(`${name} view has rendering/resource errors: ${defects.join('; ')}`)
    const imagePath = join(outputDir, `final-${name}.png`)
    try {
      await page.screenshot({ path: imagePath, fullPage: true, timeout: 30000 })
    } catch (error) {
      if (!browser.isConnected() || error.name === 'TimeoutError') error.exitCode = 75
      throw error
    }
    if (statSync(imagePath).size < 1000) throw new Error(`${name} screenshot is unexpectedly empty.`)
    console.log(`Saved ${imagePath} (${width}x${height}).`)
    await page.close()
  }
  exitCode = 0
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  if (browser) {
    try { await browser.close() }
    catch (error) { console.error(`Could not close capture browser cleanly: ${error.message}`); if (exitCode === 0) exitCode = 75 }
  }
}
process.exitCode = exitCode
