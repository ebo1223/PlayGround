#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE_DIR="$PROJECT_DIR/src"
BUILD_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
METADATA_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

run() { /usr/bin/time -p "$@"; }
cd "$PROJECT_DIR"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo "PORT must be between 1 and 65535." >&2; exit 1; }
[[ -f "$SOURCE_DIR/index.html" ]] || { echo "Missing app source: $SOURCE_DIR/index.html" >&2; exit 1; }

# Install only declared project dependencies; this static game has none.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run npm ci --no-audit --no-fund
  else
    run npm install --no-audit --no-fund
  fi
  if node -e "const p=require('./package.json'); process.exit(p.scripts?.build ? 0 : 1)"; then
    run npm run build
  fi
fi

if [[ ! -f "$BUILD_DIR/index.html" || "$SOURCE_DIR/index.html" -nt "$BUILD_DIR/index.html" ]]; then
  run mkdir -p "$BUILD_DIR"
  run cp "$SOURCE_DIR/index.html" "$BUILD_DIR/index.html"
fi
run mkdir -p "$METADATA_DIR"
run node - "$PROJECT_DIR" "$BUILD_DIR" "$METADATA_DIR/deployment-output.json" <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const [project, directory, output] = process.argv.slice(2)
fs.writeFileSync(output, JSON.stringify({ project: path.resolve(project), directory: path.resolve(directory) }))
NODE

# Built-in HTTP server keeps the app process in the foreground for the controller.
run node - "$BUILD_DIR" "$PORT" <<'NODE'
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(process.argv[2])
const port = Number(process.argv[3])
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' }
http.createServer((req, res) => {
  let requested
  try { requested = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) } catch { res.writeHead(400).end('Bad request'); return }
  let file = path.resolve(root, `.${requested}`)
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end('Forbidden'); return }
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
    const body = fs.readFileSync(file)
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' })
    res.end(body)
  } catch { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found') }
}).listen(port, '0.0.0.0', () => console.log(`Serving ${root} on port ${port}`))
NODE
