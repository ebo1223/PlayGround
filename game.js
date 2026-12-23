(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let W=0,H=0,DPR=1;
  const $=id=>document.getElementById(id);
  const ui={menu:$('menu'),hud:$('hud'),pause:$('pauseMenu'),how:$('howMenu'),finish:$('finishMenu'),count:$('countdown')};
  const state={mode:'menu',paused:false,counting:false,distance:0,speed:0,boost:100,steer:0,playerX:0,lap:1,position:6,time:0,lastLap:0,bestLap:Infinity,topSpeed:0,lastT:0};
  const keys={};
  let opponents=[],particles=[],stars=[];

  function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);stars=[];for(let i=0;i<90;i++)stars.push({x:Math.random()*W,y:Math.random()*H*.42,s:Math.random()*1.5+.3,a:Math.random()*.5+.2});}
  addEventListener('resize',resize);resize();

  function resetRace(){state.distance=0;state.speed=0;state.boost=100;state.steer=0;state.playerX=0;state.lap=1;state.position=6;state.time=0;state.lastLap=0;state.topSpeed=0;particles=[];opponents=[];for(let i=0;i<5;i++)opponents.push({lane:(i%3)-1,z:.18+i*.16,speed:.62+Math.random()*.22,hit:false,color:['#ff4a67','#29d5ff','#f5c842','#a95cff','#ff8a38'][i]});}

  function formatTime(t){const m=Math.floor(t/60),s=Math.floor(t%60),ms=Math.floor((t%1)*100);return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(ms).padStart(2,'0')}`}

  function setMode(mode){state.mode=mode;ui.menu.classList.toggle('visible',mode==='menu');ui.hud.classList.toggle('hidden',mode==='menu'||mode==='finish');ui.finish.classList.toggle('visible',mode==='finish');ui.pause.classList.toggle('visible',mode==='paused');}

  function startRace(){resetRace();state.counting=true;setMode('race');ui.hud.classList.remove('hidden');let n=3;ui.count.style.display='flex';ui.count.textContent=n;const iv=setInterval(()=>{n--;ui.count.textContent=n>0?n:(n===0?'GO!':'');if(n<0){clearInterval(iv);ui.count.style.display='none';state.counting=false;state.lastT=performance.now();}},700)}

  $('startBtn').onclick=startRace;$('raceAgainBtn').onclick=startRace;$('restartBtn').onclick=()=>{ui.pause.classList.remove('visible');startRace()};
  $('pauseBtn').onclick=()=>{if(state.mode==='race'){state.mode='paused';ui.pause.classList.add('visible')}};
  $('resumeBtn').onclick=()=>{state.mode='race';ui.pause.classList.remove('visible');state.lastT=performance.now()};
  $('howBtn').onclick=()=>ui.how.classList.add('visible');$('closeHowBtn').onclick=()=>ui.how.classList.remove('visible');

  addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '){keys[' ']=true;e.prevent();}if(e.key==='Escape'&&state.mode==='race') $('pauseBtn').click();});
  addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;keys[' ']=false});
  ['left','right','nitro'].forEach(name=>{const el=$(name+'Btn');if(!el)return;const key=name==='left'?'arrowleft':name==='right'?'arrowright':' ';const down=e=>{e.preventDefault();keys[key]=true};const up=e=>{e.preventDefault();keys[key]=false};el.addEventListener('pointerdown',down);el.addEventListener('pointerup',up);el.addEventListener('pointerleave',up)});

  function roadCurve(d){return Math.sin(d*.0007)*.22+Math.sin(d*.00018)*.22}
  function roadCenter(y,dist){const horizon=H*.34;const t=(y-horizon)/(H-horizon);if(t<0)return W*.5+roadCurve(dist)*(1-t)*W*.1;return W*.5+roadCurve(dist)*W*.16*t*t+roadCurve(dist+120)*W*.03*(1-t)}

  function drawSky(){const g=ctx.createLinearGradient(0,0,0,H*.55);g.addColorStop(0,'#070a16');g.addColorStop(.55,'#11172a');g.addColorStop(1,'#26304a');ctx.fillStyle=g;ctx.fillRect(0,0,W,H*.48);stars.forEach(s=>{ctx.globalAlpha=s.a;ctx.fillStyle='#fff';ctx.fillRect(s.x,s.y,s.s,s.s)});ctx.globalAlpha=1;
    // moon
    ctx.beginPath();ctx.arc(W*.76,H*.16,38,0,Math.PI*2);ctx.fillStyle='#d9e7ed';ctx.fill();ctx.beginPath();ctx.arc(W*.79,H*.14,38,0,Math.PI*2);ctx.fillStyle='#090d1b';ctx.fill();
    // city silhouette
    ctx.fillStyle='#090e19';const base=H*.34;for(let x=-20;x<W+30;x+=38){const bh=25+((x*7)%70+70)%70;ctx.fillRect(x,base-bh,30,bh);if(bh>55){ctx.fillStyle='rgba(207,255,41,.25)';ctx.fillRect(x+7,base-bh+12,3,3);ctx.fillRect(x+17,base-bh+24,3,3);ctx.fillStyle='#090e19'}}
  }

  function drawRoad(){const horizon=H*.34;ctx.fillStyle='#1a251e';ctx.fillRect(0,horizon,W,H-horizon);for(let i=45;i>=0;i--){const z=i/45;const y=horizon+(H-horizon)*Math.pow(1-z,1.7);const nextZ=(i-1)/45;const y2=horizon+(H-horizon)*Math.pow(1-Math.max(0,nextZ),1.7);const d=state.distance+(1-z)*1300;const c=roadCenter(y,d),c2=roadCenter(y2,d+(y2-y)*2);const width=(W*.09)+(W*.76)*Math.pow(1-z,1.15);const width2=(W*.09)+(W*.76)*Math.pow(1-Math.max(0,nextZ),1.15);const stripe=Math.floor((state.distance*.012)+(i*.5))%2;
      ctx.fillStyle=stripe?'#242933':'#20252d';ctx.beginPath();ctx.moveTo(c-width/2,y);ctx.lineTo(c+width/2,y);ctx.lineTo(c2+width2/2,y2);ctx.lineTo(c2-width2/2,y2);ctx.fill();
      // shoulders
      ctx.fillStyle='#dfedf0';ctx.beginPath();ctx.moveTo(c-width/2-9*(1-z),y);ctx.lineTo(c-width/2,y);ctx.lineTo(c2-width2/2,y2);ctx.lineTo(c2-width2/2-9*(1-Math.max(0,nextZ)),y2);ctx.fill();ctx.beginPath();ctx.moveTo(c+width/2,y);ctx.lineTo(c+width/2+9*(1-z),y);ctx.lineTo(c2+width2/2+9*(1-Math.max(0,nextZ)),y2);ctx.lineTo(c2+width2/2,y2);ctx.fill();
      // lime/red edge lights
      if(i%4<2){ctx.fillStyle=i%8<4?'#cfef32':'#ff405c';ctx.beginPath();ctx.arc(c-width/2-5*(1-z),y,2+3*(1-z),0,7);ctx.fill();ctx.beginPath();ctx.arc(c+width/2+5*(1-z),y,2+3*(1-z),0,7);ctx.fill()}
      // lane marks
      ctx.fillStyle='rgba(255,255,255,.38)';for(let lane=-1;lane<=1;lane++){if(lane===0)continue;const lx=c+lane*width/3;const lx2=c2+lane*width2/3;ctx.fillRect(lx-1.5*(1-z),y,3*(1-z),Math.max(2,(y-y2)*.7))}
    }
  }

  function carPath(x,y,scale,color,player=false){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.beginPath();ctx.moveTo(-30,-40);ctx.quadraticCurveTo(-38,-15,-34,35);ctx.lineTo(-22,48);ctx.lineTo(22,48);ctx.lineTo(34,35);ctx.quadraticCurveTo(38,-15,30,-40);ctx.quadraticCurveTo(0,-58, -30,-40);ctx.fillStyle='#090b10';ctx.fill();ctx.beginPath();ctx.moveTo(-27,-38);ctx.quadraticCurveTo(0,-55,27,-38);ctx.lineTo(31,28);ctx.quadraticCurveTo(0,42,-31,28);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.beginPath();ctx.moveTo(-18,-31);ctx.lineTo(18,-31);ctx.lineTo(23,-5);ctx.lineTo(-23,-5);ctx.closePath();ctx.fillStyle='#101827';ctx.fill();ctx.fillStyle='#26344a';ctx.beginPath();ctx.moveTo(-21,-3);ctx.lineTo(21,-3);ctx.lineTo(18,20);ctx.lineTo(-18,20);ctx.closePath();ctx.fill();ctx.fillStyle='#ff405c';ctx.fillRect(-25,29,10,5);ctx.fillRect(15,29,10,5);ctx.fillStyle='rgba(255,255,255,.7)';ctx.fillRect(-19,-42,38,3);if(player){ctx.fillStyle='#cfff29';ctx.fillRect(-28,-24,7,18);ctx.fillRect(21,-24,7,18)}ctx.restore();}

  function drawOpponent(o){const z=1-o.z;const py=H*.34+(H*.66)*Math.pow(z,.82);const width=(W*.09)+(W*.76)*Math.pow(z,1.15);const cx=roadCenter(py,state.distance+(1-z)*1300);const scale=.12+.72*Math.pow(z,.95);const x=cx+o.lane*(width*.27);carPath(x,py,scale,o.color,false)}

  function drawPlayer(){const y=H*.82;const roadW=(W*.09)+(W*.76)*.78;const cx=roadCenter(y,state.distance)+roadW*.0;const x=cx+state.playerX*roadW*.27;ctx.save();if(keys[' ']&&state.boost>0){ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(207,255,41,.32)';ctx.beginPath();ctx.moveTo(x-12,y+38);ctx.lineTo(x,y+100+Math.random()*30);ctx.lineTo(x+12,y+38);ctx.fill();ctx.restore()}carPath(x,y,Math.min(1.15,W/900), '#cfff29',true)}

  function update(dt){if(state.mode!=='race'||state.counting)return;const accelerate=keys['arrowup']||keys['w'];const brake=keys['arrowdown']||keys['s'];const boosting=(keys[' ']&&state.boost>10);if(accelerate||state.speed>0)state.speed+=((boosting?92:48)*dt);else state.speed-=25*dt;if(brake)state.speed-=90*dt;state.speed=Math.max(0,Math.min(state.speed,boosting?260:220));if(boosting){state.boost-=23*dt}else state.boost=Math.min(100,state.boost+5*dt);const left=keys['arrowleft']||keys['a'],right=keys['arrowright']||keys['d'];state.steer=(right?1:0)-(left?1:0);state.playerX+=state.steer*dt*(1.1+state.speed/220);state.playerX=Math.max(-1.55,Math.min(1.55,state.playerX));state.distance+=state.speed*dt*1.65;state.time+=dt;state.topSpeed=Math.max(state.topSpeed,state.speed);if(state.distance>=state.lastLap+2300){state.lastLap=state.distance;state.lap=Math.min(3,Math.floor(state.distance/2300)+1);if(state.lap===2||state.lap===3){const lapTime=state.time-(state.lap===2?state.lastLapTime||0:0)}}
    opponents.forEach(o=>{o.z+=(state.speed/220-o.speed*.09)*dt*.34;if(o.z<.05){o.z=.95+Math.random()*.2;o.lane=(Math.floor(Math.random()*3)-1);o.hit=false;o.speed=.72+Math.random()*.18}if(o.z>.94)o.z=.94;if(o.z>.73&&o.z<.78&&Math.abs(o.lane-state.playerX*.45)<.24&&!o.hit){o.hit=true;state.speed*=.58;for(let i=0;i<18;i++)particles.push({x:W*.5+state.playerX*W*.23,y:H*.82,vx:(Math.random()-5)*160,vy:(Math.random()-1)*100,life:1,color:'#ff405c'})}});
    particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt*1.5});particles=particles.filter(p=>p.life>0);
    // fake race position by distance and opponents
    const ahead=opponents.filter(o=>o.z<.45).length;state.position=Math.max(1,Math.min(6,5-ahead));
    $('speed').textContent=Math.round(state.speed);$('lap').innerHTML=`${state.lap}<small>/3</small>`;$('position').innerHTML=`${state.position}<small>/6</small>`;$('boostFill').style.width=state.boost+'%';
    if(state.distance>=6900)finishRace();
  }

  function finishRace(){setMode('finish');if(state.time<state.bestLap){state.bestLap=state.time;$('bestLap').textContent=formatTime(state.time)}localStorage.setItem('fastTrackBest',state.bestLap.toFixed(2));localStorage.setItem('fastTrackTop',String(Math.round(state.topSpeed)));$('finishTitle').textContent=state.position===1?'VICTORY':'FINISH';$('finalTime').textContent=formatTime(state.time);ui.finish.classList.add('visible')}

  function drawParticles(){particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,4,4)});ctx.globalAlpha=1}

  function draw(){drawSky();drawRoad();opponents.sort((a,b)=>b.z-a.z).forEach(o=>{if(o.z>.05&&o.z<1)drawOpponent(o)});drawParticles();if(state.mode!=='menu'||state.distance>0)drawPlayer();}

  function loop(t){const dt=Math.min(.033,(t-(state.lastT||t))/1000||0);state.lastT=t;update(dt);draw();requestAnimationFrame(loop)}

  const stored=localStorage.getItem('fastTrackBest');if(stored)$('bestLap').textContent=formatTime(+stored);const top=localStorage.getItem('fastTrackTop');if(top)$('topSpeed').innerHTML=top+' <small>KM/H</small>';
  requestAnimationFrame(loop);
})();
