#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo "PORT must be between 1 and 65535." >&2; exit 1; }

# A package-based project gets its normal install/build; this project is a self-contained static build.
if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    /usr/bin/time -p npm ci --no-audit --no-fund
  else
    /usr/bin/time -p npm install --no-audit --no-fund
  fi
  if /usr/bin/time -p node -e 'process.exit(require("./package.json").scripts?.build ? 0 : 1)'; then
    /usr/bin/time -p npm run build
  fi
fi

STATIC_DIR="$PROJECT_DIR/dist"
/usr/bin/time -p test -s "$STATIC_DIR/index.html"
STATIC_DIR="$(/usr/bin/time -p realpath "$STATIC_DIR")"
/usr/bin/time -p mkdir -p /home/runner/work/_temp/omgithub-web
/usr/bin/time -p node -e 'const fs=require("node:fs");const path=process.argv[1];fs.writeFileSync(path,JSON.stringify({project:process.argv[2],directory:process.argv[3]},null,2)+"\n")' \
  /home/runner/work/_temp/omgithub-web/deployment-output.json "$PROJECT_DIR" "$STATIC_DIR"

export PORT
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$STATIC_DIR"
