#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_DIR="${PROJECT_DIR:-$SCRIPT_DIR}"
[[ "$PROJECT_DIR" == /* ]] || { echo 'PROJECT_DIR must be absolute.' >&2; exit 1; }
PROJECT_DIR="$(/usr/bin/time -p realpath "$PROJECT_DIR")"
[[ "$PROJECT_DIR" == "$SCRIPT_DIR" ]] || { echo 'start.sh must run from PROJECT_DIR.' >&2; exit 1; }
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo 'PORT must be between 1 and 65535.' >&2; exit 1; }
export PORT

# This game has no third-party runtime dependencies. Install project dependencies if a package manifest is added.
if [[ -f package.json ]]; then
  /usr/bin/time -p npm install --no-audit --no-fund
fi

dist_dir="$PROJECT_DIR/dist"
/usr/bin/time -p mkdir -p "$dist_dir"
if [[ ! -s "$dist_dir/index.html" || "$SCRIPT_DIR/start.sh" -nt "$dist_dir/index.html" ]]; then
  /usr/bin/time -p cat > "$dist_dir/index.html" <<'HTML'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#101c1a">
<title>The Forgotten Map — Atlas of the Drowned Coast</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap');
:root{color-scheme:dark;--ink:#f2ecdc;--muted:#a9aa93;--moss:#a7ad78;--gold:#e5c27c;--panel:#1b2824;--line:rgba(222,212,176,.16);--deep:#101c1a;--sea:#23423d;--serif:'Playfair Display',Georgia,serif;--sans:'DM Sans',system-ui,sans-serif;--mono:'DM Mono',monospace}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 18% 0%,rgba(59,89,70,.27),transparent 40%),radial-gradient(ellipse at 92% 70%,rgba(37,71,66,.22),transparent 44%),var(--deep);color:var(--ink);font-family:var(--sans)}button{font:inherit;color:inherit}.shell{max-width:1220px;margin:0 auto;padding:24px 36px 34px}.topbar{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding:4px 0 20px}.brand{display:flex;align-items:center;gap:12px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#d4d0b9}.brand-mark{display:grid;place-items:center;width:34px;height:34px;border:1px solid #8e9873;border-radius:50%;color:var(--gold);font-size:18px}.edition{font:10px var(--mono);letter-spacing:.13em;color:#9da38c}.hero{padding:29px 0 22px;display:flex;align-items:end;justify-content:space-between;gap:22px}.eyebrow{font:10px var(--mono);letter-spacing:.2em;color:var(--gold);text-transform:uppercase}.hero h1{font:600 clamp(38px,5vw,60px)/1.02 var(--serif);letter-spacing:-.035em;margin:8px 0 8px}.hero p{margin:0;color:#b5b4a1;font-size:14px;max-width:550px;line-height:1.55}.hero-note{text-align:right;font:10px/1.8 var(--mono);letter-spacing:.12em;color:#9ca28d;text-transform:uppercase;padding-bottom:4px}.hero-note strong{display:block;color:var(--gold);font-size:11px;font-weight:400}.layout{display:grid;grid-template-columns:minmax(0,1.56fr) minmax(290px,.85fr);gap:18px;align-items:stretch}.map-card,.side-card{border:1px solid var(--line);background:linear-gradient(145deg,rgba(35,51,43,.96),rgba(22,35,32,.98));border-radius:8px;box-shadow:0 18px 55px rgba(0,0,0,.2)}.map-card{padding:18px 21px 16px;position:relative;overflow:hidden}.map-card:before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.12;background-image:repeating-linear-gradient(0deg,transparent 0 38px,rgba(208,201,158,.2) 39px,transparent 40px),repeating-linear-gradient(90deg,transparent 0 38px,rgba(208,201,158,.18) 39px,transparent 40px);mask-image:linear-gradient(to bottom,black,transparent 82%)}.map-head{position:relative;display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.map-title{font:10px var(--mono);letter-spacing:.17em;text-transform:uppercase;color:#c5c6ad}.map-scale{font:9px var(--mono);letter-spacing:.1em;color:#818e7e}.board-wrap{position:relative;max-width:520px;margin:0 auto}.board{position:relative;z-index:1;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;padding:12px 10px 6px}.tile{aspect-ratio:1;border:1px solid rgba(198,199,155,.26);border-radius:4px;background:linear-gradient(145deg,rgba(75,95,67,.8),rgba(48,72,59,.95));position:relative;display:grid;place-items:center;cursor:pointer;transition:transform .18s,border-color .18s,filter .18s;overflow:hidden}.tile:before{content:'';position:absolute;inset:0;background:radial-gradient(circle at 30% 23%,rgba(221,211,164,.11),transparent 40%)}.tile:hover:not(:disabled){transform:translateY(-2px);border-color:var(--gold);filter:brightness(1.13)}.tile:disabled{cursor:default}.tile.unseen{background:linear-gradient(145deg,#24413c,#1b3532);border-color:rgba(112,164,144,.22)}.tile.unseen .landmark{opacity:.42}.tile.current{border:1px solid var(--gold);box-shadow:0 0 0 2px rgba(229,194,124,.12),inset 0 0 28px rgba(229,194,124,.09)}.tile.revealed{background:linear-gradient(145deg,rgba(90,99,68,.85),rgba(58,74,54,.96))}.tile.relic{background:linear-gradient(145deg,#88764f,#5b573b);border-color:var(--gold);box-shadow:inset 0 0 20px rgba(255,220,138,.16)}.landmark{font-size:clamp(16px,2.4vw,25px);position:relative;z-index:1;filter:drop-shadow(0 2px 3px #14211d)}.coord{position:absolute;left:5px;bottom:4px;font:8px var(--mono);color:rgba(226,223,194,.58);z-index:2}.player-pin{position:absolute;right:5px;top:3px;color:var(--gold);font-size:11px;z-index:2;text-shadow:0 1px 5px #0e1714}.map-bottom{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;margin:9px 5px 0;padding-top:12px;border-top:1px solid rgba(222,212,176,.12)}.legend{display:flex;gap:16px;align-items:center;color:#a8ad97;font:9px var(--mono);letter-spacing:.05em}.legend span{display:flex;align-items:center;gap:6px}.legend i{font-style:normal;color:var(--gold);font-size:12px}.compass{font:11px var(--serif);color:var(--gold);border:1px solid rgba(229,194,124,.36);border-radius:50%;width:30px;height:30px;display:grid;place-items:center}.side{display:flex;flex-direction:column;gap:14px}.side-card{padding:17px 18px}.section-label{font:9px var(--mono);letter-spacing:.18em;color:#9da78f;text-transform:uppercase}.location{display:flex;align-items:center;justify-content:space-between;margin:12px 0 7px}.location h2{font:600 24px var(--serif);margin:0;letter-spacing:-.02em}.location .pin{color:var(--gold);font-size:17px}.coords{font:10px var(--mono);color:#9ba38d;letter-spacing:.04em}.progress-row{display:flex;gap:8px;margin-top:16px}.stat{flex:1;background:rgba(8,19,17,.34);border:1px solid rgba(221,215,185,.1);padding:10px 11px;border-radius:4px}.stat b{display:block;font:19px var(--serif);font-weight:500;color:#e8d59f}.stat span{font:8px var(--mono);letter-spacing:.11em;text-transform:uppercase;color:#929b88}.clue-card{flex:1;min-height:168px;background:linear-gradient(135deg,rgba(63,79,59,.42),rgba(21,35,31,.6))}.clue-heading{display:flex;align-items:center;justify-content:space-between}.clue-heading i{font-style:normal;color:var(--gold);font-size:16px}.clue{font:17px/1.5 var(--serif);color:#e1ddc8;margin:16px 0 8px}.clue small{display:block;font:10px/1.5 var(--mono);color:#9fa590;margin-top:11px;letter-spacing:.035em}.actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:15px}.action{border:1px solid rgba(229,194,124,.42);background:rgba(154,128,76,.13);padding:11px 9px;border-radius:4px;cursor:pointer;font:10px var(--mono);letter-spacing:.09em;text-transform:uppercase;transition:background .15s,border .15s}.action:hover{background:rgba(154,128,76,.26);border-color:var(--gold)}.action.secondary{border-color:var(--line);background:rgba(8,19,17,.18);color:#c3c4ae}.action:disabled{opacity:.45;cursor:default}.journal{border-top:1px solid rgba(222,212,176,.12);padding-top:12px;margin-top:13px}.journal-title{display:flex;justify-content:space-between;font:9px var(--mono);letter-spacing:.12em;text-transform:uppercase;color:#aab098}.journal-list{display:flex;flex-direction:column;gap:7px;margin-top:11px;max-height:87px;overflow:auto}.journal-entry{display:flex;gap:8px;align-items:flex-start;color:#bdc0aa;font:10px/1.45 var(--mono)}.journal-entry i{font-style:normal;color:var(--gold)}.footer{display:flex;justify-content:space-between;align-items:center;padding-top:16px;color:#778477;font:9px var(--mono);letter-spacing:.09em}.footer .keys{color:#8f9885}.toast{position:fixed;left:50%;bottom:22px;transform:translate(-50%,20px);opacity:0;pointer-events:none;z-index:5;background:#e6d39e;color:#17221e;padding:11px 17px;border-radius:4px;font:11px var(--mono);box-shadow:0 8px 28px #0008;transition:.22s}.toast.show{opacity:1;transform:translate(-50%,0)}.modal{position:fixed;inset:0;background:rgba(5,12,10,.78);display:none;place-items:center;z-index:4;padding:20px}.modal.open{display:grid}.modal-card{max-width:410px;text-align:center;padding:35px 32px;border:1px solid rgba(229,194,124,.5);border-radius:8px;background:linear-gradient(145deg,#26362d,#172522);box-shadow:0 25px 100px #0009}.modal-card .seal{font-size:40px;color:var(--gold)}.modal-card h2{font:600 32px var(--serif);margin:10px 0}.modal-card p{color:#c1c2ac;font:13px/1.65 var(--sans)}.modal-card button{margin-top:12px;background:var(--gold);border:0;color:#17221e;padding:11px 19px;border-radius:4px;cursor:pointer;font:10px var(--mono);letter-spacing:.12em;text-transform:uppercase}
@media(max-width:800px){.shell{padding:17px 18px 25px}.hero{padding:25px 0 19px}.layout{grid-template-columns:1fr;gap:13px}.board-wrap{max-width:540px}.side{display:grid;grid-template-columns:1fr 1fr}.side-card:first-child{grid-column:1/-1}.clue-card{min-height:0}.journal-list{max-height:75px}.footer{padding-top:13px}}
@media(max-width:520px){.shell{padding:13px 12px 22px}.topbar{padding-bottom:13px}.edition{font-size:8px}.hero{padding:22px 0 16px}.hero h1{font-size:39px}.hero p{font-size:12px;max-width:290px}.hero-note{font-size:8px}.map-card{padding:14px 10px 12px}.board{gap:5px;padding:10px 3px 4px}.tile{border-radius:3px}.coord{font-size:7px;left:3px;bottom:3px}.map-bottom{margin:8px 1px 0}.legend{gap:9px;font-size:8px}.side{grid-template-columns:1fr;gap:10px}.side-card:first-child{grid-column:auto}.side-card{padding:14px}.location h2{font-size:22px}.clue-card{min-height:145px}.footer{font-size:8px}.footer .keys{display:none}}
</style>
</head>
<body>
<main class="shell" id="game" data-ready="true">
  <header class="topbar"><div class="brand"><span class="brand-mark">✳</span><span>Cartographer's Archive</span></div><div class="edition">FIELD RECORD · NO. 07</div></header>
  <section class="hero"><div><div class="eyebrow">A solo expedition · Est. 1891</div><h1>The Forgotten Map</h1><p>An island erased from every chart. Follow the old surveyor's clues, cross the drowned coast, and find what the tide could not keep.</p></div><div class="hero-note">The Sable Isles<strong>North Atlantic · 51° 08′ N</strong></div></section>
  <section class="layout" aria-label="Expedition game">
    <div class="map-card"><div class="map-head"><span class="map-title">Survey chart · grid 05 × 05</span><span class="map-scale">1 CELL ≈ 2 LEAGUES</span></div><div class="board-wrap"><div class="board" id="board" role="grid" aria-label="Island exploration map"></div></div><div class="map-bottom"><div class="legend"><span><i>⌖</i> YOU</span><span><i>◌</i> UNCHARTED</span><span><i>✧</i> RELIC</span></div><div class="compass" title="North">N</div></div></div>
    <aside class="side">
      <section class="side-card"><div class="section-label">Your expedition</div><div class="location"><h2 id="place">The Lowland</h2><span class="pin">⌖</span></div><div class="coords" id="coordinates">GRID C5 &nbsp;·&nbsp; TIDE FALLING</div><div class="progress-row"><div class="stat"><b id="steps">00</b><span>Steps taken</span></div><div class="stat"><b id="charted">01 / 25</b><span>Charted</span></div><div class="stat"><b id="compass-stat">—</b><span>Readings</span></div></div></section>
      <section class="side-card clue-card"><div class="clue-heading"><span class="section-label">A note in the margin</span><i>✎</i></div><p class="clue" id="clue">“Begin where the lowland meets the sea. The old beacon waits beyond the mist.”<small id="clue-sub">Choose a neighboring square to set out.</small></p><div class="actions"><button class="action" id="sky-btn">✦ &nbsp; Read the sky</button><button class="action secondary" id="reset-btn">↺ &nbsp; Start over</button></div><div class="journal"><div class="journal-title"><span>Field notes</span><span id="note-count">01 ENTRIES</span></div><div class="journal-list" id="journal"></div></div></section>
    </aside>
  </section>
  <footer class="footer"><span>THE ATLAS OF LOST PLACES &nbsp;·&nbsp; VOL. II</span><span class="keys">MOVE WITH ARROWS OR SELECT AN ADJACENT TILE</span></footer>
</main>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<div class="modal" id="victory" role="dialog" aria-modal="true" aria-labelledby="win-title"><div class="modal-card"><div class="seal">✧</div><div class="eyebrow">Expedition complete</div><h2 id="win-title">The map remembers.</h2><p>You found the Sunstone before the tide could claim it. Your name joins the forgotten cartographers of the Sable Isles.</p><p id="win-stats"></p><button id="again-btn">Chart another course</button></div></div>
<script>
(()=>{
  const size=5, goal={x:4,y:0}, start={x:2,y:4};
  const terrain=[['✧','☁','⌁','♠','⌁'],['⌁','♟','⌁','⌁','♠'],['♠','⌁','♟','⌁','⌁'],['⌁','⌁','♟','⌁','♟'],['⌁','♟','⌁','♠','⌁']];
  const names={'0,0':'Northwatch','1,0':'The Grey Shoal','2,0':'Windward Reach','3,0':'The Driftwood','4,0':'Beacon Isle','0,1':'Salt Meadow','1,1':'Old Orchard','2,1':'Bracken Hollow','3,1':'The Mist Banks','4,1':'Whaler’s Rest','0,2':'Westward Shelf','1,2':'Mosswater','2,2':'The Crossroads','3,2':'Blackwater','4,2':'The Tern Coast','0,3':'The Salt Flats','1,3':'Rookery Bay','2,3':'Surveyor’s Rise','3,3':'The Pale Wood','4,3':'The Wreckers’ Path','0,4':'The Long Beach','1,4':'Drowned Fields','2,4':'The Lowland','3,4':'Siltstone Cove','4,4':'The South Cliffs'};
  const el=id=>document.getElementById(id), board=el('board');
  let pos={...start}, visited=new Set(['2,4']), steps=0, readings=0, notes=[], won=false;
  const key=(x,y)=>`${x},${y}`, dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  function draw(){
    board.innerHTML='';
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const k=key(x,y), seen=visited.has(k), current=pos.x===x&&pos.y===y, tile=document.createElement('button');
      tile.className='tile '+(!seen?'unseen':'revealed')+(current?' current':'')+(x===goal.x&&y===goal.y&&seen?' relic':'');
      tile.type='button';tile.setAttribute('role','gridcell');tile.setAttribute('aria-label',`${String.fromCharCode(65+x)}${size-y}${seen?`, ${names[k]}`:', uncharted'}${current?', your location':''}`);
      tile.disabled=won||(!seen&&dist(pos,{x,y})!==1)||current;
      tile.innerHTML=`<span class="landmark">${seen?(x===goal.x&&y===goal.y?'✧':terrain[y][x]):'◌'}</span><span class="coord">${String.fromCharCode(65+x)}${size-y}</span>${current?'<span class="player-pin">⌖</span>':''}`;
      tile.addEventListener('click',()=>move(x,y));board.appendChild(tile);
    }
    const k=key(pos.x,pos.y);el('place').textContent=names[k];el('coordinates').textContent=`GRID ${String.fromCharCode(65+pos.x)}${size-pos.y}  ·  TIDE ${steps%2?'RISING':'FALLING'}`;
    el('steps').textContent=String(steps).padStart(2,'0');el('charted').textContent=`${visited.size} / 25`;el('compass-stat').textContent=String(readings).padStart(2,'0');
    const direction=goal.y<pos.y?'NORTH':goal.y>pos.y?'SOUTH':goal.x>pos.x?'EAST':'WEST';
    if(steps>0&&key(pos.x,pos.y)!==key(goal.x,goal.y)){el('clue').childNodes[0].textContent=`“${dist(pos,goal)} ${dist(pos,goal)===1?'step':'steps'} from the Sunstone, the old ink grows faint.”`;el('clue-sub').textContent='The relic is hidden somewhere among the uncharted squares.';}
    document.querySelectorAll('.tile').forEach(t=>t.disabled=won||t.classList.contains('current')||(!t.classList.contains('revealed')&&Number(t.dataset.neighbor)!==1));
    // Keep only adjacent uncharted cells selectable, while charted cells may always be revisited.
    [...board.children].forEach((t,i)=>{const x=i%size,y=Math.floor(i/size),seen=visited.has(key(x,y));t.disabled=won||(x===pos.x&&y===pos.y)||(!seen&&dist(pos,{x,y})!==1);});
  }
  function addNote(text){notes.unshift(text);el('journal').innerHTML=notes.slice(0,5).map(n=>`<div class="journal-entry"><i>✦</i><span>${n}</span></div>`).join('');el('note-count').textContent=`${String(notes.length).padStart(2,'0')} ${notes.length===1?'ENTRY':'ENTRIES'}`;}
  let toastTimer;function toast(message){const t=el('toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2100);}
  function move(x,y){if(won||dist(pos,{x,y})!==1)return;pos={x,y};steps++;visited.add(key(x,y));const k=key(x,y);if(x===goal.x&&y===goal.y){won=true;addNote('The Sunstone, at last. The Sable Isles are found.');el('win-stats').textContent=`Recovered after ${steps} steps · ${readings} sky readings`;el('victory').classList.add('open');}else{addNote(`${names[k]} — ${dist(pos,goal)} ${dist(pos,goal)===1?'step':'steps'} from the relic.`);toast(`${names[k]} charted · ${dist(pos,goal)} to the Sunstone`);}draw();}
  function readSky(){if(won)return;readings++;const dx=goal.x-pos.x,dy=goal.y-pos.y;let dir='';if(dy<0)dir='north';else if(dy>0)dir='south';if(dx>0)dir+=(dir?' and ':'')+'east';else if(dx<0)dir+=(dir?' and ':'')+'west';if(!dir)dir='beneath your feet';const d=dist(pos,goal);const message=`The gulls wheel ${dir}. The Sunstone lies ${d===0?'here':`${d} ${d===1?'step':'steps'} away`}.`;el('clue').childNodes[0].textContent=`“${message}”`;el('clue-sub').textContent='A sky reading reveals the exact direction and distance.';addNote(`Sky reading: ${dir}, ${d} ${d===1?'step':'steps'} away.`);draw();el('clue').childNodes[0].textContent=`“${message}”`;el('clue-sub').textContent='A sky reading reveals the exact direction and distance.';toast(`The wind points ${dir}.`);}
  function reset(){pos={...start};visited=new Set([key(start.x,start.y)]);steps=0;readings=0;notes=[];won=false;el('victory').classList.remove('open');el('journal').innerHTML='';addNote('Begin where the lowland meets the sea.');el('clue').childNodes[0].textContent='“Begin where the lowland meets the sea. The old beacon waits beyond the mist.”';el('clue-sub').textContent='Choose a neighboring square to set out.';draw();toast('A fresh chart. The island awaits.');}
  el('sky-btn').addEventListener('click',readSky);el('reset-btn').addEventListener('click',reset);el('again-btn').addEventListener('click',reset);
  document.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key)){e.preventDefault();const delta={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]}[e.key];const x=pos.x+delta[0],y=pos.y+delta[1];if(x>=0&&x<size&&y>=0&&y<size)move(x,y);}});
  addNote('Begin where the lowland meets the sea.');draw();
})();
</script>
</body>
</html>
HTML
fi

metadata_dir="${OPENCODE_WEB_DIR:-${RUNNER_TEMP:-/tmp}/omgithub-web}"
/usr/bin/time -p mkdir -p "$metadata_dir"
/usr/bin/time -p node - "$PROJECT_DIR" "$dist_dir" "$metadata_dir/deployment-output.json" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [project, directory, output] = process.argv.slice(2).map(p => path.resolve(p));
if (!directory.startsWith(project + path.sep) || !fs.existsSync(path.join(directory, 'index.html'))) {
  console.error('Built static directory must be inside PROJECT_DIR and contain index.html.');
  process.exit(1);
}
fs.writeFileSync(output, JSON.stringify({ project, directory }, null, 2));
NODE

# Keep the server in the foreground so the controller owns the app-server lifecycle.
/usr/bin/time -p node --input-type=module - "$dist_dir" "$PORT" <<'NODE'
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
const root = resolve(process.argv[2]);
const port = Number(process.argv[3]);
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = resolve(root, `.${pathname}`);
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403); res.end('Forbidden'); return; }
    try { if ((await stat(file)).isDirectory()) file = resolve(file, 'index.html'); }
    catch { file = resolve(root, 'index.html'); }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.listen(port, '0.0.0.0', () => console.log(`The Forgotten Map ready on port ${port}`));
NODE
