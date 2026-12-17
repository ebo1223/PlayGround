(() => {
'use strict';
const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
let W,H,dpr;
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)} addEventListener('resize',resize);resize();

const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventPreventDefault?.()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

document.querySelectorAll('[data-key]').forEach(b=>{
 const k=b.dataset.key;const down=e=>{e.preventDefault();keys[k]=true};const up=e=>{e.preventDefault();keys[k]=false};
 b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);
});

const trackLength=24000, seg=200, maxSpeed=330, accel=125, brake=210;
let state='menu', speed=0, playerX=0, playerDist=0, elapsed=0, lap=1, nitro=100, countdownTimer=0, lastLapStart=0, bestLap=Infinity, finished=false;
let rivals=[]; let lastFrame=performance.now(), flash=0, skid=0;

function reset(){speed=0;playerX=0;playerDist=0;elapsed=0;lap=1;nitro=100;finished=false;lastLapStart=0;bestLap=Infinity;flash=0;
 rivals=[{dist:6200,x:-.38,color:'#ffd43b',speed:.78,name:'RX'},{dist:3900,x:.35,color:'#ff4d24',speed:.84,name:'GT'},{dist:2100,x:-.15,color:'#25c6ff',speed:.72,name:'X1'},{dist:-800,x:.55,color:'#ad67ff',speed:.68,name:'V8'},{dist:-1800,x:-.55,color:'#47ed9c',speed:.65,name:'N7'}];
 update.total=0;
}

function curveAt(d){return Math.sin(d/1800)*1.1+Math.sin(d/520)*.34+Math.sin(d/4700)*.75}
function roadWidthAt(d){return 1}

function formatTime(ms){if(!isFinite(ms))return '--:--.---';let m=Math.floor(ms/60000),s=Math.floor(ms%60000/1000),q=Math.floor(ms%1000);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+'.'+String(q).padStart(3,'0')}

function startRace(){reset();$('menu').classList.add('hidden');$('results').classList.add('hidden');$('hud').classList.remove('hidden');state='countdown';countdownTimer=3.2;$('countdown').classList.remove('hidden');}
$('start').onclick=startRace;$('restart').onclick=startRace;

function startCountdown(dt){countdownTimer-=dt;if(countdownTimer>2.2)$('countdown').textContent='3';else if(countdownTimer>1.4)$('countdown').textContent='2';else if(countdownTimer>.6)$('countdown').textContent='1';else if(countdownTimer>0)$('countdown').textContent='GO!';else{$('countdown').classList.add('hidden');state='race'}}

function update(dt){
 if(state==='countdown'){startCountdown(dt);return}
 if(state==='race')elapsed+=dt*1000;
 if(state!=='race')return;
 const gas=keys.w||keys.arrowup||keys.gas, braking=keys.s||keys.arrowdown||keys.brake;
 const boosting=(keys[' ']||keys.shift)&&nitro>0&&speed>45;
 if(gas)speed+=accel*dt*(boosting?1.28:1); else speed-=42*dt;
 if(braking)speed-=brake*dt;
 if(boosting){nitro=Math.max(0,nitro-30*dt);speed=Math.min(390,speed)}else nitro=Math.min(100,nitro+9*dt);
 speed=Math.max(0,Math.min(390,speed));
 const steer=(keys.a||keys.arrowleft||keys.left?-1:0)+(keys.d||keys.arrowright||keys.right?1:0);
 playerX+=steer*dt*(.75+speed/260*.9);playerX*=1-dt*.12;
 if(Math.abs(playerX)>1.18)speed*=1-dt*1.2;
 playerX=Math.max(-1.55,Math.min(1.55,playerX));
 playerDist=(playerDist+speed*.9*dt)%trackLength;
 if(playerDist<500 && elapsed-lastLapStart>5000){ // lap crossing region
 }
 const oldLap=lap;
 const lapsPassed=Math.floor((playerDist+ (elapsed>500?0:0))/trackLength)+0; // distance wraps, detect crossing below

 rivals.forEach(r=>{r.dist=(r.dist+speed*0.003*r.speed*dt*trackLength/10+ (r.speed*200*dt))%trackLength;
  // subtle weave
  r.curve=Math.sin(elapsed*.0007+r.dist*.002)*.12;
 });
 // Crossing/ lap tracking by measuring full distance separately
 if(!update.total)update.total=0;
 update.total+=speed*.9*dt;
 const newLap=Math.min(3,Math.floor(update.total/trackLength)+1);
 if(newLap>lap){
   const lapTime=elapsed-lastLapStart; if(lapTime<bestLap&&lapTime>10000)bestLap=lapTime;lastLapStart=elapsed;
   lap=newLap;flash=1;$('lap').textContent=lap;$('checkpoint').textContent='LAP '+lap;$('checkpoint').classList.remove('hidden');setTimeout(()=>$('checkpoint').classList.add('hidden'),900);
 }
 if(update.total>=trackLength*3&&!finished){finishRace();}

 // rival collisions
 rivals.forEach(r=>{let rd=((r.dist-playerDist+trackLength)%trackLength);if(rd<500&&rd>-20){let dx=(r.x+r.curve)-playerX;if(Math.abs(dx)<.22&&speed>80){speed*=.72;flash=.4}}});
}

function finishRace(){finished=true;state='results';
 rivals.sort((a,b)=>rivalProgress(b)-rivalProgress(a));
 const playerProgress=update.total;
 let ahead=rivals.filter(r=>rivalProgress(r)>playerProgress).length;let place=ahead+1;
 const ordinal=place===1?'1ST':place===2?'2ND':place===3?'3RD':place+'TH';
 $('resultPlace').textContent=ordinal;$('resultTime').textContent=formatTime(elapsed);$('resultLap').textContent=formatTime(bestLap);
 $('resultTitle').textContent=place<=3?'VICTORY':'RACE OVER';$('resultEyebrow').textContent=place<=3?'RACE COMPLETE':'KEEP PUSHING';
 $('results').classList.remove('hidden');$('hud').classList.add('hidden');
}
function rivalProgress(r){return r.dist+(r.dist<playerDist?trackLength*3:0)+r.speed*elapsed*.02}

function poly(points,fill){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
function roadPoint(d,offset,near){
 const t=d/near; const horizon=H*.38; const y=horizon+(H-horizon)*Math.pow(t,1.9); const perspective=(H-horizon)*.0012/Math.max(.08,t);
 const roadW=W*(.09+.46*Math.pow(t,1.25));
 const center=W*.5+roadCurve(d)*roadW*.18;
 return [center+roadW*offset,y]
}
function roadCurve(d){let val=0;for(let i=-3;i<25;i++){let dd=d+i*seg;val+=curveAt(dd)*.012/(1+i*i*.03)}return val}

function drawSky(){
 const g=ctx.createLinearGradient(0,0,0,H*.55);g.addColorStop(0,'#07101f');g.addColorStop(.65,'#253850');g.addColorStop(1,'#7a5d68');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // moon
 ctx.fillStyle='rgba(255,220,180,.85)';ctx.beginPath();ctx.arc(W*.76,H*.18,26,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d89f91';ctx.globalAlpha=.12;ctx.beginPath();ctx.arc(W*.76,H*.18,42,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 // skyline
 ctx.fillStyle='#09101b';for(let i=-2;i<40;i++){let bw=38+(i*17%55),bh=35+(i*31%90);let x=i*bw-W*.05;ctx.fillRect(x,H*.38-bh,bw,bh)}
 // distant lights
 ctx.fillStyle='#ff9a53';for(let i=0;i<30;i++){let x=(i*137)%W,y=H*.29+(i*43)%90;if(y<H*.38)ctx.fillRect(x,y,2,2)}
}

function draw(){
 drawSky();
 const horizon=H*.38;
 // road strips from far to near
 let base=Math.floor(playerDist/seg)*seg;let curveOffset=0;
 for(let i=38;i>=1;i--){
  let d1=base+i*seg-playerDist;let d0=base+(i-1)*seg-playerDist;if(d1<0)continue;
  let far=roadPoint(d1,0,7500),near=roadPoint(d0,0,7500);
  let wf=W*(.09+.46*Math.pow(d1/7500,1.25)),wn=W*(.09+.46*Math.pow(d0/7500,1.25));
  let cf=W*.5+roadCurve(playerDist+d1)*wf*.18,cn=W*.5+roadCurve(playerDist+d0)*wn*.18;
  let y1=far[1],y0=near[1];
  let band=Math.floor((base+i*seg)/seg)%2;
  ctx.fillStyle=band?'#242936':'#202530';ctx.beginPath();ctx.moveTo(cn-wn,y0);ctx.lineTo(cn+wn,y0);ctx.lineTo(cf+wf,y1);ctx.lineTo(cf-wf,y1);ctx.fill();
  // curbs
  ctx.fillStyle=band?'#ece9df':'#ff3e31';ctx.beginPath();ctx.moveTo(cn-wn*.93,y0);ctx.lineTo(cn-wn,y0);ctx.lineTo(cf-wf,y1);ctx.lineTo(cf-wf*.93,y1);ctx.fill();
  ctx.beginPath();ctx.moveTo(cn+wn*.93,y0);ctx.lineTo(cn+wn,y0);ctx.lineTo(cf+wf,y1);ctx.lineTo(cf+wf*.93,y1);ctx.fill();
 }
 // lane markers
 for(let i=30;i>=2;i--){let d1=base+i*seg-playerDist,d0=base+(i-1)*seg-playerDist;if(d1<0)continue;if(Math.floor((base+i*seg)/seg)%3!==0)continue;
  let t1=d1/7500,t0=d0/7500;let w1=W*(.09+.46*Math.pow(t1,1.25)),w0=W*(.09+.46*Math.pow(t0,1.25));let c1=W*.5+roadCurve(playerDist+d1)*w1*.18,c0=W*.5+roadCurve(playerDist+d0)*w0*.18;let y1=horizon+(H-horizon)*Math.pow(t1,1.9),y0=horizon+(H-horizon)*Math.pow(t0,1.9);
  [-.33,.33].forEach(o=>poly([[c0+w0*o-2,y0],[c0+w0*o+2,y0],[c1+w1*o+2,y1],[c1+w1*o-2,y1]],'#cfd5d5'));
 }
 drawObjects();
 drawPlayer();
 if(flash>0){ctx.fillStyle=`rgba(255,80,40,${flash*.18})`;ctx.fillRect(0,0,W,H);flash-=.03}
}

function drawObjects(){
 const horizon=H*.38;
 let base=Math.floor(playerDist/seg)*seg;
 // lamps and signs
 for(let i=18;i>=1;i--){let d=base+i*seg-playerDist;if(d<80||d>6000)continue;let t=d/7500;if(t<.02)continue;let y=horizon+(H-horizon)*Math.pow(t,1.9);let w=W*(.09+.46*Math.pow(t,1.25));let c=W*.5+roadCurve(playerDist+d)*w*.18;
  [-1,1].forEach(side=>{let x=c+side*(w*1.13);let h=70*Math.pow(t,.9);ctx.strokeStyle='#6c7a8b';ctx.lineWidth=Math.max(1,h*.025);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-h);ctx.stroke();ctx.fillStyle='#ffe8a5';ctx.fillRect(x-2*y*0,y-h,4,4)});
 }
 // rival cars, sorted far to near
 let visible=rivals.map(r=>{let rd=(r.dist-playerDist+trackLength)%trackLength;if(rd>trackLength/2)rd-=trackLength;return{r,rd}}).filter(a=>a.rd>=80&&a.rd<6000).sort((a,b)=>b.rd-a.rd);
 visible.forEach(({r,rd})=>{let t=rd/7500,y=horizon+(H-horizon)*Math.pow(t,1.9);let w=W*(.09+.46*Math.pow(t,1.25));let c=W*.5+roadCurve(playerDist+rd)*w*.18+(r.x+r.curve||0)*w*.82;let s=Math.max(12,Math.min(100,t*210));drawRivalCar(c,y,s,r.color)});
}

function drawRivalCar(x,y,s,color){ctx.save();ctx.translate(x,y);ctx.scale(s/70,s/70);ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.ellipse(0,5,52,12,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-38,-5);ctx.lineTo(-31,-28);ctx.lineTo(-14,-42);ctx.lineTo(14,-42);ctx.lineTo(31,-28);ctx.lineTo(38,-5);ctx.lineTo(30,8);ctx.lineTo(-30,8);ctx.closePath();ctx.fill();ctx.fillStyle='#101827';ctx.beginPath();ctx.moveTo(-20,-31);ctx.lineTo(-11,-39);ctx.lineTo(11,-39);ctx.lineTo(20,-31);ctx.lineTo(14,-18);ctx.lineTo(-14,-18);ctx.closePath();ctx.fill();ctx.fillStyle='#ff2638';ctx.fillRect(-29,-8,12,5);ctx.fillRect(17,-8,12,5);ctx.restore()}

function drawPlayer(){
 const x=W*.5+playerX*W*.24,y=H*.79;const s=Math.min(W,H)/780;
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 // speed streaks
 if(speed>180){ctx.strokeStyle=`rgba(180,220,255,${(speed-180)/300})`;ctx.lineWidth=2;for(let i=0;i<12;i++){let a=i*71%360,x0=Math.cos(a)*120,y0=Math.sin(a)*60;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0*1.35,y0*1.35);ctx.stroke()}}
 ctx.fillStyle='rgba(0,0,0,.5)';ctx.beginPath();ctx.ellipse(0,62,130,25,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#ff3b24';ctx.beginPath();ctx.moveTo(-95,45);ctx.lineTo(-82,-10);ctx.lineTo(-48,-58);ctx.lineTo(-28,-78);ctx.lineTo(28,-78);ctx.lineTo(48,-58);ctx.lineTo(82,-10);ctx.lineTo(95,45);ctx.lineTo(68,62);ctx.lineTo(-68,62);ctx.closePath();ctx.fill();
 // glass
 ctx.fillStyle='#0b1522';ctx.beginPath();ctx.moveTo(-47,-51);ctx.lineTo(-24,-70);ctx.lineTo(24,-70);ctx.lineTo(47,-51);ctx.lineTo(34,-20);ctx.lineTo(-34,-20);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(90,150,190,.24)';ctx.beginPath();ctx.moveTo(-38,-48);ctx.lineTo(-21,-66);ctx.lineTo(0,-66);ctx.lineTo(-8,-23);ctx.closePath();ctx.fill();
 // rear details
 ctx.fillStyle='#11151d';ctx.fillRect(-73,20,146,12);ctx.fillStyle='#ffb12b';ctx.fillRect(-88,38,26,10);ctx.fillRect(62,38,26,10);ctx.fillStyle='#ff1d25';ctx.fillRect(-72,30,22,7);ctx.fillRect(50,30,22,7);ctx.fillStyle='#b7c1cb';ctx.fillRect(-12,28,24,34);
 // spoiler
 ctx.fillStyle='#171c25';ctx.fillRect(-78,-25,156,9);ctx.fillRect(-67,-31,12,22);ctx.fillRect(55,-31,12,22);
 ctx.restore();
}

function loop(now){let dt=Math.min(.033,(now-lastFrame)/1000);lastFrame=now;if(state==='menu')drawIdle(now);else{update(dt);draw()}
 $('speed').textContent=Math.round(speed);$('nitro').style.width=nitro+'%';$('place').textContent=Math.max(1,6-rivals.filter(r=>rivalProgress(r)>update.total).length);$('gear').textContent=speed<15?'N':Math.min(6,Math.max(1,Math.ceil(speed/62)));$('timer').textContent=formatTime(state==='race'||state==='results'?elapsed:0);
 requestAnimationFrame(loop)}

function drawIdle(now){draw();speed=0}
reset();requestAnimationFrame(loop);
})();
