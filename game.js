const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

let W=0,H=0,DPR=1,game=false,paused=false,startTime=0,elapsed=0,won=false;
let player,coins,rocks,trees,birds,viewY=0;
const keys={};

function resize(){
  DPR=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight;
  canvas.width=W*DPR; canvas.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0);
}
addEventListener('resize',resize); resize();

function reset(){
  player={x:W/2,y:H-155,vx:0,vy:-3.1,angle:0,tilt:0};
  viewY=0; won=false; elapsed=0;
  coins=[];
  for(let i=0;i<8;i++) coins.push({x:W*.5+(i%2?110:-110)+(i%3-1)*28,y:H-330-i*360,got:false,spin:i*.7});
  rocks=[];
  for(let i=0;i<18;i++) rocks.push({x:70+Math.random()*Math.max(100,W-140),y:H-260-i*175-Math.random()*100,r:14+Math.random()*14,a:Math.random()*6});
  trees=[];
  for(let i=0;i<55;i++) trees.push({x:Math.random()<.5?20+Math.random()*W*.22:W*.78+Math.random()*W*.18,y:H+100-i*75-Math.random()*30,s:.65+Math.random()*1.15});
  birds=[];
  for(let i=0;i<8;i++) birds.push({x:Math.random()*W,y:100+Math.random()*H*.55,s:.3+Math.random()*.5,p:Math.random()*6});
}

function roadAt(y){
  const world=player?player.y-viewY:y;
  const t=(world-H*.5)/H;
  return W/2+Math.sin(t*2.1)*W*.08+Math.sin(t*.65)*W*.11;
}

function drawBackground(){
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#93c3d0'); sky.addColorStop(.55,'#cbd9b3'); sky.addColorStop(1,'#7f9c58');
  ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(246,244,215,.8)';
  for(let i=0;i<5;i++){ const x=(i*260-viewY*.08)%(W+300)-100,y=80+(i%3)*38; ctx.beginPath();ctx.arc(x,y,25,0,7);ctx.arc(x+28,y-8,34,0,7);ctx.arc(x+65,y,24,0,7);ctx.fill(); }
  ctx.fillStyle='#718d68';
  ctx.beginPath();ctx.moveTo(0,H*.42);ctx.lineTo(W*.18,H*.26);ctx.lineTo(W*.36,H*.43);ctx.lineTo(W*.53,H*.25);ctx.lineTo(W*.72,H*.41);ctx.lineTo(W*.9,H*.23);ctx.lineTo(W,H*.38);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
  ctx.fillStyle='#91a86c';ctx.fillRect(0,H*.42,W,H*.58);
}

function worldToScreen(y){ return y+viewY; }

function drawRoad(){
  ctx.save();
  ctx.beginPath();
  for(let sy=-100;sy<H+150;sy+=8){
    const wy=sy-viewY;
    const cx=W/2+Math.sin(wy*.002)*W*.08+Math.sin(wy*.0007)*W*.11;
    if(sy===-100) ctx.moveTo(cx-150,sy); else ctx.lineTo(cx-150,sy);
  }
  for(let sy=H+140;sy>=-110;sy-=8){
    const wy=sy-viewY;
    const cx=W/2+Math.sin(wy*.002)*W*.08+Math.sin(wy*.0007)*W*.11;
    ctx.lineTo(cx+150,sy);
  }
  ctx.closePath();ctx.fillStyle='#9a8159';ctx.fill();ctx.clip();
  ctx.fillStyle='rgba(228,190,116,.18)';
  for(let i=-10;i<40;i++){ let y=i*90-viewY*.2%90;ctx.fillRect(0,y,W,18); }
  ctx.restore();
  ctx.save(); ctx.setLineDash([22,28]);ctx.lineWidth=4;ctx.strokeStyle='rgba(244,222,159,.72)';ctx.beginPath();
  for(let sy=-100;sy<H+150;sy+=8){
    const cx=W/2+Math.sin((sy-viewY)*.002)*W*.08+Math.sin((sy-viewY)*.0007)*W*.11;
    if(sy===-100)ctx.moveTo(cx,sy);else ctx.lineTo(cx,sy);
  }ctx.stroke();ctx.restore();
}

function drawTree(t){
  const y=worldToScreen(t.y); if(y<-100||y>H+100)return;
  ctx.save();ctx.translate(t.x,y);ctx.scale(t.s,t.s);
  ctx.fillStyle='#4a3b29';ctx.fillRect(-4,-10,8,26);
  ctx.fillStyle='#47734a';ctx.beginPath();ctx.arc(0,-18,18,0,7);ctx.arc(-11,-7,13,0,7);ctx.arc(12,-5,14,0,7);ctx.fill();
  ctx.fillStyle='#75945b';ctx.beginPath();ctx.arc(-5,-25,10,0,7);ctx.fill();ctx.restore();
}
function drawRock(r){
  const y=worldToScreen(r.y);if(y<-60||y>H+60)return;
  ctx.save();ctx.translate(r.x,y);ctx.rotate(r.a);ctx.fillStyle='#77705b';ctx.beginPath();ctx.moveTo(-r.r*.8,r.r*.5);ctx.lineTo(-r.r*.5,-r.r*.6);ctx.lineTo(r.r*.45,-r.r*.7);ctx.lineTo(r.r,r.r*.3);ctx.closePath();ctx.fill();ctx.fillStyle='#aaa58e';ctx.beginPath();ctx.moveTo(-r.r*.45,-r.r*.5);ctx.lineTo(r.r*.35,-r.r*.65);ctx.lineTo(r.r*.1,-r.r*.1);ctx.closePath();ctx.fill();ctx.restore();
}
function drawCoin(c,time){
  if(c.got)return;const y=worldToScreen(c.y);if(y<-50||y>H+50)return;
  const squash=.45+Math.abs(Math.sin(time*.003+c.spin))*0.55;
  ctx.save();ctx.translate(c.x,y);ctx.scale(squash,1);ctx.fillStyle='#efae32';ctx.beginPath();ctx.arc(0,0,18,0,7);ctx.fill();ctx.strokeStyle='#fff0a1';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#fff1a4';ctx.beginPath();ctx.moveTo(-5,-8);ctx.lineTo(6,-8);ctx.lineTo(9,0);ctx.lineTo(5,9);ctx.lineTo(-7,7);ctx.closePath();ctx.fill();ctx.restore();
}

function drawPlayer(){
  const x=player.x,y=player.y;
  ctx.save();ctx.translate(x,y);ctx.rotate(player.angle);
  ctx.fillStyle='rgba(28,38,21,.25)';ctx.beginPath();ctx.ellipse(0,24,33,12,0,0,7);ctx.fill();
  ctx.fillStyle='#263b25';ctx.fillRect(-39,-20,15,42);ctx.fillRect(24,-20,15,42);
  ctx.fillStyle='#d9652d';ctx.fillRect(-31,-32,62,64);ctx.strokeStyle='#5a2e20';ctx.lineWidth=4;ctx.strokeRect(-31,-32,62,64);
  ctx.fillStyle='#f1c15a';ctx.fillRect(-22,-20,44,25);
  ctx.fillStyle='#263844';ctx.fillRect(-18,-16,36,17);
  ctx.fillStyle='#f2a13b';ctx.fillRect(-34,-38,68,12);
  ctx.fillStyle='#263b25';ctx.fillRect(-39,-30,8,18);ctx.fillRect(31,-30,8,18);ctx.fillRect(-39,10,8,18);ctx.fillRect(31,10,8,18);
  ctx.restore();
}

function update(dt,time){
  if(!game||paused)return;
  elapsed=(time-startTime)/1000;
  const accel=0.022*dt;
  if(keys.ArrowLeft||keys.KeyA)player.vx-=accel;
  if(keys.ArrowRight||keys.KeyD)player.vx+=accel;
  player.vx*=Math.pow(.94,dt);
  player.vx=Math.max(-6,Math.min(6,player.vx));
  player.x+=player.vx*dt;
  player.vy-=.002*dt;
  player.vy=Math.max(-6,-2.4); player.y+=player.vy*dt;
  player.angle+=((player.vx*.035)-player.angle)*.12;
  const cx=W/2+Math.sin(player.y*.002)*W*.08+Math.sin(player.y*.0007)*W*.11;
  if(player.x<cx-145||player.x>cx+145){ player.vx*=.92; player.vy*=.995; }
  if(player.x<38||player.x>W-38){player.vx*=-.35;player.x=Math.max(38,Math.min(W-38,player.x));}
  viewY=player.y-(H-155);
  let got=0;
  coins.forEach(c=>{if(!c.got&&Math.hypot(player.x-c.x,(player.y-c.y))<38){c.got=true;got++;}});
  rocks.forEach(r=>{if(Math.hypot(player.x-r.x,(player.y-r.y))<38){player.vx+=(player.x-r.x)*.12;player.vy+=.08;}});
  if(got) $('message').textContent=['Nice find!','Trail coin secured!','Keep rolling!'][Math.floor(Math.random()*3)];
  const collected=coins.filter(c=>c.got).length;
  $('coins').textContent=collected+' / 8';
  const progress=Math.max(0,Math.min(100,((H-155-player.y)/(H-155-(-2650)))*100));
  $('progressFill').style.width=progress+'%'; $('distance').textContent=Math.round(progress)+'%';
  const sec=Math.floor(elapsed);$('time').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
  if(player.y<-2750){finish(collected>=8);}
}

function finish(success){
  if(won)return;won=true;game=false;
  const panel=$('finish');panel.style.display='grid';
  $('finishText').textContent=success?`Base camp reached with all 8 coins in ${$('time').textContent}!`:'You made it! Collect the remaining trail coins and try again.';
}

function loop(time){
  update(dt(time),time);draw(time);requestAnimationFrame(loop);
}
let last=0;
function dt(time){const d=Math.min(2,(time-last)/16.67||1);last=time;return d;}
function draw(time){
  drawBackground();drawRoad();
  birds.forEach(b=>{const y=b.y-viewY*.02;ctx.fillStyle='rgba(53,78,78,.7)';ctx.beginPath();ctx.arc(b.x,y,2,0,7);ctx.arc(b.x+8,y-3,2,0,7);ctx.fill();});
  trees.slice().sort((a,b)=>a.y-b.y).forEach(drawTree);
  rocks.forEach(drawRock);coins.forEach(c=>drawCoin(c,time));drawPlayer();
}

addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();});
addEventListener('keyup',e=>keys[e.code]=false);

function start(){reset();game=true;startTime=performance.now();last=startTime;$('start').classList.add('hidden');$('finish').style.display='none';$('message').textContent='Find all 8 trail coins, then reach the camp!';}
$('play').onclick=start;$('again').onclick=start;
reset();requestAnimationFrame(loop);
