#!/usr/bin/env bash
set -euo pipefail

SCRIPT_PATH="$(/usr/bin/time -p realpath -e -- "${BASH_SOURCE[0]}")"
PROJECT_DIR="${SCRIPT_PATH%/*}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
PLAYWRIGHT_DIR="${HOME:?}/.local/share/omgithub-playwright"
CAPTURE_URL="${CAPTURE_URL:-}"
CAPTURE_DIR="${CAPTURE_DIR:-}"

if [[ -z "$CAPTURE_URL" || -z "$CAPTURE_DIR" ]]; then
  echo "Set CAPTURE_URL and CAPTURE_DIR." >&2
  exit 1
fi
if [[ "$CAPTURE_URL" != http://* && "$CAPTURE_URL" != https://* ]]; then
  echo "CAPTURE_URL must be an absolute HTTP(S) URL." >&2
  exit 1
fi

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
CAPTURE_DIR="$(/usr/bin/time -p realpath -m -- "$CAPTURE_DIR")"
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*)
    echo "CAPTURE_DIR must be outside the project source tree." >&2
    exit 1
    ;;
esac

# Missing browser/runtime files are infrastructure failures and can be retried.
if [[ ! -r "$RUNTIME_DIR/scripts/default-capture.mjs" || ! -r "$PLAYWRIGHT_DIR/linux.json" ]]; then
  echo "The configured Playwright capture runtime is unavailable." >&2
  exit 75
fi

# The runtime capture owns and closes its browser; strict mode makes page errors,
# failed same-origin assets, and screenshot failures a non-zero defect result.
/usr/bin/time -p env \
  RUNTIME_DIR="$RUNTIME_DIR" \
  CAPTURE_URL="$CAPTURE_URL" \
  CAPTURE_DIR="$CAPTURE_DIR" \
  CAPTURE_READY_SELECTOR='#game' \
  CAPTURE_STRICT=1 \
  node "$RUNTIME_DIR/scripts/default-capture.mjs"
