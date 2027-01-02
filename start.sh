#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
STATIC_DIR="$PROJECT_DIR/dist"
METADATA_FILE="/home/runner/work/_temp/omgithub-web/deployment-output.json"

run_timed() { /usr/bin/time -p "$@"; }

HAS_BUILD_SCRIPT=false
if [[ -f package.json ]]; then
  if run_timed node -e 'const p=require(process.argv[1]); process.exit(Object.keys({...p.dependencies,...p.devDependencies}).length ? 0 : 1)' "$PROJECT_DIR/package.json"; then
    if [[ -f package-lock.json ]]; then
      run_timed npm ci --no-audit --no-fund
    else
      run_timed npm install --no-audit --no-fund
    fi
  fi
  if run_timed node -e 'const p=require(process.argv[1]); process.exit(p.scripts?.build ? 0 : 1)' "$PROJECT_DIR/package.json"; then
    HAS_BUILD_SCRIPT=true
    run_timed npm run build
  fi
fi

run_timed mkdir -p "$STATIC_DIR" "$(dirname "$METADATA_FILE")"
if [[ "$HAS_BUILD_SCRIPT" == false && ( ! -f "$STATIC_DIR/index.html" || index.html -nt "$STATIC_DIR/index.html" ) ]]; then
  run_timed cp index.html "$STATIC_DIR/index.html"
fi
run_timed node -e 'const fs=require("node:fs"); const path=require("node:path"); const project=path.resolve(process.argv[1]); const directory=path.resolve(process.argv[2]); if (!directory.startsWith(project+path.sep) || !fs.existsSync(path.join(directory,"index.html"))) throw new Error("Missing built static index.html"); fs.writeFileSync(process.argv[3], JSON.stringify({project,directory}));' "$PROJECT_DIR" "$STATIC_DIR" "$METADATA_FILE"
run_timed node - "$PROJECT_DIR" "$STATIC_DIR" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const project = path.resolve(process.argv[2]);
const directory = path.resolve(process.argv[3]);
if (!directory.startsWith(project + path.sep) || !fs.existsSync(path.join(directory, 'index.html'))) {
  throw new Error(`Invalid static build directory: ${directory}`);
}
const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon', '.woff2':'font/woff2'
};
const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  let file = path.resolve(directory, `.${pathname}`);
  if (file !== directory && !file.startsWith(directory + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const body = fs.readFileSync(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control':'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404).end('Not found'); }
});
server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => {
  console.log(`Serving ${directory} on port ${process.env.PORT || 3000}`);
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
NODE
