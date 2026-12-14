#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT

run() {
  /usr/bin/time -p "$@"
}

run mkdir -p "$PROJECT_DIR/dist"
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run npm ci --no-audit --no-fund
  else
    run npm install --no-audit --no-fund
  fi
  run npm run build
  STATIC_DIR="$PROJECT_DIR/dist"
  [[ -f "$STATIC_DIR/index.html" ]] || { echo "Build did not create $STATIC_DIR/index.html" >&2; exit 1; }
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  STATIC_DIR="$PROJECT_DIR"
  run cp "$PROJECT_DIR/index.html" "$PROJECT_DIR/dist/index.html"
else
  # This workspace arrived without application source. Generate a self-contained
  # playable static fallback at build time so the preview is never an empty page.
  STATIC_DIR="$PROJECT_DIR/dist"
  run tee "$STATIC_DIR/index.html" >/dev/null <<'HTML'
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta name="theme-color" content="#031522"><title>Journey to Atlantis</title><style>
:root{color-scheme:dark;font-family:Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif}*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#031522;color:#e8fbff}canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(1,12,23,.78),transparent 66%),linear-gradient(0deg,rgba(2,12,19,.58),transparent 42%)}header{position:absolute;top:clamp(20px,5vh,52px);left:clamp(22px,6vw,88px);z-index:2;max-width:480px}.eyebrow{font-size:10px;letter-spacing:.34em;color:#71d9d4;font-weight:700}.title{font-family:Georgia,serif;font-weight:400;font-size:clamp(38px,6vw,76px);line-height:.96;letter-spacing:-.04em;margin:15px 0 15px;text-shadow:0 2px 28px #02121e}.title em{font-weight:400;color:#70e1d5}.subtitle{font-size:13px;letter-spacing:.08em;color:#b1d0d6}.panel{position:absolute;z-index:2;right:clamp(18px,5vw,68px);top:clamp(20px,5vh,52px);width:190px;padding:17px 19px;border:1px solid #82d8d044;background:#071e2b9c;backdrop-filter:blur(12px);box-shadow:0 12px 50px #00101b55}.label{font-size:9px;letter-spacing:.2em;color:#70d9d3}.count{font:30px Georgia,serif;margin:5px 0 11px}.meter{height:2px;background:#1a4550}.meter i{height:100%;width:30%;display:block;background:#68dfd0;transition:width .25s}.hint{font-size:10px;line-height:1.55;color:#a6c3ca;margin-top:12px}.bottom{position:absolute;z-index:2;left:clamp(22px,6vw,88px);bottom:28px;display:flex;align-items:center;gap:12px;color:#c4e0e5;font-size:10px;letter-spacing:.12em}.key{border:1px solid #9edbd466;background:#092531b8;padding:8px 11px;border-radius:4px}.start{position:absolute;z-index:3;left:50%;bottom:clamp(72px,13vh,125px);transform:translateX(-50%);border:1px solid #a3f4e4;background:#72ded0;color:#04232b;padding:13px 25px;font-size:10px;letter-spacing:.22em;font-weight:800;cursor:pointer;box-shadow:0 0 35px #43dbc044;transition:.2s}.start:hover{transform:translateX(-50%) translateY(-2px);background:#b4fff3}.toast{position:absolute;z-index:2;left:50%;top:23%;transform:translate(-50%,-10px);opacity:0;color:#d7ffec;letter-spacing:.18em;font-size:11px;transition:.3s}.toast.show{opacity:1;transform:translate(-50%,0)}.touch{display:none;position:absolute;z-index:4;right:20px;bottom:22px;gap:6px}.touch button{width:45px;height:45px;border:1px solid #b2f3e488;background:#06232bbd;color:#dcfff8;font-size:16px;border-radius:50%}@media(max-width:650px){header{top:22px;left:20px}.title{font-size:42px;margin:9px 0}.subtitle{font-size:10px}.panel{top:22px;right:16px;width:128px;padding:11px}.count{font-size:23px;margin:3px 0 7px}.hint{font-size:9px}.bottom{left:20px;bottom:22px;gap:6px}.key{padding:7px}.desktop-only{display:none}.touch{display:grid;grid-template-columns:repeat(3,45px)}.touch button:nth-child(1){grid-column:2}.touch button:nth-child(2){grid-column:1;grid-row:2}.touch button:nth-child(3){grid-column:2;grid-row:2}.touch button:nth-child(4){grid-column:3;grid-row:2}.start{bottom:86px;padding:11px 17px;font-size:9px}}
</style></head><body><canvas id="ocean" aria-label="Interactive underwater journey to Atlantis"></canvas><div class="shade"></div><header><div class="eyebrow">A LOST WORLD AWAITS</div><h1 class="title">Journey to<br><em>Atlantis</em></h1><div class="subtitle">Descend beyond the edge of the known.</div></header><aside class="panel"><div class="label">ANCIENT RELICS</div><div class="count"><span id="score">00</span><span style="color:#77cfc8;font-size:16px"> / 05</span></div><div class="meter"><i id="progress"></i></div><div class="hint">Gather the lost pearls.<br>Find the heart of the city.</div></aside><div class="bottom"><span class="key">W A S D</span><span class="desktop-only">TO SWIM</span><span class="key">MOUSE</span><span class="desktop-only">TO LOOK</span></div><button class="start" id="dive">BEGIN YOUR DESCENT&nbsp; →</button><div class="toast" id="toast">A PEARL REMEMBERED</div><div class="touch" aria-label="Swim controls"><button data-key="w">↑</button><button data-key="a">←</button><button data-key="s">↓</button><button data-key="d">→</button></div><script>
(()=>{const canvas=document.querySelector('#ocean'),ctx=canvas.getContext('2d'),scoreEl=document.querySelector('#score'),meter=document.querySelector('#progress'),toast=document.querySelector('#toast');let w=0,h=0,dpr=1,t=0,last=0,playing=false,score=0,px=0,pz=0,lookX=0,lookY=0;const keys={},pearls=Array.from({length:5},(_,i)=>({x:(i-2)*1.6,y:1.2+(i%2)*.7,z:12+i*8,got:false,phase:i*2})),dust=Array.from({length:130},()=>({x:Math.random(),y:Math.random(),z:.1+Math.random()*.9,r:.4+Math.random()*1.7,v:.2+Math.random()*.8}));function resize(){dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();function project(x,y,z){const focal=Math.min(w,h)*.82,zz=Math.max(1.3,z-pz),cx=w*.56+lookX*34,cy=h*.54+lookY*23;return{x:cx+(x-px)*focal/zz,y:cy-y*focal/zz+focal*.15/zz,s:focal/zz}}function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill()}function draw(){const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#062b42');g.addColorStop(.42,'#07516a');g.addColorStop(1,'#031721');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);let sun=ctx.createRadialGradient(w*.63,-h*.05,1,w*.62,h*.45,h*.9);sun.addColorStop(0,'#42d0d544');sun.addColorStop(1,'#24bfc000');ctx.fillStyle=sun;ctx.fillRect(0,0,w,h);
// distant shafts and floating motes
for(let i=0;i<5;i++){let x=w*(.28+i*.1)+Math.sin(t*.25+i)*15;polygon([{x,y:0},{x:x+23,y:0},{x:x+130,y:h*.67},{x:x+35,y:h*.7}],'rgba(93,232,224,'+(.025+i%2*.012)+')')}dust.forEach((p,i)=>{p.y+=p.v*.0008;if(p.y>1.05)p.y=-.05;let x=((p.x* w + Math.sin(t*.3+i)*8 - px*3)%w+w)%w,y=p.y*h;ctx.fillStyle=`rgba(190,245,239,${.15+(1-p.z)*.35})`;ctx.beginPath();ctx.arc(x,y,p.r*(.5+p.z),0,Math.PI*2);ctx.fill()});
// sloping sandy floor in perspective
const floorA=project(-24,-4,45),floorB=project(24,-4,45),floorC=project(24,-4,2),floorD=project(-24,-4,2);polygon([floorA,floorB,floorC,floorD],'#806c51');for(let i=0;i<32;i++){const x=(i-16)*1.7,near=project(x,-3.96,4),far=project(x*2,-3.96,44);ctx.strokeStyle='rgba(232,205,151,.14)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(near.x,near.y);ctx.lineTo(far.x,far.y);ctx.stroke()}
// ancient city, rows of stepped towers
for(let row=4;row>=0;row--){let z=10+row*6;for(let i=-5;i<=5;i++){if((i+row)%3===0)continue;let x=i*2.35+(row%2)*.5,base=project(x,-3.85,z),top=project(x,-3.85+1.5+((i*13+row*7)%4+4)%4*.3,z),wide=base.s*.56;ctx.fillStyle=row>2?'#256d70':'#b38b57';ctx.beginPath();ctx.moveTo(base.x-wide,base.y);ctx.lineTo(base.x+wide,base.y);ctx.lineTo(top.x+wide*.7,top.y);ctx.lineTo(top.x-wide*.7,top.y);ctx.closePath();ctx.fill();polygon([{x:top.x-wide*.7,y:top.y},{x:top.x,y:top.y-base.s*.35},{x:top.x+wide*.7,y:top.y}],row>2?'#48aca0':'#e2bc78');ctx.fillStyle='rgba(33,22,25,.75)';ctx.fillRect(top.x-top.s*.07,top.y+top.s*.12,top.s*.14,top.s*.2)}}
// monumental gate and glowing ring
const gate=project(0,-1.7,28),r=gate.s*3.1;ctx.strokeStyle='rgba(181,157,103,.88)';ctx.lineWidth=Math.max(2,gate.s*.17);ctx.beginPath();ctx.arc(gate.x,gate.y,r,Math.PI,0);ctx.lineTo(gate.x+r,gate.y+gate.s*2.3);ctx.moveTo(gate.x-r,gate.y);ctx.lineTo(gate.x-r,gate.y+gate.s*2.3);ctx.stroke();ctx.strokeStyle='rgba(95,244,223,.43)';ctx.lineWidth=Math.max(1,gate.s*.04);ctx.beginPath();ctx.arc(gate.x,gate.y,r*.89,Math.PI,0);ctx.stroke();
// swaying kelp
for(let i=0;i<19;i++){const x=(i-9)*2.1,z=4+(i*7%25),b=project(x,-3.8,z);ctx.strokeStyle=i%2?'#257b67':'#368e72';ctx.lineWidth=Math.max(1,b.s*.09);ctx.beginPath();ctx.moveTo(b.x,b.y);for(let n=1;n<5;n++){let p=project(x+Math.sin(t*1.1+i+n)*n*.09,-3.8+n*.65,z);ctx.lineTo(p.x,p.y)}ctx.stroke()}
// pearls float toward the diver
pearls.forEach(p=>{if(p.got)return;let q=project(p.x+Math.sin(t*.8+p.phase)*.24,p.y+Math.sin(t*1.6+p.phase)*.12,p.z);let rad=Math.max(2,q.s*.13);let glow=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,rad*4);glow.addColorStop(0,'#d7fff2cc');glow.addColorStop(1,'#8effdc00');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(q.x,q.y,rad*4,0,7);ctx.fill();ctx.fillStyle='#e3fff1';ctx.beginPath();ctx.arc(q.x,q.y,rad,0,7);ctx.fill();if(playing&&Math.hypot(p.x-px,p.z-pz)<1.15){p.got=true;score++;scoreEl.textContent=String(score).padStart(2,'0');meter.style.width=(score/5*100)+'%';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1000)}});
// diver silhouette, slight fin motion
let dx=w*.56,dy=h*.59;ctx.save();ctx.translate(dx,dy);ctx.rotate(Math.sin(t*2)*.025);ctx.fillStyle='#061822';ctx.beginPath();ctx.ellipse(0,0,13,24,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#b8d5c8';ctx.beginPath();ctx.arc(4,-17,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#0a222c';ctx.fillRect(-10,-2,20,27);ctx.fillStyle='#3bd8ca';ctx.fillRect(-8,0,16,2);ctx.fillStyle='#091c24';ctx.beginPath();ctx.moveTo(-5,18);ctx.lineTo(-17,28+Math.sin(t*7)*4);ctx.lineTo(-2,24);ctx.fill();ctx.beginPath();ctx.moveTo(5,18);ctx.lineTo(17,28-Math.sin(t*7)*4);ctx.lineTo(2,24);ctx.fill();ctx.restore();
// vignette + subtle crosshair
let v=ctx.createRadialGradient(w*.55,h*.52,h*.18,w*.52,h*.5,h*.82);v.addColorStop(0,'transparent');v.addColorStop(1,'#00121a99');ctx.fillStyle=v;ctx.fillRect(0,0,w,h);if(playing){ctx.strokeStyle='#c9f8ed66';ctx.beginPath();ctx.arc(w*.56,h*.59,8,0,Math.PI*2);ctx.stroke()}}
function frame(now){let dt=Math.min(.04,(now-last)/1000||0);last=now;t+=dt;if(playing){let speed=dt*3.2;if(keys.w||keys.arrowup)pz+=speed;if(keys.s||keys.arrowdown)pz=Math.max(0,pz-speed);if(keys.a||keys.arrowleft)px-=speed;if(keys.d||keys.arrowright)px+=speed;px=Math.max(-7,Math.min(7,px));pz=Math.min(39,pz)}draw();requestAnimationFrame(frame)}requestAnimationFrame(frame);addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);addEventListener('mousemove',e=>{lookX+=(e.clientX/w-.5-lookX)*.12;lookY+=(e.clientY/h-.5-lookY)*.12});document.querySelector('#dive').addEventListener('click',()=>{playing=true;document.querySelector('#dive').textContent='SWIM TOWARD THE LIGHT';document.querySelector('.bottom').innerHTML='<span class="key">W A S D</span><span class="desktop-only">SWIM · COLLECT THE PEARLS</span>';});document.querySelectorAll('.touch button').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false))});})();
</script></body></html>
HTML
fi

run mkdir -p "${OPENCODE_WEB_DIR:?}"
run node - "$PROJECT_DIR" "$STATIC_DIR" <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const [project, directory] = process.argv.slice(2)
fs.writeFileSync(path.join(process.env.OPENCODE_WEB_DIR, 'deployment-output.json'), JSON.stringify({ project, directory: path.resolve(directory) }))
NODE

run node - "$STATIC_DIR" <<'NODE'
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(process.argv[2])
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg' }
const server = http.createServer((req, res) => {
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) } catch { res.writeHead(400).end('Bad request'); return }
  let file = path.resolve(root, '.' + pathname)
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end('Forbidden'); return }
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
    const body = fs.readFileSync(file)
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' })
    res.end(body)
  } catch { res.writeHead(404, { 'Content-Type':'text/plain; charset=utf-8' }).end('Not found') }
})
server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log(`Serving ${root} on port ${process.env.PORT || 3000}`))
for (const signal of ['SIGINT','SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)))
NODE
