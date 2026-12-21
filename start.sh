#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT

run_timed() {
  local label="$1"
  shift
  printf '\n[%s]\n' "$label"
  /usr/bin/time -p "$@"
}

run_timed 'Install project dependencies' npm install --no-audit --no-fund
run_timed 'Build static app into dist/' npm run build

DEPLOYMENT_DIR="${RUNNER_TEMP:-/home/runner/work/_temp}/omgithub-web"
run_timed 'Create deployment metadata directory' mkdir -p "$DEPLOYMENT_DIR"
run_timed 'Write deployment output descriptor' node -e 'const fs=require("node:fs");const path=require("node:path");const project=process.cwd();const output=path.join(process.env.RUNNER_TEMP||"/home/runner/work/_temp","omgithub-web","deployment-output.json");fs.writeFileSync(output,JSON.stringify({project,directory:path.join(project,"dist")}))'

[[ -f "$PROJECT_DIR/dist/index.html" ]] || { echo 'Build did not produce dist/index.html' >&2; exit 1; }
run_timed "Serve dist/ on port $PORT" "$PROJECT_DIR/node_modules/.bin/serve" --listen "$PORT" "$PROJECT_DIR/dist"
