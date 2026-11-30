const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,DPR=1,started=false,paused=false,gameOver=false;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' ')e.preventDefault();if(e.key.toLowerCase()==='q'&&!e.repeat)useEMP();if(e.key==='Escape')paused=!paused});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
const player={x:120,y:520,r:10,angle:0,dx:0,dy:0,noise:0,dashes:0,emp:2,hidden:false,hasData:false};
const walls=[
 {x:0,y:0,w:1600,h:35},{x:0,y:665,w:1600,h:35},{x:0,y:0,w:35,h:700},{x:1565,y:0,w:35,h:700},
 {x:180,y:35,w:18,h:155},{x:180,y:270,w:18,h:395},{x:350,y:35,w:18,h:250},{x:350,y:365,w:18,h:300},
 {x:550,y:35,w:18,h:145},{x:550,y:260,w:18,h:405},{x:760,y:35,w:18,h:330},{x:760,y:445,w:18,h:220},
 {x:930,y:35,w:18,h:160},{x:930,y:275,w:18,h:390},{x:1120,y:35,w:18,h:260},{x:1120,y:375,w:18,h:290},
 {x:1320,y:35,w:18,h:185},{x:1320,y:300,w:18,h:365},
 {x:198,y:190,w:152,h:18},{x:368,y:250,w:182,h:18},{x:568,y:145,w:192,h:18},{x:778,y:330,w:152,h:18},
 {x:948,y:160,w:172,h:18},{x:1138,y:260,w:182,h:18},{x:1338,y:185,w:227,h:18}
];
const zones=[{x:250,y:110,w:180,h:80},{x:400,y:390,w:150,h:145},{x:620,y:200,w:100,h:120},{x:980,y:350,w:120,h:110},{x:1370,y:420,w:170,h:170}];
const objects=[{x:520,y:590,type:'terminal',used:false},{x:1180,y:100,type:'camera',angle:2.2,disabled:false},{x:1450,y:520,type:'data',used:false},{x:85,y:600,type:'extract',used:false}];
const guards=[{x:330,y:330,px:330,py:330,range:180,angle:0,patrol:[[330,330],[330,600],[500,600],[500,330]],i:0,speed:.75,alert:0,disabled:0},{x:690,y:400,px:690,py:400,range:190,angle:0,patrol:[[690,400],[690,620],[890,620],[890,400]],i:0,speed:.8,alert:0,disabled:0},{x:1040,y:220,px:1040,py:220,range:175,angle:0,patrol:[[1040,220],[1040,600],[1280,600],[1280,220]],i:0,speed:.85,alert:0,disabled:0},{x:1400,y:300,px:1400,py:300,range:180,angle:0,patrol:[[1400,300],[1400,220],[1500,220],[1500,300]],i:0,speed:.7,alert:0,disabled:0}];
const particles=[];
function lineRect(a,b,r=0){return walls.some(w=>lineRectHit(a.x,a.y,b.x,b.y,w))}
function lineRectHit(x1,y1,x2,y2,r){let steps=Math.ceil(Math.hypot(x2-x1,y2-y1)/12);for(let i=0;i<=steps;i++){let t=i/steps,x=x1+(x2-x1)*t,y=y1+(y2-y1)*t;if(x>r.x&&x<r.x+r.w&&y>r.y&&y<r.y+r.h)return true}return false}
function blocked(x,y,r=10){return walls.some(w=>x+r>w.x&&x-r<w.x+w.w&&y+r>w.y&&y-r<w.y+w.h)}
function moveEntity(o,dx,dy){if(!blocked(o.x+dx,o.y, o.r||7))o.x+=dx;if(!blocked(o.x,o.y+dy,o.r||7))o.y+=dy}
function useEMP(){if(!started||paused||gameOver||player.emp<=0)return;player.emp--;guards.forEach(g=>g.disabled=420);objects[1].disabled=true;setTimeout(()=>objects[1].disabled=false,7000);for(let i=0;i<40;i++)particles.push({x:player.x,y:player.y,vx:(Math.random()-0.5)*4,vy:(Math.random()-.5)*4,t:50,c:'#d4ef58'})}
document.getElementById('startBtn').onclick=()=>{document.getElementById('mission').classList.remove('visible');started=true};document.getElementById('restartBtn').onclick=()=>location.reload();document.getElementById('pauseBtn').onclick=()=>paused=!paused;
let camera={x:0,y:0};
function worldToScreen(x,y){return{x:x-camera.x,y:y-camera.y}}
function draw(){ctx.fillStyle='#0b1412';ctx.fillRect(0,0,W,H);camera.x=Math.max(0,Math.min(1600-W,player.x-W/2));camera.y=Math.max(0,Math.min(700-H,player.y-H/2));ctx.save();ctx.translate(-camera.x,-camera.y);
 ctx.strokeStyle='#182520';ctx.lineWidth=1;for(let x=0;x<1600;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,700);ctx.stroke()}for(let y=0;y<700;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1600,y);ctx.stroke()}
 zones.forEach(z=>{ctx.fillStyle='rgba(42,61,55,.22)';ctx.fillRect(z.x,z.y,z.w,z.h)});
 walls.forEach(w=>{ctx.fillStyle='#26332f';ctx.fillRect(w.x,w.y,w.w,w.h);ctx.fillStyle='#35443f';ctx.fillRect(w.x,w.y,w.w,3)});
 objects.forEach(o=>{if(o.type==='terminal'){ctx.fillStyle=o.used?'#d4ef58':'#64736e';ctx.fillRect(o.x-10,o.y-15,20,30);ctx.fillStyle='#0b1412';ctx.fillRect(o.x-6,o.y-9,12,7)}if(o.type==='data'){ctx.strokeStyle=o.used?'#d4ef58':'#71817b';ctx.lineWidth=2;ctx.strokeRect(o.x-13,o.y-13,26,26);ctx.fillStyle=o.used?'#d4ef58':'#2a3834';ctx.fillRect(o.x-8,o.y-8,16,16)}if(o.type==='extract'){ctx.strokeStyle='#d4ef58';ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.strokeRect(o.x-28,o.y-28,56,56);ctx.setLineDash([])}if(o.type==='camera'){ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.angle);ctx.fillStyle=o.disabled?'#33403c':'#d4ef58';ctx.beginPath();ctx.moveTo(-8,-6);ctx.lineTo(12,0);ctx.lineTo(-8,6);ctx.closePath();ctx.fill();ctx.restore();}});
 guards.forEach(g=>{if(g.disabled<=0){ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.angle);ctx.fillStyle=g.alert>0?'rgba(238,100,76,.16)': 'rgba(212,239,88,.09)';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,g.range,-.42,.42);ctx.closePath();ctx.fill();ctx.restore()}ctx.fillStyle=g.disabled>0?'#53615d':(g.alert>0?'#e76d53':'#d4ef58');ctx.beginPath();ctx.arc(g.x,g.y,7,0,7);ctx.fill();ctx.fillStyle='#0b1412';ctx.beginPath();ctx.arc(g.x,g.y,3,0,7);ctx.fill()});
 ctx.fillStyle='#d4ef58';ctx.beginPath();ctx.arc(player.x,player.y,player.r,0,7);ctx.fill();ctx.fillStyle='#eaff9c';ctx.beginPath();ctx.arc(player.x,player.y,3,0,7);ctx.fill();ctx.strokeStyle='rgba(212,239,88,.25)';ctx.beginPath();ctx.arc(player.x,player.y,18,0,7);ctx.stroke();
 particles.forEach(p=>{ctx.fillStyle=p.c;ctx.globalAlpha=Math.min(1,p.t/20);ctx.fillRect(p.x,p.y,2,2);ctx.globalAlpha=1});ctx.restore();
 // darkness overlay
 ctx.fillStyle='rgba(3,8,7,.18)';ctx.fillRect(0,0,W,H);
 requestAnimationFrame(update);}
function update(){if(started&&!paused&&!gameOver){let dx=(keys.d?1:0)-(keys.a?1:0),dy=(keys.s?1:0)-(keys.w?1:0),len=Math.hypot(dx,dy);if(len){dx/=len;dy/=len;player.angle=Math.atan2(dy,dx);let dash=keys.shift?2.5:1;moveEntity(player,dx*dash,dy*dash);player.noise=dash>1?70:18}else player.noise*=.9;if(keys[' ']){player.noise=35}}else player.noise*=.9;
 if(started&&!paused&&!gameOver){guards.forEach(g=>{if(g.disabled>0){g.disabled--;return}let tx=g.patrol[g.i][0]-g.x,ty=g.patrol[g.i][1]-g.y;if(Math.hypot(tx,ty)<4)g.i=(g.i+1)%g.patrol.length;else{let a=Math.atan2(ty,tx);g.angle=a;moveEntity(g,Math.cos(a)*g.speed,Math.sin(a)*g.speed)}let d=Math.hypot(player.x-g.x,player.y-g.y),ang=Math.atan2(player.y-g.y,player.x-g.x),diff=Math.abs(((ang-g.angle+Math.PI*3)%(Math.PI*2))-Math.PI);if(d<g.range&&diff<.48&&!lineRect({x:g.x,y:g.y},{x:player.x,y:player.y}))g.alert=Math.min(100,g.alert+1.2);else g.alert=Math.max(0,g.alert-.8);if(g.alert>=100)end(false)});
 objects.forEach(o=>{if(Math.hypot(player.x-o.x,player.y-o.y)<30){let prompt=document.getElementById('prompt');if(o.type==='data'&&!o.used){prompt.textContent='[ E ] SECURE DATA';prompt.style.display='block';if(keys.e){o.used=true;player.hasData=true;document.getElementById('objective').textContent='RETURN TO EXTRACTION'}}else if(o.type==='extract'&&player.hasData){end(true)}else prompt.style.display='none'}else if(!objects.some(a=>Math.hypot(player.x-a.x,player.y-a.y)<30))document.getElementById('prompt').style.display='none'});
 particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.t--});for(let i=particles.length-1;i>=0;i--)if(particles[i].t<=0)particles.splice(i,1)}
 document.getElementById('noise').style.width=player.noise+'%';document.getElementById('emp').textContent=player.emp;draw()}
function end(win){gameOver=true;let c=document.getElementById('complete');document.getElementById('endTitle').innerHTML=win?'PROTOCOL<br><em>COMPLETE</em>':'CONTACT<br><em>LOST</em>';document.getElementById('endText').textContent=win?'The asset is secure. Ghost signal terminated cleanly.':'You were detected. The blacksite has sealed its perimeter.';c.classList.add('visible')}
// mobile
let stick=false,sx=0,sy=0;const stickEl=document.getElementById('stick');stickEl.addEventListener('touchstart',e=>{stick=true;let t=e.touches[0],r=stickEl.getBoundingClientRect();sx=r.left+r.width/2;sy=r.top+r.height/2},{passive:true});addEventListener('touchmove',e=>{if(!stick)return;let t=e.touches[0],dx=t.clientX-sx,dy=t.clientY-sy,len=Math.hypot(dx,dy)||1;keys.d=dx>18;keys.a=dx<-18;keys.s=dy>18;keys.w=dy<-18;stickEl.querySelector('i').style.transform=`translate(${dx/len*Math.min(25,len)}px,${dy/len*Math.min(25,len)}px)`},{passive:false});addEventListener('touchend',()=>{stick=false;Object.assign(keys,{w:false,a:false,s:false,d:false});stickEl.querySelector('i').style.transform='' });document.getElementById('dashBtn').ontouchstart=()=>keys.shift=true;document.getElementById('dashBtn').ontouchend=()=>keys.shift=false;document.getElementById('empBtn').ontouchstart=useEMP;
update();