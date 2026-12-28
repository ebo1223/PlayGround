#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-${APP_PORT:-3000}}"
[[ "$PORT" =~ ^[0-9]+$ ]] || { echo "PORT must be numeric: $PORT" >&2; exit 1; }

run() {
  /usr/bin/time -p "$@"
}

if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    run npm ci --no-audit --no-fund
  else
    run npm install --no-audit --no-fund
  fi
  if node -e "const p=require('./package.json'); process.exit(p.scripts && p.scripts.build ? 0 : 1)"; then
    run npm run build
  fi
  STATIC_DIR="${BUILD_DIR:-$PROJECT_DIR/dist}"
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  STATIC_DIR="$PROJECT_DIR/dist"
  run mkdir -p "$STATIC_DIR"
  run cp "$PROJECT_DIR/index.html" "$STATIC_DIR/index.html"
else
  STATIC_DIR="${BUILD_DIR:-$PROJECT_DIR/dist}"
fi

STATIC_DIR="$(realpath "$STATIC_DIR")"
case "$STATIC_DIR/" in
  "$PROJECT_DIR/"*) ;;
  *) echo "Built static directory must remain inside $PROJECT_DIR" >&2; exit 1 ;;
esac
[[ -s "$STATIC_DIR/index.html" ]] || { echo "Missing built static entrypoint: $STATIC_DIR/index.html" >&2; exit 1; }

MANIFEST="/home/runner/work/_temp/omgithub-web/deployment-output.json"
run mkdir -p "$(dirname "$MANIFEST")"
run node -e 'const fs=require("node:fs"); fs.writeFileSync(process.argv[1], JSON.stringify({project:process.argv[2],directory:process.argv[3]}))' "$MANIFEST" "$PROJECT_DIR" "$STATIC_DIR"
echo "Serving $STATIC_DIR on port $PORT"

run node - "$STATIC_DIR" "$PORT" <<'NODE'
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2]);
const port = Number(process.argv[3]);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); res.end('Bad request'); return; }
  let file = path.resolve(root, `.${pathname}`);
  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403); res.end('Forbidden'); return; }
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const body = fs.readFileSync(file);
    res.writeHead(200, {'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store'});
    res.end(body);
  } catch { res.writeHead(404, {'Content-Type':'text/plain; charset=utf-8'}); res.end('Not found'); }
});
server.listen(port, '0.0.0.0', () => console.log(`HTTP server listening on 0.0.0.0:${port}`));
for (const signal of ['SIGINT','SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
NODE
