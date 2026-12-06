#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:-}"
CAPTURE_DIR="${CAPTURE_DIR:-}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
run() { /usr/bin/time -p "$@"; }

if [[ -z "$CAPTURE_URL" || -z "$CAPTURE_DIR" ]]; then
  echo 'Set CAPTURE_URL and CAPTURE_DIR.' >&2
  exit 1
fi
if ! node -e 'const u=new URL(process.argv[1]); if (!/^https?:$/.test(u.protocol)) process.exit(1)' "$CAPTURE_URL"; then
  echo "CAPTURE_URL must be an absolute HTTP(S) URL: $CAPTURE_URL" >&2
  exit 1
fi

run mkdir -p "$CAPTURE_DIR"
CAPTURE_DIR="$(cd "$CAPTURE_DIR" && pwd)"
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*) echo 'CAPTURE_DIR must be outside the project source tree.' >&2; exit 1 ;;
esac

CAPTURE_RUNNER="$RUNTIME_DIR/scripts/default-capture.mjs"
if [[ ! -f "$CAPTURE_RUNNER" ]]; then
  echo "Capture runner is unavailable: $CAPTURE_RUNNER" >&2
  exit 75
fi

export CAPTURE_URL CAPTURE_DIR
export CAPTURE_STRICT=1
run node "$CAPTURE_RUNNER"
