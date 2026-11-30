const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
let W,H,dpr,playing=false,last=0,time=180,kills=0,threat=32,shake=0;
const keys={}, enemies=[], bullets=[], particles=[], pickups=[];
const squad=[
 {name:'Viper',role:'ASSAULT',x:0,y:0,hp:100,max:100,angle:0,delay:0,shoot:0,dead:false},
 {name:'Ghost',role:'RECON',x:0,y:0,hp:100,max:100,angle:0,delay:0,shoot:0,dead:false},
 {name:'Nova',role:'SUPPORT',x:0,y:0,hp:100,max:100,angle:0,delay:0,shoot:0,dead:false}
];
let active=0, dash=0, spawnTimer=0, zoneHit=0;
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
addEventListener('resize',resize);resize();
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventKeyDefault?.();});
addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('mousemove',e=>{let p=squad[active];if(p&&!p.dead)p.angle=Math.atan2(e.clientY-p.y,e.clientX-p.x)});
canvas.addEventListener('mousedown',()=>keys.Mouse=true);addEventListener('mouseup',()=>keys.Mouse=false);
function reset(){time=180;kills=0;threat=32;spawnTimer=0;zoneHit=0;enemies.length=bullets.length=particles.length=pickups.length=0;active=0;
 squad.forEach((p,i)=>{p.x=W*.5+(i-1)*28;p.y=H*.58+i*15;p.hp=p.max;p.dead=false;p.angle=0;p.delay=0});
 document.getElementById('startScreen').classList.remove('visible');document.getElementById('endScreen').classList.remove('visible');playing=true;last=performance.now();updateMembers();}
document.getElementById('startBtn').onclick=reset;document.getElementById('restartBtn').onclick=reset;
function updateMembers(){document.getElementById('members').innerHTML=squad.map((p,i)=>`<div class="member ${p.dead?'dead':''}"><div class="member-icon">${p.dead?'×':String(i+1).padStart(2,'0')}</div><div class="member-info"><span>${p.name} // ${p.role}</span><div class="hp"><i style="width:${p.hp/p.max*100}%"></i></div></div></div>`).join('');document.getElementById('aliveCount').textContent=String(squad.filter(p=>!p.dead).length).padStart(2,'0');}
function spawnEnemy(){const side=Math.floor(Math.random()*4),m=35;let x,y;if(side===0){x=-m;y=Math.random()*H}else if(side===1){x=W+m;y=Math.random()*H}else if(side===2){x=Math.random()*W;y=-m}else{x=Math.random()*W;y=H+m}
enemies.push({x,y,r:13+Math.random()*5,hp:34+Math.random()*18,max:52,angle:0,shoot:1+Math.random()*2,stun:0,type:Math.random()<.18?'brute':'rifle'});}
function shoot(p){if(p.shoot>0)return;p.shoot=.22;const spread=(Math.random()-.5)*.08;bullets.push({x:p.x+Math.cos(p.angle)*18,y:p.y+Math.sin(p.angle)*18,vx:Math.cos(p.angle+spread)*620,vy:Math.sin(p.angle+spread)*620,friendly:true,life:1});shake=2;}
function enemyShoot(e){const t=squad[active];if(t&&!t.dead){let a=Math.atan2(t.y-e.y,t.x-e.x);bullets.push({x:e.x,y:e.y,vx:Math.cos(a)*270,vy:Math.sin(a)*270,friendly:false,life:2});}}
function boom(x,y,c,n=8){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=Math.random()*100;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.4+Math.random()*.5,c});}}
function endGame(win){playing=false;const screen=document.getElementById('endScreen');screen.classList.add('visible');document.getElementById('endEyebrow').textContent=win?'EXTRACTION APPROVED':'SQUAD LOST';document.getElementById('endTitle').innerHTML=win?'ZONE<br><em>SECURED</em>':'MISSION<br><em>FAILED</em>';document.getElementById('endStats').textContent=`${kills} hostiles eliminated • ${Math.ceil(time)} seconds remaining`}
function update(dt){time-=dt;if(time<=0){endGame(true);return}if(!squad.some(p=>!p.dead)){endGame(false);return}
 if(keys.Tab){keys.Tab=false;for(let n=1;n<=squad.length;n++){let i=(active+n)%squad.length;if(!squad[i].dead){active=i;break}}}
 let p=squad[active];if(p.dead){active=squad.findIndex(p=>!p.dead);p=squad[active];}
 let dx=(keys.KeyD?1:0)-(keys.KeyA?1:0),dy=(keys.KeyS?1:0)-(keys.KeyW?1:0),len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
 if(keys.KeyQ&&dash<=0){dash=1.1;p.x+=dx*110;p.y+=dy*110;boom(p.x,p.y,'#57e1dc',12)} if(dash>0)dash-=dt;
 p.x=Math.max(40,Math.min(W-40,p.x+dx*210*dt));p.y=Math.max(82,Math.min(H-40,p.y+dy*210*dt));
 if(keys.ArrowLeft)p.angle-=3*dt;if(keys.ArrowRight)p.angle+=3*dt;if(keys.ArrowUp)p.angle-=3*dt;if(keys.ArrowDown)p.angle+=3*dt;
 if(keys.Space||keys.Mouse)shoot(p);p.shoot-=dt;
 squad.forEach((q,i)=>{if(i!==active&&!q.dead){let a=Math.atan2(p.y-q.y,p.x-q.x);q.x+=Math.cos(a)*70*dt;q.y+=Math.sin(a)*70*dt;q.angle=Math.atan2(p.y-q.y,p.x-q.y);q.shoot-=dt;if(q.shoot<0&&enemies[0]){q.shoot=.65+Math.random()*0.8;q.angle=Math.atan2(enemies[0].y-q.y,enemies[0].x-q.x);bullets.push({x:q.x,y:q.y,vx:Math.cos(q.angle)*590,vy:Math.sin(q.angle)*590,friendly:true,life:1})}}});
 spawnTimer-=dt;if(spawnTimer<=0){spawnEnemy();spawnTimer=Math.max(.28,1.35-time/180*.9)}
 const zone={x:W*.67,y:H*.49,r:Math.min(W,H)*.15};const inZone=Math.hypot(p.x-zone.x,p.y-zone.y)<zone.r;if(inZone){zoneHit+=dt;threat=Math.min(100,32+((180-time)/180)*68)}else{zoneHit=Math.max(0,zoneHit-dt*.2)}
 enemies.forEach(e=>{let q=squad.find(v=>!v.dead&&Math.hypot(v.x-e.x,v.y-e.y)<240)||p;e.angle=Math.atan2(q.y-e.y,q.x-e.x);let d=Math.hypot(q.x-e.x,q.y-e.y);if(d>e.r+20){e.x+=Math.cos(e.angle)*(e.type==='brute'?58:82)*dt;e.y+=Math.sin(e.angle)*(e.type==='brute'?58:82)*dt}else{e.shoot-=dt;if(e.shoot<=0){e.shoot=e.type==='brute'?1.4:1.1;enemyShoot(e)}}});
 bullets.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(b.friendly){enemies.forEach(e=>{if(b.life>0&&Math.hypot(b.x-e.x,b.y-e.y)<e.r){b.life=0;e.hp-=27;boom(b.x,b.y,'#ffb21a',4);if(e.hp<=0){e.dead=true;kills++;boom(e.x,e.y,'#ff4b38',18)}}})}else{squad.forEach(q=>{if(!q.dead&&b.life>0&&Math.hypot(b.x-q.x,b.y-q.y)<17){b.life=0;q.hp-=7;boom(q.x,q.y,'#ff4b38',5);if(q.hp<=0){q.dead=true;boom(q.x,q.y,'#ff4b38',20)}}})}}); 
 for(let i=enemies.length-1;i>=0;i--)if(enemies[i].dead)enemies.splice(i,1);
 for(let i=bullets.length-1;i>=0;i--)if(bullets[i].life<=0||bullets[i].x<-50||bullets[i].x>W+50||bullets[i].y<-50||bullets[i].y>H+50)bullets.splice(i,1);
 for(let i=particles.length-1;i>=0;i--){let q=particles[i];q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.96;q.vy*=.96;q.life-=dt;if(q.life<=0)particles.splice(i,1)}
 if(shake>0)shake-=dt*10;updateMembers();document.getElementById('timer').textContent=`${String(Math.floor(time/60)).padStart(2,'0')}:${String(Math.floor(time%60)).padStart(2,'0')}`;document.getElementById('kills').textContent=kills;document.getElementById('threatNum').textContent=Math.round(threat)+'%';document.getElementById('threatBar').style.width=threat+'%';
}
function draw(){ctx.save();if(shake>0)ctx.translate((Math.random()-5)*shake,(Math.random()-5)*shake);
 ctx.fillStyle='#091518';ctx.fillRect(-20,-20,W+40,H+40);
 ctx.strokeStyle='rgba(120,150,145,.10)';ctx.lineWidth=1;for(let x=0;x<W;x+=48){ctx.beginPath();ctx.moveTo(x,72);ctx.lineTo(x,H);ctx.stroke()}for(let y=72;y<H;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
 // industrial environment
 ctx.fillStyle='rgba(15,31,33,.9)';ctx.fillRect(W*.08,H*.18,W*.24,9);ctx.fillRect(W*.08,H*.18,9,H*.22);ctx.fillRect(W*.73,H*.68,W*.18,9);ctx.fillRect(W*.91,H*.68,9,H*.18);
 ctx.fillStyle='#0f1d20';ctx.fillRect(W*.31,H*.28,170,50);ctx.fillRect(W*.34,H*.32,118,10);ctx.fillStyle='#ffb21a';ctx.fillRect(W*.31,H*.27,170,3);
 ctx.fillStyle='#0d1b1d';ctx.fillRect(W*.12,H*.72,130,100);ctx.fillRect(W*.79,H*.21,140,70);ctx.strokeStyle='rgba(255,178,26,.18)';ctx.strokeRect(W*.12,H*.72,130,100);ctx.strokeRect(W*.79,H*.21,140,70);
 // zone
 const z={x:W*.67,y:H*.49,r:Math.min(W,H)*.15};ctx.save();ctx.translate(z.x,z.y);ctx.strokeStyle='rgba(255,178,26,.8)';ctx.lineWidth=2;ctx.setLineDash([12,9]);ctx.beginPath();ctx.arc(0,0,z.r,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='rgba(255,178,26,.18)';ctx.beginPath();ctx.arc(0,0,z.r-18,0,Math.PI*2);ctx.stroke();ctx.fillStyle='rgba(255,178,26,.025)';ctx.beginPath();ctx.arc(0,0,z.r,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(255,178,26,.35)';ctx.font='10px Arial';ctx.textAlign='center';ctx.fillText('EXTRACTION ZONE',0,-z.r-10);ctx.restore();
 enemies.forEach(e=>{ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);ctx.fillStyle=e.type==='brute'?'#7e3c35':'#af4b3d';ctx.fillRect(-e.r*.7,-e.r*.7,e.r*1.4,e.r*1.4);ctx.fillStyle='#ff745c';ctx.fillRect(2,-3,e.r+7,6);ctx.fillStyle='#2a1513';ctx.fillRect(-e.r*.5,-e.r*.5,e.r*.35,e.r*.35);ctx.restore();ctx.fillStyle='#35191a';ctx.fillRect(e.x-e.r,e.y-e.r-10,e.r*2,3);ctx.fillStyle='#ff4b38';ctx.fillRect(e.x-e.r,e.y-e.r-10,e.r*2*Math.max(0,e.hp/e.max),3)});
 squad.forEach((p,i)=>{if(p.dead)return;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.fillStyle=i===active?'#57e1dc':'#3b7774';ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(-10,-10);ctx.lineTo(-7,10);ctx.closePath();ctx.fill();ctx.fillStyle='#c7ece8';ctx.fillRect(7,-2,16,4);ctx.restore();ctx.strokeStyle=i===active?'rgba(87,225,220,.9)':'rgba(87,225,220,.18)';ctx.beginPath();ctx.arc(p.x,p.y,16+i===active?5:0,0,Math.PI*2);ctx.stroke()});
 bullets.forEach(b=>{ctx.fillStyle=b.friendly?'#fff4bc':'#ff6a50';ctx.fillRect(b.x-2,b.y-1,5,3)});particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life*2);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,3,3);ctx.globalAlpha=1});ctx.restore();
}
function loop(now){if(playing){let dt=Math.min(.033,(now-last)/1000);last=now;update(dt)}draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
