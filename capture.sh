#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:-}"
CAPTURE_DIR="${CAPTURE_DIR:-}"

run_timed() {
  /usr/bin/time -p "$@"
}

if [[ -z "$CAPTURE_URL" || -z "$CAPTURE_DIR" ]]; then
  echo "Set CAPTURE_URL and CAPTURE_DIR." >&2
  exit 1
fi
if [[ ! "$CAPTURE_URL" =~ ^https?:// ]]; then
  echo "CAPTURE_URL must be an absolute HTTP(S) URL." >&2
  exit 1
fi

cd "$PROJECT_DIR"
run_timed mkdir -p "$CAPTURE_DIR"

# Runtime capture owns a fresh browser, waits for app UI and fonts, captures
# desktop/mobile PNGs, and closes that browser without stopping the app.
export CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-#app .topbar}"
export CAPTURE_START_SELECTOR="${CAPTURE_START_SELECTOR:-#start}"
export CAPTURE_AUTO_START=true
export CAPTURE_STRICT=1
run_timed node "${RUNTIME_DIR:?}/scripts/default-capture.mjs"
