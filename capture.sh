#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory outside the project.}"
export CAPTURE_URL CAPTURE_DIR RUNTIME_DIR

run_timed() {
  /usr/bin/time -p "$@"
}

case "$CAPTURE_URL" in
  http://*|https://*) ;;
  *) echo "CAPTURE_URL must be an absolute HTTP(S) URL." >&2; exit 1 ;;
esac
case "$CAPTURE_DIR" in
  /*) ;;
  *) echo "CAPTURE_DIR must be an absolute path." >&2; exit 1 ;;
esac
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*) echo "Capture evidence must be outside the project directory." >&2; exit 1 ;;
esac
run_timed test -f "$RUNTIME_DIR/scripts/default-capture.mjs"
run_timed mkdir -p "$CAPTURE_DIR"

# The runtime capture opens the exact URL at desktop and mobile sizes, waits for
# fonts/rendering, saves final-desktop.png and final-mobile.png, and closes its browser.
export CAPTURE_STRICT=1
run_timed node "$RUNTIME_DIR/scripts/default-capture.mjs"
