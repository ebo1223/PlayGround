const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const ui={overlay:document.getElementById('overlay'),title:document.getElementById('title'),tagline:document.getElementById('tagline'),start:document.getElementById('start'),health:document.getElementById('healthFill'),score:document.getElementById('scoreValue'),power:document.getElementById('powerText'),boss:document.getElementById('bossBar'),bossFill:document.getElementById('bossFill'),flash:document.getElementById('flash')};
let W,H,DPR,keys={},state='menu',frame=0,score=0,shake=0,spawnT=0,enemyFire=0,boss=null;
let player,bullets=[],enemies=[],particles=[],pickups=[],stars=[];
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0); stars=Array.from({length:140},()=>({x:Math.random()*W,y:Math.random()*H,z:Math.random()*3+1,s:Math.random()*1.5+.2}));}
addEventListener('resize',resize);resize();
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowleft','arrowright','arrowup','arrowdown'].includes(e.key.toLowerCase()))e.prevent.preventDefault?.(); if(state==='gameover'||state==='victory'){} });
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function reset(){player={x:W*.18,y:H*.5,r:16,hp:100,power:1,fire:0,bomb:2,inv:0};bullets=[];enemies=[];particles=[];pickups=[];score=0;frame=0;spawnT=35;boss=null;ui.boss.style.display='none';ui.health.style.width='100%';ui.power.textContent='I';}
function start(){reset();state='playing';ui.overlay.style.display='none';}
ui.start.onclick=start;
function addShot(x,y,spread=0,speed=-650){bullets.push({x,y,vx:spread,vy:speed,r:4,p:1,life:2});}
function shoot(){if(player.fire>0)return;player.fire=player.power>=3?5:player.power>=2?7:9;const p=player.power;if(p===1)addShot(player.x+18,player.y);else if(p===2){addShot(player.x+16,player.y-5,-25);addShot(player.x+16,player.y+5,25);}else{addShot(player.x+18,player.y);addShot(player.x+14,player.y-7,-110,-625);addShot(player.x+14,player.y+7,110,-625);} }
function bomb(){if(player.bomb<=0)return;player.bomb--; shake=18; for(let i=0;i<60;i++)particles.push({x:player.x,y:player.y,vx:(Math.random()-.5)*500,vy:(Math.random()-.5)*500,l:1,c:'#66efff',r:Math.random()*3+1});enemies.forEach(e=>{e.hp-=5; if(e.hp<=0)e.dead=true});}
function enemy(x,y,type=0){enemies.push({x,y,r:type?26:17,hp:type?16:3,type,base:y,t:Math.random()*6,fire:Math.random()*70,dead:false,score:type?450:100});}
function spawn(){spawnT--;if(boss||score<4000){if(spawnT<=0){let y=70+Math.random()*Math.max(100,H-140);if(Math.random()<.18&&frame>300)enemy(W+30,y,1);else enemy(W+25,y,0);spawnT=58-Math.min(30,frame/120);}}else if(!boss&&score>=4000){boss={x:W+180,y:H*.5,r:70,hp:180,max:180,t:0,fire:0,dead:false};enemies.push(boss);ui.boss.style.display='block';}}
function hit(a,b){let dx=a.x-b.x,dy=a.y-b.y;return dx*dx+dy*dy<(a.r+b.r)*(a.r+b.r);}
function burst(x,y,c,n=12){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=Math.random()*180+50;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.5+Math.random(),c,r:Math.random()*3+1});}}
function update(){
 frame++; if(state==='playing') score++;
 let scroll=state==='playing'?2.2:1;
 stars.forEach(s=>{s.x-=s.z*scroll;if(s.x<0){s.x=W;s.y=Math.random()*H}});
 if(state!=='playing') return;
 let dx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),dy=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);
 let len=(dx||dy)?Math.hypot(dx,dy):1;
 player.x+=dx/len*4.7; player.y+=dy/len*4.7;
 player.x=Math.max(22,Math.min(W*.78,player.x)); player.y=Math.max(25,Math.min(H-25,player.y));
 if(keys['z']||keys[' ']||keys.j) shoot();
 if(keys['x']||keys.k){bomb();keys['x']=keys.k=false;}
 if(player.fire>0) player.fire--; if(player.inv>0) player.inv--;
 spawn();
 bullets.forEach(b=>{b.x+=b.vx/60;b.y+=b.vy/60;b.life-=1/60});
 bullets=bullets.filter(b=>b.life>0&&b.x>-30&&b.x<W+30&&b.y>-30&&b.y<H+30);
 enemyFire--;
 enemies.forEach(e=>{
   e.t+=.025;
   if(e===boss){
     if(e.x>W*.72)e.x-=2.3;else e.x+=Math.sin(e.t*.7)*.8;
     e.y=H*.5+Math.sin(e.t*.9)*H*.22;
     e.fire--;
     if(e.fire<=0){e.fire=48-Math.min(25,(180-e.hp)/7);let base=Math.atan2(player.y-e.y,player.x-e.x);for(let i=-2;i<=2;i++)bullets.push({x:e.x-55,y:e.y,vx:Math.cos(base+i*.18)*170,vy:Math.sin(base+i*.18)*170,r:7,p:-1,life:5});}
   }else{
     e.x-=e.type?2.0:3.4; e.y=e.base+Math.sin(e.t*(e.type?.9:1.7))* (e.type?55:32);
     e.fire--; if(e.fire<0&&e.x<W-20){e.fire=90+Math.random()*70;let base=Math.atan2(player.y-e.y,player.x-e.x);bullets.push({x:e.x,y:e.y,vx:Math.cos(base)*180,vy:Math.sin(base)*180,r:5,p:-1,life:5});}
   }
 });
 // Enemy shots and player shots
 for(let i=bullets.length-1;i>=0;i--){let b=bullets[i];
   if(b.p>0){for(let j=enemies.length-1;j>=0;j--){let e=enemies[j];if(hit(b,e)){bullets.splice(i,1);e.hp-=b.p;burst(b.x,b.y,'#66efff',5);if(e.hp<=0&&!e.dead){e.dead=true;burst(e.x,e.y,e===boss?'#ff77ad':'#ffb66b',e===boss?70:18);score+=e.score||100;if(e===boss)victory();}break;}}
   }else if(player.inv<=0&&hit(b,player)){bullets.splice(i,1);damage(10);}
 }
 enemies=enemies.filter(e=>!e.dead&&e.x>-120&&e.x<W+160);
 pickups.forEach(p=>{p.x-=1.5;p.t+=.08;if(hit(p,player)){p.got=true;player.power=Math.min(3,player.power+1);ui.power.textContent=['','I','II','III'][player.power];burst(p.x,p.y,'#ffd66b',12);} });pickups=pickups.filter(p=>!p.got&&p.x>-30);
 particles.forEach(p=>{p.x+=p.vx/60;p.y+=p.vy/60;p.vx*=.98;p.vy*=.98;p.l-=1/60});particles=particles.filter(p=>p.l>0);
 if(shake>0)shake*=.85;
 ui.score.textContent=String(Math.floor(score)).padStart(6,'0');ui.health.style.width=Math.max(0,player.hp)+'%';
 if(boss&&!boss.dead)ui.bossFill.style.width=Math.max(0,boss.hp/boss.max*100)+'%';
}
function damage(n){player.hp-=n;player.inv=70;shake=12;ui.flash.style.transition='none';ui.flash.style.opacity=.35;setTimeout(()=>{ui.flash.style.transition='opacity .25s';ui.flash.style.opacity=0},20);burst(player.x,player.y,'#ff5d79',10);if(player.hp<=0)gameOver();}
function gameOver(){state='gameover';ui.overlay.style.display='flex';ui.title.innerHTML='Ship<span>Destroyed</span>';ui.tagline.textContent='THE RUINS CLAIM ANOTHER PILOT';ui.start.textContent='Try Again';}
function victory(){boss.dead=true;boss=null;setTimeout(()=>{state='victory';ui.boss.style.display='none';ui.overlay.style.display='flex';ui.title.innerHTML='Worlds<span>Awakened</span>';ui.tagline.textContent='THE FORGOTTEN STAR SHINES AGAIN  •  '+String(Math.floor(score)).padStart(6,'0');ui.start.textContent='Play Again';},700);}
function render(){ctx.save();if(shake>1)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
 let grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#080b20');grad.addColorStop(.55,'#101735');grad.addColorStop(1,'#1a1832');ctx.fillStyle=grad;ctx.fillRect(-30,-30,W+60,H+60);
 stars.forEach(s=>{ctx.globalAlpha=.25+s.z*.15;ctx.fillStyle=s.z>2?'#8adfff':'#b8bff2';ctx.fillRect(s.x,s.y,s.s,s.s)});ctx.globalAlpha=1;
 // mountain silhouettes
 ctx.fillStyle='#090d20';ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W;x+=90)ctx.lineTo(x,H*.68-Math.sin(x*.008+frame*.002)*40-Math.sin(x*.027)*18);ctx.lineTo(W,H);ctx.fill();
 ctx.fillStyle='#171b3a';ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W;x+=70)ctx.lineTo(x,H*.78-Math.sin(x*.012)*28-Math.sin(x*.031+1)*10);ctx.lineTo(W,H);ctx.fill();
 ctx.fillStyle='#45aeb755';for(let x=((frame*2)%140)-140;x<W;x+=140){ctx.beginPath();ctx.moveTo(x,H*.82);ctx.lineTo(x+18,H*.82);ctx.lineTo(x+35,H);ctx.lineTo(x-10,H);ctx.fill();}
 bullets.forEach(b=>{ctx.shadowBlur=b.p>0?14:10;ctx.shadowColor=b.p>0?'#63efff':'#ff4f91';ctx.fillStyle=b.p>0?'#bafaff':'#ff78b0';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0});
 enemies.forEach(e=>drawEnemy(e));
 pickups.forEach(p=>{ctx.shadowBlur=16;ctx.shadowColor='#ffd66b';ctx.strokeStyle='#ffd66b';ctx.rotate(p.t);ctx.strokeRect(p.x-8,p.y-8,16,16);ctx.rotate(-p.t);ctx.shadowBlur=0});
 if(player&&state==='playing'||player&&state==='gameover'){drawPlayer()}
 particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.l);ctx.fillStyle=p.c;ctx.shadowBlur=8;ctx.shadowColor=p.c;ctx.fillRect(p.x,p.y,p.r,p.r);});ctx.globalAlpha=1;ctx.shadowBlur=0;
 ctx.restore();
}
function drawPlayer(){if(player.inv>0&&frame%6<3)return;ctx.save();ctx.translate(player.x,player.y);ctx.rotate(-.08);ctx.shadowBlur=18;ctx.shadowColor='#66dfff';ctx.fillStyle='#bcefff';ctx.beginPath();ctx.moveTo(24,0);ctx.lineTo(-13,-15);ctx.lineTo(-7,-5);ctx.lineTo(-18,0);ctx.lineTo(-7,5);ctx.lineTo(-13,15);ctx.closePath();ctx.fill();ctx.fillStyle='#66b9d7';ctx.beginPath();ctx.moveTo(-8,-10);ctx.lineTo(-25,-22);ctx.lineTo(-16,-5);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(-8,10);ctx.lineTo(-25,22);ctx.lineTo(-16,5);ctx.closePath();ctx.fill();ctx.fillStyle='#ffe69a';ctx.beginPath();ctx.moveTo(-10,-5);ctx.lineTo(-28-Math.random()*8,0);ctx.lineTo(-10,5);ctx.fill();ctx.restore();}
function drawEnemy(e){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.sin(e.t)*.08);ctx.shadowBlur=16;ctx.shadowColor=e===boss?'#ff5b9c':'#bd73ff';if(e===boss){ctx.fillStyle='#29143a';ctx.beginPath();ctx.moveTo(48,-58);ctx.lineTo(68,-20);ctx.lineTo(58,22);ctx.lineTo(28,68);ctx.lineTo(-15,56);ctx.lineTo(-68,40);ctx.lineTo(-52,-30);ctx.lineTo(-18,-62);ctx.closePath();ctx.fill();ctx.strokeStyle='#ce78ff';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#ff87bd';ctx.beginPath();ctx.arc(-12,-5,14,0,Math.PI*2);ctx.fill();ctx.fillStyle='#7ff4ff';ctx.beginPath();ctx.arc(-12,-5,6,0,Math.PI*2);ctx.fill();}else{ctx.fillStyle=e.type?'#352b55':'#4b355e';ctx.beginPath();ctx.moveTo(e.r,0);ctx.lineTo(-e.r*.4,-e.r*.75);ctx.lineTo(-e.r,e.r*.45);ctx.lineTo(-e.r*.2,e.r*.55);ctx.closePath();ctx.fill();ctx.strokeStyle=e.type?'#cf78ff':'#8f9ae2';ctx.stroke();ctx.fillStyle='#ff77b1';ctx.beginPath();ctx.arc(-3,0,e.type?6:4,0,Math.PI*2);ctx.fill();}ctx.restore();}
function loop(){update();render();requestAnimationFrame(loop)}
loop();
