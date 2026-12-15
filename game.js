const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,cam={x:0,y:0},zoom=1,selected=null,buildType=null,mouse={x:0,y:0},hover=null,day=1;
const state={gold:120,wood:85,stone:60,towers:0,quests:0};
const colors=['#72984f','#799d54','#6d944b','#7ba154','#669348'];
const tiles=[];const size=58,cols=24,rows=24;
for(let y=-7;y<rows;y++)for(let x=-7;x<cols;x++){
  let n=(Math.sin(x*12.9898+y*78.233)*43758.5453)%1;n=n<0?-n:n;
  if((x<2||y<2)&&x>-1&&y>-1) tiles.push({x,y,type:'home',color:'#d5c276'});else tiles.push({x,y,type:n>.92?'rock':n>.82?'bush':'grass',color:colors[Math.floor(n*5)%5],building:null});
}
function resize(){W=canvas.width=innerWidth*devicePixelRatio;H=canvas.height=innerHeight*devicePixelRatio;canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);}
addEventListener('resize',resize);resize();
function screen(){return{x:(mouse.x-W/devicePixelRatio/2)/zoom+W/devicePixelRatio/2+cam.x,y:(mouse.y-H/devicePixelRatio/2)/zoom+H/devicePixelRatio/2+cam.y}}
function iso(x,y){return{x:(x-y)*size*.5+W/devicePixelRatio*.5-cam.x,y:(x+y)*size*.25+H/devicePixelRatio*.43-cam.y}}
function inv(px,py){px=px-W/devicePixelRatio*.5+cam.x;py=py-H/devicePixelRatio*.43+cam.y;return{x:Math.floor((px/(size*.5)+py/(size*.25))/2),y:Math.floor((py/(size*.25)-px/(size*.5))/2)}}
function poly(cx,cy,pts,fill,stroke){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(cx+p[0],cy+p[1]):ctx.moveTo(cx+p[0],cy+p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
function drawTile(t){const p=iso(t.x,t.y);ctx.save();ctx.translate(p.x,p.y);poly(0,0,[[-size*.5,0],[0,-size*.25],[size*.5,0],[0,size*.25]],t.color,'#5f7d4666');
 if(t.type==='rock'){poly(-3,-2,[[-5,-3],[0,-9],[7,-3],[3,5],[-5,3]],'#7f8979','#596153');poly(1,-5,[[0,-7],[5,-3],[3,1]],'#a4a68e')}
 if(t.type==='bush'){ctx.fillStyle='#3e6637';ctx.beginPath();ctx.arc(-7,-5,6,0,7);ctx.arc(1,-9,8,0,7);ctx.arc(9,-4,5,0,7);ctx.fill()}
 if(t.building)drawBuilding(t.building);
 ctx.restore()}
function drawBuilding(type){ctx.save();ctx.translate(0,-10);if(type==='house'){poly(0,0,[[-17,5],[0,-5],[17,5],[0,16]],'#8c7b4d');poly(0,-22,[[-20,1],[0,-14],[20,1],[0,13]],'#a45f42','#633e30');poly(0,-15,[[-11,-2],[0,-9],[12,-1],[1,7]],'#c7ad67');ctx.fillStyle='#593d2b';ctx.fillRect(-4,2,8,12)}
 if(type==='tower'){ctx.fillStyle='#8f9675';ctx.fillRect(-12,-27,24,38);poly(0,-27,[[-14,-8],[0,-16],[14,-8],[0,0]],'#b5aa78','#686b52');for(let i=-9;i<=9;i+=9){ctx.fillStyle='#5d604f';ctx.fillRect(i,-37,6,8)}}
 if(type==='barracks'){ctx.fillStyle='#7b8066';ctx.fillRect(-18,-24,36,34);poly(0,-26,[[-23,-5],[0,-18],[23,-5],[0,7]],'#9c7a4d','#5a5038');ctx.fillStyle='#3d4434';ctx.fillRect(-5,-5,10,15)}ctx.restore()}
function draw(){ctx.clearRect(0,0,W,H);const g=ctx.createLinearGradient(0,0,0,H/devicePixelRatio);g.addColorStop(0,'#91ac67');g.addColorStop(1,'#638b47');ctx.fillStyle=g;ctx.fillRect(0,0,W,H/devicePixelRatio);
 ctx.save();ctx.globalAlpha=.18;ctx.fillStyle='#dbe7a1';for(let i=0;i<35;i++){ctx.beginPath();ctx.ellipse((i*137-cam.x*.3)%W,(i*91-cam.y*.2)%H,34,12,0,0,7);ctx.fill()}ctx.restore();
 tiles.forEach(drawTile);if(hover&&buildType&&!hover.building&&hover.type==='grass'){const p=iso(hover.x,hover.y);ctx.save();ctx.globalAlpha=.55;poly(p.x,p.y,[[-size*.5,0],[0,-size*.25],[size*.5,0],[0,size*.25]],'#dbe8a0','#f7f1c4');ctx.restore()}ctx.restore();drawShadow();}
function drawShadow(){ctx.fillStyle='rgba(18,35,18,.7)';for(let i=0;i<7;i++){let x=((i*313+day*17-cam.x)% (W+200))-100,y=100+(i*137)%Math.max(250,H/devicePixelRatio-200);if(i%2){}ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-12,y+28);ctx.lineTo(x+12,y+28);ctx.closePath();ctx.fill()}}
function updateHover(){hover=inv(mouse.x,mouse.y);hover=tiles.find(t=>t.x===hover.x&&t.y===hover.y)||null}
canvas.addEventListener('mousemove',e=>{mouse.x=e.offsetX;mouse.y=e.offsetY;updateHover()});
canvas.addEventListener('click',()=>{if(!hover||buildType===null)return;if(hover.building||hover.type==='rock'||hover.type==='bush'||(hover.x<0&&hover.x>-1)){toast('This land cannot be built on');return}const cost=buildType==='house'?40:buildType==='tower'?75:100;if(state.gold<cost){toast('Not enough gold');return}state.gold-=cost;hover.building=buildType;if(buildType==='tower'){state.towers++;checkQuests()}hover.type='grass';updateUI();toast(buildType==='house'?'Cottage established':buildType==='tower'?'Watchtower raised':'Keep constructed')});
function toast(s){const e=document.getElementById('toast');e.textContent=s;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1800)}
function updateUI(){document.getElementById('gold').textContent=state.gold;document.getElementById('wood').textContent=state.wood;document.getElementById('stone').textContent=state.stone;document.getElementById('questProgress').style.width=(Math.min(state.towers,2)/2*100)+'%';document.getElementById('questText').textContent=`Build 2 watchtowers (${state.towers}/2)`}
function checkQuests(){if(state.towers>=2){document.getElementById('questTitle').textContent='The Road Ahead';document.getElementById('questText').textContent='Scout the northern ruins';document.getElementById('questProgress').style.width='66%';document.getElementById('decreeCount').textContent='2/3';toast('Decree complete! New quest unlocked')}}
document.queryAll=document.querySelectorAll.bind(document);
document.queryAll('#build button').forEach(b=>b.onclick=()=>{document.queryAll('#build button').forEach(x=>x.classList.remove('active'));if(buildType===b.dataset.build){buildType=null}else{buildType=b.dataset.build;b.classList.add('active')}});
document.getElementById('modal').querySelector('.close').onclick=()=>document.getElementById('modal').classList.add('hidden');document.getElementById('play').onclick=()=>document.getElementById('modal').classList.add('hidden');document.getElementById('help').onclick=()=>document.getElementById('modal').classList.remove('hidden');document.getElementById('sound').onclick=e=>e.currentTarget.textContent=e.currentTarget.textContent==='♪'?'×':'♪';
function loop(){draw();requestAnimationFrame(loop)}loop();updateUI();