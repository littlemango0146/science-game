"use strict";
// The campaign and free trials share the same combat engine. One act spans three gates.
const gates=[
 {name:'竹影參道',zone:0,kind:'survive',goal:30,pack:[0,0,0,0,1],hint:'穿過足輕的包圍，用月斬衝過金色鬼眼。'},
 {name:'赤狼圍獵',zone:0,kind:'hunt',goal:3,pack:[0,0,1,4,0,1],hint:'擊破三隻金冠狼王。側移避開紅線，引狼撞向同伴。'},
 {name:'赤角武者',zone:0,kind:'boss',goal:12,pack:[0,0,4,1],hint:'預留月斬穿過紅彈，破盾後貼身輸出。'},
 {name:'冰燈渡口',zone:1,kind:'seal',goal:3,pack:[0,1,2,0,2,1],hint:'依次守住三座月燈。每座累積站滿 2 秒，離圈保留進度。'},
 {name:'霜甲鐵陣',zone:1,kind:'hunt',goal:3,pack:[0,0,2,3,4,1],hint:'重甲鬼蓄力時鎖定朝向。繞背或誘使赤狼撞破防禦。'},
 {name:'千燈妖姬',zone:1,kind:'boss',goal:12,pack:[0,1,2,0,1],hint:'優先擊破所有金色魂燈。點擊敵人或按 Tab 鎖定。'},
 {name:'熔岩破城',zone:2,kind:'kills',goal:110,pack:[0,0,1,6,6,4,3],hint:'斬妖 110 隻。沿交錯火線的空隙移動，引爆火鬼清場。'},
 {name:'雙鬼守關',zone:2,kind:'duel',goal:2,pack:[0,1,2,6,4,0],hint:'擊破結界師與重甲鬼。一鬼倒下，另一隻會狂暴。'},
 {name:'月蝕鬼王',zone:3,kind:'boss',goal:15,pack:[0,1,4,0,2],hint:'守住青色月印破盾，避開赤色月蝕環。'}
];
const relics=[
 ['疾風羽',7,'移速 +12%。移動時自動攻擊頻率額外 +15%。'],
 ['血刃',11,'所有傷害 +35%，受到傷害 +20%。'],
 ['寒鏡',20,'每次月斬落地引發冰環，緩速並造成 50 點基礎傷害。'],
 ['引魂盞',12,'每吸收 20 枚藍晶，回復 3 點生命並獲得 6% 能量。'],
 ['鳴神鼓',19,'斬破紅彈時，朝最近的敵人降下 180 點基礎傷害的落雷。'],
 ['破軍面',28,'對精英和首領的傷害 +30%，對普通敵人傷害 −10%。'],
 ['月讀',13,'施放奧義後追加一輪八方手裏劍，並重置月斬。'],
 ['狐焰珠',16,'爆炸擊中減速敵人時傷害 +60%，擊殺後必定引爆狐火。'],
 ['金剛印',9,'每關首次受擊免傷，並震退附近敵人。']
];
const foeNames=['足輕','夜蝠','鬼燈法師','重甲鬼','赤狼','首領','火鬼','結界師'];
let trial=false,round=0,task=null,focusMob=null,checkpoint=null;
const gateIndex=()=>stage%3*3+round;
const gate=()=>gates[gateIndex()];
const gateNo=()=>stage*3+round+1;
const hasRelic=id=>p.relics.includes(id);
const pad=n=>String(n).padStart(2,'0');

function atlasPanel(current,done=false){
 return '<div class="nineGrid">'+gates.map((g,i)=>{
  let state=i<current||done?'passed':i===current?'present':'future';
  return '<div class="gate '+state+'" style="--gx:'+i%3*50+'%;--gy:'+Math.floor(i/3)*50+'%;--ink:'+['#5ce4c5','#91d8ff','#ff9973'][Math.floor(i/3)]+'"><div class="gatePic"></div><div><small>'+pad(i+1)+'　'+(state==='passed'?'已通過':state==='present'?'進行中':g.kind==='boss'?'首領':'未到達')+'</small><b>'+g.name+'</b></div></div>'
 }).join('')+'</div>'
}
function towerBoard(i,view=false){
 let idx=view?gateIndex():0;
 let title=view?stageName():'九關夜行';
 let foot=view?button('返回暫停','pauseFromBook()')+button('繼續遊戲','resume()','sword',true):
 button('返回','loadout()')+button('踏入第一關','beginTower('+i+')','sword',true);
 show('tower',title,'MOONFALL　/　3 × 3',view?gate().hint:names[i]+'　·　'+['普通','修羅','煉獄'][hard]+'　·　依序闖過九關，擊敗三位首領',atlasPanel(idx)+(view&&!p.vows?'':vowPanel(i,view))+'<div class="towerNote">'+(view?objective():'每幕首關獲得遺物　◆　最高通過 '+(save.gates||0)+' / 9')+'</div>',foot,view?pauseFromBook:loadout)
}
function pauseFromBook(){mode='run';pause()}
function beginTower(i){
 if(checkpoint)return show('confirm','開始新局？','NEW RUN','新局會取代上次的關卡存檔，永久強化會保留。','',button('返回','towerBoard('+i+')')+button('續戰','continueGate()')+button('開新局','trial=false;start('+i+',0)','sword',true),()=>towerBoard(i));
 trial=false;start(i,0)
}
function nextAct(){
 if(trial)return chooseMap();
 stage++;round=0;enterGate()
}
function enterGate(){
 realm=gate().zone;nextStage();resume();hud();fx(290,.35,930,.14)
}
function saveGate(){
 if(trial)return;
 let hero={...p,hit:null,dashFrom:null,pending:[]};
 checkpoint=JSON.parse(JSON.stringify({version:6,hero,hard,chosen,stage,round,total,down,rerolls,endless,seed:runSeed,streams:{...streams}}));
 try{localStorage.setItem('moonfall_gate_v6',JSON.stringify(checkpoint))}catch{}
}
function readGate(){
 try{
  let d=JSON.parse(localStorage.getItem('moonfall_gate_v6'));
  if(d?.version===6&&[0,1,2].includes(d.hard)&&Number.isFinite(d.total)&&d.streams&&Array.isArray(d.hero?.links)&&Array.isArray(d.hero.pacts)&&d.hero.hits&&[0,1,2].includes(d.chosen)&&[0,1,2].includes(d.round)&&d.hero?.l?.length===12&&Array.isArray(d.hero.relics)&&d.hero.hp>0&&Number.isInteger(d.stage)&&d.stage>=0)checkpoint=d
 }catch{}
}
function clearGate(){
 checkpoint=null;try{localStorage.removeItem('moonfall_gate_v6')}catch{}
}
function refreshMenu(){
 let slot=$('resumeSlot');
 slot.hidden=!checkpoint;
 slot.innerHTML=checkpoint?button('續戰　關 '+pad(checkpoint.stage*3+checkpoint.round+1),'continueGate()','moon',true):''
}
function continueGate(){
 if(!checkpoint)return;
 let d=checkpoint;trial=false;hard=d.hard;start(d.chosen,0,d)
}
function initGate(){
 initSpirits();focusMob=null;p.block=hasRelic(8);p.lightning=0;
 task={startKills:p.kills,kills:0,spawned:0,progress:0,event:0,timer:1,seal:null,done:false};
 beginDuel();if(trial)return;
 p.dashFrom=null;saveGate();if(hasRelic(15))heal(8);
 const g=gate();
 if(g.kind==='seal')placeSeal();
 notify('第 '+gateNo()+' 關　'+g.name+'　·　'+g.hint,4.2)
}
function placeSeal(){
 task.seal={...pos(p,rand(0,TAU),task.kills?320:190),progress:0};
 for(let j=0;j<4;j++)Object.assign(spawn(j===0?2:0),pos(task.seal,j*Math.PI/2,104))
}
function objective(){
 let g=gate(),q=task.kills;
 if(g.kind==='boss')return chief?'擊敗 '+g.name:'首領倒數 '+Math.max(0,Math.ceil(g.goal-sec))+' 秒';
 if(g.kind==='survive')return '存活 '+Math.max(0,Math.ceil(g.goal-sec))+' 秒';
 if(g.kind==='kills')return '斬妖 '+Math.min(g.goal,p.kills-task.startKills)+' / '+g.goal;
 return (g.kind==='seal'?'點亮月燈 ':'討伐金冠 ')+q+' / '+g.goal
}
function gateProgress(){
 let g=gate();
 let v=g.kind==='kills'?p.kills-task.startKills:['boss','survive'].includes(g.kind)?sec:task.kills;
 return Math.min(100,Math.floor(v/g.goal*100))
}
function relicArt(id){
 if(id>=9)return '<i class="artTile treasure charm" style="--rx:'+id%3*50+'%;--ry:'+([0,47,100][Math.floor(id/3)-3])+'%"></i>';
 let row=Math.floor(id/3);
 return '<i class="artTile treasure" style="--rx:'+id%3*50+'%;--ry:'+([0,47,100][row])+'%"></i>'
}
function relicDraft(){
 let items=draftRelics().map(relicOption);
 if(!items.length){enterGate();return}
 show('relic','收取遺物','RELIC　/　'+pad(gateNo()-1),'第 '+(gateNo()-1)+' 關突破　·　三選一，同系遺物可疊加兩件及三件效果',cardDeck(items))
}
function recordGate(){
 if(!trial){save.gates=Math.max(save.gates||0,Math.min(9,gateNo()));persist()}
}
function completeGate(){
 if(trial||task.done||gate().kind==='boss')return false;
 let g=gate();
 let done=g.kind==='survive'?sec>=g.goal:g.kind==='kills'?p.kills-task.startKills>=g.goal:task.kills>=g.goal;
 if(!done)return false;
 task.done=true;recordGate();collectAll();p.prize+=4;heal(Math.ceil(p.max*(stage===0?.08:.04)));round++;
 if(round===1)relicDraft();else enterGate();
 return true
}
function spawnCaptain(k,a){
 let m=spawn(k,a,235,true);
 m.target=true;m.cd=.32;m.max=m.hp=Math.round((gate().kind==='duel'?3440:392+stage*354)*(1+hard*.45)*(1+Math.floor(stage/3)*1.3));
 m.r+=4;task.spawned++;return m
}
function towerWave(dt){
 eyeTick(dt);if(task.scars&&task.expire<=total)clearScar();if(stage%3===2)lateWave(dt);
 let g=gate(),act=stage%3;
 if(g.kind==='boss'&&sec>=g.goal&&!chief){
  chief=spawn(5,Math.PI*1.5,Math.min(H*.37,265));notify('首領現身　'+g.name);fx(115,.65,35,.28)
 }
 if(spawnCD<=0&&mobs.length<158){
  let count=chief?2:Math.min(7,2+act+Math.floor(sec/13)+Number(round===1));
  spawnCD=(chief?1.86:Math.max(.7,1.08-sec*.009-act*.09))/(1+.09*hard);
  for(let i=0;i<count;i++){
   let k=g.pack[Math.floor(roll('wave')*g.pack.length)];
   spawn(k,undefined,null,!chief&&sec>10&&roll('wave')<.028+act*.007)
  }
 }
 if(g.kind==='hunt'&&task.spawned<g.goal&&sec>=3+task.spawned*9){
  let k=act===0?4:3;
  spawnCaptain(k,rand(0,TAU));
  if(act===1)spawn(4,angle(p,mobs[mobs.length-1])+Math.PI,256)
 }
 if(g.kind==='duel'&&!task.spawned&&sec>=3){
  spawnCaptain(7,.5);spawnCaptain(3,-.25);
  for(let i=0;i<5;i++)spawn(6,1.3+i*.72,326)
 }
 if(g.kind==='seal'&&task.seal){
  let s=task.seal;
  if(dist(p,s)<68)s.progress+=dt;
  if(s.progress>=2){task.kills++;heal(5);energy(16);ring(s,160,'#85fff4',.4);task.seal=null;if(task.kills<g.goal)placeSeal()}
 }
 if(round===0&&sec>=(g.kind==='seal'?6:9)&&night===0){night=1;temple={...pos(p,rand(0,TAU),240),progress:0};notify('金色神龕　·　停留 3 秒換取祝福')}
 if(sec>=12+task.event*13&&!chief&&task.event<3){
  task.event++;let a=rand(0,TAU);
  for(let j=0;j<10+act*3;j++)spawn(g.pack[j%g.pack.length],a+j*TAU/(10+act*3),330);
  if(g.kind==='kills')spawn(7,a,280)
 }
 templeTick(dt)
}
function bestiary(){
 const entries=[
  '群體從兩側包抄。找隊形接縫突圍。',
  '搶到你前面攔截。突然折返甩開牠。',
  '保持距離發射紅彈。用月斬破彈回能。',
  '金弧正面減傷，繞背可造成 1.8 倍傷害。重擊後會短暫破甲。',
  '沿預判紅線撲擊。引牠撞進敵群，可以撞破重甲。',
  '赤角武者要斬彈，千燈妖姬要破燈，月蝕鬼王要守印。',
  '靠近或死亡後延時爆炸，爆風也能炸傷其他敵人。',
  '紫圈內的同伴減傷 48%。點選結界師優先攻擊。'
 ];
 show('fieldBook','妖怪圖鑑','FIELD GUIDE','點選目標或按 Tab 鎖定，點空地取消。', '<div class="creatures">'+entries.flatMap((d,i)=>(i===5?[5,6,7]:[foeRow(i)]).map(j=>'<article><i style="--row:'+j*100/9+'%"></i><div><strong>'+(i===5?bossNames[j-5]:foeNames[i])+'</strong><p>'+(i===5?instructions[j-5]+'，擊破結界。':d)+'</p></div></article>')).join('')+'</div>',button('返回暫停','pauseFromBook()')+button('繼續遊戲','resume()','sword',true),pauseFromBook)
}
readGate();refreshMenu()

