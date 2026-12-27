"use strict";
let runSeed,streams,accumulator=0;
const TIME_STEP=1/60;
function seedRun(seed){
 runSeed=seed>>>0;
 streams={battle:runSeed,wave:runSeed^0xabcf09,loot:runSeed^0x98114};
 accumulator=0
}
function roll(key='battle'){
 let z=streams[key]=(streams[key]+0x6d2b79f5)>>>0;
 z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61);
 return ((z^z>>>14)>>>0)/4294967296
}
function simulate(dt){
 accumulator+=dt;
 while(accumulator+1e-10>=TIME_STEP&&mode==='run'){
  accumulator-=TIME_STEP;step(TIME_STEP)
 }
 if(mode!=='run')accumulator=0
}
const visualRand=(a,b)=>a+Math.random()*(b-a);

function pickTarget(x,y){
 let list=mobs.filter(m=>m.hp>0&&dist(m,{x,y})<m.r+32).sort((a,b)=>dist(a,{x,y})-dist(b,{x,y}));
 focusMob=list[0]===focusMob?null:list[0]||null
}
function targetCycle(){
 let list=mobs.filter(m=>m.hp>0&&Math.abs(m.x-p.x)<W*.5&&Math.abs(m.y-p.y)<H*.5);
 list.sort((a,b)=>priority(b)-priority(a));
 let idx=list.indexOf(focusMob)+1;
 focusMob=list[idx]||null
}
function priority(m){return m.lamp?8:m.k===7?7:m.target?6:m.k===5?5:m.elite?4:m.k===2?3:m.k===6?2:1}
function protectFoes(){
 let barriers=mobs.filter(m=>m.k===7&&m.hp>0);
 for(let m of mobs){
  m.guardian=null;
  if(m.k===7||m.k===5||m.lamp)continue;
  for(let b of barriers)if(dist(b,m)<180){m.guardian=b;break}
 }
 if(focusMob&&(focusMob.hp<=0||dist(p,focusMob)>690))focusMob=null
}
function resisted(m,v){
 if(m.guardian?.hp>0)v*=.52;
 if(m.exposed>total)v*=1.25;
 if(p.hp<p.max*.5&&hasRelic(13))v*=1.4;
 if((m.elite||m.k===5)&&setBonus(1))v*=1.22;
 if(m.hp<m.max*.5&&setBonus(1,3))v*=1.3;
 if(m.slow>0&&setBonus(2))v*=1.3;
 if(m.k===3&&!(m.cracked>0)){
  let front=cos(angle(m,p)-m.facing);
  if(front>.48)v*=.44;else if(front<-.25)v*=1.8
 }
 if(hasRelic(5))v*=m.elite||m.k===5?1.3:.9;
 return Math.max(1,Math.round(v))
}
function newAttack(m,dt,d,a){
 let v=m.speed*(m.slow>0?.46:1),t=a;
 if(m.k===0){
  // Separate flanking lanes converge at melee distance.
  if(d>75)t+=m.side*Math.min(.72,(d-75)/215)
 }else if(m.k===1){
  const at={x:p.x+p.vx*.57,y:p.y+p.vy*.57};
  t=(d>95?angle(m,at):a)+sin(m.t*5)*.24;
  if(m.t%3<.5)v*=1.55
 }else if(m.k===2){
  v=d>247?v*1.6:d<165?-v*.6:0;
  if(m.cd<=0&&d<420){
   orb(m,a);if(stage>0){orb(m,a-.24);orb(m,a+.24)}
   m.cd=rand(2.6,3.8)
  }
 }else if(m.k===3){
  m.cracked-=dt;
  if(m.cracked>0)v*=.4;
  else if(m.slam>0){
   v=0;m.slam-=dt;
   if(m.slam<=0){m.cracked=1.6;burst(m,'#ffb067',14)}
  }else{
   let diff=Math.atan2(sin(a-m.facing),cos(a-m.facing));
   m.facing+=Math.sign(diff)*Math.min(Math.abs(diff),dt*1.42);
   if(m.cd<=0&&d<167){
    danger('fan',m,186,.87,.23,22,{a:m.facing,arc:1.04,col:'#ff874c'});
    m.slam=1.1;m.cd=4.2
   }else if(d>=167&&m.target)v*=1.9
  }
 }else if(m.k===4){
  if(m.cd<=0&&d<328&&m.rush<=0&&m.wind<=0){
   let at={x:p.x+p.vx*.52,y:p.y+p.vy*.52};
   m.wind=.69;m.aim=angle(m,at);m.length=Math.min(450,dist(m,at)+69);m.cd=3.45;m.struck=new Set()
  }
  if(m.wind>0){v=0;m.wind-=dt;if(m.wind<=0)m.rush=.42}
  else if(m.rush>0){
   t=m.aim;v=m.length/.42;m.rush-=dt;
   for(let b of mobs)if(b!==m&&b.k!==5&&!b.lamp&&b.hp>0&&!m.struck.has(b)&&dist(m,b)<b.r+m.r+5){
    m.struck.add(b);b.cracked=2.3;harm(b,b.k===3?215:65,180,t);burst(b,'#ffc586',7)
   }
  }else if(m.target)v*=1.55
 }else if(m.k===6){
  if(d<70){harm(m,1e6);return}
 }else if(m.k===7){
  v=d>152?v*1.6:v*.75;
  if(d<152)t+=1.38;
  if(m.cd<=0){radial(m,7,a,110);m.cd=3.6}
 }
 m.x+=(cos(t)*v+m.bumpX)*dt;m.y+=(sin(t)*v+m.bumpY)*dt;m.bumpX*=Math.exp(-dt*11);m.bumpY*=Math.exp(-dt*11)
}
// Broad phase uses 112-unit cells. Retain the original pair order for nearby contacts.
function separateFoes(){
 const cells=new Map(),cell=112,candidates=[];
 for(let i=0;i<mobs.length;i++){
  const a=mobs[i];if(a.hp<=0)continue;
  const X=Math.floor(a.x/cell),Y=Math.floor(a.y/cell);
  candidates.length=0;
  for(let x=X-1;x<=X+1;x++)for(let y=Y-1;y<=Y+1;y++){
   let group=cells.get(x+','+y);if(group)for(let j of group)candidates.push(j)
  }
  candidates.sort((a,b)=>a-b);
  for(let j of candidates){
   let b=mobs[j],dx=a.x-b.x,dy=a.y-b.y,r=(a.r+b.r)*.88;if(Math.abs(dx)>=r||Math.abs(dy)>=r)continue;
   let d=Math.hypot(dx,dy)||.1;
   if(d<r){
    let f=(r-d)/d*.48;
    if(a.k!==5&&!a.lamp){a.x+=dx*f;a.y+=dy*f}
    if(b.k!==5&&!b.lamp){b.x-=dx*f;b.y-=dy*f}
   }
  }
  let key=Math.floor(a.x/cell)+','+Math.floor(a.y/cell);
  if(!cells.has(key))cells.set(key,[]);
  cells.get(key).push(i)
 }
}
function monsterOverlay(m){
 if(m.k===3){
  c.save();c.translate(m.x,m.y);
  if(m.cracked>0){c.textAlign='center';c.font='bold 14px system-ui';c.fillStyle='#ffe1a3';c.fillText('破甲',0,-44)}
  else{c.beginPath();c.arc(0,0,m.r+14,m.facing-1.07,m.facing+1.07);c.lineWidth=7;c.strokeStyle='#372920';c.stroke();c.lineWidth=4;c.strokeStyle='#ffda78';c.stroke()}
  c.restore()
 }
 if(m.k===7){circle(m.x,m.y,180,'#c27cff15');circle(m.x,m.y,180,'#cf88ff99',2)}
 if(m.guardian?.hp>0)circle(m.x,m.y,m.r+9,'#d7a4ffb9',1.8);
 if(m.k===6)circle(m.x,m.y+11,16,'#ff793b8a',2)
 if(m.enraged)circle(m.x,m.y,m.r+18,"#ff5448",4);
 if(m.target){
  circle(m.x,m.y,m.r+12,'#ffc34b',2);
  c.save();c.textAlign='center';c.font='bold 14px system-ui';c.fillStyle='#06142ce6';c.fillRect(m.x-39,m.y-81,78,24);
  c.fillStyle='#ffde77';c.fillText(foeNames[m.k],m.x,m.y-65);c.fillRect(m.x-39,m.y-58,78*m.hp/m.max,3);c.restore()
 }
 if(m===focusMob){
  c.save();c.translate(m.x,m.y);c.rotate(total*1.5);
  for(let j=0;j<4;j++){c.beginPath();c.arc(0,0,m.r+17,0,.92);c.lineWidth=3;c.strokeStyle='#89ffff';c.stroke();c.rotate(Math.PI/2)}c.restore()
 }
}
function drawObjectives(){
 let s=task?.seal;
 if(s){
  glow(s.x,s.y,91,'#41f8f881');circle(s.x,s.y,68,'#85fff4',3);
  c.beginPath();c.arc(s.x,s.y,61,-Math.PI/2,TAU*s.progress/2-Math.PI/2);c.strokeStyle='#fff9ab';c.lineWidth=7;c.stroke();
  blit(sprites.lamp,s.x,s.y,3);c.font='bold 15px system-ui';c.fillStyle='#e0ffff';c.textAlign='center';c.fillText('月燈 '+Math.floor(s.progress*50)+'%',s.x,s.y-36);
  pointTo(s,'#85fff4','月燈')
 }
 for(let m of mobs)if(m.target&&m.hp>0)pointTo(m,'#ffda78',foeNames[m.k])
}
function aftermath(m){
 if(m.target){task.kills++;if(!trial&&gate().kind==='duel'&&task.kills===1)enrageTwin();energy(8);fx(380,.22,720,.06)}
 if(m.k===6)danger('disc',m,99,.82,.22,20,{bomb:true,col:'#ff843c'});
 if(hasRelic(7)&&m.slow>0)flares.push({x:m.x,y:m.y,t:.15});
}
function deathReport(){
 let hits=Object.entries(p.hits).sort((a,b)=>b[1]-a[1]);
 return '<div class="report">'+(trial?'自由試煉':'第 '+gateNo()+' 關　'+gate().name)+'　·　'+(p.hp<=0?'致命傷來自 '+p.lastSource:'存活 '+timeStr(total))+
 (hits.length?'<div>主要受傷來源　'+hits.slice(0,3).map(([k,v])=>k+' '+v).join('　')+'</div>':'')+
 (!trial?'<div>融爆 '+p.reactions[0]+'　雷火 '+p.reactions[1]+'　霜鎖 '+p.reactions[2]+'</div>':'')+
 (!trial?'<div>破眼 '+p.eyes+'　見切 '+p.counters+'　額外魂火 +'+p.eyes*3*(1+hard)+'</div>':'')+
 (p.relics.length?'<div>遺物　'+p.relics.map(id=>relics[id][0]).join('、')+'</div>':'')+'</div>'
}

// Branches add a technique to the existing awakening without consuming the two parent skills.
const pathsByWeapon=[
 [
  ['弦月回風',6,'每第三刀追加四枚斜向飛刃，穿過兩側敵群。'],
  ['斷鬼居合',18,'每次月斬命中精英或首領時，追加 140 點基礎傷害。'],
  ['霜華斬',3,'每第四刀凍結附近小怪 0.8 秒，並緩速首領。']
 ],
 [
  ['星河迴射',22,'每第三輪齊射後，向身後補射三箭。'],
  ['穿月狙擊',1,'每第四輪朝目標追加一發穿透重箭，基礎傷害 128。'],
  ['逐影弓',10,'衝刺落地時，分身從起點向最近的敵人射出五箭。']
 ],
 [
  ['孤雷破陣',19,'首道雷打中精英或首領時，追加 84 點雷擊。'],
  ['寒雷',23,'每第三次落雷使連鎖命中的敵人緩速 2 秒。'],
  ['雷光結界',2,'每第四次落雷，在身邊震退敵人並清除近身紅彈。']
 ]
];
function pathDraft(){
 show('pathPick','武器覺醒','AWAKENING','已習得「'+evolved[chosen]+'」　·　追加一項戰技，本局有效',cardDeck(pathsByWeapon[chosen].map(([n,tile,d],id)=>({
  n,tile,d,c:['#7fffd7','#ffbe71','#76c9ff'][id],tag:names[chosen]+'　◆　進階',hint:'保留原本覺醒效果',fn:()=>{p.path=id;resume();p.ifr=Math.max(.65,p.ifr);notify('戰技　◆　'+n,1.8)}
 }))))
}
function pathAttack(a,m){
 if(p.path==null)return;
 if(chosen===0){
  if(p.path===0&&p.swings%3===0)for(let i=0;i<4;i++)projectile(a+Math.PI/4+i*Math.PI/2,true);
  if(p.path===2&&p.swings%4===0){
   ring(p,164,'#89e9ff',.4);
   for(let b of mobs)if(dist(p,b)<164+b.r){imbue(b,2);b.slow=1.5;if(b.k!==5)b.frozen=.8}
  }
 }
 if(chosen===1){
  if(p.path===0&&p.swings%3===0)for(let j=-1;j<=1;j++)projectile(a+Math.PI+.18*j);
  if(p.path===1&&p.swings%4===0){projectile(a);Object.assign(arrows.at(-1),{power:128,speed:735,left:14});lineFx(p,pos(p,a,510),'#ffc36d',.13,3)}
 }
 if(chosen===2){
  if(p.path===0&&(m.k===5||m.elite)){lineFx(pos(m,-1.7,210),m,'#fff093',.26,4,true);strike(m,84,4)}
  if(p.path===2&&p.swings%4===0){blast(p,130,38,'#a4a8ff');if(!chief?.ward)clearShots(100)}
 }
}
function dashEcho(){
 if(chosen!==1||p.path!==2)return;
 let m=nearest(p.dashFrom,510);
 if(!m)return;
 let a=angle(p.dashFrom,m);
 for(let j=-2;j<=2;j++)projectile(a+.13*j,false,p.dashFrom);
 ring(p.dashFrom,59,'#90fff6',.4)
}
