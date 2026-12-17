#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PROJECT_DIR
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory outside the project.}"
: "${HOME:?HOME must be set for the browser runtime.}"
RUNTIME_PLAYWRIGHT="$HOME/.local/share/omgithub-playwright"
export RUNTIME_PLAYWRIGHT

/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { mkdirSync, realpathSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { isAbsolute, join, resolve, sep } from 'node:path'
import { performance } from 'node:perf_hooks'

const timed = async (label, action) => {
  const start = performance.now()
  try { return await action() }
  finally { console.error(`${label}: real ${((performance.now() - start) / 1000).toFixed(2)}s`) }
}
const transient = error => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 })
const project = realpathSync(process.env.PROJECT_DIR)
const output = resolve(process.env.CAPTURE_DIR)
if (!isAbsolute(output) || output === project || output.startsWith(project + sep)) {
  console.error('CAPTURE_DIR must be outside the project source tree.')
  process.exit(1)
}
let target
try {
  target = new URL(process.env.CAPTURE_URL)
  if (!['http:', 'https:'].includes(target.protocol)) throw new Error('CAPTURE_URL must use HTTP or HTTPS.')
} catch (error) {
  console.error(error)
  process.exit(1)
}

let browser
let exitCode = 0
try {
  await timed('prepare capture directory', async () => mkdirSync(output, { recursive: true }))
  const runtime = process.env.RUNTIME_PLAYWRIGHT
  const require = createRequire(join(runtime, 'package.json'))
  const { chromium } = require('playwright')
  const config = JSON.parse(await readFile(join(runtime, 'linux.json'), 'utf8'))
  if (process.platform === 'linux') {
    try { process.env.DISPLAY ||= ':' + (await readFile(join(runtime, 'display'), 'utf8')).trim() }
    catch (error) { throw transient(error) }
  }
  browser = await timed('launch browser', () => chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => { throw transient(error) }))

  for (const [name, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
    const page = await timed(`${name} page setup`, () => browser.newPage({ viewport: { width, height } }).catch(error => { throw transient(error) }))
    const pageErrors = []
    const badResponses = []
    page.on('pageerror', error => pageErrors.push(error.message))
    page.on('response', response => {
      try {
        if (response.status() >= 400 && new URL(response.url()).origin === target.origin) badResponses.push({ status: response.status(), url: response.url() })
      } catch {}
    })
    await timed(`${name} navigation`, () => page.goto(process.env.CAPTURE_URL, { waitUntil: 'load', timeout: 45000 }).then(response => {
      if (!response?.ok()) {
        const status = response?.status()
        const error = new Error(`Preview returned HTTP ${status ?? 'no response'} for ${process.env.CAPTURE_URL}`)
        error.exitCode = !status || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1
        throw error
      }
    }).catch(error => { if (error.exitCode) throw error; throw transient(error) }))
    await timed(`${name} rendered-content wait`, async () => {
      await page.locator(process.env.CAPTURE_READY_SELECTOR || 'body').waitFor({ state: 'visible', timeout: 20000 })
      await page.waitForFunction(() => {
        const body = document.body
        if (!body || body.getBoundingClientRect().height <= 0) return false
        return Boolean(body.innerText.trim() || body.querySelector('canvas,svg,img,video'))
      }, { timeout: 20000 })
      await page.evaluate(() => document.fonts?.ready)
    }).catch(error => { throw Object.assign(error, { exitCode: 1 }) })

    if (badResponses.length) {
      const temporary = badResponses.some(item => [408, 429, 500, 502, 503, 504].includes(item.status))
      throw Object.assign(new Error(`${name} view loaded resources with errors: ${badResponses.map(item => `${item.status} ${item.url}`).join('; ')}`), { exitCode: temporary ? 75 : 1 })
    }
    if (pageErrors.length) throw Object.assign(new Error(`${name} view has browser rendering errors: ${pageErrors.join('; ')}`), { exitCode: 1 })
    await timed(`${name} screenshot`, () => page.screenshot({ path: join(output, `final-${name}.png`), fullPage: true, timeout: 30000 }).catch(error => { throw transient(error) }))
    await timed(`${name} page close`, () => page.close().catch(error => { throw transient(error) }))
    console.log(`Captured ${name} view at ${width}x${height}: ${join(output, `final-${name}.png`)}`)
  }
} catch (error) {
  console.error(error)
  exitCode = error.exitCode ?? 1
} finally {
  if (browser) {
    try { await timed('close owned browser', () => browser.close()) }
    catch (error) { console.error(error); exitCode ||= 75 }
  }
}
process.exitCode = exitCode
NODE
