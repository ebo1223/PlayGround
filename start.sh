#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT
export OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
export RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
STATIC_DIR="$PROJECT_DIR/dist"
export STATIC_DIR

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed mkdir -p "$OPENCODE_WEB_DIR"
run_timed test -f "$RUNTIME_DIR/scripts/default-start.mjs"
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run_timed npm ci --no-audit --no-fund
  else
    run_timed npm install --no-audit --no-fund
  fi
fi
run_timed bash "$PROJECT_DIR/build.sh"
run_timed test -s "$STATIC_DIR/index.html"

# Keep the runtime server in the foreground while serving the generated static
# directory. The runtime helper writes deployment metadata; overwrite its
# project field with the source project path and retain dist as the deployable.
run_timed node --input-type=module - <<'NODE'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const runtime = process.env.RUNTIME_DIR
const { start } = await import(pathToFileURL(`${runtime}/scripts/default-start.mjs`))
await start(process.env.STATIC_DIR)
writeFileSync(`${process.env.OPENCODE_WEB_DIR}/deployment-output.json`, JSON.stringify({
  project: process.cwd(),
  directory: process.env.STATIC_DIR
}))
NODE
