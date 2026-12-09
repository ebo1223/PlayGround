const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const W=960,H=640,C=64;
const map=[
'111111111111111',
'100000111000001',
'101110101011101',
'101010001010101',
'101011111010101',
'100010000010001',
'111010111011101',
'100010100000001',
'101110101110001',
'111111111111111'];
const relicDefs=[{x:3,y:1},{x:11,y:5},{x:7,y:8}];
let relics,enemies,traps,player,keys,started=false,won=false,inv=0,dash=0,last=0,startTime=0;
function reset(){
 relics=relicDefs.map(r=>({...r,taken:false,pulse:Math.random()*6}));
 traps=[[5,1],[7,3],[9,4],[3,5],[12,7],[5,8],[9,8],[2,3],[10,1]];
 enemies=[{x:5,y:2,ax:'y',r:1,min:1,max:3,dir:1},{x:9,y:3,ax:'x',r:1,min:8,max:11,dir:-1},{x:12,y:5,ax:'y',r:1,min:4,max:7,dir:1},{x:7,y:7,ax:'x',r:1,min:6,max:10,dir:-1}];
 player={x:1.5*C,y:1.5*C,health:3,trail:[]};keys={};inv=0;dash=0;won=false;startTime=performance.now();updateStats();
}
function solid(px,py){let x=Math.floor(px/C),y=Math.floor(py/C);return y<0||y>=map.length||x<0||x>=map[0].length||map[y][x]=='1'}
function moveEntity(e,dx,dy){const r=13;if(!solid(e.x+dx+(dx>0?r:-r),e.y+(dy>0?r:-r))&&!solid(e.x+dx+(dx>0?r:-r),e.y+(dy<0?-r:r)))e.x+=dx;if(!solid(e.x+(dx>0?r:-r),e.y+dy+(dy>0?r:-r))&&!solid(e.x+(dx<0?-r:r),e.y+dy+(dy>0?r:-r)))e.y+=dy}
function updateStats(){document.getElementById('relicCount').textContent=relics.filter(r=>r.taken).length+' / 3';document.getElementById('healthPips').textContent='◆ '.repeat(player.health).trim()||'—'}
function showMessage(t){const m=document.getElementById('message');m.textContent=t;m.classList.add('show');clearTimeout(showMessage.t);showMessage.t=setTimeout(()=>m.classList.remove('show'),1800)}
function rectWall(x,y){ctx.fillStyle='#18251f';ctx.fillRect(x*C,y*C,C,C);ctx.fillStyle='#20342a';ctx.fillRect(x*C+3,y*C+3,C-6,C-6);ctx.strokeStyle='#314338';ctx.lineWidth=1;ctx.strokeRect(x*C+8,y*C+8,C-16,C-16);ctx.fillStyle='#111914';ctx.fillRect(x*C+5,y*C+5,C-10,5)}
function drawFloor(x,y){ctx.fillStyle=(x+y)%2?'#182019':'#1a231b';ctx.fillRect(x*C,y*C,C,C);ctx.strokeStyle='rgba(130,145,112,.055)';ctx.strokeRect(x*C+.5,y*C+.5,C-1,C-1);if((x*7+y*3)%11===0){ctx.fillStyle='rgba(161,145,99,.12)';ctx.beginPath();ctx.arc(x*C+18,y*C+43,8,0,7);ctx.fill()}}
function draw(){ctx.clearRect(0,0,W,H);ctx.fillStyle='#0d1511';ctx.fillRect(0,0,W,H);
 for(let y=0;y<10;y++)for(let x=0;x<15;x++)map[y][x]=='1'?rectWall(x,y):drawFloor(x,y);
 // gate
 let gx=13,gy=8;ctx.save();ctx.translate(gx*C+32,gy*C+32);ctx.fillStyle='#101713';ctx.fillRect(-24,-28,48,56);ctx.strokeStyle=relics.every(r=>r.taken)?'#dfbd70':'#526052';ctx.lineWidth=4;ctx.strokeRect(-24,-28,48,56);ctx.beginPath();ctx.moveTo(-24,-28);ctx.lineTo(24,28);ctx.moveTo(24,-28);ctx.lineTo(-24,28);ctx.stroke();ctx.restore();
 traps.forEach(([tx,ty])=>{let cx=tx*C+32,cy=ty*C+32;ctx.fillStyle='rgba(5,8,6,.7)';ctx.beginPath();ctx.arc(cx,cy,20,0,7);ctx.fill();ctx.strokeStyle='#725d3c';ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(cx-13+i*13,cy+13);ctx.lineTo(cx-8+i*13,cy-11);ctx.lineTo(cx-3+i*13,cy+13);ctx.stroke()}});
 relics.forEach(r=>{if(r.taken)return;let cx=r.x*C+32,cy=r.y*C+32,rp=8+Math.sin(r.pulse)*2;r.pulse+=.04;ctx.save();ctx.translate(cx,cy);ctx.rotate(.2);ctx.shadowBlur=18;ctx.shadowColor='#f1cb76';ctx.fillStyle='#d0aa5d';ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(12,-5);ctx.lineTo(8,13);ctx.lineTo(-8,13);ctx.lineTo(-12,-5);ctx.closePath();ctx.fill();ctx.rotate(-.4);ctx.strokeStyle='#fff1bd';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-5,-9);ctx.lineTo(5,7);ctx.stroke();ctx.restore()});
 enemies.forEach(e=>{let ex=e.x*C+32,ey=e.y*C+32;ctx.fillStyle='#252f27';ctx.beginPath();ctx.arc(ex,ey,15,0,7);ctx.fill();ctx.fillStyle='#ad6a43';ctx.beginPath();ctx.arc(ex,ey,7,0,7);ctx.fill();ctx.strokeStyle='#d0a05b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(ex-11,ey);ctx.lineTo(ex+11,ey);ctx.moveTo(ex,ey-11);ctx.lineTo(ex,ey+11);ctx.stroke()});
 // player trail
 player.trail.forEach((p,i)=>{ctx.globalAlpha=i/player.trail.length*.12;ctx.fillStyle='#dec48a';ctx.beginPath();ctx.arc(p.x,p.y,12,0,7);ctx.fill()});ctx.globalAlpha=1;
 ctx.save();ctx.translate(player.x,player.y);ctx.rotate(Math.PI/4);ctx.fillStyle='#cbbd8b';ctx.fillRect(-10,-10,20,20);ctx.fillStyle='#66826c';ctx.fillRect(-6,-6,12,12);ctx.restore();
 // vignette and torch
 ctx.save();ctx.globalCompositeOperation='multiply';let grad=ctx.createRadialGradient(player.x,player.y,70,player.x,player.y,300);grad.addColorStop(0,'rgba(255,255,255,.2)');grad.addColorStop(.55,'rgba(90,100,85,.65)');grad.addColorStop(1,'rgba(15,20,17,1)');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);ctx.restore();
}
function update(dt){if(!started||won)return;
 let dx=0,dy=0;if(keys.ArrowLeft||keys.a)dx--;if(keys.ArrowRight||keys.d)dx++;if(keys.ArrowUp||keys.w)dy--;if(keys.ArrowDown||keys.s)dy++;
 if(dx||dy){let l=Math.hypot(dx,dy);dx/=l;dy/=l;let speed=dash>0?260:145;moveEntity(player,dx*speed*dt,dy*speed*dt);if(Math.random()<.3)player.trail.push({x:player.x,y:player.y});if(player.trail.length>8)player.trail.shift()}else player.trail=[];
 dash=Math.max(0,dash-dt);
 enemies.forEach(e=>{if(e.ax=='x'){e.x+=e.dir*.8*dt;if(e.x<=e.min||e.x>=e.max)e.dir*= -1}else{e.y+=e.dir*.8*dt;if(e.y<=e.min||e.y>=e.max)e.dir*= -1}if(Math.hypot(player.x-e.x*C-32,player.y-e.y*C-32)<28&&inv<=0)hurt(e)});
 relics.forEach(r=>{if(!r.taken&&Math.hypot(player.x-(r.x*C+32),player.y-(r.y*C+32))<30){r.taken=true;updateStats();showMessage('SUN RELIC RECOVERED');}});
 if(Math.hypot(player.x-(13*C+32),player.y-(8*C+32))<38){if(relics.every(r=>r.taken)){won=true;document.getElementById('winTime').textContent='Escaped in '+Math.floor((performance.now()-startTime)/1000)+' seconds';document.getElementById('win').classList.remove('hidden')}else showMessage('THE GATE NEEDS THREE RELICS')}
 traps.forEach(([tx,ty])=>{if(Math.floor(player.x/C)==tx&&Math.floor(player.y/C)==ty&&inv<=0)hurt()});inv=Math.max(0,inv-dt)
}
function hurt(){player.health--;updateStats();inv=1.5;player.x=1.5*C;player.y=1.5*C;showMessage('THE TEMPLE HURTS YOU');if(player.health<=0){player.health=3;updateStats();showMessage('THE RELICS CALL YOU BACK')}}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}reset();requestAnimationFrame(loop);
window.addEventListener('keydown',e=>{keys[e.key.toLower?.()||e.key]=true;if(e.code=='Space'){keys.Space=true;dash=.18;if(player&&started)showMessage('TEMPLE DASH')}});window.addEventListener('keyup',e=>keys[e.key.toLower?.()||e.key]=false);
document.getElementById('startBtn').onclick=()=>{document.getElementById('overlay').classList.add('hidden');started=true;reset();showMessage('FIND THE THREE SUN RELICS')};document.getElementById('againBtn').onclick=()=>{document.getElementById('win').classList.add('hidden');started=true;reset();showMessage('THE SHRINE AWAKENS AGAIN')};
document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();const d=b.dataset.dir;keys[d=='left'?'ArrowLeft':d=='right'?'ArrowRight':d=='up'?'ArrowUp':'ArrowDown']=true}));document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('pointerup',()=>{const d=b.dataset.dir;keys[d=='left'?'ArrowLeft':d=='right'?'ArrowRight':d=='up'?'ArrowUp':'ArrowDown']=false}));
