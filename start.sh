#!/usr/bin/env bash
set -euo pipefail

SCRIPT_PATH="$(/usr/bin/time -p realpath -e -- "${BASH_SOURCE[0]}")"
PROJECT_DIR="${SCRIPT_PATH%/*}"
BUILD_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "PORT must be an integer from 1 to 65535 (got: $PORT)." >&2
  exit 1
fi

/usr/bin/time -p mkdir -p "$BUILD_DIR" "$WEB_DIR"
# This static app declares no runtime or build dependencies; assembling dist is its build step.
/usr/bin/time -p cp "$PROJECT_DIR/index.html" "$PROJECT_DIR/styles.css" "$PROJECT_DIR/game.js" "$PROJECT_DIR/favicon.svg" "$BUILD_DIR/"
/usr/bin/time -p test -s "$BUILD_DIR/index.html"
/usr/bin/time -p printf '{"project":"%s","directory":"%s"}\n' "$PROJECT_DIR" "$BUILD_DIR" > "$WEB_DIR/deployment-output.json"
echo "Serving static build from $BUILD_DIR on port $PORT."
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
