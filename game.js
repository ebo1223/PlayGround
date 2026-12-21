(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const ui = {
    score: document.getElementById('score'), best: document.getElementById('best'),
    speed: document.getElementById('speed'), gear: document.getElementById('gear'),
    nitro: document.getElementById('nitroBar'), nitroPct: document.getElementById('nitroPct'),
    mission: document.getElementById('mission'), targetName: document.getElementById('targetName'),
    start: document.getElementById('startOverlay'), over: document.getElementById('gameOverOverlay'),
    final: document.getElementById('finalScore'), endTitle: document.getElementById('endTitle')
  };

  let W=0,H=0,DPR=1,horizon=0,playerX=0,roadOffset=0,last=0;
  let state='menu', speed=0, score=0, nitro=100, health=3, elapsed=0, invincible=0;
  let traffic=[], particles=[], keys={}, shake=0;
  const bestKey='speed-hunters-best';
  let best=Number(localStorage.getItem(bestKey)||0);
  ui.best.textContent=pad(best);

  function resize(){
    DPR=Math.min(window.devicePixelRatio||1,2); W=innerWidth; H=innerHeight;
    canvas.width=W*DPR; canvas.height=H*DPR; canvas.style.width=W+'px'; canvas.style.height=H+'px';
    ctx.setTransform(DPR,0,0,DPR,0,0); horizon=H*.38; playerX=0;
  }
  addEventListener('resize',resize); resize();

  function pad(n){return String(Math.floor(n)).padStart(6,'0')}
  function rand(a,b){return a+Math.random()*(b-a)}

  function reset(){
    speed=0; score=0; nitro=100; health=3; elapsed=0; invincible=0; roadOffset=0;
    playerX=0; traffic=[]; particles=[]; shake=0;
    const names=['NIGHT RUNNER','REDLINE','GHOST 808','TOKYO KID'];
    ui.targetName.textContent=names[Math.floor(Math.random()*names.length)];
  }

  function start(){
    reset(); state='run'; ui.start.classList.remove('visible'); ui.over.classList.remove('visible');
    ui.mission.classList.add('show'); setTimeout(()=>ui.mission.classList.remove('show'),2200);
  }
  document.getElementById('startBtn').addEventListener('click',start);
  document.getElementById('restartBtn').addEventListener('click',start);

  addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true; if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase()))e.preventDefault(); if(e.key==='Enter'&&state!=='run')start();});
  addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
  let touch={left:false,right:false,accel:false,nitro:false};
  function touchAction(side,on){touch[side]=on}
  canvas.addEventListener('pointerdown',e=>{
    if(state==='run'){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(y>H*.65){touch.accel=true; touch.left=x<W*.35; touch.right=x>W*.65}else touch.nitro=true;canvas.setPointerCapture(e.pointerId)}});
  canvas.addEventListener('pointermove',e=>{if(state==='run'&&e.buttons){const x=e.clientX/W;if(x<.45)touch.left=true,touch.right=false;if(x>.55)touch.right=true,touch.left=false}});
  canvas.addEventListener('pointerup',()=>{touch.left=touch.right=touch.accel=touch.nitro=false});

  function spawnTraffic(){
    traffic.push({lane:(Math.floor(Math.random()*3)-1)+ (Math.random()-.5)*.08,z:1.02,speed:rand(.05,.14),color:['#ff3b30','#39b6ff','#f3e9d2','#9d50ff','#efb44d'][Math.floor(Math.random()*5)],type:Math.random()<.18?'target':'traffic',hit:false});
  }

  function update(dt){
    if(state!=='run')return;
    elapsed+=dt; invincible=Math.max(0,invincible-dt);
    const accel=keys['w']||keys['arrowup']||touch.accel;
    const braking=keys['s']||keys['arrowdown'];
    const boosting=(keys['shift']||keys[' ' ]||touch.nitro)&&nitro>1&&speed>50;
    if(accel) speed+=145*dt; else speed+=32*dt;
    if(braking)speed-=190*dt;
    if(boosting){speed+=210*dt;nitro-=32*dt;if(Math.random()<.8)particles.push({x:W/2+playerX*W*.25,y:H*.82,vx:rand(-30,30),vy:rand(120,280),life:.25,color:'#d8ff29'})}else nitro=Math.min(100,nitro+7*dt);
    speed=Math.max(0,Math.min(speed,boosting?360:290));
    if(speed>245)score+=speed*.14*dt;
    else score+=speed*.055*dt;

    const steer=(keys['a']||keys['arrowleft']||touch.left?-1:0)+(keys['d']||keys['arrowright']||touch.right?1:0);
    playerX+=steer*(1.15+.25*speed/290)*dt; playerX=Math.max(-1.15,Math.min(1.15,playerX));
    roadOffset+=(speed/290)*dt*1.8;

    if(Math.random()<dt*(.35+.65*speed/290))spawnTraffic();
    for(const c of traffic){
      c.z-=dt*(.13+c.speed)*(speed/180+.35); // near = 0
      if(c.z<-.08&&!c.hit){c.hit=true; if(c.type==='target')score+=1500;}
    }
    traffic=traffic.filter(c=>c.z>-.12);

    if(invincible<=0){
      for(const c of traffic){
        if(c.z>-.02&&c.z<.16){
          const px=W/2+projectLane(playerX);
          const cx=W/2+projectLane(c.lane);
          if(Math.abs(px-cx)<W*.09){
            c.hit=true; health--; invincible=1.4; speed*=.38; shake=18;
            for(let i=0;i<22;i++)particles.push({x:px,y:H*.78,vx:rand(-180,180),vy:rand(-150,100),life:rand(.35,.8),color:i%2?'#fff':'#ffbd30'});
            if(health<=0)endGame();break;
          }
        }
      }
    }

    for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;p.vy+=220*dt}
    particles=particles.filter(p=>p.life>0);
    shake*=.86;

    ui.score.textContent=pad(score); ui.speed.textContent=String(Math.round(speed)).padStart(3,'0');
    ui.gear.textContent=speed<5?'N':String(Math.min(6,Math.max(1,Math.ceil(speed/55))));
    ui.nitro.style.width=nitro+'%'; ui.nitroPct.textContent=Math.round(nitro)+'%';
  }

  function endGame(){
    state='over'; speed=0;
    if(score>best){best=Math.floor(score);localStorage.setItem(bestKey,best)}
    ui.best.textContent=pad(best);ui.final.textContent=pad(score);ui.endTitle.textContent=health<=0?'BUSTED':'RUN ENDED';ui.over.classList.add('visible');
  }

  function roadHalf(t){return W*(.055+.36*(1-t))}
  function projectLane(lane){
    // lane normalized -1..1, road location for a perspective height from 0 (horizon) to 1 (bottom)
    const t=.74; return lane*roadHalf(t)*.58;
  }

  function carPath(x,y,w,h,color,accent,player=false){
    ctx.save();ctx.translate(x,y);ctx.fillStyle='rgba(0,0,0,.38)';ctx.fillRect(-w*.62,h*.55,w*1.24,h*.16);
    ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(-w*.38,-h*.48);ctx.lineTo(-w*.5,h*.42);ctx.quadraticCurveTo(-w*.44,h*.5,w*.44,h*.5);ctx.lineTo(w*.38,-h*.48);ctx.quadraticCurveTo(w*.28,-h*.58,-w*.28,-h*.58);ctx.closePath();ctx.fill();
    ctx.fillStyle='#151a1d';ctx.beginPath();ctx.moveTo(-w*.26,-h*.29);ctx.lineTo(-w*.32,h*.02);ctx.lineTo(w*.32,h*.02);ctx.lineTo(w*.26,-h*.29);ctx.closePath();ctx.fill();
    ctx.fillStyle=accent;ctx.fillRect(-w*.48,-h*.08,w*.12,h*.2);ctx.fillRect(w*.36,-h*.08,w*.12,h*.2);
    ctx.fillStyle='#ff3030';ctx.fillRect(-w*.43,h*.34,w*.19,h*.07);ctx.fillRect(w*.24,h*.34,w*.19,h*.07);
    if(player){ctx.fillStyle='rgba(216,255,41,.75)';ctx.fillRect(-w*.08,h*.48,w*.16,h*.04)}
    ctx.restore();
  }

  function draw(){
    ctx.save(); if(shake>1){ctx.translate(rand(-shake,shake),rand(-shake,shake))}
    // sky
    const sky=ctx.createLinearGradient(0,0,0,horizon+100);sky.addColorStop(0,'#18234c');sky.addColorStop(.55,'#b36a63');sky.addColorStop(1,'#e4a85d');ctx.fillStyle=sky;ctx.fillRect(-30,-30,W+60,H+60);
    ctx.fillStyle='rgba(255,220,178,.9)';ctx.beginPath();ctx.arc(W*.72,horizon*.58,Math.min(W,H)*.065,0,Math.PI*2);ctx.fill();
    // horizon glow
    ctx.fillStyle='#f5b36b';ctx.fillRect(0,horizon-2,W,3);
    // distant buildings
    ctx.fillStyle='#11182b';const bw=Math.max(18,W/28);for(let i=-1;i<W/bw+2;i++){let bh=40+((i*37)%90+90)%90;ctx.fillRect(i*bw,horizon-bh,bw*.82,bh);for(let j=0;j<bh;j+=14)if((i+j)%3===0){ctx.fillStyle='rgba(255,204,96,.45)';ctx.fillRect(i*bw+5,horizon-bh+j+4,3,3);ctx.fillStyle='#11182b'}}

    // roadside ground
    ctx.fillStyle='#20251f';ctx.fillRect(0,horizon,W,H-horizon);
    // speed streaks
    if(speed>180){ctx.globalAlpha=(speed-180)/180;ctx.strokeStyle='#dce5cf';ctx.lineWidth=1;for(let i=0;i<16;i++){let x=(i*127)%W,y=horizon+(i*83%Math.max(1,H-horizon));ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(W/2+(x-W/2)*1.12,y+40);ctx.stroke()}ctx.globalAlpha=1}

    // road trapezoid
    ctx.fillStyle='#34393b';ctx.beginPath();ctx.moveTo(W/2-W*.055,horizon);ctx.lineTo(W/2+W*.055,horizon);ctx.lineTo(W/2+W*.48,H);ctx.lineTo(W/2-W*.48,H);ctx.closePath();ctx.fill();

    // road edge glow and shoulders
    ctx.fillStyle='#191d1e';for(let side of [-1,1]){ctx.beginPath();ctx.moveTo(W/2+side*W*.055,horizon);ctx.lineTo(W/2+side*W*.48,H);ctx.lineTo(W/2+side*W*.54,H);ctx.lineTo(W/2+side*W*.065,horizon);ctx.closePath();ctx.fill()}

    // lane segments with perspective
    ctx.fillStyle='rgba(235,239,220,.82)';
    for(let lane of [-.333,.333]){
      for(let k=0;k<26;k++){
        let p=((k/26)+roadOffset)%1;let y=horizon+(H-horizon)*(p*p);let half=roadHalf(p);
        let x=W/2+lane*half*.9;
        let tw=1+p*4,th=2+p*22;
        ctx.fillRect(x-tw/2,y,tw,th);
      }
    }

    // roadside markers
    for(let k=0;k<18;k++){let p=((k/18)+roadOffset*.8)%1,y=horizon+(H-horizon)*(p*p),half=roadHalf(p);for(let s of [-1,1]){ctx.fillStyle=k%3===0?'#d8ff29':'#f4f0dc';ctx.fillRect(W/2+s*(half+W*.018)-2,y,4,5+p*12)}}

    // sort and draw traffic far to near
    const sorted=[...traffic].sort((a,b)=>b.z-a.z);
    for(const c of sorted){
      if(c.z>1||c.z<0)continue;
      const p=1-c.z; // 0 horizon, 1 bottom
      const y=horizon+(H-horizon)*(p*p*.92); const half=roadHalf(p);
      const x=W/2+c.lane*half*.58;
      const size=.25+p*1.15;
      carPath(x,y,W*.09*size,H*.17*size,c.color,c.type==='target'?'#d8ff29':'#ffd9a1',false);
      if(c.type==='target'&&c.z<.9){ctx.fillStyle='#d8ff29';ctx.font='800 9px Arial';ctx.textAlign='center';ctx.fillText('TARGET',x,y-H*.12*size)}
    }

    // player shadow and car
    const px=W/2+projectLane(playerX),py=H*.82;
    if(invincible<=0||Math.floor(invincible*12)%2===0){carPath(px,py,W*.105,H*.19,invincible>0?'#aab1aa':'#dbe0d5','#d8ff29',true)}

    // particles
    for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/.8);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,2+p.life*5,2+p.life*5)}ctx.globalAlpha=1;

    // damage indicators
    for(let i=0;i<3;i++){ctx.fillStyle=i<health?'#d8ff29':'rgba(255,255,255,.18)';ctx.beginPath();ctx.arc(W-28-i*15,H-20,4,0,Math.PI*2);ctx.fill()}

    ctx.restore();
  }

  function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}
  requestAnimationFrame(loop);
})();
