import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const project = resolve(fileURLToPath(new URL('.', import.meta.url)))
const root = resolve(project, 'dist')
const port = Number(process.env.PORT || 3000)
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' }
if (!existsSync(resolve(root, 'index.html'))) throw new Error('Run start.sh to build dist/index.html before serving.')
const server = createServer((req, res) => {
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) } catch { res.writeHead(400).end('Bad request'); return }
  const target = resolve(root, `.${pathname}`)
  if (target !== root && !target.startsWith(root + sep)) { res.writeHead(403).end('Forbidden'); return }
  try {
    const file = statSync(target).isDirectory() ? resolve(target, 'index.html') : target
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' })
    createReadStream(file).on('error', () => { if (!res.headersSent) res.writeHead(404); res.end('Not found') }).pipe(res)
  } catch { res.writeHead(404).end('Not found') }
})
server.listen(port, '0.0.0.0', () => console.log(`Turbo Tracks listening on 0.0.0.0:${port}`))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)))
