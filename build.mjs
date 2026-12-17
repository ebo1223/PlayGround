import { cp, mkdir, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const project = dirname(fileURLToPath(import.meta.url))
const output = resolve(project, 'dist')
await rm(output, { recursive: true, force: true })
await mkdir(output, { recursive: true })
await cp(resolve(project, 'src'), output, { recursive: true })
await stat(resolve(output, 'index.html'))
const metadataDir = process.env.OPENCODE_WEB_DIR
if (metadataDir) {
  await mkdir(metadataDir, { recursive: true })
  await writeFile(resolve(metadataDir, 'deployment-output.json'), JSON.stringify({ project, directory: output }))
}
console.log(`Built Turbo Tracks: ${output}`)
