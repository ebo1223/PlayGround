#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
METADATA_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

run_timed() {
  /usr/bin/time -p "$@"
}

cd "$PROJECT_DIR"
run_timed test -f index.html
run_timed mkdir -p "$BUILD_DIR"

# This project is dependency-free static HTML/CSS/JS. Copying these source assets
# is its build step; no package installation is needed without a package.json.
if [[ -f package.json ]]; then
  run_timed npm install --no-audit --no-fund
  if run_timed node -e "const p=require('./package.json'); process.exit(p.scripts?.build ? 0 : 1)"; then
    run_timed npm run build
  fi
  if [[ ! -f "$BUILD_DIR/index.html" ]]; then
    run_timed cp -- index.html style.css game.js "$BUILD_DIR/"
  fi
else
  run_timed cp -- index.html style.css game.js "$BUILD_DIR/"
fi

run_timed mkdir -p "$METADATA_DIR"
run_timed node -e 'const fs=require("node:fs"); const [file, project, directory]=process.argv.slice(1); fs.writeFileSync(file, JSON.stringify({project, directory})+"\n")' \
  "$METADATA_DIR/deployment-output.json" "$PROJECT_DIR" "$BUILD_DIR"
run_timed test -f "$BUILD_DIR/index.html"
run_timed python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
