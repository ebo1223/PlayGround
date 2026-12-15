#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "$0")" && pwd)}"
PROJECT_DIR="$(cd "$PROJECT_DIR" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
STATIC_DIR="$PROJECT_DIR/dist"
DEPLOYMENT_DIR="/home/runner/work/_temp/omgithub-web"

if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    /usr/bin/time -p npm ci --no-audit --no-fund
  else
    /usr/bin/time -p npm install --no-audit --no-fund
  fi
  /usr/bin/time -p npm run build
  [[ -f "$STATIC_DIR/index.html" ]] || { echo "Build did not create $STATIC_DIR/index.html" >&2; exit 1; }
else
  /usr/bin/time -p mkdir -p "$STATIC_DIR"
  /usr/bin/time -p cp index.html "$STATIC_DIR/index.html"
fi

/usr/bin/time -p mkdir -p "$DEPLOYMENT_DIR"
/usr/bin/time -p node -e 'const fs=require("node:fs"); const path=require("node:path"); fs.writeFileSync(path.join(process.argv[1],"deployment-output.json"), JSON.stringify({project:path.resolve(process.argv[2]),directory:path.resolve(process.argv[3])})+"\n")' "$DEPLOYMENT_DIR" "$PROJECT_DIR" "$STATIC_DIR"

STATIC_DIR="$STATIC_DIR" PORT="$PORT" /usr/bin/time -p node --input-type=module - <<'NODE'
import { createServer } from 'node:http'
import { readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

const root = resolve(process.env.STATIC_DIR)
const port = Number(process.env.PORT)
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' }
createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    let file = resolve(root, `.${pathname}`)
    if (file !== root && !file.startsWith(`${root}/`)) { res.writeHead(403); res.end('Forbidden'); return }
    if (statSync(file).isDirectory()) file = join(file, 'index.html')
    const body = readFileSync(file)
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' })
    res.end(body)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not found')
  }
}).listen(port, '0.0.0.0', () => console.log(`Ancient Secrets serving ${root} on port ${port}`))
NODE
