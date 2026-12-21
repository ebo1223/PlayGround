#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STATIC_DIR="$PROJECT_DIR/public"
PORT="${PORT:-3000}"
METADATA_DIR="/home/runner/work/_temp/omgithub-web"
export PORT

/usr/bin/time -p bash -c 'cd "$1"' _ "$PROJECT_DIR"
/usr/bin/time -p test -f "$STATIC_DIR/index.html"

# This project is dependency-free static HTML/JS; public/ is the built output.
# Install/build only when a package-based project is introduced.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  /usr/bin/time -p npm install --no-audit --no-fund --prefix "$PROJECT_DIR"
  if node -e 'const p=require(process.argv[1]); process.exit(p.scripts?.build ? 0 : 1)' "$PROJECT_DIR/package.json"; then
    /usr/bin/time -p npm --prefix "$PROJECT_DIR" run build
    STATIC_DIR="$PROJECT_DIR/dist"
    /usr/bin/time -p test -f "$STATIC_DIR/index.html"
  fi
fi

/usr/bin/time -p mkdir -p "$METADATA_DIR"
/usr/bin/time -p node - "$PROJECT_DIR" "$STATIC_DIR" "$METADATA_DIR/deployment-output.json" <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const [project, directory, output] = process.argv.slice(2)
fs.writeFileSync(output, JSON.stringify({
  project: path.resolve(project),
  directory: path.resolve(directory),
}) + '\n')
NODE

# Serve the built static directory in the foreground for the lifecycle controller.
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$STATIC_DIR"
