(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,DPR;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
const $=s=>document.querySelector(s);const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventEventDefault?.()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;const down=e=>{e.preventDefault();keys[k]=true},up=e=>{e.preventDefault();keys[k]=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up)});
let state='menu',speed=0,maxSpeed=280,dist=0,lap=1,raceTime=0,nitro=100,cars=[];
const roadLength=9500;
let steer=0;
for(let i=0;i<5;i++)cars.push({lane:(i-2)*.38,z:260+i*170+Math.random()*150,rel:0,color:['#f5b12e','#40a8d0','#ef4b43','#8bc34a','#9a72df'][i],spd:100+Math.random()*45});
function curveAt(z){return Math.sin(z*.0011)*.85+Math.sin(z*.0027+.8)*.28+Math.sin(z*.00037)*1.2}
function project(z,side){let horizon=H*.39,den=1+z*.018;let y=horizon+(H-horizon)*(1-Math.min(1,900/(900+z)));let roadW=(W*.9)*(1-Math.min(.9,z/1500));return{x:W/2+(side||0)*roadW*.5+curveAt(dist+z)*W*.13*(z/900),y,roadW}}
function drawSky(){let g=ctx.createLinearGradient(0,0,0,H*.55);g.addColorStop(0,'#071c29');g.addColorStop(.62,'#5f96a0');g.addColorStop(1,'#ffaf70');ctx.fillStyle=g;ctx.fillRect(0,0,W,H*.55);
// sun glow
let sx=W*.71,sy=H*.27;g=ctx.createRadialGradient(sx,sy,5,sx,sy,W*.12);g.addColorStop(0,'rgba(255,246,183,.9)');g.addColorStop(.25,'rgba(255,188,105,.55)');g.addColorStop(1,'rgba(255,170,90,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H*.55);ctx.fillStyle='#ffe8ad';ctx.beginPath();ctx.arc(sx,sy,Math.min(W,H)*.035,0,7);ctx.fill();
// mountains
ctx.fillStyle='#1c3d49';ctx.beginPath();ctx.moveTo(0,H*.43);for(let x=0;x<=W;x+=W/12){let y=H*(.28+(.04*(Math.sin(x*.013)+Math.sin(x*.031)*.5)));ctx.lineTo(x,y)}ctx.lineTo(W,H*.45);ctx.lineTo(0,H*.45);ctx.fill();ctx.fillStyle='#102a35';ctx.beginPath();ctx.moveTo(0,H*.43);for(let x=0;x<=W;x+=W/10){ctx.lineTo(x,H*(.34+.055*Math.abs(Math.sin(x*.009))))}ctx.lineTo(W,H*.45);ctx.fill();}
function poly(a,b,c,d,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.fill()}
function drawRoad(){drawSky();let horizon=H*.39;ctx.fillStyle='#24613a';ctx.fillRect(0,horizon,W,H-horizon);
// distant coast bands
ctx.fillStyle='#1b4d35';ctx.fillRect(0,horizon,W,H*.06);
for(let i=41;i>=0;i--){let z1=i*38,z2=(i+1)*38,p1=project(z1),p2=project(z2),alt=(Math.floor((dist+z1)/130)%2);
  let edge1=p1.roadW*.56,edge2=p2.roadW*.56;
  ctx.fillStyle=alt?'#667168':'#59655e';ctx.fillRect(0,p2.y,W,p1.y-p2.y+1);
  poly({x:p1.x-p1.roadW*.5,y:p1.y},{x:p1.x+p1.roadW*.5,y:p1.y},{x:p2.x+p2.roadW*.5,y:p2.y},{x:p2.x-p2.roadW*.5,y:p2.y},alt?'#30383a':'#343c3d');
  if(alt){poly({x:p1.x-p1.roadW*.5,y:p1.y},{x:p1.x-p1.roadW*.46,y:p1.y},{x:p2.x-p2.roadW*.46,y:p2.y},{x:p2.x-p2.roadW*.5,y:p2.y},'#e9ece6');poly({x:p1.x+p1.roadW*.46,y:p1.y},{x:p1.x+p1.roadW*.5,y:p1.y},{x:p2.x+p2.roadW*.5,y:p2.y},{x:p2.x+p2.roadW*.46,y:p2.y},'#e9ece6')}
  if(i%4<2){let lw=Math.max(.5,p2.roadW*.006);poly({x:p1.x-p1.roadW*.012,y:p1.y},{x:p1.x+p1.roadW*.012,y:p1.y},{x:p2.x+p2.roadW*.012,y:p2.y},{x:p2.x-p2.roadW*.012,y:p2.y},'#bfc9c5')}
}
// horizon glow band
ctx.fillStyle='rgba(255,198,135,.18)';ctx.fillRect(0,horizon-2,W,3)
}
function drawCar(x,y,s,color,player=false){ctx.save();ctx.translate(x,y);ctx.scale(s,s);if(player){ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=20} 
// shadow
ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();ctx.ellipse(0,12,46,10,0,0,7);ctx.fill();
// rear body
ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-38,-8);ctx.lineTo(-34,30);ctx.lineTo(-20,38);ctx.lineTo(20,38);ctx.lineTo(34,30);ctx.lineTo(38,-8);ctx.lineTo(24,-32);ctx.lineTo(-24,-32);ctx.closePath();ctx.fill();
ctx.fillStyle='#161e22';ctx.beginPath();ctx.moveTo(-22,-28);ctx.lineTo(-14,-48);ctx.lineTo(14,-48);ctx.lineTo(22,-28);ctx.closePath();ctx.fill();ctx.fillStyle='#7c9da4';ctx.beginPath();ctx.moveTo(-17,-28);ctx.lineTo(-11,-43);ctx.lineTo(11,-43);ctx.lineTo(17,-28);ctx.closePath();ctx.fill();
// spoiler / bumper
ctx.fillStyle='#15191b';ctx.fillRect(-40,-8,80,5);ctx.fillRect(-31,31,62,7);ctx.fillStyle='#ffb04a';ctx.fillRect(-25,17,13,5);ctx.fillRect(12,17,13,5);ctx.fillStyle='#e9f7ff';ctx.fillRect(-21,25,10,3);ctx.fillRect(11,25,10,3);
ctx.restore()}
function update(dt){if(state==='race'){let boost=(keys[' ']||keys.boost)&&nitro>0&&speed>30;let accel=keys['arrowup']||keys.up;let brake=keys['arrowdown']||keys.down;if(accel)speed+=110*dt;else speed-=28*dt;if(brake)speed-=150*dt;if(boost){speed+=145*dt;nitro-=32*dt}else nitro=Math.min(100,nitro+8*dt);speed=Math.max(0,Math.min(maxSpeed+(boost?45:0),speed));let turn=(keys['arrowleft']||keys.left?-1:0)+(keys['arrowright']||keys.right?1:0);steer+=((turn*.0022)-steer*.05)*speed*dt*.08;steer=Math.max(-1.25,Math.min(1.25,steer));dist+=speed*dt*4.1*(.5+.5*(state==='race'));raceTime+=dt;let lp=Math.floor(dist/roadLength)+1;if(lp>lap){lap=Math.min(3,lp);if(lap>=3&&dist>=roadLength*3)finishRace()}
cars.forEach(c=>{c.z-=speed*dt*.9-c.spd*dt*.55;if(c.z<180)c.z=950+Math.random()*500;if(c.z>1500)c.z=150-50*Math.random();let cx=curveAt(dist+c.z)*W*.13*(c.z/900);let p=project(c.z,c.lane+.1*Math.sin(raceTime+c.z));p.x-=steer*W*.16;if(c.z<260&&c.z>120&&Math.abs(c.lane-steer*.7)<.25)speed=Math.max(25,speed-90*dt)});
}}
function finishRace(){state='finish';let el=$('#finish');$('#finishTitle').textContent=dist>roadLength*3?'VICTORY':'FINISH';$('#finishTime').textContent='TOTAL TIME  '+formatTime(raceTime);el.classList.remove('hidden')}
function formatTime(t){let m=Math.floor(t/60),s=Math.floor(t%60),ms=Math.floor((t%1)*1000);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+'.'+String(ms).padStart(3,'0')}
function render(){drawRoad();let sorted=[...cars].sort((a,b)=>b.z-a.z);sorted.forEach(c=>{let p=project(c.z,c.lane);p.x-=steer*W*.16;let scale=.12+(1-Math.min(1,c.z/1500))*1.05;if(c.z<20||c.z>1550)return;drawCar(p.x,p.y,scale*.9,c.color)});
// player
let wheelTurn=steer*.12;ctx.save();ctx.translate(W/2+wheelTurn*W*.08,H*.84);ctx.scale(Math.min(W/1100,1),Math.min(W/1100,1));ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=30;
ctx.fillStyle='#0e1416';ctx.beginPath();ctx.moveTo(-210,55);ctx.lineTo(-180,-15);ctx.lineTo(-110,-55);ctx.lineTo(110,-55);ctx.lineTo(180,-15);ctx.lineTo(210,55);ctx.closePath();ctx.fill();ctx.fillStyle='#e84a20';ctx.beginPath();ctx.moveTo(-155,-25);ctx.lineTo(-92,-82);ctx.lineTo(92,-82);ctx.lineTo(155,-25);ctx.lineTo(125,30);ctx.lineTo(-125,30);ctx.closePath();ctx.fill();ctx.fillStyle='#171e21';ctx.beginPath();ctx.moveTo(-82,-74);ctx.lineTo(-55,-122);ctx.lineTo(55,-122);ctx.lineTo(82,-74);ctx.closePath();ctx.fill();ctx.fillStyle='#668b92';ctx.beginPath();ctx.moveTo(-70,-76);ctx.lineTo(-46,-112);ctx.lineTo(46,-112);ctx.lineTo(70,-76);ctx.closePath();ctx.fill();ctx.fillStyle='#111';ctx.fillRect(-180,-4,360,10);ctx.fillStyle='#ffb23d';ctx.fillRect(-110,5,38,12);ctx.fillRect(72,5,38,12);ctx.restore();
// HUD
$('#speed').textContent=String(Math.round(speed)).padStart(3,'0');$('#gear').textContent=speed<8?'N':Math.min(6,Math.max(1,Math.ceil(speed/48)));$('#lap').innerHTML=lap+'<em>/3</em>';$('#nitrobar').style.width=nitro+'%';$('#time').textContent=formatTime(raceTime);}
let last=performance.now();function frame(now){let dt=Math.min(.033,(now-last)/1000);last=now;update(dt);render();requestAnimationFrame(frame)}requestAnimationFrame(frame);
function countdown(fn){state='count';let n=3,c=$('#countdown');c.style.display='grid';function tick(){if(n>0){c.textContent=n;c.animate([{transform:'scale(.5)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:450});n--;setTimeout(tick,700)}else{c.textContent='GO';setTimeout(()=>{c.style.display='none';state='race';fn&&fn()},500)}}tick()}
function start(){speed=0;dist=0;lap=1;raceTime=0;nitro=100;steer=0;$('#start').classList.add('hidden');$('#finish').classList.add('hidden');countdown()}
$('#go').onclick=start;$('#again').onclick=start;
if(location.hash==='#race')setTimeout(start,300);
})();