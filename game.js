const canvas=document.getElementById('c'),ctx=canvas.getContext('2d');
const overlay=document.getElementById('overlay'),startBtn=document.getElementById('start');
const hpbar=document.getElementById('hpbar'),hptext=document.getElementById('hptext'),scoreEl=document.getElementById('score'),ammoEl=document.getElementById('ammo'),waveEl=document.getElementById('wave'),enemyEl=document.getElementById('enemies'),crosshair=document.getElementById('crosshair'),damage=document.getElementById('damage'),flash=document.getElementById('flash'),bossbar=document.getElementById('bossbar'),bossfill=document.getElementById('bossbarfill');
let W,H,DPR,last=0,playing=false,mouse={x:0,y:0},keys={},bullets=[],enemies=[],particles=[],score=0,wave=1,ammo=12,reserve=48,reload=0,shotTimer=0,shake=0,waveTimer=0;
const player={x:0,y:0,r:16,hp:100,inv:0};
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);if(!player.x){player.x=W/2;player.y=H/2}}addEventListener('resize',resize);resize();
function roman(n){return ['','I','II','III','IV','V','VI','VII','VIII','IX','X'][n]||String(n)}
function begin(){overlay.classList.add('hidden');if(!playing){playing=true;score=0;wave=1;ammo=12;reserve=48;player.hp=100;player.x=W/2;player.y=H/2;bullets=[];particles=[];spawnWave()}last=performance.now();requestAnimationFrame(loop)}
startBtn.onclick=begin;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='r')reloadNow()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;crosshair.style.left=e.clientX+'px';crosshair.style.top=e.clientY+'px'});
addEventListener('mousedown',()=>{mouse.down=true});addEventListener('mouseup',()=>mouse.down=false);
function reloadNow(){if(ammo<12&&reserve>0&&!reload){reload=1.15}}
function spawnWave(){enemies=[];const count=Math.min(3+wave*2,14);for(let i=0;i<count;i++){let a=Math.random()*6.28,r=Math.max(W,H)*.55;spawnEnemy(Math.cos(a)*r+W/2,Math.sin(a)*r+H/2,false)}if(wave%3===0)spawnEnemy(W/2+(Math.random()<.5?-1:1)*420,H/2,true);waveEl.textContent=roman(wave);updateHUD()}
function spawnEnemy(x,y,boss){enemies.push({x,y,r:boss?25:13,hp:boss?30+wave*2:18+wave*2,maxhp:boss?30+wave*2:18+wave*2,speed:boss?58:48+wave*3,angle:0,fire:1+Math.random()*2,boss,flash:0,hit:0})}
function shoot(){if(reload||shotTimer>0)return;if(ammo<=0){reloadNow();return}ammo--;shotTimer=.12;let a=Math.atan2(mouse.y-player.y,mouse.x-player.x),spread=(Math.random()-.5)*.025;bullets.push({x:player.x+Math.cos(a)*24,y:player.y+Math.sin(a)*24,vx:Math.cos(a+spread)*760,vy:Math.sin(a+spread)*760,life:1.1,enemy:false});flash.style.opacity='.12';setTimeout(()=>flash.style.opacity='0',35)}
function update(dt){if(!playing)return;if(keys.w||keys.arrowup)player.y-=210*dt;if(keys.s||keys.arrowdown)player.y+=210*dt;if(keys.a||keys.arrowleft)player.x-=210*dt;if(keys.d||keys.arrowright)player.x+=210*dt;player.x=Math.max(25,Math.min(W-25,player.x));player.y=Math.max(25,Math.min(H-25,player.y));if(mouse.down)shoot();shotTimer=Math.max(0,shotTimer-dt);if(reload){reload-=dt;if(reload<=0){let need=12-ammo,take=Math.min(need,reserve);ammo+=take;reserve-=take;reload=0}}player.inv=Math.max(0,player.inv-dt);
 for(let b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(!b.enemy){for(let e of enemies){if(Math.hypot(b.x-e.x,b.y-e.y)<e.r){e.hp-=10;b.life=0;e.hit=.12;score+=e.boss?100:30;particles.push({x:b.x,y:b.y,vx:(Math.random()-.5)*100,vy:(Math.random()-.5)*100,t:.3,c:'#d2ad72'});break}}}else if(Math.hypot(b.x-player.x,b.y-player.y)<player.r&&player.inv<=0){b.life=0;player.hp-=eBossBulletDamage;b.damage=1}}
 bullets=bullets.filter(b=>b.life>0&&b.x>-30&&b.x<W+30&&b.y>-30&&b.y<H+30);let dead=enemies.filter(e=>e.hp<=0);for(let e of dead){score+=e.boss?1000:150;for(let i=0;i<18;i++)particles.push({x:e.x,y:e.y,vx:(Math.random()-.5)*180,vy:(Math.random()-.5)*180,t:.5+Math.random()*.4,c:e.boss?'#a64b37':'#777'})}enemies=enemies.filter(e=>e.hp>0);
 for(let e of enemies){let a=Math.atan2(player.y-e.y,player.x-e.x),d=Math.hypot(player.x-e.x,player.y-e.y);e.angle=a;e.hit=Math.max(0,e.hit-dt);if(d>e.boss?180:95)e.x+=Math.cos(a)*e.speed*dt,e.y+=Math.sin(a)*e.speed*dt;e.fire-=dt;if(e.fire<=0&&d<520){e.fire=e.boss?1.0:1.8+Math.random()*1.2;let spread=(Math.random()-.5)*.12,b=Math.atan2(player.y-e.y,player.x-e.x)+spread;const enemyBulletSpeed=e.boss?340:260;bullets.push({x:e.x,y:e.y,vx:Math.cos(b)*enemyBulletSpeed,vy:Math.sin(b)*enemyBulletSpeed,life:2.2,enemy:true});e.flash=.09}e.flash=Math.max(0,e.flash-dt);if(d<e.r+player.r&&player.inv<=0){player.hp-=8*dt;player.inv=.05;damage.style.opacity='.45';setTimeout(()=>damage.style.opacity='0',50)}}
 particles=particles.filter(p=>p.t>0);for(let p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt}
 if(player.hp<=0)end(false);if(enemies.length===0){waveTimer-=dt;if(waveTimer<=0){wave++;spawnWave();waveTimer=2}}else waveTimer=2;
 let boss=enemies.find(e=>e.boss);bossbar.classList.toggle('show',!!boss);if(boss)bossfill.style.width=(boss.hp/boss.maxhp*100)+'%';updateHUD();shake*=.88}
const eBossBulletDamage=11;
function updateHUD(){hpbar.style.width=Math.max(0,player.hp)+'%';hptext.textContent=Math.ceil(Math.max(0,player.hp));scoreEl.textContent=String(score).padStart(6,'0');ammoEl.textContent=ammo;enemyEl.textContent=enemies.length+' HOSTILES'}
function end(win){playing=false;let p=document.querySelector('.panel');p.querySelector('.kicker').textContent=win?'MISSION COMPLETE':'OPERATION FAILED';p.querySelector('h1').innerHTML=win?'SECTOR SECURED':'SIGNAL LOST';p.querySelector('p').textContent='Final score: '+String(score).padStart(6,'0');startBtn.textContent='TRY AGAIN';overlay.classList.remove('hidden')}
function draw(){ctx.clearRect(0,0,W,H);ctx.save();if(shake>1)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
 // terrain
 ctx.fillStyle='#171915';ctx.fillRect(0,0,W,H);ctx.fillStyle='#1d201a';for(let x=-50;x<W;x+=110)for(let y=-50;y<H;y+=110){let n=Math.sin(x*12.989+y*78.233)*43758.5453;n=n-Math.floor(n);if(n>.58)ctx.fillRect(x+(n*30),y+(n*17),45+n*45,3)}
 // road and dust
 ctx.strokeStyle='rgba(172,151,112,.07)';ctx.lineWidth=18;ctx.beginPath();ctx.moveTo(-30,H*.78);ctx.bezierCurveTo(W*.25,H*.55,W*.7,H*.9,W+30,H*.38);ctx.stroke();ctx.lineWidth=1;ctx.strokeStyle='rgba(210,188,142,.08)';ctx.beginPath();ctx.moveTo(0,H*.78);ctx.bezierCurveTo(W*.25,H*.55,W*.7,H*.9,W,H*.38);ctx.stroke();
 // cover blocks
 ctx.fillStyle='#303129';ctx.strokeStyle='#55564b';ctx.lineWidth=2;for(let i=0;i<8;i++){let bx=(i*233+97)%W,by=(i*157+143)%H;ctx.fillRect(bx-18,by-10,36,20);ctx.strokeRect(bx-18,by-10,36,20)}
 // enemies
 for(let e of enemies){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);ctx.fillStyle=e.hit?'#c49a72':'#151715';ctx.strokeStyle=e.boss?'#8f4d3e':'#777766';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,e.r,0,6.28);ctx.fill();ctx.stroke();ctx.fillStyle='#080908';ctx.fillRect(2,-5,e.r+9,10);ctx.fillStyle='#a58d62';ctx.fillRect(e.r+7,-2,7,4);if(e.flash){ctx.fillStyle='#d6ae65';ctx.fillRect(e.r+12,-4,12,8)}ctx.restore();if(e.hp<e.maxhp){ctx.fillStyle='#381a17';ctx.fillRect(e.x-16,e.y-e.r-12,32,3);ctx.fillStyle='#a04e40';ctx.fillRect(e.x-16,e.y-e.r-12,32*(e.hp/e.maxhp),3)}}
 // bullets
 for(let b of bullets){ctx.strokeStyle=b.enemy?'#bd674a':'#d4c58a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.moveTo(b.x-b.vx*.018,b.y-b.vy*.018);ctx.lineTo(b.x,b.y);ctx.stroke()}
 // player
 ctx.save();ctx.translate(player.x,player.y);ctx.rotate(Math.atan2(mouse.y-player.y,mouse.x-player.x));ctx.fillStyle='#8d876f';ctx.beginPath();ctx.arc(0,0,player.r,0,6.28);ctx.fill();ctx.fillStyle='#11130f';ctx.fillRect(-9,-10,18,20);ctx.fillStyle='#b6ad91';ctx.fillRect(3,-4,28,8);ctx.fillStyle='#080808';ctx.fillRect(22,-3,12,6);ctx.restore();
 for(let p of particles){ctx.globalAlpha=Math.max(0,p.t*2);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,3,3)}ctx.globalAlpha=1;ctx.restore();}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}
draw();
