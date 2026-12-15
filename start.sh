#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
export PROJECT_DIR BUILD_DIR
cd "$PROJECT_DIR"

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed npm install --package-lock=false --ignore-scripts --no-audit --no-fund
run_timed npm run build
run_timed mkdir -p /home/runner/work/_temp/omgithub-web
run_timed node -e 'const fs=require("node:fs"); const p=process.env.PROJECT_DIR; const d=process.env.BUILD_DIR; fs.writeFileSync("/home/runner/work/_temp/omgithub-web/deployment-output.json", JSON.stringify({project:p,directory:d})+"\n")'
run_timed python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
