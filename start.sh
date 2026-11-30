#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)}"
PROJECT_DIR="$(cd "$PROJECT_DIR" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] || { echo "PORT must be numeric: $PORT" >&2; exit 1; }

run() { /usr/bin/time -p "$@"; }

if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    run npm ci --no-audit --no-fund
  else
    run npm install --no-audit --no-fund
  fi
  run node -e 'const p=require("./package.json"); if (!p.scripts?.build) { console.error("package.json must define a build script"); process.exit(1) }'
  run npm run build
  STATIC_DIR="$PROJECT_DIR/dist"
elif [[ -f dist/index.html ]]; then
  STATIC_DIR="$PROJECT_DIR/dist"
else
  run mkdir -p dist
  if [[ -f index.html ]]; then
    run cp index.html dist/index.html
    for asset in assets css js images; do
      [[ ! -e "$asset" ]] || run cp -R "$asset" dist/
    done
  else
    cat > dist/index.html <<'HTML'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta name="theme-color" content="#10121b"><title>Battle Rush — Neon Arena</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800;900&family=DM+Mono:wght@400;500&display=swap');
:root{color-scheme:dark;--bg:#10121b;--panel:#171a27;--line:#2b3041;--ink:#f6f7fb;--muted:#9299ac;--cyan:#6ef5db;--pink:#ff547c;--gold:#ffce66}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 50% -20%,#2a2440 0,transparent 58%),var(--bg);color:var(--ink);font-family:'Barlow Condensed',sans-serif;display:grid;place-items:center;padding:22px;overflow-x:hidden}.wrap{width:min(1100px,100%)}header{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}.brand{display:flex;gap:12px;align-items:center}.mark{width:42px;height:42px;border:1px solid #474056;background:linear-gradient(145deg,#392c4a,#1b2031);border-radius:12px;display:grid;place-items:center;color:var(--cyan);font-size:23px;box-shadow:0 0 24px #6ef5db18}.eyebrow,.mono{font-family:'DM Mono',monospace;text-transform:uppercase;letter-spacing:.13em;font-size:10px;color:var(--muted)}h1{font-size:clamp(26px,4vw,36px);line-height:.9;letter-spacing:.02em;margin:0;font-weight:900}h1 span{color:var(--cyan)}.status{font:11px 'DM Mono',monospace;letter-spacing:.1em;color:var(--cyan);display:flex;align-items:center;gap:8px}.dot{width:7px;height:7px;border-radius:50%;background:var(--cyan);box-shadow:0 0 10px var(--cyan)}.arena{border:1px solid var(--line);border-radius:16px;background:#141722;overflow:hidden;box-shadow:0 30px 90px #0007}.topbar{height:62px;padding:0 22px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);background:#191c29}.stats{display:flex;gap:clamp(14px,4vw,48px)}.stat label{display:block;color:var(--muted);font:9px 'DM Mono',monospace;letter-spacing:.13em}.stat b{font:700 19px 'DM Mono',monospace;line-height:1.5}.stat b.cyan{color:var(--cyan)}.stat b.gold{color:var(--gold)}.sound{border:1px solid var(--line);color:#c7cadd;background:#202332;border-radius:8px;padding:9px 13px;font:10px 'DM Mono',monospace;letter-spacing:.1em;cursor:pointer}.game{position:relative;background:linear-gradient(180deg,#141b2a,#111522);height:min(62vh,550px);min-height:330px;overflow:hidden}canvas{display:block;width:100%;height:100%;touch-action:none}.overlay{position:absolute;inset:0;display:grid;place-items:center;background:#10121b99;backdrop-filter:blur(4px);transition:opacity .2s}.overlay.hidden{opacity:0;pointer-events:none}.card{text-align:center;padding:26px;max-width:400px}.badge{display:inline-flex;border:1px solid #404354;border-radius:999px;padding:7px 11px;color:var(--cyan);font:9px 'DM Mono',monospace;letter-spacing:.14em}.card h2{font-size:clamp(43px,8vw,72px);line-height:.78;margin:19px 0 15px;font-weight:900;letter-spacing:-.02em;text-shadow:0 4px 35px #6ef5db28}.card h2 em{font-style:normal;color:var(--cyan)}.card p{color:#b4bac9;font-size:16px;line-height:1.4;margin:0 auto 20px;max-width:310px}.primary{border:0;border-radius:8px;background:var(--cyan);color:#111723;padding:13px 25px;font:800 16px 'Barlow Condensed',sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;box-shadow:0 7px 24px #6ef5db26;transition:transform .15s,filter .15s}.primary:hover{transform:translateY(-2px);filter:brightness(1.08)}.hint{font:9px 'DM Mono',monospace;color:#7e8599;letter-spacing:.08em;margin-top:14px}.footer{display:flex;align-items:center;justify-content:space-between;padding:15px 20px;color:#8f96a9;font:10px 'DM Mono',monospace;letter-spacing:.07em}.keys{display:flex;gap:6px;align-items:center}.key{border:1px solid #3b4050;border-bottom-width:2px;background:#222634;padding:4px 7px;border-radius:4px;color:#c5cada}.mobile-hint{display:none}
@media(max-width:600px){body{padding:14px 10px;align-items:start}.wrap{margin-top:5px}.brand .eyebrow{font-size:8px}header{margin-bottom:12px}.mark{width:36px;height:36px}.status{font-size:8px}.topbar{height:57px;padding:0 13px}.stats{gap:15px}.stat label{font-size:8px}.stat b{font-size:16px}.sound{padding:8px}.game{height:60vh;min-height:390px}.footer{padding:12px 13px;font-size:8px}.keys{display:none}.mobile-hint{display:block}}
</style></head>
<body><main class="wrap"><header><div class="brand"><div class="mark">✦</div><div><div class="eyebrow">Arcade survival / 01</div><h1>BATTLE <span>RUSH</span></h1></div></div><div class="status"><i class="dot"></i> ARENA ONLINE</div></header>
<section class="arena"><div class="topbar"><div class="stats"><div class="stat"><label>SCORE</label><b class="cyan" id="score">00000</b></div><div class="stat"><label>WAVE</label><b id="wave">01</b></div><div class="stat"><label>HULL</label><b class="gold" id="hull">♥♥♥</b></div><div class="stat"><label>BEST</label><b id="best">00000</b></div></div><button class="sound" id="sound">♫ SOUND ON</button></div>
<div class="game" id="game"><canvas id="arena" aria-label="Battle Rush game arena"></canvas><div class="overlay" id="overlay"><div class="card"><span class="badge">✦ &nbsp; SURVIVE THE RUSH</span><h2 id="headline">READY,<br><em>ACE?</em></h2><p id="message">Dodge the incoming drones. Take them out before they reach your line.</p><button class="primary" id="play">START RUN&nbsp; →</button><div class="hint">MOVE WITH ← → OR A / D &nbsp; · &nbsp; FIRE AUTOMATICALLY</div></div></div></div>
<div class="footer"><span>DESTROY HOSTILES · SURVIVE EACH WAVE</span><span class="keys"><i class="key">←</i><i class="key">→</i> OR <i class="key">A</i><i class="key">D</i> MOVE</span><span class="mobile-hint">DRAG TO MOVE</span></div></section></main>
<script>
(()=>{const canvas=document.querySelector('#arena'),ctx=canvas.getContext('2d'),game=document.querySelector('#game'),overlay=document.querySelector('#overlay'),scoreEl=document.querySelector('#score'),waveEl=document.querySelector('#wave'),hullEl=document.querySelector('#hull'),bestEl=document.querySelector('#best'),play=document.querySelector('#play'),soundBtn=document.querySelector('#sound');let w=0,h=0,raf=0,running=false,score=0,hull=3,wave=1,player,shots=[],enemies=[],sparks=[],keys={},last=0,spawn=0,best=+(localStorage.getItem('battle-rush-best')||0),sound=true,audio;
bestEl.textContent=String(best).padStart(5,'0');function resize(){const r=game.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);w=r.width;h=r.height;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);if(player)player.x=Math.min(w-25,Math.max(25,player.x))}new ResizeObserver(resize).observe(game);resize();
function tone(f=520,d=.06,type='sine',vol=.025){if(!sound)return;try{audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch{}}
function start(){cancelAnimationFrame(raf);score=0;hull=3;wave=1;shots=[];enemies=[];sparks=[];keys={};player={x:w/2,y:h-48,cool:0};spawn=.4;running=true;overlay.classList.add('hidden');updateStats();last=performance.now();raf=requestAnimationFrame(loop);tone(660,.1)}play.onclick=()=>start();soundBtn.onclick=()=>{sound=!sound;soundBtn.textContent=sound?'♫ SOUND ON':'♫ SOUND OFF';tone(440,.07)};window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys[e.key.toLowerCase()]=true;if(!running&&(e.key==='Enter'||e.key===' '))start()});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let pointer=null;canvas.addEventListener('pointerdown',e=>{pointer=canvas.getBoundingClientRect();canvas.setPointerCapture(e.pointerId);if(running)player.x=e.clientX-pointer.left});canvas.addEventListener('pointermove',e=>{if(pointer&&running)player.x=Math.max(22,Math.min(w-22,e.clientX-pointer.left))});canvas.addEventListener('pointerup',()=>pointer=null);function updateStats(){scoreEl.textContent=String(score).padStart(5,'0');waveEl.textContent=String(wave).padStart(2,'0');hullEl.innerHTML='♥'.repeat(hull)+'<span style="color:#464958">'+'♥'.repeat(3-hull)+'</span>';bestEl.textContent=String(best).padStart(5,'0')}
function burst(x,y,color,n=8){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=30+Math.random()*180;sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:.35+Math.random()*.35,color})}}
function spawnEnemy(){const heavy=Math.random()<Math.min(.28,.08+wave*.018);enemies.push({x:25+Math.random()*(w-50),y:-25,r:heavy?15:11,hp:heavy?2:1,heavy,speed:45+wave*8+Math.random()*30,phase:Math.random()*6.28})}
function loop(now){if(!running)return;const dt=Math.min(.035,(now-last)/1000);last=now;ctx.clearRect(0,0,w,h);
// neon grid and drifting stars
ctx.strokeStyle='#ffffff08';ctx.lineWidth=1;for(let x=0;x<w;x+=42){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=(now*.018)%42;y<h;y+=42){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}for(let i=0;i<34;i++){const x=(i*173.7)%w,y=(i*97.3+now*.014)%h;ctx.fillStyle=`rgba(157,191,255,${.18+Math.sin(now*.001+i)*.12})`;ctx.fillRect(x,y,1.5,1.5)}
if(keys.arrowleft||keys.a)player.x-=300*dt;if(keys.arrowright||keys.d)player.x+=300*dt;player.x=Math.max(22,Math.min(w-22,player.x));player.cool-=dt;if(player.cool<=0){shots.push({x:player.x,y:player.y-15,vy:-490});player.cool=.22;tone(700,.025,'triangle',.008)}spawn-=dt;if(spawn<=0){spawnEnemy();spawn=Math.max(.24,1.05-wave*.075)}
for(const s of shots){s.y+=s.vy*dt;ctx.fillStyle='#6ef5db';ctx.shadowColor='#6ef5db';ctx.shadowBlur=12;ctx.fillRect(s.x-2,s.y-8,4,13);ctx.shadowBlur=0}shots=shots.filter(s=>s.y>-20);
for(const e of enemies){e.y+=e.speed*dt;e.x+=Math.sin(now*.0018+e.phase)*22*dt;ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.sin(now*.002+e.phase)*.12);ctx.shadowColor=e.heavy?'#ff547c':'#bd7bff';ctx.shadowBlur=15;ctx.fillStyle=e.heavy?'#ff547c':'#bd7bff';ctx.beginPath();ctx.moveTo(0,e.r);ctx.lineTo(-e.r*.82,-e.r*.65);ctx.lineTo(0,-e.r*.2);ctx.lineTo(e.r*.82,-e.r*.65);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.fillRect(-2,-3,4,3);ctx.restore();for(const s of shots){if(!s.hit&&Math.hypot(s.x-e.x,s.y-e.y)<e.r+5){s.hit=true;e.hp--;burst(e.x,e.y,'#6ef5db',3);if(e.hp<=0){e.dead=true;score+=e.heavy?30:10;burst(e.x,e.y,e.heavy?'#ff547c':'#bd7bff',e.heavy?15:9);tone(e.heavy?260:380,.09,'square',.018)}}}if(e.y>h-34&&!e.dead){e.dead=true;hull--;burst(e.x,h-32,'#ff547c',12);tone(130,.2,'sawtooth',.045);updateStats();if(hull<=0)end()}}
enemies=enemies.filter(e=>!e.dead&&e.y<h+30);shots=shots.filter(s=>!s.hit);for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt;ctx.globalAlpha=Math.max(0,p.t*2);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3)}ctx.globalAlpha=1;sparks=sparks.filter(p=>p.t>0);
// player ship
ctx.save();ctx.translate(player.x,player.y);ctx.shadowColor='#6ef5db';ctx.shadowBlur=20;ctx.fillStyle='#6ef5db';ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(15,13);ctx.lineTo(0,8);ctx.lineTo(-15,13);ctx.closePath();ctx.fill();ctx.fillStyle='#d5fff8';ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(4,5);ctx.lineTo(-4,5);ctx.fill();ctx.restore();if(score>=wave*100){wave++;tone(880,.12);updateStats()}scoreEl.textContent=String(score).padStart(5,'0');raf=requestAnimationFrame(loop)}
function end(){running=false;if(score>best){best=score;localStorage.setItem('battle-rush-best',best)}updateStats();document.querySelector('#headline').innerHTML='RUN<br><em>OVER</em>';document.querySelector('#message').textContent=`You scored ${score} points and reached wave ${String(wave).padStart(2,'0')}. Ready to jump back in?`;play.textContent='RUN IT BACK  →';overlay.classList.remove('hidden')}
// draw a living attract screen before play
function idle(){if(running)return;ctx.clearRect(0,0,w,h);for(let i=0;i<30;i++){const x=(i*173.7)%w,y=(i*97.3+performance.now()*.012)%h;ctx.fillStyle='#aebefb33';ctx.fillRect(x,y,2,2)}raf=requestAnimationFrame(idle)}idle();
})();
</script></body></html>
HTML
  fi
  STATIC_DIR="$PROJECT_DIR/dist"
fi

[[ -f "$STATIC_DIR/index.html" ]] || { echo "Built static directory is missing index.html: $STATIC_DIR" >&2; exit 1; }
STATIC_DIR="$(cd "$STATIC_DIR" && pwd)"
run mkdir -p /home/runner/work/_temp/omgithub-web
run node -e 'const fs=require("node:fs");fs.writeFileSync("/home/runner/work/_temp/omgithub-web/deployment-output.json",JSON.stringify({project:process.argv[1],directory:process.argv[2]}))' "$PROJECT_DIR" "$STATIC_DIR"
echo "Serving $STATIC_DIR on 0.0.0.0:$PORT"
run python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$STATIC_DIR"
