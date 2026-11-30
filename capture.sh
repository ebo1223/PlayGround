#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR for capture evidence.}"
: "${RUNTIME_DIR:?RUNTIME_DIR must point to the worker runtime scripts.}"

run() { /usr/bin/time -p "$@"; }
CAPTURE_SCRIPT="$RUNTIME_DIR/scripts/default-capture.mjs"
run test -f "$CAPTURE_SCRIPT" || { echo "Missing capture runner: $CAPTURE_SCRIPT" >&2; exit 1; }
run mkdir -p "$CAPTURE_DIR"
export CAPTURE_STRICT=1
export CAPTURE_READY_SELECTOR='#game-root'
echo "Capturing exact URL $CAPTURE_URL into $CAPTURE_DIR"
run node "$CAPTURE_SCRIPT"
