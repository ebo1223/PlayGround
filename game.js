(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let W=0,H=0,DPR=1;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  const world={w:2600,h:1500};
  const player={x:520,y:620,r:17,angle:0,oxygen:100,health:100,inv:0,tilt:0};
  const shards=[];
  const enemies=[];
  const particles=[];
  const bubbles=[];
  let camera={x:0,y:0};
  let started=false,paused=false,won=false,dead=false,time=0,shake=0,flash=0;
  let collected=0,mode='swim',message='',messageTime=0;

  const rocks=[
    [0,960,680,540],[650,1160,430,340],[980,1080,450,420],[1430,1180,430,320],[1830,1050,770,450],
    [0,0,260,800],[230,0,320,510],[520,0,420,350],[940,0,370,420],[1300,0,430,360],[1720,0,410,470],[2130,0,470,620]
  ];
  const cave=[{x:1860,y:730,r:145},{x:2050,y:870,r:100},{x:2250,y:660,r:155}];
  const stations=[{x:520,y:620,n:'ABANDONED RIG',done:false},{x:2240,y:760,n:'DEEP RELAY',done:false}];

  for(let i=0;i<5;i++) shards.push({x:850+i*310,rnd:rnd(0,99),y:760+Math.sin(i*1.7)*170,got:false,pulse:rnd(0,6)});
  for(let i=0;i<10;i++) enemies.push({x:rnd(800,2350),y:rnd(500,1050),base:rnd(500,1050),vx:rnd(-25,25),phase:rnd(0,9),size:rnd(22,38),type:i%3});
  for(let i=0;i<70;i++) bubbles.push({x:rnd(0,2600),y:rnd(0,1500),r:rnd(1,4),s:rnd(8,28),p:rnd(0,10)});

  function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}
  addEventListener('resize',resize);resize();

  const keys={};
  addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '){e.prevent.preventDefault();if(!started||dead||won)return;if(paused)paused=false}if(e.key.toLowerCase()==='p')paused=!paused});
  addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  canvas.addEventListener('pointerdown',e=>{if(!started){started=true;return} if(dead||won){reset();return} const r=canvas.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top});
  canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingCanvasRect?.() || canvas.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top});
  const pointer={x:W/2,y:H/2,active:false};
  canvas.addEventListener('pointerenter',()=>pointer.active=true);canvas.addEventListener('pointerleave',()=>pointer.active=false);

  function reset(){Object.assign(player,{x:520,y:620,r:17,oxygen:100,health:100,inv:0,tilt:0});collected=0;won=false;dead=false;paused=false;time=0;shards.forEach(s=>s.got=false);started=true}

  function collidesRock(x,y){for(const r of rocks){if(x>r[0]&&x<r[0]+r[2]&&y>r[1]&&y<r[1]+r[3])return true}return false}

  function update(dt){
    if(!started||paused||dead||won)return;
    time+=dt;
    let dx=0,dy=0;
    if(keys.arrowleft||keys.a)dx--; if(keys.arrowright||keys.d)dx++; if(keys.arrowup||keys.w)dy--; if(keys.arrowdown||keys.s)dy++;
    if(pointer.active&&pointer.x>0){const wx=pointer.x+camera.x,wy=pointer.y+camera.y;const ad=Math.atan2(wy-player.y,wx-player.x);if(Math.hypot(wx-player.x,wy-player.y)>35){dx=Math.cos(ad);dy=Math.sin(ad)}}
    const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
    const boost=keys.shift?250:165;
    const nx=player.x+dx*boost*dt,ny=player.y+dy*boost*dt;
    if(!collidesRock(nx,player.y))player.x=clamp(nx,30,world.w-30);if(!collidesRock(player.x,ny))player.y=clamp(ny,30,world.h-30);
    if(dx||dy){player.angle=Math.atan2(dy,dx);player.tilt+=(dx-player.tilt)*dt*6;if(Math.random()<.25)particles.push({x:player.x-Math.cos(player.angle)*15,y:player.y-Math.sin(player.angle)*15,vx:rnd(-35,5),vy:rnd(-12,12),life:1,r:rnd(1,3)})}

    player.oxygen-=dt*(keys.shift?.75:0.55); if(player.oxygen<0){player.oxygen=0;player.health-=dt*7}
    if(player.inv>0)player.inv-=dt;
    if(player.health<=0){player.health=0;dead=true}

    for(const s of shards){if(!s.got&&Math.hypot(player.x-s.x,player.y-s.y)<32){s.got=true;collected++;message='SINGULARITY SHARD ACQUIRED';messageTime=3;player.oxygen=Math.min(100,player.oxygen+18);for(let i=0;i<18;i++)particles.push({x:s.x,y:s.y,vx:rnd(-70,70),vy:rnd(-70,70),life:rnd(.5,1.4),r:rnd(1,4),gold:true})}}
    for(const e of enemies){e.x+=e.vx*dt+Math.sin(time*0.8+e.phase)*8*dt;e.y=e.base+Math.sin(time*1.1+e.phase)*75;if(e.x<700)e.vx=Math.abs(e.vx);if(e.x>2500)e.vx=-Math.abs(e.vx);if(Math.hypot(player.x-e.x,player.y-e.y)<e.size+18&&player.inv<=0){player.health-=18;player.inv=1.5;shake=.45;flash=.35;const a=Math.atan2(player.y-e.y,player.x-e.x);player.x+=Math.cos(a)*55;player.y+=Math.sin(a)*55}}
    if(collected===5){const d=Math.hypot(player.x-2240,player.y-760);if(d<90){won=true;message='THE DEEP REMEMBERS YOUR NAME';messageTime=99}}
    if(player.y>1120){player.oxygen=Math.min(100,player.oxygen+dt*3)}
    for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.99;p.vy*=.99;p.life-=dt}
    for(let i=particles.length-1;i>=0;i--)if(particles[i].life<=0)particles.splice(i,1);
    if(messageTime>0)messageTime-=dt;if(shake>0)shake-=dt;if(flash>0)flash-=dt;
    const tx=clamp(player.x-W/2,0,world.w-W),ty=clamp(player.y-H/2,0,world.h-H);camera.x+=(tx-camera.x)*Math.min(1,dt*5);camera.y+=(ty-camera.y)*Math.min(1,dt*5);
  }

  function sx(x){return x-camera.x+(shake?rnd(-shake*12,shake*12):0)}
  function sy(y){return y-camera.y+(shake?rnd(-shake*12,shake*12):0)}

  function drawBg(){
    const grd=ctx.createLinearGradient(0,0,0,H);grd.addColorStop(0,'#092c43');grd.addColorStop(.55,'#071a29');grd.addColorStop(1,'#02070c');ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.translate(-camera.x*.18,-camera.y*.1);
    ctx.globalAlpha=.12;ctx.fillStyle='#77b9be';for(let i=0;i<12;i++){ctx.beginPath();ctx.moveTo(i*260,0);ctx.lineTo(i*260+120,H*1.5);ctx.lineTo(i*260+180,H*1.5);ctx.lineTo(i*260+70,0);ctx.fill()}ctx.restore();
    for(const b of bubbles){let y=(b.y-time*b.s+world.h)%world.h;ctx.globalAlpha=.25;ctx.strokeStyle='#a9dde2';ctx.lineWidth=1;ctx.beginPath();ctx.arc(sx(b.x+Math.sin(time+b.p)*8),sy(y),b.r,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=1;
  }

  function drawWorld(){
    // seabed and cave walls
    ctx.fillStyle='#071018';for(const r of rocks){ctx.beginPath();ctx.moveTo(sx(r[0]),sy(r[1]+40));ctx.lineTo(sx(r[0]+r[2]*.15),sy(r[1]-80));ctx.lineTo(sx(r[0]+r[2]*.45),sy(r[1]-20));ctx.lineTo(sx(r[0]+r[2]*.7),sy(r[1]-100));ctx.lineTo(sx(r[0]+r[2]),sy(r[1]+20));ctx.lineTo(sx(r[0]+r[2]),sy(r[1]+r[3]+150));ctx.lineTo(sx(r[0]),sy(r[1]+r[3]+150));ctx.closePath();ctx.fill();
      ctx.strokeStyle='#102e38';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx(r[0]),sy(r[1]+40));ctx.lineTo(sx(r[0]+r[2]*.15),sy(r[1]-80));ctx.lineTo(sx(r[0]+r[2]*.45),sy(r[1]-20));ctx.lineTo(sx(r[0]+r[2]*.7),sy(r[1]-100));ctx.lineTo(sx(r[0]+r[2]),sy(r[1]+20));ctx.stroke()}
    // station
    ctx.save();ctx.translate(sx(2240),sy(760));ctx.fillStyle='#17313a';ctx.fillRect(-78,-22,156,44);ctx.strokeStyle='#7da9a7';ctx.lineWidth=3;ctx.strokeRect(-78,-22,156,44);ctx.fillStyle=collected===5?'#79e7c1':'#6a3435';ctx.beginPath();ctx.arc(0,-10,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#b9d8d1';ctx.font='14px Georgia';ctx.textAlign='center';ctx.fillText('DEEP RELAY',0,-38);ctx.restore();
    // kelp/silhouettes
    ctx.strokeStyle='#0b342e';ctx.lineWidth=7;ctx.lineCap='round';for(let i=0;i<35;i++){let x=70+i*74;let y=1120+Math.sin(i)*25;ctx.beginPath();ctx.moveTo(sx(x),sy(y));ctx.bezierCurveTo(sx(x+Math.sin(time+i)*18),sy(y-55),sx(x-20),sy(y-100),sx(x+20),sy(y-145));ctx.stroke()}
    // shards
    for(const s of shards){if(s.got)continue;let x=sx(s.x),y=sy(s.y+Math.sin(time*1.4+s.pulse)*8);ctx.save();ctx.translate(x,y);ctx.rotate(time*.8+s.pulse);ctx.shadowBlur=18;ctx.shadowColor='#ffcf70';ctx.fillStyle='#ffd66d';ctx.beginPath();for(let i=0;i<6;i++){let a=i*Math.PI/3,r=i%2?14:7;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fill();ctx.restore()}
    // enemies
    for(const e of enemies){let x=sx(e.x),y=sy(e.y);ctx.save();ctx.translate(x,y);ctx.scale(e.vx<0?-1:1,1);ctx.fillStyle=e.type===0?'#1c2c3d':e.type===1?'#3b2736':'#263d36';ctx.beginPath();ctx.moveTo(-e.size*.9,0);ctx.quadraticCurveTo(-e.size*.3,-e.size*.8,e.size*.7,-e.size*.2);ctx.quadraticCurveTo(e.size,-e.size*.05,e.size*.7,e.size*.55);ctx.quadraticCurveTo(-e.size*.2,e.size*.7,-e.size*.9,0);ctx.fill();ctx.fillStyle='#91aeb2';ctx.beginPath();ctx.arc(e.size*.35,-e.size*.15,3,0,7);ctx.fill();ctx.restore()}
    // particles
    for(const p of particles){ctx.globalAlpha=clamp(p.life,0,1);ctx.fillStyle=p.gold?'#ffe39a':'#bce5df';ctx.beginPath();ctx.arc(sx(p.x),sy(p.y),p.r,0,7);ctx.fill()}ctx.globalAlpha=1;
  }

  function drawSub(){ctx.save();ctx.translate(sx(player.x),sy(player.y));ctx.rotate(player.angle);if(player.inv>0&&Math.floor(time*12)%2===0)ctx.globalAlpha=.35;
    ctx.fillStyle='#d0b96f';ctx.beginPath();ctx.ellipse(0,0,25,13,0,0,7);ctx.fill();ctx.fillStyle='#a69358';ctx.fillRect(-10,-15,20,5);ctx.fillStyle='#172c36';ctx.beginPath();ctx.ellipse(-2,-2,10,7,0,0,7);ctx.fill();ctx.fillStyle='#68b5bb';ctx.beginPath();ctx.arc(-2,-3,5,0,7);ctx.fill();ctx.fillStyle='#9d9b78';ctx.beginPath();ctx.moveTo(-20,4);ctx.lineTo(-34,0);ctx.lineTo(-20,-8);ctx.fill();ctx.restore()
  }

  function drawHud(){
    ctx.fillStyle='rgba(4,12,18,.72)';ctx.fillRect(20,18,250,92);ctx.strokeStyle='#4d7779';ctx.lineWidth=1;ctx.strokeRect(20,18,250,92);
    ctx.fillStyle='#c8d7cd';ctx.font='15px Georgia';ctx.fillText('O₂  ',36,44);ctx.fillStyle='#4eafb0';ctx.fillRect(72,34,130*(player.oxygen/100),13);ctx.strokeStyle='#87b4ad';ctx.strokeRect(72,34,130,13);
    ctx.fillStyle='#c8d7cd';ctx.fillText('HULL',36,68);ctx.fillStyle=player.health>35?'#93c3a2':'#b95e5e';ctx.fillRect(72,58,130*(player.health/100),13);ctx.strokeStyle='#87b4ad';ctx.strokeRect(72,58,130,13);
    ctx.fillStyle='#d6c47e';ctx.font='14px Georgia';ctx.fillText(`SHARDS  ${collected} / 5`,36,94);
    ctx.fillStyle='rgba(4,12,18,.6)';ctx.fillRect(W-186,18,166,42);ctx.fillStyle='#b8cbd0';ctx.font='13px Georgia';ctx.textAlign='right';ctx.fillText('DEPTH  '+Math.round(player.y/4)+' M',W-34,44);
    ctx.textAlign='left';
    if(messageTime>0){ctx.fillStyle='rgba(3,10,15,.82)';ctx.fillRect(W/2-210,H-105,420,52);ctx.strokeStyle='#657f7f';ctx.strokeRect(W/2-210,H-105,420,52);ctx.fillStyle='#dfd092';ctx.font='17px Georgia';ctx.textAlign='center';ctx.fillText(message,W/2,H-73);ctx.textAlign='left'}
  }

  function drawCover(title,sub,button){ctx.fillStyle='rgba(2,8,13,.72)';ctx.fillRect(0,0,W,H);ctx.fillStyle='#d1c18a';ctx.textAlign='center';ctx.font='58px Georgia';ctx.fillText(title,W/2,H*.35);ctx.strokeStyle='#5f8584';ctx.beginPath();ctx.moveTo(W/2-150,H*.35+30);ctx.lineTo(W/2+150,H*.35+30);ctx.stroke();ctx.fillStyle='#a8bbb9';ctx.font='17px Georgia';ctx.fillText(sub,W/2,H*.35+75);ctx.fillStyle='#d3be78';ctx.fillRect(W/2-105,H*.35+115,210,50);ctx.fillStyle='#081419';ctx.font='bold 16px Georgia';ctx.fillText(button,W/2,H*.35+147);ctx.textAlign='left'}

  function render(){drawBg();drawWorld();drawSub();drawHud();if(flash>0){ctx.fillStyle=`rgba(170,60,50,${flash})`;ctx.fillRect(0,0,W,H)}if(!started)drawCover('MYSTERY OF THE DEEP','A lost signal waits beneath the trench','ENTER THE TRENCH');else if(paused)drawCover('DIVE PAUSED','Press P or click to continue','RESUME');else if(dead)drawCover('THE SEA CLAIMS ANOTHER','The station fell silent — and so did you','TRY AGAIN');else if(won)drawCover('SIGNAL RESTored'.toUpperCase(),'You found the truth in the abyss','DIVE AGAIN');}

  canvas.addEventListener('click',e=>{if(paused)paused=false});
  let last=performance.now();function loop(now){let dt=Math.min(.033,(now-last)/1000);last=now;update(dt);render();requestAnimationFrame(loop)}requestAnimationFrame(loop);
})();
