#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"
mkdir -p "$CAPTURE_DIR"

printf '[Capture desktop and mobile views]\n'
/usr/bin/time -p node "$PROJECT_DIR/capture-runner.mjs"
