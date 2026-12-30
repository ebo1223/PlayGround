#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
CAPTURE_SCRIPT="$RUNTIME_DIR/scripts/default-capture.mjs"

run() { /usr/bin/time -p "$@"; }
cd "$PROJECT_DIR"
[[ -f "$CAPTURE_SCRIPT" ]] || { echo "Capture runtime not found: $CAPTURE_SCRIPT" >&2; exit 1; }
run mkdir -p "$CAPTURE_DIR"
# The runtime opens CAPTURE_URL verbatim in its configured browser, waits for body/fonts,
# writes desktop and mobile PNGs, and closes the browser it launched before exiting.
CAPTURE_STRICT=1 CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-#app}" run node "$CAPTURE_SCRIPT"
