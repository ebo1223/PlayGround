const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,DPR,started=false,last=0,time=0,shake=0;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
const world={w:2400,h:1600};
const player={x:1200,y:800,r:18,hp:100,max:100,speed:210,coins:0,dir:1,attack:0,inv:0,angle:0};
const keys={};addEventListener('keydown',e=>{keys[e.key.toLower]=keys[e.key.toLowerCase()]=true;if(e.code==='Space')attack();if(e.key.toLowerCase()==='e')interact();});addEventListener('keyup',e=>{keys[e.key.toLower]=keys[e.key.toLowerCase()]=false});
document.querySelectorAll('#touch button').forEach(b=>b.addPointerCapture&&b.addEventListener('pointerdown',e=>{e.preventDefault();if(b.id==='attack')attack();else keys[b.dataset.key]=true;b.setPointerCapture(e.pointerId)}));document.querySelectorAll('#touch button').forEach(b=>b.addEventListener('pointerup',()=>{if(b.dataset.key)keys[b.dataset.key]=false}));
document.getElementById('play').onclick=()=>{started=true;document.getElementById('start').classList.add('hide')};
function rand(seed){let x=Math.sin(seed*999)*10000;return x-Math.floor(x)}
const trees=[],rocks=[],flowers=[],coins=[],enemies=[],slimes=[];
for(let i=0;i<145;i++){let x=rand(i+1)*world.w,y=rand(i+47)*world.h;if(Math.hypot(x-player.x,y-player.y)>170&&(x<760||x>1650||y<500||y>1100||rand(i)>0.65))trees.push({x,y,s:.75+rand(i+2)*.7,c:rand(i)>0.7?'#355b43':'#426b48'})}
for(let i=0;i<45;i++){let x=rand(i+91)*world.w,y=rand(i+122)*world.h;rocks.push({x,y,s:.5+rand(i)*.7})}
for(let i=0;i<260;i++){let x=rand(i+301)*world.w,y=rand(i+400)*world.h;flowers.push({x,y,c:['#efcf72','#d9e79a','#d98b79'][i%3]})}
for(let i=0;i<18;i++){coins.push({x:rand(i+600)*world.w,y:rand(i+650)*world.h,taken:false})}
for(let i=0;i<12;i++){let a=i/12*Math.PI*2,r=320+i%3*70;enemies.push({x:1200+Math.cos(a)*r,y:800+Math.sin(a)*r,hp:30,max:30,t:rand(i)*10,hit:0})}
const shrine={x:2070,y:760,r:55,active:false};const compass={x:1540,y:370,taken:false};
function attack(){if(!started)return;if(player.attack>0)return;player.attack=.32}
let messageTimer=0;
function interact(){const d=Math.hypot(player.x-shrine.x,player.y-shrine.y);if(d<90&&!shrine.active&&coins>=5){shrine.active=true;coin=0;show('Ancient spirit awakened!')} }
let coin=0;
function show(t){const el=document.getElementById('message');el.textContent=t;el.classList.add('show');messageTimer=2}
function update(dt){if(!started)return;time+=dt;if(messageTimer>0){messageTimer-=dt;if(messageTimer<=0)document.getElementById('message').classList.remove('show')}if(shake>0)shake-=dt;
 let dx=(keys.d||keys.right?1:0)-(keys.a||keys.left?1:0),dy=(keys.s||keys.down?1:0)-(keys.w||keys.up?1:0),l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;player.x=Math.max(30,Math.min(world.w-30,player.x+dx*player.speed*dt));player.y=Math.max(30,Math.min(world.h-30,player.y+dy*player.speed*dt));if(Math.abs(dx)>0)player.dir=dx>0?1:-1;if(dx||dy)player.angle+=dt*8;
 player.attack=Math.max(0,player.attack-dt);player.inv=Math.max(0,player.inv-dt);
 coins.forEach(c=>{if(!c.taken&&Math.hypot(player.x-c.x,player.y-c.y)<25){c.taken=true;player.coins++;show('Sunstone collected');}});
 if(!compass.taken&&Math.hypot(player.x-compass.x,player.y-compass.y)<30){compass.taken=true;show('Lost compass found!');document.getElementById('questtitle').textContent='Awaken the guardian';document.getElementById('questtext').textContent='Collect sunstones'}
 enemies.forEach(e=>{e.hit=Math.max(0,e.hit-dt);let d=Math.hypot(player.x-e.x,player.y-e.y);if(d<260){let vx=(player.x-e.x)/d,vy=(player.y-e.y)/d;e.x+=vx*35*dt;e.y+=vy*35*dt}if(d<36&&player.inv<=0){player.hp-=12;player.inv=1;shake=.3;show('The island fights back')}if(player.attack>.18&&d<55&&e.hit<=0){e.hp-=15;e.hit=.4;shake=.12;if(e.hp<=0){e.dead=true;e.x=-9999}}});
 player.hp=Math.max(0,player.hp);document.getElementById('hp').style.width=(player.hp/player.max*100)+'%';document.getElementById('hptext').textContent=Math.ceil(player.hp);document.getElementById('coins').textContent=player.coins;
 if(player.hp<=0){show('The mist has claimed you — press R to rise');if(keys.r||keys.R)location.reload()} }
function draw(){ctx.clearRect(0,0,W,H);let camX=Math.max(0,Math.min(world.w-W,player.x-W/2)),camY=Math.max(0,Math.min(world.h-H,player.y-H/2));if(shake>0){camX+=(Math.random-.5)*10;camY+=(Math.random-.5)*10}ctx.save();ctx.translate(-camX,-camY);
 // ground
 ctx.fillStyle='#688b58';ctx.fillRect(0,0,world.w,world.h);
 ctx.fillStyle='#79a064';for(let x=0;x<world.w;x+=80)for(let y=0;y<world.h;y+=80){if(rand(x/80+y/80*9)>.45)ctx.fillRect(x+rand(x)*35,y+rand(y)*35,20,16)}
 // paths
 ctx.strokeStyle='#baa66f';ctx.lineCap='round';ctx.lineWidth=110;ctx.globalAlpha=.35;ctx.beginPath();ctx.moveTo(0,850);ctx.bezierCurveTo(500,720,850,950,1200,800);ctx.bezierCurveTo(1550,650,1900,700,2400,520);ctx.stroke();ctx.globalAlpha=1;
 // water edge cove
 ctx.fillStyle='#4e8e81';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(420,0);ctx.bezierCurveTo(330,250,420,460,220,650);ctx.bezierCurveTo(100,780,20,720,0,760);ctx.fill();
 flowers.forEach(f=>{ctx.fillStyle=f.c;ctx.beginPath();ctx.arc(f.x,f.y,2,0,7);ctx.fill()});
 rocks.forEach(r=>{ctx.fillStyle='#71806a';ctx.beginPath();ctx.ellipse(r.x,r.y,r.s*16,r.s*11,0,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.12)';ctx.beginPath();ctx.ellipse(r.x-r.s*5,r.y-r.s*4,r.s*7,r.s*3,0,0,7);ctx.fill()});
 trees.forEach(t=>{ctx.fillStyle='rgba(27,55,35,.22)';ctx.beginPath();ctx.ellipse(t.x+12,t.y+17,t.s*26,t.s*8,0,0,7);ctx.fill();ctx.fillStyle='#6d5037';ctx.fillRect(t.x-5*t.s,t.y-2,t.s*10,t.s*18);ctx.fillStyle=t.c;for(let k=0;k<3;k++){ctx.beginPath();ctx.arc(t.x+(k-1)*13*t.s,t.y-(k%2)*8*t.s,t.s*(24-k*2),0,7);ctx.fill()}ctx.fillStyle='rgba(255,255,255,.08)';ctx.beginPath();ctx.arc(t.x-8*t.s,t.y-16*t.s,t.s*10,0,7);ctx.fill()});
 // compass
 if(!compass.taken){ctx.save();ctx.translate(compass.x,compass.y);ctx.rotate(time*.8);ctx.fillStyle='#dcbe69';ctx.fillRect(-12,-12,24,24);ctx.fillStyle='#3b6d64';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,0);ctx.lineTo(0,8);ctx.lineTo(-5,0);ctx.fill();ctx.restore()}
 // shrine
 ctx.save();ctx.translate(shrine.x,shrine.y);ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(0,28,70,22,0,0,7);ctx.fill();ctx.fillStyle=shrine.active?'#69bea3':'#777f67';ctx.beginPath();ctx.arc(0,0,shrine.r,Math.PI,0);ctx.fill();ctx.fillStyle='#d0b66f';ctx.fillRect(-8,-58,16,58);ctx.fillStyle=shrine.active?'#ffe4a1':'#bec09a';ctx.beginPath();ctx.arc(0,-65,18,0,7);ctx.fill();ctx.restore();
 coins.forEach(c=>{if(!c.taken){ctx.save();ctx.translate(c.x,c.y);ctx.scale(.7+Math.abs(Math.sin(time*3+c.x))*0.3,1);ctx.fillStyle='#f4ca63';ctx.beginPath();ctx.arc(0,0,9,0,7);ctx.fill();ctx.fillStyle='#fff1a2';ctx.beginPath();ctx.arc(-3,-3,3,0,7);ctx.fill();ctx.restore()}});
 enemies.forEach(e=>{if(e.dead)return;ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(0,12,18,7,0,0,7);ctx.fill();ctx.fillStyle=e.hit?'#fff4b0':'#8d9c50';ctx.beginPath();ctx.arc(0,0,15+Math.sin(time*4+e.t)*2,0,7);ctx.fill();ctx.fillStyle='#2d493d';ctx.fillRect(-8,-3,4,4);ctx.fillRect(4,-3,4,4);ctx.restore();ctx.fillStyle='#263e35';ctx.fillRect(e.x-18,e.y-25,36,4);ctx.fillStyle='#df7358';ctx.fillRect(e.x-18,e.y-25,36*(e.hp/e.max),4)});
 // player
 ctx.save();ctx.translate(player.x,player.y);ctx.scale(player.dir,1);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(0,16,19,7,0,0,7);ctx.fill();ctx.fillStyle=player.inv>0?'#fff':'#e0b07a';ctx.beginPath();ctx.arc(0,-5,13,0,7);ctx.fill();ctx.fillStyle='#394c3c';ctx.beginPath();ctx.moveTo(-16,5);ctx.quadraticCurveTo(-12,24,0,25);ctx.quadraticCurveTo(12,24,16,5);ctx.quadraticCurveTo(0,-1,-16,5);ctx.fill();ctx.fillStyle='#b67c4d';ctx.fillRect(-11,-20,22,7);ctx.fillStyle='#263a32';ctx.fillRect(-11,-22,22,5);if(player.attack>0){ctx.strokeStyle='#d9ca99';ctx.lineWidth=5;ctx.beginPath();ctx.arc(5,0,32,-1.1,1.1);ctx.stroke()}ctx.restore();
 ctx.restore();
 // vignette
 let g=ctx.createRadialGradient(W/2,H/2,180,W/2,H/2,Math.max(W,H*.7));g.addColorStop(.5,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(10,35,28,.38)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
