const canvas=document.getElementById('c'),ctx=canvas.getContext('2d');
let W,H,DPR;function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
const world={w:1800,h:1200};
let started=false,won=false,time=0,shake=0,toastTimer;
const player={x:900,y:720,r:18,hp:100,coins:0,maps:0,dir:1,swing:0,inv:0};
const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();if(e.key===' '&&started&&!won)player.swing=.25;if(e.key.toLowerCase()==='e')interact()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
const pieces=[{x:420,y:350,t:false},{x:1370,y:430,t:false},{x:1130,y:990,t:false}];
const enemies=[{x:620,y:520,hp:2,a:0},{x:1280,y:650,hp:2,a:2},{x:940,y:980,hp:2,a:4},{x:470,y:850,hp:2,a:1},{x:1450,y:880,hp:2,a:3}];
const palms=[[300,430],[350,500],[1320,340],[1440,390],[1500,760],[270,760],[690,280],[1050,1030],[610,1040],[1250,1050],[990,310],[430,650]];
const rocks=[[520,320],[700,580],[760,850],[1320,520],[1500,650],[580,950],[1180,300],[350,620],[1400,960]];
const coins=[];for(let i=0;i<26;i++){let a=i*2.399,x=900+Math.cos(a)*((i%2?280:430)+i*5),y=600+Math.sin(a)*((i%2?210:330)+i*3);coins.push({x,y,t:false})}
const chest={x:900,y:440,opened:false};
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function onIsland(x,y){let nx=(x-900)/730,ny=(y-600)/500;let n=nx*nx+ny*ny;return n<1.05&&(y>100&&y<1100)}
function toast(s){let el=document.getElementById('toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1800)}
function interact(){if(dist(player,chest)<65){if(player.maps===3&&!chest.opened){chest.opened=true;won=true;document.getElementById('winText').textContent=`You escaped with ${player.coins} gold coins!`;setTimeout(()=>document.getElementById('win').style.display='grid',500)}else toast(player.maps===3?'Open the treasure chest!':'The chest needs 3 map pieces')}}
document.getElementById('play').onclick=()=>{started=true;document.getElementById('start').style.display='none'};document.getElementById('again').onclick=()=>location.reload();
function update(dt){if(!started||won)return;time+=dt;let dx=0,dy=0;if(keys.w||keys.arrowup)dy--;if(keys.s||keys.arrowdown)dy++;if(keys.a||keys.arrowleft)dx--;if(keys.d||keys.arrowright)dx++;if(dx||dy){let l=Math.hypot(dx,dy);dx/=l;dy/=l;if(onIsland(player.x+dx*150*dt,player.y)){player.x+=dx*150*dt}if(onIsland(player.x,player.y+dy*150*dt)){player.y+=dy*150*dt}if(Math.abs(dx)>0)player.dir=dx>0?1:-1}
player.swing=Math.max(0,player.swing-dt);player.inv=Math.max(0,player.inv-dt);shake=Math.max(0,shake-dt);
pieces.forEach(p=>{if(!p.t&&dist(player,p)<38){p.t=true;player.maps++;updateUI();toast('Map piece found!')}});
coins.forEach(c=>{if(!c.t&&dist(player,c)<28){c.t=true;player.coins+=10;updateUI();}});
if(dist(player,chest)<58){};
for(const e of enemies){if(e.hp<=0)continue;e.a+=dt*.8;let d=Math.hypot(player.x-e.x,player.y-e.y);if(d<260){let dx=(player.x-e.x)/d,dy=(player.y-e.y)/d;e.x+=dx*42*dt;e.y+=dy*42*dt;if(d<38&&player.inv<=0){player.hp-=10;player.inv=1.2;shake=.2;if(player.hp<=0){player.hp=100;player.x=900;player.y=720;toast('The island brought you back')}}}
if(player.swing>0&&dist(player,e)<55){let fx=(e.x-player.x)*player.dir;if(fx>-30){e.hp--;e.x+=(player.x<e.x?1:-1)*35;shake=.12;if(e.hp<=0){player.coins+=25;updateUI();toast('Pirate defeated! +25')}}}}
updateUI()}
function updateUI(){document.getElementById('hpText').textContent=player.hp;document.getElementById('mapText').textContent=player.maps+' / 3';document.getElementById('coinText').textContent=player.coins;document.getElementById('questSub').textContent='Map pieces '+player.maps+' / 3'}
function camera(){let camx=Math.max(0,Math.min(world.w-W,player.x-W/2)),camy=Math.max(0,Math.min(world.h-H,player.y-H/2));ctx.translate(-camx+(shake?Math.sin(time*80)*4:0),-camy+(shake?Math.cos(time*70)*4:0));}
function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function draw(){ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#2e96a0';ctx.fillRect(0,0,W,H);camera();for(let y=-30;y<world.h;y+=42){for(let x=-30;x<world.w;x+=42){let v=(Math.sin(x*.03+time*.8)+Math.sin(y*.04-time*.5))*2;ctx.fillStyle=v>1?'#329fa6':'#2b929c';ctx.fillRect(x+(Math.sin(time+y)*3),y,42,42)}}
// island
ctx.save();ctx.beginPath();ctx.moveTo(180,560);ctx.bezierCurveTo(210,300,520,190,790,220);ctx.bezierCurveTo(1120,150,1500,260,1610,520);ctx.bezierCurveTo(1700,800,1490,1065,1180,1080);ctx.bezierCurveTo(790,1160,430,1070,230,880);ctx.bezierCurveTo(120,770,130,650,180,560);ctx.closePath();ctx.fillStyle='#d0bd78';ctx.fill();ctx.clip();ctx.fillStyle='#79a94f';ctx.fillRect(150,180,1500,930);ctx.globalAlpha=.12;ctx.fillStyle='#f0e9b3';for(let i=0;i<100;i++){let x=(i*173)%1500+150,y=(i*97)%900+200;ctx.beginPath();ctx.arc(x,y,20+(i%4)*8,0,7);ctx.fill()}ctx.restore();
// paths
ctx.strokeStyle='#bba968';ctx.lineCap='round';ctx.lineWidth=90;ctx.beginPath();ctx.moveTo(900,720);ctx.bezierCurveTo(800,610,700,520,420,350);ctx.stroke();ctx.beginPath();ctx.moveTo(900,720);ctx.bezierCurveTo(1040,650,1250,500,1370,430);ctx.stroke();ctx.beginPath();ctx.moveTo(900,720);ctx.bezierCurveTo(980,820,1050,900,1130,990);ctx.stroke();
// decorative palms
palms.forEach(([x,y])=>drawPalm(x,y));rocks.forEach(([x,y])=>drawRock(x,y));
coins.forEach(c=>{if(!c.t){ctx.fillStyle='#8b5a1b';ctx.beginPath();ctx.arc(c.x,c.y+2,8,0,7);ctx.fill();ctx.fillStyle='#ffd84d';ctx.beginPath();ctx.arc(c.x,c.y,8,0,7);ctx.fill();ctx.fillStyle='#fff09a';ctx.fillRect(c.x-2,c.y-5,3,10)}});
pieces.forEach(p=>{if(!p.t)drawMap(p.x,p.y)});drawChest();
enemies.forEach(e=>{if(e.hp>0)drawPirate(e)});drawPlayer();
// vignette
ctx.setTransform(DPR,0,0,DPR,0,0);let g=ctx.createRadialGradient(W/2,H/2,180,W/2,H/2,Math.max(W,H)*.7);g.addColorStop(.45,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(3,20,18,.36)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
function drawPalm(x,y){ctx.fillStyle='#714a2a';ctx.fillRect(x-7,y-3,14,55);ctx.translate(x,y);ctx.fillStyle='#55a94e';for(let i=0;i<7;i++){ctx.rotate(Math.PI*2/7);ctx.beginPath();ctx.ellipse(31,0,36,8,-.15,0,7);ctx.fill()}ctx.translate(-x,-y);ctx.fillStyle='#4a3525';ctx.beginPath();ctx.arc(x-9,y+8,7,0,7);ctx.arc(x+8,y+10,7,0,7);ctx.fill()}
function drawRock(x,y){ellipse(x,y+5,24,13,'rgba(39,70,47,.25)');ellipse(x,y,25,18,'#74796a');ctx.fillStyle='#a0a28d';ctx.beginPath();ctx.moveTo(x-14,y-10);ctx.lineTo(x+2,y-23);ctx.lineTo(x+19,y-8);ctx.lineTo(x+13,y+8);ctx.lineTo(x-13,y+7);ctx.fill()}
function drawMap(x,y){ctx.save();ctx.translate(x,y);ctx.shadowColor='#4b3517';ctx.shadowBlur=10;ctx.fillStyle='#ead49a';ctx.fillRect(-18,-14,36,28);ctx.strokeStyle='#9c7443';ctx.lineWidth=3;ctx.strokeRect(-18,-14,36,28);ctx.beginPath();ctx.strokeStyle='#7d5b3a';ctx.moveTo(-10,7);ctx.quadraticCurveTo(0,-10,10,7);ctx.stroke();ctx.fillStyle='#be6338';ctx.beginPath();ctx.arc(5,-5,4,0,7);ctx.fill();ctx.restore()}
function drawChest(){let x=chest.x,y=chest.y;ellipse(x,y+20,36,13,'rgba(50,58,32,.35)');ctx.fillStyle='#6f3f21';ctx.fillRect(x-32,y-18,64,42);ctx.fillStyle=chest.opened?'#4e2e1d':'#9a5b2c';ctx.beginPath();ctx.ellipse(x,y-18,32,23,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#d4b34d';ctx.fillRect(x-4,y-15,8,38);ctx.fillStyle='#e7ca67';ctx.fillRect(x-9,y-2,18,13)}
function drawPirate(e){ctx.save();ctx.translate(e.x,e.y);ellipse(0,18,23,10,'rgba(50,58,32,.35)');ctx.fillStyle='#a85f35';ctx.beginPath();ctx.arc(0,-8,16,0,7);ctx.fill();ctx.fillStyle='#2f3d3a';ctx.beginPath();ctx.arc(0,-16,19,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#d95b43';ctx.fillRect(-17,-15,34,8);ctx.fillStyle='#fff';ctx.fillRect(-10,-9,5,4);ctx.fillRect(5,-9,5,4);ctx.fillStyle='#55402d';ctx.fillRect(-13,8,26,20);ctx.fillStyle='#d5b37a';ctx.fillRect(-14,24,9,12);ctx.fillRect(5,24,9,12);ctx.restore()}
function drawPlayer(){ctx.save();ctx.translate(player.x,player.y);ellipse(0,21,24,10,'rgba(38,62,39,.4)');ctx.fillStyle='#2d6c64';ctx.beginPath();ctx.arc(0,6,19,0,7);ctx.fill();ctx.fillStyle='#e8bf86';ctx.beginPath();ctx.arc(0,-12,14,0,7);ctx.fill();ctx.fillStyle='#d7a446';ctx.beginPath();ctx.arc(0,-18,16,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#493727';ctx.fillRect(-16,-18,32,6);ctx.fillStyle='#3f3227';ctx.fillRect(-12,20,9,14);ctx.fillRect(4,20,9,14);ctx.fillStyle='#c93f36';ctx.fillRect(-6,-18,12,5);if(player.swing>0){ctx.rotate(player.dir*(.8-player.swing*2));ctx.strokeStyle='#e7e1ca';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(42,-28);ctx.stroke();ctx.strokeStyle='#a8aaa1';ctx.lineWidth=2;ctx.stroke()}ctx.restore()}
let last=performance.now();function loop(t){let dt=Math.min(.033,(t-last)/1000);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);