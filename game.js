const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const W=1280,H=720,S=50;
let DPR=1,scale=1,ox=0,oy=0;
const ui={wave:document.getElementById('wave'),integrity:document.getElementById('integrity'),scrap:document.getElementById('scrap'),start:document.getElementById('startWave'),toast:document.getElementById('toast'),panel:document.getElementById('towerInfo'),overlay:document.getElementById('overlay'),modalTitle:document.getElementById('modalTitle'),modalText:document.getElementById('modalText'),modalButton:document.getElementById('modalButton')};
function resize(){DPR=Math.min(devicePixelRatio||1,2);const r=canvas.getBoundingClientRect();scale=Math.max(r.width/W,r.height/H);canvas.width=r.width*DPR;canvas.height=r.height*DPR;ctx.setTransform(DPR*scale,0,0,DPR*scale,0,0);ox=(r.width-W*scale)/2/scale;oy=(r.height-H*scale)/2/scale}
addEventListener('resize',resize);
const path=[[-40,540],[280,540],[280,380],[520,380],[520,600],[780,600],[780,310],[1050,310],[1050,470],[1320,470]];
const cellCenters=[];for(let y=105;y<680;y+=S)for(let x=30;x<1260;x+=S)cellCenters.push({x:x+25,y:y+25,cx:x,cy:y});
const defs={rifle:{cost:75,range:145,rate:.28,dmg:18,color:'#d9b36b'},cannon:{cost:140,range:130,rate:1.15,dmg:55,color:'#cf9147'},tesla:{cost:190,range:125,rate:.55,dmg:24,color:'#73d5cf'}};
let scrap=250,wave=1,integrity=100,towers=[],enemies=[],bullets=[],particles=[],selectedBuild=null,selectedTower=null,waveActive=false,gameOver=false,last=0,sound=true;
let spawnTimer=0,spawnLeft=0,waveKills=0;
function toast(t){ui.toast.textContent=t;ui.toast.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>ui.toast.classList.remove('show'),1300)}
function pointDist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function pointSeg(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0;return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy))}
function onPath(x,y){for(let i=0;i<path.length-1;i++){const a={x:path[i][0],y:path[i][1]},b={x:path[i+1][0],y:path[i+1][1]};if(pointSeg({x,y},a,b)<48)return true}return false}
function tone(f,d=.04){if(!sound)return;try{const ac=tone.ac||(tone.ac=new (window.AudioContext||window.webkitAudioContext)());const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.025,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function updateUI(){ui.wave.textContent=`${wave} / 12`;ui.integrity.textContent=`${integrity}%`;ui.scrap.textContent=scrap;ui.start.disabled=waveActive||gameOver}
function spawnEnemy(){const heavy=wave>=4&&(spawnLeft%7===0),boss=wave===12&&spawnLeft===1;const hp=boss?1800:heavy?180+(wave*18):75+(wave*14);enemies.push({x:-25,y:540,seg:0,t:0,r:boss?26:heavy?18:12,hp,hpMax:hp,speed:boss?34:heavy?43:55+wave*1.8,slow:0,reward:boss?180:heavy?28:16})}
function startWave(){if(waveActive||gameOver)return;spawnLeft=5+wave*2+(wave>=8?3:0);spawnTimer=.1;waveActive=true;waveKills=0;ui.start.disabled=true;toast(`WAVE ${wave} INBOUND`);tone(130,.12)}
function endWave(){waveActive=false;if(wave>11){win()}else{scrap+=75+wave*10;wave++;updateUI();toast('WAVE CLEARED · SALVAGE +'+(75+(wave-1)*10));tone(220,.18)}}
function win(){gameOver=true;ui.modalTitle.textContent='OUTPOST HELD';ui.modalText.textContent=`All 12 waves defeated. Integrity remaining: ${integrity}%`;ui.overlay.classList.remove('hidden');tone(300,.3)}
function lose(){gameOver=true;ui.modalTitle.textContent='OUTPOST LOST';ui.modalText.textContent=`The perimeter collapsed on wave ${wave}. Rebuild and try again.`;ui.overlay.classList.remove('hidden');tone(60,.4)}
function update(dt){for(let i=particles.length-1;i>=0;i--)if((particles[i].life-=dt)<=0)particles.splice(i,1);else{particles[i].x+=particles[i].vx*dt;particles[i].y+=particles[i].vy*dt}
 if(waveActive){spawnTimer-=dt;if(spawnTimer<=0&&spawnLeft>0){spawnEnemy();spawnLeft--;spawnTimer=Math.max(.38,1.05-wave*.035)}
 }
 for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];if(e.slow>0)e.slow-=dt;const sp=e.speed*(e.slow>0?.58:1);let tx,pathX,pathY;if(e.seg<path.length-1){tx=path[e.seg+1][0];ty=path[e.seg+1][1]}else{tx=1320;ty=e.y}const dx=tx-e.x,dy=ty-e.y,dist=Math.hypot(dx,dy);if(dist<sp*dt){e.x=tx;e.y=ty;e.seg++}else{e.x+=dx/dist*sp*dt;e.y+=dy/dist*sp*dt}
  if(e.x>1260){integrity-=e.r>24?25:e.r>15?12:8;particles.push(...burst(e.x,e.y,'#f05b45',12));enemies.splice(i,1);updateUI();if(integrity<=0){integrity=0;updateUI();lose()}}
 }
 for(const t of towers){t.cool-=dt;if(t.cool<=0){let target=null,best=-1;for(const e of enemies){const d=pointDist(t,e);if(d<=t.range&&(e.seg*1000+e.x)>best){target=e;best=e.seg*1000+e.x}}if(target){t.cool=t.rate;shoot(t,target)}}}
 for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];if(!b.target||b.dead){bullets.splice(i,1);continue}const d=pointDist(b,b.target);if(d<12+b.target.r){hit(b);bullets.splice(i,1)}else{const dx=b.target.x-b.x,dy=b.target.y-b.y,l=Math.hypot(dx,dy)||1;b.x+=dx/l*b.speed*dt;b.y+=dy/l*b.speed*dt}}
 if(waveActive&&spawnLeft===0&&enemies.length===0)endWave();
}
function burst(x,y,c,n){const a=[];for(let i=0;i<n;i++){const ang=Math.random()*Math.PI*2,v=30+Math.random()*90;a.push({x,y,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,life:.3+Math.random()*.5,max:.8,c})}return a}
function shoot(t,e){tone(t.type==='tesla'?620:t.type==='cannon'?90:260,.025);bullets.push({x:t.x,y:t.y,target:e,type:t.type,dmg:defs[t.type].dmg*(1+(t.level-1)*.55),splash:t.type==='cannon',speed:t.type==='rifle'?520:t.type==='cannon'?300:620,dead:false})}
function hit(b){
  const targets=b.splash?enemies.filter(e=>pointDist(e,b.target)<82):[b.target];
  for(const e of targets){
    if(!e.hp)continue;
    e.hp-=b.dmg;
    if(b.type==='tesla')e.slow=1.1;
    if(e.hp<=0){scrap+=e.reward;particles.push(...burst(e.x,e.y,e.r>24?'#b8a05a':'#7db2a5',b.splash?18:8));updateUI();const index=enemies.indexOf(e);if(index>=0)enemies.splice(index,1);tone(110,.03)}
  }
  if(b.splash)particles.push(...burst(b.target.x,b.target.y,'#eca64d',16));
}
function draw(){ctx.clearRect(0,0,W,H);ctx.fillStyle='#182221';ctx.fillRect(0,74,W,H-74);drawGrid();drawMap();drawEntities();drawParticles();drawRange();}
function drawGrid(){ctx.fillStyle='#1b2827';ctx.fillRect(0,74,W,H-74);ctx.strokeStyle='#22302f';ctx.lineWidth=1;for(let x=30;x<W;x+=50){ctx.beginPath();ctx.moveTo(x,74);ctx.lineTo(x,H);ctx.stroke()}for(let y=105;y<H;y+=50){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}ctx.fillStyle='#1d2a29';ctx.fillRect(0,74,30,H-74);ctx.fillRect(1250,74,30,H-74)}
function drawMap(){ctx.save();ctx.lineCap='square';ctx.lineJoin='round';ctx.strokeStyle='#080d0d';ctx.lineWidth=82;drawPath();ctx.strokeStyle='#33403b';ctx.lineWidth=70;drawPath();ctx.strokeStyle='#5a6257';ctx.lineWidth=58;drawPath();ctx.setLineDash([9,12]);ctx.strokeStyle='#1e2926';ctx.lineWidth=2;drawPath();ctx.setLineDash([]);
 // perimeter and objective
 ctx.fillStyle='#202b29';ctx.fillRect(1180,413,100,114);ctx.strokeStyle='#53615c';ctx.lineWidth=3;ctx.strokeRect(1180,413,100,114);ctx.fillStyle='#b68131';ctx.fillRect(1200,438,60,48);ctx.fillStyle='#26302d';ctx.fillRect(1212,448,36,38);ctx.fillStyle='#ffb229';ctx.fillRect(1225,456,10,10);
 ctx.restore()
}
function drawPath(){ctx.beginPath();ctx.moveTo(path[0][0],path[0][1]);for(let i=1;i<path.length;i++)ctx.lineTo(path[i][0],path[i][1]);ctx.stroke()}
function drawEntities(){for(const t of towers){ctx.save();ctx.translate(t.x,t.y);ctx.fillStyle='#111817';ctx.beginPath();ctx.arc(0,0,21,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#66736f';ctx.lineWidth=3;ctx.stroke();ctx.rotate(t.angle||0);if(t.type==='rifle'){ctx.fillStyle='#ad9b70';ctx.fillRect(-5,-7,30,14);ctx.fillStyle='#5d6965';ctx.fillRect(20,-4,13,8)}else if(t.type==='cannon'){ctx.fillStyle='#9d733d';ctx.fillRect(-4,-10,31,20);ctx.fillStyle='#5f6864';ctx.fillRect(18,-7,18,14)}else{ctx.fillStyle='#58aaa6';ctx.beginPath();ctx.arc(0,0,8,0,7);ctx.fill();ctx.strokeStyle='#a1e1dc';ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(i*2.1)*18,Math.sin(i*2.1)*18);ctx.stroke()}}ctx.restore();if(t.level>1){ctx.fillStyle='#ffb229';ctx.font='bold 10px Rajdhani';ctx.fillText('◆'.repeat(t.level-1),t.x-16,t.y+31)}}
 for(const e of enemies){ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle=e.r>24?'#9a7650':e.r>15?'#80705a':'#9aa48e';ctx.beginPath();ctx.moveTo(-e.r,e.r*.7);ctx.lineTo(-e.r*.4,-e.r);ctx.lineTo(e.r*.7,-e.r*.7);ctx.lineTo(e.r,e.r*.8);ctx.closePath();ctx.fill();ctx.strokeStyle=e.r>24?'#d0ae70':'#ccd2b9';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#232c29';ctx.fillRect(-e.r,-e.r-10,e.r*2,5);ctx.fillStyle='#cfb05e';ctx.fillRect(-e.r,-e.r-10,e.r*2*(e.hp/e.hpMax),5);ctx.restore()}
 for(const b of bullets){ctx.fillStyle=b.type==='tesla'?'#8feee8':b.type==='cannon'?'#f2b75c':'#e0d29b';ctx.beginPath();ctx.arc(b.x,b.y,b.type==='cannon'?5:3,0,7);ctx.fill()}
}
function drawParticles(){for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,3,3)}ctx.globalAlpha=1}
function drawRange(){if(selectedTower&&!selectedTower.dead){ctx.fillStyle='rgba(255,178,41,.07)';ctx.beginPath();ctx.arc(selectedTower.x,selectedTower.y,selectedTower.range,0,7);ctx.fill();ctx.strokeStyle='rgba(255,178,41,.45)';ctx.lineWidth=1;ctx.stroke()}if(selectedBuild){const p=mouse;ctx.fillStyle='rgba(117,224,219,.12)';ctx.beginPath();ctx.arc(p.x,p.y,defs[selectedBuild].range,0,7);ctx.fill();}}
let mouse={x:0,y:0};
canvas.addEventListener('mousemove',e=>{const r=canvas.getBoundingClientRect();mouse={x:(e.clientX-r.left)/scale-ox,y:(e.clientY-r.top)/scale-oy}});
canvas.addEventListener('contextmenu',e=>{e.preventDefault();selectedBuild=null;clearSelectedBuild();});
canvas.addEventListener('mouseleave',()=>mouse={x:-999,y:-999});
canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)/scale-ox,y=(e.clientY-r.top)/scale-oy;if(selectedBuild){placeTower(x,y);return}let found=null;for(let i=towers.length-1;i>=0;i--){if(Math.hypot(towers[i].x-x,towers[i].y-y)<28){found=towers[i];break}}selectedTower=found;renderTowerInfo()});
function placeTower(x,y){const d=defs[selectedBuild];if(scrap<d.cost){toast('INSUFFICIENT SCRAP');tone(70,.08);return}let best=null,bd=1e9;for(const c of cellCenters){const dis=Math.hypot(c.x-x,c.y-y);if(dis<bd){bd=dis;best=c}}if(!best||bd>42||onPath(best.x,best.y)||towers.some(t=>t.x===best.x&&t.y===best.y)){toast('UNSUITABLE TERRAIN');tone(70,.08);return}scrap-=d.cost;towers.push({x:best.x,y:best.y,type:selectedBuild,level:1,range:d.range,cool:.1,angle:0,dead:false});tone(180,.06);selectedBuild=null;selectedTower=towers[towers.length-1];clearSelectedBuild();renderTowerInfo();updateUI()}
function clearSelectedBuild(){document.querySelectorAll('.tower').forEach(b=>b.classList.remove('selected'))}
document.querySelectorAll('.tower').forEach(b=>b.addEventListener('click',()=>{if(selectedBuild===b.dataset.type){selectedBuild=null;b.classList.remove('selected')}else{selectedBuild=b.dataset.type;document.querySelectorAll('.tower').forEach(x=>x.classList.remove('selected'));b.classList.add('selected')}renderTowerInfo()}));
function renderTowerInfo(){if(selectedTower&&!selectedTower.dead){const d=defs[selectedTower.type],cost=Math.round(d.cost*.7*selectedTower.level);ui.panel.innerHTML=`<div class="panelTitle">${selectedTower.type.toUpperCase()} · LV ${selectedTower.level}</div><p>Damage ${Math.round(d.dmg*(1+(selectedTower.level-1)*.55))}<br>Range ${selectedTower.range}</p><div class="towerAction"><button id="upgrade">UPGRADE · ${cost}</button><button id="sell">SELL · ${Math.round(d.cost*.55*selectedTower.level)}</button></div>`;document.getElementById('upgrade').onclick=()=>{if(selectedTower.level>=4){toast('MAX LEVEL');return}if(scrap<cost){toast('INSUFFICIENT SCRAP');return}scrap-=cost;selectedTower.level++;selectedTower.range+=12;tone(220,.08);updateUI();renderTowerInfo()};document.getElementById('sell').onclick=()=>{scrap+=Math.round(d.cost*.55*selectedTower.level);selectedTower.dead=true;towers.splice(towers.indexOf(selectedTower),1);selectedTower=null;tone(150,.07);updateUI();renderTowerInfo()}}else{ui.panel.innerHTML=`<div class="panelTitle">NO TARGET SELECTED</div><p>Select a deployed defense to upgrade or dismantle.</p>`}}
ui.start.addEventListener('click',startWave);ui.modalButton.addEventListener('click',()=>location.reload());document.getElementById('sound').addEventListener('click',e=>{sound=!sound;e.currentTarget.textContent='SOUND: '+(sound?'ON':'OFF')});
function loop(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;for(const t of towers)if(t.type&&enemies.length){let nearest=null,nd=1e9;for(const e of enemies){const d=pointDist(t,e);if(d<nd&&d<=t.range){nearest=e;nd=d}}if(nearest)t.angle=Math.atan2(nearest.y-t.y,nearest.x-t.x)}update(dt);draw();requestAnimationFrame(loop)}
resize();updateUI();requestAnimationFrame(loop);