#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"

run() { /usr/bin/time -p "$@"; }

if [[ ! "$CAPTURE_URL" =~ ^https?:// ]]; then
  echo 'CAPTURE_URL must be an absolute HTTP(S) URL.' >&2
  exit 1
fi
if [[ ! -f "$RUNTIME_DIR/scripts/default-capture.mjs" ]]; then
  echo "Capture runtime is unavailable: $RUNTIME_DIR/scripts/default-capture.mjs" >&2
  exit 75
fi
platform="$(run uname -s)"
if [[ ! -f "$HOME/.local/share/omgithub-playwright/linux.json" && "$platform" == Linux ]]; then
  echo 'Configured headed-browser runtime is unavailable.' >&2
  exit 75
fi

run mkdir -p "$CAPTURE_DIR"
export CAPTURE_URL CAPTURE_DIR
export CAPTURE_STRICT="${CAPTURE_STRICT:-1}"
export CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-main}"

# The runtime opens and closes its own browser and writes both viewport captures.
run node "$RUNTIME_DIR/scripts/default-capture.mjs"
run test -s "$CAPTURE_DIR/final-desktop.png"
run test -s "$CAPTURE_DIR/final-mobile.png"
