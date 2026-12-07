const canvas=document.getElementById('map'),ctx=canvas.getContext('2d');
const mini=document.getElementById('mini'),mctx=mini.getContext('2d');
const W=1600,H=900;
let selected=null,mode='move',paused=false,ended=false,blueScore=500,redScore=500,actionPoints=300;

const types={
 infantry:{name:'Rifle Squad',hp:100,speed:82,range:150,damage:16,cooldown:1.0,icon:'♟',cost:120},
 tank:{name:'Sherman M4',hp:260,speed:58,range:210,damage:34,cooldown:1.8,icon:'▰',cost:220},
 at:{name:'M1 Anti-Tank',hp:80,speed:44,range:240,damage:42,cooldown:2.1,icon:'⌖',cost:160},
 artillery:{name:'105mm Battery',hp:70,speed:32,range:330,damage:48,cooldown:3.2,icon:'✣',cost:280}
};
const objectives=[{x:800,y:430,r:48,name:'Sainte-Marie',owner:'neutral',color:'#aaa'},{x:530,y:260,r:42,name:'Hill 114',owner:'neutral',color:'#aaa'},{x:1060,y:570,r:42,name:'Crossroads',owner:'neutral',color:'#aaa'}];
const units=[];
function unit(team,type,x,y){const t=types[type];units.push({team,type,x,y,hp:t.hp,maxHp:t.hp,speed:t.speed,range:t.range,damage:t.damage,cooldown:t.cooldown,fire:0,target:null,hold:false,selected:false,r:type==='tank'?16:12,heading:team==='blue'?-0.2:Math.PI+0.2})}
[['blue','tank',250,330],['blue','tank',330,400],['blue','infantry',310,250],['blue','infantry',230,480],['blue','at',410,520],['blue','artillery',180,360],['red','tank',1300,520],['red','tank',1370,420],['red','infantry',1280,650],['red','infantry',1400,300],['red','at',1160,350],['red','artillery',1450,560]].forEach(a=>unit(...a));

const terrain=[{x:0,y:590,w:520,h:310},{x:1120,y:0,w:480,h:260},{x:690,y:650,w:340,h:250},{x:900,y:100,w:210,h:170}];
function seededRandom(n){return (Math.sin(n*12.9898)*43758.5453)%1}

function drawTerrain(){
 ctx.fillStyle='#747b58';ctx.fillRect(0,62,W,H-62);
 ctx.globalAlpha=.16;for(let y=70;y<H;y+=28){ctx.fillStyle=y%56?'#92936b':'#60694e';ctx.fillRect(0,y,W,14)}ctx.globalAlpha=1;
 ctx.fillStyle='#65704d';terrain.forEach(p=>ctx.fillRect(p.x,p.y,p.w,p.h));
 // roads
 ctx.lineCap='round';ctx.strokeStyle='#7d7359';ctx.lineWidth=58;ctx.beginPath();ctx.moveTo(-20,700);ctx.bezierCurveTo(300,620,520,560,800,430);ctx.bezierCurveTo(1030,330,1190,260,1620,180);ctx.stroke();
 ctx.strokeStyle='#aaa07d';ctx.lineWidth=6;ctx.setLineDash([12,18]);ctx.beginPath();ctx.moveTo(-20,700);ctx.bezierCurveTo(300,620,520,560,800,430);ctx.bezierCurveTo(1030,330,1190,260,1620,180);ctx.stroke();ctx.setLineDash([]);
 // river
 ctx.strokeStyle='#536f70';ctx.lineWidth=40;ctx.beginPath();ctx.moveTo(1000,-20);ctx.bezierCurveTo(920,180,1040,300,980,470);ctx.bezierCurveTo(920,650,1000,790,930,920);ctx.stroke();
 ctx.strokeStyle='#82908a';ctx.lineWidth=3;ctx.stroke();
 // bridge
 ctx.fillStyle='#77705a';ctx.fillRect(928,400,70,62);ctx.fillStyle='#9e9471';ctx.fillRect(934,407,58,48);
 // fields
 ctx.strokeStyle='#a3a06a66';ctx.lineWidth=3;for(let i=0;i<18;i++){ctx.beginPath();ctx.moveTo(40+i*38,650);ctx.lineTo(300+i*38,870);ctx.stroke()}
 // hedgerows and trees
 for(let i=0;i<90;i++){let x=Math.abs(seededRandom(i)*1600)|0,y=80+(Math.abs(seededRandom(i+500)*820)|0);if(x>910&&x<1020&&y>380&&y<470)continue;if(i%11===0){drawHouse(x,y)}else if(i%3===0){drawTree(x,y)}}
 // objectives
 objectives.forEach(o=>{ctx.beginPath();ctx.arc(o.x,o.y,o.r,0,Math.PI*2);ctx.fillStyle=o.owner==='blue'?'#6da0ba88':o.owner==='red'?'#b66a5588':'#dad2a088';ctx.fill();ctx.strokeStyle=o.owner==='blue'?'#9bd1e3':o.owner==='red'?'#dc8d78':'#dfd29a';ctx.lineWidth=3;ctx.setLineDash([8,7]);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#171a16';ctx.font='bold 10px Arial';ctx.textAlign='center';ctx.fillText(o.name,o.x,o.y-o.r-8)});
}
function drawTree(x,y){ctx.fillStyle='#4a5538';ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.fill();ctx.fillStyle='#66714b';ctx.beginPath();ctx.arc(x-4,y-5,7,0,7);ctx.fill();ctx.fillStyle='#0002';ctx.beginPath();ctx.arc(x+5,y+8,8,0,7);ctx.fill()}
function drawHouse(x,y){ctx.fillStyle='#625f4e';ctx.fillRect(x-13,y-10,26,20);ctx.fillStyle='#8b805f';ctx.beginPath();ctx.moveTo(x-16,y-10);ctx.lineTo(x,y-20);ctx.lineTo(x+16,y-10);ctx.fill();ctx.fillStyle='#3b3a32';ctx.fillRect(x-4,y+1,8,9)}

function drawUnit(u){ctx.save();ctx.translate(u.x,u.y);ctx.rotate(u.heading||0);let col=u.team==='blue'?'#668fa5':'#a65d4d',dark=u.team==='blue'?'#314d60':'#66382f';ctx.fillStyle='#17171788';ctx.beginPath();ctx.ellipse(3,5,u.r+4,u.r*.65,0,0,7);ctx.fill();ctx.fillStyle=dark;ctx.strokeStyle=col;ctx.lineWidth=2;if(u.type==='tank'){ctx.fillRect(-13,-10,26,20);ctx.fillStyle=col;ctx.fillRect(-7,-7,14,14);ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(24,0);ctx.stroke()}else if(u.type==='at'){ctx.fillStyle=dark;ctx.fillRect(-9,-7,18,14);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(25,0);ctx.stroke()}else if(u.type==='artillery'){ctx.fillStyle=dark;ctx.fillRect(-11,-8,22,16);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(28,0);ctx.stroke()}else{ctx.beginPath();ctx.arc(0,0,10,0,7);ctx.fill();ctx.fillStyle=col;ctx.beginPath();ctx.arc(-3,-3,7,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(20,0);ctx.stroke()}ctx.restore();if(selected===u){ctx.strokeStyle='#e7d793';ctx.lineWidth=2;ctx.beginPath();ctx.arc(u.x,u.y,u.r+7,0,7);ctx.stroke();ctx.fillStyle='#e7d793';ctx.beginPath();ctx.moveTo(u.x,u.y-u.r-9);ctx.lineTo(u.x-4,u.y-u.r-15);ctx.lineTo(u.x+4,u.y-u.r-15);ctx.fill()}if(u.hp<u.maxHp){ctx.fillStyle='#2b1d18';ctx.fillRect(u.x-15,u.y-u.r-17,30,4);ctx.fillStyle=u.team==='blue'?'#75aac2':'#c17361';ctx.fillRect(u.x-15,u.y-u.r-17,30*(u.hp/u.maxHp),4)}}

function update(dt){if(paused||ended)return;for(const u of units){u.fire=Math.max(0,u.fire-dt);if(u.team==='blue'&&u.target&&u.target.hp>0){let d=dist(u,u.target);if(d<=u.range&&u.fire<=0){u.heading=Math.atan2(u.target.y-u.y,u.target.x-u.x);fire(u,u.target);u.fire=u.cooldown}else if(!u.hold&&d>u.range){moveToward(u,u.target.x,u.target.y,dt*.35)}}}
 // enemy AI
 for(const u of units.filter(x=>x.team==='red')){u.fire=Math.max(0,u.fire-dt);let foes=units.filter(v=>v.team==='blue'&&v.hp>0);if(foes.length){let closest=foes.sort((a,b)=>dist(u,a)-dist(u,b))[0];let d=dist(u,closest);if(d<u.range&&u.fire<=0){u.heading=Math.atan2(closest.y-u.y,closest.x-u.x);fire(u,closest);u.fire=u.cooldown}else if(!u.hold&&d<u.range*2.2){if(d<85)moveToward(u,u.x+(u.x-closest.x)*20,u.y+(u.y-closest.y)*20,dt);else moveToward(u,closest.x,closest.y,dt*.55)}}}
 // direct movement targets
 for(const u of units){if(u.moveTarget&&!u.hold){let d=dist(u,u.moveTarget);if(d>5){moveToward(u,u.moveTarget.x,u.moveTarget.y,dt)}else u.moveTarget=null}}
 // capture
 objectives.forEach(o=>{let b=units.filter(u=>u.team==='blue'&&u.hp>0&&dist(u,o)<o.r).length,r=units.filter(u=>u.team==='red'&&u.hp>0&&dist(u,o)<o.r).length;if(b&&!r)o.owner='blue';else if(r&&!b)o.owner='red'});
 let blue=objectives.filter(o=>o.owner==='blue').length,red=objectives.filter(o=>o.owner==='red').length;blueScore-=red*.07*dt*6;redScore-=blue*.07*dt*6;actionPoints=Math.min(999,actionPoints+dt*4);
 blueScore=Math.max(0,blueScore);redScore=Math.max(0,redScore);if(blueScore<=0||redScore<=0)finish(blueScore>0?'ALLIED VICTORY':'AXIS VICTORY');
 document.getElementById('points').textContent=Math.floor(actionPoints)+' AP';updateHud();drawMini()}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function moveToward(u,x,y,dt){let dx=x-u.x,dy=y-u.y,d=Math.hypot(dx,dy);if(d<1)return;u.heading=Math.atan2(dy,dx);u.x+=dx/d*u.speed*dt;u.y+=dy/d*u.speed*dt}
function fire(a,b){b.hp-=a.damage*(.9+Math.random*.2);if(b.hp<=0)kill(b);drawTracer(a,b)}
const tracers=[];
function drawTracer(a,b){tracers.push({x1:a.x,y1:a.y,x2:b.x,y2:b.y,life:.16})}

function kill(u){u.hp=0;if(selected===u)selected=null}
function finish(title){ended=true;document.getElementById('endTitle').textContent=title;document.getElementById('endText').textContent=title.includes('ALLIED')?'The sector is secured. Steel and infantry hold the line.':'Axis forces retain the field.';document.getElementById('endScreen').classList.remove('hidden')}

function updateHud(){let bp=blueScore/(blueScore+redScore)*100;document.getElementById('blueMeter').style.width=(bp*.98)+'%';document.getElementById('redMeter').style.width=((100-bp)*.98)+'%';document.getElementById('scoreText').textContent=Math.floor(blueScore)+' : '+Math.floor(redScore);let list=document.getElementById('squadList');list.innerHTML=units.filter(u=>u.team==='blue'&&u.hp>0).map((u,i)=>`<div class="squad ${selected===u?'selected':''}" data-id="${units.indexOf(u)}"><i>${types[u.type].icon}</i><div><b>${types[u.type].name}</b><small>${Math.ceil(u.hp/u.maxHp*100)}% ready</small></div><em>${i+1}</em></div>`).join('');list.querySelectorAll('.squad').forEach(el=>el.onclick=()=>select(units[+el.dataset.id]));if(selected&&selected.hp<=0)selected=null;if(selected){let t=types[selected.type];document.getElementById('unitInfo').innerHTML=`<span class="portrait">${t.icon}</span><div><b>${t.name.toUpperName?.()||t.name}</b><small>HP ${Math.ceil(selected.hp)} / ${selected.maxHp} · DMG ${selected.damage}</small></div>`}}
function select(u){selected=u;updateHud()}

function draw(){ctx.clearRect(0,0,W,H);drawTerrain();for(const t of tracers){t.life-=.016;ctx.strokeStyle='#f2dfa0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(t.x1,t.y1);ctx.lineTo(t.x2,t.y2);ctx.stroke()}for(let i=tracers.length-1;i>=0;i--)if(tracers[i].life<=0)tracers.splice(i,1);units.filter(u=>u.hp>0).forEach(drawUnit)}
function drawMini(){mctx.fillStyle='#59614a';mctx.fillRect(0,0,220,132);mctx.fillStyle='#8b8162';mctx.fillRect(0,103,70,29);mctx.fillStyle='#536f70';mctx.fillRect(135,0,14,132);units.filter(u=>u.hp>0).forEach(u=>{mctx.fillStyle=u.team==='blue'?'#82b1c8':'#c37864';mctx.fillRect(u.x/W*220-2,u.y/H*132-2,4,4)});objectives.forEach(o=>{mctx.fillStyle=o.owner==='blue'?'#82b1c8':o.owner==='red'?'#c37864':'#ddd';mctx.beginPath();mctx.arc(o.x/W*220,o.y/H*132,3,0,7);mctx.fill()});if(selected){mctx.strokeStyle='#f3de98';mctx.strokeRect(selected.x/W*220-5,selected.y/H*132-5,10,10)}}

canvas.addEventListener('contextmenu',e=>e.preventEventDefault&&e.preventDefault());
canvas.addEventListener('mousedown',e=>{if(ended)return;let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;if(e.button===2){if(selected){selected.moveTarget={x,y};selected.target=null;selected.hold=false;toast(mode==='attack'?'Firing position confirmed':'Move order confirmed');}return}let hit=units.filter(u=>u.hp>0&&dist(u,{x,y})<22).sort((a,b)=>dist(a,{x,y})-dist(b,{x,y}))[0];if(hit&&hit.team==='blue'){select(hit);return}if(hit&&hit.team==='red'&&selected&&selected.team==='blue'){selected.target=hit;selected.moveTarget=null;toast('Target assigned');return}if(selected&&mode==='attack')selected.moveTarget={x,y};else if(selected){selected.moveTarget={x,y};selected.target=null}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());

function toast(msg){let el=document.getElementById('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1500)}

document.querySelectorAll('.order').forEach(b=>b.onclick=()=>{document.querySelectorAll('.order').forEach(x=>x.classList.remove('active'));b.classList.add('active');mode=b.id==='attackBtn'?'attack':'move';if(b.id==='holdBtn'&&selected){selected.hold=!selected.hold;selected.moveTarget=null;toast(selected.hold?'Unit holding position':'Hold released')}});
document.getElementById('pauseBtn').onclick=()=>{paused=!paused;document.getElementById('pauseBtn').textContent=paused?'▶':'Ⅱ';toast(paused?'Battle paused':'Battle resumed')};
document.querySelectorAll('.card').forEach(b=>b.onclick=()=>{let type=b.dataset.type,cost=types[type].cost;if(actionPoints<cost){toast('Insufficient action points');return}actionPoints-=cost;let x=180+Math.random()*100,y=300+Math.random()*220;unit('blue',type,x,y);select(units[units.length-1]);toast(types[type].name+' deployed')});
document.getElementById('restartBtn').onclick=()=>location.reload();

let last=performance.now();function loop(now){let dt=Math.min(.05,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
setTimeout(()=>toast('Select units, then right-click to move'),700);