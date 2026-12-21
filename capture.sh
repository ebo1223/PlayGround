#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"

run_timed() {
  local label="$1"
  shift
  printf '\n[%s]\n' "$label"
  /usr/bin/time -p "$@"
}

run_timed 'Prepare capture output directory' mkdir -p "$CAPTURE_DIR"

RUNTIME_CAPTURE="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}/scripts/default-capture.mjs"
if [[ ! -f "$RUNTIME_CAPTURE" ]]; then
  echo "Capture infrastructure missing: $RUNTIME_CAPTURE" >&2
  exit 75
fi

printf '\n[Capture desktop and mobile views]\n'
set +e
/usr/bin/time -p env \
  CAPTURE_URL="$CAPTURE_URL" \
  CAPTURE_DIR="$CAPTURE_DIR" \
  CAPTURE_AUTO_START="${CAPTURE_AUTO_START:-true}" \
  CAPTURE_STRICT="${CAPTURE_STRICT:-1}" \
  node "$RUNTIME_CAPTURE"
status=$?
set -e

if [[ $status -ne 0 ]]; then
  if [[ $status -eq 75 ]]; then
    exit 75
  fi
  exit 1
fi

for image in final-desktop.png final-mobile.png; do
  if [[ ! -s "$CAPTURE_DIR/$image" ]]; then
    echo "Rendering defect: missing $image" >&2
    exit 1
  fi
done

printf '\n[Capture completed]\n'
printf 'Desktop: %s/final-desktop.png\n' "$CAPTURE_DIR"
printf 'Mobile: %s/final-mobile.png\n' "$CAPTURE_DIR"
