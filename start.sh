#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
BUILD_DIR="${BUILD_DIR:-$PROJECT_DIR/dist}"
export PROJECT_DIR PORT OPENCODE_WEB_DIR BUILD_DIR

run() { /usr/bin/time -p "$@"; }

case "$BUILD_DIR" in
  "$PROJECT_DIR"/*) ;;
  *) echo "BUILD_DIR must be inside PROJECT_DIR ($PROJECT_DIR)." >&2; exit 1 ;;
esac

run mkdir -p "$OPENCODE_WEB_DIR" "$BUILD_DIR"

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run npm ci --no-audit --no-fund
  else
    run npm install --no-audit --no-fund
  fi
  if run node -e 'process.exit(require(process.argv[1]).scripts?.build ? 0 : 1)' "$PROJECT_DIR/package.json"; then
    run npm run build
  elif [[ -f "$PROJECT_DIR/index.html" ]]; then
    run cp -R "$PROJECT_DIR/index.html" "$BUILD_DIR/index.html"
    [[ ! -d "$PROJECT_DIR/assets" ]] || run cp -R "$PROJECT_DIR/assets" "$BUILD_DIR/assets"
  else
    echo 'package.json must define a build script or provide index.html.' >&2
    exit 1
  fi
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  run cp "$PROJECT_DIR/index.html" "$BUILD_DIR/index.html"
  for asset_dir in assets; do
    [[ ! -d "$PROJECT_DIR/$asset_dir" ]] || run cp -R "$PROJECT_DIR/$asset_dir" "$BUILD_DIR/$asset_dir"
  done
elif [[ ! -f "$BUILD_DIR/index.html" ]]; then
  # The starter repository can be empty; provide a self-contained playable build
  # without placing source or generated output outside the project directory.
  run cat > "$BUILD_DIR/index.html" <<'HTML'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#090d18"><title>The Secret Portal</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap');
:root{color-scheme:dark;--ink:#f4f0e9;--muted:#a6a7b3;--gold:#e4c47d;--teal:#7fe4cf;--panel:rgba(13,19,32,.78)}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#090d18;color:var(--ink);font-family:'DM Sans',sans-serif;overflow-x:hidden}.scene{position:relative;min-height:100vh;isolation:isolate;overflow:hidden;background:radial-gradient(ellipse at 56% 49%,rgba(58,78,101,.38),transparent 38%),linear-gradient(180deg,#101728 0%,#111824 48%,#171923 100%)}.stars,.stars:before,.stars:after{position:absolute;inset:0;content:"";background-image:radial-gradient(1px 1px at 7% 18%,#f2dfb6 70%,transparent),radial-gradient(1px 1px at 21% 9%,#fff 70%,transparent),radial-gradient(2px 2px at 37% 21%,#c9e8e4 70%,transparent),radial-gradient(1px 1px at 59% 12%,#fff 70%,transparent),radial-gradient(1px 1px at 77% 27%,#eacda0 70%,transparent),radial-gradient(1px 1px at 91% 11%,#fff 70%,transparent),radial-gradient(1px 1px at 15% 34%,#fff 70%,transparent),radial-gradient(1px 1px at 85% 43%,#dce8f4 70%,transparent);opacity:.7;z-index:-1}.stars:before{transform:translate(20px,12px);opacity:.5}.stars:after{transform:translate(-12px,30px);opacity:.35}.topbar{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:26px clamp(20px,6vw,88px);border-bottom:1px solid rgba(238,232,218,.08)}.brand{font:500 11px 'DM Mono',monospace;letter-spacing:.2em;color:#e8d7b5;text-transform:uppercase}.sound{border:1px solid rgba(235,227,211,.2);background:rgba(10,14,24,.4);border-radius:999px;color:#dedbd4;padding:9px 14px;font:11px 'DM Mono',monospace;letter-spacing:.1em;cursor:pointer}.sound:hover{border-color:var(--gold);color:var(--gold)}main{max-width:1220px;margin:auto;padding:40px clamp(20px,6vw,88px) 36px}.eyebrow{font:11px 'DM Mono',monospace;color:var(--gold);letter-spacing:.23em;text-transform:uppercase}.intro{position:relative;z-index:2;max-width:530px}.intro h1{font:600 clamp(42px,6vw,72px)/1.02 'Playfair Display',serif;letter-spacing:-.04em;margin:15px 0 16px}.intro p{max-width:415px;color:#b9bbc4;font-size:15px;line-height:1.75;margin:0}.layout{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(270px,.7fr);gap:clamp(20px,5vw,68px);align-items:center;margin-top:8px}.portal-wrap{position:relative;min-height:405px;display:grid;place-items:center;overflow:hidden}.moon{position:absolute;width:175px;height:175px;top:38px;left:15%;border-radius:50%;background:radial-gradient(circle at 38% 36%,#eff1e4 0,#c9d4d0 28%,#8496a1 60%,transparent 72%);opacity:.78;filter:drop-shadow(0 0 38px rgba(183,210,217,.25))}.ridge{position:absolute;inset:auto -12% 0;height:52%;background:linear-gradient(153deg,transparent 0 24%,#202633 24.4% 50%,transparent 50.4%),linear-gradient(25deg,transparent 0 39%,#151c28 39.4% 73%,transparent 73.4%);opacity:.8}.portal{position:relative;z-index:1;width:min(44vw,290px);height:min(58vw,350px);min-width:220px;min-height:280px;border:2px solid rgba(227,195,124,.82);border-radius:50% 50% 8px 8px/42% 42% 8px 8px;background:radial-gradient(ellipse at 50% 38%,rgba(63,196,177,.29),rgba(17,63,74,.68) 37%,rgba(8,15,28,.98) 72%);box-shadow:0 0 15px #d7bc7355,0 0 52px #4bd7c533,inset 0 0 32px #51d5c633;transition:filter .5s,transform .5s;cursor:pointer}.portal:before{content:"";position:absolute;inset:8px;border:1px solid rgba(218,198,150,.36);border-radius:inherit}.portal:after{content:"";position:absolute;inset:24% 19%;border-radius:50%;background:radial-gradient(ellipse,rgba(86,233,207,.32),rgba(28,78,88,.12) 55%,transparent 72%);filter:blur(8px);animation:pulse 3.8s ease-in-out infinite}.portal.open{filter:brightness(1.7);transform:scale(1.025);box-shadow:0 0 25px #e6ce8b99,0 0 105px #4bd7c588,inset 0 0 55px #51d5c699}.portal.open:after{background:radial-gradient(ellipse,rgba(143,255,224,.8),rgba(28,108,111,.34) 57%,transparent 78%)}@keyframes pulse{50%{transform:scale(.88);opacity:.6}}.portal-hint{position:absolute;z-index:1;bottom:15px;color:#d9cfb4;font:10px 'DM Mono',monospace;letter-spacing:.16em;text-transform:uppercase}.side{position:relative;z-index:2}.card{padding:21px 22px;background:var(--panel);border:1px solid rgba(226,219,201,.13);border-radius:12px;backdrop-filter:blur(16px);box-shadow:0 14px 40px #0002}.card+.card{margin-top:14px}.cardhead{display:flex;justify-content:space-between;gap:14px;align-items:center}.card h2{margin:0;font:500 19px 'Playfair Display',serif}.step{font:10px 'DM Mono',monospace;color:var(--gold);letter-spacing:.15em}.copy{font-size:13px;color:#b6b8c2;line-height:1.65;margin:10px 0 15px}.symbols{display:flex;gap:8px}.symbol{flex:1;min-height:56px;border:1px solid rgba(224,217,198,.16);border-radius:8px;background:#ffffff06;color:#d8d1c2;font-size:22px;cursor:pointer;transition:.2s}.symbol:hover,.symbol.selected{border-color:var(--teal);color:var(--teal);background:#69d7c415;transform:translateY(-2px)}.status{min-height:20px;margin-top:11px;color:var(--teal);font:11px 'DM Mono',monospace;letter-spacing:.04em}.clues{display:grid;gap:9px}.clue{display:flex;gap:11px;align-items:flex-start;color:#acafba;font-size:12px;line-height:1.55}.dot{width:7px;height:7px;flex:none;margin-top:5px;border-radius:50%;background:#697182}.clue.found{color:#e6dbc1}.clue.found .dot{background:var(--gold);box-shadow:0 0 10px #e4c47d}.actions{display:flex;gap:10px;margin-top:15px}.action{flex:1;padding:11px 12px;border:1px solid rgba(227,196,125,.55);border-radius:7px;background:rgba(221,187,115,.1);color:#e9d39d;font:11px 'DM Mono',monospace;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}.action:hover{background:rgba(221,187,115,.2)}.action.secondary{border-color:#ffffff20;background:transparent;color:#bec0c8}.footer{position:relative;z-index:2;display:flex;justify-content:space-between;gap:15px;margin-top:28px;color:#747b89;font:10px 'DM Mono',monospace;letter-spacing:.1em}.toast{position:fixed;z-index:5;left:50%;bottom:28px;transform:translate(-50%,20px);padding:12px 18px;background:#101b25;border:1px solid #6fcebd55;border-radius:999px;color:#d9f9ee;font:12px 'DM Mono',monospace;opacity:0;transition:.3s;pointer-events:none}.toast.show{opacity:1;transform:translate(-50%,0)}@media(max-width:760px){.topbar{padding:18px 20px}main{padding-top:32px}.layout{grid-template-columns:1fr;margin-top:18px}.portal-wrap{min-height:350px;order:0}.side{order:1}.moon{width:130px;height:130px;left:9%;top:35px}.portal{width:235px;height:300px}.intro h1{font-size:48px}.footer{font-size:9px}.card{padding:18px}}
</style>
</head>
<body><div class="scene"><div class="stars"></div><header class="topbar"><div class="brand">✦ Field Notes · No. 07</div><button class="sound" id="sound" aria-pressed="false">♫ SOUND OFF</button></header><main><section class="intro"><div class="eyebrow">The north wood · 11:47 pm</div><h1>The Secret<br>Portal</h1><p>Something ancient is stirring beneath the old stones. Gather the forgotten signs, then wake the doorway before the last star fades.</p></section><div class="layout"><section class="portal-wrap" aria-label="A hidden stone portal beneath the moon"><div class="moon"></div><div class="ridge"></div><button class="portal" id="portal" aria-label="Inspect the portal"></button><div class="portal-hint">A door between worlds</div></section><aside class="side"><section class="card"><div class="cardhead"><h2>The star lock</h2><span class="step" id="step">SEQUENCE 01 / 03</span></div><p class="copy" id="instruction">The inscription whispers: “First the eye that watches, then the path that returns, last the flame that remembers.” Choose the signs in order.</p><div class="symbols" id="symbols"><button class="symbol" data-symbol="eye" aria-label="Eye">◉</button><button class="symbol" data-symbol="spiral" aria-label="Spiral">⌁</button><button class="symbol" data-symbol="flame" aria-label="Flame">♨</button></div><div class="status" id="status" aria-live="polite">Three signs remain asleep.</div></section><section class="card"><div class="cardhead"><h2>Field journal</h2><span class="step" id="count">0 / 3 FOUND</span></div><p class="copy">Touch the scattered relics. Their shapes may hold the answer.</p><div class="clues"><div class="clue" id="clue-eye"><i class="dot"></i><span>Silver eye — “It sees the first light.”</span></div><div class="clue" id="clue-spiral"><i class="dot"></i><span>Returning path — “Every ending begins again.”</span></div><div class="clue" id="clue-flame"><i class="dot"></i><span>Ember seal — “The last warmth guards the way.”</span></div></div><div class="actions"><button class="action" id="search">Search the stones</button><button class="action secondary" id="restart">Restart</button></div></section></aside></div><footer class="footer"><span>WASD / ARROWS · EXPLORE</span><span id="progress">THE PORTAL IS DORMANT</span></footer></main></div><div class="toast" id="toast" role="status"></div>
<script>
(()=>{const order=['eye','spiral','flame'];let found=new Set(),answer=[],sound=false,context;const status=document.querySelector('#status'),step=document.querySelector('#step'),portal=document.querySelector('#portal'),toast=document.querySelector('#toast');function note(text){toast.textContent=text;toast.classList.add('show');clearTimeout(note.timer);note.timer=setTimeout(()=>toast.classList.remove('show'),2100)}function update(){document.querySelector('#count').textContent=`${found.size} / 3 FOUND`;for(const key of found)document.querySelector('#clue-'+key).classList.add('found');if(found.size===3)status.textContent='All signs found. Turn the lock in their order.'}document.querySelector('#search').addEventListener('click',()=>{const next=order.find(x=>!found.has(x));if(!next){note('The journal is complete. Wake the star lock.');return}found.add(next);update();note(({eye:'A silver eye glimmers beneath the moss.',spiral:'A spiral mark warms beneath your hand.',flame:'The ember seal flickers to life.'})[next])});document.querySelectorAll('.symbol').forEach(button=>button.addEventListener('click',()=>{if(found.size<3){status.textContent='Search the stones for all three signs first.';note('The symbols are hidden in the field journal.');return}const value=button.dataset.symbol;answer.push(value);button.classList.add('selected');if(value!==order[answer.length-1]){answer=[];document.querySelectorAll('.symbol').forEach(el=>el.classList.remove('selected'));status.textContent='The lock resets. Remember the inscription.';note('Not quite. The sequence begins again.');return}if(answer.length===3){portal.classList.add('open');status.textContent='The portal is open. Step through, wayfinder.';step.textContent='SEQUENCE UNLOCKED';document.querySelector('#progress').textContent='THE WAY IS OPEN';document.querySelector('#instruction').textContent='Light pours through the threshold. You found the passage between worlds.';note('The old door opens. You made it through!');return}status.textContent=`${answer.length} of 3 signs aligned.`}));portal.addEventListener('click',()=>{if(!portal.classList.contains('open')){note(found.size<3?'The portal asks for three forgotten signs.':'Follow the inscription to wake the lock.');return}note('Beyond the veil, a new sky waits. You are free to explore.');});document.querySelector('#restart').addEventListener('click',()=>{found=new Set();answer=[];portal.classList.remove('open');document.querySelectorAll('.symbol').forEach(el=>el.classList.remove('selected'));document.querySelectorAll('.clue').forEach(el=>el.classList.remove('found'));document.querySelector('#instruction').textContent='The inscription whispers: “First the eye that watches, then the path that returns, last the flame that remembers.” Choose the signs in order.';document.querySelector('#progress').textContent='THE PORTAL IS DORMANT';step.textContent='SEQUENCE 01 / 03';status.textContent='Three signs remain asleep.';update();note('The journal has been cleared.')});document.querySelector('#sound').addEventListener('click',async event=>{sound=!sound;event.currentTarget.textContent=sound?'♫ SOUND ON':'♫ SOUND OFF';event.currentTarget.setAttribute('aria-pressed',String(sound));if(sound){try{context??=new AudioContext();if(context.state==='suspended')await context.resume();const osc=context.createOscillator(),gain=context.createGain();osc.type='sine';osc.frequency.value=174;gain.gain.value=.025;osc.connect(gain);gain.connect(context.destination);osc.start();osc.stop(context.currentTime+.18)}catch{}}});window.addEventListener('keydown',event=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(event.key))event.preventDefault()});})();
</script></body></html>
HTML
fi

if [[ ! -f "$BUILD_DIR/index.html" ]]; then
  echo "Built static directory is missing index.html: $BUILD_DIR" >&2
  exit 1
fi

run node -e 'const fs=require("node:fs");const path=require("node:path");const project=path.resolve(process.env.PROJECT_DIR);const directory=path.resolve(process.env.BUILD_DIR);const base=path.relative(project,directory);if(base.startsWith("..")||path.isAbsolute(base))throw Error("built directory must be inside project");fs.writeFileSync(path.join(process.env.OPENCODE_WEB_DIR,"deployment-output.json"),JSON.stringify({project,directory})+"\n")'

# Keep the static server in the foreground so the controller owns its lifecycle.
run node --input-type=module - "$BUILD_DIR" "$PORT" <<'NODE'
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, resolve, sep, join } from 'node:path';
const root = resolve(process.argv[2]);
const port = Number(process.argv[3]);
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon'};
const server = createServer((req,res)=>{
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname); } catch { res.writeHead(400).end('Bad request'); return; }
  let file = resolve(root, '.' + pathname);
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end('Forbidden'); return; }
  try { if (statSync(file).isDirectory()) file = join(file,'index.html'); }
  catch { file = join(root,'index.html'); }
  res.setHeader('Content-Type',types[extname(file)] || 'application/octet-stream');
  res.setHeader('Cache-Control','no-store');
  const stream=createReadStream(file);stream.on('error',()=>{if(!res.headersSent)res.writeHead(404);res.end('Not found')});stream.pipe(res);
});
server.listen(port,'0.0.0.0',()=>console.log(`The Secret Portal is serving ${root} on port ${port}`));
NODE
