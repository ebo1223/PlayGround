#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-3000}"
DEPLOYMENT_FILE="/home/runner/work/_temp/omgithub-web/deployment-output.json"

# Keep timing visible for setup, build, and the foreground server command.
run_timed() {
  /usr/bin/time -p "$@"
}

cd "$PROJECT_DIR"

# This project is dependency-free static HTML. If a package manifest is added,
# install its dependencies and use its build script instead of the static copy.
if [[ -f package.json ]]; then
  run_timed npm install
  if node -e "process.exit(require('./package.json').scripts?.build ? 0 : 1)"; then
    run_timed npm run build
    if [[ ! -f dist/index.html ]]; then
      echo "Build did not create dist/index.html" >&2
      exit 1
    fi
  else
    run_timed mkdir -p dist
    run_timed cp -R public/. dist/
  fi
else
  run_timed rm -rf dist
  run_timed mkdir -p dist
  run_timed cp -R public/. dist/
fi

run_timed mkdir -p "$(dirname "$DEPLOYMENT_FILE")"
run_timed python3 -c 'import json,os,sys; json.dump({"project":sys.argv[1],"directory":os.path.join(sys.argv[1],"dist")},open(sys.argv[2],"w"),indent=2); print()' "$PROJECT_DIR" "$DEPLOYMENT_FILE"

if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "PORT must be a valid TCP port, got: $PORT" >&2
  exit 1
fi

# Foreground server: the controller owns the process and keeps it alive.
run_timed python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$PROJECT_DIR/dist"
