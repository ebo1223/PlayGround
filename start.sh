#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
RUNNER_TEMP="${RUNNER_TEMP:-/home/runner/work/_temp}"
export PROJECT_DIR BUILD_DIR PORT RUNNER_TEMP

cd "$PROJECT_DIR"
/usr/bin/time -p mkdir -p "$BUILD_DIR" "$RUNNER_TEMP/omgithub-web"

# This project is dependency-free static HTML; there is nothing to install.
if [[ -f package.json ]]; then
  /usr/bin/time -p npm install
fi

# Build the static deployment output when the source has changed.
if [[ ! -f "$BUILD_DIR/index.html" || index.html -nt "$BUILD_DIR/index.html" ]]; then
  /usr/bin/time -p install -m 0644 index.html "$BUILD_DIR/index.html"
fi

/usr/bin/time -p node --input-type=commonjs -e '
  const fs = require("node:fs");
  fs.writeFileSync(`${process.env.RUNNER_TEMP}/omgithub-web/deployment-output.json`, JSON.stringify({
    project: process.env.PROJECT_DIR,
    directory: process.env.BUILD_DIR
  }) + "\n");
'

# Keep the server in the foreground for the controller-owned tmux session.
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
