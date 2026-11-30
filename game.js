const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const mission = document.getElementById('mission');
const healthEl = document.getElementById('health');
const ammoEl = document.getElementById('ammo');
const objectiveEl = document.getElementById('objective');
const messageEl = document.getElementById('message');

let W=innerWidth,H=innerHeight,DPR=Math.min(devicePixelRatio,2);
function resize(){ W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio,2);canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0); }
addEventListener('resize',resize);resize();

const keys={}, mouse={x:W/2,y:H/2,down:false};
addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY});
canvas.addEventListener('mousedown',()=>mouse.down=true); addEventListener('mouseup',()=>mouse.down=false);

let game,started=false,last=0;
const rnd=(a,b)=>a+Math.random()*(b-a);

function reset(){
  game={running:false,won:false,time:0,camera:{x:0,y:0},health:100,ammo:12,reserve:36,reload:0,hasData:false,flash:0,shake:0,
    player:{x:0,y:520,r:13,angle:0,inv:0},
    enemies:[
      {x:-330,y:300,r:13,hp:3,angle:0,alert:0,shoot:0,patrol:1},{x:330,y:350,r:13,hp:3,angle:2,alert:0,shoot:0,patrol:-1},
      {x:200,y:-150,r:13,hp:3,angle:0,alert:0,shoot:0,patrol:1},{x:-430,y:-290,r:13,hp:3,angle:1,alert:0,shoot:0,patrol:-1},
      {x:470,y:-430,r:13,hp:4,angle:0,alert:0,shoot:0,patrol:1},{x:-100,y:-520,r:13,hp:3,angle:0,alert:0,shoot:0,patrol:-1}
    ],bullets:[],particles:[],sparks:[],data:{x:420,y:-560,r:18},extract:{x:-540,y:600,r:34}};
  updateHUD();
}
reset();

function worldLine(ax,ay,bx,by,cw,ch,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();}
function screen(wx,wy){return {x:W/2+(wx-game.camera.x),y:H/2+(wy-game.camera.y)} }
function worldAt(sx,sy){return{x:sx-W/2+game.camera.x,y:sy-H/2+game.camera.y}}

function rectHit(x,y,w,h,px,py,r=12){return px+r>x-w/2&&px-r<x+w/2&&py+r>y-h/2&&py-r<y+h/2}

const walls=[
  [-250,420,500,26],[-250,250,26,360],[250,250,26,360],[-250,70,500,26],
  [-520,-20,220,26],[-410,-230,26,420],[-520,-440,220,26],[-630,-230,26,420],
  [520,-20,220,26],[410,-230,26,420],[520,-440,220,26],[630,-230,26,420],
  [-520,-20,220,26],[520,-20,220,26],
  [-230,-300,460,28],[0,-440,28,300],
  [-110,-600,220,28],[0,-720,28,260]
];

function collision(x,y,r){
  if(x<-760+r||x>760-r||y<-790+r||y>710-r)return true;
  return walls.some(w=>rectHit(w[0],w[1],w[2],w[3],x,y,r));
}

function begin(){started=true;mission.classList.add('hidden');document.body.classList.add('playing');game.running=true;toast('ENTER THE COMPOUND',1300);}
document.getElementById('start').onclick=begin;

function toast(t,n=1000){messageEl.innerHTML=t;messageEl.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>messageEl.classList.remove('show'),n)}
function updateHUD(){healthEl.style.width=game.health+'%';ammoEl.textContent=game.ammo+' / '+game.reserve}

function shoot(origin,angle,enemy=false){
  const ox=origin.x+Math.cos(angle)*18, oy=origin.y+Math.sin(angle)*18;
  game.bullets.push({x:ox,y:oy,vx:Math.cos(angle)*(enemy?330:760),vy:Math.sin(angle)*(enemy?330:760),enemy,life:enemy?1.4:.9});
  for(let i=0;i<3;i++)game.sparks.push({x:ox,y:oy,vx:Math.cos(angle)*rnd(40,130)+rnd(-30,30),vy:Math.sin(angle)*rnd(40,130)+rnd(-30,30),life:.15});
  game.shake=enemy?0:3;
}

function reload(){if(game.reload||game.ammo===12||game.reserve<=0)return;game.reload=1.25;toast('RELOADING',800)}
addEventListener('keydown',e=>{if(e.key==='r'||e.key==='R')reload()});

function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function lineBlocked(a,b){
  const steps=Math.ceil(dist(a,b)/20);
  for(let i=1;i<steps;i++)if(walls.some(w=>rectHit(w[0],w[1],w[2],w[3],a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps,2)))return true;
  return false;
}

function update(dt){
  if(!started||!game.running)return;
  game.time+=dt; game.flash=Math.max(0,game.flash-dt);game.shake=Math.max(0,game.shake-dt*12);
  if(game.reload>0){game.reload-=dt;if(game.reload<=0){const n=Math.min(12-game.ammo,game.reserve);game.ammo+=n;game.reserve-=n;updateHUD();}}
  let mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0), my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  const ml=Math.hypot(mx,my)||1;mx/=ml;my/=ml;
  const p=game.player;
  if(mx||my){const ns=190*dt,nx=p.x+mx*ns,ny=p.y+my*ns;if(!collision(nx,p.y,p.r))p.x=nx;if(!collision(p.x,ny,p.r))p.y=ny;}
  const md=worldAt(mouse.x,mouse.y);p.angle=Math.atan2(md.y-p.y,md.x-p.x);
  if(mouse.down||keys[' ']){if(game.ammo>0&&!game.reload){game.ammo--;updateHUD();shoot(p,p.angle,false);mouse.down=false;if(game.ammo===0)reload()}}

  game.camera.x+=(p.x-game.camera.x)*Math.min(1,dt*5);game.camera.y+=(p.y-game.camera.y)*Math.min(1,dt*5);
  p.inv=Math.max(0,p.inv-dt);

  for(const e of game.enemies){
    if(e.hp<=0)continue;
    const d=dist(e,p); if(d<430&&!lineBlocked(e,p)){e.alert=Math.min(1,e.alert+dt*1.8)}else e.alert=Math.max(0,e.alert-dt*.45);
    if(e.alert>.45){e.angle=Math.atan2(p.y-e.y,p.x-e.x);e.shoot-=dt;if(e.shoot<=0&&d<360&&!lineBlocked(e,p)){shoot(e,e.angle,true);e.shoot=rnd(.75,1.35)}}
    else{e.patrol+=dt*(e.patrol>0?.08:-.08);e.angle+=Math.sin(game.time*.7+e.x)*dt*.12}
  }

  for(const b of game.bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(collision(b.x,b.y,2))b.life=0;if(!b.enemy&&b.life>0){for(const e of game.enemies){if(e.hp>0&&dist(b,e)<e.r+4){e.hp--;b.life=0;e.alert=1;for(let i=0;i<8;i++)game.particles.push({x:e.x,y:e.y,vx:rnd(-100,100),vy:rnd(-100,100),life:rnd(.25,.55),color:'#dce6d6'});if(e.hp<=0){toast('HOSTILE ELIMINATED',650)}}}}else if(b.enemy&&b.life>0&&p.inv<=0&&dist(b,p)<p.r+3){p.inv=.7;game.health-=12;b.life=0;game.flash=.12;updateHUD();if(game.health<=0){game.running=false;toast('OPERATOR DOWN',99999);setTimeout(()=>{reset();mission.classList.remove('hidden');document.body.classList.remove('playing');started=false},1800)}}}
  game.bullets=game.bullets.filter(b=>b.life>0);
  for(const a of [game.particles,game.sparks])for(const q of a){q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt}game.particles=game.particles.filter(q=>q.life>0);game.sparks=game.sparks.filter(q=>q.life>0);

  if(!game.hasData&&dist(p,game.data)<32){game.hasData=true;toast('DATA SECURED // REACH EXTRACTION',1800);objectiveEl.textContent='OBJECTIVE: EXTRACT WITH THE DATA'}
  if(game.hasData&&dist(p,game.extract)<38){game.running=false;game.won=true;toast('MISSION COMPLETE',99999);setTimeout(()=>{mission.classList.remove('hidden');mission.querySelector('h1').textContent='EXTRACTED';mission.querySelector('p').textContent='NIGHTGLASS // COMPLETE';mission.querySelector('#start')&&('');document.body.classList.remove('playing')},1200)}
}

function drawFloor(){
  ctx.fillStyle='#0c1714';ctx.fillRect(0,0,W,H);
  const grid=70,camera=game.camera;
  ctx.strokeStyle='rgba(120,151,133,.055)';ctx.lineWidth=1;
  for(let x=-800;x<=800;x+=grid){const a=screen(x,-800),b=screen(x,800);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
  for(let y=-800;y<=800;y+=grid){const a=screen(-800,y),b=screen(800,y);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
  ctx.fillStyle='rgba(84,119,102,.035)';ctx.fillRect(screen(-800,-800).x,screen(-800,-800).y,1600*(W/1000+.35),1600*(H/700+.35));
}

function shadow(x,y,r){const s=screen(x,y);ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();ctx.ellipse(s.x,s.y+r*.65,r*1.15,r*.35,0,0,Math.PI*2);ctx.fill()}
function drawWall(w){const s=screen(w[0],w[1]);ctx.save();ctx.translate(s.x,s.y);ctx.fillStyle='#1a2924';ctx.strokeStyle='#53685e';ctx.lineWidth=1;ctx.fillRect(-w[2]/2,-w[3]/2,w[2],w[3]);ctx.strokeRect(-w[2]/2,-w[3]/2,w[2],w[3]);ctx.fillStyle='#263a32';ctx.fillRect(-w[2]/2,-w[3]/2,w[2],4);ctx.restore()}

function drawHuman(o,enemy){const s=screen(o.x,o.y);ctx.save();ctx.translate(s.x,s.y);ctx.rotate(o.angle||0);shadow(0,0,o.r);ctx.fillStyle=enemy?(o.alert>.45?'#a78e52':'#59675f'):'#b5c3b3';ctx.beginPath();ctx.arc(0,0,o.r,0,Math.PI*2);ctx.fill();ctx.fillStyle=enemy?'#121915':'#d7e6d4';ctx.fillRect(-3,-o.r-1,6,8);ctx.fillStyle='#26352f';ctx.fillRect(2,-3,18,5);ctx.restore();}

function draw(){
  ctx.save();if(game.shake){ctx.translate(rnd(-game.shake,game.shake),rnd(-game.shake,game.shake))}
  drawFloor();
  const ext=screen(game.extract.x,game.extract.y);ctx.save();ctx.translate(ext.x,ext.y);ctx.strokeStyle=game.hasData?'#d4ff3f':'#52625a';ctx.lineWidth=2;ctx.setLineDash([8,7]);ctx.beginPath();ctx.arc(0,0,34,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#b4c5b7';ctx.font='10px Share Tech Mono';ctx.textAlign='center';ctx.fillText('EXFIL',0,-42);ctx.restore();
  const data=screen(game.data.x,game.data.y);if(!game.hasData){ctx.save();ctx.translate(data.x,data.y);ctx.fillStyle='#d4ff3f';ctx.shadowBlur=18;ctx.shadowColor='#d4ff3f';ctx.fillRect(-8,-12,16,24);ctx.fillStyle='#16201c';ctx.fillRect(-5,-8,10,3);ctx.fillRect(-5,-2,10,3);ctx.restore()}
  for(const w of walls)drawWall(w);
  for(const e of game.enemies)if(e.hp>0){drawHuman(e,true);if(e.alert>.45){const s=screen(e.x,e.y);ctx.fillStyle='#d4ff3f';ctx.beginPath();ctx.moveTo(s.x-3,s.y-21);ctx.lineTo(s.x+3,s.y-21);ctx.lineTo(s.x,s.y-27);ctx.fill()}}
  drawHuman(game.player,false);
  ctx.fillStyle='#e9e9b4';for(const b of game.bullets){const s=screen(b.x,b.y);ctx.beginPath();ctx.arc(s.x,s.y,2,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle='#d4ff3f';for(const q of game.particles){const s=screen(q.x,q.y);ctx.globalAlpha=Math.max(0,q.life*2);ctx.fillRect(s.x,s.y,2,2)}ctx.globalAlpha=1;
  ctx.fillStyle='#fff4af';for(const q of game.sparks){const s=screen(q.x,q.y);ctx.fillRect(s.x,s.y,2,2)}
  if(game.flash){ctx.fillStyle=`rgba(212,255,63,${game.flash})`;ctx.fillRect(0,0,W,H)}
  ctx.restore();

  if(game.reload>0){ctx.fillStyle='rgba(4,8,7,.75)';ctx.fillRect(W/2-55,H/2+80,110,5);ctx.fillStyle='#d4ff3f';ctx.fillRect(W/2-55,H/2+80,110*(1-game.reload/1.25),5)}
}

function loop(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);

// touch controls
const pad=document.getElementById('movePad'),stick=document.getElementById('stick');let touchId=null;
function padMove(e){const r=pad.getBoundingClientRect(),p=(e.touches&&e.touches[0])||e,c=r.left+r.width/2,cy=r.top+r.height/2,x=p.clientX-c,y=p.clientY-c,l=Math.hypot(x,y)||1,n=Math.min(34,l);stick.style.left=(34+x/l*n)+'px';stick.style.top=(34+y/l*n)+'px';keys.d=x/l>.35||false;keys.a=x/l<-.35||false;keys.s=y/l>.35||false;keys.w=y/l<-.35||false}
pad.addEventListener('touchstart',e=>{touchId=e.changedTouches[0].identifier;padMove(e)});pad.addEventListener('touchmove',e=>{padMove(e);e.prevent;});pad.addEventListener('touchend',()=>{keys.d=keys.a=keys.s=keys.w=false;stick.style.left='34px';stick.style.top='34px'});
document.getElementById('shoot').addEventListener('pointerdown',()=>{mouse.down=true;const p=game.player,es=game.enemies.filter(e=>e.hp>0).sort((a,b)=>dist(p,a)-dist(p,b))[0];if(es)mouse.x=W/2+(es.x-game.camera.x)+rnd(-15,15),mouse.y=H/2+(es.y-game.camera.y)+rnd(-15,15)});
