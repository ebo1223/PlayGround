#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-3000}"
export PORT

run_timed() {
  local label="$1"
  shift
  printf '\n[%s]\n' "$label"
  /usr/bin/time -p "$@"
}

[[ -f "$PROJECT_DIR/package.json" ]] || { echo 'Missing package.json' >&2; exit 1; }
run_timed 'Install project dependencies' npm install --no-audit --no-fund

if [[ ! -f "$PROJECT_DIR/dist/index.html" || "$PROJECT_DIR/index.html" -nt "$PROJECT_DIR/dist/index.html" || "$PROJECT_DIR/package.json" -nt "$PROJECT_DIR/dist/index.html" ]]; then
  run_timed 'Build static app into dist/' npm run build
else
  run_timed 'Verify existing static build' test -s "$PROJECT_DIR/dist/index.html"
fi
[[ -s "$PROJECT_DIR/dist/index.html" ]] || { echo 'Build did not produce dist/index.html' >&2; exit 1; }

DEPLOYMENT_DIR='/home/runner/work/_temp/omgithub-web'
run_timed 'Create deployment metadata directory' mkdir -p "$DEPLOYMENT_DIR"
run_timed 'Write deployment output descriptor' node -e 'const fs=require("node:fs");const project="/home/runner/work/PlayGround/PlayGround";const directory=project+"/dist";fs.writeFileSync("/home/runner/work/_temp/omgithub-web/deployment-output.json",JSON.stringify({project,directory}))'

run_timed "Serve dist/ on port $PORT" "$PROJECT_DIR/node_modules/.bin/serve" --listen "$PORT" "$PROJECT_DIR/dist"
