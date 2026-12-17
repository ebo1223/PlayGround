#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
STATIC_DIR="${STATIC_DIR:-$PROJECT_DIR/dist}"
WEB_META_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
export PROJECT_DIR STATIC_DIR WEB_META_DIR

run_timed() {
  /usr/bin/time -p "$@"
}

[[ "$PORT" =~ ^[0-9]+$ ]] || { echo "PORT must be a number (got '$PORT')." >&2; exit 1; }
(( PORT >= 1 && PORT <= 65535 )) || { echo "PORT must be between 1 and 65535." >&2; exit 1; }

run_timed mkdir -p "$STATIC_DIR"

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run_timed npm ci --no-audit --no-fund
  else
    run_timed npm install --no-audit --no-fund
  fi
  HAS_BUILD="$(run_timed node -e "const p=require('./package.json'); process.stdout.write(p.scripts?.build ? 'yes' : 'no')")"
  if [[ "$HAS_BUILD" == yes ]]; then
    run_timed npm run build
  elif [[ -f "$PROJECT_DIR/index.html" ]]; then
    run_timed cp "$PROJECT_DIR/index.html" "$STATIC_DIR/index.html"
  else
    echo "package.json has no build script and no root index.html." >&2
    exit 1
  fi
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  run_timed cp "$PROJECT_DIR/index.html" "$STATIC_DIR/index.html"
else
  echo "No app source or package project found; creating a minimal static Drift City readiness page in dist/." >&2
  run_timed cat > "$STATIC_DIR/index.html" <<'HTML'
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#080b13">
  <title>Drift City</title>
  <style>
    *{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#f5f7fb;background:#080b13}body{min-height:100vh;overflow:hidden;background:radial-gradient(ellipse at 76% 18%,#252448 0,transparent 42%),linear-gradient(155deg,#101726 0%,#080b13 64%)}main{min-height:100vh;display:grid;grid-template-rows:auto 1fr auto;padding:30px clamp(22px,6vw,88px);position:relative;isolation:isolate}main:before{content:"";position:absolute;z-index:-1;inset:30% -10% -30%;opacity:.72;background:repeating-linear-gradient(169deg,transparent 0 42px,#151c2d 43px 46px,transparent 47px 88px);transform:perspective(500px) rotateX(38deg);mask-image:linear-gradient(transparent,#000 24%,#000 82%,transparent)}header,footer{display:flex;align-items:center;justify-content:space-between;gap:18px}header{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#9da6b8}.brand{font-weight:800;color:#f7f8ff}.brand span{color:#ff526c}.status{border:1px solid #293247;border-radius:99px;padding:9px 13px;color:#b6c0d0;letter-spacing:.1em}.status i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#79e0b5;margin-right:8px;box-shadow:0 0 14px #79e0b5}.hero{align-self:center;max-width:760px;padding:70px 0}.eyebrow{font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#ff6a7e;font-weight:700}.eyebrow:before{content:"";display:inline-block;width:26px;height:1px;background:#ff6a7e;vertical-align:middle;margin-right:11px}h1{font-size:clamp(64px,12vw,148px);line-height:.82;letter-spacing:-.085em;margin:28px 0 25px;font-weight:900}h1 span{display:block;color:transparent;-webkit-text-stroke:1px #8792a7}.copy{color:#aab3c2;line-height:1.75;font-size:clamp(15px,1.7vw,18px);max-width:500px}.build-card{margin-top:34px;display:inline-flex;align-items:center;gap:12px;padding:14px 18px;border:1px solid #3c465d;background:#121927;border-radius:8px;color:#e8ebf3;font-size:13px;letter-spacing:.04em}.build-card b{color:#82e2bb;font-size:11px;letter-spacing:.12em;text-transform:uppercase}footer{font-size:11px;color:#677286;letter-spacing:.14em;text-transform:uppercase}.signal{display:flex;gap:6px;align-items:end;height:19px}.signal span{width:3px;background:#fa526a;border-radius:3px 3px 0 0}.signal span:nth-child(1){height:8px}.signal span:nth-child(2){height:13px}.signal span:nth-child(3){height:18px}@media(max-width:600px){main{padding:22px}.status{font-size:9px;padding:8px 10px}.hero{padding:42px 0}h1{font-size:clamp(61px,19vw,90px);margin-top:24px}.copy{font-size:15px}.build-card{font-size:11px;padding:13px}.foot-note{max-width:180px;line-height:1.5}}
  </style>
</head>
<body>
  <main>
    <header><div class="brand">DRIFT<span>/</span>CITY</div><div class="status"><i></i>BUILD ONLINE</div></header>
    <section class="hero" aria-labelledby="title">
      <div class="eyebrow">Night shift // 01</div>
      <h1 id="title">OWN THE<br><span>NIGHT.</span></h1>
      <p class="copy">The city is yours after dark. Drift City static preview is online and ready for the game build.</p>
      <div class="build-card"><span class="signal" aria-hidden="true"><span></span><span></span><span></span></span><b>Systems ready</b><span>Preview server is live</span></div>
    </section>
    <footer><span class="foot-note">Neon streets · midnight runs · no limits</span><span>DRIFT CITY &nbsp; / &nbsp; 2026</span></footer>
  </main>
</body>
</html>
HTML
fi

if [[ ! -s "$STATIC_DIR/index.html" ]]; then
  echo "Build output missing $STATIC_DIR/index.html." >&2
  exit 1
fi

run_timed mkdir -p "$WEB_META_DIR"
run_timed node --input-type=module -e 'import { resolve, relative, isAbsolute } from "node:path"; import { mkdirSync, writeFileSync } from "node:fs"; const project = resolve(process.env.PROJECT_DIR); const directory = resolve(process.env.STATIC_DIR); const rel = relative(project, directory); if (!isAbsolute(project) || rel === ".." || rel.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) || isAbsolute(rel)) throw new Error("Static build directory must be inside PROJECT_DIR"); mkdirSync(process.env.WEB_META_DIR, { recursive: true }); writeFileSync(resolve(process.env.WEB_META_DIR, "deployment-output.json"), JSON.stringify({ project, directory }));'

echo "Serving $STATIC_DIR on 0.0.0.0:$PORT"
run_timed python3 -m http.server "$PORT" --directory "$STATIC_DIR" --bind 0.0.0.0
