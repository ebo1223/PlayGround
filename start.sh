#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILT_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
DEPLOYMENT_FILE="${RUNNER_TEMP:-/home/runner/work/_temp}/omgithub-web/deployment-output.json"

run_timed() { /usr/bin/time -p "$@"; }

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run_timed npm --prefix "$PROJECT_DIR" ci --no-audit --no-fund
  else
    run_timed npm --prefix "$PROJECT_DIR" install --no-audit --no-fund
  fi
  if node -e 'const p=require(process.argv[1]);process.exit(p.scripts?.build?0:1)' "$PROJECT_DIR/package.json"; then
    run_timed npm --prefix "$PROJECT_DIR" run build
    if [[ -d "$PROJECT_DIR/dist" ]]; then BUILT_DIR="$PROJECT_DIR/dist"; fi
  fi
else
  run_timed mkdir -p "$BUILT_DIR"
  run_timed cp -a "$PROJECT_DIR/public/." "$BUILT_DIR/"
fi

[[ -f "$BUILT_DIR/index.html" ]] || { echo "Build did not produce $BUILT_DIR/index.html" >&2; exit 1; }
run_timed mkdir -p "$(dirname "$DEPLOYMENT_FILE")"
run_timed node - "$PROJECT_DIR" "$BUILT_DIR" "$DEPLOYMENT_FILE" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [project, directory, output] = process.argv.slice(2);
const data = { project: path.resolve(project), directory: path.resolve(directory) };
fs.writeFileSync(output, JSON.stringify(data));
NODE

export PORT BUILT_DIR
exec node --input-type=module <<'NODE'
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
const root = resolve(process.env.BUILT_DIR);
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.ico':'image/x-icon' };
const server = createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  let file = resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end('Forbidden'); return; }
  try { if (statSync(file).isDirectory()) file = resolve(file, 'index.html'); }
  catch { file = resolve(root, 'index.html'); }
  try { statSync(file); }
  catch { res.writeHead(404).end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control':'no-cache' });
  createReadStream(file).pipe(res);
});
server.listen(Number(process.env.PORT), '0.0.0.0', () => console.log(`Serving ${root} on port ${process.env.PORT}`));
for (const signal of ['SIGINT','SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
NODE
