const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const screen = document.getElementById('screen');
const hud = document.getElementById('hud');
const startBtn = document.getElementById('startBtn');
const dashHint = document.getElementById('dashHint');

let W=0,H=0,DPR=1, running=false, last=0, time=0;
let dragon, entities, particles, stars, distance, shards, lives, dash, dashCooldown, hurt, speed, shake;
const keys={};

function resize(){
  DPR=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight;
  canvas.width=W*DPR; canvas.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0);
}
addEventListener('resize',resize); resize();

function reset(){
  dragon={x:0,y:.04,tilt:0,flap:0}; entities=[]; particles=[];
  stars=Array.from({length:90},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.4+.2,a:Math.random()}));
  distance=0; shards=0; lives=3; dash=100; dashCooldown=0; hurt=0; speed=65; shake=0;
  updateHud();
}

function updateHud(){
  document.getElementById('distance').textContent=Math.floor(distance)+'m';
  document.getElementById('shards').textContent=shards;
  document.getElementById('hearts').textContent=lives>0?'♥ '.repeat(lives).trim():'—';
  document.getElementById('progressFill').style.width=Math.min(100,distance/50)+'%';
  document.getElementById('dashFill').style.width=dash+'%';
}

startBtn.onclick=()=>{
  reset(); running=true; screen.classList.add('off'); hud.classList.remove('hidden'); dashHint.classList.remove('hidden');
  toast('FLY!');
};

addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))e.prevent?e.preventDefault():null;if(e.key===' '&&!dashCooldown)activateDash();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

function bindHold(id,action){
  const el=document.getElementById(id); const off=e=>{e.preventDefault();keys[action]=false};
  el.addEventListener('pointerdown',e=>{e.preventDefault();keys[action]=true;if(action==='dash'&&!dashCooldown)activateDash()});
  el.addEventListener('pointerup',off); el.addEventListener('pointercancel',off); el.addEventListener('pointerleave',off);
}
bindHold('leftBtn','arrowleft'); bindHold('rightBtn','arrowright'); bindHold('dashBtn','dash');

function activateDash(){ if(dash>=100){dash=0;dashCooldown=1.5;dragon.dash=1.15;toast('FIRE SURGE'); burst(dragon.x,0.82, '#74ead2',14);} }
function toast(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1000);}

function spawn(){
  const r=Math.random();
  if(r<.58) entities.push({type:'gem',x:(Math.random()*1.8-.9),z:1.05,spin:Math.random()*6,got:false});
  else if(r<.86) entities.push({type:'rock',x:(Math.random()*1.8-.9),z:1.05,rot:Math.random()*6});
  else entities.push({type:'bird',x:(Math.random()*1.8-.9),z:1.05,phase:Math.random()*6});
}

function burst(x,y,color,n=8){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-0.5)*.55,vy:(Math.random()-0.5)*.55,life:1,color,size:2+Math.random()*5});}

function project(x,z){
  const horizon=H*.33, bottom=H*1.02;
  const p=1-Math.max(0,Math.min(1,z));
  const depth=p*p*.92+.08;
  const cx=W*.5+x*W*.42*depth;
  const y=horizon+(bottom-horizon)*depth;
  return {x:cx,y,scale:.12+depth*.95,depth};
}

function drawSky(){
  const grad=ctx.createLinearGradient(0,0,0,H); grad.addColorStop(0,'#071827');grad.addColorStop(.35,'#1b3e4f');grad.addColorStop(.68,'#a36b50');grad.addColorStop(1,'#dfaa6b');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(255,224,151,.9)';ctx.beginPath();ctx.arc(W*.68,H*.26,Math.min(W,H)*.055,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(255,238,177,.12)';ctx.beginPath();ctx.arc(W*.68,H*.26,Math.min(W,H)*.105,0,Math.PI*2);ctx.fill();
  for(const s of stars){ctx.globalAlpha=s.a*.45;ctx.fillStyle='#dff7ed';ctx.fillRect(s.x*W,s.y*H*.28,s.r,s.r)} ctx.globalAlpha=1;
}

function drawWorld(){
  const horizon=H*.34;
  ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(W,H);
  ctx.lineTo(W*.58,horizon);ctx.lineTo(W*.42,horizon);ctx.closePath();
  const g=ctx.createLinearGradient(0,horizon,0,H);g.addColorStop(0,'#6d5a43');g.addColorStop(.35,'#3d4e43');g.addColorStop(1,'#182e30');ctx.fillStyle=g;ctx.fill();

  ctx.strokeStyle='rgba(232,196,139,.13)';ctx.lineWidth=1;
  for(let i=-7;i<=7;i++){ctx.beginPath();ctx.moveTo(W*.5+i*W*.035,horizon);ctx.lineTo(W*.5+i*W*.14,H);ctx.stroke()}
  for(let z=0;z<1.1;z+=.12){const zz=((z-(time*.00025)%0.12)+1)%1;const p=project(0,zz);ctx.beginPath();ctx.moveTo(0,p.y);ctx.lineTo(W,p.y);ctx.stroke()}

  // distant mountains
  ctx.fillStyle='#17303a';ctx.beginPath();ctx.moveTo(0,horizon+.02);
  for(let x=0;x<=W;x+=W/12){const y=horizon-38-Math.sin(x*.018+1)*22-Math.random()*8;ctx.lineTo(x,y)}
  ctx.lineTo(W,horizon+20);ctx.lineTo(0,horizon+20);ctx.fill();
  ctx.fillStyle='#25434a';ctx.beginPath();ctx.moveTo(0,horizon);
  for(let x=0;x<=W;x+=W/10){ctx.lineTo(x,horizon-20-Math.abs(Math.sin(x*.012))*55)}
  ctx.lineTo(W,horizon+20);ctx.lineTo(0,horizon+20);ctx.fill();
}

function drawGem(e,p){ctx.save();ctx.translate(p.x,p.y-p.scale*16);ctx.rotate(time*.003+e.spin);const s=9*p.scale;ctx.fillStyle='rgba(94,224,207,.18)';ctx.beginPath();ctx.arc(0,0,s*1.7,0,7);ctx.fill();ctx.fillStyle='#73dfc9';ctx.beginPath();ctx.moveTo(0,-s);ctx.lineTo(s*.7,0);ctx.lineTo(0,s);ctx.lineTo(-s*.7,0);ctx.closePath();ctx.fill();ctx.fillStyle='#c9fff1';ctx.beginPath();ctx.moveTo(0,-s*.8);ctx.lineTo(s*.12,-s*.12);ctx.lineTo(-s*.45,0);ctx.closePath();ctx.fill();ctx.restore();}
function drawRock(e,p){ctx.save();ctx.translate(p.x,p.y-p.scale*10);ctx.rotate(e.rot);const s=24*p.scale;ctx.fillStyle='#27363a';ctx.beginPath();ctx.moveTo(-s*.9,s*.35);ctx.lineTo(-s*.55,-s*.65);ctx.lineTo(s*.15,-s*.9);ctx.lineTo(s*.85,-s*.25);ctx.lineTo(s*.72,s*.55);ctx.closePath();ctx.fill();ctx.strokeStyle='#64706b';ctx.lineWidth=Math.max(1,p.scale*2);ctx.stroke();ctx.restore();}
function drawBird(e,p){ctx.save();ctx.translate(p.x,p.y-p.scale*20);const s=18*p.scale;ctx.fillStyle='#26343a';ctx.beginPath();ctx.ellipse(0,0,s*.7,s*.35,0,0,7);ctx.fill();ctx.strokeStyle='#1d292d';ctx.lineWidth=Math.max(2,s*.35);ctx.beginPath();ctx.moveTo(-s*.5,-s*.1);ctx.quadraticCurveTo(-s*1.2,-s*(.7+.2*Math.sin(time*.008+e.phase)),0,0);ctx.moveTo(s*.5,-s*.1);ctx.quadraticCurveTo(s*1.2,-s*(.7+.2*Math.sin(time*.008+e.phase)),0,0);ctx.stroke();ctx.restore();}

function drawDragon(){
  const dx=W*.5+dragon.x*W*.32, dy=H*.78+dragon.y*H*.08;
  ctx.save();ctx.translate(dx,dy);ctx.rotate(dragon.tilt*.18);
  if(dragon.dash){ctx.fillStyle='rgba(105,225,205,.12)';ctx.beginPath();ctx.ellipse(0,18,90,38,0,0,7);ctx.fill()}
  const flap=Math.sin(time*.012)*1;
  ctx.globalAlpha=hurt>0&&Math.floor(time/80)%2?.45:1;
  // wings
  ctx.fillStyle='#9e3e32';ctx.strokeStyle='#50251f';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(-12,-8);ctx.quadraticCurveTo(-70,-48-flap*18,-102,-18);ctx.quadraticCurveTo(-68,5,-18,20);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(12,-8);ctx.quadraticCurveTo(70,-48-flap*18,102,-18);ctx.quadraticCurveTo(68,5,18,20);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#243b42';ctx.beginPath();ctx.ellipse(0,8,31,43,.08,0,7);ctx.fill();ctx.strokeStyle='#b06948';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-5,35);ctx.quadraticCurveTo(-18,70,-42,82);ctx.stroke();ctx.beginPath();ctx.moveTo(5,35);ctx.quadraticCurveTo(18,70,42,82);ctx.stroke();
  ctx.fillStyle='#9d4938';ctx.beginPath();ctx.ellipse(0,-25,25,30,0,0,7);ctx.fill();ctx.fillStyle='#d1a06a';ctx.beginPath();ctx.moveTo(-14,-42);ctx.quadraticCurveTo(0,-62,14,-42);ctx.lineTo(9,-21);ctx.lineTo(-9,-21);ctx.closePath();ctx.fill();
  ctx.fillStyle='#e8d3a3';ctx.beginPath();ctx.moveTo(-20,-39);ctx.lineTo(-28,-58);ctx.lineTo(-7,-44);ctx.fill();ctx.beginPath();ctx.moveTo(20,-39);ctx.lineTo(28,-58);ctx.lineTo(7,-44);ctx.fill();
  ctx.fillStyle='#19262a';ctx.beginPath();ctx.arc(-8,-30,3,0,7);ctx.arc(8,-30,3,0,7);ctx.fill();
  ctx.restore();
}

function drawParticles(){for(const p of particles){ctx.globalAlpha=p.life;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(W*.5+p.x*W*.32,H*.78+p.y*H*.08,p.size*p.life,0,7);ctx.fill()}ctx.globalAlpha=1}

function update(dt){
  time+=dt*1000;
  const left=keys.arrowleft||keys.a, right=keys.arrowright||keys.d;
  if(left)dragon.tilt=-1;else if(right)dragon.tilt=1;else dragon.tilt*=.88;
  if(left)dragon.x-=dt*.95;if(right)dragon.x+=dt*.95;if(keys.arrowup||keys.w)dragon.y-=dt*.7;if(keys.arrowdown||keys.s)dragon.y+=dt*.7;
  dragon.x=Math.max(-1.05,Math.min(1.05,dragon.x));dragon.y=Math.max(-.45,Math.min(.75,dragon.y));
  if(dragon.dash){dragon.dash-=dt;if(dragon.dash<0)dragon.dash=0}
  if(dashCooldown>0)dashCooldown-=dt;
  if(hurt>0)hurt-=dt;
  dash=Math.min(100,dash+dt*13);
  if(dashCooldown===0&&dash>=100){};
  speed=65+Math.min(42,distance*.025); distance+=dt*speed;
  if(Math.random()<dt*(.75+speed*.008))spawn();
  for(const e of entities)e.z-=dt*(.42+speed*.0014);
  entities=entities.filter(e=>e.z>-0.12);
  for(const e of entities){
    if(e.z<.18&&e.z>.05&&!e.got){
      const dx=Math.abs(e.x-dragon.x), dy=Math.abs(e.z-(.7+dragon.y*.05));
      if(dx<.22){
        if(e.type==='gem'){e.got=true;e.z=-1;shards++;burst(e.x,.75,'#72e2ce',10);if(shards%10===0)toast(shards+' SHARDS!')}
        else if(!dragon.dash&&hurt<=0){e.got=true;e.z=-1;lives--;hurt=1.8;shake=12;burst(dragon.x,.7,'#f28c63',12);toast(lives?'HIT!':'CRASHED');if(lives<=0)endGame()}
      }
    }
  }
  particles.forEach(p=>{p.life-=dt*1.2;p.x+=p.vx*dt;p.y+=p.vy*dt});particles=particles.filter(p=>p.life>0);
  updateHud();
}

function endGame(){running=false;document.getElementById('subtitle').textContent=`Journey ended · ${shards} shards · ${Math.floor(distance)}m`;startBtn.querySelector('span').textContent='FLY AGAIN';screen.classList.remove('off');hud.classList.add('hidden');dashHint.classList.add('hidden');}

function render(){
  ctx.save();if(shake>0){ctx.translate((Math.random()-0.5)*shake,(Math.random()-0.5)*shake);shake*=.88;if(shake<.5)shake=0}
  drawSky();drawWorld();
  const sorted=[...entities].sort((a,b)=>b.z-a.z);
  for(const e of sorted){if(e.got)continue;const p=project(e.x,e.z);if(e.type==='gem')drawGem(e,p);else if(e.type==='rock')drawRock(e,p);else drawBird(e,p)}
  drawParticles();drawDragon();ctx.restore();
}

function loop(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;if(running)update(dt);render();requestAnimationFrame(loop)}
reset();loop(0);
