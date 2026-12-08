(() => {
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const crosshair = document.getElementById('crosshair'), menu = document.getElementById('menu'), pause = document.getElementById('pause');
  const $ = id => document.getElementById(id);
  let W=innerWidth,H=innerHeight,DPR=Math.min(devicePixelRatio||1,2), running=false, paused=false, last=0;
  let mouse={x:W/2,y:H/2,down:false}, keys={}, camera={x:0,y:0};
  const world={w:1800,h:1100};
  let player, enemies=[], bullets=[], particles=[], texts=[], wave=1,kills=0,shake=0;
  const walls=[
    {x:350,y:220,w:260,h:45},{x:350,y:265,w:45,h:220},{x:1190,y:220,w:260,h:45},{x:1405,y:265,w:45,h:220},
    {x:350,y:820,w:260,h:45},{x:350,y:600,w:45,h:220},{x:1190,y:820,w:260,h:45},{x:1405,y:600,w:45,h:220},
    {x:760,y:430,w:280,h:55},{x:760,y:615,w:280,h:55},{x:760,y:485,w:55,h:130},{x:985,y:485,w:55,h:130}
  ];

  function resize(){W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}
  addEventListener('resize',resize);resize();

  function reset(){
    player={x:900,y:550,r:18,hp:100,angle:0,ammo:12,reserve:72,reloading:false,fireDelay:0};
    enemies=[];bullets=[];particles=[];texts=[];wave=1;kills=0;shake=0;
    spawnWave();updateHUD();
  }
  function spawnWave(){
    const count=4+wave*2;
    for(let i=0;i<count;i++){
      let p;
      do{p={x:120+Math.random()*1560,y:120+Math.random()*860};}while(Math.hypot(p.x-player.x,p.y-player.y)<300);
      enemies.push({x:p.x,y:p.y,r:17,hp:45+wave*8,maxHp:45+wave*8,angle:0,shoot:Math.random()*90,speed:58+wave*3,flash:0,hit:0,core:{x:p.x,y:p.y}});
    }
  }
  function updateHUD(){
    $('hpText').textContent=Math.max(0,Math.ceil(player.hp));$('hpBar').style.width=Math.max(0,player.hp)+'%';
    $('ammo').textContent=player.ammo;$('reserve').textContent=player.reserve;$('kills').textContent=kills+' ELIMINATIONS';$('waveName').textContent='WAVE '+String(wave).padStart(2,'0');
  }

  function worldMouse(){return{x:mouse.x+camera.x,y:mouse.y+camera.y}}
  function circleRect(cx,cy,r,rect){const x=Math.max(rect.x,Math.min(cx,rect.x+rect.w)),y=Math.max(rect.y,Math.min(cy,rect.y+rect.h));return (cx-x)**2+(cy-y)**2<r*r}
  function blocked(x,y,r){if(x-r<20||y-r<20||x+r>world.w-20||y+r>world.h-20)return true;return walls.some(w=>circleRect(x,y,r,w))}

  function start(){reset();menu.classList.add('hidden');pause.classList.add('hidden');running=true;paused=false;last=performance.now();canvas.requestPointerLock?.();}
  function resume(){paused=false;pause.classList.add('hidden');canvas.requestPointerLock?.();last=performance.now()}
  $('startBtn').onclick=start;$('resumeBtn').onclick=resume;
  addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key==='Enter'&&(!running||paused)&&menu.classList.contains('hidden')===false)start();if(e.key.toLowerCase()==='r')reload();if(e.key==='Escape'&&running){paused=!paused;pause.classList.toggle('hidden',!paused);document.exitPointerLock?.()}});
  addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  canvas.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;crosshair.style.left=e.clientX+'px';crosshair.style.top=e.clientY+'px'});
  canvas.addEventListener('mousedown',e=>{if(e.button===0)mouse.down=true});addEventListener('mouseup',e=>{if(e.button===0)mouse.down=false});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('pointermove',e=>{if(!running)return;crosshair.style.left=e.clientX+'px';crosshair.style.top=e.clientY+'px'});

  function reload(){if(player.reloading||player.ammo===12||player.reserve<=0)return;player.reloading=true;setTimeout(()=>{if(!running)return;const n=Math.min(12-player.ammo,player.reserve);player.ammo+=n;player.reserve-=n;player.reloading=false;updateHUD()},850)}

  function shoot(){
    if(player.reloading||player.ammo<=0){if(player.ammo<=0)reload();return}
    player.ammo--;player.fireDelay=.11;updateHUD();shake=5;
    const a=player.angle+(Math.random()-.5*.04)*.025, sx=player.x+Math.cos(a)*26,sy=player.y+Math.sin(a)*26;
    bullets.push({x:sx,y:sy,vx:Math.cos(a)*950,vy:Math.sin(a)*950,life:.8,friend:true,trail:[]});
    for(let i=0;i<4;i++)particles.push({x:sx,y:sy,vx:Math.cos(a)*80+(Math.random()-.5)*180,vy:Math.sin(a)*80+(Math.random()-.5)*180,life:.15,max:.15,color:'#ffc27a',size:2+Math.random()*3});
  }

  function enemyShoot(e){
    const a=Math.atan2(player.y-e.y,player.x-e.x)+(Math.random()-.5)*.12;
    bullets.push({x:e.x+Math.cos(a)*20,y:e.y+Math.sin(a)*20,vx:Math.cos(a)*430,vy:Math.sin(a)*430,life:1.7,friend:false,trail:[]});
  }

  function hitEnemy(e,dist,wasCrit){
    e.hp-=wasCrit?80:28;e.hit=.12;shake=wasCrit?7:3;
    const angle=Math.atan2(player.y-e.y,player.x-e.x);
    for(let i=0;i<(wasCrit?14:7);i++)particles.push({x:e.x,y:e.y,vx:Math.cos(angle+Math.random()*6)*120*(Math.random()+.3),vy:Math.sin(angle+Math.random()*6)*120*(Math.random()+.3),life:.35,max:.35,color:wasCrit?'#ff3b27':'#d9d3c4',size:2+Math.random()*4});
    if(wasCrit){texts.push({x:e.x,y:e.y-26,text:'CRITICAL',life:.8,max:.8,color:'#ff3b27'});toast('CRITICAL HIT')}
    if(e.hp<=0){kills++;updateHUD();for(let i=0;i<18;i++)particles.push({x:e.x,y:e.y,vx:(Math.random()-.5)*280,vy:(Math.random()-.5)*280,life:.7,max:.7,color:i%3?'#ff3b27':'#242729',size:2+Math.random()*5});}
  }
  function toast(t){const el=$('toast');el.textContent=t;el.classList.remove('show');void el.offsetWidth;el.classList.add('show')}

  function update(dt){
    if(!running||paused)return;
    const wm=worldMouse();player.angle=Math.atan2(wm.y-player.y,wm.x-player.x);
    let dx=(keys.d?1:0)-(keys.a?1:0),dy=(keys.s?1:0)-(keys.w?1:0);
    if(dx||dy){const l=Math.hypot(dx,dy);dx/=l;dy/=l;const nx=player.x+dx*210*dt,ny=player.y+dy*210*dt;if(!blocked(nx,player.y,player.r))player.x=nx;if(!blocked(player.x,ny,player.r))player.y=ny}
    player.fireDelay-=dt;
    if(mouse.down&&player.fireDelay<=0)shoot();

    camera.x+=(player.x-W/2-camera.x)*.12;camera.y+=(player.y-H/2-camera.y)*.12;
    camera.x=Math.max(0,Math.min(world.w-W,camera.x));camera.y=Math.max(0,Math.min(world.h-H,camera.y));

    for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];
      e.angle=Math.atan2(player.y-e.y,player.x-e.x);e.flash-=dt;e.hit-=dt;e.shoot-=dt;
      const d=Math.hypot(player.x-e.x,player.y-e.y);
      if(d>210){const nx=e.x+Math.cos(e.angle)*e.speed*dt,ny=e.y+Math.sin(e.angle)*e.speed*dt;if(!blocked(nx,e.y,e.r))e.x=nx;if(!blocked(e.x,ny,e.r))e.y=ny}else if(d<150){e.x-=Math.cos(e.angle)*e.speed*.5*dt;e.y-=Math.sin(e.angle)*e.speed*.5*dt}
      if(e.shoot<=0&&d<720){enemyShoot(e);e.shoot=1.1+Math.random()*1.1-wave*.04}
      if(e.hp<=0)enemies.splice(i,1);
    }
    if(enemies.length===0){wave++;toast('WAVE '+String(wave).padStart(2,'0'));spawnWave();player.reserve=Math.min(120,player.reserve+18);updateHUD()}

    for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.trail.push({x:b.x,y:b.y});if(b.trail.length>5)b.trail.shift();b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
      if(b.friend){for(const e of enemies){if(Math.hypot(b.x-e.x,b.y-e.y)<e.r){const crit=Math.hypot(b.x-(e.x+Math.cos(e.angle+Math.PI*.5)*8),b.y-(e.y+Math.sin(e.angle+Math.PI*.5)*8))<12;hitEnemy(e,Math.hypot(b.x-e.x,b.y-e.y),crit);b.life=0;break}}}
      else if(Math.hypot(b.x-player.x,b.y-player.y)<player.r){player.hp-=9+wave*.5;shake=12;damageFlash();b.life=0;updateHUD();if(player.hp<=0)gameOver()}
      if(walls.some(w=>b.x>w.x&&b.x<w.x+w.w&&b.y>w.y&&b.y<w.y+w.h)||b.x<0||b.y<0||b.x>world.w||b.y>world.h)b.life=0;
      if(b.life<=0)bullets.splice(i,1);
    }
    for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.94;p.vy*=.94;p.life-=dt;if(p.life<=0)particles.splice(i,1)}
    for(let i=texts.length-1;i>=0;i--){texts[i].y-=24*dt;texts[i].life-=dt;if(texts[i].life<=0)texts.splice(i,1)}
    shake*=.85;
  }
  function damageFlash(){const el=$('damageFlash');el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit')}
  function draw(){
    ctx.save();if(shake)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);ctx.fillStyle='#15191a';ctx.fillRect(-10,-10,W+20,H+20);
    ctx.translate(-camera.x,-camera.y);
    ctx.fillStyle='#1c2021';ctx.fillRect(0,0,world.w,world.h);
    ctx.strokeStyle='rgba(220,225,220,.035)';ctx.lineWidth=1;for(let x=0;x<=world.w;x+=50){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,world.h);ctx.stroke()}for(let y=0;y<=world.w;y+=50){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(world.w,y);ctx.stroke()}
    ctx.fillStyle='rgba(255,255,255,.018)';for(let x=0;x<world.w;x+=100)for(let y=0;y<world.h;y+=100){ctx.fillRect(x+1,y+1,98,98)}
    // danger markings
    ctx.strokeStyle='rgba(255,59,39,.16)';ctx.lineWidth=3;ctx.setLineDash([12,16]);ctx.strokeRect(20,20,world.w-40,world.h-40);ctx.setLineDash([]);

    for(const w of walls){ctx.fillStyle='#303536';ctx.fillRect(w.x,w.y,w.w,w.h);ctx.fillStyle='#25292a';ctx.fillRect(w.x+5,w.y+5,w.w-10,4);ctx.fillStyle='rgba(255,255,255,.025)';ctx.fillRect(w.x+5,w.y+w.h-8,w.w-10,3)}

    for(const b of bullets){ctx.strokeStyle=b.friend?'rgba(255,220,160,.8)':'rgba(255,59,39,.9)';ctx.lineWidth=b.friend?2:3;ctx.beginPath();const b0=b.trail[0];if(b0)ctx.moveTo(b0.x,b0.y);ctx.lineTo(b.x,b.y);ctx.stroke()}

    for(const e of enemies){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);
      ctx.fillStyle=e.hit>0?'#d9d4c8':'#3b4142';ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(-12,-15);ctx.lineTo(-18,0);ctx.lineTo(-12,15);ctx.closePath();ctx.fill();
      ctx.fillStyle='#252929';ctx.fillRect(-15,-10,20,20);ctx.fillStyle='#ff3b27';ctx.beginPath();ctx.arc(9,0,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(9,0,3,0,Math.PI*2);ctx.fill();ctx.restore();
      ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(e.x-20,e.y-29,40,3);ctx.fillStyle='#ff3b27';ctx.fillRect(e.x-20,e.y-29,40*Math.max(0,e.hp/e.maxHp),3)
    }

    ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);ctx.fillStyle='#d9d4c8';ctx.beginPath();ctx.moveTo(19,0);ctx.lineTo(-12,-13);ctx.lineTo(-17,0);ctx.lineTo(-12,13);ctx.closePath();ctx.fill();ctx.fillStyle='#ff3b27';ctx.fillRect(8,-3,20,6);ctx.fillStyle='#7d8584';ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#252929';ctx.beginPath();ctx.arc(-3,0,7,0,Math.PI*2);ctx.fill();ctx.restore();

    for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size)}ctx.globalAlpha=1;
    ctx.textAlign='center';ctx.font='700 14px Rajdhani';for(const t of texts){ctx.globalAlpha=Math.max(0,t.life/t.max);ctx.fillStyle=t.color;ctx.fillText(t.text,t.x,t.y)}ctx.globalAlpha=1;
    ctx.restore();
  }

  function loop(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);draw();requestAnimationFrame(loop)}
  reset();crosshair.style.left=W/2+'px';crosshair.style.top=H/2+'px';requestAnimationFrame(loop);

  function gameOver(){running=false;paused=false;menu.classList.remove('hidden');menu.querySelector('.eyebrow').textContent='MISSION TERMINATED · '+kills+' ELIMINATIONS';menu.querySelector('h1').innerHTML='SIGNAL<br/><em>LOST</em>';menu.querySelector('p').innerHTML='The sector has been overrun.'+'<br/>Final wave: '+wave;$('startBtn').querySelector('span').textContent='REDEPLOY';document.exitPointerLock?.()}
})();