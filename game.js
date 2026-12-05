(() => {
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const frame = document.querySelector('#gameFrame');
  const overlay = document.querySelector('#overlay');
  const playButton = document.querySelector('#playButton');
  const healthBar = document.querySelector('#healthBar');
  const timerLabel = document.querySelector('#timerLabel');
  const waveLabel = document.querySelector('#waveLabel');
  const killsLabel = document.querySelector('#killsLabel');
  const bestScore = document.querySelector('#bestScore');
  const bestSide = document.querySelector('#bestSide');
  const threatSide = document.querySelector('#threatSide');
  const killProgress = document.querySelector('#killProgress');
  const tipText = document.querySelector('#tipText');
  const message = document.querySelector('#arenaMessage');
  const WORLD = { w: 1900, h: 1400 };
  const keys = new Set();
  let state = 'menu', last = 0, elapsed = 0, kills = 0, wave = 1, spawnClock = 0;
  let player, enemies = [], bullets = [], enemyBullets = [], particles = [], pickups = [], obstacles = [];
  let aim = { x: 1, y: 0 }, mouse = { x: 0, y: 0 }, firing = false, dashVector = null, dashTime = 0, dashCooldown = 0;
  let joystick = { active: false, x: 0, y: 0, id: null }, touchFiring = false, soundOn = false, audio;
  let best = Number(localStorage.getItem('danger-zone-best') || 0);
  bestScore.textContent = best.toString().padStart(2, '0');
  bestSide.textContent = best.toString().padStart(2, '0');
  const tips = ['A well-timed dash can slip through a closing swarm.', 'Keep your distance. The red ones are faster.', 'Pick up medkits when your armor starts flashing.', 'Never stop moving. The swarm is learning.'];
  let tipIndex = 0;

  function resize() {
    const rect = frame.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize); resize();

  function makeObstacles() {
    obstacles = [];
    for (let i = 0; i < 35; i++) {
      const x = 130 + ((i * 317 + (i % 4) * 79) % 1640);
      const y = 110 + ((i * 223 + (i % 5) * 97) % 1180);
      if (Math.hypot(x - 950, y - 700) < 190) continue;
      obstacles.push({ x, y, w: 34 + (i % 3) * 15, h: 28 + (i % 4) * 9, angle: (i * 0.63) % 2, kind: i % 3 });
    }
  }
  function reset() {
    elapsed = 0; kills = 0; wave = 1; spawnClock = 1.5;
    player = { x: WORLD.w / 2, y: WORLD.h / 2, r: 13, hp: 100, speed: 218, angle: 0, hurt: 0, fire: 0 };
    enemies = []; bullets = []; enemyBullets = []; particles = []; pickups = [];
    dashCooldown = 0; dashTime = 0; dashVector = null; makeObstacles();
    for (let i = 0; i < 3; i++) spawnEnemy();
    healthBar.style.width = '100%'; killsLabel.textContent = '00';
    message.textContent = '';
    tipIndex = Math.floor(Math.random() * tips.length); tipText.textContent = tips[tipIndex];
  }
  function start() {
    if (state === 'running') return;
    reset(); state = 'running'; last = performance.now();
    overlay.classList.add('hidden'); frame.classList.add('running'); frame.classList.remove('paused');
    playButton.blur(); playSound('start');
  }
  function pause() {
    if (state === 'running') { state = 'paused'; frame.classList.add('paused'); message.textContent = 'PAUSED'; }
    else if (state === 'paused') { state = 'running'; last = performance.now(); frame.classList.remove('paused'); message.textContent = ''; }
  }
  function finish() {
    state = 'over'; frame.classList.remove('running', 'paused'); message.textContent = '';
    if (kills > best) { best = kills; localStorage.setItem('danger-zone-best', String(best)); bestScore.textContent = best.toString().padStart(2, '0'); bestSide.textContent = best.toString().padStart(2, '0'); }
    overlay.innerHTML = `<div class="overlay-content"><div class="alert-kicker"><span class="alert-icon">!</span> SIGNAL LOST <span class="alert-line"></span></div><h1>RUN<br><span>ENDED</span></h1><p class="intro">You held the line for ${formatTime(elapsed)}. The zone is still hungry.</p><div style="font:700 44px/.95 var(--display);margin:0 0 7px;color:#f0f1e6">${String(kills).padStart(2,'0')} <span style="font:400 9px var(--mono);letter-spacing:.13em;color:#969a88">ELIMINATIONS</span></div><button class="play-button" id="playButton"><span>DEPLOY AGAIN</span><b>↗</b></button><div class="best-score">PERSONAL BEST <strong>${String(best).padStart(2,'0')}</strong> ELIMINATIONS</div></div><div class="overlay-foot"><span>THE ZONE DOES NOT FORGET</span><span>PRESS ENTER TO REDEPLOY</span></div>`;
    overlay.classList.remove('hidden'); document.querySelector('#playButton').addEventListener('click', start);
  }
  function formatTime(s) { const m = Math.floor(s / 60), sec = Math.floor(s % 60); return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function spawnEnemy() {
    const angle = rand(0, Math.PI * 2), dist = rand(390, 590);
    const x = Math.max(50, Math.min(WORLD.w - 50, player.x + Math.cos(angle) * dist));
    const y = Math.max(50, Math.min(WORLD.h - 50, player.y + Math.sin(angle) * dist));
    const roll = Math.random();
    const type = wave > 2 && roll < .2 ? 'brute' : wave > 1 && roll < .45 ? 'runner' : 'stalker';
    const settings = { stalker: [11, 42 + wave * 2.8, 24, '#ff6547', 1], runner: [8, 76 + wave * 3, 14, '#f2b34e', 1], brute: [17, 26 + wave, 76, '#c64f54', 3] }[type];
    enemies.push({ x, y, r: settings[0], speed: settings[1], hp: settings[2], max: settings[2], color: settings[3], type, hit: 0, phase: rand(0, 6), attack: rand(1.2, 2.6) });
  }
  function moveInput() {
    let x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + joystick.x;
    let y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0) + joystick.y;
    const len = Math.hypot(x, y); if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }
  function doDash() {
    if (state !== 'running' || dashCooldown > 0) return;
    const v = moveInput();
    if (Math.hypot(v.x, v.y) < .1) { v.x = aim.x; v.y = aim.y; }
    dashVector = v; dashTime = .17; dashCooldown = 1.15;
    burst(player.x, player.y, '#d5f451', 14, 150); playSound('dash');
  }
  function shoot() {
    if (player.fire > 0) return;
    player.fire = .19;
    const spread = rand(-.035, .035), c = Math.cos(spread), s = Math.sin(spread);
    const dx = aim.x * c - aim.y * s, dy = aim.x * s + aim.y * c;
    bullets.push({ x: player.x + dx * 18, y: player.y + dy * 18, vx: dx * 650, vy: dy * 650, life: 1.15, r: 3.2, damage: 25 });
    burst(player.x + dx * 19, player.y + dy * 19, '#e8f977', 2, 55); playSound('shot');
  }
  function burst(x, y, color, count, force) { for (let i = 0; i < count; i++) { const a = rand(0, Math.PI * 2), speed = rand(force * .25, force); particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: rand(.15, .55), max: .55, color, r: rand(1, 3) }); } }
  function hurt(amount) {
    if (player.hurt > 0 || dashTime > 0) return;
    player.hp -= amount; player.hurt = .55; healthBar.style.width = `${Math.max(0, player.hp)}%`;
    healthBar.style.background = player.hp < 35 ? '#ff6547' : '';
    playSound('hurt'); burst(player.x, player.y, '#ff6547', 9, 100);
    if (player.hp <= 0) finish();
  }
  function update(dt) {
    if (state !== 'running') return;
    elapsed += dt; wave = 1 + Math.floor(elapsed / 18);
    waveLabel.textContent = `WAVE ${String(wave).padStart(2, '0')}`;
    threatSide.textContent = String(wave).padStart(2, '0');
    timerLabel.textContent = formatTime(elapsed);
    player.hurt = Math.max(0, player.hurt - dt); player.fire = Math.max(0, player.fire - dt); dashCooldown = Math.max(0, dashCooldown - dt); dashTime = Math.max(0, dashTime - dt);
    const input = moveInput();
    if (dashTime > 0 && dashVector) { player.x += dashVector.x * 870 * dt; player.y += dashVector.y * 870 * dt; }
    else { player.x += input.x * player.speed * dt; player.y += input.y * player.speed * dt; }
    player.x = Math.max(35, Math.min(WORLD.w - 35, player.x)); player.y = Math.max(35, Math.min(WORLD.h - 35, player.y));
    if (mouse.inside) { const p = screenToWorld(mouse.x, mouse.y); aim.x = p.x - player.x; aim.y = p.y - player.y; const n = Math.hypot(aim.x, aim.y) || 1; aim.x /= n; aim.y /= n; }
    else if (enemies.length) { let target = enemies[0], nearest = Infinity; for (const e of enemies) { const d = Math.hypot(e.x - player.x, e.y - player.y); if (d < nearest) { nearest = d; target = e; } } const n = Math.hypot(target.x - player.x, target.y - player.y) || 1; aim.x = (target.x - player.x) / n; aim.y = (target.y - player.y) / n; }
    player.angle = Math.atan2(aim.y, aim.x);
    if (firing || touchFiring || keys.has(' ')) shoot();
    spawnClock -= dt;
    if (spawnClock <= 0) { spawnEnemy(); spawnClock = Math.max(.38, 1.45 - wave * .075) * rand(.7, 1.25); }
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i]; e.phase += dt * 4; e.hit = Math.max(0, e.hit - dt);
      let dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1;
      const wobble = e.type === 'runner' ? Math.sin(e.phase) * .35 : Math.sin(e.phase * .5) * .1;
      e.x += (dx / d + -dy / d * wobble) * e.speed * dt; e.y += (dy / d + dx / d * wobble) * e.speed * dt;
      if (d < e.r + player.r + 2) hurt(e.type === 'brute' ? 28 : 18);
      if (e.type === 'brute' && d < 380) { e.attack -= dt; if (e.attack <= 0) { e.attack = 2.5; const vx = dx / d, vy = dy / d; enemyBullets.push({ x: e.x, y: e.y, vx: vx * 195, vy: vy * 195, life: 2.2, r: 5 }); } }
    }
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let hit = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j]; if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + b.r) {
          e.hp -= b.damage; e.hit = .1; burst(b.x, b.y, e.color, 3, 60); hit = true;
          if (e.hp <= 0) {
            burst(e.x, e.y, e.color, e.type === 'brute' ? 20 : 12, 125); enemies.splice(j, 1); kills++;
            killsLabel.textContent = String(kills).padStart(2, '0'); killProgress.style.width = `${(kills % 20) * 5}%`;
            if (kills % 12 === 0) pickups.push({ x: e.x, y: e.y, r: 9, life: 12, pulse: 0 });
            playSound('kill');
          }
          break;
        }
      }
      if (hit || b.life <= 0 || b.x < 0 || b.y < 0 || b.x > WORLD.w || b.y > WORLD.h) bullets.splice(i, 1);
    }
    for (let i = enemyBullets.length - 1; i >= 0; i--) { const b = enemyBullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (Math.hypot(b.x - player.x, b.y - player.y) < player.r + b.r) { hurt(13); b.life = 0; burst(b.x, b.y, '#ff6547', 5, 65); } if (b.life <= 0) enemyBullets.splice(i, 1); }
    for (let i = pickups.length - 1; i >= 0; i--) { const p = pickups[i]; p.life -= dt; p.pulse += dt * 5; if (Math.hypot(p.x - player.x, p.y - player.y) < 25) { player.hp = Math.min(100, player.hp + 25); healthBar.style.width = `${player.hp}%`; healthBar.style.background = ''; burst(p.x, p.y, '#d5f451', 14, 100); pickups.splice(i, 1); playSound('heal'); } else if (p.life <= 0) pickups.splice(i, 1); }
    for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; p.life -= dt; if (p.life <= 0) particles.splice(i, 1); }
  }
  function screenToWorld(x, y) {
    const r = canvas.getBoundingClientRect(), scale = Math.min(r.width / WORLD.w, r.height / WORLD.h);
    const cam = camera(); return { x: (x - r.left - r.width / 2) / scale + cam.x, y: (y - r.top - r.height / 2) / scale + cam.y };
  }
  function camera() { return { x: player ? player.x : WORLD.w / 2, y: player ? player.y : WORLD.h / 2 }; }
  function draw() {
    const r = canvas.getBoundingClientRect(), w = r.width, h = r.height;
    ctx.clearRect(0, 0, w, h);
    const scale = Math.min(w / WORLD.w, h / WORLD.h), cam = camera();
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(scale, scale); ctx.translate(-cam.x, -cam.y);
    ctx.fillStyle = '#171b13'; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    ctx.strokeStyle = '#a4b5660b'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x <= WORLD.w; x += 50) { ctx.moveTo(x, 0); ctx.lineTo(x, WORLD.h); }
    for (let y = 0; y <= WORLD.h; y += 50) { ctx.moveTo(0, y); ctx.lineTo(WORLD.w, y); } ctx.stroke();
    ctx.strokeStyle = '#c9e64c24'; ctx.lineWidth = 2; ctx.strokeRect(28, 28, WORLD.w - 56, WORLD.h - 56);
    ctx.strokeStyle = '#f2684230'; ctx.lineWidth = 1; ctx.setLineDash([12, 12]); ctx.strokeRect(48, 48, WORLD.w - 96, WORLD.h - 96); ctx.setLineDash([]);
    for (const o of obstacles) drawObstacle(o);
    for (const p of pickups) { const pulse = 1 + Math.sin(p.pulse) * .12; ctx.save(); ctx.translate(p.x,p.y);ctx.scale(pulse,pulse);ctx.shadowColor='#d5f451';ctx.shadowBlur=18;ctx.strokeStyle='#d5f451';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(4,0);ctx.moveTo(0,-4);ctx.lineTo(0,4);ctx.stroke();ctx.restore(); }
    for (const b of bullets) { ctx.fillStyle='#e7fa79';ctx.shadowColor='#d5f451';ctx.shadowBlur=12;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0; }
    for (const b of enemyBullets) { ctx.fillStyle='#ff6547';ctx.shadowColor='#ff6547';ctx.shadowBlur=15;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0; }
    for (const e of enemies) drawEnemy(e);
    for (const p of particles) { ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill(); } ctx.globalAlpha=1;
    if (player) drawPlayer();
    ctx.restore();
  }
  function drawObstacle(o) {
    ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.angle);ctx.fillStyle=o.kind===0?'#24291e':'#22271e';ctx.strokeStyle=o.kind===1?'#72794a55':'#7b80604a';ctx.lineWidth=1;
    ctx.fillRect(-o.w/2,-o.h/2,o.w,o.h);ctx.strokeRect(-o.w/2,-o.h/2,o.w,o.h);
    if(o.kind===0){ctx.strokeStyle='#b8c76b55';ctx.beginPath();ctx.moveTo(-o.w/2+6,-o.h/2+6);ctx.lineTo(o.w/2-6,o.h/2-6);ctx.moveTo(o.w/2-6,-o.h/2+6);ctx.lineTo(-o.w/2+6,o.h/2-6);ctx.stroke();}
    else if(o.kind===1){ctx.fillStyle='#a5af5d';ctx.fillRect(-o.w/2+4,-o.h/2+4,3,3);ctx.fillStyle='#565c3c';ctx.fillRect(-o.w/2+10,-o.h/2+4,3,3);}
    else {ctx.strokeStyle='#798055';ctx.beginPath();ctx.arc(0,0,Math.min(o.w,o.h)*.28,0,Math.PI*2);ctx.stroke();}
    ctx.restore();
  }
  function drawEnemy(e) {
    ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(player.y-e.y,player.x-e.x));ctx.shadowColor=e.color;ctx.shadowBlur=e.hit?22:9;
    ctx.fillStyle=e.hit?'#fff':e.color;ctx.strokeStyle=e.color;ctx.lineWidth=2;
    if(e.type==='brute'){ctx.beginPath();ctx.moveTo(e.r,0);ctx.lineTo(0,e.r*.75);ctx.lineTo(-e.r,0);ctx.lineTo(0,-e.r*.75);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#ffb29c';ctx.stroke();}
    else if(e.type==='runner'){ctx.beginPath();ctx.moveTo(e.r+3,0);ctx.lineTo(-e.r, -e.r*.7);ctx.lineTo(-e.r*.5,0);ctx.lineTo(-e.r,e.r*.7);ctx.closePath();ctx.fill();}
    else{ctx.beginPath();ctx.arc(0,0,e.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#191b14';ctx.beginPath();ctx.arc(3,0,3.5,0,Math.PI*2);ctx.fill();}
    ctx.restore();
    if(e.type==='brute'&&e.hp<e.max){ctx.fillStyle='#171a15';ctx.fillRect(e.x-16,e.y-e.r-10,32,3);ctx.fillStyle=e.color;ctx.fillRect(e.x-16,e.y-e.r-10,32*(e.hp/e.max),3);}
  }
  function drawPlayer() {
    ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);ctx.globalAlpha=player.hurt>0&&Math.floor(performance.now()/70)%2===0?.45:1;
    if(dashTime>0){ctx.fillStyle='#d5f45124';ctx.beginPath();ctx.ellipse(-16,0,27,17,0,0,Math.PI*2);ctx.fill();}
    ctx.shadowColor='#d5f451';ctx.shadowBlur=14;ctx.fillStyle='#d5f451';ctx.strokeStyle='#f0ff9b';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(7,-10);ctx.lineTo(-9,-9);ctx.lineTo(-14,-4);ctx.lineTo(-14,4);ctx.lineTo(-9,9);ctx.lineTo(7,10);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.stroke();
    ctx.fillStyle='#31391a';ctx.fillRect(-4,-5,9,10);ctx.fillStyle='#f8ffe0';ctx.fillRect(5,-2,9,4);
    ctx.restore();ctx.globalAlpha=1;
    if(dashCooldown>0){ctx.strokeStyle='#d5f45144';ctx.lineWidth=2;ctx.beginPath();ctx.arc(player.x,player.y,20,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-dashCooldown/1.15));ctx.stroke();}
  }
  function loop(now) { const dt = Math.min(.035, (now - (last || now)) / 1000); last = now; update(dt); draw(); requestAnimationFrame(loop); }
  reset();
  requestAnimationFrame(loop);

  function playSound(type) {
    if(!soundOn)return;
    try{audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.connect(gain);gain.connect(audio.destination);const values={shot:[520,.035,'square'],dash:[220,.13,'sawtooth'],hurt:[100,.18,'sawtooth'],kill:[160,.07,'triangle'],heal:[680,.2,'sine'],start:[330,.2,'triangle']};const [hz,dur,waveform]=values[type];osc.type=waveform;osc.frequency.setValueAtTime(hz,audio.currentTime);if(type==='shot')osc.frequency.exponentialRampToValueAtTime(190,audio.currentTime+dur);gain.gain.setValueAtTime(.035,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);osc.start();osc.stop(audio.currentTime+dur);}catch{}
  }
  playButton.addEventListener('click', start);
  document.querySelector('#pauseButton').addEventListener('click', pause);
  document.querySelector('#soundButton').addEventListener('click',()=>{soundOn=!soundOn;document.querySelector('#soundIcon').textContent=soundOn?'♫':'♪';document.querySelector('#soundButton').style.borderColor=soundOn?'#d5f451':'#434638';if(soundOn)playSound('start');});
  window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(key))e.preventDefault();keys.add(key);if(key==='shift')doDash();if(key==='enter'&&(state==='menu'||state==='over'))start();if(key==='escape'||key==='p')pause();});
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;mouse.inside=true;});
  canvas.addEventListener('pointerleave',()=>{mouse.inside=false;});
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')firing=true;});
  window.addEventListener('pointerup',()=>firing=false);
  const joy=document.querySelector('#joystick');
  joy.addEventListener('pointerdown',e=>{joystick.active=true;joystick.id=e.pointerId;joy.setPointerCapture(e.pointerId);updateJoy(e);});
  joy.addEventListener('pointermove',e=>{if(joystick.active&&e.pointerId===joystick.id)updateJoy(e);});
  function updateJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),max=32,n=Math.min(1,len/max);joystick.x=len?dx/len*n:0;joystick.y=len?dy/len*n:0;joy.firstElementChild.style.transform=`translate(${joystick.x*25}px,${joystick.y*25}px)`;}
  joy.addEventListener('pointerup',endJoy);joy.addEventListener('pointercancel',endJoy);function endJoy(){joystick.active=false;joystick.x=0;joystick.y=0;joy.firstElementChild.style.transform='';}
  const fireButton=document.querySelector('#fireTouch');fireButton.addEventListener('pointerdown',e=>{e.preventDefault();touchFiring=true;fireButton.setPointerCapture(e.pointerId);});fireButton.addEventListener('pointerup',()=>touchFiring=false);fireButton.addEventListener('pointercancel',()=>touchFiring=false);
})();
