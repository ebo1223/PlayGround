const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const mini=document.getElementById('minimap'),mctx=mini.getContext('2d');
let W,H,DPR;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventEvent?.();if(e.key.toLowerCase()==='r')resetRace();});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
const road=document.createElement('canvas'),rctx=road.getContext('2d');road.width=2400;road.height=1800;
const cx=1200,cy=900;
// Smooth, technical Monte Carlo-inspired circuit
const track=[ [350,1150],[370,760],[520,470],[850,300],[1240,330],[1580,470],[1980,570],[2070,860],[1910,1120],[1590,1290],[1210,1370],[780,1320],[500,1480],[300,1370],[350,1150] ];
const trackWidth=155;
function pointAt(t){let n=track.length-1,i=Math.floor(t*n),f=t*n-i;i=Math.min(i,n-1);let a=track[i],b=track[i+1];return{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,t:i+f}}
function drawTrack(){rctx.fillStyle='#7b8d72';rctx.fillRect(0,0,road.width,road.height);
  rctx.fillStyle='#3e4a40';for(let i=0;i<35;i++){rctx.fillRect((i*317)%2400,(i*193)%1800,120+ i%4*35,70)}
  rctx.lineCap='round';rctx.lineJoin='round';rctx.beginPath();track.forEach((p,i)=>i?rctx.lineTo(p[0],p[1]):rctx.moveTo(p[0],p[1]));rctx.closePath();rctx.strokeStyle='#c8c0ad';rctx.lineWidth=trackWidth+42;rctx.stroke();rctx.strokeStyle='#d9d2c1';rctx.lineWidth=trackWidth+24;rctx.stroke();rctx.strokeStyle='#b8b1a1';rctx.lineWidth=trackWidth+8;rctx.stroke();rctx.strokeStyle='#35393b';rctx.lineWidth=trackWidth;rctx.stroke();
  rctx.setLineDash([18,18]);rctx.strokeStyle='rgba(255,255,255,.42)';rctx.lineWidth=3;rctx.stroke();rctx.setLineDash([]);
  // curbs
  rctx.beginPath();track.forEach((p,i)=>i?rctx.lineTo(p[0],p[1]):rctx.moveTo(p[0],p[1]));rctx.closePath();rctx.strokeStyle='#e9e4d8';rctx.lineWidth=trackWidth+34;rctx.stroke();rctx.strokeStyle='#cc3b31';rctx.lineWidth=trackWidth+20;rctx.stroke();rctx.strokeStyle='#35393b';rctx.lineWidth=trackWidth;rctx.stroke();
  // restart racing surface
  rctx.beginPath();track.forEach((p,i)=>i?rctx.lineTo(p[0],p[1]):rctx.moveTo(p[0],p[1]));rctx.closePath();rctx.strokeStyle='#35393b';rctx.lineWidth=trackWidth;rctx.stroke();
  rctx.setLineDash([18,18]);rctx.strokeStyle='rgba(255,255,255,.42)';rctx.lineWidth=3;rctx.stroke();rctx.setLineDash([]);
  // pit buildings
  rctx.fillStyle='#b9c0bc';rctx.fillRect(230,1060,170,150);rctx.fillStyle='#e7e2d5';for(let i=0;i<5;i++)rctx.fillRect(245+i*27,1075,18,12);
  // barriers and markers
  rctx.fillStyle='#9d5b48';for(let i=0;i<track.length-1;i++){let a=track[i],b=track[i+1];for(let k=.12;k<1;k+=.24){let x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k;rctx.save();rctx.translate(x,y);rctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2);rctx.fillRect(-6,-trackWidth/2-5,12,10);rctx.restore()}}
}
drawTrack();
function nearestTrack(x,y){let best=9e9,bestT=0,bestP={};for(let i=0;i<500;i++){let t=i/500,p=pointAt(t),d=(p.x-x)**2+(p.y-y)**2;if(d<best){best=d;bestT=t;bestP=p}}return{d:Math.sqrt(best),t:bestT,p:bestP}}
const player={x:350,y:1150,a:0,speed:0,lap:1,best:0,lapStart:0};
let cars=[];for(let i=0;i<7;i++){cars.push({t:.99-i*.018,x:0,y:0,a:0,speed:.0017+i*.000025,color:['#f2f0dd','#1e6b8c','#d29b35','#c83d32','#1d1d20','#6c9a5b','#b5b2aa'][i]})}
let started=false,paused=false,last=performance.now(),raceStart=0,finishTime=0;
function resetRace(){player.x=350;player.y=1150;player.a=0;player.speed=0;player.lap=1;player.lapStart=performance.now();raceStart=player.lapStart;finishTime=0}
resetRace();
document.getElementById('start').onclick=()=>{document.getElementById('overlay').classList.add('hidden');document.body.classList.add('racing');started=true;resetRace();};
function drawCar(x,y,a,color,main=false){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-15,-9,30,18);ctx.fillStyle='#17191b';ctx.fillRect(-20,-11,9,7);ctx.fillRect(11,-11,9,7);ctx.fillRect(-20,4,9,7);ctx.fillRect(11,4,9,7);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(20,0);ctx.quadraticCurveTo(16,-9,7,-10);ctx.lineTo(-14,-8);ctx.quadraticCurveTo(-19,-5,-19,0);ctx.quadraticCurveTo(-19,5,-14,8);ctx.lineTo(7,10);ctx.quadraticCurveTo(16,9,20,0);ctx.fill();ctx.fillStyle='#d9d5c6';ctx.fillRect(3,-7,8,14);ctx.fillStyle='#e9bd35';if(main){ctx.fillRect(-20,-7,3,14)}ctx.restore()}
function update(dt){if(!started||paused)return;let up=keys.w||keys.arrowup,down=keys.s||keys.arrowdown,left=keys.a||keys.arrowleft,right=keys.d||keys.arrowright,brake=keys[' '];let onTrack=nearestTrack(player.x,player.y).d<trackWidth*.48;
 if(up)player.speed+=.000075*dt*(onTrack?1:.55);if(down)player.speed-=.00011*dt;if(brake)player.speed*=Math.pow(.985,dt/16);
 player.speed=Math.max(-.18,Math.min(.42,player.speed));if(!up&&!down)player.speed*=Math.pow(onTrack?.992:.975,dt/16);
 let turn=(left?-1:0)+(right?1:0);if(Math.abs(player.speed)>0.002)player.a+=turn*.0018*dt*(player.speed/0.32)*(onTrack?1:.65);
 player.x+=Math.sin(player.a)*player.speed*dt;player.y-=Math.cos(player.a)*player.speed*dt;
 if(!onTrack){player.speed*=.985}
 let nt=nearestTrack(player.x,player.y);if(nt.d>trackWidth*.58){player.speed*=.97}
 cars.forEach((c,i)=>{c.t=(c.t+.00115*(1-i*.018)*dt/16)%1;let p=pointAt(c.t),nx=p.x,ny=p.y;let prev=pointAt((c.t-.003+1)%1);c.a=Math.atan2(p.y-prev.y,p.x-prev.x)+Math.PI/2;c.x=nx;c.y=ny});
 // lap detection by progress around circuit
 let cur=nt.t;if(player.speed>.03&&cur<.07&&player._lapAt>.78){player.lap++;player._lapAt=cur;if(player.lap>3){finishTime=performance.now()-raceStart;started=false;document.querySelector('.panel').innerHTML='<div class="eyebrow">RACE COMPLETE</div><h1>Finished</h1><div class="subtitle">Final time '+((finishTime/1000).toFixed(2))+' seconds</div><button id="again">RACE AGAIN</button>';document.getElementById('overlay').classList.remove('hidden');document.getElementById('again').onclick=()=>location.reload()} }player._lapAt=cur;
}
function render(){let now=performance.now(),dt=Math.min(32,now-last);last=now;update(dt);
 ctx.fillStyle='#6f8068';ctx.fillRect(0,0,W,H);let scale=Math.max(W/1000,H/700)*.78,camX=W/2-player.x*scale,camY=H/2-player.y*scale;
 ctx.save();ctx.translate(camX,camY);ctx.scale(scale,scale);ctx.drawImage(road,0,0);cars.forEach(c=>drawCar(c.x,c.y,c.a,c.color));drawCar(player.x,player.y,player.a,'#e1252b',true);ctx.restore();
 // vignette
 let g=ctx.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.75);g.addColorStop(.55,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.48)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // minimap
 mctx.clearRect(0,0,190,190);mctx.save();mctx.translate(95,95);mctx.scale(.075,.075);mctx.translate(-1200,-900);mctx.beginPath();track.forEach((p,i)=>i?mctx.lineTo(p[0],p[1]):mctx.moveTo(p[0],p[1]));mctx.closePath();mctx.strokeStyle='#69717a';mctx.lineWidth=110;mctx.stroke();mctx.strokeStyle='#d8d2c4';mctx.lineWidth=38;mctx.stroke();cars.forEach(c=>{let p=pointAt(c.t);mctx.fillStyle=c.color;mctx.beginPath();mctx.arc(p.x,p.y,16,0,7);mctx.fill()});let pp=nearestTrack(player.x,player.y).p;mctx.fillStyle='#fff';mctx.beginPath();mctx.arc(pp.x,pp.y,22,0,7);mctx.fill();mctx.restore();
 let kmh=Math.round(Math.abs(player.speed)*390);document.getElementById('speed').textContent=kmh;let gear=player.speed<.01?'N':Math.min(5,Math.max(1,Math.ceil(kmh/55)));document.getElementById('gear').textContent=gear;document.getElementById('lap').textContent=Math.min(player.lap,3)+' / 3';
 let elapsed=(now-raceStart)/1000;if(player.lap>1){}document.getElementById('time').textContent=elapsed.toFixed(2);
 let ahead=1;cars.forEach(c=>{if(c.t>nearestTrack(player.x,player.y).t)ahead++});document.getElementById('pos').textContent=Math.min(ahead,8)+' / 8';
 requestAnimationFrame(render)}requestAnimationFrame(render);
