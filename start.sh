#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
DIST_DIR="$PROJECT_DIR/dist"
: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must point to the worker metadata directory}"

/usr/bin/time -p mkdir -p "$DIST_DIR" "$OPENCODE_WEB_DIR"
if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    /usr/bin/time -p npm ci --no-audit --no-fund
  else
    /usr/bin/time -p npm install --no-audit --no-fund
  fi
  /usr/bin/time -p npm run build --if-present
fi
if [[ ! -f "$DIST_DIR/index.html" || ! -f package.json ]]; then
  /usr/bin/time -p cp index.html "$DIST_DIR/index.html"
fi
/usr/bin/time -p node - "$PROJECT_DIR" "$DIST_DIR" "$OPENCODE_WEB_DIR/deployment-output.json" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [project, directory, output] = process.argv.slice(2).map(p => path.resolve(p));
fs.writeFileSync(output, JSON.stringify({ project, directory }));
NODE

/usr/bin/time -p node - "$PORT" "$DIST_DIR" <<'NODE'
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const [port, root] = process.argv.slice(2);
const base = path.resolve(root);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
http.createServer((req, res) => {
  let requested;
  try { requested = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  const file = path.resolve(base, `.${requested}`);
  if (file !== base && !file.startsWith(`${base}${path.sep}`)) { res.writeHead(403).end('Forbidden'); return; }
  let target = file;
  try { if (fs.statSync(target).isDirectory()) target = path.join(target, 'index.html'); }
  catch { target = path.join(base, 'index.html'); }
  fs.readFile(target, (error, data) => {
    if (error) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(Number(port), '0.0.0.0', () => console.log(`Serving ${base} on port ${port}`));
NODE
