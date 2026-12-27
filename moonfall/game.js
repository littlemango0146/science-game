"use strict";
const TAU=Math.PI*2,cos=Math.cos,sin=Math.sin,rand=(a,b)=>a+roll()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),pos=(a,t,r)=>({x:a.x+cos(t)*r,y:a.y+sin(t)*r});
let mobs,bolts,gems,flares,arrows,fxs,marks,temple,chief,stage,sec,total,spawnCD,down,boost,shake,flash,hitRed,grace,freeze,tipTime,camX,camY,night,rerolls,clockId,lastHit,draftWait,ambush;
const zone=['竹影神社','霜鏡湖','熔火要塞','月蝕祭壇'];
const routes=[
 ['竹林伏刃','成排斬線掠過竹林，移到線與線之間。','#80edbf',5],
 ['薄冰崩裂','冰面減速，裂紋收攏前離開冰圈。','#94ddff',10],
 ['地火噴湧','熔岩沿路噴發，避開燃燒中的地面。','#ffa370',18],
 ['月蝕光陣','十字光束持續旋轉，順勢繞行或衝過。','#d5a5ff',25]
];
let realm=0,visited=[],threats=[],terrainCD=0;
function chooseMap(weapon=null){
 const fresh=weapon!==null,act=fresh?0:stage+1;
 let pool=[0,1,2,3].filter(id=>fresh||!visited.includes(id));
 if(!pool.length){visited=[];pool=[0,1,2,3].filter(id=>id!==realm)}
 actions=pool.map(id=>()=>{
  if(fresh)start(weapon,id);
  else{stage=act;realm=id;openStage()}
 });
 let html='<div class="routes" style="--n:'+pool.length+'">'+pool.map((id,i)=>{
  let [tag,desc,tone,prize]=routes[id];
  return '<button class="route" style="--tone:'+tone+';--bx:'+(id%2*100)+'%;--by:'+(id>1?100:0)+'%" onclick="pick('+i+')"><div class="land"><span>0'+(i+1)+'</span></div><div class="routeInfo"><h2>'+zone[id]+'</h2><strong>'+tag+'</strong><p>'+desc+'</p><b>討伐獎勵　+'+prize*(hard+1)+' 魂火</b></div></button>'
 }).join('')+'</div>';
 show('map','選擇戰場','NIGHTFALL　/　0'+(act+1),(act<3?'第'+['一','二','三'][act]+'幕':'無盡 '+(act-2))+'　·　'+bossNames[act%3]+'　·　'+['普通','修羅','煉獄'][hard]+(fresh?'':'　·　保留技能與契約'),html,fresh?button('返回武器選擇','loadout(true)'):'',fresh?()=>loadout(true):null)
}
// A single timeline drives both the telegraph and the hit test.
function danger(type,o,r,delay,life,dmg,extra={}){
 let h={type,x:o.x,y:o.y,r,t:-delay,delay,life,dmg,a:0,spin:0,len:620,col:'#ff4558',...extra};threats.push(h);return h
}
function lane(o,a,r,delay,life,dmg,spin=0,col='#ff4560'){
 return danger('line',o,r,delay,life,dmg,{a,spin,col})
}
function nova(o,delay,speed){
 danger('ring',o,14,delay,540/speed,22,{speed,col:'#ff5877'})
}
function inside(h,o){
 let d=dist(h,o),ang=angle(h,o)-h.a;
 if(h.type==='annulus')return d>=h.inner&&d<=h.r;
 if(h.type==='line')return Math.abs(sin(ang)*d)<=h.r&&Math.abs(cos(ang)*d)<=h.len;
 if(h.type==='ring')return Math.abs(d-(36+Math.max(0,h.t)*h.speed))<=h.r;
 return d<=h.r&&(h.type!=='fan'||cos(ang)>=cos(h.arc))
}
function biomeEvent(){
 let first=threats.length;
 let a=rand(0,TAU),level=Math.min(2,Math.floor(stage/1.5)+hard);
 if(!realm){
  for(let i=-1-level;i<=1+level;i++)lane(pos(p,a+Math.PI/2,i*96),a,21,1.25,.25,17,0,'#ffb04e')
 }else if(realm===1){
  for(let i=0;i<3+level;i++)danger('disc',pos(p,a+i*2.4,i?rand(118,216):0),80,1.65+.13*i,.29,19,{ice:true,col:'#6edaff'})
 }else if(realm===2){
  let dir=p.move?Math.atan2(direction()[1],direction()[0]):a;
  for(let i=-1;i<4+level;i++)danger('disc',pos(p,dir,i*81),54,1.12+(i+1)*.19,3.3,18,{lava:true,col:'#ff812e'})
 }else{
  let center=pos(p,a,145),ang=a+rand(-.4,.4),spin=(roll()<.5?1:-1)*(.68+.09*level);
  for(let i=0;i<2;i++)lane(center,ang+i*Math.PI/2,15,1.45,3.1,21,spin,'#ef73ff')
 }
 for(let j=first;j<threats.length;j++)threats[j].terrain=true
}
function tickField(dt){
 terrainCD-=dt;p.chill=false;
 if(terrainCD<=0&&(trial||!task.eye||task.eye.left>1.3)&&!(chief?.ward>0)&&!(trial&&sec>=77&&!chief)){
  biomeEvent();terrainCD=(chief?10:8.4)-Math.min(3,stage*.55+hard*.65)
 }
 for(let h of threats){
  let old=h.t;h.t+=dt;
  if(h.t<0){if(h.ice&&inside(h,p))p.chill=true;continue}
  if(old<0){if(h.bomb){
    for(let b of mobs)if(b.hp>0&&dist(h,b)<h.r+b.r)strike(b,185,1,170,angle(h,b));
    ring(h,h.r,'#ffb346',.28)
   }
   if(h.type==='disc')burst(h,h.col,12);if(h.lava||h.type==='fan')shake=Math.max(shake,3)}
  h.a+=h.spin*(h.t-Math.max(0,old));
  if(!h.spent&&inside(h,p)&&p.ifr<=0){damage(h.dmg*(h.terrain?1-.05*save.levels[9]:1),h.source||(h.terrain?routes[realm][0]:h.bomb?'火鬼爆炸':h.type==='fan'&&!chief?'重甲重擊':chief?.moveName||'衝擊波'));h.spent=!h.lava}
 }
 threats=threats.filter(h=>h.t<h.life)
}
function radial(m,num,start,speed){
 for(let j=0;j<num;j++)orb(m,start+j*TAU/num,speed)
}
const instructions=['月斬穿過紅彈','擊破金色魂燈','守住青色月印'];
function shield(m){
 let k=stage%3;
 m.phase++;m.ward=[4.8,8,5.5][k];m.cd=.23;m.special=.5;m.chain=m.wind=m.rush=m.stun=m.lock=0;m.pattern=m.phase-1;m.warp=null;m.seal=null;
 threats=[];bolts=[];marks=[];terrainCD=3.8;task.eye=null;task.shards=[];task.nextEye=sec+4;
 ring(m,145,'#ffd674',.53);fx(130,.4,530,.17,'triangle');
 if(k===0){radial(m,12,angle(m,p),166);p.cd=0}
 if(k===1)m.summon=true;
 if(k===2){m.eclipseCD=1.2;m.seal={...pos(p,angle(m,p)+1.4,132),progress:0}};
 notify(instructions[k]+'　·　破盾可令首領暈眩',2.2)
}
function release(m,success){
 m.ward=0;m.seal=null;m.moveName='';m.summon=false;
 for(let l of mobs)if(l.lamp)l.hp=0;
 m.cd=.85;m.special=.22;
 if(success){
  m.stun=1.4;bolts=[];if(!trial){clearScar();heal(5);p.atk=0;if(setBonus(3,3))p.block=true;}energy(15);burst(m,'#ffd86e',30);lineFx(p,m,'#fee291',.35,5,true);notify(trial?'結界破碎　·　首領暈眩':'破盾　◆　傷害 +32%　回復 5 點生命',1.45)
 }else{
  radial(m,16,angle(m,p),180);nova(m,.62,222);notify('結界爆發　·　衝過震波',1.6)
 }
}
function wardTick(m,dt,k,a){
 if(m.summon){
  m.summon=false;
  for(let i=0;i<m.phase;i++){
   let l=spawn(2,a+Math.PI/m.phase+(m.phase===3?Math.PI/3:0)+i*TAU/m.phase,138);
   l.lamp=true;l.hp=l.max=210*(1+hard*.45+Math.floor(stage/3));l.cd=1.3;l.r=22
  }
 }
 if(k===1&&!mobs.some(l=>l.lamp&&l.hp>0))return release(m,true);
 if(k===2){
  let s=m.seal;
  if(dist(p,s)<68)s.progress+=dt;
  if(s.progress>=1.15)return release(m,true)
 }
 if(m.cd<=0){
  if(k===0)for(let i=-2;i<=2;i++)orb(m,a+.32*i,186);
  else radial(m,9+m.phase*2,a+m.ward,146);
  m.cd=k===0?1.05:1.55
 }
 m.ward-=dt;if(m.ward<=0)release(m,false)
}
function bossBrain(m,dt){
 let k=stage%3,ph=m.phase,a=angle(m,p),d=dist(m,p),speed=1+.09*hard+.08*(ph-1);
 if(m.ward>0)return wardTick(m,dt,k,a);
 if(!trial&&k===2)moonBrain(m,dt);
 if(m.stun>0){m.stun-=dt;m.cd+=dt;m.special+=dt;return}
 if(m.wind>0){m.wind-=dt;if(m.wind<=0)m.rush=.36;return}
 if(m.rush>0){
  Object.assign(m,pos(m,m.aim,m.length*Math.min(dt,m.rush)/.36));m.rush-=dt;
  if(m.rush<=0){burst(m,'#f96138',15);if(m.chain<=0&&ph>1)nova(m,.42,205)}
  return
 }
 if(m.warp){
  m.warp.left-=dt;
  if(m.warp.left<=0){
   burst(m,'#db72ff',16);m.x=m.warp.x;m.y=m.warp.y;m.warp=null;burst(m,'#dd81ff',16);
   radial(m,8+ph*2,a,162)
  }
  return
 }
 if(m.cd<=0){
  if(k===0){for(let j=-ph;j<=ph;j++)orb(m,a+j*.27,175);m.cd=2.65/speed}
  if(k===1){radial(m,6+ph*2,m.t*1.72,142+ph*7);m.cd=.88/speed}
  if(k===2){radial(m,9+ph*3,m.t,162);for(let i=-1;i<=1;i++)orb(m,a+i*.27,225);m.cd=1.52/speed}
 }
 if(m.special<=0){
  let j=m.pattern%3;m.pattern++;m.special=2.9/speed;
  if(k===0){
   if(m.chain>0||j===0||(j===1&&d>325)){
    if(!m.chain)m.chain=ph;
    m.moveName='連環突進 ×'+m.chain;m.chain--;m.wind=.74/speed;m.aim=a;m.length=Math.min(540,d+82);
    m.special=m.wind+.36+(m.chain?.13:.8);return
   }else if(j===1){
    m.moveName='半月橫斬';danger('fan',m,245,.87,.27,29,{a,arc:1.65+.12*ph});m.lock=1.14
   }else{
    m.moveName='裂地震波';for(let i=0;i<ph;i++)nova(m,.58+i*.82,205+ph*10)
   }
  }else if(k===1){
   if(j===0){
    m.moveName='追魂燈陣';
    for(let i=0;i<5+ph;i++)danger('disc',pos(p,a+i*2.4,i?rand(94,187):0),58,.95+.14*i,.39,21)
   }else if(j===1){
    m.moveName='織火迴廊';for(let i=0;i<=ph;i++)lane(pos(p,a+1.57,(i-1)*110),a,23,1.12,.4,22)
    if(ph>1)lane(p,a+1.57,21,1.69,.35,22)
   }else{
    m.moveName='千燈輪舞';m.lock=2.7;
    for(let i=0;i<ph;i++)lane(m,a+i*Math.PI/ph,14,1.1,1.6,22,.86,'#ff789b')
   }
  }else{
   if(j===0){
    m.moveName='瞬獄十字斬';let at=pos(p,a,52);m.warp={...at,left:.94};
    for(let i=0;i<2;i++)lane(at,a+i*Math.PI/2,28,.94,.33,26,0,'#ff5fa6');
    if(ph===3)for(let i=0;i<2;i++)lane(at,a+.785+i*Math.PI/2,24,1.7,.28,26)
   }else if(j===1){
    m.moveName='月蝕星芒';m.lock=3.1;m.special=3.42;
    for(let i=0;i<ph+1;i++)lane(m,a+i*Math.PI/(ph+1),13,1.2,1.9,24,-.68,'#ed65ff')
   }else{
    m.moveName='滅世重月';nova(m,.69,240);nova(m,1.58,235);
    for(let i=0;i<ph;i++)danger('disc',pos(p,a+2.1*i,103),71,.98+.4*i,.45,23)
   }
  }
 }
 if(m.lock>0){m.lock-=dt;return}
 let t=a,v=k===0?94:k===1?73:88;
 if(d>365)v=212;
 else if(k!==0&&d<200)t+=d<110?2.45:1.58;
 Object.assign(m,pos(m,t,v*dt*speed*(m.slow>0?.77:1)))
}
function bossHint(m){
 if(m.ward>0)return instructions[stage%3]+(m.seal?' '+Math.floor(m.seal.progress/1.15*100)+'%':stage%3===1?' ×'+(m.summon?m.phase:mobs.filter(l=>l.lamp&&l.hp>0).length):'')+'　'+m.ward.toFixed(1)+'s';
 return m.stun>0?'暈眩中':m.moveName||'現身'
}

const bossNames=['赤角武者','千燈妖姬','月蝕鬼王'],evolved=['萬象月輪','九曜星雨','雷神降世'],needs=[2,3,1];
const powers=[
 ['sword','刀法','主武器傷害 +32%，強化攻擊範圍或目標數。',3,'#9befff'],
 ['orbit','霜環','週期釋放冰霜衝擊，緩速附近妖怪。每級增傷並擴大範圍。',4,'#67deff'],
 ['fire','狐火','擊殺時有 30% 機率引爆妖火。每級提高機率與傷害。',4,'#ff815a'],
 ['star','風魔','自動向四周投擲穿透手裏劍。每級增加 2 枚。',4,'#8df1c7'],
 ['moon','飛輪','召喚一枚繞身旋轉的月刃，持續切割路上的妖怪。',4,'#deafff'],
 ['bolt','疾風','所有自動招式的攻擊頻率 +18%。',4,'#fce199'],
 ['heart','血契','最大生命 +20，回復 35 點生命。',4,'#ff889a'],
 ['shield','金剛','受到傷害降低 12%，立即回復 15 點生命。',3,'#f4dfaa'],
 ['dash','殘影','移速 +8%，衝刺冷卻縮短 0.22 秒，衝刺傷害 +60%。',3,'#86eada'],
 ['sword','破軍','所有攻擊的暴擊率 +12%，暴擊造成 2.2 倍傷害。',4,'#fc9e83'],
 ['star','引魂','拾取範圍 +65%，經驗收益 +12%，立即吸收全場藍晶。',2,'#83bcff'],
 ['moon','月湧','奧義蓄能速度 +28%，立即增加 35% 能量。',3,'#c7adef']
];
function stageName(){if(!trial)return (p.vows?"◆ ":"")+pad(gateNo())+' · '+gate().name;return (stage<3?'第'+['一','二','三'][stage]+'幕':'無盡 '+(stage-2))+' · '+zone[realm]}
function evolveText(){return p.awake?'已覺醒「'+evolved[chosen]+'」'+(p.path!=null?' • '+pathsByWeapon[chosen][p.path][0]:'')+'　'+['每刀滿月，射出四道飛刃。','七重穿透，箭矢命中時爆炸。','落雷附帶範圍爆裂，連鎖次數增加。'][chosen]:'覺醒「'+evolved[chosen]+'」需要 '+names[chosen]+' Ⅲ ＋ '+powers[needs[chosen]][1]+' Ⅱ'}
// All 12 choose 2 combinations are available. Each pair has a trigger and an effect.
const linkNames=[
 '凜冬一閃 焚天一式 千刃星雨 月輪天舞 風神連擊 飲血妖兵 獅王破陣 幻影追襲 裂甲天罰 百鬼歸刃 月神降臨',
 '冰焰雙生 寒星飛雪 霜月旋刃 凜風雪舞 赤雪回春 冰封鐵壁 雪影無痕 碎冰裂地 寒燈引渡 廣寒月宮',
 '爆炎風車 赤焰輪舞 烈火焚風 浴火重生 業火鎮魂 焰影疾行 紅蓮破獄 鬼燈祭火 天火蝕月',
 '千刃風暴 風魔亂舞 血色流星 鐵羽風障 忍法分身 穿雲破軍 追魂千羽 星落月華',
 '疾旋鐮風 血月飛鐮 不動輪王 影輪追魂 斬鐵輪舞 幽冥飛環 望月天輪',
 '春風化雨 風神結界 風馳電掣 迅雷破陣 魂飛風起 風起月湧',
 '不滅金身 血影回生 修羅血怒 萬魂續命 血月獻祭',
 '金剛神步 白虎碎甲 鎮魂金鐘 月華神盾',
 '影殺破軍 幽影渡魂 踏月無痕',
 '破軍噬魂 天狼逐月',
 '萬魂朝月'
];
const abilityName=i=>i?powers[i][1]:names[chosen];
const artId=i=>i?i+2:chosen;
const maxed=i=>p.l[i]>=powers[i][3];
const pairKey=(a,b)=>Math.min(a,b)*12+Math.max(a,b);
const signature={14:16,40:17,107:18,69:19,1:20,2:21,3:22,79:24,131:25,32:26,93:27};
const triggers=['主武器每攻擊 5 次','霜環釋放時','狐火引爆時','風魔投擲時','飛輪擊中時','每 3 秒喚起疾風','每 12 殺回復 3 點生命','每 4 秒消除近身敵彈並無敵 0.42 秒','每次衝刺後','暴擊時','每吸收 8 枚藍晶','發動奧義時'];
const rewards=['','', '在目標周圍引爆狐火，造成 135 點傷害。','向四周射出 12 枚穿透手裏劍。','在敵陣旋斬，造成 155 點範圍傷害。','自動攻擊頻率額外提高 40%，持續 2 秒。','吸取敵人精氣，回復 5 點生命並震傷近敵。','清除身邊敵彈，獲得 0.6 秒無敵。','留下分身，向最近的敵人斬出 3 道劍氣。','召來破甲雷擊，對生命最高的近敵造成 280 點傷害。','吸取全場藍晶，每枚為你補充 1% 奧義能量。','回復 12% 奧義能量，並釋放月光衝擊。'];
const specials={
 1:'每 5 次主攻擊掀起寒潮，造成 135 點傷害並冰封敵人 1 秒。',
 14:'霜環引發 3 團狐火。所有攻擊對緩速敵人額外造成 50% 傷害。',
 40:'飛輪命中後向八方投射穿透手裏劍，並追加一次旋斬。冷卻 1 秒。',
 69:'每 3 秒降雷重擊最多 4 個敵人。暴擊額外縮短主武器冷卻。',
 79:'每 12 殺回復 10 點生命，清除身邊敵彈並獲得 1.5 秒無敵。',
 107:'衝刺後回復 12% 奧義能量，並在起點和終點引爆月光。',
 131:'每吸收 8 枚藍晶，回復 18% 奧義能量並釋放全方位月刃。'
};
const recipes=[];
linkNames.forEach((s,a)=>s.split(' ').forEach((name,j)=>{
 const b=a+j+1,id=pairKey(a,b),trigger=id===40?4:a;
 const cd=[0,0,1.9,0,1.5,0,0,0,0,1.8,0][trigger];
 recipes.push({id,a,b,name,trigger,cd:id===40?1:cd,desc:specials[id]||triggers[trigger]+'，'+rewards[b]+(cd?'冷卻 '+cd+' 秒。':'')})
}));
const recipe=id=>recipes.find(r=>r.id===id);
const linkName=r=>r.id===1&&chosen===2?'冰雷天劫':r.name;
const pairLabel=r=>abilityName(r.a)+' × '+abilityName(r.b);
function buildText(){
 return p.l.map((l,i)=>l?abilityName(i)+' '+l:'').filter(Boolean).join('、')+
 p.links.map(id=>'　◆ '+linkName(recipe(id))).join('')+(p.pacts.length?'　｜　'+p.pacts.join('、'):'')
}
function readyLinks(){
 return recipes.filter(r=>maxed(r.a)&&maxed(r.b)&&!p.links.includes(r.id)).sort((x,y)=>
    (y.id===p.tracked)-(x.id===p.tracked)||
    Math.max(p.order[y.a],p.order[y.b])-Math.max(p.order[x.a],p.order[x.b])||
    Math.min(p.order[y.a],p.order[y.b])-Math.min(p.order[x.a],p.order[x.b]))
}
function learnLink(id){
 const r=readyLinks().find(q=>q.id===id);if(!r)return;
 p.links.push(id);p.dashFrom=null;if(p.tracked===id)p.tracked=null;
 afterPick();resume();p.ifr=Math.max(p.ifr,1.2);
 notify('聯動習得　◆　'+linkName(r),2.5);
 fx(265,.36,1290,.125);fx(990,.32,1880,.06);
 ring(p,181,'#ffc976',.46);burst(p,'#ffecac',19);flash=.15;
 // Trigger one immediate cast as a reward before switching to the normal condition.
 pulseLink(r,nearest(p,460)||p);p.linkTimers[id]=total+r.cd;
}
function dispatch(trigger,at){
 if(!p.links.length||p.casting)return;
 for(const id of p.links){
  const r=recipe(id);if(r.trigger!==trigger||total<(p.linkTimers[id]||0))continue;
  p.linkTimers[id]=total+r.cd;
  p.pending.push({id,x:at.x,y:at.y})
 }
}
function tickLinks(){
 if(!p.links.length)return;
 if(total>=p.windAt){dispatch(5,p);p.windAt=total+3}
 if(total>=p.guardAt){dispatch(7,p);p.guardAt=total+4}
 if(p.pending.length&&p.nextCast<=total){
  const item=p.pending.shift();p.nextCast=total+.095;pulseLink(recipe(item.id),item)
 }
}
function pulseLink(r,at){
 p.casting=true;
 try{
  const foe=nearest(p,530),target=r.a===2||r.a===4||r.a===9?at:foe||at;
  const gold='#ffe8a3',blue='#89faff',purple='#e5b7ff';
  const flashAt=(a,rad,n,c)=>blast(a,rad,n,c,c==='#ff7945'?1:c==='#7aeaff'?2:0);
  const swordBurst=(a,n)=>{
    fxs.push({type:'slash',x:a.x,y:a.y,r:155,a:total,full:true,t:.385,max:.385,flip:0});
    flashAt(a,155,n,'#bf87ff')
  };
  const radial=(a,n)=>{for(let i=0;i<n&&arrows.length<108;i++)projectile(TAU*i/n+total,true,a)};
  const smite=(m,n)=>{lineFx({x:m.x-42,y:m.y-238},m,purple,.3,2.4,true);strike(m,n,4)};
  const guard=t=>{clearShots(176);p.ifr=Math.max(p.ifr,t);ring(p,176,gold,.42)};
  const moon=a=>flashAt(a,154,120,'#bf87ff');
  const hp=n=>{heal(n);label(p,'+'+n,'#83ffa4')};
  if(total>=p.linkTextAt){
   fxs.push({type:'text',x:p.x,y:p.y-45,vx:0,vy:-19,n:linkName(r),col:gold,big:false,t:.85,max:.85});p.linkTextAt=total+1.6
  }
  fxs.push({type:'seal',x:p.x,y:p.y,r:92,cl:powers[r.b][4],t:.55,max:.55});
  if(r.id===1){
   for(const m of mobs)if(dist(p,m)<230+m.r){m.frozen=1;m.slow=Math.max(m.slow,2)}
   flashAt(p,230,135,'#7aeaff');return
  }
  if(r.id===14){
   let a=angle(p,target);
   for(let j=0;j<3;j++)flashAt(pos(p,a+TAU*j/3,119),121,130,'#ff7945');return
  }
  if(r.id===40){radial(at,8);swordBurst(at,125);return}
  if(r.id===69){for(const m of mobs.filter(m=>m.hp>0&&dist(m,p)<520).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,4))smite(m,155);return}
  if(r.id===79){hp(10);guard(1.5);return}
  if(r.id===107){energy(12);moon(p.dashFrom||p);moon(at);return}
  if(r.id===131){energy(18);swordBurst(p,185);return}
  if(r.a===7)guard(.42);
  if(r.a===6)hp(3);
  switch(r.b){
   case 2:flashAt(target,132,135,'#ff7945');break;
   case 3:radial(r.a===2?at:p,12);break;
   case 4:swordBurst(target,155);break;
   case 5:p.frenzy=total+2;ring(p,135,blue,.34);break;
   case 6:hp(5);flashAt(p,160,91,'#ffc061');break;
   case 7:guard(.6);break;
   case 8:{
    const dir=angle(p,target);
    for(let i=-1;i<=1;i++){
     const a=pos(p,dir+i*.33,65+i*48),b=pos(a,dir,156);
     fxs.push({type:'ghost',x:a.x,y:a.y,d:0,a:dir,face:cos(dir)<0?-1:1,t:.39,max:.39});
     lineFx(a,b,blue,.31,3);
     for(const m of mobs){const dx=m.x-a.x,dy=m.y-a.y,h=dx*cos(dir)+dy*sin(dir);if(h>=-m.r&&h<156+m.r&&Math.abs(dx*sin(dir)-dy*cos(dir))<m.r+32)harm(m,84)}
    }break
   }
   case 9:{
    let m=mobs.filter(m=>m.hp>0&&dist(m,p)<550).sort((a,b)=>b.hp-a.hp)[0];
    if(m)smite(m,280);else ring(p,80,purple,.3);break
   }
   case 10:{
    let n=0;gems=gems.filter(g=>{if(g.red||g.done)return true;absorb(g);n++;return false});energy(n);ring(p,216,blue,.49);break
   }
   case 11:energy(12);moon(r.a===2||r.a===4?target:p);break
  }
 }finally{p.casting=false}
}

function earned(){return vowPay((Math.floor(p.kills/5)+down*15+p.prize)*(1+hard))}
function notify(t,d=2.3){$('tip').textContent=t;tipTime=d;$('tip').hidden=false}
function start(i,id=0,recover=null){
 seedRun(recover?.seed??Math.floor(Math.random()*4294967296));round=0;
 realm=id;visited=[];
 chosen=i;let hp=100+save.levels[0]*15;
 p={vows:trial?0:vows,relics:[],hits:{},lastSource:'',vx:0,vy:0,sealId:save.attuned,savedLife:false,critCount:0,lightning:0,prize:0,links:[],linkTimers:{},pending:[],masteries:0,order:Array(12).fill(0),tracked:null,windAt:3,guardAt:4,nextCast:0,linkTextAt:0,frenzy:0,absorbed:0,casting:false,chain:0,chainT:0,maxChain:0,x:0,y:0,hp,max:hp,face:1,kills:0,lvl:1,xp:0,next:8,l:[1,0,0,0,0,0,0,0,0,0,0,0],awake:false,charge:save.levels[3]*15,cd:0,ifr:0,rush:0,dx:0,dy:0,atk:0,swings:0,ice:0,stars:0,orbit:0,move:false,pacts:[],dmg:1+save.levels[1]*.08,armor:1-.02*save.levels[7],leech:0,revive:0,pulse:false,gain:1,tempo:1+.02*save.levels[6],slain:0};
 stage=total=down=shake=flash=hitRed=freeze=boost=night=grace=0;lastHit=-1;rerolls=3+save.levels[11];endless=false;
 $('sky').hidden=$('home').hidden=true;$('hud').hidden=false;document.body.classList.add('play');toolBar();
 $('portrait').style.backgroundImage='url(girls.webp)';$('portrait').style.backgroundPosition=(i*50)+'% 20%';
 if(recover){
  p=JSON.parse(JSON.stringify(recover.hero));
  ({stage,round,total,down,rerolls,endless}=recover);realm=gate().zone;streams={...recover.streams}
 }
 openStage(recover?'resume':'enter')
}
function openStage(kind='enter'){
 nextStage();hud();
 scene(kind,()=>{resume();fx(290,.35,930,.12)})
}
function nextStage(){
 visited.push(realm);threats=[];terrainCD=7;p.chill=false;p.x=p.y=0;
 sec=0;p.pending=[];chief=temple=null;mobs=[];bolts=[];gems=[];flares=[];arrows=[];marks=[];fxs=[];spawnCD=.8;clockId='';p.ifr=1.6;p.cd=0;p.actAt=-5;p.rush=0;p.chainT=0;boost=0;night=0;draftWait=3.5;initGate();ambush=Math.floor(rand(0,3));
 for(let j=0;j<9;j++)spawn(0,TAU*j/9,rand(96,238));
 if(trial)notify(stage===0?(matchMedia('(pointer:coarse)').matches?'拖動移動　·　右下月斬衝刺　·　自動攻擊':'WASD 移動　·　空白鍵 月斬　·　E 奧義　·　自動攻擊'):stageName(),5)
}
function artTile(n){
 let k=n%16;
 return '<i class="artTile '+(n>15?'legendArt':'')+'" aria-hidden="true" style="--ax:'+(k%4*100/3)+'%;--ay:'+(Math.floor(k/4)*100/3)+'%"></i>'
}
function jointArt(r){
 let code=signature[r.id];
 if(r.a===0){
  if(chosen===2&&r.b===1)code=23;
  else if(chosen!==0&&r.b<=2||chosen!==1&&r.b===3)code=undefined
 }
 return code!=null?artTile(code):'<div class="duo">'+artTile(artId(r.a))+artTile(artId(r.b))+'</div>'
}
function cardDeck(items){
 actions=items.map(o=>o.fn);
 return '<div class="deck">'+items.map((o,j)=>'<button class="scrollCard '+(o.recipe?'gilded':'')+'" onclick="pick('+j+')" style="--tone:'+o.c+'">'+
 '<div class="scene">'+(o.recipe?jointArt(o.recipe):o.relic!=null?relicArt(o.relic):artTile(o.tile))+'<kbd>'+(j+1)+'</kbd></div>'+
 '<div class="cardBody"><div class="rank">'+o.tag+(o.max?'<span class="rankMarks">'+Array.from({length:o.max},(_,i)=>'<i class="'+(i<o.l?'lit':i===o.l?'gain':'')+'"></i>').join('')+'</span>':'')+'</div>'+
 '<h2>'+o.n+'</h2><p>'+o.d+'</p></div><div class="basis">'+o.hint+'</div></button>').join('')+'</div>'
}
function statsFor(i,l){
 const a=l+1;
 return [
 ['每刀基礎傷害 +32%，斬擊半徑增至 '+(118+a*12)+'。','每箭基礎傷害 +32%，'+(a===3?'齊射增至 5 支。':'每箭最多貫穿 5 個目標。'),'雷擊基礎傷害 +32%，最多連鎖 '+(3+a)+' 個目標。'][chosen],
 '每 '+(3.2-.17*a).toFixed(2)+' 秒釋放霜環，造成 '+(16+14*a)+' 點傷害並緩速 2 秒。',
 '擊殺時有 '+(20+10*a)+'% 機率引爆妖火，造成 '+(24+16*a)+' 點範圍傷害。',
 '向四周投擲 '+(4+2*a)+' 枚手裏劍，每枚穿透最多 5 個敵人。',
 '召喚第 '+a+' 枚環身月刃，每次命中造成 '+(25+6*a)+' 點傷害。',
 '自動攻擊頻率 +18%，累計加成 '+(18*a)+'%。',
 '最大生命 +20，立即回復 35 點生命。',
 '受到的傷害降低 12%，立即回復 15 點生命。',
 '移速 +8%，衝刺冷卻縮短 0.22 秒，衝刺傷害 +60%。',
 '暴擊率升至 '+(7+12*a+save.levels[4]*1.5)+'%，暴擊時造成 2.2 倍傷害。',
 '拾取範圍 +65%，經驗收益 +12%，立即吸收全場藍晶。',
 '奧義蓄能速度 +28%，立即增加 35% 能量。'
 ][i]
}
function basicCard(i){
 let l=p.l[i],max=powers[i][3],ready=l+1===max,other=p.l.findIndex((v,j)=>j!==i&&maxed(j)),track=recipe(p.tracked);
 let hint=ready?(other>=0?'滿級後，下次可選聯動技':'本次升至滿級'):((i===0||i===needs[chosen])&&!p.awake?'◆　武器覺醒所需':'再升 '+(max-l-1)+' 級滿級');
 if(track&&[track.a,track.b].includes(i))hint='追蹤中　·　'+linkName(track);
 return {tile:artId(i),n:abilityName(i),d:statsFor(i,l),tag:(!i?'主武器':l?'強化':'新秘術')+'　'+(l+1)+' / '+max,l,max,c:i?powers[i][4]:colors[chosen],hint,fn:()=>gainSkill(i)}
}
function gainSkill(i){
 if(maxed(i))return;
 afterPick();p.l[i]++;
 if(i===6){p.max+=20;heal(35)}if(i===7)heal(15);if(i===10)collectAll();if(i===11)energy(35);
 if(!p.awake&&p.l[0]>=3&&p.l[needs[chosen]]>=2){
  p.awake=true;flash=.4;notify('覺醒 ◆ '+evolved[chosen],3);fx(130,.6,900,.15)
 }else fx(750,.2,1250);
 if(maxed(i)){
  p.order[i]=++p.masteries;
  let unlocked=readyLinks().filter(r=>r.a===i||r.b===i);
  if(unlocked.length)notify(abilityName(i)+' 滿級　◆　下次升級可選 '+unlocked.length+' 組新聯動',3.3);
  else notify(abilityName(i)+' 滿級　·　再練滿一招可選聯動技')
 }
 if(!trial&&p.awake&&p.path==null)pathDraft();else resume()
}
function levelup(again=false){
 let available=readyLinks(),slots=available.length?2:3;
 let pool=powers.map((x,i)=>i).filter(i=>!maxed(i)),ids=[];
 const alternatives=pool.filter(i=>!again||!p.offer.includes(i));
 p.canRoll=pool.length>slots;
 const add=i=>{if(pool.includes(i)&&ids.length<slots){pool.splice(pool.indexOf(i),1);ids.push(i)}};
 if(!again){
  p.switchIndex=0;
  let track=recipe(p.tracked);
  if(track){
   const parts=[track.a,track.b].filter(i=>!maxed(i));
   if(parts.length)add(parts[p.lvl%parts.length])
  }
  if(p.l[0]<3&&(p.lvl%3===0||p.lvl===2))add(0);
  if(p.l[needs[chosen]]<2&&(p.lvl%3===1||p.lvl===2))add(needs[chosen]);
  if(p.lvl%2===0){
   const growing=pool.filter(i=>p.l[i]>0).sort((a,b)=>(powers[a][3]-p.l[a])-(powers[b][3]-p.l[b]));
   if(growing.length)add(growing[0])
  }
 }else if(alternatives.length>=slots)pool=alternatives;
 else alternatives.forEach(add);
 while(ids.length<slots&&pool.length)add(pool[Math.floor(roll('loot')*pool.length)]);
 if(!ids.length&&!available.length){heal(50);p.dmg+=.12;notify('百術圓滿　傷害 +12%');return}
 p.offer=ids;fx(460,.3,930);displayDraft()
}
function displayDraft(){
 const available=readyLinks(),n=available.length,focus=available[p.switchIndex%n],items=p.offer.map(basicCard);
 if(focus){
  items.unshift({recipe:focus,n:linkName(focus),tag:'◆　滿級聯動技',c:'#ffda82',d:focus.desc,hint:pairLabel(focus),fn:()=>learnLink(focus.id)});
 }
 const track=recipe(p.tracked);
 const status=focus?'選取金色卡牌習得聯動技，保留原本兩招。':track?'追蹤「'+linkName(track)+'」　'+progressFor(track.a)+' ＋ '+progressFor(track.b):evolveText();
 const footer=(n>1?button('切換聯動　'+(p.switchIndex+1)+' / '+n,'p.switchIndex=(p.switchIndex+1)%'+n+';displayDraft()','',true):'')+
 button('聯動圖鑑','catalogue()','book')+(rerolls&&p.canRoll?button((n?'重抽普通卡':'重抽')+'　× '+rerolls,'rerolls--;levelup(true)'):'');
 show('level','選擇秘術','LEVEL '+p.lvl,status,cardDeck(items),footer)
}
function progressFor(i){return abilityName(i)+' '+p.l[i]+'/'+powers[i][3]}
let bookOrigin,bookA,bookB,bookPage;
function catalogue(){
 bookOrigin=mode;const target=recipe(p.tracked)||readyLinks()[0];
 bookA=target?target.a:0;bookB=target?target.b:needs[chosen];bookPage=0;bookRender()
}
function closeBook(){
 if(bookOrigin==='level')displayDraft();
 else {mode='run';pause()}
}
function bookSelect(i){
 if(i===bookA||i===bookB)return;
 if(bookPage===0)bookA=i;else bookB=i;
 bookPage=1-bookPage;bookRender()
}
function chooseRecipe(id){
 const r=recipe(id);bookA=r.a;bookB=r.b;bookRender()
}
function trackLink(id){
 const avail=readyLinks();
 if(avail.some(r=>r.id===id)&&bookOrigin==='level')p.switchIndex=avail.findIndex(r=>r.id===id);
 else p.tracked=p.tracked===id?null:id;
 closeBook()
}
function bookRender(){
 const r=recipe(pairKey(bookA,bookB)),known=p.links.includes(r.id),ready=maxed(bookA)&&maxed(bookB);
 const tiles=powers.map((o,i)=>'<button class="bookTile '+([bookA,bookB].includes(i)?'marked':'')+'" onclick="bookSelect('+i+')">'+artTile(artId(i))+'<span>'+abilityName(i)+'</span><small>'+(maxed(i)?'滿級':p.l[i]+' / '+o[3])+'</small></button>').join('');
 const pairs=[bookA,bookB].map((id,j)=>'<button class="ingr '+(bookPage===j?'replacing':'')+'" onclick="bookPage='+j+';bookRender()">'+progressFor(id)+'</button>').join(' × ');
 const all=readyLinks();
 const readyList=all.length?'<div class="linkList">可選聯動 '+all.map(o=>'<button onclick="chooseRecipe('+o.id+')">'+linkName(o)+'</button>').join('')+'</div>':'';
 let label=known?'已習得':ready&&bookOrigin==='level'?'放到本次選項':p.tracked===r.id?'取消追蹤':'追蹤此配方';
 show('book','聯動圖鑑','FUSION', '任選兩招升到滿級，下次升級必出聯動卡。追蹤配方可優先抽到所需招式。',
 '<div class="bookLayout"><div class="tileGrid">'+tiles+'</div><div class="detail"><div class="pairArt">'+jointArt(r)+'</div><div class="ingredients">'+pairs+'</div><h2>'+linkName(r)+'</h2><p>'+r.desc+'</p></div></div>'+readyList+
 '<div class="bookText">選擇要替換的招式，再點選插畫。已習得 '+p.links.length+' / 66</div>',button('返回','closeBook()')+(known?'':button(label,'trackLink('+r.id+')','',true)),closeBook)
}

function deals(){
 let opts=[
 ['fire','#ff856a','傷害 +45%','赤鬼之誓','獲得強大攻擊力，但受到的傷害也提高 25%。',()=>{p.dmg+=.45;p.armor*=1.25}],
 ['heart','#ff91ac','每 10 殺回血','血月之誓','每擊殺 10 隻妖怪回復 2 點生命。',()=>p.leech+=2],
 ['bolt','#ffe096','攻頻 +32%','疾雷之誓','自動招式加速，衝刺冷卻再縮短 0.2 秒。',()=>{p.tempo+=.32;p.pulse=true}],
 ['moon','#a894ff','死而復生','還魂之誓','受到致命傷時復活一次，恢復 70% 生命並清除彈幕。',()=>p.revive++],
 ['orbit','#94faf0','衝刺引爆','流光之誓','每次衝刺結束時，震傷周圍敵人並清除附近飛彈。',()=>p.nova=true],
 ['star','#b8e4ff','能量 +60%','蝕日之誓','奧義蓄能提速，立即集滿能量。',()=>{p.gain+=.6;energy(100)}]
 ].filter(o=>!p.pacts.includes(o[3]));
 for(let i=opts.length-1;i>0;i--){let j=Math.floor(roll('loot')*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]]}
 let choices=opts.slice(0,3).map(o=>{let fn=o[5];o[5]=()=>{fn();p.pacts.push(o[3]);nextAct()};return o});
 const oathArt={'赤鬼之誓':28,'血月之誓':8,'疾雷之誓':29,'還魂之誓':15,'流光之誓':30,'蝕日之誓':31};
 show('deal','締結契約','OATH','已擊敗'+bossNames[stage%3]+'，回復 20% 生命。選擇一項契約進入下一幕。',cardDeck(choices.map(([key,c,tag,n,d,fn])=>({tile:oathArt[n],n,d,fn,c,tag,hint:'本局持續生效'}))))
}
function summary(){return deathReport()+'<div class="stats">'+[['斬妖',p.kills],['最高連斬',p.maxChain],['時間',timeStr(total)],['等級',p.lvl],['首領',down],['魂火','+'+earned()]].map(a=>'<div>'+a[0]+'<strong>'+a[1]+'</strong></div>').join('')+'</div><div class="shrineRecap">魂火餘額　'+save.souls+'　·　'+(save.wins?'已解鎖第五級強化':save.firstBoss?'已解鎖第四級強化':'擊敗首領可解鎖第四級')+'</div><div class="sheet">'+buildText()+'<br><strong>'+evolveText()+'</strong></div>'}
function finish(win=false,retire=false){
 if(mode==='end')return;
 if(!trial)clearGate();save.souls+=earned()-p.slain;p.slain=earned();save.best=Math.max(save.best,p.kills);if(win)save.wins++;persist();
 show('end',win?'破曉凱旋':retire?'歸還神社':'夜行落幕',win?'VICTORY':'MOONFALL',stageName()+'　 ·　最高斬妖 '+save.best,summary(),button('主畫面','home()')+button('魂火強化','home();shop()')+button(win?'挑戰無盡':'再戰一局',win?'endless=true;nextAct()':trial?'home();chooseMap(chosen)':'home();beginTower(chosen)','sword',true),home);fx(win?250:210,.45,win?890:45,.14)
}
function heal(n){if(p.hp<=0)return;p.hp=Math.min(p.max,p.hp+n)}
function energy(n){p.charge=Math.min(100,p.charge+n)}
function absorb(a){if(!a.red){p.absorbed++;if(p.absorbed%8===0)dispatch(10,p);if(hasRelic(3)&&p.absorbed%20===0){heal(3);energy(6)}}if(a.red){let amount=(trial?10:7)+save.levels[8];heal(amount);label(p,'+'+amount,'#9dffad')}else p.xp+=a.value*(1+p.l[10]*.12)}
function collectAll(){for(let a of gems)absorb(a);gems=[]}
function nearest(a,limit=1e6,skip=null){if(a===p&&focusMob?.hp>0&&!(focusMob.ward>0)&&!skip?.has(focusMob)&&dist(a,focusMob)<limit)return focusMob;
 let best=null;for(let m of mobs){if(m.hp<=0||m.ward>0||skip?.has(m))continue;let d=dist(m,a);if(d<limit){best=m;limit=d}}return best}
function dash(){
 if(mode!=='run'||p.cd>0||p.rush>0)return;
 let [x,y]=direction();if(!x&&!y){let m=task.eye&&dist(task.eye,p)<194?task.eye:nearest(p);let a=m?angle(p,m):p.face===1?0:Math.PI;x=cos(a);y=sin(a)}
 p.dx=x;p.dy=y;p.rush=.155;p.ifr=Math.max(p.ifr,.28);p.cd=Math.max(.65,2.4-.12*save.levels[2]-.22*p.l[8]-(p.pulse?.2:0)-(hasRelic(12)?.35:0)-(setBonus(0,3)?.35:0));p.hit=new Set();p.counter=false;p.parried=false;p.dashFrom={x:p.x,y:p.y};vowEcho(p.dashFrom);fx(4900,.21,240,.42,'noise');fx(410,.16,64,.1)
}
function clearShots(r,counter=false){
 let reflected=false;
 for(let b of bolts)if(b.life>0&&dist(p,b)<r){b.life=0;burst(b,'#9effff',5);reflected=true}
 if(counter&&reflected&&!p.counter){p.counter=true;p.cd=0;energy(22);
 if(!trial){let b=nearest(p,490);if(b){lineFx(p,b,'#dd9bff',.27,5,true);imbue(b,4);if(hasRelic(4))harm(b,180)}}
 if(p.sealId===2){for(let j=0;j<8;j++)projectile(j*TAU/8+total,true);label(p,'反月','#9affff')}
 if(chief?.ward>0&&stage%3===0)release(chief,true);
 else label(p,'破彈！','#9effff');fx(1100,.23,1850,.12);shake=5}
}
function ultimate(){
 if(mode!=='run'||p.charge<100)return;
 if(hasRelic(6)){p.cd=0;for(let i=0;i<8;i++)projectile(TAU*i/8,true)}
 p.charge=hasRelic(17)?20:0;if(hasRelic(17))p.frenzy=Math.max(p.frenzy,total+4);p.ifr=Math.max(p.ifr,1.15);boost=2.65;flash=.26;shake=9;bolts=[];marks=[];ring(p,650,'#e1faff',.6);
 for(let m of mobs){if(dist(p,m)<Math.max(W,H)*.65+60){strike(m,155+p.lvl*11,4);lineFx(pos(m,-.8,73),pos(m,2.34,73),'#edffff',.43,4)}}
 fx(145,.65,26,.36);fx(7500,.48,40,.75,'noise');notify('奧義  ·  月蝕',1.8)
}
const specs=[[22,40,12,10],[14,78,10,9],[42,37,14,13],[104,26,20,19],[48,42,16,14],null,[32,65,10,12],[88,39,14,17]];
function spawn(k,a=rand(0,TAU),r=null,elite=false){
 let s=stage%3,base=specs[k]||[ [4800,10300,19800][s]*(1+Math.floor(stage/3)*1.6),40+4*s,24,34],hp=base[0]*(k===5?1:1.07+stage*.78+sec*.007)*[1,1.55,2.1][hard]*(elite?3:1);
 let at=pos(p,a,r??Math.min(570,Math.min(W*.54/(Math.abs(cos(a))+.001),H*.54/(Math.abs(sin(a))+.001)))+29);
 let m={...at,k,side:cos(a*3)>0?1:-1,facing:a+Math.PI,cracked:0,slam:0,elite,hp,max:hp,speed:base[1]*rand(.9,1.15)*[1,1.18,1.35][hard]*(1.14+stage*.09),dmg:base[2],r:base[3]*(elite?1.35:1),t:rand(0,6),slow:0,hurt:0,cd:rand(.9,2.3),special:3,wind:0,rush:0,bumpX:0,bumpY:0,blade:0,face:1};
 if(!trial&&k!==5){m.speed*=(stage===0?1.06:1.13)+hard*.03;if(elite)m.cd=.58}
 if(k===5&&s===2&&!trial){m.max=m.hp=Math.round(hp*1.35)}
 if(k===5){m.gates=[.68,.34];m.phase=1;m.pattern=m.stun=m.chain=0;m.ward=0;m.cd=.45;m.special=.68}mobs.push(m);return m
}
function wave(dt){
 sec+=dt;total+=dt;spawnCD-=dt;if(!trial)return towerWave(dt);
 if(sec>=80&&!chief){chief=spawn(5,Math.PI*1.5,Math.min(H*.37,265));soundState();notify('首領現身　'+bossNames[stage%3]);fx(115,.65,35,.28)}
 if(spawnCD<=0&&mobs.length<165){
 let count=chief?2:2+Math.floor((sec+stage*19)/28);
 spawnCD=(chief?1.72:Math.max(.66,1.17-sec*.006-stage*.15))/(1+.09*hard);
 for(let i=0;i<Math.min(count,9);i++){let h=roll(),t=sec+stage*32;spawn(h<.13&&t>40?3:h<.24&&t>26?4:h<.38&&t>12?2:h<.62&&t>6?1:0,undefined,null,sec>36&&roll()<.028+stage*.009)}
 }
 if(sec>=18&&night===0){night=1;temple={...pos(p,rand(0,TAU),350),progress:0};notify('金色神龕出現　·　圈內停留 3 秒',3)}
 if(sec>=32&&night===1){
 night=1.5;
 if(ambush===0){for(let j=0;j<14;j++)spawn(4,j*TAU/14,340);notify('赤狼圍獵　·　避開突進紅線')}
 if(ambush===1){for(let j=0;j<9;j++)spawn(2,j*TAU/9,320);notify('鬼燈結陣　·　衝刺斬開紅彈')}
 if(ambush===2){for(let j=0;j<8;j++)spawn(3,j*TAU/8,300,j%4===0);notify('重甲鬼陣　·　當心金冠精英')}
 }
 if(sec>=49&&night===1.5){night=2;for(let j=0;j<22;j++)spawn(1,j*TAU/22,320);notify('百鬼夜行　·　突破包圍')}
 if(sec>=67&&night===2){night=3;let side=rand(0,TAU);for(let j=0;j<30+Math.min(stage,3)*8;j++)spawn(j%5===0?1:0,side+(j%2)*Math.PI+rand(-.6,.6),rand(280,440));notify('夾擊　·　首領即將現身')}
 templeTick(dt)
}
function templeTick(dt){
 if(temple){if(dist(p,temple)<86)temple.progress+=dt;if(temple.progress>=3){temple=null;heal(16);energy(40);collectAll();p.xp+=trial?p.next:Math.ceil(.35*p.next);rerolls++;notify(trial?'神龕祝福　·　升級，回復生命與能量':'神龕　·　經驗 +35%　重抽 +1　回復生命與能量',3);fx(340,.4,1100)}}
}
function harm(m,n,k=0,a=0){
 if(m.hp<=0||m.ward>0)return;let crit=roll()<.07+p.l[9]*.12+.015*save.levels[4];
 let v=Math.round(n*p.dmg*(crit?2.2:1)*(m.slow>0&&p.links.includes(14)?1.5:1));
 v=resisted(m,v);
 if(crit&&p.sealId===0&&++p.critCount===12){p.critCount=0;p.lightning++}
 if(crit)dispatch(9,m);if(crit&&p.links.includes(69))p.atk=Math.max(0,p.atk-.012);
 if(m.k===5){
 v=Math.max(1,Math.round(v*(!trial&&m.stun>0?1.32:1)*(1+.03*save.levels[5])*[.76,.66,.59][stage%3]));
 if(m.gates.length&&m.hp-v<=m.gates[0]*m.max){
 v=Math.max(0,Math.floor(m.hp-m.gates.shift()*m.max));shield(m)
 }}
 m.hp-=v;m.hurt=.085;
 if(fxs.length<128&&(crit||m.hp<=0||m.k===5))fxs.push({type:'impact',x:m.x,y:m.y,a:angle(m,p),size:crit?86:46,t:.185,max:.185});
 if(k&&!m.lamp&&m.k!==5){m.bumpX+=cos(a)*k;m.bumpY+=sin(a)*k}
 if(crit||m.k===5&&fxs.length<110||fxs.length<55)label(m,v,crit?'#ffde72':'#e7faff',crit);
 if(m.hp<=0){
 aftermath(m);vowVolley(m);p.kills++;if(p.kills%12===0)dispatch(6,p);p.chain=p.chainT>0?p.chain+1:1;p.chainT=2.1;p.maxChain=Math.max(p.maxChain,p.chain);
 if(p.chain%40===0){energy(14);fx(500,.2,850,.065);label(p,'連斬 +14%','#ffcb77',true)}
 if(setBonus(3)&&p.kills%25===0)heal(5);
 if(setBonus(5)&&p.kills%6===0)flares.push({x:m.x,y:m.y,t:.15});
 if(p.leech&&p.kills%10===0)heal(p.leech);energy(((trial?1.4:1.04)+p.l[11]*.45)*p.gain);
 gems.push({x:m.x,y:m.y,value:m.elite?6:m.k===3?3:1,red:false});
 if(roll()<(trial?(m.elite?.32:.005):(m.elite?.22:.003)))gems.push({x:m.x+12,y:m.y,red:true});
 if(p.l[2]&&roll()<.2+p.l[2]*.1)flares.push({x:m.x,y:m.y,t:.13});
 burst(m,m.k===2?'#e592ff':'#fa5260',m.k===5?48:6);
 if(total-lastHit>.09){fx(175,.08,43,.07,'triangle');lastHit=total}
 }
}
function damage(n,source='妖術'){
 if(p.ifr>0||p.hp<=0)return;
 if(p.block){p.block=false;p.ifr=.8;blast(p,130,35,'#ffd56a');label(p,'金剛印','#ffd56a');return}
 let d=Math.round(eclipseDamage(n)*[1,1.3,1.65][hard]*p.armor*(1-p.l[7]*.12));p.hits[source]=(p.hits[source]||0)+d;p.lastSource=source;p.hp-=d;p.chainT=0;p.ifr=.61;shake=7;hitRed=.34;label(p,'−'+d,'#ff7070',true);fx(210,.24,39,.2,'triangle');fx(1300,.16,150,.22,'noise');
 if(hasRelic(14)&&p.hp>0)frostBloom(p,165,1);
 if(p.hp<=0&&p.sealId===1&&!p.savedLife){p.savedLife=true;p.hp=1;p.ifr=2;ring(p,109,'#90ffce',.5);notify('不滅　·　免死一次，無敵 2 秒')}
 else if(p.hp<=0&&p.revive){p.hp=Math.ceil(p.max*.7);p.revive--;p.ifr=3;bolts=[];notify('還魂　·　再戰！')}
}
function blast(at,r,n,c,key=0){
 if(key===1&&setBonus(5,3)){n*=1.4;r*=1.4}
 ring(at,r,c,.28);
 for(let m of mobs)if(dist(at,m)<r+m.r){
  if(key)imbue(m,key);
  harm(m,n*(key===1&&hasRelic(7)&&m.slow>0?1.6:1),85,angle(at,m))
 }
}
function projectile(t,star=false,at=p){arrows.push({x:at.x,y:at.y,a:t,star,life:star?.84:1.04,speed:star?350:555,left:star?5:3+p.l[0],hit:new Set()})}
function auto(dt){
 let l=p.l[0],speed=p.tempo+(hasRelic(0)&&p.move ? .15 : 0)+.18*p.l[5]+(p.frenzy>total?.4:0),dtA=dt*speed;
 p.atk-=dtA;p.ice-=dtA;p.stars-=dtA;p.orbit+=dtA*3.4;
 if(p.l[3]&&p.stars<=0){dispatch(3,p);p.stars=2.15;let n=4+2*p.l[3];for(let j=0;j<n;j++)projectile(total+TAU*j/n,true)}
 if(p.l[1]&&p.ice<=0){let s=p.l[1],r=122+26*s;blast(p,r,16+14*s,'#7aeaff',2);for(let m of mobs)if(dist(m,p)<r+m.r)m.slow=2;p.ice=3.2-.17*s;dispatch(1,p)}
 for(let i=0;i<p.l[4];i++){let at=pos(p,p.orbit+TAU*i/p.l[4],84);for(let m of mobs)if(m.blade<=0&&dist(at,m)<m.r+19){strike(m,25+p.l[4]*6,2);m.blade=.16;dispatch(4,m)}}
 if(p.atk<=0){
 let r=118+12*l,m=nearest(p,chosen===0?r+20:510);
 if(m){
 let a=angle(p,m),d=1+.32*(l-1);p.face=cos(a)>0?1:-1;p.swings++;if(p.swings%5===0)dispatch(0,m);p.actAt=total;p.actAngle=a;pathAttack(a,m);charmStrike(m);
 if(chosen===0){
 let full=p.awake||p.swings%3===0;p.atk=.45;
 if(full&&!(chief?.ward>0))clearShots(chief?85:r);
 if(!trial&&full&&chief&&!chief.ward&&dist(p,chief)<r+chief.r){p.ifr=Math.max(p.ifr,.13);if(total>=(p.parryAt||0)){p.parryAt=total+3;heal(4);ring(p,63,'#7ef7ee',.26)}}if(p.awake)for(let j=0;j<4;j++)projectile(a+j*Math.PI/2,true);
 fxs.push({...p,type:'slash',a,r,full,t:.295,max:.295,flip:p.swings%2});
 for(let b of mobs)if(dist(b,p)<=r+b.r+10&&(full||cos(angle(p,b)-a)>-.16))harm(b,(b.k===5||b.lamp?1.55:1)*(full?50:34)*d,145,angle(p,b));
 fx(3300,.16,220,.19,'noise')}
 if(chosen===1){p.atk=.36;let n=p.awake?7:l===3?5:3;for(let j=0;j<n;j++)projectile(a+(j-(n-1)/2)*.135);fx(950,.09,160,.04,'triangle')}
 if(chosen===2){
 p.atk=.63;let n=3+l+(p.awake?3:0),seen=new Set(),from=p;
 for(let j=0;j<n&&m;j++){if(p.path===1&&p.swings%3===0)m.slow=2;lineFx(from,m,'#c599ff',.24,2,true);strike(m,(j===0?36:24)*d,4);if(p.awake)blast(m,61,14,'#bf87ff');seen.add(m);from=m;m=nearest(from,205,seen);
 if(!m&&from.hp>0){harm(from,10*(n-j-1)*d);break}}
 fx(5800,.16,840,.19,'noise')}
 }}
 for(let a of arrows){a.life-=dt;a.x+=cos(a.a)*a.speed*dt;a.y+=sin(a.a)*a.speed*dt;
 for(let b of mobs)if(a.left>0&&b.hp>0&&!a.hit.has(b)&&dist(a,b)<b.r+(a.star?10:7)){if(b.k===5&&a.star&&total>=(b.starUntil||0)){b.starUntil=total+.095;b.starHits=0}
 harm(b,a.power??(a.star?(17+9*p.l[3])*(b.k===5&&++b.starHits>3?.3:1):19*(1+.32*(l-1))*(b.k===5?.54:1)),48,a.a);a.hit.add(b);if(!a.star&&p.awake)blast(b,52,8,'#ffc061',1);if(--a.left===0)a.life=0}}
 arrows=arrows.filter(a=>a.life>0);
 let todo=flares;flares=[];for(let f of todo){f.t-=dt;if(f.t<=0){dispatch(2,f);blast(f,73+8*p.l[2],24+16*p.l[2],'#ff7945',1);burst(f,'#ffbc5c',8)}else flares.push(f)}
}

function orb(at,a,s=156){bolts.push({x:at.x,y:at.y,a,s,life:5})}
function enemy(m,dt){
 if(m.frozen>0&&m.k===5)m.frozen-=dt;else if(m.frozen>0){m.frozen-=dt;m.hurt-=dt;m.blade-=dt;return}
 let d=dist(m,p)||.01,a=angle(m,p),boss=m.k===5;
 m.t+=dt;m.cd-=dt;m.special-=dt;m.slow-=dt;m.hurt-=dt;m.blade-=dt;m.face=cos(a)>0?1:-1;

 if(m.lamp){if(m.cd<=0){orb(m,a,161);m.cd=1.6}return}
 if(!boss&&d>Math.max(740,W*.82,H*.82)){Object.assign(m,pos(p,rand(0,TAU),Math.max(W,H)*.55));return}
 if(boss)return bossBrain(m,dt);
 newAttack(m,dt,d,a)
}
function step(dt){
 if(mode!=='run')return;
 if(freeze>0){freeze-=dt;return}
 tipTime-=dt;shake=Math.max(0,shake-32*dt);flash=Math.max(0,flash-dt);hitRed=Math.max(0,hitRed-dt);boost-=dt;
 p.chainT-=dt;p.cd-=dt;p.ifr-=dt;wave(dt);
 let [x,y]=direction();p.move=!!(x||y);let v=178*(1+.08*p.l[8]+(hasRelic(0)?.12:0))*(p.chill?.68:1);
 p.vx=v*x;p.vy=v*y;
 if(p.rush>0){x=p.dx;y=p.dy;v=1030*Math.min(1,p.rush/dt);p.rush-=dt;fxs.push({x:p.x,y:p.y,type:'ghost',face:p.dx<0?-1:1,t:.21,max:.21,a:Math.atan2(y,x),d:sin(total*137)*18});p.x+=v*x*dt;p.y+=v*y*dt;
 dashContact();clearShots(51,true);
 for(let m of mobs)if(!p.hit.has(m)&&dist(p,m)<m.r+38){p.hit.add(m);imbue(m,1);if(chosen===0&&p.path===1&&(m.elite||m.k===5))harm(m,140);harm(m,(56+4*p.lvl)*(1+p.l[8]*.6),180,angle(p,m))}
 if(p.rush<=0){
  dashEcho();spiritDash();dispatch(8,p);
  if(hasRelic(2)){blast(p,146,50,'#83deff',2);for(let m of mobs)if(dist(p,m)<146+m.r)m.slow=1.6}
 }if(p.rush<=0&&p.nova){blast(p,126,110,'#73faff');clearShots(126)}
 }else{p.x+=v*x*dt;p.y+=v*y*dt}
 if(x)p.face=x>0?1:-1;
 let delta=boost>0?dt*.34:dt;
 tickField(dt);for(let m of mobs)if(m.hp>0)enemy(m,m.k===5?dt:delta);
 separateFoes();protectFoes();
 auto(dt);tickLinks();
 if(p.lightning>0){
  let target=nearest(p,540);
  if(target){p.lightning--;lineFx({x:target.x-46,y:target.y-258},target,'#ffe194',.25,4,true);strike(target,110,4);label(target,'鳴雷','#ffdb93')}
 }
 for(let m of mobs)if(m.hp>0&&!m.lamp&&!(m.stun>0)&&!(m.ward>0)&&dist(m,p)<m.r+9)damage(m.dmg*(m.rush>0?1.35:1),m.k===5?bossNames[stage%3]:foeNames[m.k]);
 for(let b of bolts){b.life-=delta;b.x+=cos(b.a)*b.s*delta;b.y+=sin(b.a)*b.s*delta;if(b.life>0&&dist(p,b)<14){b.life=0;damage(11+stage*1.4,'紅彈')}}
 bolts=bolts.filter(b=>b.life>0);
 for(let f of marks){f.t-=delta;if(f.t<=0){ring(f,f.r,'#ff4759',.23);burst(f,'#ff5362',13);if(dist(f,p)<f.r)damage(19)}}
 marks=marks.filter(f=>f.t>0);
 for(let g of gems){let d=dist(p,g);if(d<(g.red?95:154+12*save.levels[10]+100*p.l[10])||g.grab){g.grab=true;let a=angle(g,p);g.x+=cos(a)*dt*525;g.y+=sin(a)*dt*525;if(d<20){absorb(g);g.done=true}}}
 gems=gems.filter(g=>!g.done);if(gems.length>430)gems.shift();
 mobs=mobs.filter(m=>m.hp>0);
 for(let f of fxs){f.t-=dt;if(f.vx!=null){f.x+=f.vx*dt;f.y+=f.vy*dt}}
 fxs=fxs.filter(f=>f.t>0).slice(-470);
 if(p.hp<=0){p.hp=0;finish();return}
 if(chief&&chief.hp<=0){
 down++;if(!save.firstBoss){save.firstBoss=true;persist()}p.prize+=routes[realm][3];collectAll();heal(Math.ceil(p.max*.20));threats=[];chief=null;bolts=[];marks=[];shake=0;fx(370,.45,1220);
 recordGate();
 if(stage===2){finish(true);scene('ending',()=>{mode='end';soundState()})}
 else if(stage>2)nextAct();
 else scene('clear',deals);
 return}
 if(completeGate())return;
 gainLevel(dt)
}
function timeStr(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')}
function content(id,v){let a=$(id);if(a._v!==v){a._v=v;a.innerHTML=v}}
function hud(){
 if(!p)return;
 $('chain').hidden=p.chain<5||p.chainT<=0;
 if(!$('chain').hidden){content('chain','<strong>'+p.chain+'</strong> 連斬');$('chain').style.setProperty('--left',Math.ceil(p.chainT*100/2.1)+'%')}
 content('level',!trial&&p.xp>=p.next&&draftWait>0?'↑ '+Math.ceil(draftWait)+'s':'LV.'+p.lvl);content('hp',Math.ceil(p.hp)+' / '+p.max+scarInfo());
 $('health').style.width=p.hp/p.max*100+'%';$('exp').style.width=Math.min(100,p.xp/p.next*100)+'%';
 $('clock').className=trial?'':'climb';content('clock','<small>'+stageName()+'</small>'+(trial?timeStr(total):objective())+'<div class="progress" style="width:'+(trial?Math.min(100,Math.floor(sec*1.25)):gateProgress())+'%"></div>');content('count',icon('skull')+p.kills);
 $('tip').hidden=tipTime<=0;$('boss').hidden=!chief;
 if(chief)content('boss','<small>'+bossNames[stage%3]+' '+['Ⅰ','Ⅱ','Ⅲ'][chief.phase-1]+'　<b>'+bossHint(chief)+'</b>'+'</small><div class="bar"><div style="width:'+Math.ceil(chief.hp/chief.max*100)+'%"></div></div>');
 content('dash',icon('dash')+(p.cd>0?p.cd.toFixed(1)+' s':'月斬'));$('dash').style.opacity=p.cd>0?.58:1;
 content('ult',icon('moon')+(p.charge>=100?'奧義 E':Math.floor(p.charge)+'%'));$('ult').classList.toggle('ready',p.charge>=100)
}
