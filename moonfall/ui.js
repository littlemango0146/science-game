"use strict";
const $=s=>document.getElementById(s),paths={
sword:"M20 2h2v5h-2v2h-2v2h-2v2h-2v2h-2v2h2v2h-3v-1H9v2H7v2H5v1H2v-3h2v-2h2v-2h1v-2H5v-2H4v-2h2v1h2V9h2V7h2V5h2V3h6Zm-1 3h-2v2h-2v2h-2v2h-2v2H9v1h2v-1h2v-2h2V9h2V7h2Z",
fire:"M11 1h2v2h3v3h2v5h1V8h2v4h1v6h-2v2h-2v2h-4v-2h2v-4h-2v-3h-2v-2h-1v4H9v2H8v3h2v2H6v-2H4v-2H2v-6h2V9h2v3h2V7h2V5h1Z",
book:"M1 4h3V3h6v1h4V3h6v1h3v16h-9v2h-4v-2H1Zm2 2v12h7v1h1V6H9V5H5v1Zm10 0v13h1v-1h7V6h-2V5h-4v1ZM5 8h4v2H5Zm0 4h4v2H5Zm10-4h4v2h-4Zm0 4h4v2h-4Z",
sound:"M1 9h4V7h2V5h2V3h3v18H9v-2H7v-2H5v-2H1Zm13-2h2v2h2v6h-2v2h-2v-3h2v-4h-2Zm4-4h2v2h2v3h1v8h-1v3h-2v2h-2v-3h2v-3h1V9h-1V6h-2Z",
mute:"M1 9h4V7h2V5h2V3h3v18H9v-2H7v-2H5v-2H1Zm13-1h2v2h2v1h1v-1h2V8h2v3h-2v2h2v3h-2v-2h-2v-1h-1v1h-2v2h-2v-3h2v-2h-2Z",
full:"M2 2h8v3H5v5H2Zm12 0h8v8h-3V5h-5ZM2 14h3v5h5v3H2Zm17 0h3v8h-8v-3h5Z",
pause:"M5 4h5v16H5Zm9 0h5v16h-5Z",
skull:"M7 2h10v2h3v3h2v9h-4v5h-3v-3h-2v3h-2v-3H9v3H6v-5H2V7h2V4h3Zm-1 7v5h4v-4H8V9Zm12 0h-2v1h-2v4h4Z",
bolt:"M12 1h8L13 10h7L5 24l5-11H4Z",heart:"M4 4h6v2h4V4h6v2h2v8h-2v2h-2v2h-3v2h-2v2h-2v-2H9v-2H6v-2H4v-2H2V6h2Z",
star:"M10 1h4v5h2v2h2v2h5v4h-5v2h-2v2h-2v5h-4v-5H8v-2H6v-2H1v-4h5V8h2V6h2Zm0 9v4h4v-4Z",
dash:"M1 7h8V5h3V3h4v2h4v2h2v4h-2v2h-2v2h-2v2h-2v2H9v2H2v-2h4v-2h5v-2h2v-2H7v-2H3v-1h10V9H1Z",
moon:"M10 1h5v2h-4v2H9v3H7v6h2v3h3v1h6v-2h3v-2h2v3h-2v2h-2v2h-4v2H8v-2H5v-2H3v-3H1V8h2V5h2V3h5Zm7 3h2v3h3v2h-3v3h-2V9h-3V7h3Z",
bow:"M3 2h9v2h4v2h2v2h2v4h2v9h-2v-3h-2v-4h-1v-3h-2v2h-2v2h-2v2H9v3H7v2H2v-5h2v-2h3v-2h2v-2h2V9h2V7h-3V6H6V4H3Z",
shield:"M10 2h4v2h7v11h-2v3h-3v2h-2v2h-4v-2H8v-2H5v-3H3V4h7Zm1 4H6v7h2v3h2v2h1Z",
orbit:"M9 1h6v2h3v2h3v4h2v6h-2v4h-3v2h-3v2H9v-2H5v-2H3v-4H1V9h2V5h2V3h4ZM8 5v2H6v2H5v6h2v2h2v2h6v-2h2v-2h2V9h-2V7h-2V5Zm2 5h4v4h-4Z"};
function icon(key){return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" fill="currentColor" d="'+paths[key]+'"/></svg>'}
let mode='home',p,chosen=0,actions=[],backFn=null,hard=0,endless=false;
let save={souls:0,levels:[0,0,0,0],best:0,wins:0,mute:false};
try{Object.assign(save,JSON.parse(localStorage.getItem('moonfall_v1')||'{}'))}catch{}
function persist(){try{localStorage.setItem('moonfall_v1',JSON.stringify(save))}catch{}}
// The simulation can run independently without audio or a screen.
let ac,noise,score,cinema;
function scene(kind,done){if(cinema)cinema.play(kind,done);else done()}
function audioStart(){if(save.mute)return;try{ac??=new AudioContext();if(ac.state!=='running')ac.resume().catch(()=>{});score?.unlock();if(!noise){noise=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);let n=noise.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1}}catch{}}
function fx(f,t=.1,end=f*.5,v=.05,w='sine'){
 if(!ac||save.mute)return;let a=ac.currentTime,g=ac.createGain(),o;
 if(w=='noise'){o=ac.createBufferSource();o.buffer=noise;let q=ac.createBiquadFilter();q.frequency.setValueAtTime(f,a);q.frequency.exponentialRampToValueAtTime(end,a+t);o.connect(q);q.connect(g)}
 else{o=ac.createOscillator();o.type=w;o.frequency.setValueAtTime(f,a);o.frequency.exponentialRampToValueAtTime(end,a+t);o.connect(g)}
 g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.0001,a+t);g.connect(ac.destination);o.start();o.stop(a+t)}
function soundState(){score?.sync()}
function toolBar(){$('tools').innerHTML='<button class="square" aria-label="切換音樂與音效" onclick="mute()">'+icon(save.mute?'mute':'sound')+'</button>'+(p?'<button class="square" aria-label="暫停" onclick="pause()">'+icon('pause')+'</button>':document.fullscreenEnabled?'<button class="square" aria-label="切換全螢幕" onclick="full()">'+icon('full')+'</button>':'')}
function full(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})}
function mute(){save.mute=!save.mute;audioStart();soundState();toolBar();persist();fx(610)}
document.addEventListener('pointerdown',audioStart,true);
document.addEventListener('click',e=>{if(e.target.closest('button'))fx(650,.09,330,.04)},true);
function button(label,act,key='',gold=false){return '<button class="btn '+(gold?'gold':'')+'" onclick="'+act+'">'+(key?icon(key):'')+label+'</button>'}
$('menu').innerHTML=button('<span>開始遊戲</span>','loadout()','sword',true)+button('<span>魂火強化</span>','shop()','fire')+button('<span>遊戲指南</span>','guide()','book');
function show(name,title,eng,sub,content,foot='',back=null){
 $('home').inert=$('tools').inert=$('hud').inert=true;
 mode=name;backFn=back;clearMove();$('overlay').hidden=false;$('panel').className=name;$('panel').innerHTML='<div class="eyebrow"><i></i>'+eng+'<i></i></div><h1>'+title+'</h1>'+(sub?'<div class="sub">'+sub+'</div>':'')+content+'<div class="row">'+foot+'</div>';$('overlay').scrollTop=0;soundState()}
function home(){refreshMenu();$('home').inert=$('tools').inert=$('hud').inert=false;p=null;mode='home';$('home').hidden=$('sky').hidden=$('tools').hidden=false;$('hud').hidden=$('overlay').hidden=true;document.body.classList.remove('play');toolBar();soundState();clearMove()}
function resume(){$('home').inert=$('tools').inert=$('hud').inert=false;mode='run';$('overlay').hidden=true;clearMove();soundState();last=performance.now()}
function cards(data){
 actions=data.map(a=>a[5]);return '<div class="cards">'+data.map(([key,c,tag,n,d,fn,hint],i)=>'<button class="card" style="--tone:'+c+'" onclick="pick('+i+')"><div class="emblem">'+(names.includes(n)?'<div class="fighter f'+names.indexOf(n)+'"></div>':icon(key))+'</div><small>'+tag+'</small><h2>'+n+'</h2><p>'+d+'</p><b>'+(hint||'〔 '+(i+1)+' 〕')+'</b></button>').join('')+'</div>'}
function pick(i){if(['pick','level','deal','map','relic','pathPick'].includes(mode)&&actions[i]){audioStart();actions[i]()}}
const names=['朧月刀','流星弓','鳴神符'],colors=['#ff8b79','#65f1ee','#d6aeff'],icons=['sword','bow','bolt'];
function loadout(free=false){trial=free;show('pick',free?'自由試煉':'選擇部員','放課後夜行部　/　IX','普通　·　三幕九關　　斬破鬼眼，施展專屬反擊。',cards(names.map((n,i)=>[icons[i],colors[i],['凜　／　近戰','澪　／　遠程','夜弦　／　術式'][i],n,['第三刀滿月斬彈，反擊回復 6 點生命。','穿透箭矢可同時命中，貼身齊射傷害最高。','雷擊在敵群間跳躍，落單時集中轟擊。'][i],()=>trial?chooseMap(i):towerBoard(i),trial?'自由試煉':['見切　◆　赤焰迴斬','見切　◆　五重追射','見切　◆　連鎖天雷'][i]])),button('返回','home()')+button(free?'回到九關':'自由試煉','loadout('+(!free)+')')+button('難度　'+['普通','修羅','煉獄'][hard]+'　›','hard=(hard+1)%3;loadout(trial)'),home);if(!hard&&free)document.querySelector('.sub').innerHTML='自選地圖，保留原本的三幕 80 秒生存挑戰。';if(hard)document.querySelector('.sub').innerHTML=hard===1?'修羅　敵人生命 +55%、移速 +18%、傷害 +30%，魂火翻倍。':'煉獄　敵人生命 +110%、移速 +35%、傷害 +65%，魂火三倍。'}
// The original four save slots must keep their indices.
const upgrades=[
 [8,'長命','最大生命',15,''],[0,'利刃','所有傷害',8,'%'],
 [10,'瞬步','月斬冷卻',-.12,' 秒'],[13,'靈泉','初始奧義能量',15,'%'],
 [11,'洞察','暴擊率',1.5,'%'],[28,'討魔','對首領傷害',3,'%'],
 [7,'疾影','自動攻擊頻率',2,'%'],[9,'鐵壁','受到傷害',-2,'%'],
 [24,'回春','紅心回復量',1,''],[3,'避劫','地圖機關傷害',-5,'%'],
 [12,'引靈','藍晶拾取半徑',12,''],[14,'天機','每局重抽次數',1,'']
];
const rankPrices=[55,130,260,480,850];
const schools=[
 {name:'攻勢',ids:[1,4,5,6],hue:'#ffb079',art:19,title:'鳴雷',desc:'每累積 12 次暴擊，落雷追擊附近一名敵人，基礎傷害 110。'},
 {name:'守護',ids:[0,7,8,9],hue:'#82edce',art:15,title:'不滅',desc:'每局首次受到致命傷時保留 1 點生命，無敵 2 秒。'},
 {name:'身法',ids:[2,3,10,11],hue:'#99cbff',art:17,title:'反月',desc:'月斬成功斬破紅彈時，朝八方投射穿透手裏劍。'}
];
const invested=j=>schools[j].ids.reduce((sum,id)=>sum+save.levels[id],0);
const canAttune=j=>Number.isInteger(j)&&!!schools[j]&&invested(j)>=10;
save.levels=upgrades.map((_,i)=>Math.min(5,Math.max(0,Math.floor(+save.levels?.[i]||0))));
save.souls=Math.max(0,Math.floor(+save.souls||0));
save.firstBoss=!!save.firstBoss||save.wins>0;
if(!canAttune(save.attuned))save.attuned=schools.findIndex((_,j)=>canAttune(j));
let school=0;
function rankGate(l){
 if(l===3&&!save.firstBoss)return '擊敗首領後解鎖';
 if(l===4&&!save.wins)return '通關三幕後解鎖';
 return ''
}
function statValue(i,l){
 let value=Math.round(upgrades[i][3]*l*100)/100;
 return (value>0?'+':'')+value+upgrades[i][4]
}
function rankCard(i,last){
 let [tile,name,attr]=upgrades[i],l=save.levels[i],price=rankPrices[l],gate=rankGate(l);
 let enabled=!!price&&!gate&&price<=save.souls;
 let progress=Array.from({length:5},(_,k)=>'<i class="'+(k<l?'lit':'')+'"></i>').join('');
 let note=gate||(!price?'修行圓滿':enabled?'可強化':'尚欠 '+(price-save.souls));
 let buyBtn='<button type="button" class="pay" '+(enabled?'':'disabled')+' aria-label="'+name+(price?' 強化至 '+(l+1)+' 級，花費 '+price+' 魂火':' 已滿級')+'" onclick="buy('+i+')">'+(price?(enabled?'強化　':'')+icon('fire')+price:'已滿級')+'</button>';
 return '<article class="talent '+(last===i?'bought':'')+'"><div class="sigil">'+artTile(tile)+'</div><div class="talentInfo"><div class="talentHead"><strong>'+name+'</strong><span>'+l+' / 5</span></div><div class="pips">'+progress+'</div><div class="gain">'+attr+'　'+statValue(i,l)+(price?' <b> → '+statValue(i,l+1)+'</b>':'')+'</div><div class="offer"><small>'+note+'</small>'+buyBtn+'</div></div></article>'
}
function shop(j=school,last=-1,notice=''){
 school=j;
 const s=schools[j],points=invested(j),equipped=save.attuned===j,open=canAttune(j);
 let tabs='<div class="schools">'+schools.map((g,k)=>'<button aria-pressed="'+(j===k)+'" onclick="shop('+k+')" style="--hue:'+g.hue+'">'+g.name+' <small>'+invested(k)+'/20</small>'+(save.attuned===k?'<em>◆</em>':'')+'</button>').join('')+'</div>';
 let list='<div class="talents">'+s.ids.map(i=>rankCard(i,last)).join('')+'</div>';
 let trait='<div class="trait"><div class="traitArt">'+artTile(s.art)+'</div><div><strong>魂印 · '+s.title+'</strong> <small>'+(open?'僅可裝備一枚':'此系累積 10 級解鎖')+'</small><p>'+s.desc+'</p></div><button class="pay" '+(!open||equipped?'disabled':'')+' onclick="attune('+j+')">'+(equipped?'◆ 已裝備':open?'裝備魂印':points+' / 10')+'</button></div>';
 let wallet='<div class="wallet">'+icon('fire')+'<b>'+save.souls.toLocaleString('zh-Hant')+'</b> 魂火 <span>永久強化　·　下局生效</span></div>';
 let info='<div class="rule" role="status">'+(notice||('第 4 級需擊敗一名首領'+(save.firstBoss?' ✓':'')+'　·　第 5 級需通關三幕'+(save.wins?' ✓':'')))+'</div>';
 let top=$('overlay').scrollTop;
 show('shrine','魂火強化','SOUL SHRINE',wallet,'<div style="--hue:'+s.hue+'">'+tabs+list+trait+info+'</div>',button('返回','home()')+button('開始遊戲','loadout()','sword',true),home);
 if(last!==-1||notice)$('overlay').scrollTop=top
}
function buy(i){
 if(mode!=='shrine'||!schools[school].ids.includes(i))return;
 let l=save.levels[i],price=rankPrices[l];
 if(!price||rankGate(l)||save.souls<price)return;
 save.souls-=price;save.levels[i]++;
 let msg=upgrades[i][1]+' 已升至 '+(l+1)+' 級　·　花費 '+price+' 魂火';
 if(invested(school)===10){
  if(save.attuned===-1)save.attuned=school;
  msg+='　·　'+schools[school].title+(save.attuned===school?'已裝備':'已解鎖')
 }
 persist();fx(450,.4,1200);shop(school,i,msg)
}
function attune(j){
 if(mode!=='shrine'||!canAttune(j))return;
 save.attuned=j;persist();fx(320,.28,880);shop(j,-1,'已裝備「'+schools[j].title+'」　·　可免費更換魂印')
}
function guide(){show('guide','遊戲指南','HOW TO PLAY','主線依序挑戰三幕九關。第 3、6、9 關討伐首領。','<div class="sheet"><p><strong>移動</strong>　WASD、方向鍵或按住畫面拖動。自動攻擊，靠近藍晶收集經驗。點選敵人或按 Tab 鎖定，點空地取消。</p><p><strong>月斬　空白鍵</strong>　沿移動方向無敵衝刺。斬破紅色飛彈可立即重置冷卻並回復能量。靜止時優先瞄準可衝到的鬼眼，再瞄準敵人。</p><p><strong>奧義　E</strong>　擊殺妖怪累積能量。集滿後發動「月蝕」，清除彈幕、重創全場並減緩時間。</p><p><strong>神龕與覺醒</strong>　跟隨金色標記，在神龕圈內守住 3 秒。將武器升至三級並集齊指定秘術，即可自動覺醒。主線另可追加一項戰技。</p><p><strong>滿級聯動技</strong>　主武器和秘術任選兩招升滿，下次升級必出金色聯動卡。選取才會生效，不消耗原招。重抽會保留聯動卡，略過可在之後再選。升級或暫停時開啟聯動圖鑑可追蹤配方。</p><p><strong>首領結界</strong>　每幕首領在生命降至 68% 和 34% 時開啟結界。赤角武者要用月斬斬破紅彈，千燈妖姬要擊破所有金色魂燈，月蝕鬼王要在青色月印內累積停留 1.15 秒。成功可令首領暈眩，主線還能回復 5 點生命，暈眩期間增傷 32%，逾時會爆發震波。</p><p><strong>血月誓約</strong>　進入主線前，點選九關圖下方的誓約。可同時啟用三項，每項額外獲得 20% 魂火，本局內鎖定。</p><p><strong>鬼眼與見切</strong>　主線金眼出現時，用月斬穿過它，打斷妖術、重置月斬並賺取 3 點基礎魂火。也可在敵方攻擊生效的瞬間衝過危險區或突進的敵人，觸發見切，縮短冷卻 0.8 秒。兩者皆可施展行者的專屬反擊。朧月刀反擊時回復 6 點生命並短暫無敵，貼身滿月斬命中首領亦可格擋回血。</p><p><strong>成長</strong>　主線兩次升級至少相隔 12 秒，溢出的經驗會保留。守住神龕額外取得本級所需經驗的 35%、生命、能量及一次重抽。</p><p><strong>元素反應</strong>　主線中，月斬和狐火附火，霜環和飛輪附冰，奧義、破彈和鳴神符附雷。3 秒內擊中同一敵人，異種元素會產生反應。暫停後查看「元素與遺物」。</p><p><strong>第三幕 · 蝕痕</strong>　受傷後 5 秒內，每層令下一擊傷害提高 25%，最多三層。5 秒無傷、成功破盾或換關可以消除。</p><p><strong>戰場</strong>　每幕首關過後選遺物，同系兩件與三件各啟動額外效果。中途關閉可從本關起點續戰，死亡或結算後清除。自由試煉保留自選地圖和每幕 80 秒的規則。避開閃爍的警示區，擊敗首領可另獲戰場魂火。</p><p><strong>魂火強化</strong>　每項五級，依次花費 55、130、260、480、850 魂火。首次擊敗首領解鎖第四級，通關三幕解鎖第五級。每系合計 10 級可獲一枚魂印，首枚自動裝備。所有永久強化同時生效，魂印三選一，可於局外免費更換。</p><p><strong>暫停　Esc 或 P</strong>　查看招式與覺醒條件。每 40 連斬獲得 14% 能量，受傷或超過 2.1 秒沒有擊殺會中斷連斬。每 5 殺獲 1 魂火，每個首領額外獎勵 15 魂火，結算後永久保留。</p></div>',button('返回','home()')+button('開始遊戲','loadout()','sword',true),home)}
function pause(){if(mode!=='run')return;show('pause','暫停','PAUSED',stageName()+'　 ·　已獲得 '+earned()+' 魂火','<div class="sheet">'+(trial?'':(p.vows?'<p><strong>誓約</strong>　'+vowsList.filter((_,i)=>p.vows&(1<<i)).map(o=>o[0]).join('、')+'</p>':'')+'<p><strong>破眼 '+p.eyes+'　見切 '+p.counters+'</strong>　月斬穿過金眼可打斷施法，迎擊突進或衝過剛生效的攻擊可觸發見切。</p><p><strong>'+objective()+'</strong>　'+gate().hint+'</p>')+(p.relics.length?'<p><strong>遺物</strong>　'+p.relics.map(id=>relics[id][0]).join('、')+'</p>':'')+'<p><strong>魂印</strong>　'+(p.sealId<0?'尚未裝備':schools[p.sealId].title+'　·　'+schools[p.sealId].desc+(p.sealId===1&&p.savedLife?'（已觸發）':p.sealId===0?'（'+p.critCount+'/12）':''))+'</p><p><strong>戰場機關</strong>　'+routes[realm][1]+'</p><p><strong>首領結界</strong>　'+instructions[stage%3]+'</p><p><strong>武器與秘術</strong>　'+buildText()+'</p><p>'+evolveText()+'</p><p>空白鍵 衝刺斬彈　 ·　E 月蝕奧義　 ·　P 繼續</p></div>',(trial?'':button('九關圖','towerBoard(chosen,true)')+button('元素與遺物','spiritBook()'))+button('妖怪圖鑑','bestiary()')+button('聯動圖鑑','catalogue()','book')+button('結束本局','quitCheck()')+button('音效'+(save.mute?'關':'開'),'mute();resume();pause()')+button('繼續遊戲','resume()','sword',true),resume)}
function quitCheck(){show('quit','結束本局？','RETREAT','結算後可保留 '+earned()+' 魂火，本局招式將重置。','',button('結算','finish(false,true)')+button('繼續遊戲','resume()','',true),resume)}
let keys={},joy=null;
function clearMove(){keys={};joy=null}
addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;let k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(k))e.preventDefault();
 if(e.repeat)return;audioStart();if(mode==='film'){if(['Space','Enter','Escape','KeyP'].includes(k)){e.preventDefault();cinema.skip()}return}if(k==='Escape'||k==='KeyP'){if(mode==='run')pause();else if(mode!=='home'&&backFn)backFn();return}
 if(mode==='run'){if(k==='Tab'){e.preventDefault();targetCycle();return}keys[k]=true;if(k==='Space'||k==='ShiftLeft')dash();if(k==='KeyE')ultimate()}
 else if(mode==='home'&&k==='Enter'&&document.activeElement===document.body)loadout();else if(/^Digit[1-4]$/.test(k))pick(+k[5]-1)});
addEventListener('keyup',e=>delete keys[e.code]);addEventListener('blur',()=>{clearMove();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();soundState()});
$('world').onpointerdown=e=>{if(mode!=='run'||joy)return;$('world').setPointerCapture(e.pointerId);joy={id:e.pointerId,x:e.clientX,y:e.clientY,a:0,b:0}};
$('world').onpointermove=e=>{if(joy?.id===e.pointerId){joy.a=e.clientX-joy.x;joy.b=e.clientY-joy.y}};
$('world').onpointercancel=$('world').onpointerup=e=>{
 if(joy?.id!==e.pointerId)return;
 if(mode==='run'&&e.type==='pointerup'&&Math.hypot(joy.a,joy.b)<7)
  pickTarget(camX+(e.clientX-L/2)/S,camY+(e.clientY-B/2)/S);
 joy=null
};
for(let id of ['dash','ult']){$(id).className='skill';$(id).style.setProperty('--tone',id==='dash'?'#86f7ff':'#ffce78');$(id).onpointerdown=e=>{e.preventDefault();id==='dash'?dash():ultimate()}}
function direction(){let x=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),y=+(keys.KeyS||keys.ArrowDown||0)-(keys.KeyW||keys.ArrowUp||0);if(joy&&Math.hypot(joy.a,joy.b)>6){x=joy.a;y=joy.b}let l=Math.hypot(x,y)||1;return [x/l,y/l]}
toolBar()
