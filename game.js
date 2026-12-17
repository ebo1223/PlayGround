const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const needle = document.getElementById('needle');
const starCount = document.getElementById('stars-count');
const starRow = [...document.querySelectorAll('#star-row span')];
const hint = document.getElementById('hint');
const toast = document.getElementById('toast');

let W=0,H=0,DPR=1;
const world={w:1800,h:1200};
const player={x:900,y:875,r:14,angle:0,step:0};
const altar={x:900,y:875};
const stars=[
  {x:430,y:300,r:11,got:false},
  {x:1430,y:250,r:11,got:false},
  {x:1450,y:920,r:11,got:false}
];
const obstacles=[];
const wisps=[];
const particles=[];
let collected=0,started=false,ended=false,invulnerable=0,shake=0;
let camera={x:0,y:0};
const keys={};

function random(seed){ let t=seed+=0x6D2B79F5; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }
function makeWorld(){
  obstacles.length=0;
  // stone and tree-like obstacles, keeping routes open
  for(let i=0;i<90;i++){
    const x=100+random(i*5+1)*1600, y=110+random(i*5+2)*980;
    const d=Math.hypot(x-player.x,y-player.y);
    if(d<180) continue;
    if(stars.some(s=>Math.hypot(x-s.x,y-s.y)<100)) continue;
    obstacles.push({x,y,r:18+random(i*9)*24,type:random(i*3)>.48?'tree':'rock'});
  }
  wisps.length=0;
  for(let i=0;i<7;i++) wisps.push({x:350+i*180,y:500+(i%3)*120,baseX:350+i*180,baseY:500+(i%3)*120,phase:i*.9,r:12,speed:.012+i*.001});
  particles.length=0;
  for(let i=0;i<160;i++) particles.push({x:random(i*11)*world.w,y:random(i*13)*world.h,a:.15+random(i*17)*.55,r:.5+random(i*19)*1.8});
}
makeWorld();

function resize(){ DPR=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight; canvas.width=W*DPR; canvas.height=H*DPR; canvas.style.width=W+'px'; canvas.style.height=H+'px'; ctx.setTransform(DPR,0,0,DPR,0,0); }
addEventListener('resize',resize); resize();

function toastMsg(msg){ toast.textContent=msg; toast.classList.add('show'); clearTimeout(toastMsg.timer); toastMsg.timer=setTimeout(()=>toast.classList.remove('show'),1600); }

function move(dt){
  if(!started||ended) return;
  let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);
  let dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
  if(dx||dy){ const len=Math.hypot(dx,dy); dx/=len;dy/=len; const speed=dt*175; const nx=player.x+dx*speed,ny=player.y+dy*speed;
    if(!hitsObstacle(nx,player.y))player.x=Math.max(40,Math.min(world.w-40,nx));
    if(!hitsObstacle(player.x,ny))player.y=Math.max(40,Math.min(world.h-40,ny));
    player.angle=Math.atan2(dy,dx); player.step+=dt*7;
  }
  if(invulnerable>0)invulnerable-=dt;
  stars.forEach(s=>{ if(!s.got&&Math.hypot(player.x-s.x,player.y-s.y)<35){ s.got=true;collected++;starCount.textContent=collected;starRow[collected-1].classList.add('collected'); toastMsg(collected===3?'The constellation is complete':'Lost star recovered'); hint.textContent=collected===3?'Return to the stone circle.':'Follow the silver needle onward.'; }});
  if(collected===3&&Math.hypot(player.x-altar.x,player.y-altar.y)<52)finish();
  wisps.forEach(w=>{
    w.x=w.baseX+Math.cos(performance.now()*w.speed+w.phase)*46;
    w.y=w.baseY+Math.sin(performance.now()*w.speed*1.3+w.phase)*38;
    if(Math.hypot(player.x-w.x,player.y-w.y)<34&&invulnerable<=0){
      invulnerable=2; shake=12; collected=Math.max(0,collected-1);
      const lost=stars.findLast(s=>s.got); if(lost){lost.got=false;}
      starCount.textContent=collected; starRow.forEach((el,i)=>el.classList.toggle('collected',i<collected));
      hint.textContent='A wisp stole a star. Search for it again.'; toastMsg('The wisps stole a star!');
      player.x=altar.x;player.y=altar.y;
    }
  });
}
function hitsObstacle(x,y){ return obstacles.some(o=>Math.hypot(x-o.x,y-o.y)<o.r+player.r-3); }

function finish(){ if(ended)return; ended=true; setTimeout(()=>document.getElementById('end-screen').classList.remove('hidden'),900); }

function updateCompass(){
  let target;
  if(collected<3){ target=stars.find(s=>!s.got); }else target=altar;
  if(!target)return;
  const angle=Math.atan2(target.y-player.y,target.x-player.x)-cameraVisualAngle();
  needle.style.transform=`rotate(${angle+Math.PI/2}rad)`;
}
function cameraVisualAngle(){ return 0; }

function roundRect(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function render(time){
  ctx.save();
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle='#aeb79a';ctx.fillRect(0,0,W,H);
  if(started){
    const desiredX=player.x-W*.5, desiredY=player.y-H*.5;
    camera.x+=(desiredX-camera.x)*.08;camera.y+=(desiredY-camera.y)*.08;
  }
  camera.x=Math.max(0,Math.min(world.w-W,camera.x));camera.y=Math.max(0,Math.min(world.h-H,camera.y));
  const sx=shake>0?(Math.random()-.5)*shake:0; if(shake>0)shake*=.85;
  ctx.translate(-camera.x+sx,-camera.y+sx);

  // softly patterned meadow
  ctx.fillStyle='#abb79a';ctx.fillRect(0,0,world.w,world.h);
  ctx.globalAlpha=.14;
  for(let i=0;i<world.w;i+=38){ctx.fillStyle=i%76?'#809879':'#d1cfaa';ctx.fillRect(i,0,10,world.h)}
  ctx.globalAlpha=1;
  ctx.strokeStyle='rgba(70,95,78,.12)';ctx.lineWidth=1;
  for(let x=80;x<world.w;x+=120){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,world.h);ctx.stroke()}

  // winding moonlit paths
  ctx.beginPath();ctx.moveTo(0,790);ctx.bezierCurveTo(260,740,500,840,900,875);ctx.bezierCurveTo(1250,910,1480,760,1800,650);ctx.strokeStyle='#c9c4a3';ctx.lineWidth=150;ctx.lineCap='round';ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,790);ctx.bezierCurveTo(260,740,500,840,900,875);ctx.bezierCurveTo(1250,910,1480,760,1800,650);ctx.strokeStyle='rgba(229,224,194,.45)';ctx.lineWidth=112;ctx.stroke();

  // drifting motes
  particles.forEach(p=>{ctx.globalAlpha=p.a;ctx.fillStyle='#f7edb5';ctx.beginPath();ctx.arc(p.x,p.y+p.y*.002*Math.sin(time*.0003+p.x),p.r,0,7);ctx.fill();});ctx.globalAlpha=1;

  // altar
  drawAltar(time);

  // stars
  stars.forEach((s,i)=>{if(!s.got)drawStar(s,time,i)});
  // obstacles
  obstacles.forEach(o=>o.type==='tree'?drawTree(o):drawRock(o));
  // wisps
  wisps.forEach(w=>drawWisp(w,time));
  // player
  drawPlayer(time);
  ctx.restore();
  updateCompass();
  requestAnimationFrame(loop);
}

function drawAltar(time){
  ctx.save();ctx.translate(altar.x,altar.y);
  ctx.fillStyle='rgba(55,72,58,.16)';ctx.beginPath();ctx.ellipse(0,18,58,24,0,0,7);ctx.fill();
  ctx.fillStyle='#747a65';for(let i=0;i<8;i++){ctx.save();ctx.rotate(i*Math.PI/4);ctx.fillRect(-7,-43,14,25);ctx.restore()}
  ctx.fillStyle='#b9b28f';ctx.beginPath();ctx.arc(0,0,42,0,7);ctx.fill();ctx.strokeStyle='#747e68';ctx.lineWidth=5;ctx.stroke();
  ctx.fillStyle='#d0c69b';ctx.beginPath();ctx.arc(0,0,26,0,7);ctx.fill();
  if(collected===3){ctx.globalAlpha=.45+.25*Math.sin(time*.004);ctx.strokeStyle='#d8c66f';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,66+Math.sin(time*.003)*5,0,7);ctx.stroke();}
  ctx.globalAlpha=1;ctx.fillStyle='#eff0b6';ctx.font='22px Georgia';ctx.textAlign='center';ctx.fillText('✦',0,7);
  ctx.restore();
}
function drawStar(s,time,i){
  ctx.save();ctx.translate(s.x,s.y);ctx.globalAlpha=.35+.15*Math.sin(time*.004+i);ctx.fillStyle='#f5df83';ctx.beginPath();ctx.arc(0,0,26,0,7);ctx.fill();ctx.globalAlpha=1;
  ctx.shadowColor='#ffe79a';ctx.shadowBlur=18;ctx.fillStyle='#fff3b1';ctx.beginPath();
  for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,r=k%2?5:12;const x=Math.cos(a)*r,y=Math.sin(a)*r;k?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.restore();
}
function drawTree(o){
  ctx.save();ctx.translate(o.x,o.y);ctx.fillStyle='rgba(45,62,48,.16)';ctx.beginPath();ctx.ellipse(8,16,o.r*.9,o.r*.35,0,0,7);ctx.fill();
  ctx.fillStyle='#4f5f48';ctx.beginPath();ctx.arc(0,-o.r*.35,o.r*.72,0,7);ctx.fill();ctx.fillStyle='#64785b';ctx.beginPath();ctx.arc(-o.r*.25,-o.r*.65,o.r*.48,0,7);ctx.fill();ctx.fillStyle='#75856b';ctx.beginPath();ctx.arc(o.r*.28,-o.r*.58,o.r*.42,0,7);ctx.fill();ctx.fillStyle='#4b5841';ctx.fillRect(-4,-3,8,o.r*.7);ctx.restore();
}
function drawRock(o){ctx.save();ctx.translate(o.x,o.y);ctx.fillStyle='#879078';ctx.beginPath();ctx.moveTo(-o.r*.8,o.r*.35);ctx.quadraticCurveTo(-o.r*.7,-o.r*.55,0,-o.r*.72);ctx.quadraticCurveTo(o.r*.75,-o.r*.35,o.r*.8,o.r*.35);ctx.quadraticCurveTo(0,o.r*.65,-o.r*.8,o.r*.35);ctx.fill();ctx.fillStyle='rgba(220,218,190,.25)';ctx.beginPath();ctx.ellipse(-o.r*.2,-o.r*.35,o.r*.35,o.r*.15,-.5,0,7);ctx.fill();ctx.restore();}
function drawWisp(w,time){ctx.save();ctx.translate(w.x,w.y);ctx.globalAlpha=.18;ctx.fillStyle='#bce5ce';ctx.beginPath();ctx.arc(0,0,30,0,7);ctx.fill();ctx.globalAlpha=.9;ctx.fillStyle='#89b9a7';ctx.beginPath();ctx.arc(0,0,8+Math.sin(time*.006+w.phase)*2,0,7);ctx.fill();ctx.fillStyle='#d8efc8';ctx.beginPath();ctx.arc(-3,-3,3,0,7);ctx.fill();ctx.restore();}
function drawPlayer(time){
  ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);
  if(invulnerable>0&&Math.floor(invulnerable*10)%2)ctx.globalAlpha=.35;
  ctx.fillStyle='rgba(40,58,50,.25)';ctx.beginPath();ctx.ellipse(-2,12,15,6,0,0,7);ctx.fill();
  ctx.fillStyle='#d1b982';ctx.beginPath();ctx.moveTo(-10,-5);ctx.lineTo(-6,10);ctx.lineTo(8,10);ctx.lineTo(11,-5);ctx.closePath();ctx.fill();
  ctx.fillStyle='#3f5f58';ctx.beginPath();ctx.arc(0,-8,8,0,7);ctx.fill();
  ctx.fillStyle='#bd9c69';ctx.beginPath();ctx.arc(8,-8,5,0,7);ctx.fill();
  ctx.strokeStyle='#d8c18a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(7,-7);ctx.lineTo(18,-2);ctx.stroke();
  ctx.restore();
}

let last=performance.now();
function loop(now){const dt=Math.min(.032,(now-last)/1000);last=now;move(dt);render(now)}
requestAnimationFrame(loop);

addEventListener('keydown',e=>{keys[e.key]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.key]=false});
document.querySelectorAll('[data-dir]').forEach(btn=>{const dirs={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};const key=dirs[btn.dataset.dir];const on=e=>{e.preventPreventDefault?.();keys[key]=true};btn.addEventListener('pointerdown',on);btn.addEventListener('pointerup',()=>keys[key]=false);btn.addEventListener('pointerleave',()=>keys[key]=false);});

document.getElementById('start-btn').addEventListener('click',()=>{document.getElementById('start-screen').classList.add('hidden');started=true;toastMsg('The journey begins');});
document.getElementById('again-btn').addEventListener('click',()=>{location.reload()});
let sound=true;document.getElementById('sound-btn').addEventListener('click',e=>{sound=!sound;e.currentTarget.textContent=sound?'♪':'×'});
