const canvas=document.getElementById('scene'),ctx=canvas.getContext('2d');
const W=960,H=600;
const rooms=[
 {id:'hall',name:'Grand Hall',short:'Hall',ground:'#77705e',accent:'#40594d',clue:null,npc:{name:'Mrs. Bell',x:690,y:390,emoji:'👩‍🦳',lines:['The master was in the study at eleven.','A pale blue envelope arrived at dinner.','Professor Vale seemed troubled about a will.']}},
 {id:'library',name:'The Library',short:'Library',ground:'#69503a',accent:'#28382f',clue:{id:'ledger',name:'Altered Ledger',emoji:'📖',x:240,y:390,desc:'A final entry was erased with a fresh blade.'},npc:null},
 {id:'conservatory',name:'Conservatory',short:'Conserv.',ground:'#4e6752',accent:'#263c30',clue:{id:'print',name:'Mud-Caked Print',emoji:'👣',x:720,y:430,desc:'A crescent-shaped bootprint stops beneath the east window.'},npc:{name:'Elias Vale',x:500,y:330,emoji:'🧔',lines:['I was cataloguing moths in here.','The western clock stopped at 11:17.','The bootprint? Not mine — I keep polished shoes.']}},
 {id:'ballroom',name:'Ballroom',short:'Ballroom',ground:'#786d63',accent:'#7c3030',clue:{id:'thread',name:'Blue Silk Thread',emoji:'🧵',x:480,y:450,desc:'Silk snagged on a golden chair, matching a gentleman’s coat.'},npc:{name:'Lady Rowan',x:230,y:330,emoji:'👒',lines:['Someone fled the ballroom just after midnight.','I heard the study door click, then silence.','Professor Vale wore his blue coat tonight.']}},
 {id:'study',name:'The Study',short:'Study',ground:'#594734',accent:'#6e2d28',clue:{id:'note',name:'Torn Telegram',emoji:'✉️',x:700,y:350,desc:'“HE KNOWS ABOUT THE KEY. DO NOT LET VALE—”'},npc:null},
 {id:'gallery',name:'West Gallery',short:'Gallery',ground:'#6c6958',accent:'#313a36',clue:{id:'key',name:'Silver Cabinet Key',emoji:'🗝️',x:420,y:330,desc:'Warm to the touch; oil from the old cabinet on its teeth.'},npc:{name:'Dr. Finch',x:760,y:250,emoji:'👨‍⚕️',lines:['The victim had been arguing with Vale.','The silver key was missing before supper.','A pale man in blue passed me near the stairs.']}}
];
const evidence={ledger:'A final entry was erased with a fresh blade.',print:'A crescent-shaped bootprint stops beneath the east window.',thread:'Silk snagged on a golden chair, matching a gentleman’s coat.',note:'“HE KNOWS ABOUT THE KEY. DO NOT LET VALE—”',key:'Warm to the touch; oil from the old cabinet on its teeth.'};
let found=new Set(),roomIndex=0,player={x:480,y:480},selected=null,dialogNpc=null,dialogLine=0,muted=false;

function draw(){
 const r=rooms[roomIndex];ctx.clearRect(0,0,W,H);
 ctx.fillStyle=r.ground;ctx.fillRect(0,0,W,H);ctx.fillStyle='#d4c9aa';ctx.globalAlpha=.12;
 for(let x=0;x<W;x+=80){ctx.fillRect(x,0,2,H)}ctx.globalAlpha=1;
 // back wall and floor line
 ctx.fillStyle='#272923';ctx.fillRect(0,0,W,150);ctx.fillStyle=r.accent;ctx.fillRect(0,150,W,18);
 ctx.fillStyle='rgba(0,0,0,.16)';ctx.beginPath();ctx.moveTo(0,168);ctx.lineTo(W,168);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
 // wallpaper patterns
 ctx.fillStyle='rgba(220,195,135,.12)';for(let x=35;x<W;x+=70)for(let y=28;y<145;y+=45){ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill()}
 drawRoomDecor(r);
 // hotspots
 if(r.clue&&!found.has(r.clue.id))drawObject(r.clue.x,r.clue.y,r.clue.emoji,false);
 if(r.npc)drawNpc(r.npc);
 drawPlayer();
 requestAnimationFrame(draw);
}
function drawRoomDecor(r){
 if(r.id==='hall'){drawWindow(110,35);drawDoor(420,25,120,125);drawTable(720,390);}
 if(r.id==='library'){drawShelves(35,175,230);drawShelves(695,175,230);drawTable(480,390)}
 if(r.id==='conservatory'){drawGreenhouse();}
 if(r.id==='ballroom'){drawChandelier();for(let i=0;i<5;i++){ctx.fillStyle='#8d3d35';ctx.fillRect(120+i*170,410,90,20);ctx.fillStyle='#c9ad7a';ctx.fillRect(125+i*170,430,80,15)}}
 if(r.id==='study'){drawShelves(35,175,220);drawDesk(630,360);}
 if(r.id==='gallery'){drawGallery();}
}
function drawWindow(x,y){ctx.fillStyle='#b9b08d';ctx.fillRect(x,y,170,115);ctx.fillStyle='#7ca09a';ctx.fillRect(x+12,y+12,146,91);ctx.strokeStyle='#d0c49e';ctx.lineWidth=8;ctx.strokeRect(x,y,170,115);ctx.beginPath();ctx.moveTo(x+85,y);ctx.lineTo(x+85,y+115);ctx.moveTo(x,y+55);ctx.lineTo(x+170,y+55);ctx.stroke()}
function drawDoor(x,y,w,h){ctx.fillStyle='#1f3029';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#9c8057';ctx.lineWidth=5;ctx.strokeRect(x+8,y+8,w-16,h-8);ctx.fillStyle='#b8a05e';ctx.beginPath();ctx.arc(x+w-20,y+h/2,5,0,7);ctx.fill()}
function drawTable(x,y){ctx.fillStyle='#34291f';ctx.beginPath();ctx.ellipse(x,y,95,38,0,0,7);ctx.fill();ctx.fillStyle='#a78a60';ctx.beginPath();ctx.ellipse(x,y-5,82,27,0,0,7);ctx.fill();for(let xx=-65;xx<80;xx+=130){ctx.fillRect(x+xx,y+20,12,100)}}
function drawShelves(x,y,w){ctx.fillStyle='#33271d';ctx.fillRect(x,y,w,330);ctx.strokeStyle='#9c7e51';ctx.lineWidth=10;ctx.strokeRect(x+8,y+8,w-16,314);for(let yy=y+75;yy<y+300;yy+=58){ctx.fillStyle='#694b36';ctx.fillRect(x+18,yy,w-36,8);for(let i=0;i<8;i++){ctx.fillStyle=['#6e3d34','#3d5c50','#b09a64','#4c4f55'][(i+yy)%4];ctx.fillRect(x+25+i*(w-70)/8,yy-38,12,38)}}}
function drawDesk(x,y){ctx.fillStyle='#3b2b20';ctx.fillRect(x,y,240,48);ctx.fillStyle='#73563a';ctx.fillRect(x-18,y-5,276,20);ctx.fillStyle='#2b211a';ctx.fillRect(x+20,y+48,25,100);ctx.fillRect(x+195,y+48,25,100)}
function drawGreenhouse(){ctx.fillStyle='rgba(166,199,169,.25)';ctx.fillRect(30,180,900,390);for(let x=50;x<900;x+=110){ctx.fillStyle='#344b3b';ctx.fillRect(x,250,45,180)}ctx.strokeStyle='#b7bea2';ctx.lineWidth=4;ctx.strokeRect(30,180,900,390);for(let y=220;y<520;y+=70){ctx.beginPath();ctx.moveTo(30,y);ctx.lineTo(930,y);ctx.stroke()}for(let x=90;x<900;x+=140){ctx.beginPath();ctx.moveTo(x,180);ctx.lineTo(x,570);ctx.stroke()}}
function drawChandelier(){ctx.strokeStyle='#c7ae67';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(480,0);ctx.lineTo(480,95);ctx.stroke();ctx.beginPath();ctx.arc(480,120,90,0,Math.PI);ctx.stroke();for(let i=0;i<5;i++){ctx.fillStyle='#f0d98d';ctx.beginPath();ctx.arc(390+i*45,115+Math.abs(i-2)*10,7,0,7);ctx.fill()}}
function drawGallery(){ctx.fillStyle='#b6ab8c';for(let i=0;i<4;i++){ctx.fillStyle='#4a2f2a';ctx.fillRect(70+i*220,210,145,170);ctx.fillStyle='#a5a392';ctx.fillRect(82+i*220,222,121,146);ctx.fillStyle='#6d765f';ctx.beginPath();ctx.arc(142+i*220,290,35,0,7);ctx.fill();ctx.fillStyle='#8e7d62';ctx.beginPath();ctx.ellipse(142+i*220,300,28,45,0,0,7);ctx.fill()}}
function drawObject(x,y,e,near){ctx.save();ctx.translate(x,y);ctx.fillStyle='rgba(242,214,128,.35)';ctx.beginPath();ctx.arc(0,0,38,0,7);ctx.fill();ctx.font='32px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(e,0,0);ctx.restore()}
function drawNpc(n){ctx.fillStyle='rgba(20,24,20,.45)';ctx.beginPath();ctx.ellipse(n.x,n.y+25,28,10,0,0,7);ctx.fill();ctx.font='38px serif';ctx.textAlign='center';ctx.fillText(n.emoji,n.x,n.y)}
function drawPlayer(){ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(player.x,player.y+28,24,9,0,0,7);ctx.fill();ctx.fillStyle='#e1c394';ctx.beginPath();ctx.arc(player.x,player.y-5,17,0,7);ctx.fill();ctx.fillStyle='#263f38';ctx.fillRect(player.x-16,player.y+12,32,35);ctx.fillStyle='#1a2521';ctx.fillRect(player.x-18,player.y+43,15,8);ctx.fillRect(player.x+3,player.y+43,15,8)}

function setRoom(i){roomIndex=i;player={x:480,y:480};document.querySelectorAll('.room-tab').forEach((b,j)=>b.classList.toggle('current',j===i));document.getElementById('locationName').textContent=rooms[i].name;updatePrompt()}
function renderNav(){document.getElementById('roomNav').innerHTML=rooms.map((r,i)=>`<button class="room-tab ${i===0?'current':''}" data-room="${i}"><b>${String(i+1).padStart(2,'0')}</b>${r.short}</button>`).join('');document.querySelectorAll('.room-tab').forEach(b=>b.onclick=()=>setRoom(+b.dataset.room));setRoom(0)}
function renderClues(){const names={ledger:'Altered Ledger',print:'Mud-Caked Print',thread:'Blue Silk Thread',note:'Torn Telegram',key:'Silver Cabinet Key'};document.getElementById('clueCount').textContent=`${found.size}/5`;let html='';for(const [id,name] of Object.entries(names)){if(found.has(id))html+=`<div class="clue"><div class="clue-icon">${rooms.flatMap(r=>r.clue?[r.clue]:[]).find(c=>c.id===id)?.emoji||'?'}</div><div><h3>${name}</h3><p>${evidence[id]}</p></div></div>`;else html+=`<div class="clue empty"><div class="clue-icon">?</div><div><h3>Unexplored evidence</h3><p>Search this manor for a clue.</p></div></div>`}document.getElementById('clueList').innerHTML=html||'';document.getElementById('objective').textContent=found.size>=3?'Enough evidence found. Choose a suspect.':'Search the manor for evidence.'}

const suspects=[['vale','Professor Elias Vale','The historian','♟'],['rowan','Lady Rowan','The widow','♛'],['finch','Dr. Finch','The physician','✚'],['bell','Mrs. Bell','The housekeeper','♜']];
function renderSuspects(){document.getElementById('suspects').innerHTML=suspects.map(s=>`<label class="suspect" data-suspect="${s[0]}"><span class="avatar">${s[3]}</span><span><b>${s[1]}</b><small>${s[2]}</small></span><input type="radio" name="suspect"></label>`).join('');document.querySelectorAll('.suspect').forEach(el=>el.onclick=()=>{if(found.size<3){toast('Find at least 3 clues before accusing.');return}document.querySelectorAll('.suspect').forEach(x=>x.classList.remove('selected'));el.classList.add('selected');selected=el.dataset.suspect;document.getElementById('accuseBtn').disabled=false})}
function toast(text){const t=document.getElementById('toast');t.textContent=text;t.classList.add('show');clearTimeout(t.timer);t.timer=setTimeout(()=>t.classList.remove('show'),2200)}
function updatePrompt(){const r=rooms[roomIndex],p=document.getElementById('prompt');let near=false;text='';if(r.clue&&!found.has(r.clue.id)&&dist(player,r.clue)<75){near=true;text='E  Examine '+r.clue.name}if(r.npc&&dist(player,r.npc)<80){near=true;text='E  Speak with '+r.npc.name}p.textContent=text;p.classList.toggle('show',near)}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function interact(){const r=rooms[roomIndex];if(r.clue&&!found.has(r.clue.id)&&dist(player,r.clue)<75){found.add(r.clue.id);renderClues();tone(660);toast('Clue recorded: '+r.clue.name);updatePrompt();return}if(r.npc&&dist(player,r.npc)<80){dialogNpc=r.npc;dialogLine=0;showLine();}}
function showLine(){document.getElementById('dialog').classList.remove('hidden');document.getElementById('speaker').textContent=dialogNpc.emoji+'\n'+dialogNpc.name;document.getElementById('dialogText').textContent='“'+dialogNpc.lines[dialogLine]+'”'}
function tone(freq=400){if(muted)return;const ac=tone.ac||(tone.ac=new(window.AudioContext||window.webkitAudioContext));const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=freq;o.type='sine';g.gain.setValueAtTime(.05,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.12);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.12)}

const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]={};if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','e'].includes(e.key.toLowerCase()))e.preventDefault();if(e.key.toLowerCase()==='e')interact()});addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);
function moveLoop(){let dx=0,dy=0;if(keys.w||keys.arrowup)dy-=4;if(keys.s||keys.arrowdown)dy+=4;if(keys.a||keys.arrowleft)dx-=4;if(keys.d||keys.arrowright)dx+=4;if(dx||dy){player.x=Math.max(30,Math.min(W-30,player.x+dx));player.y=Math.max(165,Math.min(H-35,player.y+dy));updatePrompt()}requestAnimationFrame(moveLoop)}
canvas.addEventListener('click',e=>{const rect=canvas.getBoundingClientRect();const x=(e.clientX-rect.left)*W/rect.width,y=(e.clientY-rect.top)*H/rect.height;const r=rooms[roomIndex];if(r.clue&&!found.has(r.clue.id)&&Math.hypot(x-r.clue.x,y-r.clue.y)<55){player.x=r.clue.x;player.y=r.clue.y+70;interact()}else if(r.npc&&Math.hypot(x-r.npc.x,y-r.npc.y)<55){player.x=r.npc.x;player.y=r.npc.y+70;interact()}else{player.x=Math.max(30,Math.min(W-30,x));player.y=Math.max(165,Math.min(H-35,y));updatePrompt()}});
document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('touchstart',e=>{e.preventDefault();keys[b.dataset.dir==='left'?'a':b.dataset.dir==='right'?'d':b.dataset.dir==='up'?'w':'s']=true},{passive:false}));document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('touchend',()=>delete keys[b.dataset.dir==='left'?'a':b.dataset.dir==='right'?'d':b.dataset.dir==='up'?'w':'s']));document.getElementById('mobileAction').onclick=interact;
document.getElementById('dialogNext').onclick=()=>{dialogLine++;if(dialogLine>=dialogNpc.lines.length){document.getElementById('dialog').classList.add('hidden')}else showLine()};
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');document.getElementById('cluesTab').classList.toggle('hidden',b.dataset.tab!='clues');document.getElementById('caseTab').classList.toggle('hidden',b.dataset.tab!='case')});
document.getElementById('accuseBtn').onclick=()=>{const modal=document.getElementById('endModal');modal.classList.remove('hidden');if(selected==='vale'){document.getElementById('endMark').textContent='✓';document.getElementById('endEyebrow').textContent='CASE CLOSED';document.getElementById('endTitle').textContent='The Professor Confessed';document.getElementById('endText').innerHTML='<b>Excellent deduction.</b><br>The ledger proves the theft. The torn telegram reveals his secret. The silver key opened the cabinet—and Vale wore the blue coat.'}else{document.getElementById('endMark').textContent='×';document.getElementById('endMark').style.color='#9e3e32';document.getElementById('endEyebrow').textContent='THE WRONG ACCUSATION';document.getElementById('endTitle').textContent='The Mystery Remains';document.getElementById('endText').innerHTML='The evidence does not point to '+suspects.find(s=>s[0]==selected)[1]+'.<br>Review the clues and try again.'}};
document.getElementById('restartBtn').onclick=()=>location.reload();
document.getElementById('hintBtn').onclick=()=>{if(found.size===0)toast('Try the Library or Conservatory first.');else if(found.size<3)toast('Search the ballroom and the study for stronger evidence.');else toast('Compare the altered ledger, telegram, and blue silk thread.')} ;
document.getElementById('soundBtn').onclick=e=>{muted=!muted;e.currentTarget.style.opacity=muted?'.45':'1'};
renderNav();renderClues();renderSuspects();moveLoop();draw();
