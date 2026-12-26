"use strict";
// v6 IDs stay stable in checkpoints. Never persist derived set bonuses.
relics.push(
 ['狐焰面',0,'每第三次主攻在目標腳下引燃狐火。'],
 ['雪舞扇',0,'每第四次主攻釋放霜風，冰封目標附近小怪 0.6 秒。'],
 ['紫電勾玉',0,'每第三次主攻召雷，對目標追加 55 點基礎傷害。'],
 ['白鶴翎',0,'月斬冷卻縮短 0.35 秒，落地射出四枚手裏劍。'],
 ['赤鬼兜',0,'生命低於一半時，傷害提高 40%。'],
 ['冰蓮',0,'每次受傷在身邊綻放冰蓮，冰封小怪 1 秒。'],
 ['長生瓢',0,'最大生命 +25，進入每一關回復 8 點生命。'],
 ['震雷鈴',0,'元素反應傷害提高 50%，每次反應回復 2% 能量。'],
 ['弦月佩',0,'施放奧義後保留 20% 能量，並獲得 4 秒攻速加成。']
);
const families=[
 ['疾影',[0,12,6],'月斬落地追加一道雷環','月斬冷卻再減 0.35 秒','#79f3cf'],
 ['修羅',[1,5,13],'對精英與首領增傷 22%','對半血以下目標再增傷 30%','#ffac8c'],
 ['雪華',[2,10,14],'對緩速敵人增傷 30%','每次霜擊均冰封小怪 0.7 秒','#9be9ff'],
 ['常青',[3,8,15],'每 25 殺回復 5 點生命','每次成功破盾後獲得一次免傷','#9bf5a2'],
 ['神鳴',[4,11,16],'每第五次主攻追加 95 點落雷','落雷再傳向兩個附近目標','#d4afff'],
 ['不知火',[7,9,17],'每 6 殺引爆一次狐火','狐火直接傷害與範圍 +40%','#ffbb71']
];
const clan=id=>families.findIndex(f=>f[1].includes(id));
function clanCount(i){return families[i][1].reduce((n,id)=>n+Number(hasRelic(id)),0)}
function setBonus(i,n=2){return p.sets[i]>=n}
function initSpirits(){
 p.sets=families.map((_,i)=>clanCount(i));
 p.reactions??=[0,0,0];p.nextLabel=0;

}
function draftRelics(){
 let pool=relics.map((_,i)=>i).filter(i=>!hasRelic(i)),result=[];
 // A separate roll selects a matching slot without making the first card optimal.
 const matches=pool.filter(id=>clanCount(clan(id))>0);
 function take(from){
  const id=from[Math.floor(roll('loot')*from.length)];
  pool.splice(pool.indexOf(id),1);result.push(id)
 }
 if(matches.length)take(matches);
 while(pool.length&&result.length<3)take(pool);
 if(matches.length){let j=Math.floor(roll('loot')*result.length);[result[0],result[j]]=[result[j],result[0]]}
 return result
}
function claimRelic(id){
 p.relics.push(id);
 if(id===1){p.dmg*=1.35;p.armor*=1.2}
 if(id===15)p.max+=25
}
function relicOption(id){
 const i=clan(id),[title,,pair,triple,c]=families[i],count=clanCount(i)+1;
 const [n,tile,d]=relics[id];
 return {n,tile,d,relic:id,c,tag:title+'　'+count+' / 3'+(count>1?'　◆ 啟動':''),hint:count===3?'三件　'+triple:'兩件　'+pair,fn:()=>{claimRelic(id);enterGate()}}
}
const elementTint=['','#ff754b','#75edff','','#e4adff'];
const reactions={
 3:['融爆','火 × 冰','震傷周圍敵人，擊碎重甲 2.5 秒。','#ffb46b'],
 5:['雷火','火 × 雷','雷擊目標，再跳向附近最多三名敵人。','#f2a4ff'],
 6:['霜鎖','冰 × 雷','凍住小怪 1.2 秒，持續 3 秒易傷 25%。','#8ffff8']
};
// Consume marks before damage. Secondary damage never applies new marks.
function imbue(m,key){
 if(trial||m.hp<=0||m.ward>0||m.lamp||m.reactAt>total)return;
 if(key===2){
  m.slow=Math.max(m.slow,1.5);
  if(setBonus(2,3)&&m.k!==5)m.frozen=Math.max(.7,m.frozen||0)
 }
 if(!m.mark||m.markEnd<=total||m.mark===key){
  m.mark=key;m.markEnd=total+3;return
 }
 const kind=m.mark|key,[name,,,col]=reactions[kind];
 m.mark=0;m.reactAt=total+.65;
 p.reactions[kind===3?0:kind===5?1:2]++;
 const scale=hasRelic(16)?1.5:1;
 if(hasRelic(16))energy(2);
 if(total>=p.nextLabel){label(m,name,col,true);p.nextLabel=total+.28}
 if(kind===3){
  ring(m,112,col,.32);
  for(const b of mobs)if(b.hp>0&&dist(m,b)<112+b.r){
   b.cracked=2.5;harm(b,64*scale,86,angle(m,b))
  }
 }else if(kind===5){
  const near=mobs.filter(b=>b!==m&&b.hp>0&&dist(m,b)<195).sort((a,b)=>dist(m,a)-dist(m,b)).slice(0,3);
  let from=pos(m,-1.7,140);
  for(const b of [m,...near]){lineFx(from,b,col,.26,4,true);harm(b,82*scale);from=b}
 }else{
  m.exposed=total+3;
  if(m.k!==5)m.frozen=Math.max(m.frozen||0,1.2);
  ring(m,64,col,.4);harm(m,42*scale)
 }
}
function sigil(m){
 if(!m.mark||m.markEnd<=total)return;
 const x=m.x,y=m.y-m.r-16;
 c.save();c.translate(x,y);c.rotate(Math.PI/4);
 c.fillStyle='#111831';c.fillRect(-6,-6,12,12);
 c.fillStyle=elementTint[m.mark];c.fillRect(-4,-4,8,8);c.restore()
}
function strike(m,n,key,k=0,a=0){
 imbue(m,key);harm(m,n,k,a)
}
function frostBloom(at,r,t){
 ring(at,r,'#9be9ff',.4);
 for(const m of mobs)if(m.hp>0&&dist(at,m)<r+m.r){
  if(m.k!==5&&!m.lamp)m.frozen=Math.max(t,m.frozen||0);
  strike(m,32,2)
 }
}
function charmStrike(m){
 let every=n=>p.swings%n===0;
 if(hasRelic(9)&&every(3))flares.push({x:m.x,y:m.y,t:.13});
 if(hasRelic(10)&&every(4))frostBloom(m,128,.6);
 if(hasRelic(11)&&every(3)){lineFx(pos(m,-1.57,175),m,'#c59aff',.24,4,true);strike(m,55,4)}
 if(setBonus(4)&&every(5)){
  let targets=[m];
  if(setBonus(4,3))targets.push(...mobs.filter(b=>b!==m&&b.hp>0&&dist(m,b)<230).slice(0,2));
  for(let b of targets){lineFx(pos(b,-1.57,160),b,'#ffec94',.3,4,true);strike(b,95,4)}
 }
}
function spiritDash(){
 if(hasRelic(12))for(let j=0;j<4;j++)projectile(TAU*j/4+total,true);
 if(setBonus(0)){
  ring(p,142,'#c8afff',.32);
  for(const b of mobs)if(dist(p,b)<142+b.r)strike(b,62,4)
 }
}
function spiritBook(){
 const groups=families.map(([title,ids,pair,triple,col],i)=>{
  let n=clanCount(i);
  return '<article style="--ink:'+col+'"><strong>'+title+'　'+n+'/3</strong><div class="trio">'+ids.map(id=>'<div class="'+(hasRelic(id)?'owned':'')+'">'+relicArt(id)+relics[id][0]+'</div>').join('')+'</div><p class="'+(n>=2?'lit':'')+'">二件　'+pair+'</p><p class="'+(n===3?'lit':'')+'">三件　'+triple+'</p></article>'
 }).join('');
 const rows=Object.values(reactions).map(([name,formula,text,col],i)=>'<p><b style="color:'+col+'">'+formula+'　'+name+' ×'+p.reactions[i]+'</b>　'+text+'</p>').join('');
 show('manual','元素與遺物','MOONFALL　/　VII','同一目標在 3 秒內命中兩種元素即可反應。觸發後冷卻 0.65 秒。','<div class="elements"><p>火　月斬、狐火、火鬼爆炸　　冰　霜環、飛輪　　雷　鳴神符、奧義、破彈</p>'+rows+'</div><div class="families">'+groups+'</div>',button('返回暫停','pauseFromBook()')+button('繼續遊戲','resume()','sword',true),pauseFromBook)
}
