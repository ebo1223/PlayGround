#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR outside the project source directory}"
RUNTIME_DIR="${RUNTIME_DIR:?Set RUNTIME_DIR to the worker runtime directory}"
CAPTURE_SCRIPT="$PROJECT_DIR/.omgithub/scripts/default-capture.mjs"

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed test -f "$CAPTURE_SCRIPT"
run_timed node -e 'const {resolve,relative}=require("node:path"); const p=relative(resolve(process.argv[1]),resolve(process.argv[2])); if (!p || (!p.startsWith("..") && !require("node:path").isAbsolute(p))) process.exit(1)' "$PROJECT_DIR" "$CAPTURE_DIR"
run_timed mkdir -p "$CAPTURE_DIR"

# The shared capture runner owns and closes its Chromium instance in a finally block.
export CAPTURE_STRICT=1
export CAPTURE_READY_SELECTOR='.panel.visible'
if run_timed node "$CAPTURE_SCRIPT"; then
  :
else
  status=$?
  exit "$status"
fi

run_timed node -e 'const fs=require("node:fs"); for (const name of ["final-desktop.png","final-mobile.png"]) { const p=require("node:path").join(process.argv[1],name); const b=fs.readFileSync(p); if (b.length<100 || b.toString("hex",0,8)!=="89504e470d0a1a0a" || b.readUInt32BE(16)<1 || b.readUInt32BE(20)<1) throw new Error("Invalid or empty screenshot: "+p); console.log(`${name}: ${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`); }' "$CAPTURE_DIR"
