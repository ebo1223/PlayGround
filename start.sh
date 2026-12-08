#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT
WEB_META_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
STATIC_DIR="$PROJECT_DIR/dist"

timed() { /usr/bin/time -p "$@"; }

timed mkdir -p "$WEB_META_DIR"

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    timed npm ci --no-audit --no-fund
  else
    timed npm install --no-audit --no-fund
  fi
  HAS_BUILD="$(node -e "const p=require('./package.json'); process.stdout.write(p.scripts?.build ? 'yes' : 'no')")"
  if [[ "$HAS_BUILD" == yes ]]; then
    timed npm run build
  elif [[ -f "$PROJECT_DIR/index.html" ]]; then
    timed mkdir -p "$STATIC_DIR"
    timed cp "$PROJECT_DIR/index.html" "$STATIC_DIR/index.html"
  else
    echo 'package.json has no build script and no root index.html.' >&2
    exit 1
  fi
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  timed mkdir -p "$STATIC_DIR"
  timed cp "$PROJECT_DIR/index.html" "$STATIC_DIR/index.html"
else
  # A self-contained static fallback keeps a fresh checkout runnable without
  # external packages; its generated artifact remains inside the project.
  timed mkdir -p "$STATIC_DIR"
  timed tee "$STATIC_DIR/index.html" >/dev/null <<'HTML'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta name="theme-color" content="#101016">
<title>Combat Masters — Neon Brawl</title>
<style>
:root{color-scheme:dark;--cyan:#62f5e5;--pink:#ff4d8d;--ink:#101016;--muted:#8b8999}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% -20%,#363046 0,#17151e 44%,#0d0d12 100%);color:#fff;font:14px/1.4 Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif;min-height:100vh;display:flex;justify-content:center}.shell{width:min(1120px,100%);padding:22px 24px 18px}.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}.brand{font-weight:950;letter-spacing:.13em;font-size:13px}.brand b{color:var(--cyan)}.live{color:#aaa7b5;font-size:11px;letter-spacing:.17em}.live i{display:inline-block;width:7px;height:7px;background:#67f5a1;box-shadow:0 0 12px #67f5a1;border-radius:50%;margin-right:7px}.heading{display:flex;justify-content:space-between;align-items:end;margin:0 0 14px}.eyebrow{font-size:10px;font-weight:800;letter-spacing:.25em;color:var(--cyan);text-transform:uppercase}.heading h1{font-size:clamp(23px,4vw,36px);line-height:1;margin:7px 0 0;letter-spacing:-.05em}.round{font-size:10px;letter-spacing:.17em;color:#c7c3d0;text-align:right}.arena{position:relative;overflow:hidden;border:1px solid #494453;border-radius:11px;background:#17121f;box-shadow:0 24px 80px #0008,inset 0 1px #ffffff12}.hud{position:absolute;z-index:2;left:4%;right:4%;top:20px;display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:start;pointer-events:none}.fighter-name{display:flex;justify-content:space-between;gap:10px;margin-bottom:7px;font-size:11px;font-weight:850;letter-spacing:.1em}.fighter-name small{font-weight:600;color:#aaa5b7}.health{height:9px;padding:2px;background:#09090e;border:1px solid #aaa2b933;border-radius:2px;transform:skewX(-12deg)}.health span{display:block;width:100%;height:100%;background:linear-gradient(90deg,#2bd6d3,#87ffe4);border-radius:1px;transition:width .15s}.enemy-hud .fighter-name{flex-direction:row-reverse}.enemy-hud .health span{margin-left:auto;background:linear-gradient(90deg,#ff9c6c,#ff438f)}.vs{font-size:12px;font-style:italic;font-weight:950;color:#fff8;margin-top:3px}.score{position:absolute;top:78px;left:50%;transform:translateX(-50%);z-index:2;font-size:10px;letter-spacing:.2em;color:#f8eab9;text-shadow:0 1px 8px #000}.canvas-wrap{aspect-ratio:1000/520;width:100%}canvas{width:100%;height:100%;display:block}.bottom{display:flex;justify-content:space-between;align-items:center;color:#8e8b99;font-size:10px;letter-spacing:.08em;margin-top:14px}.keys{display:flex;gap:7px;align-items:center}.key{border:1px solid #ffffff27;border-bottom-width:2px;border-radius:4px;padding:4px 7px;color:#d7d3de;font-size:9px;white-space:nowrap}.hint{color:#b4afc0}.mobile-controls{display:none;justify-content:space-between;align-items:center;gap:16px;margin-top:10px;touch-action:none}.cluster{display:flex;gap:8px}.touch{width:54px;height:48px;border:1px solid #ffffff2b;border-radius:10px;background:#201e29;color:#fff;font-weight:800;touch-action:none}.touch.hit{border-color:#ff4d8d80;color:#ff9cbd}.touch.move{border-color:#62f5e580;color:#a6fff4}.overlay{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(#12111b55,#12111bcc);z-index:3;transition:opacity .2s}.overlay.hidden{opacity:0;pointer-events:none}.card{text-align:center;padding:24px}.card .tag{font-size:10px;letter-spacing:.25em;color:var(--cyan);font-weight:800}.card h2{margin:7px 0 5px;font-size:clamp(24px,5vw,43px);letter-spacing:-.06em;text-shadow:0 3px 22px #000}.card p{margin:0 0 18px;color:#c3bfce;font-size:12px}.start{border:0;border-radius:5px;padding:12px 23px;background:var(--cyan);color:#101016;text-transform:uppercase;letter-spacing:.13em;font-weight:950;cursor:pointer;box-shadow:0 0 28px #62f5e555}.start:hover{transform:translateY(-1px);filter:brightness(1.08)}
@media(max-width:650px){.shell{padding:14px 12px}.top{margin-bottom:13px}.live{font-size:9px}.heading{margin-bottom:10px}.round{font-size:8px}.hud{top:12px;gap:7px}.fighter-name{font-size:9px;margin-bottom:5px}.fighter-name small{font-size:8px}.health{height:7px}.score{top:52px;font-size:8px}.arena{border-radius:8px}.bottom{margin-top:10px;font-size:9px}.keys{display:none}.mobile-controls{display:flex}.touch{width:47px;height:43px}.hint{font-size:9px}}
</style>
</head>
<body><main class="shell">
<header class="top"><div class="brand">CM<span style="color:#fff8"> //</span> <b>COMBAT MASTERS</b></div><div class="live"><i></i>NEON DISTRICT · LIVE</div></header>
<section class="heading"><div><div class="eyebrow">Arcade combat · 01</div><h1>NEON BRAWL</h1></div><div class="round">BEST OF THREE<br><strong>ROUND <span id="round">01</span></strong></div></section>
<section class="arena" aria-label="Combat arena">
<div class="hud"><div><div class="fighter-name"><span>VOLT</span><small>PLAYER 1</small></div><div class="health"><span id="playerHealth"></span></div></div><div class="vs">VS</div><div class="enemy-hud"><div class="fighter-name"><span>SHADOW</span><small>CPU · LV 01</small></div><div class="health"><span id="enemyHealth"></span></div></div></div>
<div class="score">WINS <span id="wins">0</span> &nbsp;·&nbsp; TIME <span id="timer">60</span></div>
<div class="canvas-wrap"><canvas id="game" width="1000" height="520" aria-label="Fight in the neon arena"></canvas></div>
<div class="overlay" id="overlay"><div class="card"><div class="tag">THE UNDERGROUND CHAMPIONSHIP</div><h2 id="message">READY TO FIGHT?</h2><p id="submessage">One arena. One champion. Make your move.</p><button class="start" id="start">Start</button></div></div>
</section>
<footer class="bottom"><span class="hint">Land hits. Watch your distance. Claim the arena.</span><div class="keys"><span class="key">A / D MOVE</span><span class="key">W JUMP</span><span class="key">J PUNCH</span><span class="key">K KICK</span></div><span>© CM FIGHT CLUB</span></footer>
<div class="mobile-controls"><div class="cluster"><button class="touch move" data-key="a">◀</button><button class="touch move" data-key="d">▶</button></div><div class="cluster"><button class="touch hit" data-key="j">PUNCH</button><button class="touch hit" data-key="k">KICK</button></div></div>
</main>
<script>
(()=>{const c=document.querySelector('#game'),x=c.getContext('2d'),overlay=document.querySelector('#overlay'),start=document.querySelector('#start'),keys={};let p={x:300,hp:100,attack:0,face:1},e={x:700,hp:100,attack:0,face:-1},running=false,frame=0,time=60,wins=0,last=performance.now(),timer=0;
const ground=410;function key(k,on){keys[k]=on}addEventListener('keydown',ev=>{const k=ev.key.toLowerCase();if([' ','arrowleft','arrowright','arrowup'].includes(k))ev.preventDefault();key(k,true);if(k==='j'||k==='k')hit(p,k==='j'?22:32)});addEventListener('keyup',ev=>key(ev.key.toLowerCase(),false));document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',ev=>{ev.preventDefault();b.setPointerCapture(ev.pointerId);key(k,true);if(k==='j'||k==='k')hit(p,k==='j'?22:32)});for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>key(k,false))});
function hit(f,range){if(!running||f.attack>0)return;f.attack=18;const target=f===p?e:p;if(Math.abs(f.x-target.x)<range+55){target.hp=Math.max(0,target.hp-(range===22?8:13));target.flash=8;if(f===p)target.x+=f.face*10}}
function drawFighter(f,color,accent,isPlayer){const y=ground, bob=Math.sin(frame*.09+(isPlayer?0:1))*2, glow=x.createRadialGradient(f.x,y-90,4,f.x,y-70,105);glow.addColorStop(0,accent+'30');glow.addColorStop(1,accent+'00');x.fillStyle=glow;x.beginPath();x.ellipse(f.x,y-70,110,110,0,0,Math.PI*2);x.fill();x.save();x.translate(f.x,y+bob);x.scale(f.face,1);if(f.flash>0)x.globalAlpha=.55;x.shadowColor=accent;x.shadowBlur=15;x.fillStyle=color;
// silhouette body, head, limbs
x.beginPath();x.arc(0,-111,23,0,Math.PI*2);x.fill();x.fillRect(-21,-87,42,61);x.fillStyle=accent;x.fillRect(-21,-55,42,8);x.fillStyle=color;
const arm=f.attack>0?Math.max(0,1-f.attack/18):0;x.save();x.translate(13,-77);x.rotate(-.25-arm*1.1);x.fillRect(-2,0,14,39);x.fillRect(7,29,25+arm*35,12);x.restore();x.save();x.translate(-14,-77);x.rotate(.12);x.fillRect(-6,0,12,39);x.restore();x.fillRect(-19,-29,15,37);x.fillRect(5,-29,15,37);x.fillStyle=accent;x.fillRect(-24,4,27,9);x.fillRect(4,4,27,9);x.restore();x.restore()}
function background(){const g=x.createLinearGradient(0,0,0,520);g.addColorStop(0,'#191527');g.addColorStop(.58,'#292035');g.addColorStop(1,'#111119');x.fillStyle=g;x.fillRect(0,0,1000,520);x.fillStyle='#ff4d8d';x.globalAlpha=.1;x.fillRect(160,105,4,230);x.fillRect(836,88,3,240);x.globalAlpha=1;for(let i=0;i<8;i++){const xx=i*150-30;x.fillStyle=i%2?'#ffffff08':'#62f5e509';x.fillRect(xx,160,52,170)}x.strokeStyle='#d9bbff22';x.lineWidth=1;x.beginPath();x.moveTo(0,ground);x.lineTo(1000,ground);x.stroke();for(let i=0;i<12;i++){x.strokeStyle='#62f5e512';x.beginPath();x.moveTo(500,ground);x.lineTo(i*100-50,520);x.stroke()}x.fillStyle='#0b0b10';x.fillRect(0,ground+8,1000,112);x.strokeStyle='#62f5e52a';for(let i=0;i<18;i++){x.beginPath();x.moveTo(i*75,ground+9);x.lineTo(i*75-45,520);x.stroke()}x.fillStyle='#fff';x.globalAlpha=.4;for(let i=0;i<40;i++){const xx=(i*173+frame*.16)%1000, yy=(i*71)%235;x.fillRect(xx,yy,2,2)}x.globalAlpha=1}
function draw(){background();drawFighter(e,'#ffd7e6','#ff4d8d',false);drawFighter(p,'#c7fff8','#62f5e5',true);document.querySelector('#playerHealth').style.width=p.hp+'%';document.querySelector('#enemyHealth').style.width=e.hp+'%';document.querySelector('#timer').textContent=String(time).padStart(2,'0');document.querySelector('#wins').textContent=wins}
function end(won){running=false;if(won)wins++;document.querySelector('#message').textContent=won?'YOU WIN':'KNOCKED OUT';document.querySelector('#submessage').textContent=won?'The district is yours. Run it back.':'Reset, get in close, and strike again.';start.textContent='Fight again';overlay.classList.remove('hidden')}
function loop(now){const dt=Math.min((now-last)/16.67,2);last=now;frame+=dt;if(running){if(keys.a||keys.arrowleft){p.x-=4*dt;p.face=-1}if(keys.d||keys.arrowright){p.x+=4*dt;p.face=1}p.x=Math.max(50,Math.min(950,p.x));p.attack=Math.max(0,p.attack-dt);e.attack=Math.max(0,e.attack-dt);if(e.flash>0)e.flash-=dt;if(p.flash>0)p.flash-=dt;
if(Math.abs(e.x-p.x)>78)e.x+=Math.sign(p.x-e.x)*1.25*dt;e.face=e.x>p.x?-1:1;if(Math.abs(e.x-p.x)<88&&Math.random()<.018*dt)hit(e,Math.random()<.5?22:32);if(--timerTick<=0){time=Math.max(0,time-1);timerTick=60;if(time===0)end(p.hp>=e.hp)}draw()}else draw();requestAnimationFrame(loop)}let timerTick=60;
start.addEventListener('click',()=>{p={x:300,hp:100,attack:0,face:1};e={x:700,hp:100,attack:0,face:-1};time=60;timerTick=60;document.querySelector('#round').textContent=String(wins+1).padStart(2,'0');running=true;overlay.classList.add('hidden')});draw();requestAnimationFrame(loop)})();
</script></body></html>
HTML
fi

if [[ ! -f "$STATIC_DIR/index.html" ]]; then
  echo "Build output is missing $STATIC_DIR/index.html" >&2
  exit 1
fi

timed env PROJECT_DIR="$PROJECT_DIR" STATIC_DIR="$STATIC_DIR" node -e 'const fs=require("node:fs"),path=require("node:path");const dir=process.env.OPENCODE_WEB_DIR||"/home/runner/work/_temp/omgithub-web";fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,"deployment-output.json"),JSON.stringify({project:path.resolve(process.env.PROJECT_DIR),directory:path.resolve(process.env.STATIC_DIR)}));'

echo "Serving $STATIC_DIR on 0.0.0.0:$PORT"
timed python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$STATIC_DIR"
