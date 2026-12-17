const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();

const $=id=>document.getElementById(id);
const keys={};addEventListener('keydown',e=>{keys[e.key.toLower]=true;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault()});addEventListener('keyup',e=>keys[e.key.toLower]=false);

const cars=[{name:'RAVEN GT',color:'#ff642b',speed:220,accel:62,handling:1.05},{name:'PHANTOM R',color:'#45d5ff',speed:238,accel:58,handling:.96},{name:'VOLT RS',color:'#ff4c9b',speed:228,accel:66,handling:1}];
let selected=0;
document.querySelectorAll('.car').forEach((b,i)=>b.onclick=()=>{document.querySelectorAll('.car').forEach(x=>x.classList.remove('active'));b.classList.add('active');selected=i});

const trackLength=5200,totalLaps=3;
let state='menu',speed=0,distance=0,lane=0,nitro=100,lap=1,lapStart=0,bestLap=Infinity,countdown=0,raceTime=0;
let traffic=[],particles=[];
function resetRace(){speed=0;distance=0;lane=0;nitro=100;lap=1;lapStart=0;raceTime=0;particles=[];traffic=[];for(let i=0;i<9;i++){traffic.push({z:700+i*520,lane:(i%3-1)*.58+((i%2)*.18),speed:85+((i*37)%75),color:['#9da8bb','#25bdd8','#ff7043','#e8edf5','#b53cff'][i%5],passed:false})}}

const roadCurve=d=>Math.sin(d*.0009)*.72+Math.sin(d*.0019)*.28;
function roadCenter(d){return W*.5+roadCurve(d)*W*.16}
function project(z){const t=1-Math.max(0,Math.min(1,z/1100));const p=t*t;const y=H*.16+(H*.82-H*.16)*p;const half=W*(.05+.46*p);return{y,half,scale:p}}

function roundedRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function drawSky(){
  const g=ctx.createLinearGradient(0,0,0,H*.72);g.addColorStop(0,'#07091a');g.addColorStop(.65,'#17162b');g.addColorStop(1,'#e84a44');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(255,115,80,.16)';ctx.beginPath();ctx.arc(W*.5,H*.25,Math.min(W,H)*.095,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#090a18';ctx.beginPath();ctx.moveTo(0,H*.54);for(let x=0;x<=W;x+=70){ctx.lineTo(x,H*.54-Math.sin(x*.013)*30-Math.random()*3)}ctx.lineTo(W,H*.72);ctx.lineTo(0,H*.72);ctx.fill();
  ctx.fillStyle='rgba(255,88,52,.55)';for(let i=0;i<18;i++){const x=(i*137+distance*.02)%W;ctx.fillRect(x,H*.47+(i%3)*12,2,2)}
}
function drawRoad(){
  ctx.fillStyle='#181b24';ctx.fillRect(0,H*.54,W,H*.46);
  const strips=90;
  for(let i=strips;i>=0;i--){
    const z=i/strips*1100;const z2=(i-1)/strips*1100;
    const p=project(z),p2=project(z2);const d=distance+z;
    const c=roadCenter(d)-roadCurve(distance)*W*.16;const c2=roadCenter(distance+z2)-roadCurve(distance)*W*.16;
    const index=Math.floor((distance+z)/55)%2;
    ctx.fillStyle=index?'#242735':'#202330';ctx.beginPath();ctx.moveTo(c-p.half,p.y);ctx.lineTo(c+p.half,p.y);ctx.lineTo(c2+p2.half,p2.y);ctx.lineTo(c2-p2.half,p2.y);ctx.fill();
    if(index===0){ctx.fillStyle='#b5bac5';ctx.fillRect(c-p.half-2,p2.y,Math.max(2,p.half-p2.half+3),p.y-p2.y);ctx.fillRect(c+p.half-1,p2.y,Math.max(2,p.half-p2.half+3),p.y-p2.y)}
  }
  // lane marks
  for(let i=0;i<strips;i+=5){const z=i/strips*1100,z2=(i+2)/strips*1100;if(z2>1100)continue;const p=project(z),p2=project(z2);const c=roadCenter(distance+z)-roadCurve(distance)*W*.16,c2=roadCenter(distance+z2)-roadCurve(distance)*W*.16;ctx.fillStyle='#7e8392';for(const ln of[-.33,.33]){const x=c+p.half*ln,x2=c2+p2.half*ln;ctx.beginPath();ctx.moveTo(x,p.y);ctx.lineTo(x+3*p.scale,p.y);ctx.lineTo(x2+3*p2.scale,p2.y);ctx.lineTo(x2,p2.y);ctx.fill()}}
}
function drawSideObjects(){
  for(let i=8;i<110;i+=12){const z=((i*70-(distance*.6)%840)+1100)%1100;if(z<80)continue;const p=project(z),d=distance+z,c=roadCenter(d)-roadCurve(distance)*W*.16;if(p.scale>.02){for(const side of[-1,1]){const x=c+side*(p.half+25*p.scale);ctx.fillStyle=side<0?'#ff542b':'#55d8ff';ctx.fillRect(x-2*p.scale,p.y-38*p.scale,4*p.scale,38*p.scale);ctx.beginPath();ctx.moveTo(x,p.y-38*p.scale);ctx.lineTo(x-7*p.scale,p.y-50*p.scale);ctx.lineTo(x+7*p.scale,p.y-50*p.scale);ctx.fill()}}}
}
function drawTraffic(){
  const sorted=[...traffic].sort((a,b)=>b.z-a.z);for(const t of sorted){let z=t.z-distance;if(z<20||z>1100)continue;const p=project(z);const c=roadCenter(distance+z)-roadCurve(distance)*W*.16+t.lane*p.half*.78;const w=72*p.scale,h=46*p.scale;if(w<2)return;ctx.save();ctx.translate(c,p.y-h*.4);ctx.scale(p.scale,p.scale);ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(-38,20,76,8);ctx.fillStyle=t.color;ctx.beginPath();ctx.moveTo(-34,12);ctx.lineTo(-28,-18);ctx.lineTo(28,-18);ctx.lineTo(34,12);ctx.closePath();ctx.fill();ctx.fillStyle='#171923';ctx.fillRect(-24,-11,48,14);ctx.fillStyle='#ff3d32';ctx.fillRect(-30,8,10,5);ctx.fillRect(20,8,10,5);ctx.restore()}
}
function drawPlayer(){
  const x=W*.5+lane*W*.25;const y=H*.82;const scale=Math.min(W/900,H/700);const s=1.25*scale;
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.ellipse(0,18,76,17,0,0,Math.PI*2);ctx.fill();
  if(keys.shift||keys[' ']||keys.boost){ctx.fillStyle='#55dfff';ctx.beginPath();ctx.moveTo(-18,38);ctx.lineTo(-8,86+Math.random()*20);ctx.lineTo(0,38);ctx.fill();ctx.beginPath();ctx.moveTo(18,38);ctx.lineTo(8,86+Math.random()*20);ctx.lineTo(0,38);ctx.fill()}
  ctx.fillStyle=cars[selected].color;ctx.beginPath();ctx.moveTo(-58,26);ctx.lineTo(-48,-18);ctx.lineTo(-28,-52);ctx.lineTo(28,-52);ctx.lineTo(48,-18);ctx.lineTo(58,26);ctx.lineTo(35,45);ctx.lineTo(-35,45);ctx.closePath();ctx.fill();ctx.fillStyle='#121421';ctx.beginPath();ctx.moveTo(-32,-17);ctx.lineTo(-22,-40);ctx.lineTo(22,-40);ctx.lineTo(32,-17);ctx.closePath();ctx.fill();ctx.fillStyle='#090a11';ctx.fillRect(-61,10,18,30);ctx.fillRect(43,10,18,30);ctx.fillStyle='#ff3939';ctx.fillRect(-31,32,18,5);ctx.fillRect(13,32,18,5);ctx.fillStyle='#ffd6c7';ctx.fillRect(-5,-43,10,3);ctx.restore();
}

function update(dt){
  if(state==='countdown'){countdown-=dt;if(countdown<=0){state='race';lapStart=raceTime;countdown=0}}
  if(state!=='race')return;
  raceTime+=dt;const car=cars[selected];const left=keys.arrowleft||keys.a,right=keys.arrowright||keys.d;
  if(left)lane-=dt*(.72+speed/300)*car.handling;if(right)lane+=dt*(.72+speed/300)*car.handling;lane=Math.max(-1.05,Math.min(1.05,lane));
  const braking=keys.arrowdown||keys.s;const boosting=(keys.shift||keys[' ']||keys.boost)&&nitro>0&&speed>30;
  if(braking)speed-=95*dt;else if(boosting){speed+=70*dt;nitro-=32*dt}else speed+=car.accel*dt;
  if(!boosting)nitro=Math.min(100,nitro+8*dt);speed=Math.min(car.speed+(boosting?42:0),speed);speed=Math.max(0,speed);
  const off=Math.abs(lane)>.82;if(off)speed-=38*dt;
  distance+=speed*dt;
  while(distance>=lap*trackLength){lap++;if(lap>totalLaps){finishRace();break} }
  if(lap===2&&lapStart===0)lapStart=raceTime;
  // lap timing
  const lapProg=distance-(lap-1)*trackLength;if(lapProg>=trackLength*.98){lapStart=raceTime-(lap>1?(raceTime-lapStart)%100:0)}
  for(const t of traffic){t.z+=t.speed*dt;if(t.z-distance>1100)t.z=distance-300+Math.random()*700;if(t.z-distance<-100)t.z=distance+900+Math.random()*700;const dz=Math.abs(t.z-distance);if(dz<42&&Math.abs(t.lane-lane)<.28&&speed>20){speed*=.45;lane+=(lane<t.lane?-1:1)*.12;t.z+=100;nitro=Math.max(0,nitro-12)}}
  // nitro particles
  if(boosting&&Math.random()<.7)particles.push({x:W*.5+lane*W*.25,y:H*.82+35,vx:(Math.random-.5)*30,vy:70+Math.random()*50,a:1});
}
function updateHud(){$('speed').textContent=Math.round(speed);$('nitro').style.width=Math.max(0,nitro)+'%';$('lap').textContent=Math.min(lap,totalLaps)}

function finishRace(){state='result';const pos=1;$('final-pos').textContent=pos===1?'1ST':pos+'TH';$('best-lap').textContent=formatTime(bestLap===Infinity?raceTime:bestLap);$('result').classList.remove('hidden');$('hud').classList.add('hidden')}
function formatTime(s){if(!isFinite(s))return '00:00.000';const m=Math.floor(s/60),sec=Math.floor(s%60),ms=Math.floor((s%1)*1000);return String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0')+'.'+String(ms).padStart(3,'0')}

function drawParticles(){for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx/60;p.y+=p.vy/60;p.a-=.04;ctx.fillStyle=`rgba(80,210,255,${p.a})`;ctx.beginPath();ctx.arc(p.x,p.y,3,0,7);ctx.fill();if(p.a<=0)particles.splice(i,1)}}
function render(){ctx.clearRect(0,0,W,H);drawSky();drawRoad();drawSideObjects();drawTraffic();drawParticles();drawPlayer();if(state==='menu'){} }
let last=performance.now();function loop(now){const dt=Math.min(.033,(now-last)/1000);last=now;update(dt);updateHud();render();requestAnimationFrame(loop)}requestAnimationFrame(loop);

function startRace(){resetRace();$('menu').classList.add('hidden');$('result').classList.add('hidden');$('hud').classList.remove('hidden');state='countdown';countdown=3.6;$('countdown').textContent='3';const int=setInterval(()=>{if(state==='countdown'){const n=Math.ceil(countdown)-1;$('countdown').textContent=n>0?n:'';if(countdown<.8)$('countdown').textContent='GO!';if(countdown<=0){$('countdown').textContent='';clearInterval(int)}}else clearInterval(int)},100)}
$('start').onclick=startRace;$('again').onclick=startRace;

function bindHold(id,key){const el=$(id);for(const ev of ['pointerdown','touchstart'])el.addEventListener(ev,e=>{e.preventPreventDefault?.();e.preventDefault();keys[key]=true});for(const ev of ['pointerup','pointercancel','pointerleave','touchend'])el.addEventListener(ev,e=>{e.preventDefault();keys[key]=false})}bindHold('left','arrowleft');bindHold('right','arrowright');bindHold('boost','boost');