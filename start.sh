#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
PROJECT_DIR="$(pwd)"
PORT="${PORT:-3000}"
METADATA_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
DIST_DIR="$PROJECT_DIR/dist"

/usr/bin/time -p test -f public/index.html

mkdir -p "$DIST_DIR"
/usr/bin/time -p rm -rf "$DIST_DIR"
/usr/bin/time -p mkdir -p "$DIST_DIR"
/usr/bin/time -p cp -a public/. "$DIST_DIR"/

mkdir -p "$METADATA_DIR"
/usr/bin/time -p python3 - <<PY
import json
from pathlib import Path
metadata = {
    "project": "$PROJECT_DIR",
    "directory": "$DIST_DIR",
}
Path("$METADATA_DIR/deployment-output.json").write_text(json.dumps(metadata), encoding="utf-8")
PY

printf 'Built static directory: %s\nServing on port %s\n' "$DIST_DIR" "$PORT"
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$DIST_DIR"
