const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

let W, H, dpr;
function resize(){ dpr=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight; canvas.width=W*dpr; canvas.height=H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0); }
addEventListener('resize',resize); resize();

const keys={};
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventEvent?.();});
addEventListener('keyup',e=>keys[e.code]=false);

const state={running:false,countdown:0,time:0,last:0,speed:0,x:0,progress:0,nitro:100,topSpeed:0,lap:1,finished:false};
const totalDistance=9000;
let opponents=[];
let rain=[];
let particles=[];

function reset(){
  state.running=true; state.countdown=3.2; state.time=0; state.last=performance.now(); state.speed=0; state.x=0; state.progress=0; state.nitro=100; state.topSpeed=0; state.lap=1; state.finished=false;
  opponents=[];
  for(let i=0;i<5;i++) opponents.push({lane:(i-2)*.42,dist:-500-i*520,base:(i-2)*.42,speed:155+Math.random()*20,color:['#ef3030','#17a8ff','#f6c344','#c84cff','#44e0a0'][i],hitFlash:0});
  $('resultScreen').classList.add('hidden'); $('startScreen').classList.add('hidden');
  $('countdown').classList.add('show');
}
function formatTime(s){let m=Math.floor(s/60),sec=Math.floor(s%60),ms=Math.floor((s%1)*1000);return `${m}:${String(sec).padStart(2,'0')}.${String(ms).padStart(3,'0')}`}

for(let i=0;i<180;i++) rain.push({x:Math.random(),y:Math.random(),l:12+Math.random()*34,s:500+Math.random()*700});

function roadPoint(z, lane){
  const horizon=H*.31;
  const depth=1-Math.max(0,Math.min(1,z/240));
  const curve=Math.sin(state.progress/520)*.16+Math.sin((state.progress+z*3)/1450)*.19;
  const y=horizon+(1-depth)*(H-horizon+80);
  const roadW=140+(1-depth)*(W*.48);
  const center=W*.5+(curve*(1-depth)*W*.22);
  return {x:center+lane*roadW*.38,y,roadW,depth};
}

function poly(points,fill){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();}

function drawRoad(){
  const horizon=H*.31;
  const sky=ctx.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#07101b');sky.addColorStop(.65,'#16232d');sky.addColorStop(1,'#38444a');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  // distant city and rain haze
  ctx.fillStyle='#111923';
  for(let i=0;i<28;i++){let bh=25+(i*37%90);ctx.fillRect((i*83-state.progress*.025)% (W+120)-60,horizon-bh,35+i%4*9,bh);}
  ctx.fillStyle='rgba(255,74,20,.12)';for(let i=0;i<14;i++)ctx.fillRect((i*127-state.progress*.04)%W,horizon-20+i%3*18,18,2);

  // road strips, alternating bands
  const segments=38;
  for(let i=segments;i>=0;i--){
    let z1=i*26-((state.progress*.8)%26), z2=z1+27;
    if(z1<0||z1>1000)continue;
    const p1=roadPoint(z1,0),p2=roadPoint(z2,0);
    const color=(Math.floor((state.progress+i*26)/180)%2===0)?'#171b20':'#1b2025';
    poly([[p1.x-p1.roadW,p1.y],[p1.x+p1.roadW,p1.y],[p2.x+p2.roadW,p2.y],[p2.x-p2.roadW,p2.y]],color);
  }
  // curbs
  for(let i=0;i<22;i++){let z=i*52-((state.progress*.8)%52);if(z<0)continue;let p=roadPoint(z,0);let q=roadPoint(z+52,0);let on=Math.floor((state.progress+i*52)/52)%2;let c=on?'#ef3d18':'#dfe5e4';poly([[p.x-p.roadW,p.y],[p.x-p.roadW-12*p.depth,p.y],[q.x-q.roadW-12*q.depth,q.y],[q.x-q.roadW,q.y]],c);poly([[p.x+p.roadW,p.y],[p.x+p.roadW+12*p.depth,p.y],[q.x+q.roadW+12*q.depth,q.y],[q.x+q.roadW,q.y]],on?'#dfe5e4':'#ef3d18');}
  // lane arrows
  ctx.strokeStyle='rgba(210,225,232,.34)';ctx.lineWidth=2;ctx.setLineDash([20,30]);
  for(let lane of [-.5,.5]){ctx.beginPath();for(let i=0;i<segments;i++){let z=i*26-((state.progress*.8)%26);if(z<0||z>1000)continue;let p=roadPoint(z,lane);if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}ctx.stroke();}ctx.setLineDash([]);

  // wet reflections
  const refl=ctx.createLinearGradient(0,horizon,0,H);refl.addColorStop(0,'rgba(255,255,255,0)');refl.addColorStop(.5,'rgba(95,175,210,.05)');refl.addColorStop(1,'rgba(255,95,20,.09)');ctx.fillStyle=refl;ctx.fillRect(0,horizon,W,H-horizon);
}

function drawCar(x,y,scale,color,isPlayer=false){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.shadowColor=isPlayer?color:'#000';ctx.shadowBlur=isPlayer?20:8;
  poly([[-78,-12],[-58,-48],[-30,-64],[30,-64],[58,-48],[78,-12],[62,28],[-62,28]],color);
  // windows
  poly([[-42,-43],[-24,-56],[24,-56],[42,-43],[32,-20],[-32,-20]],'#09141c');
  poly([[-31,-17],[31,-17],[42,17],[ -42,17]],'#10191f');
  ctx.fillStyle='#05070a';ctx.fillRect(-66,-5,18,28);ctx.fillRect(48,-5,18,28);
  if(isPlayer){ctx.fillStyle='#ffb52b';ctx.fillRect(-58,-58,116,5);ctx.fillStyle='#fff';ctx.fillRect(-48,9,20,5);ctx.fillRect(28,9,20,5);}
  else {ctx.fillStyle='#ffe8bd';ctx.fillRect(-48,-2,14,5);ctx.fillRect(34,-2,14,5);}
  ctx.restore();
}

function update(dt){
  if(!state.running)return;
  if(state.countdown>0){state.countdown-=dt;if(state.countdown<0)state.countdown=0;return;}
  const accel=keys.ArrowUp||keys.KeyW;
  const brake=keys.ArrowDown||keys.KeyS;
  const boost=keys.Space;
  const canBoost=boost&&state.nitro>1&&state.speed>35;
  if(accel) state.speed+= (canBoost?210:145)*dt; else state.speed-=38*dt;
  if(brake) state.speed-=260*dt;
  if(canBoost){state.nitro-=27*dt;state.speed+=160*dt;}
  else state.nitro=Math.min(100,state.nitro+5.5*dt);
  state.speed=Math.max(0,Math.min(canBoost?318:278,state.speed));
  state.topSpeed=Math.max(state.topSpeed,state.speed);
  const steer=(keys.ArrowLeft||keys.KeyA?-1:0)+(keys.ArrowRight||keys.KeyD?1:0);
  state.x+=steer*(1.7+state.speed/160)*dt;
  state.x=Math.max(-1.25,Math.min(1.25,state.x));
  if(!steer) state.x*=1-dt*.55;
  state.progress+=state.speed*dt*.34;
  state.time+=dt; state.lap=Math.min(3,Math.floor(state.progress/3000)+1);
  for(const o of opponents){o.dist+= (state.speed-o.speed)*dt*.34;o.hitFlash=Math.max(0,o.hitFlash-dt);if(o.dist<-300)o.dist+=2800;if(o.dist>800)o.dist-=2800;o.base+=Math.sin(state.time*.7+o.dist*.01)*dt*.06;o.base=Math.max(-.9,Math.min(.9,o.base));if(Math.abs(o.dist)<24&&Math.abs(o.base-state.x)<.22&&o.hitFlash===0){state.speed*=.55;o.hitFlash=.8;state.x+=(state.x<o.base?-.12:.12);}}
  if(state.progress>=totalDistance)finish();
}

function finish(){state.running=false;state.finished=true;$('resultScreen').classList.remove('hidden');$('finalTime').textContent=formatTime(state.time);$('topSpeed').textContent=Math.round(state.topSpeed*.58)+' KM/H';}

function draw(){
  drawRoad();
  // opponents sorted by pseudo distance
  const visible=opponents.slice().sort((a,b)=>b.dist-a.dist);
  for(const o of visible){if(o.dist<0||o.dist>1050)continue;const z=o.dist;const p=roadPoint(z,o.base-state.x*.55);const s=.18+p.depth*.65;if(p.depth>.02)drawCar(p.x,p.y,s,o.color);}
  // player
  const playerX=W*.5+state.x*W*.17;
  const playerY=H*.76;
  if(keys.Space&&state.nitro>1&&state.speed>35){ctx.fillStyle='rgba(74,218,255,.35)';ctx.beginPath();ctx.ellipse(playerX,playerY+64,34,70,0,0,Math.PI*2);ctx.fill();}
  drawCar(playerX,playerY,1.05,'#ff4b18',true);

  // rain
  ctx.strokeStyle='rgba(180,210,225,.18)';ctx.lineWidth=1;
  for(const r of rain){let x=r.x*W,y=(r.y*H+state.time*r.s)%H;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-r.l*.25,y+r.l);ctx.stroke();}
}

function loop(now){let dt=Math.min(.033,(now-state.last)/1000||0);state.last=now;update(dt);draw();
  $('speed').textContent=Math.round(state.speed*.58);$('gear').textContent=state.speed<30?1:Math.min(6,Math.floor(state.speed/48)+1);$('nitroPct').textContent=Math.round(state.nitro)+'%';$('nitroFill').style.width=state.nitro+'%';$('lap').textContent='LAP '+state.lap+'/3';$('progress').style.width=Math.min(100,state.progress/totalDistance*100)+'%';
  if(state.countdown>0&&state.countdown<3.05&&state.countdown>0.05){$('countdown').textContent=state.countdown>2.1?'3':state.countdown>1.1?'2':'1';$('countdown').classList.remove('show');void $('countdown').offsetWidth;$('countdown').classList.add('show');}
  requestAnimationFrame(loop);
}
$('startBtn').onclick=reset;$('restartBtn').onclick=reset;
requestAnimationFrame(loop);
