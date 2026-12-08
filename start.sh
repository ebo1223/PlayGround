#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PORT="${PORT:-3000}"
DEPLOYMENT_FILE="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}/deployment-output.json"

run_timed() {
  /usr/bin/time -p "$@"
}

[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo "PORT must be between 1 and 65535." >&2; exit 1; }
cd "$PROJECT_DIR"

if [[ -f package.json ]]; then
  if [[ -f package-lock.json || -f npm-shrinkwrap.json ]]; then
    run_timed npm ci --no-audit --no-fund
  else
    run_timed npm install --no-audit --no-fund
  fi
  HAS_BUILD="$(run_timed node -e 'const p=require("./package.json"); process.stdout.write(p.scripts?.build ? "yes" : "no")')"
  if [[ "$HAS_BUILD" == yes ]]; then
    run_timed npm run build
  fi
fi

if [[ -f "$PROJECT_DIR/dist/index.html" ]]; then
  STATIC_DIR="$PROJECT_DIR/dist"
elif [[ -f "$PROJECT_DIR/build/index.html" ]]; then
  STATIC_DIR="$PROJECT_DIR/build"
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  STATIC_DIR="$PROJECT_DIR"
else
  echo "No built static index.html found under $PROJECT_DIR (expected dist/, build/, or project root)." >&2
  exit 1
fi

case "$STATIC_DIR/" in
  "$PROJECT_DIR/"*) ;;
  *) echo "Static output must stay inside PROJECT_DIR: $STATIC_DIR" >&2; exit 1 ;;
esac
STATIC_DIR="$(run_timed realpath "$STATIC_DIR")"
run_timed test -f "$STATIC_DIR/index.html"
run_timed mkdir -p "$(dirname -- "$DEPLOYMENT_FILE")"
run_timed node -e 'const fs=require("node:fs"); const path=require("node:path"); const project=process.argv[1], directory=process.argv[2], output=process.argv[3]; fs.writeFileSync(output, JSON.stringify({project,directory:path.resolve(directory)}));' "$PROJECT_DIR" "$STATIC_DIR" "$DEPLOYMENT_FILE"

export PORT STATIC_DIR
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$STATIC_DIR"
