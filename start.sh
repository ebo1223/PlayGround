#!/usr/bin/env bash
set -euo pipefail

project_dir="${PROJECT_DIR:-$(cd "$(dirname "$0")" && pwd)}"
cd "$project_dir"
port="${PORT:-3000}"
[[ "$port" =~ ^[0-9]+$ ]] || { echo "PORT must be numeric: $port" >&2; exit 1; }

run_timed() {
  local label="$1"
  shift
  TIMEFORMAT="[timing] ${label}: %3R seconds"
  time "$@"
}

# This game is dependency-free static HTML/JavaScript. If a package manifest is
# added later, install from its lockfile before producing the static build.
if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    run_timed 'dependency install' npm ci --no-audit --no-fund
  else
    run_timed 'dependency install' npm install --no-audit --no-fund
  fi
  if node -e "const p=require('./package.json');process.exit(p.scripts&&p.scripts.build?0:1)"; then
    run_timed 'project build' npm run build
  else
    echo '[timing] project build: skipped (no build script)'
  fi
else
  run_timed 'dependency install' true
  run_timed 'static build' mkdir -p "$project_dir/dist"
  run_timed 'static build copy' cp -R "$project_dir/public/." "$project_dir/dist/"
fi

[[ -f "$project_dir/dist/index.html" ]] || { echo "Build output is missing dist/index.html" >&2; exit 1; }
metadata_dir="${OPENCODE_WEB_DIR:-${RUNNER_TEMP:-/home/runner/work/_temp}/omgithub-web}"
run_timed 'metadata directory' mkdir -p "$metadata_dir"
run_timed 'deployment metadata' node -e 'const fs=require("node:fs");const path=require("node:path");const [file,project,directory]=process.argv.slice(1);fs.writeFileSync(file,JSON.stringify({project:path.resolve(project),directory:path.resolve(directory)}))' "$metadata_dir/deployment-output.json" "$project_dir" "$project_dir/dist"

echo "Serving $project_dir/dist on 0.0.0.0:$port"
TIMEFORMAT='[timing] static server lifetime: %3R seconds'
time python3 -m http.server "$port" --bind 0.0.0.0 --directory "$project_dir/dist"
