const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const mini=document.getElementById('minimap'),mctx=mini.getContext('2d');
let W=innerWidth,H=innerHeight,DPR=Math.min(devicePixelRatio||1,2);
function resize(){W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);mini.width=260;mini.height=260}resize();addEventListener('resize',resize);

const TS=64,MW=48,MH=36;
const player={x:1508,y:1120,r:16,vx:0,vy:0,health:100,energy:100,facing:0,inv:{wood:0,stone:0,gems:0,fruit:0},collected:0,started:false};
const keys={},resources=[],trees=[],rocks=[],crystals=[],ruins=[],animals=[],particles=[];
let camera={x:1508-1024,y:1120-768},time=0,day=1,objectiveStage=0,interact=null,toastTimer=0,mouse={x:0,y:0},attacking=0;

function hash(x,y){let n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
function noise(x,y){return (Math.sin(x*.006+y*.003)*.5+.5+Math.sin(x*.015-y*.011)*.25+.25+hash(x|0,y|0)*.25)}
function inWater(x,y){const cx=1536,cy=1152,dx=(x-cx)/1450,dy=(y-cy)/1150;return dx*dx+dy*dy>1}

// Populate world
for(let i=0;i<120;i++){let x=100+hash(i,2)*3020,y=100+hash(i,7)*2200;if(!inWater(x,y)&&Math.hypot(x-player.x,y-player.y)>240){trees.push({x,y,s:.75+hash(i,9)*.6,got:false,type:hash(i,3)>.25?'pine':'palm'})}}
for(let i=0;i<65;i++){let x=100+hash(i,12)*3020,y=100+hash(i,14)*2200;if(!inWater(x,y)&&Math.hypot(x-player.x,y-player.y)>220)rocks.push({x,y,s:.7+hash(i,11)*.5,got:false})}
for(let i=0;i<22;i++){let x=900+hash(i,21)*1500,y=500+hash(i,22)*1300;if(!inWater(x,y)&&hash(i,24)>.25)crystals.push({x,y,s:.7+hash(i,25)*.5,got:false})}
for(let i=0;i<34;i++){let x=100+hash(i,31)*3020,y=100+hash(i,32)*2200;if(!inWater(x,y)&&Math.hypot(x-player.x,y-player.y)>150)resources.push({x,y,type:hash(i,33)>.5?'fruit':'wood',got:false,s:.8+hash(i,34)*.3})}
ruins.push({x:2300,y:650,r:90,name:'Sunken Temple'});ruins.push({x:850,y:1550,r:75,name:'Old Lookout'});ruins.push({x:1850,y:480,r:70,name:'Crystal Cairn'});
for(let i=0;i<14;i++)animals.push({x:100+hash(i,41)*3000,y:100+hash(i,42)*2200,vx:0,vy:0,t:hash(i,43)*10});

function worldToScreen(x,y){return{x:x-camera.x,y:y-camera.y}}
function screenToWorld(x,y){return{x:x+camera.x,y:y+camera.y}}

function drawGround(){
 ctx.fillStyle='#d4c58f';ctx.fillRect(0,0,W,H);
 const sx=Math.floor(camera.x/TS)*TS,sy=Math.floor(camera.y/TS)*TS;
 for(let y=sy;y<camera.y+H+TS;y+=TS)for(let x=sx;x<camera.x+W+TS;x+=TS){
   const n=noise(x,y);let col=n>.72?'#668f62':n>.48?'#779f68':n>.32?'#91ad70':'#b4b978';
   ctx.fillStyle=inWater(x+32,y+32)?'#61aaa0':col;ctx.fillRect(x-camera.x,y-camera.y,TS+1,TS+1);
   if(n>.65&&!inWater(x,y)){ctx.fillStyle='rgba(45,93,65,.12)';ctx.fillRect(x-camera.x+10,y-camera.y+12,18,3)}
 }
 // shore foam
 ctx.fillStyle='rgba(236,225,174,.12)';for(let y=sy;y<camera.y+H+TS;y+=16)for(let x=sx;x<camera.x+W+TS;x+=16)if(inWater(x,y)&&!inWater(x-16,y))ctx.fillRect(x-camera.x,y-camera.y,12,2);
}
function ellipse(x,y,rx,ry,col){ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function shadow(x,y,r){ellipse(x,y,r,r*.35,'rgba(25,50,40,.16)')}

function drawTree(t){const p=worldToScreen(t.x,t.y);if(p.x<-60||p.x>W+60||p.y<-100||p.y>H+60)return;shadow(p.x,p.y+8,24*t.s);ctx.fillStyle='#65533a';ctx.fillRect(p.x-5*t.s,p.y-22*t.s,10*t.s,30*t.s);
 ctx.fillStyle=t.type==='pine'?'#315f48':'#4d7548';for(let k=0;k<3;k++){ellipse(p.x,p.y-35*t.s-k*8*t.s,(25-k*3)*t.s,(18-k*2)*t.s,ctx.fillStyle)}
 if(t.type==='pine'){ctx.fillStyle='#3b684e';for(let k=0;k<3;k++){ellipse(p.x,p.y-35*t.s-k*11*t.s,(25-k*4)*t.s,(16-k)*t.s,ctx.fillStyle)}}else{ellipse(p.x,p.y-42*t.s,24*t.s,21*t.s,'#4d7548');ellipse(p.x-13*t.s,p.y-38*t.s,17*t.s,15*t.s,'#66925a')}
}
function drawRock(r){const p=worldToScreen(r.x,r.y);if(p.x<-50||p.x>W+50||p.y<-50||p.y>H+50)return;shadow(p.x,p.y+5,20*r.s);ctx.fillStyle='#77796b';ctx.beginPath();ctx.moveTo(p.x-20*r.s,p.y+8);ctx.lineTo(p.x-13*r.s,p.y-14*r.s);ctx.lineTo(p.x+8*r.s,p.y-19*r.s);ctx.lineTo(p.x+21*r.s,p.y+7);ctx.closePath();ctx.fill();ctx.fillStyle='#999a85';ctx.beginPath();ctx.moveTo(p.x-12*r.s,p.y-13*r.s);ctx.lineTo(p.x+8*r.s,p.y-18*r.s);ctx.lineTo(p.x+3*r.s,p.y-2);ctx.closePath();ctx.fill()}
function drawCrystal(c){const p=worldToScreen(c.x,c.y);if(p.x<-40||p.x>W+40||p.y<-40||p.y>H+40)return;shadow(p.x,p.y+10,15*c.s);ctx.fillStyle='#80cfc4';ctx.beginPath();ctx.moveTo(p.x,p.y-28*c.s);ctx.lineTo(p.x+12*c.s,p.y-4*c.s);ctx.lineTo(p.x+5*c.s,p.y+10*c.s);ctx.lineTo(p.x-10*c.s,p.y+7*c.s);ctx.closePath();ctx.fill();ctx.fillStyle='#b6eee0';ctx.beginPath();ctx.moveTo(p.x,p.y-28*c.s);ctx.lineTo(p.x+3*c.s,p.y-3*c.s);ctx.lineTo(p.x-8*c.s,p.y+5*c.s);ctx.closePath();ctx.fill()}
function drawPlayer(){const p=worldToScreen(player.x,player.y);shadow(p.x,p.y+18,22);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(player.facing);ctx.fillStyle='#2f4e46';ctx.beginPath();ctx.moveTo(-15,10);ctx.lineTo(-12,-12);ctx.lineTo(12,-12);ctx.lineTo(15,10);ctx.closePath();ctx.fill();ctx.fillStyle='#d0a27c';ctx.beginPath();ctx.arc(0,-17,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d7b44f';ctx.beginPath();ctx.arc(0,-20,12,Math.PI,Math.PI*2);ctx.lineTo(12,-17);ctx.lineTo(-12,-17);ctx.closePath();ctx.fill();ctx.fillStyle='#cbd4b5';ctx.fillRect(-11,8,8,13);ctx.fillRect(4,8,8,13);ctx.fillStyle='#5b6e56';ctx.fillRect(-15,-7,30,5);if(attacking>0){ctx.strokeStyle='#dfe2bf';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(30,-10);ctx.stroke()}ctx.restore()}
function drawResource(r){if(r.got)return;const p=worldToScreen(r.x,r.y);if(p.x<-30||p.x>W+30||p.y<-30||p.y>H+30)return;if(r.type==='fruit'){shadow(p.x,p.y+7,11);ctx.fillStyle='#6f3e34';ctx.fillRect(p.x-1,p.y-18,2,9);ctx.fillStyle='#d8a94d';ctx.beginPath();ctx.arc(p.x-6,p.y-7,7,0,7);ctx.fill();ctx.fillStyle='#e9b84e';ctx.beginPath();ctx.arc(p.x+6,p.y-5,7,0,7);ctx.fill()}else{shadow(p.x,p.y+5,12);ctx.strokeStyle='#7a5a3d';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(p.x-12,p.y+5);ctx.lineTo(p.x+12,p.y-7);ctx.stroke();ctx.beginPath();ctx.moveTo(p.x-8,p.y-7);ctx.lineTo(p.x+8,p.y+8);ctx.stroke()}}

function drawRuins(r){const p=worldToScreen(r.x,r.y);if(p.x<-150||p.x>W+150||p.y<-150||p.y>H+150)return;ellipse(p.x,p.y,r.r,r.r*.25,'rgba(62,82,57,.25)');ctx.fillStyle='#a8a27e';ctx.strokeStyle='#747865';ctx.lineWidth=4;ctx.beginPath();ctx.arc(p.x,p.y,r.r,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(p.x,p.y,r.r-20,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#8f9477';ctx.beginPath();ctx.arc(p.x,p.y,18,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d7ce96';ctx.fillRect(p.x-7,p.y-35,14,70)}

function update(dt){
 if(!player.started)return;
 time+=dt;if(time>60){time=0;day++;document.getElementById('day').textContent='DAY '+day;toast('Night passes — a new day begins')}
 let dx=0,dy=0;if(keys.KeyW||keys.ArrowUp)dy--;if(keys.KeyS||keys.ArrowDown)dy++;if(keys.KeyA||keys.ArrowLeft)dx--;if(keys.KeyD||keys.ArrowRight)dx++;
 if(!dx&&!dy&&stickActive){dx=stickX;dy=stickY}
 const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
 const speed=keys.ShiftLeft&&player.energy>0?210:150;if(keys.ShiftLeft&&player.energy>0)player.energy-=18*dt;else player.energy=Math.min(100,player.energy+8*dt);
 let nx=player.x+dx*speed*dt,ny=player.y+dy*speed*dt;if(!inWater(nx,ny)){player.x=nx;player.y=ny}
 if(dx||dy)player.facing=Math.atan2(dy,dx);
 attacking=Math.max(0,attacking-dt*5);
 for(const t of trees){if(!t.got&&Math.hypot(player.x-t.x,player.y-t.y)<34){if(attacking>0){t.got=true;player.inv.wood+=3;gainProgress();spark(t.x,t.y,'#e2c68a')}}}
 for(const r of rocks){if(!r.got&&Math.hypot(player.x-r.x,player.y-r.y)<34){if(attacking>0){r.got=true;player.inv.stone+=2;spark(r.x,r.y,'#b7baa3');gainProgress()}}}
 for(const c of crystals){if(!c.got&&Math.hypot(player.x-c.x,player.y-c.y)<34){if(attacking>0){c.got=true;player.inv.gems+=1;spark(c.x,c.y,'#9ce8d8');gainProgress()}}}
 for(const r of resources){if(!r.got&&Math.hypot(player.x-r.x,player.y-r.y)<31){r.got=true;if(r.type==='fruit'){player.inv.fruit++;toast('Wild fruit gathered')}else{player.inv.wood++;toast('Driftwood collected')}gainProgress();spark(r.x,r.y,r.type==='fruit'?'#e6bd61':'#b48b5b')}}
 for(const a of animals){a.t+=dt;a.vx+=Math.sin(a.t*1.7)*dt*8;a.vy+=Math.cos(a.t*1.3)*dt*8;let av=Math.hypot(a.vx,a.vy)||1;a.vx/=av;a.vy/=av;a.x+=a.vx*14*dt;a.y+=a.vy*14*dt;if(inWater(a.x,a.y)){a.x=1500;a.y=1100}}
 // objective discover
 let nearest=Infinity,nearObj=null;for(const ru of ruins){const d=Math.hypot(player.x-ru.x,player.y-ru.y);if(d<ru.r+25&&d<nearest){nearest=d;nearObj=ru}}
 interact=nearObj;
 if(objectiveStage===0&&Math.hypot(player.x-1536,player.y-1152)>700){objectiveStage=1;setObjective('Recover 5 island materials',Math.min(100,player.collected/5*100));toast('Expedition started: gather resources')}
 else if(objectiveStage===1&&player.collected>=5){objectiveStage=2;setObjective('Find a forgotten ruin',0);toast('A ruin is marked on your chart')}
 else if(objectiveStage===2&&interact){objectiveStage=3;setObjective('Discover all three landmarks',1/3*100);toast('New landmark discovered')}
 updateHUD();camera.x+=(player.x-W/2-camera.x)*.08;camera.y+=(player.y-H/2-camera.y)*.08;camera.x=Math.max(0,Math.min(MW*TS-W,camera.x));camera.y=Math.max(0,Math.min(MH*TS-H,camera.y));
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}for(let i=particles.length-1;i>=0;i--)if(particles[i].life<=0)particles.splice(i,1);
}
function gainProgress(){player.collected++;if(objectiveStage===1)setObjective('Recover 5 island materials',Math.min(100,player.collected/5*100))}
function setObjective(text,p){document.getElementById('objectiveText').textContent=text;document.getElementById('progress').innerHTML='<i style="width:'+p+'%"></i>';let o=document.getElementById('objective');o.classList.remove('objectiveHit');void o.offsetWidth;o.classList.add('objectiveHit')}
function toast(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
function spark(x,y,col){for(let i=0;i<7;i++)particles.push({x,y,vx:(Math.random()-.5)*60,vy:(Math.random()-.5)*60,life:.6,col})}
function updateHUD(){document.getElementById('healthBar').style.width=player.health+'%';document.getElementById('healthText').textContent=Math.round(player.health);document.getElementById('energyBar').style.width=player.energy+'%';document.getElementById('energyText').textContent=Math.round(player.energy);document.getElementById('woodCount').textContent=player.inv.wood;document.getElementById('stoneCount').textContent=player.inv.stone;document.getElementById('gemCount').textContent=player.inv.gems;document.getElementById('fruitCount').textContent=player.inv.fruit}

function drawAnimals(){for(const a of animals){const p=worldToScreen(a.x,a.y);if(p.x<-30||p.x>W+30||p.y<-30||p.y>H+30)continue;shadow(p.x,p.y+8,10);ctx.fillStyle='#9d7953';ctx.beginPath();ctx.ellipse(p.x,p.y,11,7,Math.sin(a.t)*.2,0,7);ctx.fill();ctx.fillStyle='#5e4938';ctx.beginPath();ctx.arc(p.x+8,p.y-5,5,0,7);ctx.fill()}}

function drawMinimap(){mctx.clearRect(0,0,260,260);mctx.fillStyle='#72a88e';mctx.fillRect(0,0,260,260);mctx.fillStyle='#91ad70';for(let y=0;y<260;y+=8)for(let x=0;x<260;x+=8)if(!inWater(x*MW*TS/260,y*MH*TS/260))mctx.fillRect(x,y,7,7);mctx.fillStyle='#d9ca86';for(const ru of ruins)mctx.fillRect(ru.x/MW/TS*260-3,ru.y/MH/TS*260-3,6,6);mctx.fillStyle='#fff';mctx.beginPath();mctx.arc(player.x/MW/TS*260,player.y/MH/TS*260,5,0,7);mctx.fill();mctx.strokeStyle='rgba(255,255,255,.5)';mctx.beginPath();mctx.arc(130,130,118,0,7);mctx.stroke()}

function render(){drawGround();for(const ru of ruins)drawRuins(ru);for(const r of resources)drawResource(r);for(const t of trees)drawTree(t);for(const r of rocks)drawRock(r);for(const c of crystals)drawCrystal(c);drawAnimals();
 // draw particles
 for(const p of particles){const s=worldToScreen(p.x,p.y);ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.col;ctx.fillRect(s.x,s.y,4,4)}ctx.globalAlpha=1;
 drawPlayer();
 const prompt=document.getElementById('prompt');if(interact){prompt.textContent='E  EXPLORE '+interact.name.toUpper;prompt.classList.add('show')}else prompt.classList.remove('show');
 drawMinimap();
}
let last=performance.now();function loop(now){let dt=Math.min(.033,(now-last)/1000);last=now;update(dt);render();requestAnimationFrame(loop)}requestAnimationFrame(loop);

addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'&&interact){discover(interact)}if(e.code==='Space'){attacking=1;if(player.energy>5){for(const a of animals){if(Math.hypot(player.x-a.x,player.y-a.y)<50){a.vx=(a.x-player.x)*4;a.vy=(a.y-player.y)*4}}}}});
addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;const ch=document.getElementById('crosshair');ch.style.display='block';ch.style.left=(e.clientX-3)+'px';ch.style.top=(e.clientY-3)+'px'});
canvas.addEventListener('mousedown',()=>attacking=1);canvas.addEventListener('contextmenu',e=>e.prevent); 
function discover(r){toast(r.name+' discovered');if(r.name==='Sunken Temple')setObjective('Explore beyond the shoreline',100)}
document.getElementById('startButton').addEventListener('click',()=>{document.getElementById('startScreen').classList.add('hidden');player.started=true;camera.x=player.x-W/2;camera.y=player.y-H/2;toast('The island awaits');setObjective('Discover the island',12)});

let stickActive=false,stickX=0,stickY=0;const stick=document.getElementById('stick');function moveStick(e){const touch=e.touches&&e.touches[0];if(!touch)return;const q=stick.getBoundingClientRect(),cx=q.left+q.width/2,cy=q.top+q.height/2;stickX=(touch.clientX-cx)/35;stickY=(touch.clientY-cy)/35;const l=Math.hypot(stickX,stickY);if(l>1){stickX/=l;stickY/=l};stick.querySelector('i').style.transform=`translate(${stickX*24}px,${stickY*24}px)`}stick.addEventListener('touchstart',e=>{stickActive=true;moveStick(e)},{passive:true});stick.addEventListener('touchmove',e=>{moveStick(e)},{passive:true});stick.addEventListener('touchend',()=>{stickActive=false;stickX=0;stickY=0;stick.querySelector('i').style.transform=''},{passive:true});document.getElementById('actionBtn').addEventListener('touchstart',()=>{if(interact)discover(interact);else attacking=1},{passive:true});
