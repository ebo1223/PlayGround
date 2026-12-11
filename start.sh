#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
OUTPUT_DIR="$PROJECT_DIR/dist"
METADATA_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

run() {
  /usr/bin/time -p "$@"
}

# Build an existing package project when present. Dependencies and generated output
# remain inside PROJECT_DIR; the worker directory is reserved for metadata.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ ! -d "$PROJECT_DIR/node_modules" ]]; then
    if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
      run npm ci --no-audit --no-fund
    else
      run npm install --no-audit --no-fund
    fi
  fi
  if run node -e "const p=require('./package.json'); process.exit(p.scripts?.build ? 0 : 1)"; then
    run npm run build
  elif [[ -f "$PROJECT_DIR/index.html" ]]; then
    run mkdir -p "$OUTPUT_DIR"
    run cp -a "$PROJECT_DIR/index.html" "$OUTPUT_DIR/index.html"
  else
    echo 'package.json must define a build script or provide index.html.' >&2
    exit 1
  fi
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  run mkdir -p "$OUTPUT_DIR"
  run cp -a "$PROJECT_DIR/index.html" "$OUTPUT_DIR/index.html"
else
  # This repository has no source project yet. Generate a self-contained playable
  # static fallback in dist so the saved project can start and be previewed.
  run mkdir -p "$OUTPUT_DIR"
  run tee "$OUTPUT_DIR/index.html" >/dev/null <<'HTML'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#101510"><title>The Ancient Key</title>
<style>
:root{color-scheme:dark;--ink:#e7dfc9;--muted:#9c9b82;--gold:#e4bd70;--line:#ffffff20}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 50% 30%,#273329 0,#121914 48%,#0a0e0b 100%);color:var(--ink);font:16px/1.5 Georgia,serif}button{font:inherit;color:inherit}.shell{min-height:100vh;display:grid;place-items:center;padding:30px}.game{width:min(980px,100%);border:1px solid #d5bd7840;background:linear-gradient(145deg,#17211bdd,#101611f5);box-shadow:0 24px 100px #0009;border-radius:4px;overflow:hidden}.top{padding:18px 26px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:12px}.brand{letter-spacing:.22em;text-transform:uppercase;font:600 11px/1.4 system-ui,sans-serif;color:var(--gold)}.chapter{font:11px system-ui,sans-serif;color:var(--muted);letter-spacing:.13em;text-transform:uppercase}.layout{display:grid;grid-template-columns:1.45fr .8fr;min-height:550px}.scene{position:relative;display:flex;align-items:flex-end;min-height:550px;padding:38px;background:linear-gradient(180deg,#07100d20 25%,#09100df2),radial-gradient(ellipse at 50% 37%,#b28e4b31,transparent 30%),linear-gradient(145deg,#344333,#1a2923 60%,#111813);overflow:hidden}.scene:before{content:"";position:absolute;inset:9% 23% 23%;border:5px solid #8e754a66;border-bottom:0;border-radius:48% 48% 0 0;box-shadow:inset 0 0 70px #080d0a,0 0 65px #dfb9671c}.scene:after{content:"✧";position:absolute;left:50%;top:29%;transform:translate(-50%,-50%);font-size:96px;color:#edce83;opacity:.76;text-shadow:0 0 36px #f4d28a}.scene-copy{position:relative;z-index:1;max-width:580px}.eyebrow{font:11px system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:var(--gold)}h1{font-size:clamp(38px,6vw,65px);font-weight:400;line-height:1.04;margin:12px 0 18px;letter-spacing:-.03em}.desc{max-width:520px;color:#d0cbb8;font-size:17px}.side{padding:28px 25px;border-left:1px solid var(--line);display:flex;flex-direction:column}.side h2{font-size:19px;font-weight:400;margin:4px 0 14px}.rule{height:1px;background:var(--line);margin:18px 0}.objective{color:var(--muted);font:12px/1.6 system-ui,sans-serif}.objective b{display:block;color:var(--gold);font-size:10px;letter-spacing:.15em;text-transform:uppercase;margin-bottom:5px}.choices{display:grid;gap:9px;margin-top:auto}.choice{cursor:pointer;text-align:left;background:#ffffff08;border:1px solid #ffffff20;border-radius:2px;padding:12px 13px;transition:.18s}.choice:hover,.choice:focus-visible{outline:none;border-color:#e4bd7088;background:#e4bd7012;transform:translateY(-1px)}.choice small{display:block;color:var(--muted);font:11px system-ui,sans-serif;margin-top:3px}.status{min-height:42px;color:var(--gold);font-size:13px;margin:12px 0}.bottom{border-top:1px solid var(--line);padding:12px 25px;display:flex;justify-content:space-between;color:#8f927d;font:10px system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase}.start{position:fixed;inset:0;z-index:5;display:grid;place-items:center;background:#090e0bdd;backdrop-filter:blur(8px);transition:opacity .5s}.start.hidden{opacity:0;pointer-events:none}.start-card{text-align:center;padding:42px 32px;max-width:520px}.sigil{color:var(--gold);font-size:52px}.start h2{font-weight:400;font-size:clamp(34px,6vw,56px);margin:5px 0 10px}.start p{color:#aaa994}.start button{margin-top:22px;border:1px solid #d9b96688;background:#d9b96612;padding:13px 28px;letter-spacing:.17em;text-transform:uppercase;font:12px system-ui,sans-serif;cursor:pointer}.start button:hover{background:#d9b9662a}
@media(max-width:700px){.shell{padding:10px}.top{padding:15px 17px}.layout{grid-template-columns:1fr}.scene{min-height:370px;padding:25px}.scene:before{inset:9% 20% 28%}.scene:after{top:29%;font-size:72px}.side{border-left:0;border-top:1px solid var(--line);padding:20px;min-height:380px}.bottom{padding:11px 16px}.desc{font-size:15px}}
</style>
</head>
<body>
<main class="shell"><section class="game" aria-label="The Ancient Key adventure">
<header class="top"><div class="brand">✧ The Ancient Key</div><div class="chapter" id="chapter">The sunken archive · 01</div></header>
<div class="layout"><section class="scene"><div class="scene-copy"><div class="eyebrow" id="eyebrow">Beneath the forgotten city</div><h1 id="title">The Door<br>That Remembers</h1><p class="desc" id="desc">Rain has been falling for three days. Below the old city, a door of black stone waits in the dark—with a keyhole shaped like a star.</p></div></section>
<aside class="side"><div><div class="eyebrow">Your journal</div><h2 id="journal-title">A quiet threshold</h2><p class="objective"><b>Current clue</b><span id="clue">A thin line of gold shines beneath the sealed door.</span></p><div class="rule"></div><p class="objective"><b>Found</b><span id="inventory">Nothing yet</span></p></div><div class="status" id="status" aria-live="polite">The stone is cold beneath your hand.</div><div class="choices" id="choices"><button class="choice" data-action="listen">Listen at the door<small>Something stirs on the other side.</small></button><button class="choice" data-action="rubbing">Take a rubbing of the inscription<small>Letters emerge in the lantern light.</small></button><button class="choice" data-action="search">Search the broken altar<small>Dust gathers in the carved grooves.</small></button></div></aside></div>
<footer class="bottom"><span>Field notes · 1897</span><span id="progress">The archive is sealed</span></footer>
</section></main>
<div class="start" id="start"><div class="start-card"><div class="sigil">✧</div><div class="eyebrow">A short mystery adventure</div><h2>The Ancient Key</h2><p>Some doors do not open to the right key.<br>They open to the right question.</p><button id="start-button">Begin the descent</button></div></div>
<script>
const start=document.querySelector('#start'),status=document.querySelector('#status'),inventory=document.querySelector('#inventory'),clue=document.querySelector('#clue'),choices=document.querySelector('#choices');let hasMark=false,hasKey=false,doorOpen=false;
document.querySelector('#start-button').addEventListener('click',()=>{start.classList.add('hidden');status.textContent='Your lantern wakes. The dark is listening.'});
choices.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const action=b.dataset.action;if(action==='listen'){status.textContent='Three slow knocks answer from within. Then a whisper: “Remember the name.”';clue.textContent='Three knocks. A voice asks you to remember a name.'}else if(action==='rubbing'){if(!hasMark){hasMark=true;inventory.textContent='A charcoal rubbing · “MARA”';status.textContent='The inscription reads MARA. A name, not a command.';clue.textContent='The door asks for a name. The rubbing says MARA.'}else status.textContent='The letters are still there: MARA.'}else if(action==='search'){if(!hasKey){hasKey=true;inventory.textContent=hasMark?'A small brass key · charcoal rubbing “MARA”':'A small brass key';status.textContent='Under the altar: a tiny brass key, worn smooth by a hundred hands.'}else if(!hasMark){status.textContent='Only dust remains beneath the altar.'}else{doorOpen=true;document.querySelector('#chapter').textContent='The inner chamber · 02';document.querySelector('#eyebrow').textContent='The archive remembers';document.querySelector('#title').innerHTML='A Name<br>Kept Safe';document.querySelector('#desc').textContent='The key turns only after you speak her name. Beyond the door, a single letter rests beneath a glass dome.';document.querySelector('#journal-title').textContent='Mara’s last letter';clue.textContent='“If you found this, then someone remembered me.”';document.querySelector('#progress').textContent='The archive is open';status.textContent='The lock sighs. The old door opens at last.';choices.innerHTML='<button class="choice" data-action="letter">Read the letter<small>It was meant for whoever came looking.</small></button><button class="choice" data-action="leave">Close the journal<small>Some stories can rest now.</small></button>'}}else if(action==='letter'){document.querySelector('#desc').textContent='“I was never waiting for rescue. Only to be remembered. Thank you for bringing my name back into the light.”';status.textContent='The ink is still dark. Someone wanted this to be found.';document.querySelector('#progress').textContent='Mara is remembered'}else if(action==='leave'){status.textContent='You leave the lantern burning for the next traveler.'}});
</script></body></html>
HTML
fi

if [[ ! -f "$OUTPUT_DIR/index.html" ]]; then
  echo "Build output is missing $OUTPUT_DIR/index.html" >&2
  exit 1
fi

run mkdir -p "$METADATA_DIR"
run node -e 'const fs=require("node:fs");fs.writeFileSync(process.argv[1],JSON.stringify({project:process.argv[2],directory:process.argv[3]}))' "$METADATA_DIR/deployment-output.json" "$PROJECT_DIR" "$OUTPUT_DIR"

# Serve the built static directory in the foreground; the controller owns the
# tmux session and can reuse it whenever this port is already healthy.
/usr/bin/time -p node --input-type=module <<'NODE'
import { createServer } from 'node:http'
import { readFileSync, statSync } from 'node:fs'
import { resolve, join, extname } from 'node:path'
const root = resolve(process.cwd(), 'dist')
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon' }
const server = createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    let file = resolve(root, `.${pathname}`)
    if (file !== root && !file.startsWith(`${root}/`)) { res.writeHead(403); res.end('Forbidden'); return }
    try { if (statSync(file).isDirectory()) file = join(file, 'index.html') }
    catch { if (!extname(file)) file = join(root, 'index.html') }
    const body = readFileSync(file)
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' })
    res.end(body)
  } catch { res.writeHead(404); res.end('Not found') }
})
server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log(`Serving ${root} on port ${process.env.PORT || 3000}`))
NODE
