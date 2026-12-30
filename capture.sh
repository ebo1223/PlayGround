#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to an output directory}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"

run_timed() { /usr/bin/time -p "$@"; }
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*) echo 'CAPTURE_DIR must be outside the project source.' >&2; exit 1 ;;
esac
[[ -x "$HOME/.local/share/omgithub-playwright/node_modules/.bin/playwright-cli" || -x "$HOME/.local/share/omgithub-playwright/playwright-cli" ]] || {
  echo 'Playwright capture browser tooling is not installed.' >&2
  exit 75
}
run_timed mkdir -p "$CAPTURE_DIR"
export CAPTURE_URL CAPTURE_DIR CAPTURE_READY_SELECTOR='canvas#c' CAPTURE_STRICT=1
run_timed node "$RUNTIME_DIR/scripts/default-capture.mjs"
[[ -s "$CAPTURE_DIR/final-desktop.png" && -s "$CAPTURE_DIR/final-mobile.png" ]] || {
  echo 'Capture completed without both expected screenshots.' >&2
  exit 1
}
