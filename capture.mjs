import { createRequire } from 'node:module'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectDir = fileURLToPath(new URL('.', import.meta.url))
const runtime = join(process.env.HOME || '', '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const { startForCapture } = await import(join(process.env.RUNTIME_DIR || '/home/runner/work/_temp/omgithub-runtime', 'scripts/capture-start.mjs'))
const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR

function fail(message, code = 1) {
  console.error(message)
  process.exitCode = code
}
function isInsideProject(path) {
  const rel = relative(resolve(projectDir), resolve(path))
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}
function transient(error) {
  return Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 })
}

if (!url || !output) {
  fail('Set CAPTURE_URL and CAPTURE_DIR.')
} else if (isInsideProject(output)) {
  fail('CAPTURE_DIR must be outside the project source tree.')
} else {
  let parsedUrl
  try { parsedUrl = new URL(url) } catch { fail('CAPTURE_URL must be an absolute HTTP(S) URL.') }
  if (parsedUrl && !/^https?:$/.test(parsedUrl.protocol)) fail('CAPTURE_URL must use HTTP or HTTPS.')

  if (parsedUrl && process.exitCode !== 1) {
    mkdirSync(output, { recursive: true })
    let browser
    try {
      let config
      try {
        config = JSON.parse((await import('node:fs')).readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
      } catch (error) {
        throw new Error(`Browser configuration is unavailable: ${error.message}`)
      }
      if (process.platform === 'linux') {
        try {
          const { readFileSync } = await import('node:fs')
          process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()
        } catch (error) {
          throw new Error(`Browser display is unavailable: ${error.message}`)
        }
      }
      browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => { throw transient(error) })
      for (const [name, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }).catch(error => { throw transient(error) })
        page.setDefaultTimeout(30000)
        const failures = []
        page.on('pageerror', error => failures.push(error.message))
        page.on('response', response => {
          try {
            if (response.status() >= 400 && new URL(response.url()).origin === parsedUrl.origin) {
              failures.push(`HTTP ${response.status()} loading ${response.url()}`)
            }
          } catch {}
        })
        let response
        try {
          response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
        } catch (error) {
          await page.close().catch(() => {})
          throw transient(error)
        }
        if (!response?.ok()) {
          const status = response?.status()
          await page.close().catch(() => {})
          const temporary = !response || [408, 429, 500, 502, 503, 504].includes(status)
          throw Object.assign(new Error(`HTTP ${status ?? 'no response'} loading ${url}`), { exitCode: temporary ? 75 : 1 })
        }
        await page.locator('body').waitFor({ state: 'visible' })
        await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 15000 })
        const hasRenderedContent = await page.evaluate(() => Boolean(document.body?.innerText?.trim() || document.querySelector('canvas, img, video, svg')))
        if (!hasRenderedContent) throw new Error(`No rendered content found at ${url}`)
        const started = await startForCapture(page, { enabled: process.env.CAPTURE_AUTO_START !== 'false' })
        console.log(`Capture ${name}: auto-start ${started.clicked ? 'clicked' : started.reason}`)
        await page.waitForTimeout(500)
        if (failures.length) throw new Error(`Page rendering failed: ${failures.join('; ')}`)
        const destination = join(output, `final-${name}.png`)
        await page.screenshot({ path: destination, timeout: 30000 })
        if (!existsSync(destination) || statSync(destination).size === 0) throw new Error(`Screenshot was not written: ${destination}`)
        await page.close()
        console.log(`Saved ${destination} (${width}x${height})`)
      }
    } catch (error) {
      fail(error.message || String(error), error.exitCode || 1)
    } finally {
      try { await browser?.close() } catch (error) {
        if (!process.exitCode) fail(`Could not close capture browser: ${error.message}`, 75)
      }
    }
  }
}
