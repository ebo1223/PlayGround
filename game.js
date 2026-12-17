const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const W=960,H=540,T=32,COLS=30,ROWS=17;
let map=[],started=false,paused=false,ended=false,sound=true,keys={},last=0,slash=0,invincible=0,score=0;
const player={x:112,y:272,r:9,hp:3,speed:155,dir:1,step:0};
let sigils=[],enemies=[],particles=[],torches=[],messages=[];

function carve(x,y,w,h){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(yy>=0&&yy<ROWS&&xx>=0&&xx<COLS)map[yy][xx]=0}
function initMap(){
  map=Array.from({length:ROWS},()=>Array(COLS).fill(1));
  carve(2,3,8,11); carve(12,2,7,13); carve(21,3,7,11);
  carve(9,7,4,3); carve(18,7,4,3); carve(1,8,2,1); carve(27,8,2,1);
  sigils=[{x:6.5*T,y:6.5*T,got:false},{x:15.5*T,y:10.5*T,got:false},{x:24.5*T,y:5.5*T,got:false}];
  enemies=[
    {x:8*T,y:11*T,hp:2,r:11,kind:'wraith',active:true,phase:0},
    {x:13*T,y:4*T,hp:2,r:11,kind:'wraith',active:true,phase:1},
    {x:17*T,y:12*T,hp:2,r:11,kind:'wraith',active:true,phase:2},
    {x:23*T,y:10*T,hp:3,r:13,kind:'guardian',active:true,phase:3}
  ];
  torches=[{x:3*T,y:4*T},{x:9*T,y:9*T},{x:12*T,y:3*T},{x:18*T,y:13*T},{x:22*T,y:4*T},{x:27*T,y:12*T}];
  player.x=112;player.y=272;player.hp=3;player.dir=1;paused=false;ended=false;slash=0;invincible=0;
  document.getElementById('hearts').textContent='♥♥♥';
  updateQuest();
}

function updateQuest(){
  const n=sigilCount();
  document.querySelectorAll('#sigils i').forEach((e,i)=>e.classList.toggle('done',i<n));
  document.getElementById('questText').textContent=n===3?'Reach the sealed golden vault':'Recover the three royal sigils';
  document.getElementById('depthText').textContent=n===3?'II · THE GOLDEN VAULT':'I · ANTECHAMBER';
}
function sigilCount(){return sigils.filter(s=>s.got).length}

function solid(px,py,r=8){
  const pts=[[px-r,py-r],[px+r,py-r],[px-r,py+r],[px+r,py+r],[px,py]];
  return pts.some(([x,y])=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);return tx<0||ty<0||tx>=COLS||ty>=ROWS||map[ty][tx]===1});
}
function moveEntity(e,dx,dy){if(!solid(e.x+dx,e.y, e.r||9))e.x+=dx;if(!solid(e.x,e.y+dy,e.r||9))e.y+=dy}

function toast(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),2200)}

function beep(freq=220,duration=.08){if(!sound)return;try{const ac=beep.ac||(beep.ac=new (window.AudioContext||window.webkitAudioContext));const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=freq;o.type='triangle';g.gain.setValueAtTime(.035,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+duration);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+duration)}catch(e){}}

function attack(){if(slash>0||ended||paused)return;slash=.18;beep(140,.06);const ax=player.x+player.dir*20,ay=player.y;
  enemies.forEach(e=>{if(!e.active)return;if(Math.hypot(e.x-ax,e.y-ay)<35){e.hp--;burst(e.x,e.y,'#d7c48a',7);beep(240,.05);if(e.hp<=0){e.active=false;burst(e.x,e.y,'#8d2f25',14)}}});
}

function burst(x,y,color,n){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*80,vy:(Math.random()-.5)*80,life:.5+Math.random()*.5,color})}

function update(dt){
  if(!started||paused||ended)return;
  invincible=Math.max(0,invincible-dt);slash=Math.max(0,slash-dt);
  let dx=0,dy=0;if(keys.ArrowLeft||keys.a)dx--;if(keys.ArrowRight||keys.d)dx++;if(keys.ArrowUp||keys.w)dy--;if(keys.ArrowDown||keys.s)dy++;
  if(dx||dy){const len=Math.hypot(dx,dy);dx=dx/len*player.speed*dt;dy=dy/len*player.speed*dt;if(Math.abs(dx)>Math.abs(dy)&&dx!==0)player.dir=Math.sign(dx);moveEntity(player,dx,dy);player.step+=dt*9}
  sigils.forEach(s=>{if(!s.got&&Math.hypot(player.x-s.x,player.y-s.y)<24){s.got=true;burst(s.x,s.y,'#dcbf70',20);beep(520,.18);toast(sigilCount()===3?'The vault has awakened':'Royal sigil recovered');updateQuest();}});
  enemies.forEach(e=>{if(!e.active)return;e.phase+=dt;const d=Math.hypot(player.x-e.x,player.y-e.y);if(d<180){const sp=(e.kind==='guardian'?42:58),vx=(player.x-e.x)/Math.max(d,1)*sp*dt,vy=(player.y-e.y)/Math.max(d,1)*sp*dt;moveEntity(e,vx,vy)}
    if(d<e.r+12&&invincible<=0){player.hp--;invincible=1.2;document.getElementById('hearts').textContent='♥'.repeat(player.hp)+'♡'.repeat(3-player.hp);burst(player.x,player.y,'#ad4939',10);beep(90,.15);if(player.hp<=0)finish(false)}});
  particles.forEach(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.97;p.vy*=.97});particles=particles.filter(p=>p.life>0);
  if(player.x>825&&player.y>210&&player.y<330){if(sigilCount()===3)finish(true);else if(!player.noToast){toast('The vault needs three royal sigils');player.noToast=true;setTimeout(()=>player.noToast=false,2000)}}
}

function finish(won){ended=true;document.getElementById('endScreen').classList.add('active');document.getElementById('endEyebrow').textContent=won?'THE VAULT IS OPEN':'THE RUINS CLAIM ANOTHER';document.getElementById('endTitle').innerHTML=won?'TREASURE<br>FOUND':'LOST<br>FOREVER';document.getElementById('endText').textContent=won?'You recovered the Crown of Ages and escaped the forgotten king.':'Your story ends beneath the ancient stone.'}

function tileFloor(x,y){
  ctx.fillStyle=((x+y)%2===0?'#25261d':'#292a20');ctx.fillRect(x*T,y*T,T,T);
  ctx.strokeStyle='rgba(10,11,8,.38)';ctx.strokeRect(x*T+.5,y*T+.5,T-1,T-1);
  if((x*7+y*13)%19===0){ctx.fillStyle='rgba(15,16,12,.25)';ctx.fillRect(x*T+5,y*T+16,18,2)}
}
function drawWall(x,y){const px=x*T,py=y*T;ctx.fillStyle='#171a14';ctx.fillRect(px,py,T,T);ctx.fillStyle='#34372a';ctx.fillRect(px,py,T,6);ctx.fillRect(px,py,5,T);ctx.strokeStyle='rgba(130,127,99,.12)';ctx.strokeRect(px+.5,py+.5,T-1,T-1);ctx.fillStyle='rgba(8,9,7,.35)';ctx.fillRect(px+2,py+19,T-4,13)}

function draw(){
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#0d100d';ctx.fillRect(0,0,W,H);
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){if(map[y]?.[x]===0)tileFloor(x,y);else drawWall(x,y)}
  // Distant moss and decorative cracks
  ctx.strokeStyle='rgba(116,119,87,.18)';ctx.lineWidth=1;
  [[5,8],[14,5],[25,12],[8,13],[18,8]].forEach(([tx,ty])=>{ctx.beginPath();ctx.moveTo(tx*T+8,ty*T+8);ctx.lineTo(tx*T+16,ty*T+13);ctx.lineTo(tx*T+12,ty*T+21);ctx.stroke()});
  // Arches and vault door
  ctx.fillStyle='#11130f';ctx.fillRect(20*T,6*T, T*.35,5*T);
  ctx.fillStyle='#9b8448';ctx.fillRect(20*T,7*T,3,3*T);
  ctx.fillStyle='#18150e';ctx.beginPath();ctx.arc(27*T,8*T,34,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#8e7741';ctx.stroke();
  ctx.fillStyle='#c9a657';ctx.beginPath();ctx.moveTo(27*T,8*T-16);ctx.lineTo(27*T+11,8*T);ctx.lineTo(27*T,8*T+16);ctx.lineTo(27*T-11,8*T);ctx.closePath();ctx.fill();

  torches.forEach(t=>{ctx.fillStyle='rgba(238,177,73,.10)';ctx.beginPath();ctx.arc(t.x,t.y,38+Math.sin(performance.now()/180+t.x)*4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#806b3d';ctx.fillRect(t.x-2,t.y,T/8,15);ctx.fillStyle='#dfa64b';ctx.beginPath();ctx.moveTo(t.x,t.y-8);ctx.lineTo(t.x-5,t.y+3);ctx.lineTo(t.x+5,t.y+3);ctx.closePath();ctx.fill()});

  sigils.forEach(s=>{if(s.got)return;const pulse=1+Math.sin(performance.now()/220+s.x)*.08;ctx.save();ctx.translate(s.x,s.y);ctx.scale(pulse,pulse);ctx.rotate(performance.now()/3000);ctx.fillStyle='#bda452';ctx.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.lineTo(Math.cos(a)*13,Math.sin(a)*13)}ctx.closePath();ctx.fill();ctx.fillStyle='#35301f';ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fill();ctx.restore()});

  enemies.forEach(e=>{if(!e.active)return;ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,10,13,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=e.kind==='guardian'?'#67594a':'#6d1f20';ctx.beginPath();ctx.moveTo(-10,-8);ctx.quadraticCurveTo(-14,8,-8,14);ctx.quadraticCurveTo(0,7,8,14);ctx.quadraticCurveTo(14,7,10,-8);ctx.quadraticCurveTo(0,-16,-10,-8);ctx.fill();ctx.fillStyle='#c6b978';ctx.fillRect(-5,-5,3,3);ctx.fillRect(3,-5,3,3);ctx.restore()});

  ctx.save();ctx.translate(player.x,player.y);if(invincible&&Math.floor(invincible*10)%2===0)ctx.globalAlpha=.35;ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.ellipse(0,10,10,4,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#b6a274';ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(8,-8);ctx.lineTo(9,9);ctx.lineTo(-9,9);ctx.closePath();ctx.fill();ctx.fillStyle='#24251e';ctx.fillRect(-7,-13,14,6);ctx.fillStyle='#a99a70';ctx.fillRect(-4,-15,8,4);ctx.restore();
  if(slash>0){ctx.strokeStyle='#eee2a6';ctx.lineWidth=3;ctx.beginPath();ctx.arc(player.x+player.dir*10,player.y,18,-1.1+(player.dir===1?0:Math.PI),1.1+(player.dir===1?0:Math.PI));ctx.stroke()}
  particles.forEach(p=>{ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3)});ctx.globalAlpha=1;

  // atmospheric darkness and radial light
  ctx.save();ctx.fillStyle='rgba(4,6,4,.46)';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='destination-out';let g=ctx.createRadialGradient(player.x,player.y,35,player.x,player.y,150);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.7,'rgba(0,0,0,.78)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(player.x,player.y,150,0,Math.PI*2);ctx.fill();ctx.restore();
}

function loop(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}

window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();if(e.key===' '&&started)attack();if(e.key.toLowerCase()==='p')togglePause()});
window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});

function togglePause(){if(!started||ended)return;paused=!paused;document.getElementById('pauseMenu').classList.toggle('active',paused)}
function hideHUD(){['hud','quest'].forEach(id=>document.getElementById(id).style.display='none')}
function showHUD(){['hud','quest'].forEach(id=>document.getElementById(id).style.display=id==='hud'?'flex':'block')}

document.getElementById('startBtn').onclick=()=>{document.getElementById('title').classList.remove('active');started=true;showHUD();initMap();beep(330,.12)};
document.getElementById('pauseBtn').onclick=togglePause;document.getElementById('resumeBtn').onclick=togglePause;document.getElementById('restartPauseBtn').onclick=()=>location.reload();document.getElementById('restartBtn').onclick=()=>location.reload();document.getElementById('soundBtn').onclick=e=>{sound=!sound;e.currentTarget.textContent=sound?'♪':'×'};
hideHUD();initMap();requestAnimationFrame(loop);
