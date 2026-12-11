const W=11,H=9;
let state={x:5,y:4,health:100,energy:10,supplies:8,relics:0,day:1,logs:[],over:false};
const relics=[{x:1,y:1},{x:9,y:2},{x:2,y:7}];
const gate={x:10,y:8};
const terrain=[];
const bad=["+2","×","!","~"];

function hash(x,y){return ((x*73856093)^(y*19349663)^(x+y*83492791))>>>0}
function rng(x,y){return ((hash(x,y)%1000)/1000)}
function makeMap(){
  for(let y=0;y<H;y++){terrain[y]=[];for(let x=0;x<W;x++){const r=rng(x,y);terrain[y][x]=r<.16?'water':r<.4?'forest':r<.48?'ruin':'plains'}}
  terrain[gate.y][gate.x]='ruin'; relics.forEach(p=>terrain[p.y][p.x]='relic');
}
makeMap();

function inView(x,y){return Math.max(Math.abs(x-state.x),Math.abs(y-state.y))<=2}
function isRelic(x,y){return relics.find(r=>r.x===x&&r.y===y)}
function setEvent(icon,title,text){document.getElementById('eventIcon').textContent=icon;document.getElementById('eventTitle').textContent=title;document.getElementById('eventText').textContent=text}
function log(text){state.logs.unshift(`DAY ${String(state.day).padStart(2,'0')} · ${text}`);if(state.logs.length>30)state.logs.pop()}

function render(){
  const map=document.getElementById('map');map.innerHTML='';
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const d=document.createElement('div');d.className=`tile ${terrain[y][x]}`;
    if(!inView(x,y))d.classList.add('fog');
    if(x===state.x&&y===state.y)d.classList.add('player');
    if(x===gate.x&&y===gate.y)d.classList.add('ruin');
    d.dataset.x=x;d.dataset.y=y;d.addEventListener('click',()=>moveTo(x,y));map.appendChild(d);
  }
  document.getElementById('healthText').textContent=`${state.health} / 100`;document.getElementById('healthBar').style.width=state.health+'%';
  document.getElementById('energyText').textContent=`${state.energy} / 10`;document.getElementById('energyBar').style.width=(state.energy*10)+'%';document.getElementById('energyBar').style.background=state.energy<=3?'#ad553e':'#b49a54';
  document.getElementById('suppliesText').textContent=`${state.supplies} ration${state.supplies===1?'':'s'}`;
  document.getElementById('relicText').textContent=`${state.relics} / 3`;document.getElementById('dayLabel').textContent=`DAY ${String(state.day).padStart(2,'0')}`;
  document.getElementById('coordsText').textContent=`E${state.x+1} · N${H-state.y}`;
  const dist=Math.abs(gate.x-state.x)+Math.abs(gate.y-state.y);document.getElementById('distanceText').textContent=`${dist} leagues remaining`;
}

function moveTo(tx,ty){
  if(state.over)return;
  if(Math.abs(tx-state.x)+Math.abs(ty-state.y)!==1){setEvent('⌖','KEEP TO THE PATH','Choose an adjacent tile. The isles are more dangerous at a distance.');return}
  if(state.energy<=0){setEvent('♨','EXHAUSTED','Make camp before setting out again.');return}
  if(terrain[ty][tx]==='water'){setEvent('≈','DEEP WATER','You cannot cross this stretch. Find a narrow shore or another route.');return}
  state.x=tx;state.y=ty;state.energy--;
  const here=terrain[ty][tx];
  if(here==='forest'&&rng(tx+state.day,ty)<.4){state.health-=8;setEvent('♜','THORNED PASSAGE','The forest fought back. 8 health lost.');log('Caught in thorned forest (-8 health)')}
  else if(here==='ruin'&&Math.random()<.25){state.health-=10;setEvent('!','TRAP SPRUNG','Old teeth beneath the moss. 10 health lost.');log('Triggered a ruin trap (-10 health)')}
  else if(here==='plains'){setEvent('•','OPEN COUNTRY','Clear ground reveals the horizon. The route feels steadier.');}
  const rel=isRelic(tx,ty);if(rel&&!rel.found){rel.found=true;state.relics++;setEvent('◆','SIGIL RECOVERED',`The ${['Tide','Storm','Sun'][state.relics-1]} Sigil is yours. ${3-state.relics?'Find the remaining sigils.':'The Gate will answer.'}`);terrain[ty][tx]='plains';log(`Recovered relic ${state.relics} of 3`)}
  if(tx===gate.x&&ty===gate.y){
    if(state.relics===3){win()}else{setEvent('⌖','THE SUNKEN GATE',`The gate is silent. ${3-state.relics} sigil${3-state.relics===1?'':'s'} remain unclaimed.`)}
  }
  if(state.health<=0){lose('The isles reclaim another name.')}
  if(state.energy<=0){setEvent('♨','DAYLIGHT FADING','Camp now to recover before nightfall.');}
  render();
}

function win(){state.over=true;setEvent('✦','DESTINY FULFILLED','The three sigils blaze in unison. The Sunken Gate opens, and your legend begins.');log('Opened the Sunken Gate');setTimeout(()=>openModal(`<h2>EXPEDITION COMPLETE</h2><p>You opened the Sunken Gate in <b>${state.day} days</b>, with <b>${state.health} health</b> remaining.</p><p><em>The islands will speak of you for generations.</em></p><button class="outline-button" onclick="location.reload()">BEGIN AGAIN</button>`),500)}
function lose(reason){state.over=true;setEvent('×','EXPEDITION LOST',reason);log('Expedition ended');setTimeout(()=>openModal(`<h2>THE ISLES CLAIM YOU</h2><p>${reason}</p><button class="outline-button" onclick="location.reload()">TRY AGAIN</button>`),400)}

function camp(){if(state.over)return;state.day++;state.energy=10;const gain=state.health<90?20:100-state.health;state.health=Math.min(100,state.health+gain);state.supplies=Math.max(0,state.supplies-1);setEvent('♨','SAFE CAMP','A warm fire beneath unfamiliar stars. Energy restored.');log('Made camp (-1 supply)');render()}
function useSupply(){if(state.over)return;if(state.supplies<=0){setEvent('◈','KIT EMPTY','No rations remain. Seek the ruins or make camp.');return}if(state.health>=100){setEvent('◈','HEALTH FULL','Save your ration for when wounds demand it.');return}state.supplies--;state.health=Math.min(100,state.health+25);setEvent('◈','RATION CONSUMED','25 health restored. Every provision has value.');log('Used supply (+25 health)');render()}
function explore(){if(state.over)return;if(state.energy<=0){setEvent('♨','TOO WEARY','Camp before making another exploration.');return}state.energy--;const roll=Math.random();if(roll<.22&&state.supplies<12){state.supplies++;setEvent('◈','ABANDONED CACHE','You find a sealed ration in the roots.');log('Found 1 supply')}else if(roll<.38){state.health=Math.max(1,state.health-12);setEvent('!', 'HOSTILE TERRAIN','Hidden wasps answer your intrusion. 12 health lost.');log('Ambushed while exploring (-12 health)')}else if(roll<.55){state.health=Math.min(100,state.health+10);setEvent('✚','HEALING SPRING','Cold water closes old wounds. 10 health restored.');log('Found healing spring (+10 health)')}else{setEvent('⌖','THE LAND OPENS','You mark new landmarks in the expedition journal.');log('Charted new terrain')}render()}

function openModal(html){document.getElementById('modalContent').innerHTML=html;document.getElementById('modal').classList.remove('hidden')}
function journal(){openModal(`<h2>EXPEDITION LOG</h2><p>${state.logs.length?state.logs.map(e=>`<div class="log-entry">${e}</div>`).join(''):'<div class="log-entry">No entries yet. The journey is unwritten.</div>'}</p><p><b>Objective:</b> Recover the Tide, Storm, and Sun Sigils, then reach the Sunken Gate.</p>`)}

document.getElementById('exploreBtn').onclick=explore;document.getElementById('campBtn').onclick=camp;document.getElementById('useBtn').onclick=useSupply;document.getElementById('journalBtn').onclick=journal;document.getElementById('closeModal').onclick=()=>document.getElementById('modal').classList.add('hidden');
document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>{const d=b.dataset.dir;moveTo(state.x+(d==='right'?1:d==='left'?-1:0),state.y+(d==='down'?1:d==='up'?-1:0))});
window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();const k={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]}[key];if(k){e.preventDefault();moveTo(state.x+k[0],state.y+k[1])}if(key==='e')explore();if(key==='c')camp();});
document.getElementById('soundBtn').onclick=function(){this.texted='';this.textContent=this.textContent==='♪'?'×':'♪'};
render();