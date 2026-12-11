const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const W=canvas.width,H=canvas.height,world={w:1600,h:900};
const ui={time:document.getElementById('timeText'),ess:document.getElementById('essenceText'),seed:document.getElementById('seedText'),bar:document.getElementById('questBar'),quest:document.getElementById('questText'),toast:document.getElementById('toast'),start:document.getElementById('start'),win:document.getElementById('win')};
let running=false,won=false,keys={},camera={x:0,y:0},elapsed=0,toastTimer=0;
const player={x:800,y:610,r:13,angle:0,step:0,dash:0,seeds:3,essence:0};
const wisps=[{x:520,y:250},{x:1180,y:220},{x:1380,y:520},{x:1060,y:690},{x:700,y:760},{x:300,y:650},{x:220,y:390},{x:820,y:180},{x:1420,y:760},{x:920,y:450},{x:470,y:510},{x:1250,y:380}].map((p,i)=>({...p,t:i*.7,got:false}));
const pads=[{x:650,y:380,grown:false},{x:970,y:330,grown:false},{x:1110,y:590,grown:false},{x:760,y:690,grown:false},{x:430,y:230,grown:false}];
const shrine={x:800,y:350,r:38};
const trees=[];for(let i=0;i<75;i++){let x=(i*137+83)%world.w,y=(i*251+47)%world.h;if(Math.hypot(x-player.x,y-player.y)<90||Math.hypot(x-shrine.x,y-shrine.y)<130||(x>750&&x<1100&&y>500&&y<700))continue;trees.push({x,y,s:.65+(i%5)*.09,c:i%3})}
const flowers=[];for(let i=0;i<130;i++)flowers.push({x:(i*83+29)%world.w,y:(i*173+61)%world.h,c:i%5,s:.5+(i%3)*.15});
function rnd(n){return Math.sin(n*91.7)*43758.5453%1}
function showToast(s){ui.toast.textContent=s;ui.toast.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.className='',1400)}
function resize(){/* fixed logical canvas */}
addEventListener('resize',resize);
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.key.toLower=='e')act()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.getElementById('play').onclick=()=>{ui.start.style.opacity='0';setTimeout(()=>ui.start.style.display='none',700);running=true;showToast('The valley is listening');};
document.getElementById('again').onclick=()=>location.reload();
document.querySelectorAll('#mobile button[data-key]').forEach(b=>{b.addEventListener('pointerdown',()=>keys[b.dataset.key]=true);b.addEventListener('pointerup',()=>keys[b.dataset.key]=false);b.addEventListener('pointerleave',()=>keys[b.dataset.key]=false)});
document.getElementById('mobileAction').onclick=act;
function act(){if(!running||won)return;let near=Infinity,pad=null;pads.forEach(p=>{if(!p.grown){let d=Math.hypot(p.x-player.x,p.y-player.y);if(d<near&&d<42){near=d;pad=p}}});if(pad&&player.seeds>0){pad.grown=true;player.seeds--;ui.seed.textContent=player.seeds;showToast('A silver seed blooms');}else if(!pad)showToast(player.seeds?'Find a glowing planting circle':'Your seed pouch is empty')}
function update(dt){if(!running)return;elapsed+=dt;let dx=(keys.d||keys.arrowright||keys.right?1:0)-(keys.a||keys.arrowleft||keys.left?1:0),dy=(keys.s||keys.arrowdown||keys.down?1:0)-(keys.w||keys.arrowup||keys.up?1:0);if(dx||dy){let l=Math.hypot(dx,dy);dx/=l;dy/=l;player.angle=Math.atan2(dy,dx);let sp=(keys.shift||keys[' '])?210:125;if(player.dash>0)sp=260;player.x+=dx*sp*dt;player.y+=dy*sp*dt;player.step+=dt*sp*.08;player.x=Math.max(35,Math.min(world.w-35,player.x));player.y=Math.max(35,Math.min(world.h-35,player.y))}
 camera.x+=(player.x-W/2-camera.x)*.07;camera.y+=(player.y-H/2-camera.y)*.07;camera.x=Math.max(0,Math.min(world.w-W,camera.x));camera.y=Math.max(0,Math.min(world.h-H,camera.y));
 wisps.forEach(w=>{if(!w.got&&Math.hypot(w.x-player.x,w.y-player.y)<27){w.got=true;player.essence++;ui.ess.textContent=player.essence+' / 12';ui.bar.style.width=(player.essence/12*100)+'%';showToast('Moonlit wisp gathered');}});
 let phase=Math.floor((elapsed%80)/20);let names=['Dawn','Morning','Gloaming','Night'];ui.time.textContent='Day 1 · '+names[phase];
 let grown=pads.filter(p=>p.grown).length;if(player.essence>=12&&grown>=3&&!won){won=true;setTimeout(()=>{document.getElementById('winText').innerHTML=player.essence+' wisps gathered · '+grown+' seeds planted';ui.win.style.display='grid'},500)}}
function drawGround(){ctx.fillStyle='#35604a';ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(-camera.x,-camera.y);
 // meadow texture
 ctx.fillStyle='#3d7055';ctx.fillRect(0,0,world.w,world.h);
 ctx.fillStyle='#477a5d';for(let x=0;x<world.w;x+=70)for(let y=0;y<world.h;y+=70)if((x/70+y/70)%3===0)ctx.fillRect(x+10,y+10,3,3);
 // winding river
 ctx.beginPath();ctx.moveTo(-50,390);ctx.bezierCurveTo(350,270,420,520,720,430);ctx.bezierCurveTo(980,350,1190,520,1650,390);ctx.lineTo(1650,470);ctx.bezierCurveTo(1190,600,980,430,720,510);ctx.bezierCurveTo(420,600,350,350,-50,470);ctx.closePath();ctx.fillStyle='#315c61';ctx.fill();ctx.strokeStyle='#77a79a';ctx.lineWidth=10;ctx.stroke();
 // paths
 ctx.strokeStyle='#9a9569';ctx.globalAlpha=.42;ctx.lineWidth=48;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(800,900);ctx.bezierCurveTo(760,700,820,560,800,350);ctx.bezierCurveTo(790,250,580,180,450,0);ctx.stroke();ctx.globalAlpha=1;
 pads.forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,29,0,7);ctx.fillStyle=p.grown?'#79b57a':'#d3bd70';ctx.globalAlpha=p.grown?.3:.18;ctx.fill();ctx.globalAlpha=1;ctx.setLineDash([5,7]);ctx.strokeStyle='#f1df91';ctx.stroke();ctx.setLineDash([])});
 // shrine
 ctx.save();ctx.translate(shrine.x,shrine.y);ctx.fillStyle='rgba(195,222,183,.12)';ctx.beginPath();ctx.arc(0,0,75+Math.sin(elapsed*2)*5,0,7);ctx.fill();for(let i=0;i<4;i++){let a=i*Math.PI/2;ctx.save();ctx.rotate(a);ctx.fillStyle='#b6b999';ctx.fillRect(-8,-65,16,30);ctx.fillStyle='#d9d6aa';ctx.beginPath();ctx.moveTo(-14,-65);ctx.lineTo(0,-78);ctx.lineTo(14,-65);ctx.closePath();ctx.fill();ctx.restore()}ctx.fillStyle='#d7b95e';ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(8,-5);ctx.lineTo(0,12);ctx.lineTo(-8,-5);ctx.closePath();ctx.fill();ctx.restore();
 // flowers
 flowers.forEach(f=>{ctx.fillStyle=['#ddc4a5','#d7d1a0','#9bc1a2','#e0a7a1','#aebcd7'][f.c];ctx.beginPath();ctx.arc(f.x,f.y,f.s*2,0,7);ctx.fill();ctx.fillStyle='#f2dfa0';ctx.beginPath();ctx.arc(f.x,f.y,1.2,0,7);ctx.fill()});
 // trees sorted roughly
 trees.sort((a,b)=>a.y-b.y);trees.forEach(t=>drawTree(t));
 pads.forEach(p=>{if(p.grown){ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#7fae70';ctx.beginPath();ctx.moveTo(0,-22);ctx.quadraticCurveTo(18,-4,0,18);ctx.quadraticCurveTo(-18,-4,0,-22);ctx.fill();ctx.strokeStyle='#b6cf91';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,15);ctx.quadraticCurveTo(-3,-5,0,-20);ctx.stroke();ctx.restore()}});
 wisps.forEach(w=>{if(!w.got){let y=w.y+Math.sin(elapsed*2+w.t)*5;ctx.save();ctx.translate(w.x,y);ctx.globalAlpha=.85;ctx.fillStyle='#b8f2d7';ctx.shadowColor='#aaf0d6';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(0,0,6,0,7);ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(0,0,18+Math.sin(elapsed*3)*3,0,7);ctx.fill();ctx.restore()}});
 drawPlayer();ctx.restore();}
function drawTree(t){ctx.save();ctx.translate(t.x,t.y);ctx.fillStyle='rgba(10,32,25,.22)';ctx.beginPath();ctx.ellipse(8,17,25*t.s,9*t.s,0,0,7);ctx.fill();ctx.fillStyle='#69583d';ctx.fillRect(-4*t.s,-6*t.s,8*t.s,25*t.s);ctx.fillStyle=t.c?'#426c43':'#4d7850';ctx.beginPath();ctx.arc(0,-10*t.s,25*t.s,0,7);ctx.fill();ctx.fillStyle=t.c?'#5b8653':'#668b58';ctx.beginPath();ctx.arc(-10*t.s,-18*t.s,16*t.s,0,7);ctx.arc(12*t.s,-15*t.s,15*t.s,0,7);ctx.fill();ctx.restore()}
function drawPlayer(){ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);ctx.fillStyle='rgba(9,29,23,.28)';ctx.beginPath();ctx.ellipse(-2,12,16,7,0,0,7);ctx.fill();ctx.fillStyle='#d7c99a';ctx.beginPath();ctx.moveTo(-9,-2);ctx.lineTo(-12,12);ctx.lineTo(11,12);ctx.lineTo(8,-2);ctx.closePath();ctx.fill();ctx.fillStyle='#a7b36f';ctx.fillRect(-8,8,16,5);ctx.fillStyle='#f0ddbd';ctx.beginPath();ctx.arc(0,-8,8,0,7);ctx.fill();ctx.fillStyle='#4a382c';ctx.beginPath();ctx.arc(0,-10,8,Math.PI,0);ctx.lineTo(8,-7);ctx.quadraticCurveTo(0,-14,-8,-7);ctx.fill();ctx.fillStyle='#e2bd80';ctx.beginPath();ctx.moveTo(-9,-13);ctx.quadraticCurveTo(0,-25,10,-13);ctx.closePath();ctx.fill();ctx.restore()}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);drawGround();requestAnimationFrame(loop)}let last=0;requestAnimationFrame(loop);