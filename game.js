(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  let W=0,H=0,DPR=1;
  function resize(){ DPR=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight; canvas.width=W*DPR; canvas.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0); }
  addEventListener('resize',resize); resize();

  const keys={};
  addEventListener('keydown',e=>{ keys[e.code]=true; if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.prevent.preventDefault?.(); if(e.code==='Enter'&&state==='over')reset(); });
  addEventListener('keyup',e=>keys[e.code]=false);

  let state='menu', score=0, best=+(localStorage.mtMayhemBest||0), distance=0, speed=420, shake=0, flash=0;
  const truck={x:180,y:0,vy:0,rot:0,onGround:true,nitro:100,boost:false};
  let terrain=[], obstacles=[], sparks=[], roadOffset=0, last=0;

  function terrainY(x){ const t=(x+roadOffset)*0.006; return H*0.72 + Math.sin(t)*35 + Math.sin(t*2.37)*14; }
  function reset(){
    score=0; distance=0; speed=420; roadOffset=0; obstacles=[]; sparks=[];
    truck.x=Math.min(220,W*.22); truck.y=terrainY(truck.x)-78; truck.vy=0; truck.rot=0; truck.nitro=100; truck.onGround=true; state='play';
  }
  function start(){ if(state==='menu'||state==='over') reset(); }

  function spawnObstacle(){
    const r=Math.random();
    const x=W+roadOffset+300;
    if(r<.42) obstacles.push({type:'barrel',x,y:0,r:26,hit:false});
    else if(r<.72) obstacles.push({type:'ramp',x,y:0,w:100,h:38,hit:false});
    else obstacles.push({type:'crate',x,y:0,w:52,h:52,hit:false});
  }

  function drawSky(){
    const g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#49b5e8');g.addColorStop(.62,'#84d4ef');g.addColorStop(1,'#d9ebbd');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#fff'; ctx.globalAlpha=.8;
    for(let i=0;i<5;i++){let x=((i*280-roadOffset*.08)% (W+300))-100,y=100+(i%3)*55; ctx.beginPath();ctx.arc(x,y,28,0,7);ctx.arc(x+35,y-10,38,0,7);ctx.arc(x+78,y,30,0,7);ctx.fill();}
    ctx.globalAlpha=1;
    ctx.fillStyle='#6b9c55';
    ctx.beginPath();ctx.moveTo(0,H*.72); for(let x=0;x<=W;x+=50){ctx.lineTo(x,H*.72-Math.sin((x+roadOffset*.12)*.009)*50-55)}ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
    ctx.fillStyle='#ffb52e';ctx.beginPath();ctx.arc(W*.82,H*.18,58,0,7);ctx.fill();ctx.fillStyle='#f47a29';ctx.beginPath();ctx.arc(W*.82,H*.18,42,0,7);ctx.fill();
  }
  function drawTerrain(){
    ctx.beginPath();ctx.moveTo(0,H);
    for(let x=-30;x<=W+30;x+=12) ctx.lineTo(x,terrainY(x));
    ctx.lineTo(W,H);ctx.closePath();
    let g=ctx.createLinearGradient(0,H*.65,0,H);g.addColorStop(0,'#8b4b28');g.addColorStop(.25,'#65401f');g.addColorStop(1,'#33271d');ctx.fillStyle=g;ctx.fill();
    ctx.strokeStyle='#c99a62';ctx.lineWidth=10;ctx.beginPath();for(let x=-30;x<=W+30;x+=12){let y=terrainY(x);x===-30?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke();
  }
  function drawTruck(){
    ctx.save();ctx.translate(truck.x,truck.y);ctx.rotate(truck.rot);
    ctx.fillStyle='#111';ctx.fillRect(-58,-8,116,18);
    ctx.fillStyle='#e9aa20';ctx.beginPath();ctx.moveTo(-52,-18);ctx.lineTo(-28,-52);ctx.lineTo(42,-52);ctx.lineTo(62,-20);ctx.closePath();ctx.fill();
    ctx.fillStyle='#20252d';ctx.fillRect(-24,-46,40,25);ctx.fillStyle='#67c9e8';ctx.fillRect(-19,-41,30,18);ctx.fillStyle='#e9aa20';ctx.fillRect(21,-43,18,24);
    ctx.fillStyle='#d9eb32';ctx.fillRect(-58,-20,18,10);ctx.fillStyle='#f8cf34';ctx.fillRect(38,-19,24,10);
    ctx.strokeStyle='#303030';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-47,-3);ctx.lineTo(-47,-18);ctx.moveTo(47,-3);ctx.lineTo(47,-18);ctx.stroke();
    for(let wx of [-48,48]){ctx.fillStyle='#171717';ctx.beginPath();ctx.arc(wx,4,25,0,7);ctx.fill();ctx.strokeStyle='#555';ctx.lineWidth=5;ctx.beginPath();ctx.arc(wx,4,16,0,7);ctx.stroke();ctx.fillStyle='#ee9f22';ctx.beginPath();ctx.arc(wx,4,7,0,7);ctx.fill();}
    if(truck.boost){ctx.fillStyle='#ff7b18';ctx.beginPath();ctx.moveTo(-64,-12);ctx.lineTo(-95,-20-Math.random()*18);ctx.lineTo(-67,-2);ctx.fill();}
    ctx.restore();
  }
  function drawObstacle(o){
    const y=terrainY(o.x);
    if(o.type==='ramp'){ctx.fillStyle='#bc4a25';ctx.beginPath();ctx.moveTo(o.x-o.w/2,y);ctx.lineTo(o.x+o.w/2,y);ctx.lineTo(o.x-o.w/2,y-o.h);ctx.closePath();ctx.fill();ctx.strokeStyle='#ffd04a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(o.x-o.w/2,y-o.h);ctx.lineTo(o.x+o.w/2,y);ctx.stroke();}
    else if(o.type==='barrel'){ctx.fillStyle='#ed332e';ctx.fillRect(o.x-o.r,y-o.r*2,o.r*2,o.r*2);ctx.fillStyle='#fff';ctx.fillRect(o.x-o.r,y-o.r*1.35,o.r*2,9);ctx.fillStyle='#222';ctx.fillRect(o.x-o.r+5,y-o.r*2+5,o.r*2-10,5);}
    else {ctx.fillStyle='#ad7137';ctx.fillRect(o.x-o.w/2,y-o.h,o.w,o.h);ctx.strokeStyle='#704324';ctx.lineWidth=5;ctx.strokeRect(o.x-o.w/2,y-o.h,o.w,o.h);ctx.beginPath();ctx.moveTo(o.x-o.w/2,y-o.h);ctx.lineTo(o.x+o.w/2,y);ctx.moveTo(o.x+o.w/2,y-o.h);ctx.lineTo(o.x-o.w/2,y);ctx.stroke();}
  }
  function roundedRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
  function drawHUD(){
    ctx.textAlign='left';ctx.font='28px Impact';ctx.fillStyle='#fff';ctx.strokeStyle='#1d2b3a';ctx.lineWidth=6;ctx.strokeText('DISTANCE',32,48);ctx.fillText('DISTANCE',32,48);ctx.font='42px Impact';ctx.strokeText(Math.floor(distance)+' m',32,92);ctx.fillText(Math.floor(distance)+' m',32,92);
    ctx.textAlign='right';ctx.font='28px Impact';ctx.strokeText('SCORE',W-32,48);ctx.fillText('SCORE',W-32,48);ctx.font='42px Impact';ctx.strokeText(String(score).padStart(5,'0'),W-32,92);ctx.fillText(String(score).padStart(5,'0'),W-32,92);
    ctx.textAlign='left';ctx.fillStyle='rgba(20,32,42,.72)';roundedRect(32,H-45,210,20,10);ctx.fill();ctx.fillStyle='#63d9ff';roundedRect(32,H-45,210*(truck.nitro/100),20,10);ctx.fill();ctx.fillStyle='#fff';ctx.strokeStyle='#18222c';ctx.lineWidth=4;ctx.font='22px Impact';ctx.strokeText('NITRO',32,H-58);ctx.fillText('NITRO',32,H-58);
  }
  function dust(){for(let i=0;i<4;i++)sparks.push({x:truck.x-55,y:truck.y+20,vx:-80-Math.random()*180,vy:-20-Math.random()*60,life:1,size:5+Math.random()*8});}
  function update(dt){
    if(state==='play'){
      const boost=keys.ShiftLeft||keys.ShiftRight||keys.Space;
      truck.boost=boost&&truck.nitro>0;
      if(truck.boost){truck.nitro=Math.max(0,truck.nitro-25*dt);speed+=120*dt}else{truck.nitro=Math.min(100,truck.nitro+12*dt);speed-=30*dt}
      speed=Math.max(330,Math.min(truck.boost?610:470,speed));
      roadOffset+=speed*dt; distance+=speed*dt*.035; score+=speed*dt*.025;
      truck.vy+=950*dt; truck.y+=truck.vy*dt;
      const gy=terrainY(truck.x)-78;
      if(truck.y>=gy){truck.y=gy;if(truck.vy>300)dust();truck.vy=0;truck.onGround=true}else truck.onGround=false;
      truck.rot+=(truck.onGround?Math.atan2(terrainY(truck.x+20)-terrainY(truck.x-20),40)-truck.rot:.06*(keys.ArrowRight?1:keys.ArrowLeft?-1:0)-truck.rot)*.12;
      if((keys.ArrowUp||keys.KeyW)&&truck.onGround){truck.vy=-520;truck.onGround=false;sparks.push({x:truck.x,y:truck.y+20,vx:-50,vy:-80,life:1,size:12});}
      if(Math.random()<.012)spawnObstacle();
      for(const o of obstacles){o.x-=speed*dt;if(o.x< -200)o.hit=true;o.y=terrainY(o.x);}
      obstacles=obstacles.filter(o=>!o.hit&&o.x>roadOffset-W*.1);
      for(const o of obstacles){const dx=o.x-(truck.x-roadOffset);const dy=o.y-(truck.y); // unused screen mapping correction
        let near=Math.abs(o.x-roadOffset-truck.x);
        if(near<75){if(o.type==='ramp'){if(truck.onGround&&truck.y>o.y-115)truck.vy=-560;}else{state='over';shake=18;flash=.7;best=Math.max(best,Math.floor(distance));localStorage.mtMayhemBest=best;}}
      }
      if(truck.y>H+100){state='over';}
    }
    for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=250*dt;p.life-=dt*1.5;}sparks=sparks.filter(p=>p.life>0);
    shake*=.86;flash*=.9;
  }
  function drawMenu(){
    ctx.fillStyle='rgba(20,38,48,.55)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='80px Impact';ctx.strokeStyle='#1c2c37';ctx.lineWidth=12;ctx.strokeText('MONSTER TRUCK',W/2,H*.27);ctx.fillStyle='#ffd42a';ctx.fillText('MONSTER TRUCK',W/2,H*.27);
    ctx.font='70px Impact';ctx.strokeStyle='#1c2c37';ctx.strokeText('MAYHEM',W/2,H*.38);ctx.fillStyle='#ef4b25';ctx.fillText('MAYHEM',W/2,H*.38);
    ctx.fillStyle='#fff';ctx.font='28px Impact';ctx.fillText(state==='over'?'WRECKED!':'STOMP • JUMP • SMASH',W/2,H*.49);
    ctx.fillStyle='#ffd42a';ctx.font='26px Impact';ctx.fillText(state==='over'?`DISTANCE ${Math.floor(distance)} M  •  BEST ${best} M`:`BEST: ${best} M`,W/2,H*.56);
    ctx.fillStyle='#ed4b27';roundedRect(W/2-150,H*.62,300,72,12);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='#fff';ctx.font='34px Impact';ctx.fillText(state==='over'?'RACE AGAIN':'START ENGINE',W/2,H*.62+48);
    ctx.font='20px Impact';ctx.fillStyle='#dcecf2';ctx.fillText('ARROWS / WASD  •  SPACE FOR NITRO',W/2,H*.78);
  }
  function loop(ts){let dt=Math.min(.033,(ts-last)/1000||0);last=ts;update(dt);ctx.save();if(shake>1)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);drawSky();drawTerrain();for(const o of obstacles)drawObstacle(o);for(const p of sparks){ctx.globalAlpha=p.life;ctx.fillStyle='#f6b63a';ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,7);ctx.fill()}ctx.globalAlpha=1;drawTruck();drawHUD();ctx.restore();if(state==='menu'||state==='over')drawMenu();if(flash>.05){ctx.fillStyle=`rgba(255,70,30,${flash*.35})`;ctx.fillRect(0,0,W,H)}requestAnimationFrame(loop)}
  canvas.addEventListener('pointerdown',e=>{if(state==='menu'||state==='over')start();else truck.vy=-520;});
  requestAnimationFrame(loop);
})();
