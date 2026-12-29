const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const W=1280,H=720;
const keys={};let state='menu',last=0,shake=0;
const ui={hud:document.querySelector('#hud'),start:document.querySelector('#start-screen'),end:document.querySelector('#end-screen'),home:document.querySelector('#homeScore'),away:document.querySelector('#awayScore'),clock:document.querySelector('#clock'),possession:document.querySelector('#possession'),stamina:document.querySelector('#stamina span'),message:document.querySelector('#message')};
let homeScore=0,awayScore=0,timeLeft=90,carrier=null,players=[],particles=[],passCooldown=0,lastTackle=0;

function rnd(a,b){return a+Math.random*(b-a)}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}

function makePlayer(team,index){
 const right=team==='home';
 const formations=[{x:.18,y:.5},{x:.25,y:.23},{x:.25,y:.77},{x:.32,y:.38},{x:.32,y:.62}];
 const f=formations[index];
 return{x:right?140+f.x*900:1140-f.x*900,y:360+(f.y-.5)*520,r:17,team,index,num:index+1,vx:0,vy:0,stamina:100,hasBall:false,tackle:0,flash:0};
}
function resetPlayers(){
 players=[];for(let i=0;i<5;i++){players.push(makePlayer('home',i));players.push(makePlayer('away',i))}
 const h=players.filter(p=>p.team==='home');carrier=h[0];carrier.x=260;carrier.y=360;
 for(const p of players)p.vx=p.vy=0;
 particles=[];
}
function resetForKickoff(team){
 resetPlayers();carrier=players.find(p=>p.team===team&&p.index===0);carrier.x=team==='home'?240:1040;carrier.y=360;passCooldown=.7;showMessage(team==='home'?'WARRIORS BALL':'DRAGONS BALL');
}
function showMessage(text){ui.message.textContent=text;ui.message.style.opacity=1;clearTimeout(showMessage.t);showMessage.t=setTimeout(()=>ui.message.style.opacity=0,850)}

function startGame(){homeScore=awayScore=0;timeLeft=90;state='play';ui.home.textContent=0;ui.away.textContent=0;ui.start.classList.add('hidden');ui.end.classList.add('hidden');ui.hud.classList.remove('hidden');resetForKickoff('home')}

document.getElementById('playButton').onclick=startGame;
document.getElementById('againButton').onclick=startGame;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventEvent; if(e.key===' '&&state==='play')action()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

function action(){
 if(passCooldown>0)return;
 if(carrier&&carrier.team==='home'){
   let dx=0,dy=0;if(keys.w||keys.arrowup)dy=-1;if(keys.s||keys.arrowdown)dy=1;if(keys.a||keys.arrowleft)dx=-1;if(keys.d||keys.arrowright)dx=1;
   if(!dx&&!dy)dx=1;
   const mates=players.filter(p=>p.team==='home'&&p!==carrier);
   let best=null,bestScore=-999;
   for(const m of mates){const dot=((m.x-carrier.x)*dx+(m.y-carrier.y)*dy)/(dist(m,carrier)||1);const score=dot*20-dist(m,carrier)*.04-Math.abs(m.y-carrier.y)*.01;if(score>bestScore){best=m;bestScore=score}}
   if(best&&dist(best,carrier)<220){passBall(carrier,best)}
 }else{
   const opponent=players.filter(p=>p.team==='away').sort((a,b)=>dist(a,activePlayer())-dist(b,activePlayer()))[0];
   if(opponent&&dist(opponent,activePlayer())<48)steal(opponent);
 }
}
function passBall(from,to){
 passCooldown=.55;from.hasBall=false;
 particles.push({kind:'ball',x:from.x,y:from.y,tx:to.x,ty:to.y,t:0,life:.38});
 setTimeout(()=>{if(state==='play'){carrier=to;to.hasBall=true;showMessage('PASS')}} ,230);
}
function activePlayer(){return players.find(p=>p.team==='home'&&p===carrier)||players.find(p=>p.team==='home')}

function score(team){
 if(team==='home')homeScore+=5;else awayScore+=5;ui.home.textContent=homeScore;ui.away.textContent=awayScore;shake=10;showMessage(team==='home'?'WARRIORS TRY!':'DRAGONS TRY!');
 state='score';setTimeout(()=>{if(state==='score'){resetForKickoff(team==='home'?'away':'home');state='play'}},1200);
}
function steal(tackler){
 if(!carrier||Math.random()<.35){carrier=players.find(p=>p.team==='tackler.team')||tackler}
 if(carrier)carrier.hasBall=false;
 carrier=tackler;carrier.hasBall=true;carrier.x+=carrier.team==='home'?12:-12;passCooldown=.8;shake=8;showMessage('TURNOVER');
}

function update(dt){
 passCooldown=Math.max(0,passCooldown-dt);shake*=.86;
 if(state==='play'){
   timeLeft-=dt;if(timeLeft<=0){timeLeft=0;endGame();return}
   const secs=Math.ceil(timeLeft);ui.clock.textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
 }
 if(state!=='play')return;

 const player=players.find(p=>p.team==='home'&&p===carrier)||players.find(p=>p.team==='home');
 let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
 const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;if(!(keys.d||keys.a||keys.w||keys.s||keys.arrowright||keys.arrowleft||keys.up||keys.arrowdown))dx=dy=0;
 const sprint=(keys.shift)&&player.stamina>5&&carrier&&carrier===player&&Math.abs(dx)+Math.abs(dy)>0;
 const speed=sprint?205:145;if(sprint)player.stamina-=28*dt;else player.stamina=Math.min(100,player.stamina+18*dt);
 if(player.stamina<8)sprint=false;
 player.vx=dx*(sprint?205:145);player.vy=dy*(sprint?205:145);
 ui.stamina.style.width=player.stamina+'%';ui.stamina.parentElement.style.display='block';

 // AI teammates and carriers
 for(const p of players){
   if(p===player)continue;
   p.flash=Math.max(0,p.flash-dt);p.tackle=Math.max(0,p.tackle-dt);
   let tx=p.x,ty=p.y;
   if(p.team==='home'){
     if(p===carrier){tx=p.x+240;ty=p.y+Math.sin(timeLeft*.7+p.index)*35}
     else {tx=220+p.index*55+(p.index%2)*25;ty=360+(p.index-2)*90}
     if(carrier&&carrier.team==='away'&&dist(p,carrier)<150){tx=carrier.x+(carrier.x-p.x)*.1;ty=carrier.y}
   }else{
     if(p===carrier){tx=p.x-230;ty=p.y+Math.sin(timeLeft*.8+p.index)*30}
     else {tx=1050-p.index*42;ty=360+(p.index-2)*86}
     if(carrier&&carrier.team==='home'&&dist(p,carrier)<150){tx=carrier.x+(carrier.x-p.x)*.18;ty=carrier.y+(carrier.y-p.y)*.18}
   }
   const ad=Math.hypot(tx-p.x,ty-p.y)||1;if(ad>8){p.vx+=(tx-p.x)/ad*110-p.vx*.08;p.vy+=(ty-p.y)/ad*110-p.vy*.08}else{p.vx*=.88;p.vy*=.88}
 }

 for(const p of players){
   p.x+=p.vx*dt;p.y+=p.vy*dt;
   p.x=Math.max(135,Math.min(1145,p.x));p.y=Math.max(130,Math.min(590,p.y));
 }

 // Defender collisions and automatic turnovers
 for(const d of players.filter(p=>p.team==='away')){
   if(carrier&&carrier.team==='home'&&dist(d,carrier)<34){tacklePlayer(d,carrier)}
 }
 for(const d of players.filter(p=>p.team==='home')){
   if(carrier&&carrier.team==='away'&&dist(d,carrier)<34){tacklePlayer(d,carrier)}
 }

 if(carrier){carrier.hasBall=true;carrier.x=Math.max(135,Math.min(1145,carrier.x));carrier.y=Math.max(130,Math.min(590,carrier.y));if(carrier.team==='home'&&carrier.x>1135)score('home');if(carrier.team==='away'&&carrier.x<145)score('away')}

 particles.forEach(q=>q.t+=dt);particles=particles.filter(q=>q.t<q.life);
}
function tacklePlayer(tackler,ballCarrier){
 if(tackler.tackle>0)return;tackler.tackle=.9;ballCarrier.flash=.4;
 if(Math.random()<.58||ballCarrier.stamina<18){
   ballCarrier.hasBall=false;carrier=tackler;carrier.hasBall=true;passCooldown=.8;shake=8;showMessage('TACKLE!');
   if(tackler.team==='home')resetFormationAfterTurnover('home');else resetFormationAfterTurnover('away');
 }
}
function resetFormationAfterTurnover(team){
 for(const p of players){if(p.team===team){p.vx=p.vy=0}}
}

function draw(){
 ctx.save();if(shake>1)ctx.translate((Math.random-.5)*shake,(Math.random-.5)*shake);
 drawPitch();drawPlayers();drawBall();drawParticles();ctx.restore();
}
function drawPitch(){
 ctx.fillStyle='#12633d';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='rgba(255,255,255,.018)';for(let y=130;y<600;y+=56)ctx.fillRect(0,y,W,28);
 ctx.fillStyle='#0d5736';ctx.fillRect(0,0,1280,82);ctx.fillRect(0,638,1280,82);
 ctx.fillStyle='#174b7b';ctx.fillRect(0,82,1280,48);ctx.fillRect(0,590,1280,48);
 ctx.fillStyle='#872d38';ctx.fillRect(0,82,1280,48);ctx.fillRect(0,590,1280,48);
 // stands / crowd patterns
 ctx.fillStyle='#071824';ctx.fillRect(0,0,W,82);ctx.fillRect(0,638,W,82);
 ctx.fillStyle='#123149';for(let x=12;x<1270;x+=18)for(let y=10;y<72;y+=10){ctx.fillRect(x,y,7,5)}
 ctx.fillStyle='#123149';for(let x=12;x<1270;x+=18)for(let y=648;y<710;y+=10){ctx.fillRect(x,y,7,5)}
 // pitch
 ctx.fillStyle='#2d8752';ctx.fillRect(100,110,1080,500);
 ctx.fillStyle='#26804d';for(let x=100;x<1180;x+=72)ctx.fillRect(x,110,36,500);
 ctx.strokeStyle='rgba(242,247,234,.72)';ctx.lineWidth=3;ctx.strokeRect(100,110,1080,500);
 ctx.beginPath();ctx.moveTo(640,110);ctx.lineTo(640,610);ctx.stroke();
 ctx.lineWidth=2;for(let x=190;x<1150;x+=90){ctx.beginPath();ctx.moveTo(x,110);ctx.lineTo(x,610);ctx.stroke()}
 ctx.beginPath();ctx.ellipse(640,360,72,72,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(640,288);ctx.lineTo(640,432);ctx.stroke();
 ctx.fillStyle='rgba(238,207,76,.14)';ctx.fillRect(1130,110,50,500);ctx.fillStyle='rgba(40,96,145,.14)';ctx.fillRect(100,110,50,500);
 ctx.fillStyle='#efc94d';ctx.font='800 16px Inter';ctx.textAlign='left';ctx.fillText('WARRIORS',118,100);ctx.textAlign='right';ctx.fillStyle='#e86a62';ctx.fillText('DRAGONS',1162,100);
}
function drawPlayers(){
 for(const p of [...players].sort((a,b)=>a.y-b.y)){
   ctx.save();ctx.translate(p.x,p.y);
   ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(0,15,20,8,0,0,Math.PI*2);ctx.fill();
   if(p===activePlayer()&&p.team==='home'){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,23,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-30);ctx.lineTo(-6,-38);ctx.lineTo(6,-38);ctx.closePath();ctx.fillStyle='#efc94d';ctx.fill()}
   ctx.fillStyle=p.team==='home'?'#1676a8':'#ad3037';ctx.strokeStyle=p.team==='home'?'#d7edf4':'#f1d7c9';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.fillStyle='#fff';ctx.font='900 12px Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.num,0,1);
   if(p===carrier){ctx.strokeStyle='#efc94d';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,21,0,Math.PI*2);ctx.stroke()}
   if(p.flash>.1){ctx.fillStyle=`rgba(255,255,255,${p.flash*2})`;ctx.beginPath();ctx.arc(0,0,26,0,Math.PI*2);ctx.fill()}
   ctx.restore();
 }
}
function drawBall(){
 for(const p of particles.filter(q=>q.kind==='ball')){const k=Math.min(1,p.t/p.life),x=p.x+(p.tx-p.x)*k,y=p.y+(p.ty-p.y)*k-20*Math.sin(k*Math.PI);drawOvalBall(x,y)}
 if(carrier)drawOvalBall(carrier.x+(carrier.team==='home'?11:-11),carrier.y+8);
}
function drawOvalBall(x,y){ctx.save();ctx.translate(x,y);ctx.rotate(.8);ctx.fillStyle='#e8b84c';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,8,12,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#6a481d';ctx.beginPath();ctx.moveTo(-4,-7);ctx.lineTo(4,7);ctx.stroke();ctx.restore()}
function drawParticles(){for(const q of particles.filter(p=>p.kind!=='ball')){ctx.globalAlpha=1-q.t/q.life;ctx.fillStyle='#efc94d';ctx.beginPath();ctx.arc(q.x,q.y,3,0,7);ctx.fill();ctx.globalAlpha=1}}

function endGame(){state='end';ui.hud.classList.add('hidden');ui.end.classList.remove('hidden');let title,detail;if(homeScore>awayScore){title='VICTORY'}else if(homeScore<awayScore){title='DEFEAT'}else{title='DRAW'}ui.resultTitle=document.querySelector('#resultTitle');ui.resultTitle.textContent=title;document.querySelector('#finalScore').textContent=`${homeScore} — ${awayScore}`}

function loop(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
