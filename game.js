const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W=1280,H=720;
let keys={},mouse={x:640,y:360,down:false};
let state='menu', last=0, time=0, score=0, kills=0, shake=0, flash=0;
let level=1, boss=null, bossSpawned=false;

const player={x:200,y:H/2,vx:0,vy:0,r:18,hp:100,maxHp:100,ammo:100,heat:0,inv:0,rapid:0,shield:0};
let bullets=[], enemies=[], enemyBullets=[], particles=[], powerups=[], clouds=[], explosions=[], textPops=[];

function rand(a,b){return a+Math.random()*(b-a)}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function reset(){
  score=0;kills=0;level=1;boss=null;bossSpawned=false;bullets=[];enemies=[];enemyBullets=[];particles=[];powerups=[];explosions=[];textPops=[];
  Object.assign(player,{x:200,y:H/2,vx:0,vy:0,hp:100,heat:0,inv:0,rapid:0,shield:0,ammo:100});
  state='playing';
}
for(let i=0;i<15;i++) clouds.push({x:Math.random()*W,y:Math.random()*H,w:rand(100,260),h:rand(18,40),a:rand(.025,.08),speed:rand(3,12)});

addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();if(state==='menu'||state==='gameover'||state==='win') reset();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('mousemove',e=>{const r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width*W;mouse.y=(e.clientY-r.top)/r.height*H});
canvas.addEventListener('mousedown',()=>mouse.down=true);
addEventListener('mouseup',()=>mouse.down=false);

function spawnEnemy(){
  const kind=Math.random()<.22?'gunner':Math.random()<.22?'zigzag':'drone';
  enemies.push({kind,x:W+50,y:rand(70,H-70),r:kind==='gunner'?25:20,hp:kind==='gunner'?5:3,maxHp:kind==='gunner'?5:3,speed:rand(55,95),t:rand(0,6),shoot:rand(.7,2),phase:rand(0,9),hit:0});
}
function spawnBoss(){boss={x:W-170,y:H/2,r:66,hp:220,maxHp:220,t:0,shoot:.5,phase:0,hit:0,enter:1}}
function damagePlayer(n){if(player.inv>0||player.shield>0)return;if(player.shield>0)return;player.hp-=n;player.inv=.8;shake=10;flash=.3}

function shoot(){
  if(player.heat>=100)return;
  const ang=Math.atan2(mouse.y-player.y,mouse.x-player.x);
  bullets.push({x:player.x+30*Math.cos(ang),y:player.y+30*Math.sin(ang),vx:Math.cos(ang)*720,vy:Math.sin(ang)*720,r:4,life:1.4});
  player.heat+=player.rapid>0?1.4:2.8;
  for(let i=0;i<3;i++)particles.push({x:player.x+28*Math.cos(ang),y:player.y+28*Math.sin(ang),vx:rand(-40,40)+Math.cos(ang)*100,vy:rand(-40,40)+Math.sin(ang)*100,a:1,life:rand(.08,.18),c:'#ffd76a',r:rand(2,5)});
}

function update(dt){
  time+=dt;if(shake>0)shake-=dt*25;if(flash>0)flash-=dt;
  clouds.forEach(c=>{c.x-=c.speed*dt;if(c.x<-c.w)c.x=W+c.w});
  if(state==='menu'||state==='gameover'||state==='win')return;
  const ax=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
  const ay=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  player.vx+=(ax*480-player.vx)*min(dt*7,1);player.vy+=(ay*480-player.vy)*min(dt*7,1);
  player.x=clamp(player.x+player.vx*dt,45,W-45);player.y=clamp(player.y+player.vy*dt,50,H-50);
  player.heat=Math.max(0,player.heat-dt*24);player.inv=Math.max(0,player.inv-dt);player.rapid=Math.max(0,player.rapid-dt);player.shield=Math.max(0,player.shield-dt);
  if((mouse.down||keys[' '])&&(time>(player.nextShot||0))){shoot();player.nextShot=time+(player.rapid>0?.075:.13)}

  if(!boss){
    level=Math.min(5,1+Math.floor(kills/12));
    if(kills>=55&&!bossSpawned&&state==='playing'){bossSpawned=true;spawnBoss();}
    else if(Math.random()<dt*(.55+level*.12))spawnEnemy();
  }
  if(boss){
    boss.enter-=dt*.7;if(boss.enter<0)boss.enter=0;
    boss.x=W-170-boss.enter*220;boss.y=H/2+Math.sin(time*1.1)*230;boss.t+=dt;boss.hit=Math.max(0,boss.hit-dt);boss.shoot-=dt;
    if(boss.shoot<=0){
      boss.shoot=Math.max(.25,.7-level*.05);const ang=Math.atan2(player.y-boss.y,player.x-boss.x);
      for(let i=-2;i<=2;i++)enemyBullets.push({x:boss.x-45,y:boss.y,vx:Math.cos(ang+i*.18)*260,vy:Math.sin(ang+i*.18)*260,r:7});
      if(boss.hp<boss.maxHp*.5)for(let i=0;i<8;i++){const a=i*Math.PI/4+time;enemyBullets.push({x:boss.x,y:boss.y,vx:Math.cos(a)*190,vy:Math.sin(a)*190,r:5})}
    }
  }

  for(const b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt}
  for(const b of enemyBullets){b.x+=b.vx*dt;b.y+=b.vy*dt}
  bullets=bullets.filter(b=>b.life>0&&b.x>-20&&b.x<W+30&&b.y>-20&&b.y<H+30);
  enemyBullets=enemyBullets.filter(b=>b.x>-30&&b.x<W+30&&b.y>-30&&b.y<H+30);

  for(const e of enemies){e.t+=dt;e.hit=Math.max(0,e.hit-dt);e.x-=e.speed*dt+(level-1)*8*dt;if(e.kind==='zigzag')e.y+=Math.sin(e.t*4+e.phase)*150*dt;if(e.kind==='gunner'){e.y+=Math.sin(e.t*1.4)*45*dt;e.shoot-=dt;if(e.shoot<=0){e.shoot=rand(1.2,2.1);const a=Math.atan2(player.y-e.y,player.x-e.x);enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(a)*230,vy:Math.sin(a)*230,r:6})}} }
  enemies=enemies.filter(e=>e.x>-70&&e.hp>0);
  for(const e of enemies)if(e.x<-20)damagePlayer(10);

  for(const b of bullets)for(const e of enemies){if(e.hp>0&&dist(b,e)<e.r+b.r){e.hp--;e.hit=.08;b.life=0;score+=10;pop(e.x,e.y,'-1','#ffd66d');if(e.hp<=0){kills++;score+=100;burst(e.x,e.y,'#ff934b',18);if(Math.random()<.12)powerups.push({x:e.x,y:e.y,t:0,type:Math.random()<.5?'repair':'shield'})}}}
  for(const b of bullets)if(boss&&dist(b,boss)<boss.r+b.r){boss.hp--;boss.hit=.06;b.life=0;score+=5;if(boss.hp<=0){burst(boss.x,boss.y,'#ffcf67',70);score+=5000;kills++;boss=null;state='win';flash=.8}}
  enemies=enemies.filter(e=>e.hp>0&&e.x>-70);
  for(const b of enemyBullets){if(dist(b,player)<b.r+player.r){b.x=-9999;damagePlayer(12)}}
  enemyBullets=enemyBullets.filter(b=>b.x>-30&&b.x<W+30&&b.y>-30&&b.y<H+30);
  for(const e of enemies){if(dist(e,player)<e.r+player.r){e.hp=0;burst(e.x,e.y,'#ff934b',12);damagePlayer(18)}}
  enemies=enemies.filter(e=>e.hp>0);

  for(const p of powerups){p.t+=dt;p.y+=Math.sin(p.t*3)*.4;if(dist(p,player)<28){if(p.type==='repair')player.hp=Math.min(100,player.hp+30);else player.shield=10;p.done=true;score+=250;pop(player.x,player.y,p.type==='repair'?'+30 HP':'SHIELD','#7cf5c7')}}
  powerups=powerups.filter(p=>!p.done);
  if(player.hp<=0){player.hp=0;burst(player.x,player.y,'#ff5d5d',40);state='gameover'}

  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.98;p.vy*=.98;p.life-=dt;p.a=Math.max(0,p.life*5)}
  particles=particles.filter(p=>p.life>0);
  for(const e of explosions){e.t+=dt;e.r+=dt*180}
  explosions=explosions.filter(e=>e.t<.55);
  for(const t of textPops){t.life-=dt;t.y-=25*dt}textPops=textPops.filter(t=>t.life>0);
}

const min=Math.min;
function burst(x,y,c,n){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=rand(40,260);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,a:1,life:rand(.25,.75),c,r:rand(2,7)})}explosions.push({x,y,r:5,t:0,c})}
function pop(x,y,text,c){textPops.push({x,y,text,c,life:.7})}

function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function text(txt,x,y,size,c='white',align='left'){ctx.save();ctx.font=`800 ${size}px Trebuchet MS`;ctx.textAlign=align;ctx.fillStyle=c;ctx.fillText(txt,x,y);ctx.restore()}

function drawBackground(){
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1a3a3d');g.addColorStop(.55,'#31504b');g.addColorStop(1,'#1b2924');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.globalAlpha=.12;ctx.fillStyle='#b5c79f';
  for(let i=0;i<18;i++){let x=((i*173-time*18)%1500)-100,y=((i*97)%650);ctx.beginPath();ctx.ellipse(x,y,130,18,0,0,Math.PI*2);ctx.fill()}
  ctx.globalAlpha=1;
  ctx.strokeStyle='rgba(190,210,180,.07)';ctx.lineWidth=1;
  for(let x=-H;x<W+H;x+=80){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+H,H);ctx.stroke()}
  for(const c of clouds){ctx.globalAlpha=c.a;ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(c.x,c.y,c.w*.5,c.h*.5,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(c.x-c.w*.25,c.y-5,c.w*.28,c.h*.7,0,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
}
function drawHeli(p){ctx.save();ctx.translate(p.x,p.y);const ang=Math.atan2(mouse.y-p.y,mouse.x-p.x);ctx.rotate(ang*.12);
  ctx.globalAlpha=p.inv>0&&(Math.floor(p.inv*12)%2)?.35:1;
  ctx.fillStyle='#26372f';ctx.beginPath();ctx.ellipse(-8,0,27,15,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#91a24a';ctx.beginPath();ctx.ellipse(-5,-3,24,13,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1b2a27';ctx.beginPath();ctx.ellipse(13,-3,8,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#111';ctx.fillRect(-32,-3,31,6);ctx.fillRect(-47,-8,18,3);ctx.fillStyle='#4d5f55';ctx.fillRect(13,-2,25,5);
  ctx.strokeStyle='#26372f';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-18,-13);ctx.lineTo(-18,-29);ctx.stroke();ctx.strokeStyle='#202a25';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-38,-29);ctx.lineTo(20,-29);ctx.stroke();ctx.restore();
}
function drawEnemy(e){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.sin(e.t*3)*.08);ctx.fillStyle=e.hit?'#fff':e.kind==='gunner'?'#4a3d38':'#3a4b45';ctx.beginPath();ctx.ellipse(0,0,e.r,e.r*.75,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#18201e';ctx.fillRect(-e.r*.8,-3,e.r*1.6,6);ctx.fillStyle='#9d4e3d';ctx.beginPath();ctx.moveTo(-e.r*.5,-e.r*.65);ctx.lineTo(-e.r*.9,-e.r*1.1);ctx.lineTo(-e.r*.1,-e.r*.7);ctx.fill();ctx.restore()}
function drawBoss(b){ctx.save();ctx.translate(b.x,b.y);ctx.fillStyle=b.hit?'#fff':'#29322e';ctx.beginPath();ctx.moveTo(-70,-25);ctx.lineTo(-35,-62);ctx.lineTo(45,-55);ctx.lineTo(75,-20);ctx.lineTo(65,35);ctx.lineTo(-45,48);ctx.closePath();ctx.fill();ctx.fillStyle='#bd4b3b';ctx.beginPath();ctx.moveTo(-30,-20);ctx.lineTo(-75,-50);ctx.lineTo(-72,20);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(30,-20);ctx.lineTo(75,-50);ctx.lineTo(72,20);ctx.closePath();ctx.fill();ctx.fillStyle='#151e1b';ctx.beginPath();ctx.ellipse(0,0,38,28,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d7a94d';ctx.beginPath();ctx.arc(18,0,8,0,Math.PI*2);ctx.fill();ctx.restore()}

function drawHud(){
  ctx.fillStyle='rgba(8,15,14,.78)';roundRect(24,20,330,86,10);ctx.fill();text('OPERATION THUNDER',43,49,20,'#e5d6a2');text(`SCORE ${String(score).padStart(6,'0')}`,43,76,16,'#fff');text(`WAVE ${level}`,43,98,13,'#91b8a1');
  ctx.fillStyle='#dfe5d6';ctx.font='800 11px Trebuchet MS';ctx.fillText('ARMOR',390,37);ctx.fillStyle='#293b34';roundRect(390,43,180,13,5);ctx.fill();ctx.fillStyle=player.hp>35?'#78d6a1':'#ed765f';roundRect(390,43,180*player.hp/100,13,5);ctx.fill();
  ctx.fillStyle='#dfe5d6';ctx.fillText('MINIGUN',390,73);ctx.fillStyle='#293b34';roundRect(390,79,180,13,5);ctx.fill();ctx.fillStyle=player.heat>80?'#e76d54':'#e7ca6b';roundRect(390,79,180*player.heat/100,13,5);ctx.fill();
  if(player.shield>0){text(`SHIELD ${Math.ceil(player.shield)}s`,390,108,13,'#79e8ce')}
  if(boss){ctx.fillStyle='rgba(8,15,14,.9)';roundRect(W/2-260,24,520,45,8);ctx.fill();text('IRON WYRM',W/2,43,14,'#ffb56b','center');ctx.fillStyle='#352923';roundRect(W/2-220,52,440,8,4);ctx.fill();ctx.fillStyle='#df694d';roundRect(W/2-220,52,440*boss.hp/boss.maxHp,8,4);ctx.fill()}
}

function draw(){
  ctx.save();if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake,shake));drawBackground();
  for(const p of powerups){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.t*2);ctx.fillStyle=p.type==='repair'?'#75dba5':'#62bfee';ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.fill();ctx.fillStyle='#18322a';ctx.font='900 15px sans-serif';ctx.textAlign='center';ctx.fillText(p.type==='repair'?'+':'◈',0,5);ctx.restore()}
  for(const e of enemies)drawEnemy(e);if(boss)drawBoss(boss);drawHeli(player);
  ctx.lineWidth=3;for(const b of bullets){ctx.strokeStyle='#ffe68b';ctx.beginPath();ctx.moveTo(b.x-b.vx*.012,b.y-b.vy*.012);ctx.lineTo(b.x,b.y);ctx.stroke()}ctx.fillStyle='#ff795c';for(const b of enemyBullets){ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffe0a1';ctx.beginPath();ctx.arc(b.x,b.y,b.r*.35,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ff795c'}
  for(const p of particles){ctx.globalAlpha=p.a;ctx.fillStyle=p.c||'#fff';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
  for(const e of explosions){ctx.globalAlpha=1-e.t/.55;ctx.strokeStyle=e.c||'#fff';ctx.lineWidth=8*(1-e.t/.55);ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=1;
  for(const t of textPops){ctx.globalAlpha=t.life/.7;text(t.text,t.x,t.y,16,t.c,'center')}ctx.globalAlpha=1;
  drawHud();
  if(flash>0){ctx.fillStyle=`rgba(255,220,170,${flash*.5})`;ctx.fillRect(0,0,W,H)}ctx.restore();

  if(state==='menu'){
    ctx.fillStyle='rgba(5,12,11,.74)';ctx.fillRect(0,0,W,H);
    text('OPERATION',W/2,205,58,'#cfdab6','center');text('THUNDER',W/2,278,76,'#e6a94e','center');
    ctx.fillStyle='rgba(207,218,182,.12)';roundRect(W/2-310,310,620,168,16);ctx.fill();
    text('DESTROY THE IRON WYRM',W/2,350,24,'#f1edda','center');text('WASD / ARROWS  MOVE     MOUSE  AIM',W/2,390,17,'#b4c2ae','center');text('HOLD CLICK / SPACE  FIRE',W/2,424,17,'#b4c2ae','center');
    text('PRESS ANY KEY TO DEPLOY',W/2,530,22,'#e6c875','center');text('TIP: collect green + repairs and cyan shields',W/2,568,14,'#91ad9d','center');
  }
  if(state==='gameover'||state==='win'){
    ctx.fillStyle='rgba(5,12,11,.82)';ctx.fillRect(0,0,W,H);text(state==='win'?'MISSION COMPLETE':'AIRCRAFT LOST',W/2,280,54,state==='win'?'#e7c46f':'#df765e','center');text(`FINAL SCORE  ${String(score).padStart(6,'0')}`,W/2,348,24,'#edf1df','center');text('PRESS ANY KEY TO FLY AGAIN',W/2,430,20,'#d0c799','center');
  }
}

function loop(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
