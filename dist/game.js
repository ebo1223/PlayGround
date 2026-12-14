(() => {
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  let W=0,H=0,dpr=1, running=false, audio=true, last=0, shake=0, flash=0;
  const keys={}, bullets=[], enemies=[], particles=[], pickups=[];
  const player={x:400,y:400,r:12,health:100,oxygen:100,ammo:12,reload:0,angle:0,sprint:false};
  let walls=[], interactables=[], objective=0, sector=1, messageTimer=0, end=false;

  function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}
  addEventListener('resize',resize);resize();

  function rand(a,b){return a+Math.random()*(b-a)}
  function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}

  function makeWorld(){
    walls=[];interactables=[];enemies.length=0;pickups.length=0;
    // ruins / frozen facility with a readable outer shell and internal corridors
    walls.push({x:-40,y:-40,w:840,h:80},{x:-40,y:-40,w:80,h:680},{x:720,y:-40,w:80,h:680},{x:-40,y:560,w:840,h:80});
    walls.push({x:150,y:120,w:180,h:30},{x:150,y:150,w:30,h:180},{x:420,y:120,w:180,h:30},{x:570,y:150,w:30,h:150});
    walls.push({x:150,y:430,w:180,h:30},{x:420,y:430,w:180,h:30},{x:330,y:300,w:30,h:160},{x:420,y:300,w:170,h:30});
    if(sector===1){player.x=80;player.y=510;objective=0;$('sector').textContent='01 / FROSTLINE';$('objective').textContent='Enter the frozen facility';interactables.push({x:650,y:510,r:28,type:'door',name:'LOCKED AIRLOCK'});
      [[260,250],[500,240],[520,380],[220,500],[650,350]].forEach(p=>enemies.push({x:p[0],y:p[1],r:13,hp:3,maxhp:3,cd:rand(.2,1),hit:0,type:'crawler'}));
    } else if(sector===2){player.x=80;player.y=80;objective=0;$('sector').textContent='02 / BLACK CHAMBER';$('objective').textContent='Restore the relay';interactables.push({x:630,y:500,r:30,type:'relay',name:'RELAY CORE'});
      [[250,180],[420,180],[600,300],[220,380],[500,470]].forEach(p=>enemies.push({x:p[0],y:p[1],r:15,hp:4,maxhp:4,cd:rand(.2,1),hit:0,type:'hunter'}));
    } else {player.x=80;player.y=80;objective=0;$('sector').textContent='03 / THE SOURCE';$('objective').textContent='Reach the signal';interactables.push({x:625,y:210,r:34,type:'source',name:'THE SOURCE'});
      [[200,250],[350,450],[520,180],[650,400],[300,350]].forEach(p=>enemies.push({x:p[0],y:p[1],r:16,hp:5,maxhp:5,cd:rand(.2,1),hit:0,type:'abomination'}));
    }
  }

  function blocked(x,y,r=12){return walls.some(w=>x+r>w.x&&x-r<w.x+w.w&&y+r>w.y&&y-r<w.y+w.h)}

  function beep(freq,duration,type='sine',gain=.025){if(!audio)return;try{const ac=beep.ac||(beep.ac=new (AudioContext||webkitAudioContext));const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+duration);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+duration)}catch(e){}}

  function update(dt){
    if(!running||end)return;
    let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
    const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;player.sprint=!!keys.shift;const speed=player.sprint?175:115;
    let nx=player.x+dx*speed*dt,ny=player.y+dy*speed*dt;if(!blocked(nx,player.y))player.x=nx;if(!blocked(player.x,ny))player.y=ny;
    if(player.sprint&&Math.hypot(dx,dy)){player.oxygen=Math.max(0,player.oxygen-dt*2)}else player.oxygen=Math.min(100,player.oxygen+dt*.8);
    for(const b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(b.life<0)b.dead=true;for(const w of walls){if(b.x>w.x&&b.x<w.x+w.w&&b.y>w.y&&b.y<w.y+w.h)b.dead=true}}
    for(const e of enemies){if(e.hit>0)e.hit-=dt;e.cd-=dt;let ex=e.x-player.x,ey=e.y-player.y,l=Math.hypot(ex,ey)||1;if(l<330){const sp=(e.type==='crawler'?42:e.type==='hunter'?58:48);e.x-=ex/l*sp*dt;e.y-=ey/l*sp*dt;if(blocked(e.x,e.y,e.r)){e.x+=ex/l*sp*dt;e.y+=ey/l*sp*dt}if(l<115&&e.cd<=0){e.cd=rand(.8,1.5);player.health-=e.type==='abomination'?12:8;shake=8;flash=.25;beep(70,.12,'sawtooth','.04')}}
      for(const b of bullets){if(!b.dead&&dist(b,e)<e.r+5){b.dead=true;e.hp--;e.hit=.12;shake=2;beep(120,.05,'square','.018');if(e.hp<=0){e.dead=true;for(let i=0;i<8;i++)particles.push({x:e.x,y:e.y,vx:rand(-80,80),vy:rand(-80,80),life:rand(.3,.7),color:e.hit?'#e4d8a2':'#87bac0'})}}}
    }
    for(let i=bullets.length-1;i>=0;i--)if(bullets[i].dead)bullets.splice(i,1);
    for(let i=enemies.length-1;i>=0;i--)if(enemies[i].dead)enemies.splice(i,1);
    for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}
    for(let i=particles.length-1;i>=0;i--)if(particles[i].life<=0)particles.splice(i,1);
    if(player.ammo===0&&player.reload>0){player.reload-=dt;if(player.reload<=0){player.ammo=12;beep(300,.05)}}
    if(player.health<=0)finish(false);
    shake*=.82;if(flash>0)flash-=dt;if(messageTimer>0)messageTimer-=dt;
    updateHud();
  }

  function updateHud(){
    $('health-bar').style.width=player.health+'%';$('health-text').textContent=Math.ceil(player.health);$('oxygen-bar').style.width=player.oxygen+'%';$('oxygen-text').textContent=Math.ceil(player.oxygen);$('ammo').textContent=player.ammo;
  }

  function shoot(){if(!running||end||player.reload>0)return;if(player.ammo<=0){reload();return}player.ammo--;beep(180,.07,'sawtooth','.035');
    const speed=520;bullets.push({x:player.x+Math.cos(player.angle)*18,y:player.y+Math.sin(player.angle)*18,vx:Math.cos(player.angle)*speed,vy:Math.sin(player.angle)*speed,life:1.2,dead:false});for(let i=0;i<3;i++)particles.push({x:player.x+Math.cos(player.angle)*20,y:player.y+Math.sin(player.angle)*20,vx:Math.cos(player.angle)*rand(50,130)+rand(-20,20),vy:Math.sin(player.angle)*rand(50,130)+rand(-20,20),life:.12,color:'#ffd27a'});
  }
  function reload(){if(player.reload<=0&&player.ammo<12){player.reload=1.1;beep(220,.08);$('message').textContent='RECHARGING…';messageTimer=1}}

  function interact(){
    for(const q of interactables){if(dist(player,q)<q.r+25){if(q.type==='door'||q.type==='relay'||q.type==='source'){if(enemies.length===0){sector++;if(sector>3)finish(true);else{makeWorld();showMessage(sector===2?'RELAY RESTORED':'THE SOURCE IS OPEN')}}else showMessage(`HOSTILES REMAIN — ${enemies.length}`)}}}
  }

  function showMessage(t){$('message').textContent=t;messageTimer=3}

  function draw(){
    ctx.clearRect(0,0,W,H);const scale=Math.min(W/800,H/600);const ox=(W-800*scale)/2,oy=(H-600*scale)/2;
    ctx.save();ctx.translate(ox+(shake?rand(-shake,shake):0),oy+(shake?rand(-shake,shake):0));ctx.translate(0,0);ctx.scale(scale,scale);
    // base
    let grd=ctx.createRadialGradient(400,300,30,400,300,500);grd.addColorStop(0,'#273638');grd.addColorStop(1,'#10191a');ctx.fillStyle=grd;ctx.fillRect(-100,-100,1000,800);
    ctx.strokeStyle='rgba(127,166,167,.08)';ctx.lineWidth=1;for(let x=0;x<800;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,600);ctx.stroke()}for(let y=0;y<600;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(800,y);ctx.stroke()}
    // ice cracks
    ctx.strokeStyle='rgba(155,205,207,.14)';ctx.lineWidth=2;for(let i=0;i<18;i++){let x=rand(0,800),y=rand(0,600);ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<5;j++){x+=rand(-30,30);y+=rand(-20,25);ctx.lineTo(x,y)}ctx.stroke()}
    // walls
    for(const w of walls){ctx.fillStyle='#1a2829';ctx.fillRect(w.x,w.y,w.w,w.h);ctx.strokeStyle='#3c5354';ctx.strokeRect(w.x+2,w.y+2,w.w-4,w.h-4);ctx.fillStyle='rgba(164,205,204,.08)';ctx.fillRect(w.x,w.y,w.w,3)}
    // interactables
    for(const q of interactables){ctx.save();ctx.translate(q.x,q.y);ctx.strokeStyle=q.type==='source'?'#efaa55':'#85bdc0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,q.r,0,Math.PI*2);ctx.stroke();ctx.setLineDash([5,7]);ctx.beginPath();ctx.arc(0,0,q.r+8,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#789';ctx.beginPath();ctx.rect(-8,-12,16,24);ctx.fill();ctx.restore()}
    // pickups / particles
    for(const p of particles){ctx.globalAlpha=Math.max(p.life,0);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3)}ctx.globalAlpha=1;
    // enemies
    for(const e of enemies){ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle=e.hit>0?'#dfe3d1':'#27393a';ctx.beginPath();ctx.moveTo(-e.r,10);ctx.lineTo(-8,-e.r);ctx.lineTo(9,-e.r*.8);ctx.lineTo(e.r,8);ctx.closePath();ctx.fill();ctx.strokeStyle='#7b9b9b';ctx.stroke();ctx.fillStyle='#ff644d';ctx.fillRect(-5,-2,3,3);ctx.fillRect(3,-2,3,3);ctx.restore()}
    // bullets
    ctx.strokeStyle='#ffe0a0';ctx.lineWidth=2;for(const b of bullets){ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-Math.cos(Math.atan2(b.vy,b.vx))*12,b.y-Math.sin(Math.atan2(b.vy,b.vx))*12);ctx.stroke()}
    // player
    ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);ctx.fillStyle='#bccbca';ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#35494a';ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d6e1df';ctx.fillRect(7,-3,18,6);ctx.restore();
    ctx.restore();
    // vignette
    let v=ctx.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.75);v.addColorStop(0,'transparent');v.addColorStop(1,'rgba(0,8,9,.72)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    if(flash>0){ctx.fillStyle=`rgba(255,70,45,${flash})`;ctx.fillRect(0,0,W,H)}
    if(messageTimer>0)$('message').style.opacity=Math.min(1,messageTimer);else $('message').style.opacity=0;
  }

  function loop(t){const dt=Math.min((t-last)/1000,.033);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);

  function finish(win){end=true;if(win){$('end-kicker').textContent='EXPEDITION COMPLETE';$('end-title').textContent='THE SIGNAL IS SILENT';$('end-copy').textContent='You reached the source beneath the ice. For the first time in 38 years, it answered in your voice.'}else{$('end-kicker').textContent='EXPEDITION TERMINATED';$('end-title').textContent='LOST TO THE FROST';$('end-copy').textContent='The route closes behind you. Another signal will wait beneath the ice.'}$('end').classList.remove('hidden')}

  canvas.addEventListener('mousedown',e=>{if(!running)return;const r=canvas.getBoundingRect?.()});
  addEventListener('mousemove',e=>{const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/800,r.height/600),ox=(r.width-800*scale)/2,oy=(r.height-600*scale)/2;player.angle=Math.atan2((e.clientY-r.top-oy)/scale-player.y,(e.clientX-r.left-ox)/scale-player.x)});
  addEventListener('mousedown',()=>{if(running)shoot()});
  addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')interact();if(e.key.toLowerCode==='KeyR')reload();if(e.key.toLowerCase()==='r')reload();});
  addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  $('start').addEventListener('click',()=>{ $('menu').style.display='none';$('hud').classList.remove('hidden');running=true;makeWorld();showMessage('SECTOR 01 — FROSTLINE');beep(80,.5,'triangle','.03')});
  $('restart').addEventListener('click',()=>location.reload());
  $('audio').addEventListener('click',()=>{audio=!audio;$('audio').querySelector('span').textContent=audio?'ON':'OFF'});
})();
