const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,dpr,keys={},mouse={x:0,y:0,down:false},started=false,last=0,score=0,wave=1,gameOver=false;
const player={x:0,y:0,r:20,hp:100,angle:0,inv:0,fire:0};
let enemies=[],shots=[],particles=[],wisps=[],embers=[];
const message=document.getElementById('message'),title=document.getElementById('title'),subtitle=document.getElementById('subtitle'),start=document.getElementById('start');
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
addEventListener('resize',resize);resize();
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '){mouse.down=true;e.preventState?.();} });
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.key===' ')mouse.down=false;});
canvas.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;});
canvas.addEventListener('mousedown',()=>mouse.down=true);addEventListener('mouseup',()=>mouse.down=false);
canvas.addEventListener('touchmove',e=>{e.preventDefault();const t=e.touches[0];mouse.x=t.clientX;mouse.y=t.clientY;}, {passive:false});
canvas.addEventListener('touchstart',e=>{const t=e.touches[0];mouse.x=t.clientX;mouse.y=t.clientY;mouse.down=true;},{passive:true});
addEventListener('touchend',()=>mouse.down=false);
function spawnEnemy(){
  const side=Math.floor(Math.random()*4),pad=60;let x,y;
  if(side===0){x=Math.random()*W;y=-pad}else if(side===1){x=W+pad;y=Math.random()*H}else if(side===2){x=Math.random()*W;y=H+pad}else{x=-pad;y=Math.random()*H}
  const boss=wave%5===0&&enemies.length===0&&Math.random()<.7;
  enemies.push({x,y,r:boss?38:15+Math.random()*8,hp:boss?12+wave*2:2+Math.floor(wave/3),maxHp:boss?12+wave*2:2+Math.floor(wave/3),speed:(boss?35:50+Math.random()*38)+wave*3,boss,hit:0,phase:Math.random()*6});
}
function reset(){player.x=W/2;player.y=H/2;player.hp=100;player.inv=0;score=0;wave=1;shots=[];particles=[];enemies=[];gameOver=false;for(let i=0;i<5;i++)spawnEnemy();updateHud();}
function updateHud(){document.getElementById('score').textContent=String(score).padStart(3,'0');document.getElementById('healthFill').style.width=Math.max(0,player.hp)+'%';document.getElementById('hpText').textContent=Math.ceil(player.hp);document.getElementById('wave').textContent=`HOLLOW WOODS · WAVE ${wave}`;}
start.onclick=()=>{if(gameOver||!started){reset();started=true;}message.classList.add('hidden');};
function burst(x,y,c,n=12){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=25+Math.random()*130;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.5+Math.random()*.7,max:.12,c,r:1+Math.random()*3});}}
function shoot(){if(player.fire>0)return;player.fire=.18;const a=player.angle,s=520;shots.push({x:player.x+Math.cos(a)*24,y:player.y+Math.sin(a)*24,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1.1});burst(player.x+Math.cos(a)*25,player.y+Math.sin(a)*25,'#e9edaf',3);}
function update(dt){if(!started||gameOver)return;
  player.fire-=dt;player.inv-=dt;
  let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);let len=Math.hypot(dx,dy)||1;player.x+=dx/len*210*dt;player.y+=dy/len*210*dt;player.x=Math.max(30,Math.min(W-30,player.x));player.y=Math.max(30,Math.min(H-30,player.y));
  player.angle=Math.atan2(mouse.y-player.y,mouse.x-player.x);if(mouse.down)shoot();
  shots.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt});shots=shots.filter(s=>s.life>0&&s.x>-30&&s.x<W+30&&s.y>-30&&s.y<H+30);
  enemies.forEach(e=>{e.phase+=dt;let a=Math.atan2(player.y-e.y,player.x-e.x);e.x+=Math.cos(a)*e.speed*dt;e.y+=Math.sin(a)*e.speed*dt;e.hit-=dt;if(e.boss){e.x+=Math.cos(e.phase*1.7)*18*dt;e.y+=Math.sin(e.phase*1.7)*18*dt}if(Math.hypot(player.x-e.x,player.y-e.y)<player.r+e.r){if(player.inv<=0){player.hp-=e.boss?25:12;player.inv=.8;burst(player.x,player.y,'#cf6c56',18);updateHud();if(player.hp<=0){gameOver=true;title.textContent='THE GROVE FELL';subtitle.textContent=`You banished ${score} spirit${score===1?'':'s'} · Wave ${wave}`;start.textContent='RISE AGAIN';message.classList.remove('hidden');}}}});
  for(const s of shots)for(const e of enemies){if(e.hit<=0&&Math.hypot(s.x-e.x,s.y-e.y)<e.r){e.hp--;e.hit=.06;s.life=0;burst(s.x,s.y,e.boss?'#83da9b':'#d9e69a',7);if(e.hp<=0){score++;burst(e.x,e.y,e.boss?'#a9efb2':'#90bb82',e.boss?35:14);e.dead=true;updateHud();}}}
  enemies=enemies.filter(e=>!e.dead);
  if(!enemies.length){wave++;updateHud();for(let i=0;i<4+wave;i++)spawnEnemy();burst(W/2,H/2,'#dddc96',50);}
  particles.forEach(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96});particles=particles.filter(p=>p.life>0);
}
function pathGround(){
  ctx.fillStyle='#183126';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#1d3a29';ctx.beginPath();ctx.ellipse(W/2,H/2,Math.min(W,H)*.42,Math.min(W,H)*.28,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(197,184,126,.08)';ctx.lineWidth=1;for(let x=-50;x<W+50;x+=64){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+180,H);ctx.stroke();}
  // Ancient standing stones
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2,r=Math.min(W,H)*.43,x=W/2+Math.cos(a)*r,y=H/2+Math.sin(a)*r*.62;ctx.fillStyle='#526052';ctx.beginPath();ctx.moveTo(x-12,y+26);ctx.lineTo(x-8,y-32-Math.sin(i)*8);ctx.lineTo(x+10,y-38-Math.cos(i)*5);ctx.lineTo(x+16,y+26);ctx.closePath();ctx.fill();ctx.strokeStyle='#76806b';ctx.stroke();}
}
function drawCharacter(){
  ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);ctx.globalAlpha=player.inv>0&&Math.floor(player.inv*12)%2? .55:1;
  ctx.fillStyle='#0d1711';ctx.beginPath();ctx.ellipse(-5,0,20,23,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#b9b08a';ctx.beginPath();ctx.arc(6,-3,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d0c79c';ctx.beginPath();ctx.arc(10,-5,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#23372b';ctx.fillRect(-4,-12,14,5);
  ctx.fillStyle='#6a4b2d';ctx.fillRect(3,-7,31,7);ctx.fillStyle='#c8b978';ctx.fillRect(29,-9,18,3);
  ctx.restore();
}
function drawEnemy(e){ctx.save();ctx.translate(e.x,e.y);const pulse=1+Math.sin(e.phase*4)*.04;ctx.scale(pulse,pulse);ctx.globalAlpha=.94;
  ctx.shadowColor=e.boss?'#86e99c':'#b4c37d';ctx.shadowBlur=e.boss?26:12;ctx.fillStyle=e.boss?'#47765a':'#77875a';ctx.beginPath();ctx.arc(0,0,e.r,Math.PI,0);ctx.lineTo(e.r,e.r*.7);ctx.quadraticCurveTo(0,e.r*1.3,-e.r,e.r*.7);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
  ctx.fillStyle='#d6dda4';ctx.beginPath();ctx.arc(-e.r*.32,-e.r*.15,3,0,Math.PI*2);ctx.arc(e.r*.32,-e.r*.15,3,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d3a75e';ctx.beginPath();ctx.moveTo(-e.r*.1,-e.r*.4);ctx.lineTo(e.r*.08,-e.r*.75);ctx.lineTo(e.r*.18,-e.r*.38);ctx.fill();ctx.restore();}
function draw(){pathGround();
  ctx.fillStyle='rgba(210,229,164,.035)';for(let i=0;i<40;i++){const x=(i*137.5+performance.now()*0.018*(i%3+1))%W,y=(i*83+performance.now*.012)%H;ctx.beginPath();ctx.arc(x,y,1.2,0,7);ctx.fill();}
  enemies.forEach(drawEnemy);shots.forEach(s=>{ctx.save();ctx.shadowColor='#e8e8a2';ctx.shadowBlur=18;ctx.fillStyle='#f2f0b3';ctx.beginPath();ctx.arc(s.x,s.y,4,0,7);ctx.fill();ctx.restore();});drawCharacter();particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();});ctx.globalAlpha=1;
}
function loop(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}
reset();requestAnimationFrame(loop);
