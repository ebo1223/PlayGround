#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo "PORT must be between 1 and 65535." >&2; exit 1; }
BUILT_DIR="$PROJECT_DIR/dist"

run_timed() {
  /usr/bin/time -p "$@"
}

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run_timed npm ci --no-audit --no-fund
  else
    run_timed npm install --no-audit --no-fund
  fi
  if node -e "const p=require('./package.json'); process.exit(p.scripts?.build ? 0 : 1)"; then
    run_timed npm run build
  fi
elif [[ -f "$PROJECT_DIR/index.html" && ! -f "$BUILT_DIR/index.html" ]]; then
  run_timed mkdir -p "$BUILT_DIR"
  for entry in "$PROJECT_DIR"/* "$PROJECT_DIR"/.[!.]*; do
    [[ -e "$entry" ]] || continue
    name="$(basename "$entry")"
    case "$name" in
      dist|.git|node_modules|.agents|.omgithub|.github|.opencode-web|.omgithub-runtime) continue ;;
    esac
    run_timed cp -a "$entry" "$BUILT_DIR/"
  done
fi

if [[ ! -f "$BUILT_DIR/index.html" ]]; then
  echo "No built static site found at $BUILT_DIR (expected dist/index.html)." >&2
  exit 1
fi

if [[ -n "${OPENCODE_WEB_DIR:-}" ]]; then
  run_timed mkdir -p "$OPENCODE_WEB_DIR"
fi
run_timed node - "$PROJECT_DIR" "$BUILT_DIR" "${OPENCODE_WEB_DIR:-}" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [project, directory, metadataDir] = process.argv.slice(2);
const deploymentFile = '/home/runner/work/_temp/omgithub-web/deployment-output.json';
fs.mkdirSync(path.dirname(deploymentFile), { recursive: true });
fs.writeFileSync(deploymentFile, JSON.stringify({
  project: path.resolve(project),
  directory: path.resolve(directory),
}));
if (metadataDir) fs.mkdirSync(metadataDir, { recursive: true });
NODE

export PORT BUILT_DIR
run_timed node --input-type=module <<'NODE'
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.env.BUILT_DIR);
const port = Number(process.env.PORT);
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm',
};
const server = createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  let file = resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end('Forbidden'); return; }
  try {
    if (statSync(file).isDirectory()) file = join(file, 'index.html');
    const info = statSync(file);
    if (!info.isFile()) throw new Error('Not a file');
    res.writeHead(200, {
      'Content-Type': mime[extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).pipe(res);
  } catch {
    if (pathname !== '/' && !extname(pathname)) {
      const index = join(root, 'index.html');
      res.writeHead(200, { 'Content-Type': mime['.html'], 'Cache-Control': 'no-cache' });
      createReadStream(index).pipe(res);
      return;
    }
    res.writeHead(404).end('Not found');
  }
});
server.listen(port, '0.0.0.0', () => console.log(`Serving ${root} on port ${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
NODE
