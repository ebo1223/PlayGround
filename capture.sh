#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR for screenshots outside the source tree}"

# The runtime capture helper owns and closes its Chromium instance, waits for
# fonts and visible page content, and assigns exit 75 to transient browser/network failures.
export CAPTURE_STRICT=1
/usr/bin/time -p node "${RUNTIME_DIR:?RUNTIME_DIR is required}/scripts/default-capture.mjs"
