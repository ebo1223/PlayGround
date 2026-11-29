#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${RUNTIME_DIR:?RUNTIME_DIR is required}"
: "${CAPTURE_URL:?CAPTURE_URL is required}"
: "${CAPTURE_DIR:?CAPTURE_DIR is required}"

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed node -e 'const fs=require("node:fs");const path=require("node:path");const project=path.resolve(process.argv[1]);const output=path.resolve(process.argv[2]);if(output===project||output.startsWith(project+path.sep))throw Error("Capture evidence must be outside the project source directory");fs.mkdirSync(output,{recursive:true})' "$PROJECT_DIR" "$CAPTURE_DIR"
CAPTURE_STRICT=1 run_timed node "$RUNTIME_DIR/scripts/default-capture.mjs"
