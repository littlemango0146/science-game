// Run with Node.js. These tests run game logic without a renderer or persistent storage.
const fs=require('node:fs'),path=require('node:path');
const src=['ui','game','tower','combat','spirits','eclipse','duel','draw'].map(file=>fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8')).join('\n');
const stub={style:{setProperty(){}},addEventListener(){},classList:{add(){},remove(){},toggle(){}},pause(){},play(){return Promise.resolve()},getContext(){return {fillRect(){}}},toDataURL(){}};
const els={};const document={createElement(){return stub},getElementById(s){return els[s]??={...stub}},body:stub,addEventListener(){},querySelector(){return stub}}
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
function test(){
 save.mute=true;
 const eq=(x,y,n)=>{if(x!==y)throw Error(n+' expected '+y+' got '+x)};
 function tick(){step(TIME_STEP);hud()}
 for(let i=0;i<3;i++)for(let r of recipes){
  start(i);p.l[r.a]=powers[r.a][3];p.l[r.b]=powers[r.b][3]-1;
  eq(readyLinks().length,0,'premature');gainSkill(r.b);if(mode==='pathPick')pick(i);
  levelup();eq(readyLinks()[0].id,r.id,'link');levelup(true);pick(0);
  eq(p.links[0],r.id,'learn');eq(readyLinks().length,0,'repeat');tick()
 }
 console.log('198 link combinations OK');
 for(let w=0;w<3;w++)for(let branch=0;branch<3;branch++){
  start(w);p.l[0]=3;p.l[needs[w]]=1;gainSkill(needs[w]);eq(mode,'pathPick','branch');pick(branch);eq(p.path,branch,'weapon');p.relics=[0,1,2,3,4,5,6,7,8];p.swings=3;
  spawn(3,0,50,true);tick();dash();for(let i=0;i<13;i++)tick();p.charge=100;ultimate();tick();
  if(!Number.isFinite(p.hp))throw Error('invalid stats')
 }
 for(let rate of [30,60,90,120,144]){
  start(0);keys.KeyD=true;dash();keys.KeyD=false;
  for(let i=0;i<rate;i++)simulate(1/rate);
  eq(+p.x.toFixed(2),159.65,'distance');eq(+total.toFixed(4),1,'clock')
 }
 function beat(){
  for(let ph of [2,3]){
   let m=chief;harm(m,1e8);eq(m.phase,ph,'gate');enemy(m,.02);
   if(stage%3===0){p.counter=false;bolts.push({...pos(p,0,1),life:2});clearShots(10,true)}
   if(stage%3===1){let lamps=mobs.filter(l=>l.lamp&&l.hp>0);eq(lamps.length,ph,'lamps');for(let l of lamps)harm(l,1e6);enemy(m,.02)}
   if(stage%3===2){p.x=m.seal.x;p.y=m.seal.y;for(let i=0;i<71;i++)enemy(m,1/60)}
   eq(m.ward,0,'broken')
  }
  harm(chief,1e8);p.ifr=2;tick()
 }
 for(hard=0;hard<3;hard++)for(let w=0;w<3;w++){
  trial=false;start(w);
  for(let i=0;i<9;i++){
   eq(gateIndex(),i,'order');eq(mode,'run','enter');let g=gate();
   if(task.seal){eq(Math.round(dist(task.seal,p)),190,'lamp range');eq(mobs.length,13,'lamp guards')}
   let data=JSON.stringify([p.l,p.relics,p.hp,p.kills,mobs.map(m=>m.x),task.seal]);
   home();readGate();continueGate();
   eq(JSON.stringify([p.l,p.relics,p.hp,p.kills,mobs.map(m=>m.x),task.seal]),data,'checkpoint');
   p.ifr=2;draftWait=9;pause();towerBoard(w,true);pauseFromBook();bestiary();resume();
   if(g.kind==='survive'){sec=30;tick()}
   if(g.kind==='kills'){p.kills+=g.goal;tick()}
   if(g.kind==='seal'){for(let j=0;j<3;j++){p.x=task.seal.x;p.y=task.seal.y;task.seal.progress=1.99;tick()}}
   if(g.kind==='duel'||g.kind==='hunt'){
    for(let n=0;n<g.goal;n++){sec=4+n*10;tick();let m=mobs.find(m=>m.target&&m.hp>0);harm(m,1e8)}
    tick()
   }
   if(g.kind==='boss'){sec=g.goal;tick();p.x=800;p.y=1200;beat()}
   if(i%3===0){eq(mode,'relic','relic');pick(w);eq(p.relics.length,Math.floor(i/3)+1,'relic count')}
   if(i===2||i===5){eq(mode,'deal','contract');pick(0)}
  }
  eq(mode,'end','clear');eq(checkpoint,null,'stale checkpoint');eq(down,3,'boss count');
  let paid=save.souls;endless=true;nextAct();eq(gateNo(),10,'endless');finish(false,true);eq(save.souls,paid,'double payment');
  home();loadout(true);pick(w);eq(mode,'map','trial');pick(w);sec=80;night=3;tick();beat();pick(0);eq(mode,'map','trial contract');pick(0);eq(stage,1,'trial switch');home()
 }
 trial=false;hard=0;start(0);
 let shielded=spawn(3,0,120),caster=spawn(7,0,160);
 protectFoes();eq(shielded.guardian===caster,true,'guard');
 caster.hp=0;shielded.facing=Math.PI;
 eq(resisted(shielded,100),44,'front');shielded.facing=0;eq(resisted(shielded,100),180,'back');
 let wolf=spawn(4,0,120);wolf.rush=.42;wolf.aim=0;wolf.length=200;wolf.struck=new Set();
 newAttack(wolf,1/60,120,0);eq(shielded.cracked>0,true,'wolf breaks armor');
 pickTarget(120,0);eq(!!focusMob,true,'lock');
 let bomb=spawn(6,0,50);harm(bomb,500);p.ifr=0;tickField(.3);eq(p.hp,p.max,'bomb tell');tickField(.53);eq(p.hp<p.max,true,'blast');
 finish();eq(checkpoint,null,'checkpoint cleanup');
 console.log('All 9 floors, save/restore, 54 ward breaks, trials, endless and dash timing OK');
 // Ascending and descending element orders, mark expiry, ward immunity, single deduplicated proc.
 for(let [a,b,index] of [[1,2,0],[1,4,1],[2,4,2]]){
  for(let [first,last] of [[a,b],[b,a]]){
   start(1);mobs=[];let m=spawn(3,0,45);m.hp=m.max=1e5;
   let other=spawn(3,0,94);other.hp=other.max=1e5;
   imbue(m,first);imbue(m,first);eq(m.hp,1e5,'repeat');
   imbue(m,last);eq(p.reactions[index],1,'reaction');
   imbue(m,first);eq(m.mark,0,'cooldown');
   if(index===0)eq(other.cracked,2.5,'blast');
   if(index===1)eq(other.hp<other.max,true,'arc');
   if(index===2){eq(m.exposed,3,'expose');eq(m.frozen,1.2,'freeze')}
   total=1;imbue(m,first);total=4.01;imbue(m,last);eq(p.reactions[index],1,'expired')
  }
 }
 eq(new Set(families.flatMap(f=>f[1])).size,18,'families');
 for(let i=0;i<6;i++)for(let skip=0;skip<3;skip++){
  start(0);let ids=families[i][1];
  for(let j=1;j<=3;j++){
   claimRelic(ids[(skip+j)%3]);nextStage();eq(p.sets[i],j,'set bonus');
   let hp=p.hp,deck=draftRelics();eq(deck.length,3,'draft');eq(new Set(deck).size,3,'duplicates');
   eq(deck.some(hasRelic),false,'owned');
   if(j<3)eq(deck.some(id=>clan(id)===i),true,'guaranteed family');
   home();readGate();continueGate();eq(p.hp,hp,'no double healing');eq(p.sets[i],j,'restore clan');
   eq(deck.join(),draftRelics().join(),'seed');
   p.swings=59;p.atk=0;p.ifr=0;damage(10);tick();dash();for(let x=0;x<13;x++)tick();
   p.charge=100;ultimate();tick();eq(Number.isFinite(p.hp),true,'family stats')
  }
 }
 start(1);delete checkpoint.hero.reactions;delete checkpoint.hero.sets;continueGate();
 eq(p.reactions.join(),'0,0,0','v6 legacy checkpoint');
 stage=2;round=1;enterGate();sec=3;tick();
 let twins=mobs.filter(b=>b.target);
 eq(twins.length,2,'twins');harm(twins[0],1e6);eq(twins[1].enraged,true,'revenge');
 eq(eclipseDamage(20),20,'first hit');eq(eclipseDamage(20),25,'scar');eclipseDamage(20);eq(eclipseDamage(20),35,'cap');
 total+=5.1;lateWave(.1);eq(task.scars,0,'expired scars');
 round=2;enterGate();sec=15;tick();chief.eclipseCD=0;moonBrain(chief,.1);
 let ann=threats.find(h=>h.type==='annulus');
 eq(inside(ann,ann),false,'safe center');eq(inside(ann,pos(ann,0,225)),true,'red ring');eq(inside(ann,pos(ann,0,390)),false,'safe exterior');
 harm(chief,1e8);eq(threats.length,0,'fair shield');imbue(chief,1);eq(!!chief.mark,false,'ward immunity');
 eclipseDamage(20);release(chief,true);eq(task.scars,0,'cleanse');
 trial=true;start(0);stage=2;eq(eclipseDamage(20),20,'free trial');imbue(mobs[0],1);eq(!!mobs[0].mark,false,'trial rules');
 console.log('All six element orders, relic sets, old checkpoint, twins, moon ring and scars OK');
 trial=false;hard=0;vows=0;
 for(let w=0;w<3;w++){
  start(w);p.hp=70;mobs=[];
  let victim=spawn(3,0,180);victim.hp=9999;
  task.eye={...pos(p,0,164),left:2,span:3};
  dash();for(let i=0;i<10;i++)tick();
  eq(p.eyes,1,'interrupt');eq(task.eye,null,'eye consumed');eq(p.cd<=0,true,'refund');
  eq(p.prize,3,'eye payout');
  if(w===0)eq(p.hp,76,'sword recovery');
  if(w===1)eq(arrows.length>=5,true,'arrow counter');
  if(w===2)eq(victim.mark===4||p.reactions[1]>0,true,'storm counter');
  p.parried=false;p.nextRiposte=0;danger('disc',p,100,.064,.3,30);
  dashContact();dashContact();eq(p.counters,1,'one counter');
 }
 start(1);mobs=[];p.xp=500;draftWait=0;gainLevel(.01);eq(mode,'level','level up');pick(0);
 let bank=p.xp;eq(bank,500-17,'banked XP');
 total+=3;enterGate();eq(draftWait,9,'carry clock');readGate();continueGate();
 eq(draftWait,9,'load clock');eq(p.xp,bank,'load XP');
 gainLevel(8.9);eq(mode,'run','no early draft');
 gainLevel(.2);eq(mode,'level','next draft');
 for(let x=0;x<8;x++){
  vows=x;start(0);eq(vowPay(100),100+20*[1,2,4].filter(i=>x&i).length,'vow rewards');
  vows=0;home();readGate();continueGate();eq(p.vows,x,'vow persisted');
  dash();eq(threats.some(h=>h.source==='追魂印'),!!(x&1),'echo');
  let elite=spawn(1,0,250,true);harm(elite,10000);
  eq(task.shards.length,Number(!!(x&2)),'volley');eyeTick(.75);
  eq(bolts.length,x&2?8:0,'volley count');
  eq(eclipseDamage(20),20,'first hit');eq(eclipseDamage(20),x&4?25:20,'scar rules');
 }
 trial=true;vows=7;start(1);eq(p.vows,0,'trial opt out');eq(p.next,8,'trial XP');
 eq(terrainCD,7,'trial timing');eq(task.eye,null,'no trial eye');
 trial=false;vows=0;start(0);
 for(let k of ['vows','cadence','eyes','counters','nextRiposte','draftAt'])delete checkpoint.hero[k];
 checkpoint.hero.lvl=6;checkpoint.hero.next=31;checkpoint.hero.xp=26;
 continueGate();eq(p.next,31,'legacy progress');eq(p.xp,26,'legacy XP');eq(p.eyes,0,'legacy counters');
 console.log('V8 counter skills, XP pacing, 8 vow configurations and v7 save compatibility OK');
}
new Function('document','addEventListener','requestAnimationFrame','innerWidth','innerHeight','devicePixelRatio','matchMedia','localStorage',src+';\n('+test.toString()+')()')(document,()=>{},()=>{},1280,800,1,()=>({matches:false}),storage)
