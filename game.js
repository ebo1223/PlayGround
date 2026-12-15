const cv=document.getElementById('canvas'),ctx=cv.getContext('2d');
let W,H,scale=3,keys={},started=false,dialog=null,last=0;
const world={w:960,h:640};
const player={x:480,y:430,r:10,hp:40,maxHp:40,xp:0,level:1,coins:0,atk:8,dir:2,attack:0,inv:0};
let quest=0,hasLantern=false,hasBlade=false,witchHelp=false;
const camera={x:0,y:0};
const npcs=[
 {id:'rowan',name:'Elder Rowan',x:480,y:305,r:13,c:'#8ba7b2',phase:0,dialog:['The old watchtower has gone dark, and shadows spill from the ruins.','Bring me three moonstones from the eastern forest, then we can awaken the beacon.']},
 {id:'mira',name:'Mira the Herbalist',x:310,y:250,r:12,c:'#b58a69',phase:1,dialog:['Take care beyond the bridge. The briars bite back.','Crush the red caps and I can brew a tonic.']},
 {id:'witch',name:'Sable',x:820,y:500,r:13,c:'#7d7191',phase:3,dialog:['I guarded the west marsh once. Now even the willows whisper my name.','The briar beast fears a silver blade. Find the lost shrine!']}
];
const enemies=[{x:690,y:290,hp:18,maxHp:18,r:13,c:'#6f4d72',alive:true,type:'shade'},{x:740,y:220,hp:18,maxHp:18,r:13,c:'#6f4d72',alive:true,type:'shade'},{x:650,y:530,hp:28,maxHp:28,r:16,c:'#516d49',alive:true,type:'boar'},{x:170,y:490,hp:22,maxHp:22,r:14,c:'#6f4d72',alive:true,type:'shade'}];
const stones=[{x:720,y:190,taken:false},{x:770,y:340,taken:false},{x:620,y:580,taken:false}];
let boss={x:825,y:135,hp:70,maxHp:70,r:22,alive:false,type:'briar'};
const particles=[];
function resize(){const dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function circle(x,y,r,c){ctx.beginPath();ctx.arc(Math.round(x),Math.round(y),r,0,7);ctx.fillStyle=c;ctx.fill()}
function ground(){
 // terrain
 rect(0,0,world.w,world.h,'#758d59');
 // village clearing
 ctx.fillStyle='#7f965d';ctx.beginPath();ctx.ellipse(480,330,210,130,0,0,7);ctx.fill();
 // forest zones
 ctx.fillStyle='#526f46';ctx.fillRect(0,0,260,640);ctx.fillStyle='#557649';ctx.fillRect(680,0,280,640);
 // river
 ctx.fillStyle='#4a6870';ctx.beginPath();ctx.moveTo(560,0);ctx.bezierCurveTo(510,150,650,220,590,380);ctx.bezierCurveTo(540,520,650,570,625,640);ctx.lineTo(680,640);ctx.bezierCurveTo(700,520,590,490,650,360);ctx.bezierCurveTo(710,220,570,150,625,0);ctx.fill();
 // bridge
 rect(570,350,95,50,'#766342');for(let i=0;i<5;i++)rect(580+i*18,352,4,46,'#9a7b4d');rect(568,348,100,6,'#4e3d29');rect(568,398,100,6,'#4e3d29');
 // paths
 ctx.strokeStyle='#a79b67';ctx.lineWidth=35;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(480,640);ctx.lineTo(480,370);ctx.lineTo(380,300);ctx.lineTo(480,230);ctx.moveTo(480,330);ctx.lineTo(590,390);ctx.stroke();
 // houses
 drawHouse(270,310);drawHouse(540,260);drawHouse(390,160);
 // village well
 circle(480,360,28,'#b0a176');circle(480,360,19,'#5f6d61');circle(480,360,14,'#26372f');rect(466,345,28,5,'#60462d');
 // trees
 for(let i=0;i<28;i++){let x=(i*137+31)%280,y=(i*83+19)%640;if(i%3==0)x=680+(i*91)%280;drawTree(x,y)}
 // ruins tower
 rect(820,60,100,110,'#777764');rect(815,55,110,18,'#9a9275');rect(835,75,22,95,'#5f6155');rect(870,75,22,95,'#626352');for(let y=90;y<155;y+=18)rect(830,y,8,5,'#8d8970');circle(870,105,16,'#2f3631');rect(868,118,10,52,'#3c3d35');
 // shrine
 circle(130,130,22,'#8b8971');circle(130,130,13,'#4f594b');rect(126,140,8,35,'#777b67');
}
function drawHouse(x,y){rect(x-38,y-28,76,58,'#ad8953');ctx.fillStyle='#c29b60';ctx.fillRect(x-34,y-24,68,48);ctx.fillStyle='#4c3827';ctx.beginPath();ctx.moveTo(x-45,y-25);ctx.lineTo(x,y-60);ctx.lineTo(x+45,y-25);ctx.fill();rect(x-8,y+3,16,27,'#4a3525');rect(x-29,y-8,12,12,'#8eaa98')}
function drawTree(x,y){circle(x,y-18,25,'#405d38');circle(x-15,y-8,18,'#50733f');circle(x+17,y-7,20,'#4b7042');rect(x-4,y+8,8,20,'#60472e')}
function drawChar(p,isPlayer=false){ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#0004';ctx.beginPath();ctx.ellipse(0,12,12,5,0,0,7);ctx.fill();ctx.fillStyle=isPlayer?'#b9a37a':p.c;ctx.fillRect(-9,-7,18,19);ctx.fillStyle=isPlayer?'#6f7e58':'#4b3d32';ctx.fillRect(-8,8,6,10);ctx.fillRect(2,8,6,10);ctx.fillStyle=isPlayer?'#d1b89a':'#bfa28a';ctx.beginPath();ctx.arc(0,-10,7,0,7);ctx.fill();ctx.fillStyle=isPlayer?'#7b4e33':'#3b3027';ctx.fillRect(-8,-14,16,5);if(isPlayer){ctx.fillStyle='#b09d67';ctx.fillRect(7,-2,3,16);ctx.fillStyle='#d9d1a7';ctx.fillRect(8,-4,2,10)}ctx.restore()}
function drawEnemy(e){ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(0,e.r,14,5,0,0,7);ctx.fill();if(e.type==='boar'){circle(0,0,e.r,'#596847');circle(-11,-6,6,'#3e4a36');circle(11,-6,6,'#3e4a36');circle(-14,2,4,'#b1a77c');circle(14,2,4,'#b1a77c')}else if(e.type==='briar'){circle(0,0,e.r,'#354a32');for(let i=0;i<8;i++){ctx.rotate(.785);rect(-e.r-8,-3,12,6,'#687b48')}}else{ctx.globalAlpha=.85;circle(0,0,e.r,e.c);circle(-7,-8,7,'#7f6d82');circle(7,-8,7,'#7f6d82')}ctx.restore();if(e.hp<e.maxHp){rect(e.x-15,e.y-e.r-12,30,4,'#351d19');rect(e.x-15,e.y-e.r-12,30*(e.hp/e.maxHp),4,'#bd6547')}}
function update(dt){if(!started||dialog)return;let dx=0,dy=0;if(keys.ArrowLeft||keys.a)dx--;if(keys.ArrowRight||keys.d)dx++;if(keys.ArrowUp||keys.w)dy--;if(keys.ArrowDown||keys.s)dy++;if(dx&&dy){dx*=.707;dy*=.707}if(dx||dy){player.dir=dx>0?1:dx<0?3:dy>0?2:0;player.x=Math.max(15,Math.min(world.w-15,player.x+dx*125*dt));player.y=Math.max(20,Math.min(world.h-15,player.y+dy*125*dt))}
if(player.attack>0)player.attack-=dt;if(player.inv>0)player.inv-=dt;
for(const e of enemies){if(!e.alive)continue;let d=Math.hypot(player.x-e.x,player.y-e.y);if(d<140){let s=(e.type==='boar'?55:35)*dt;e.x+=(player.x-e.x)/d*s;e.y+=(player.y-e.y)/d*s}if(d<e.r+12&&player.inv<=0){hurt(e.type==='boar'?6:4)}}
if(boss.alive){let d=Math.hypot(player.x-boss.x,player.y-boss.y);if(d<180){boss.x+=(player.x-boss.x)/d*22*dt;boss.y+=(player.y-boss.y)/d*22*dt}if(d<boss.r+12&&player.inv<=0)hurt(8)}
for(const s of stones)if(!s.taken&&Math.hypot(player.x-s.x,player.y-s.y)<22){s.taken=true;player.coins+=1;toast('Moonstone found');}
checkQuest();checkPrompt();}
function hurt(n){player.hp-=n;player.inv=.8;if(player.hp<=0){player.hp=player.maxHp;player.x=480;player.y=430;player.coins=Math.max(0,player.coins-2);toast('You wake in the village square…')}}
function attack(){if(!started||dialog)return;if(player.attack>.18)return;player.attack=.32;let ax=player.x+(player.dir===1?23:player.dir===3?-23:0),ay=player.y+(player.dir===2?23:player.dir===0?-23:0);for(const e of enemies){if(e.alive&&Math.hypot(ax-e.x,ay-e.y)<e.r+20){e.hp-=player.atk;if(e.hp<=0){e.alive=false;gainXp(12);player.coins+=2;burst(e.x,e.y)}}}if(boss.alive&&Math.hypot(ax-boss.x,ay-boss.y)<boss.r+24){boss.hp-=player.atk;if(boss.hp<=0){boss.alive=false;quest=5;gainXp(30);burst(boss.x,boss.y);toast('The Briar Beast is defeated!')}}}
function gainXp(n){player.xp+=n;if(player.xp>=player.level*30){player.xp-=player.level*30;player.level++;player.maxHp+=10;player.hp=player.maxHp;player.atk+=3;toast('Level '+player.level+'! Strength renewed.')}}
function burst(x,y){for(let i=0;i<10;i++)particles.push({x,y,vx:(Math.random()-0.5)*80,vy:(Math.random()-0.5)*80,life:1})}
function checkQuest(){if(quest===0&&stones.filter(s=>s.taken).length>=3){quest=1;updateQuest();toast('The moonstones glow with a pale light')}}
function updateQuest(){const q=document.getElementById('questText');if(quest===0)q.text='Find 3 moonstones in the eastern forest.';if(quest===1)q.text='Return to Elder Rowan in the village.';if(quest===2)q.text='Visit Sable near the west marsh.';if(quest===3)q.text='Seek the lost shrine in the northwest.';if(quest===4)q.text='Defeat the Briar Beast at the tower.';if(quest===5)q.text='The Verdant Vale is safe. Glory awaits!'}
function checkPrompt(){let p='';let nearNpc=npcs.find(n=>Math.hypot(player.x-n.x,player.y-n.y)<35);if(nearNpc)p='E  Talk to '+nearNpc.name;if(p&&player.attack){}document.getElementById('prompt').style.display=p?'block':'none';document.getElementById('prompt').textContent=p}
function interact(){if(dialog){nextDialog();return}let n=npcs.find(n=>Math.hypot(player.x-n.x,player.y-n.y)<38);if(n){talk(n);return}if(Math.hypot(player.x-130,player.y-130)<40&&quest===3){quest=4;hasBlade=true;player.atk+=6;boss.alive=true;updateQuest();toast('Silver relic obtained! +6 attack')}else attack()}
function talk(n){if(n.id==='rowan'){if(quest===0)openDialog(n.name,n.dialog);else if(quest===1){quest=2;updateQuest();openDialog(n.name,['You found them all! Keep one close; the others feed the old beacon.','The witch Sable knows the path through the marsh. Seek her beyond the bridge.'])}else if(quest>=2)openDialog(n.name,['The vale remembers courage.','Our people are counting on you.'])}if(n.id==='mira')openDialog(n.name,n.dialog);if(n.id==='witch'){if(quest===2){quest=3;updateQuest();openDialog(n.name,['Aye, the briar beast grew on pain and old magic.','There is a silver shrine in the northwest. Its blade will wound the beast.'])}else openDialog(n.name,n.dialog)}}
function openDialog(speaker,text){dialog={i:0,text};document.getElementById('speaker').textContent=speaker;document.getElementById('dialogText').textContent=text[0];document.getElementById('dialog').style.display='block'}
function nextDialog(){dialog.i++;if(dialog.i>=dialog.text.length){document.getElementById('dialog').style.display='none';dialog=null}else document.getElementById('dialogText').textContent=dialog.text[dialog.i]}
function toast(t){let el=document.getElementById('toast');el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),2200)}
function draw(){ctx.clearRect(0,0,W,H);camera.x=Math.max(0,Math.min(world.w-W/scale,camera.x+(player.x-W/(2*scale)-camera.x)*.12));camera.y=Math.max(0,Math.min(world.h-H/scale,camera.y+(player.y-H/(2*scale)-camera.y)*.12));ctx.save();ctx.scale(scale,scale);ctx.translate(-camera.x,-camera.y);ground();for(const s of stones)if(!s.taken){circle(s.x,s.y,7,'#b9e4da');circle(s.x,s.y,3,'#eef7de')}for(const n of npcs)drawChar(n);for(const e of enemies)if(e.alive)drawEnemy(e);if(boss.alive)drawEnemy(boss);drawChar(player,true);if(player.attack>0){ctx.strokeStyle='#f1dea0';ctx.lineWidth=3;ctx.beginPath();ctx.arc(player.x,player.y,25,player.dir===1?-.8:player.dir===3?2.35:player.dir===0?3.9:0.8,player.dir===1?1:player.dir===3?4:player.dir===0?5.5:2.4);ctx.stroke()}for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.life-=.025;p.x+=p.vx*.016;p.y+=p.vy*.016;circle(p.x,p.y,3*p.life,'#d9c56f');if(p.life<=0)particles.splice(i,1)}ctx.restore();updateHud()}
function updateHud(){document.getElementById('hpbar').style.width=(player.hp/player.maxHp*100)+'%';document.getElementById('xpbar').style.width=(player.xp/(player.level*30)*100)+'%';document.getElementById('hp').textContent=player.hp+' / '+player.maxHp;document.getElementById('level').textContent='LV. '+player.level;document.getElementById('atk').textContent=player.atk;document.getElementById('coins').textContent=player.coins}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.startsWith('Arrow')){keys[e.key]=true;e.preventDefault()}if(e.key===' '||e.key==='Enter'||e.key.toLowerCase()==='e')e.preventDefault();});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.key.startsWith('Arrow'))keys[e.key]=false});
addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter'||e.key.toLowerCase()==='e')&&!e.repeat)interact()});
for(const b of document.querySelectorAll('[data-key]')){const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true});b.addEventListener('pointerup',()=>keys[k]=false);b.addEventListener('pointercancel',()=>keys[k]=false)}document.getElementById('act').addEventListener('pointerdown',e=>{e.preventDefault();interact()});
document.getElementById('start').addEventListener('click',()=>{document.getElementById('title').style.display='none';started=true;openDialog('Elder Rowan',["The vale is not as it was. Your old village, it seems, needs a hero.","I am Rowan. Speak to me by the square, and listen well."]) ;});
