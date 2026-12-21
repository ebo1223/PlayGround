const canvas=document.getElementById('game');
const ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
let W,H,dpr;
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();

const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Shift'].includes(e.key))e.preventDefault();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

const state={mode:'menu',distance:0,speed:0,x:0,nitro:100,lap:1,startTime:0,raceTime:0,count:0,messageTimer:0};
const trackLength=9000;
const opponents=[];
const colors=['#ffcf35','#53c5ff','#f34da7','#71de79','#a88cff'];
for(let i=0;i<5;i++)opponents.push({lane:(i%2?1:-1)*(0.18+((i*37)%50)/150),progress:700+i*520,speed:170+i*13,offset:(i*1.9)%1,color:colors[i]});

const roadCenter=d=>{const z=d/trackLength*Math.PI*2;return Math.sin(z*1.7)*.20+Math.sin(z*.63+1.2)*.12};

function roundedRect(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function drawSky(){
  const horizon=H*.31;
  let g=ctx.createLinearGradient(0,0,0,horizon*1.9);g.addColorStop(0,'#10182d');g.addColorStop(.48,'#dc625d');g.addColorStop(.72,'#f5a65b');g.addColorStop(1,'#f3bc72');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(255,230,174,.15)';ctx.beginPath();ctx.arc(W*.72,horizon*.62,Math.min(W,H)*.09,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fff0cf';ctx.beginPath();ctx.arc(W*.72,horizon*.62,Math.min(W,H)*.055,0,Math.PI*2);ctx.fill();
  // distant silhouettes
  ctx.fillStyle='#4b5264';ctx.beginPath();ctx.moveTo(0,horizon+.5);for(let i=0;i<=14;i++){let px=i*W/14,py=horizon-45*(1-Math.abs(i-7)/7)-((i%3)*12)}ctx.lineTo(0,horizon+40);ctx.fill();
  ctx.fillStyle='#30394a';ctx.beginPath();ctx.moveTo(0,horizon+20);for(let i=0;i<=18;i++){let px=i*W/18;let py=horizon-22-Math.sin(i*1.7)*18-(i%4===0?28:0);ctx.lineTo(px,py)}ctx.lineTo(W,horizon+60);ctx.lineTo(0,horizon+60);ctx.fill();
}
function drawRoad(){
  const horizon=H*.31,bottom=H*1.02;
  const sample=state.distance;ctx.save();
  let prev=null;
  for(let i=60;i>=0;i--){
    const p=i/60; // far to near loop awkward descending
    const y=horizon+(bottom-horizon)*Math.pow(1-p,1.7); // 1-p wrong? at i60 p1 ybottom, i0 phorizon
  }
  for(let i=0;i<90;i++){
    const q=i/89; const y=horizon+(bottom-horizon)*q*q;
    const nextq=(i+1)/89; const y2=horizon+(bottom-horizon)*nextq*nextq;
    const depth=(1-q)*1500;
    const roadW=90+(W*.58)*q*q;
    const world=sample+depth*1.35;
    const curve=(roadCenter(world)-roadCenter(sample))*W*.24*q;
    const center=W/2+curve-state.x*roadW*.38;
    const d2=(1-nextq)*1500;const roadW2=90+(W*.58)*nextq*nextq;
    const world2=sample+d2*1.35;const curve2=(roadCenter(world2)-roadCenter(sample))*W*.24*nextq;
    const center2=W/2+curve2-state.x*roadW2*.38;
    ctx.fillStyle=((Math.floor(world/260)%2)===0)?'#262d38':'#232a35';
    ctx.fillRect(center-roadW2,-1,1,1); // harmless
    ctx.beginPath();ctx.moveTo(center-roadW,y);ctx.lineTo(center+roadW,y);ctx.lineTo(center2+roadW2,y2);ctx.lineTo(center2-roadW2,y2);ctx.closePath();ctx.fill();
    // shoulders
    ctx.fillStyle=((Math.floor(world/260)%2)===0)?'#ece8df':'#ff4936';
    ctx.beginPath();ctx.moveTo(center-roadW-13*q,y);ctx.lineTo(center-roadW,y);ctx.lineTo(center2-roadW2,y2);ctx.lineTo(center2-roadW2-13*nextq,y2);ctx.fill();
    ctx.beginPath();ctx.moveTo(center+roadW,y);ctx.lineTo(center+roadW+13*q,y);ctx.lineTo(center2+roadW2+13*nextq,y2);ctx.lineTo(center2+roadW2,y2);ctx.fill();
  }
  ctx.restore();
}

function roadAt(distanceAhead,q){
  const horizon=H*.31,bottom=H*1.02;const y=horizon+(bottom-horizon)*q*q;
  const roadW=90+(W*.58)*q*q;
  const curve=(roadCenter(state.distance+distanceAhead)-roadCenter(state.distance))*W*.24*q;
  const center=W/2+curve-state.x*roadW*.38;
  return {x:center,y,roadW};
}

function drawCar(x,y,scale,color,enemy=true){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.shadowColor=enemy?'rgba(0,0,0,.5)':color;ctx.shadowBlur=enemy?18:28;ctx.shadowOffsetY=10;
  ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.ellipse(0,22,58,12,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  // wheels
  ctx.fillStyle='#090a0d';ctx.fillRect(-52,-3,17,38);ctx.fillRect(35,-3,17,38);
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-48,-18);ctx.lineTo(-39,-48);ctx.lineTo(39,-48);ctx.lineTo(48,-18);ctx.lineTo(52,20);ctx.lineTo(-52,20);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.18)';ctx.beginPath();ctx.moveTo(-34,-42);ctx.lineTo(34,-42);ctx.lineTo(25,-62);ctx.lineTo(-25,-62);ctx.closePath();ctx.fill();
  ctx.fillStyle='#111a28';ctx.beginPath();ctx.moveTo(-27,-44);ctx.lineTo(27,-44);ctx.lineTo(20,-58);ctx.lineTo(-20,-58);ctx.closePath();ctx.fill();
  ctx.fillStyle='#0a0c11';ctx.fillRect(-46,-3,92,8);ctx.fillStyle='#ff3848';ctx.fillRect(-39,-2,19,5);ctx.fillRect(20,-2,19,5);
  ctx.fillStyle='#e9edf4';ctx.fillRect(-43,10,86,4);
  if(!enemy){ctx.fillStyle='#79ecff';ctx.fillRect(-12,13,24,3);ctx.shadowColor='#79ecff';ctx.shadowBlur=12;}
  ctx.restore();
}

function drawEnvironment(){
  const horizon=H*.31;
  ctx.fillStyle='#171e29';
  for(let i=0;i<16;i++){let x=(i*137-state.distance*.025)% (W+180)-100;let h=30+(i%4)*18;ctx.fillRect(x,horizon-h,7,h);ctx.fillRect(x-11,horizon-h+12,29,5)}
}

function drawObjects(){
  // opponents behind-to-front by relative distance
  const sorted=[...opponents].sort((a,b)=>(a.progress-state.distance)-(b.progress-state.distance)).reverse();
  for(const o of sorted){let ahead=o.progress-state.distance;if(ahead>20&&ahead<1500){let q=1-Math.min(ahead/1500,1);q=Math.pow(q,1.8);let p=roadAt(ahead,q);let y=p.y+20*q;drawCar(p.x+p.roadW*.38*o.lane,y, .18+.55*q,o.color,true)}}
}

function update(dt){
  if(state.mode!=='race')return;
  let throttle=keys.w||keys.arrowup;
  let brake=keys.s||keys.arrowdown;
  let boosting=(keys.shift||keys[' '])&&state.nitro>1&&state.speed>90;
  if(throttle)state.speed+=210*dt;else state.speed-=42*dt;
  if(brake)state.speed-=300*dt;if(boosting){state.speed+=310*dt;state.nitro-=28*dt}else state.nitro=Math.min(100,state.nitro+7*dt);
  state.speed=Math.max(0,Math.min(boosting?390:330,state.speed));
  let steer=(keys.a||keys.arrowleft?-1:0)+(keys.d||keys.arrowright?1:0);state.x+=steer*(.75+state.speed/260)*dt;if(state.x<-1.45)state.x=-1.45;if(state.x>1.45)state.x=1.45;
  state.distance+=state.speed*dt;
  if(state.distance>trackLength*state.lap){state.lap++;if(state.lap>3)finishRace()}
  for(const o of opponents){o.progress+=o.speed*dt;if(o.progress>state.distance+1500)o.progress=state.distance-100;if(o.progress<state.distance-180)o.progress=state.distance+300}
  const roadLimit=.76-Math.abs(state.x)*.12;if(Math.abs(state.x)>roadLimit)state.speed-=230*dt;
  for(const o of opponents){if(o.progress>state.distance&&o.progress-state.distance<55&&Math.abs(o.lane-state.x)<.24&&state.speed>100){state.speed*=.55;state.messageTimer=1.1;showMessage('CONTACT!')}}
  state.raceTime=(performance.now()-state.startTime)/1000;
  $('speed').textContent=Math.round(state.speed*1.15);$('lap').textContent=Math.min(state.lap,3);
  $('nitroFill').style.width=state.nitro+'%';
  let playerProgress=(state.distance%trackLength)/trackLength;let ahead=opponents.filter(o=>o.progress>state.distance).length;let pos=1+ahead;$('position').textContent=Math.min(pos,6);
}

function showMessage(text){$('message').textContent=text;$('message').classList.add('visible');clearTimeout(state.messageTimerId);state.messageTimerId=setTimeout(()=>{$('message').classList.remove('visible')},900)}

function render(){
  drawSky();drawEnvironment();drawRoad();drawObjects();
  // player car at bottom
  drawCar(W/2+state.x*W*.18,H*.84,Math.max(.75,Math.min(1.15,W/1100)),state.nitro<99&& (keys.shift||keys[' '])?'#bdf8ff':'#ff5a1f',false);
  requestAnimationFrame(loop);
}
let last=performance.now();function loop(t){let dt=Math.min((t-last)/1000,.035);last=t;update(dt);render()}requestAnimationFrame(loop);

function startCountdown(){
  state.mode='count';document.getElementById('menu').classList.remove('visible');document.body.classList.add('game');
  let n=3;const el=$('countdown');el.className='show';el.textContent=n;
  const timer=setInterval(()=>{n--;if(n>0){el.textContent=n}else if(n===0){el.textContent='GO!'}else{clearInterval(timer);el.className='';state.mode='race';state.startTime=performance.now();}},650);
}
function resetRace(){Object.assign(state,{mode:'menu',distance:0,speed:0,x:0,nitro:100,lap:1,raceTime:0});opponents.forEach((o,i)=>{o.progress=700+i*520});$('results').classList.remove('visible');$('menu').classList.add('visible');document.body.classList.remove('game')}
function finishRace(){state.mode='results';const pos=Number($('position').textContent);$('finalPosition').textContent=(pos===1?'1st':pos===2?'2nd':pos===3?'3rd':pos+'th');$('finalTime').textContent=formatTime(state.raceTime);$('resultTitle').textContent=pos===1?'VICTORY':'RACE FINISHED';$('results').classList.add('visible')}
function formatTime(s){let m=Math.floor(s/60),sec=Math.floor(s%60),ms=Math.floor((s%1)*1000);return m+':'+String(sec).padStart(2,'0')+'.'+String(ms).padStart(3,'0')}
$('startButton').onclick=startCountdown;$('restartButton').onclick=()=>{resetRace();setTimeout(startCountdown,100)};
