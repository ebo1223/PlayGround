import { cp, mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const projectDir = dirname(fileURLToPath(import.meta.url))
const outputDir = join(projectDir, '..', 'dist')
await rm(outputDir, { recursive: true, force: true })
await mkdir(outputDir, { recursive: true })
for (const file of ['index.html', 'style.css', 'game.js']) {
  await cp(join(projectDir, '..', file), join(outputDir, file))
}
