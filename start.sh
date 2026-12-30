#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILT_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"

run() {
  /usr/bin/time -p "$@"
}

cd "$PROJECT_DIR"

# This project is dependency-free. If a package manifest is added later, install
# its dependencies and run its declared build before serving the static output.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run npm ci --no-audit --no-fund
  else
    run npm install --no-audit --no-fund
  fi
  if run node -e 'const p=require(process.argv[1]); process.exit(p.scripts?.build ? 0 : 1)' "$PROJECT_DIR/package.json"; then
    run npm run build
  fi
fi

if [[ ! -s "$BUILT_DIR/index.html" ]]; then
  run mkdir -p "$BUILT_DIR"
  run /usr/bin/tee "$BUILT_DIR/index.html" >/dev/null <<'HTML'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#071510"><link rel="icon" href="data:,">
<title>Legacy of the Fighting Irish</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800;900&family=DM+Sans:wght@400;500;600;700;800&display=swap');
:root{color-scheme:dark;--ink:#07130f;--panel:#101d17;--panel2:#15241c;--gold:#e4bd65;--green:#57c783;--muted:#9aab9e;--line:#ffffff16}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 50% -18%,#284534 0,transparent 55%),var(--ink);color:#f4f3e9;font-family:'DM Sans',system-ui,sans-serif}button{font:inherit;color:inherit}.shell{max-width:1180px;margin:auto;padding:20px 24px 40px}.topbar{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:15px}.brand{display:flex;align-items:center;gap:11px;font-size:12px;letter-spacing:.19em;font-weight:800}.brand-mark{display:grid;place-items:center;width:34px;height:34px;border:1px solid #e4bd6577;border-radius:50%;color:var(--gold);font:800 18px Georgia}.season{color:var(--muted);font-size:11px;letter-spacing:.12em;text-transform:uppercase}.hero{text-align:center;padding:27px 0 23px}.eyebrow{color:var(--gold);font-size:10px;font-weight:800;letter-spacing:.29em;text-transform:uppercase}.hero h1{font:900 clamp(34px,6vw,65px)/.95 'Barlow Condensed',Impact,sans-serif;letter-spacing:.01em;text-transform:uppercase;margin:10px 0 6px}.hero h1 span{color:var(--gold)}.hero p{margin:0;color:#aeb9af;font-size:12px;letter-spacing:.04em}.game-layout{display:grid;grid-template-columns:minmax(0,1.58fr) minmax(265px,.82fr);gap:17px;align-items:stretch}.main-card,.side-card{border:1px solid var(--line);background:linear-gradient(145deg,#17261e,#0c1712 75%);border-radius:15px;overflow:hidden;box-shadow:0 18px 55px #0005}.scoreboard{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:17px 22px 15px;background:#ffffff06;border-bottom:1px solid var(--line)}.team{display:flex;align-items:center;gap:11px}.team.away{justify-content:flex-end;text-align:right}.helmet{width:37px;height:37px;border-radius:50%;display:grid;place-items:center;font:900 19px Georgia;background:#10261b;border:1px solid #e4bd6577;color:var(--gold)}.team-name{font:800 15px 'Barlow Condensed',sans-serif;letter-spacing:.05em}.team-sub{font-size:9px;color:var(--muted);letter-spacing:.12em;margin-top:3px}.score{font:900 32px 'Barlow Condensed',sans-serif;letter-spacing:.08em;padding:0 18px}.clock{text-align:center;color:var(--gold);font:700 11px 'Barlow Condensed',sans-serif;letter-spacing:.12em}.clock small{display:block;color:var(--muted);font:600 8px 'DM Sans';letter-spacing:.15em;margin-top:3px}.field-wrap{padding:18px 20px 16px}.field-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.field-title{font-size:10px;font-weight:800;letter-spacing:.15em;color:#dfe8df;text-transform:uppercase}.drive-info{font-size:10px;color:var(--muted)}.field{position:relative;overflow:hidden;border:1px solid #ffffff25;border-radius:7px;min-height:245px;background:repeating-linear-gradient(90deg,#145b39 0,#145b39 10%,#17633e 10%,#17633e 20%);isolation:isolate}.field:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(10% - 1px),#ffffff24 calc(10% - 1px),#ffffff24 10%);z-index:-1}.field:after{content:'';position:absolute;top:0;bottom:0;left:50%;width:1px;background:#ffffff50}.yard-labels{position:absolute;inset:8px 0;display:flex;justify-content:space-around;color:#dff0df85;font:700 9px 'Barlow Condensed',sans-serif;pointer-events:none}.yard-labels span{writing-mode:vertical-rl;transform:rotate(180deg)}.endzone{position:absolute;top:0;bottom:0;width:8%;display:grid;place-items:center;color:#ffffff55;font:800 9px 'Barlow Condensed',sans-serif;letter-spacing:.16em;writing-mode:vertical-rl}.endzone.left{left:0;background:#092d1b}.endzone.right{right:0;background:#092d1b;transform:rotate(180deg)}.line{position:absolute;top:0;bottom:0;width:2px;background:#f4d57c;box-shadow:0 0 10px #f4d57c;left:var(--spot,42%);transition:left .4s ease}.line:before{content:'1ST DOWN';position:absolute;top:10px;left:5px;color:#ffe7a4;font-size:8px;font-weight:900;white-space:nowrap;letter-spacing:.1em}.ball{position:absolute;left:calc(var(--spot,42%) - 8px);top:54%;width:15px;height:10px;border-radius:60% 48%;background:#a75f2b;border:1px solid #f1c182;transform:rotate(-28deg);box-shadow:0 3px 8px #0008;transition:left .4s ease,top .25s ease}.ball:after{content:'';position:absolute;left:5px;right:4px;top:4px;border-top:1px solid #ffe2af}.players{position:absolute;inset:0;pointer-events:none}.player{position:absolute;width:15px;height:15px;border-radius:50%;background:#e8c66f;border:2px solid #fff3;box-shadow:0 2px 6px #0008;transform:translate(-50%,-50%)}.player.def{background:#d7e1d7}.player.qb{background:#e67c46;width:17px;height:17px}.play-result{height:28px;padding-top:10px;text-align:center;color:#d9e3da;font-size:11px;font-weight:600}.play-result strong{color:var(--gold)}.side-card{padding:19px;display:flex;flex-direction:column}.side-head{font:800 20px 'Barlow Condensed',sans-serif;letter-spacing:.07em;text-transform:uppercase}.side-kicker{font-size:10px;color:var(--muted);margin:3px 0 16px}.down-box{display:flex;align-items:center;justify-content:space-between;padding:11px 12px;border:1px solid var(--line);border-radius:9px;background:#ffffff05}.down-count{font:800 22px 'Barlow Condensed',sans-serif}.down-count span{color:var(--gold)}.down-detail{text-align:right;font-size:9px;color:var(--muted);line-height:1.55}.section-label{color:var(--muted);font-size:9px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;margin:17px 0 8px}.plays{display:grid;grid-template-columns:1fr 1fr;gap:8px}.play{border:1px solid var(--line);background:#ffffff07;border-radius:9px;padding:11px 9px;text-align:left;cursor:pointer;transition:.18s}.play:hover,.play:focus-visible{border-color:#e4bd6588;background:#e4bd6510;transform:translateY(-1px);outline:none}.play:disabled{opacity:.42;cursor:not-allowed;transform:none}.play-icon{font-size:16px}.play strong{display:block;font:800 14px 'Barlow Condensed',sans-serif;letter-spacing:.05em;margin-top:4px}.play small{display:block;color:var(--muted);font-size:9px;margin-top:2px}.start{margin-top:auto;padding-top:16px}.start-btn{width:100%;border:0;border-radius:9px;background:linear-gradient(110deg,#e7c56e,#c89439);color:#172016;padding:13px;font-size:10px;font-weight:900;letter-spacing:.15em;text-transform:uppercase;cursor:pointer;box-shadow:0 7px 22px #d4a94825;transition:.18s}.start-btn:hover{filter:brightness(1.09);transform:translateY(-1px)}.start-btn:disabled{opacity:.55;cursor:default;transform:none}.bottomline{display:flex;justify-content:space-between;gap:12px;margin-top:14px;color:#7f9185;font-size:9px;letter-spacing:.08em}.status{color:var(--green)}.toast{position:fixed;left:50%;bottom:22px;transform:translate(-50%,20px);opacity:0;background:#e4bd65;color:#102017;font-size:12px;font-weight:800;padding:11px 16px;border-radius:8px;transition:.25s;pointer-events:none;z-index:4}.toast.show{transform:translate(-50%,0);opacity:1}@media(max-width:760px){.shell{padding:13px 13px 27px}.hero{padding:22px 0 18px}.game-layout{grid-template-columns:1fr;gap:12px}.field{min-height:210px}.side-card{padding:15px}.plays{grid-template-columns:repeat(4,1fr)}.play{text-align:center;padding:9px 5px}.play strong{font-size:12px}.play small{font-size:8px}.start{padding-top:12px}.bottomline{font-size:8px}.scoreboard{padding:14px 12px}.score{padding:0 12px}.team-name{font-size:13px}.team-sub{font-size:8px}.helmet{width:32px;height:32px}.yard-labels{font-size:8px}}@media(max-width:390px){.shell{padding-left:9px;padding-right:9px}.plays{grid-template-columns:1fr 1fr}.team{gap:7px}.score{font-size:27px;padding:0 8px}.field-wrap{padding:14px 12px}}
</style>
</head>
<body>
<main class="shell">
<header class="topbar"><div class="brand"><div class="brand-mark">ND</div><span>NOTRE DAME FOOTBALL</span></div><div class="season">Saturday · South Bend, Indiana</div></header>
<section class="hero"><div class="eyebrow">A new chapter begins</div><h1>Legacy of the <span>Fighting Irish</span></h1><p>Every yard is earned. Every moment becomes a memory.</p></section>
<section class="game-layout" aria-label="Football game">
<div class="main-card"><div class="scoreboard"><div class="team"><div class="helmet">ND</div><div><div class="team-name">NOTRE DAME</div><div class="team-sub">FIGHTING IRISH</div></div></div><div><div class="score"><span id="homeScore">0</span> <span style="color:#718276">—</span> <span id="awayScore">0</span></div><div class="clock"><span id="clock">15:00</span><small>QTR <span id="quarter">1</span></small></div></div><div class="team away"><div><div class="team-name">USC</div><div class="team-sub">TROJANS</div></div><div class="helmet" style="color:#ed7668;border-color:#ed766877">SC</div></div></div>
<div class="field-wrap"><div class="field-head"><div class="field-title">Notre Dame offense</div><div class="drive-info" id="driveInfo">Opening drive · 1st &amp; 10</div></div><div class="field" id="field" style="--spot:42%"><div class="endzone left">FIGHTING IRISH</div><div class="endzone right">TROJANS</div><div class="yard-labels"><span>10</span><span>20</span><span>30</span><span>40</span><span>50</span><span>40</span><span>30</span><span>20</span><span>10</span></div><div class="line"></div><div class="ball"></div><div class="players" id="players"></div></div><div class="play-result" id="result" aria-live="polite">Tap <strong>Start Game</strong> to take the field.</div></div></div>
<aside class="side-card"><div class="side-head">Call the next play</div><div class="side-kicker">Read the defense. Make your moment.</div><div class="down-box"><div class="down-count"><span id="down">1ST</span> &amp; <span id="toGo">10</span></div><div class="down-detail"><span id="spotText">OWN 25</span><br>BALL ON</div></div><div class="section-label">Choose your play</div><div class="plays"><button class="play" data-play="run" disabled><span class="play-icon">🏈</span><strong>POWER RUN</strong><small>Steady yards</small></button><button class="play" data-play="pass" disabled><span class="play-icon">🎯</span><strong>PLAY ACTION</strong><small>Big reward</small></button><button class="play" data-play="screen" disabled><span class="play-icon">⚡</span><strong>QUICK SCREEN</strong><small>Safe throw</small></button><button class="play" data-play="punt" disabled><span class="play-icon">🦵</span><strong>PUNT</strong><small>Flip the field</small></button></div><div class="start"><button class="start-btn" id="start">Start Game</button></div></aside>
</section><footer class="bottomline"><span>LEGENDS AREN'T BORN. THEY'RE BUILT.</span><span class="status" id="status">● READY FOR KICKOFF</span></footer>
</main><div class="toast" id="toast" role="status"></div>
<script>
(()=>{const $=s=>document.querySelector(s),field=$('#field'),players=$('#players');let active=false,down=1,toGo=10,spot=25,home=0,away=0,seconds=900,plays=0,timer=null;const downName=['','1ST','2ND','3RD','4TH'];
function formation(){players.innerHTML='';const rows=[[34,39,45,51,57,63],[49,53,57,61,65,69]];rows.forEach((xs,r)=>xs.forEach((x,i)=>{const p=document.createElement('i');p.className='player '+(r?'def':'')+(r===0&&i===2?' qb':'');p.style.left=(x+(r?9:0))+'%';p.style.top=(r?29+(i%2)*8:70-(i%2)*9)+'%';players.appendChild(p)}))}formation();
function clock(){let m=Math.floor(seconds/60),s=seconds%60;$('#clock').textContent=m+':'+String(s).padStart(2,'0');$('#quarter').textContent=String(4-Math.floor((900-seconds)/900));if(seconds<=0){clearInterval(timer);active=false;toggle(false);$('#status').textContent='● FINAL WHISTLE';$('#result').innerHTML='Final score: <strong>Notre Dame '+home+' — '+away+' USC</strong>';$('#start').textContent='Play Again';$('#start').disabled=false}}
function toggle(on){document.querySelectorAll('.play').forEach(b=>b.disabled=!on);$('#start').disabled=on;$('#start').textContent=on?'GAME IN PROGRESS':'Start Game'}
function start(){home=away=0;down=1;toGo=10;spot=25;seconds=900;plays=0;active=true;$('#homeScore').textContent=$('#awayScore').textContent='0';$('#status').textContent='● GAME ON';$('#result').innerHTML='The crowd is on its feet. <strong>Make it count.</strong>';toggle(true);clock();clearInterval(timer);timer=setInterval(()=>{if(active&&seconds>0){seconds--;clock()}},1000);update()}
function update(){const s=Math.max(2,Math.min(96,8+(spot/100)*84));field.style.setProperty('--spot',s+'%');$('#down').textContent=downName[Math.min(down,4)];$('#toGo').textContent=toGo;$('#spotText').textContent=(spot<50?'OWN '+spot:'OPP '+(100-spot));$('#driveInfo').textContent=`Drive ${Math.floor(plays/4)+1} · ${downName[Math.min(down,4)]} & ${toGo}`}
function score(td){if(td){home+=7;$('#homeScore').textContent=home;toast('TOUCHDOWN, FIGHTING IRISH! +7');}spot=25;down=1;toGo=10;$('#result').innerHTML=td?'<strong>TOUCHDOWN!</strong> The Irish find the end zone. Ball back at the 25.':'Turnover on downs. The defense takes over.';update()}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1900)}
function runPlay(type){if(!active)return;plays++;let gain=0,detail='';if(type==='punt'){const net=38+Math.floor(Math.random()*16);detail=`A booming punt travels ${net} yards. The Irish defense takes over!`;toast('PUNT AWAY · DEFENSE, YOUR TURN');spot=25;down=1;toGo=10;$('#result').innerHTML='<strong>FIELD POSITION.</strong> '+detail;update();return}
if(type==='run'){gain=Math.floor(Math.random()*9)-1;detail=gain>0?`The line opens a crease — ${gain} yards on the ground.`:'The defense stuffs the run. No room up front.'}else if(type==='screen'){gain=Math.floor(Math.random()*11)-2;detail=gain>0?`Quick hands, good blocks — ${gain} yards after the catch.`:'The screen is read perfectly. Short gain.'}else{const roll=Math.random();gain=roll<.20?-2:roll<.54?Math.floor(Math.random()*5)-1:roll<.88?7+Math.floor(Math.random()*13):24+Math.floor(Math.random()*27);detail=gain<=0?'Pass incomplete! The crowd holds its breath.':`He finds his target! ${gain} yards through the air.`}
if(gain<0){down++;toGo=Math.min(10,toGo-gain)}else{spot+=gain;if(spot>=100){score(true);return}if(gain>=toGo){down=1;toGo=10;detail+=' First down, Irish!'}else{down++;toGo-=gain}}
if(down>4){score(false);return}$('#result').textContent=detail;update()}
$('#start').addEventListener('click',start);document.querySelectorAll('.play').forEach(b=>b.addEventListener('click',()=>runPlay(b.dataset.play)));document.addEventListener('keydown',e=>{if(!active)return;const map={'1':'run','2':'pass','3':'screen','4':'punt'};if(map[e.key])runPlay(map[e.key])});update();
})();
</script>
</body></html>
HTML
fi

# Publish the static build location for the preview controller.
run mkdir -p "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR is required}"
run node -e 'const fs=require("node:fs");const path=require("node:path");const project=process.cwd();const directory=path.resolve(project,"dist");if(!fs.existsSync(path.join(directory,"index.html")))throw new Error("Build output is missing dist/index.html");fs.writeFileSync(path.join(process.env.OPENCODE_WEB_DIR,"deployment-output.json"),JSON.stringify({project,directory}))'

# Serve the built directory on the controller-selected port; keep this process in the foreground.
exec /usr/bin/time -p node - "$BUILT_DIR" "$PORT" <<'SERVER'
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2]);
const port = Number(process.argv[3]);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon'};
http.createServer((req,res)=>{
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname); } catch { res.writeHead(400).end('Bad request'); return; }
  let file = path.resolve(root, '.' + pathname);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  try { if (fs.statSync(file).isDirectory()) file = path.join(file,'index.html'); const data = fs.readFileSync(file); res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(data); }
  catch { res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'}).end('Not found'); }
}).listen(port,'0.0.0.0',()=>console.log(`Legacy of the Fighting Irish ready at http://0.0.0.0:${port}`));
SERVER
