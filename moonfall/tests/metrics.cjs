// Fixed policy benchmark. Normal difficulty, three gear tiers, three weapons, five seeds.
// Run with --eyes for a controller that actively interrupts. Print one JSON record per run.
// Run with Node.js. These tests run game logic without a renderer or persistent storage.
const DODGE=process.argv.includes('--eyes');const fs=require('node:fs'),path=require('node:path');
const src=['ui','game','tower','combat','spirits','eclipse','duel','draw'].map(file=>fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8')).join('\n');
const stub={style:{setProperty(){}},addEventListener(){},classList:{add(){},remove(){},toggle(){}},pause(){},play(){return Promise.resolve()},getContext(){return {fillRect(){}}},toDataURL(){}};
const els={};const document={createElement(){return stub},getElementById(s){return els[s]??={...stub}},body:stub,addEventListener(){},querySelector(){return stub}}
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
function test(){
 save.mute=true;
 for(let tier of [0,2,5])for(let w=0;w<3;w++){
 
 for(let run=0;run<5;run++){
  save.levels.fill(tier);Math.random=()=>.0133*(1+run);
  trial=false;start(w);
  let ups=[],entries=[];
  for(let f=0;f<60*540;f++){
   if(mode==='end')break;
   if(mode==='level')ups.push(+total.toFixed(2));if(mode==='level'||mode==='deal'||mode==='relic')pick(0);if(mode==='pathPick')pick(run%3);
   if(entries.length<gateNo())entries.push(Math.floor(total)+'s:'+Math.ceil(p.hp)+'/'+p.lvl);
   if(f%8===0){
    let target=chief?.seal||(DODGE&&task.eye)||mobs.find(l=>l.lamp&&l.hp>0)||task.seal||mobs.find(l=>l.target&&l.hp>0)||temple||chief;
    let a=total*1.35,mag=1;
    if(target){a=angle(p,target);mag=dist(p,target)>(target.progress!=null?40:95)?1:0;if(target.progress==null&&dist(p,target)<87){a+=1.75;mag=1}}
    let h=threats.find(h=>!h.spent&&h.t>-.6&&inside(h,p));
    if(h){mag=1;a=h.type==='line'?h.a+(sin(angle(h,p)-h.a)>0?1:-1)*Math.PI/2:angle(h,p)}
    if(chief?.wind>0){mag=1;a=chief.aim+1.57}
    joy=mag?{x:0,y:0,a:cos(a)*100,b:sin(a)*100}:null;
    if(p.charge>=100&&(chief||mobs.length>15))ultimate();
    if(DODGE&&target&&target===task.eye&&dist(p,target)<174&&p.cd<=0){let aim=angle(p,target);joy={x:0,y:0,a:cos(aim)*100,b:sin(aim)*100};dash()}else if((bolts.some(b=>dist(p,b)<42)||mobs.some(m=>dist(m,p)<32)||threats.some(h=>h.type==="ring"&&Math.abs(dist(h,p)-(36+h.speed*h.t))<41&&h.t>0))&&p.cd<=0)dash()
   }
   step(1/60)
  }
  console.log(JSON.stringify({tier,w,run,ups,entries,win:down===3,gate:gateNo(),total,level:p.lvl,awake:p.awake,eyes:p.eyes,counters:p.counters,links:p.links.length,damage:p.hits}))
 }
 }
}
new Function('document','addEventListener','requestAnimationFrame','innerWidth','innerHeight','devicePixelRatio','matchMedia','localStorage','DODGE',src+';\n('+test.toString()+')()')(document,()=>{},()=>{},1280,800,1,()=>({matches:false}),storage,DODGE)
