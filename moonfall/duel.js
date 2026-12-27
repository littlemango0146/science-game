"use strict";
// Main campaign progression. XP earned during a draft lockout remains in the bank.
// 'total' advances in combat only and survives transitions, unlike the gate clock.
function xpCost(lv){
 return trial&&lv===1?8:trial?Math.floor(4+lv*3.1+lv*lv*.255):Math.round(10+lv*6.6+lv*lv*.52)
}
function beginDuel(){
 p.counters??=0;p.eyes??=0;p.nextRiposte??=0;p.vows??=0;
 if(p.cadence!==8){
  if(p.lvl===1||!Number.isFinite(p.next))p.next=xpCost(p.lvl);
  p.cadence=8;p.draftAt=total+(trial?3.5:8);
 }
 if(!trial)draftWait=Math.max(4,p.draftAt-total);
 task.eye=null;task.nextEye=round===2?10:round===1?6:7;
 task.tutorial=gateNo()===1;task.shards=[];
 if(!trial&&task.tutorial){task.nextEye=4.8;terrainCD=15.8}
}
function gainLevel(dt){
 draftWait-=dt;
 if(p.xp<p.next||draftWait>0)return;
 if(!trial&&(chief?.ward>0||p.rush>0||task.eye?.left<.65))return;
 p.xp-=p.next;p.lvl++;p.next=xpCost(p.lvl);
 if(!trial)p.draftAt=total+12;
 levelup()
}
function afterPick(){
 draftWait=trial?5.8:Math.max(12,p.draftAt-total);
 if(!trial)p.draftAt=total+draftWait
}
function eyeOpen(){
 const dir=p.move?Math.atan2(p.vy,p.vx):p.face===1?0:Math.PI;
 const a=dir+((gateNo()+task.event)%2?1:-1)*.84;
 const span=3.45-.18*hard-.22*(stage%3);
 task.eye={...pos(p,a,164),a,span,left:span};
 if(task.tutorial&&sec<10)notify('用月斬穿過金眼，打斷妖術',2.8)
}
function eyeCast(at){
 const act=stage%3,a=angle(at,p);
 // Lock patterns at cast time. No homing after the warnings are drawn.
 const warn=(o,d,delay)=>Object.assign(lane(o,d,22,delay,.24,task.tutorial?12:18,0,'#ff5773'),{source:'鬼眼斬線'});
 if(act===0){
  warn(p,a,1.06);if(!task.tutorial)warn(p,a+Math.PI*.5,1.53)
 }else if(act===1){
  for(let i=0;i<3;i++){
   const v=pos(p,a+Math.PI/2,(i-1)*121);
   danger('disc',v,77,.97+i*.2,.36,21,{ice:true,col:'#ff728c',source:'鬼眼冰獄'})
  }
 }else{
  warn(p,a,.95);
  danger('ring',at,15,.9,2.4,26,{speed:231,col:'#f97e92',source:'鬼眼震波'})
 }
 burst(at,'#ff536e',12)
}
function eyeTick(dt){
 if(trial)return;
 const shards=task.shards;
 for(let s of shards){
  s.wait-=dt;
  if(s.wait<=0&&!chief?.ward)radial(s,8,angle(s,p)+Math.PI/8,149)
 }
 if(shards.length)task.shards=shards.filter(s=>s.wait>0);
 if(chief?.ward>0||chief?.stun>0){
  task.eye=null;task.nextEye=sec+4;return
 }
 const eye=task.eye;
 if(!eye){
  if(sec>=task.nextEye&&!threats.some(h=>h.tide)&&(!chief||!chief.warp))eyeOpen();
  return
 }
 eye.left-=dt;
 if(eye.left<=0){
  task.eye=null;task.nextEye=sec+(task.tutorial?14:7.5)-hard*.6;
  eyeCast(eye)
 }
}
function counter(at,eye){
 if(eye){
  p.eyes++;task.eye=null;task.nextEye=sec+(task.tutorial?14:7.5)-hard*.6;
  p.prize+=3;burst(at,'#ffc554',12);p.cd=0
 }else{
  if(p.nextRiposte>total||p.parried)return;
  p.parried=true;p.nextRiposte=total+.85;
  p.counters++;p.cd=Math.max(0,p.cd-.8)
 }
 const col=colors[chosen];
 ring(p,116,col,.31);energy(10);
 label(p,eye?'破眼 ＋3':'見切',col,true);fx(740,.19,1640,.12);
 if(chosen===0){
  p.ifr=Math.max(p.ifr,.55);heal(6);
  fxs.push({type:'slash',x:p.x,y:p.y,r:186,a:total,full:true,t:.32,max:.32,flip:0});
  for(const b of mobs)if(dist(p,b)<186+b.r)strike(b,b.k===5?218:137,1,125,angle(p,b))
 }else if(chosen===1){
  const m=nearest(p,600),a=m?angle(p,m):Math.atan2(p.dy,p.dx);
  for(let i=-2;i<=2;i++){projectile(a+i*.12);Object.assign(arrows.at(-1),{power:46,left:8,speed:690})}
 }else{
  let from=p;
  const seen=new Set();
  for(let i=0;i<4;i++){
   let b=nearest(from,420,seen);if(!b)break;
   lineFx(from,b,col,.24,4,true);strike(b,109,4);seen.add(b);from=b
  }
 }
}
function dashContact(){
 if(trial)return;
 const e=task.eye;
 if(e&&dist(p,e)<45)counter(e,true);
 if(p.parried||p.nextRiposte>total)return;
 const h=threats.find(h=>!h.spent&&h.t>=-.105&&h.t<Math.min(.15,h.life)&&inside(h,p));
 if(h){h.spent=true;counter(h,false);return}
 const m=mobs.find(m=>m.rush>0&&m.hp>0&&dist(m,p)<m.r+32);
 if(m)counter(m,false)
}
function paintEye(){
 for(const s of task?.shards||[]){
  circle(s.x,s.y,6,'#ff406b');circle(s.x,s.y,7+34*s.wait,'#ff7995',2)
 }
 const e=task.eye;if(!e)return;
 pointTo(e,'#ffd680','鬼眼');
 const f=e.left/e.span,col=e.left<1?'#ff7855':'#ffd175';
 c.save();c.translate(e.x,e.y);
 glow(0,0,49,'#ff933c88');circle(0,0,29,'#210f22');circle(0,0,30,'#ffd58d66',2);
 c.beginPath();c.arc(0,0,30,-Math.PI/2,-Math.PI/2+TAU*f);c.strokeStyle=col;c.lineWidth=4;c.stroke();
 c.beginPath();c.moveTo(-24,0);c.quadraticCurveTo(0,-29,24,0);c.quadraticCurveTo(0,29,-24,0);c.fillStyle=col;c.fill();
 circle(0,0,10,'#792036');c.fillStyle='#ffecab';c.fillRect(-2,-8,4,16);
 c.fillStyle='#130e1a';c.fillRect(-32,-56,64,21);c.font='bold 14px system-ui';c.fillStyle=col;c.textAlign='center';c.fillText('斬 '+e.left.toFixed(1),0,-41);
 c.restore()
}

// Optional vows can be stacked on any campaign difficulty. Snapshot the selection per run.
let vows=0;
const vowsList=[
 ['追魂','月斬起點延遲爆炸'],
 ['凶星','精英死亡散射紅彈'],
 ['蝕骨','第一幕起累積蝕痕']
];
function vowPanel(w,view){
 const bits=view?p.vows||0:vows;
 let count=0;
 const chips=vowsList.map(([name,desc],i)=>{
  let on=!!(bits&(1<<i));if(on)count++;
  return '<button class="vow" aria-pressed="'+on+'" '+(view?'disabled':'onclick="toggleVow('+i+','+w+')"')+'><strong>'+(on?'◆ ':'◇ ')+name+'</strong>'+desc+'</button>'
 }).join('');
 return '<div class="vows">'+chips+'</div><div class="vowText">'+(count?'血月誓約　◆　魂火 +'+20*count+'%':'自選誓約　·　每項額外獲得 20% 魂火')+'</div>'
}
function toggleVow(i,w){
 if(mode!=='tower'||p)return;
 vows^=1<<i;towerBoard(w)
}
function vowEcho(at){
 if(p.vows&1)danger('disc',at,88,1.05,.32,23,{source:'追魂印',col:'#f86495'})
}
function vowVolley(m){
 if(!(p.vows&2)||!m.elite||chief?.ward>0)return;
 if(task.shards.length>=6)return;
 task.shards.push({x:m.x,y:m.y,wait:.72});ring(m,44,'#ff738a',.72)
}
function vowPay(amount){return Math.floor(amount*(5+vowsList.filter((_,i)=>p.vows&(1<<i)).length)/5)}

