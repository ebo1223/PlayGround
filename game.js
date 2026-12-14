const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,DPR=1; function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)} addEventListener('resize',resize);resize();
const keys={},player={x:0,y:40,r:10,dir:0,step:0};let started=false,won=false,t=0,last=0,shake=0;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.prevent.preventDefault?.()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
const relics=[{x:-180,y:-55,type:0,got:false,name:'Moon Pearl'},{x:165,y:-125,type:1,got:false,name:'Firefly Star'},{x:210,y:115,type:2,got:false,name:'Old Anchor'}];
const trees=[[-310,-30,1],[-260,-155,.8],[-210,155,.9],[310,-55,1],[265,145,.75],[95,-210,.8],[-80,-205,.75],[120,205,.9],[-350,130,.7],[355,-170,.65],[-40,75,.55],[45,-45,.55],[155,25,.5],[-145,-125,.5]];
const fireflies=[[-250,-20],[30,-150],[170,-175],[-20,130],[240,65],[-180,100],[300,-95]];
function islandPoint(px,py){return {x:W/2+px,y:H*.54+py}}
function drawPoly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function ellipse(x,y,rx,ry,color,rotation=0){ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.restore()}
function worldTo(x,y){return {x:W/2+x,y:H*.54+y}}
function render(){
 ctx.clearRect(0,0,W,H);
 let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#86b9b7');sky.addColorStop(.55,'#c2d0ad');sky.addColorStop(1,'#7ea7a0');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // clouds
 ctx.fillStyle='rgba(255,248,218,.48)';[[W*.12,H*.16,45],[W*.72,H*.12,65],[W*.88,H*.25,38]].forEach(c=>{ellipse(c[0],c[1],c[2],12,'rgba(255,248,218,.5)');ellipse(c[0]-c[2]*.5,c[1]+3,c[2]*.55,8,'rgba(255,248,218,.42)')});
 // distant islands
 ellipse(W*.12,H*.58,110,28,'rgba(63,113,103,.38)');ellipse(W*.88,H*.61,150,34,'rgba(63,113,103,.32)');
 // water ripples
 ctx.strokeStyle='rgba(226,239,216,.28)';ctx.lineWidth=1;for(let r=0;r<8;r++){ctx.beginPath();ctx.ellipse(W/2,H*.54,390+r*38,180+r*16,0,0,Math.PI*2);ctx.stroke()}
 // island shadow and sand
 ellipse(W/2,H*.54+26,430,205,'rgba(45,91,82,.18)');ellipse(W/2,H*.54,410,190,'#e8d99d');ellipse(W/2,H*.54-18,385,168,'#b7b66f');
 // island facets
 for(let i=0;i<34;i++){let a=i/34*Math.PI*2,r=330+Math.sin(i*7)*25,x=W/2+Math.cos(a)*r,y=H*.54-18+Math.sin(a)*r*.42;ellipse(x,y,18+Math.abs(Math.sin(i))*28,9,'rgba(143,158,93,'+(0.08+Math.abs(Math.cos(i))*0.12)+')',a)}
 // distant hut / shrine
 let sh=worldTo(5,-150);ctx.fillStyle='#7f6a49';ctx.fillRect(sh.x-31,sh.y-12,62,33);drawPoly([{x:sh.x-42,y:sh.y-10},{x:sh.x,y:sh.y-42},{x:sh.x+42,y:sh.y-10}],'#4f5140');ctx.fillStyle='#d9c18a';ctx.fillRect(sh.x-7,sh.y+5,14,16);
 // paths
 ctx.strokeStyle='rgba(221,205,147,.55)';ctx.lineWidth=28;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(W/2,H*.54+155);ctx.bezierCurveTo(W/2-20,H*.54+80,W/2+30,H*.54+10,W/2,H*.54-75);ctx.stroke();
 // trees sorted roughly by y
 [...trees].sort((a,b)=>a[1]-b[1]).forEach(tr=>drawTree(tr[0],tr[1],tr[2],t));
 // relics
 relics.forEach(r=>{if(!r.got)drawRelic(r.x,r.y,r.type,t)});
 // fireflies
 fireflies.forEach((f,i)=>{let p=worldTo(f[0]+Math.cos(t*.0012+i)*12,f[1]+Math.sin(t*.0017+i)*8);ctx.beginPath();ctx.arc(p.x,p.y,2+Math.sin(t*.003+i),0,7);ctx.fillStyle='rgba(255,226,117,.82)';ctx.fill();ctx.beginPath();ctx.arc(p.x,p.y,7,0,7);ctx.fillStyle='rgba(255,226,117,.08)';ctx.fill()});
 // star destination
 let star=worldTo(5,-150);if(relics.every(r=>r.got)){ctx.save();ctx.translate(star.x,star.y-55);ctx.rotate(t*.0005);drawStar(ctx,0,0,15,7,5,'#ffe59a');ctx.restore()}
 drawPlayer();
 // vignette
 let vg=ctx.createRadialGradient(W/2,H*.5,Math.min(W,H)*.18,W/2,H*.5,Math.max(W,H)*.68);vg.addColorStop(.55,'rgba(20,60,52,0)');vg.addColorStop(1,'rgba(20,60,52,.24)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
function drawTree(x,y,s,tm){let p=worldTo(x,y);ctx.fillStyle='rgba(32,68,58,.16)';ctx.beginPath();ctx.ellipse(p.x+8,p.y+17,29*s,10*s,-.2,0,7);ctx.fill();ctx.fillStyle='#4d5940';ctx.fillRect(p.x-4*s,p.y-8*s,8*s,30*s);let sway=Math.sin(tm*.001+x)*1.5*s;drawPoly([{x:p.x,y:p.y-58*s+sway},{x:p.x-34*s,y:p.y-23*s},{x:p.x+34*s,y:p.y-23*s}], '#37594d');drawPoly([{x:p.x+sway,y:p.y-42*s},{x:p.x-28*s,y:p.y-12*s},{x:p.x+28*s,y:p.y-12*s}], '#55705c');drawPoly([{x:p.x+sway,y:p.y-25*s},{x:p.x-22*s,y:p.y+2*s},{x:p.x+22*s,y:p.y+2*s}], '#6b8061')}
function drawStar(c,x,y,outer,inner,pts,color){c.beginPath();for(let i=0;i<pts*2;i++){let a=-Math.PI/2+i*Math.PI/pts,r=i%2?inner:outer;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.closePath();c.fillStyle=color;c.fill()}
function drawRelic(x,y,type,tm){let p=worldTo(x,y),bob=Math.sin(tm*.003+x)*4;p.y+=bob;ctx.fillStyle='rgba(29,57,50,.18)';ctx.beginPath();ctx.ellipse(p.x,p.y+10,18,6,0,0,7);ctx.fill();ctx.beginPath();ctx.arc(p.x,p.y,15,0,7);ctx.fillStyle='rgba(255,232,157,.12)';ctx.fill();ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.sin(tm*.001+x)*.08);if(type===0){ctx.beginPath();ctx.arc(0,0,9,0,7);ctx.fillStyle='#bfe1d1';ctx.fill();ctx.strokeStyle='white';ctx.globalAlpha=.7;ctx.stroke()}else if(type===1){drawStar(ctx,0,0,12,5,5,'#f7c86e')}else{ctx.strokeStyle='#c7ad75';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,-2,8,0,Math.PI*1.5);ctx.stroke();ctx.fillStyle='#d8bf82';ctx.fillRect(-10,4,20,5)}ctx.restore()}
function drawPlayer(){let p=worldTo(player.x,player.y);let moving=keys.w||keys.a||keys.s||keys.d||keys.arrowup||keys.arrowleft||keys.arrowdown||keys.arrowright;if(moving)player.step+=.15;let bob=moving?Math.sin(player.step*2)*2:0;p.y+=bob;ctx.fillStyle='rgba(24,54,48,.22)';ctx.beginPath();ctx.ellipse(p.x,p.y+12,13,5,0,0,7);ctx.fill();ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#f1bd75';ctx.beginPath();ctx.arc(0,-11,7,0,7);ctx.fill();ctx.fillStyle='#263e38';ctx.beginPath();ctx.arc(0,-12,8,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#e6dba9';ctx.fillRect(-7,-5,14,17);ctx.fillStyle='#5d6d58';ctx.fillRect(-9,-2,18,5);ctx.fillStyle='#263e38';ctx.fillRect(-7,10,5,9);ctx.fillRect(3,10,5,9);ctx.restore()}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function update(dt){if(!started||won)return;let vx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),vy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0),l=Math.hypot(vx,vy)||1,speed=(keys.shift?2.2:1.35)*dt*.06;if(l)player.dir=Math.atan2(vy,vx);player.x+=vx/l*speed;player.y+=vy/l*speed;player.x=Math.max(-380,Math.min(380,player.x));player.y=Math.max(-180,Math.min(180,player.y));let prompt=document.getElementById('prompt'),near=null;relics.forEach(r=>{if(!r.got&&dist(player,r)<34)near={r}});if(!won&&relics.every(r=>r.got)&&dist(player,{x:5,y:-150})<42)near={star:true};if(near){prompt.classList.add('show');promptText.textContent=near.star?'Place the star':'Search for '+near.r.name}else prompt.classList.remove('show')}
addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='e'||!started||won)return;let found=relics.find(r=>!r.got&&dist(player,r)<34);if(found){found.got=true;updateInventory();showMessage('RELIC FOUND',found.name);shake=8}else if(relics.every(r=>r.got)&&dist(player,{x:5,y:-150})<42){won=true;document.getElementById('won').classList.add('show')}});
function updateInventory(){document.getElementById('slot1').textContent='◆ '+relics.filter(r=>r.type===0&&r.got).length;document.getElementById('slot2').textContent='✦ '+relics.filter(r=>r.type===1&&r.got).length;document.getElementById('slot3').textContent='⚓ '+relics.filter(r=>r.type===2&&r.got).length;let n=relics.filter(r=>r.got).length;document.getElementById('objective').textContent=n===3?'Return to the shrine':`Find the lost relics · ${n}/3`}
let msgTimer;function showMessage(a,b){let m=document.getElementById('message');m.querySelector('strong').textContent=a;m.querySelector('span').textContent=b;m.classList.add('show');clearTimeout(msgTimer);msgTimer=setTimeout(()=>m.classList.remove('show'),2200)}
document.getElementById('play').onclick=()=>{started=true;document.getElementById('start').classList.add('hidden');showMessage('THE ISLAND IS QUIET','Follow the fireflies. Find the three relics.')};
document.getElementById('again').onclick=()=>location.reload();
function loop(now){let dt=Math.min(now-last,32);last=now;t=now;update(dt);render();requestAnimationFrame(loop)}requestAnimationFrame(loop);
