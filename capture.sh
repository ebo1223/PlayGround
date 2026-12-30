#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory outside the project}"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
export CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-canvas}"
/usr/bin/time -p node "$(dirname "${BASH_SOURCE[0]}")/capture-runner.mjs"
