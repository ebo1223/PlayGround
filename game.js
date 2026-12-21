const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const ui = {
  start: document.getElementById('startScreen'), over: document.getElementById('gameOver'), hud: document.getElementById('hud'),
  health: document.getElementById('healthBar'), boost: document.getElementById('boostBar'), score: document.getElementById('scoreValue'),
  combo: document.getElementById('combo'), finalScore: document.getElementById('finalScore'), finalDistance: document.getElementById('finalDistance')
};
let W=0,H=0,DPR=1, last=0, state='menu', roadOffset=0, shake=0;
const keys={};
let player, enemies=[], bullets=[], particles=[], pickups=[], score=0, distance=0, combo=1, comboTime=0, spawnTimer=0, pickupTimer=5;

function resize(){ DPR=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight; canvas.width=W*DPR; canvas.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0); }
addEventListener('resize',resize); resize();

function reset(){
  player={x:W/2,y:H*.72,w:44,h:78,health:100,boost:100,inv:0,cooldown:0,lean:0};
  enemies=[]; bullets=[]; particles=[]; pickups=[]; score=0; distance=0; combo=1; comboTime=0; spawnTimer=.5; pickupTimer=4; roadOffset=0;
  ui.health.style.width='100%'; ui.boost.style.width='100%'; ui.score.textContent='000000'; ui.combo.style.opacity=0;
}
function start(){ reset(); state='play'; ui.start.classList.add('hidden'); ui.over.classList.add('hidden'); ui.hud.classList.remove('hidden'); synth('start'); }
function endGame(){ state='over'; ui.hud.classList.add('hidden'); ui.over.classList.remove('hidden'); ui.finalScore.textContent=Math.floor(score).toLocaleString(); ui.finalDistance.textContent=Math.floor(distance)+' m'; }

addEventListener('keydown',e=>{ keys[e.key.toLowerCase()]=true; if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()) ) e.preventDefault(); if(state==='menu'&&e.key==='Enter')start(); if(state==='over'&&e.key==='Enter')start(); });
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.getElementById('startBtn').onclick=start; document.getElementById('restartBtn').onclick=start;
document.querySelectorAll('[data-key]').forEach(b=>{ const k=b.dataset.key; const down=e=>{e.preventPreventDefault?.();keys[k]=true}; const up=e=>{keys[k]=false}; b.addEventListener('pointerdown',down); b.addEventListener('pointerup',up); b.addEventListener('pointerleave',up); });

let audio;
function synth(type){ try { audio ||= new AudioContext(); const o=audio.createOscillator(), g=audio.createGain(); o.connect(g); g.connect(audio.destination); o.type='sawtooth'; o.frequency.value=type==='shot'?180:type==='hit'?55:type==='pickup'?440:90; g.gain.setValueAtTime(.035,audio.currentTime); g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.12); o.start(); o.stop(audio.currentTime+.13); } catch(e){} }

function roadBounds(){ const roadW=Math.min(W*.78,760); return {left:(W-roadW)/2,right:(W+roadW)/2,w:roadW}; }
function laneX(i){ const r=roadBounds(); return r.left+r.w*(i+.5)/4; }

function spawnEnemy(){ const r=roadBounds(); const lane=Math.floor(Math.random()*4); const type=Math.random()<.18?'truck':Math.random()<.35?'sport':'sedan'; const s=type==='truck'?1.18:type==='sport'?.82:1; enemies.push({x:laneX(lane)+(Math.random()*24-12),y:-100,w:48*s,h:(type==='truck'?100:72)*s,type,health:type==='truck'?3:1,speed:100+Math.random()*130,phase:Math.random()*6}); }
function spawnPickup(){ const lane=Math.floor(Math.random()*4); const kind=Math.random()<.55?'boost':'repair'; pickups.push({x:laneX(lane),y:-40,kind,spin:0}); }

function burst(x,y,color,n=12){ for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2,v=40+Math.random()*220; particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.35+Math.random()*.5,max:1,color,size:2+Math.random()*5}); } }

function update(dt){ if(state!=='play') return;
  const boosting=(keys.shift||keys.boost)&&player.boost>1;
  const speed=(boosting?420:260); player.boost += boosting?-32*dt:10*dt; player.boost=Math.max(0,Math.min(100,player.boost));
  distance+=speed*dt*.08; roadOffset=(roadOffset+speed*dt)%120;
  const steer=(keys.arrowleft||keys.left||keys.a?-1:0)+(keys.arrowright||keys.right||keys.d?1:0);
  player.x+=steer*330*dt*(boosting?1.12:1); player.lean+=(steer-player.lean)*8*dt;
  const r=roadBounds(); player.x=Math.max(r.left+28,Math.min(r.right-28,player.x));
  player.inv=Math.max(0,player.inv-dt); player.cooldown-=dt;
  if((keys[' ']||keys.fire)&&player.cooldown<=0){ bullets.push({x:player.x,y:player.y-42,vx:0,vy:-650}); player.cooldown=.18; synth('shot'); }
  spawnTimer-=dt; if(spawnTimer<=0){ spawnEnemy(); spawnTimer=Math.max(.28,1.05-distance*.001)*(0.7+Math.random()*0.65); }
  pickupTimer-=dt; if(pickupTimer<=0){ spawnPickup(); pickupTimer=6+Math.random()*5; }
  comboTime-=dt;if(comboTime<=0){combo=1;ui.combo.style.opacity=0;} 
  for(const b of bullets)b.y+=b.vy*dt;
  bullets=bullets.filter(b=>b.y>-40);
  for(const e of enemies){ e.y+=((speed*.8)+e.speed)*dt; e.phase+=dt*2; if(e.type==='sport')e.x+=Math.sin(e.phase)*28*dt; }
  for(const p of pickups){p.y+=speed*.65*dt;p.spin+=dt*5;}
  pickups=pickups.filter(p=>p.y<H+50);
  for(const e of enemies){
    if(Math.abs(e.x-player.x)<(e.w+player.w)*.38&&Math.abs(e.y-player.y)<(e.h+player.h)*.38&&player.inv<=0){
      player.health-=e.type==='truck'?28:20; player.inv=1.1; shake=12; burst(player.x,player.y,'#ff315a',18); synth('hit');
      e.health=-1; if(player.health<=0)endGame();
    }
  }
  enemies=enemies.filter(e=>e.y<H+120&&e.health>0);
  for(const b of bullets)for(const e of enemies){ if(e.health>0&&Math.abs(b.x-e.x)<e.w*.55&&Math.abs(b.y-e.y)<e.h*.55){ b.y=-100;e.health--;score+=75*combo;burst(b.x,b.y,'#58e7ef',6);synth('shot'); if(e.health<=0){score+=250*combo;burst(e.x,e.y,'#ff315a',22);combo=Math.min(9,combo+1);comboTime=2.2;ui.combo.textContent='×'+combo;ui.combo.style.opacity=1;shake=5;} } }
  bullets=bullets.filter(b=>b.y>-50);
  for(const p of pickups){ if(Math.abs(p.x-player.x)<48&&Math.abs(p.y-player.y)<58){ p.y=H+100; burst(p.x,p.y,p.kind==='boost'?'#58e7ef':'#baff79',16); if(p.kind==='boost')player.boost=Math.min(100,player.boost+38);else player.health=Math.min(100,player.health+30); score+=500*combo;synth('pickup'); } }
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.98;p.vy*=.98;p.life-=dt;}
  particles=particles.filter(p=>p.life>0);
  score+=speed*dt*.015; shake*=.88;
  ui.health.style.width=player.health+'%';ui.boost.style.width=player.boost+'%';ui.score.textContent=Math.floor(score).toString().padStart(6,'0');
}

function drawBackground(){
  ctx.fillStyle='#080914';ctx.fillRect(0,0,W,H);
  const r=roadBounds(), horizon=Math.max(80,H*.12);
  // night skyline silhouettes
  ctx.fillStyle='#111425';ctx.fillRect(0,0,r.left,H);ctx.fillRect(r.right,0,W-r.right,H);
  for(let side=0;side<2;side++){
    const start=side===0?0:r.right, end=side===0?r.left:W;
    for(let x=start;x<end;x+=36){ const bh=40+((x*17)%140), y=H-bh-(roadOffset*.12%40); ctx.fillStyle=x%72?'#121427':'#17182b';ctx.fillRect(x,y,30,bh); }
  }
  // road
  ctx.fillStyle='#20222d';ctx.fillRect(r.left,0,r.w,H);
  ctx.fillStyle='#181a25';ctx.fillRect(r.left+14,0,r.w-28,H);
  // sidewalks / curbs
  ctx.fillStyle='#30313a';ctx.fillRect(r.left-12,0,12,H);ctx.fillRect(r.right,0,12,H);
  ctx.fillStyle='#ff315a';ctx.fillRect(r.left-12,0,3,H);ctx.fillRect(r.right+9,0,3,H);
  // lane dashes
  ctx.fillStyle='rgba(237,242,221,.42)';
  for(let i=1;i<4;i++)for(let y=-120+(roadOffset%120);y<H+120;y+=120){const x=r.left+r.w*i/4;ctx.fillRect(x-2,y,4,46);}
  // neon side marks
  ctx.fillStyle='rgba(88,231,239,.35)'; for(let y=-80+(roadOffset*1.5%80);y<H;y+=80){ctx.fillRect(r.left-8,y,2,24);ctx.fillRect(r.right+6,y,2,24);}
}

function drawCar(c,enemy=true){ ctx.save();ctx.translate(c.x,c.y);ctx.rotate(enemy?Math.PI:player.lean*.055);
  ctx.shadowColor=enemy?'rgba(255,49,90,.45)':'rgba(88,231,239,.5)';ctx.shadowBlur=enemy?12:18;
  ctx.fillStyle=enemy?(c.type==='sport'?'#d83f69':c.type==='truck'?'#8d9c68':'#4b617a'):'#edf2dd';
  ctx.beginPath();ctx.roundRect(-c.w/2,-c.h/2,c.w,c.h,9);ctx.fill();ctx.shadowBlur=0;
  ctx.fillStyle='#111522';ctx.fillRect(-c.w*.36,-c.h*.28,c.w*.72,c.h*.28);
  ctx.fillStyle='#60b2bc';ctx.fillRect(-c.w*.32,-c.h*.34,c.w*.64,c.h*.18);
  ctx.fillStyle='#0b0c12';ctx.fillRect(-c.w*.58,-c.h*.28,6,c.h*.35);ctx.fillRect(c.w*.58-6,-c.h*.28,6,c.h*.35);
  ctx.fillStyle='#ff315a';ctx.fillRect(-c.w*.36,c.h*.36,c.w*.22,5);ctx.fillRect(c.w*.14,c.h*.36,c.w*.22,5);
  ctx.fillStyle='#ffcc66';ctx.fillRect(-c.w*.36,-c.h*.43,c.w*.18,5);ctx.fillRect(c.w*.18,-c.h*.43,c.w*.18,5);
  ctx.restore();
}

function draw(){ ctx.save(); if(shake>1){ctx.translate((Math.random-.5)*shake,(Math.random-.5)*shake)}drawBackground();
  for(const p of pickups){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.spin);ctx.shadowColor=p.kind==='boost'?'#58e7ef':'#baff79';ctx.shadowBlur=18;ctx.fillStyle=p.kind==='boost'?'#58e7ef':'#baff79';ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(14,0);ctx.lineTo(0,16);ctx.lineTo(-14,0);ctx.closePath();ctx.fill();ctx.restore();}
  for(const e of enemies)drawCar(e,true);
  ctx.fillStyle='#58e7ef';ctx.shadowColor='#58e7ef';ctx.shadowBlur=12;for(const b of bullets){ctx.fillRect(b.x-2,b.y-10,4,20);}ctx.shadowBlur=0;
  if(player&&(player.inv<=0||(Math.floor(player.inv*12)%2===0))){ctx.save();ctx.translate(player.x,player.y);ctx.fillStyle='rgba(88,231,239,.16)';ctx.beginPath();ctx.ellipse(0,8,38,58,0,0,Math.PI*2);ctx.fill();ctx.restore();drawCar(player,false);}
  for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size);}ctx.globalAlpha=1;
  // speed streaks while boosting
  if(state==='play'&&keys.shift||state==='play'&&keys.boost){const r=roadBounds();ctx.fillStyle='rgba(88,231,239,.12)';for(let i=0;i<14;i++){const x=r.left+Math.random()*r.w,y=Math.random()*H;ctx.fillRect(x,y,2,25+Math.random()*50)}}
  ctx.restore();
}

function loop(t){ const dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop);}requestAnimationFrame(loop);
