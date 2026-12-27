"use strict";
// Act III. Geometry, timing and damage are shared by the renderer and simulation.
function lateWave(dt){
 if(task.scars&&task.expire<=total)clearScar();
 if(round===2)return;
 task.pressure=(task.pressure??(round?5.8:4.7))-dt;
 if(task.pressure>0)return;
 task.pressure=(round?5.6:6.4)-hard*.38;
 const a=total*1.12;
 if(round===0){
  // A staggered double sweep. Keep a corridor between parallel lines.
  for(let i=-1;i<=1;i++)Object.assign(lane(pos(p,a+Math.PI/2,135*i),a,23,1.32,.34,25,0,'#ff9348'),{source:'熔岩火線'});
  let cross=lane(p,a+Math.PI/2,26,2.14,.28,25,0,'#ff6c30');cross.source='熔岩火線'
 }else{
  const twins=mobs.filter(b=>b.target&&b.hp>0);
  if(twins.length===2){
   let [x,y]=twins;
   const line=lane(x,angle(x,y),27,1.32,.44,28,0,'#e56ef9');
   line.source='雙鬼連斬';
   danger('disc',p,87,1.06,.25,22,{source:'雙鬼連斬',col:'#f080ff'})
  }else if(twins.length)revenge(twins[0])
 }
}
function enrageTwin(){
 const m=mobs.find(b=>b.target&&b.hp>0);
 if(!m)return;
 m.speed*=1.45;m.cd=.6;m.dmg*=1.45;m.enraged=true;
 threats=threats.filter(h=>h.source!=='雙鬼連斬');
 task.pressure=3.1;
 revenge(m);notify(m.k===3?'重甲鬼狂暴　·　穿過震波，繞背反擊':'結界師狂暴　·　留意連續落雷',2)
}
function revenge(m){
 if(m.k===3){
  for(let j=0;j<2;j++)danger('ring',m,16,.85+j*.93,2.4,29,{speed:231,col:'#ff944d',source:'重甲震波'})
 }else{
  const a=angle(m,p);
  for(let j=-1;j<2;j++)danger('disc',pos(p,a+1.57,137*j),78,1.12+j*.19,.28,28,{source:'結界落雷',col:'#cf6aff'})
 }
}
function moonBrain(m,dt){
 if(m.stun>0)return;
 m.eclipseCD=(m.eclipseCD??2.5)-dt;
 if(m.eclipseCD>0||m.warp)return;
 if(threats.some(h=>h.terrain&&h.t<.55))return;
 m.eclipseCD=8.6-.8*m.phase-hard*.36;
 // Lock onto the player's current location, never follow after the warning.
 const at={x:p.x,y:p.y};
 const innerFirst=m.phase!==2;
 const count=m.phase===3?3:2;
 for(let j=0;j<count;j++){
  const inner=(j%2===0)===innerFirst;
  const h=danger(inner?'disc':'annulus',at,inner?109:334,1.18+1.17*j,.32,35,
   {source:'月蝕潮汐',col:inner?'#ff4468':'#ff829c',inner:inner?0:112});
  h.tide=true;h.tell=1.18
 }
 terrainCD=Math.max(terrainCD,count*1.17+.8);
 notify('月蝕潮汐　·　'+(innerFirst?'先出圈，再回圓心':'先守圓心，再出圈'),2.1)
}
function drawMoonRing(h,u,warn){
 const middle=(h.r+h.inner)/2;
 circle(0,0,middle,h.col+(warn?'35':'ab'),h.r-h.inner);
 circle(0,0,h.inner,warn?h.col:'#fff2d6',3);
 circle(0,0,h.r,h.col,2);
 if(warn)circle(0,0,h.r-(h.r-h.inner)*u,'#ffeaba',2)
}

// Short, recoverable vulnerability window. No scaling against gear or player level.
function clearScar(){
 task.scars=0;task.expire=0
}
function eclipseDamage(n){
 if(trial||(stage%3!==2&&!(p.vows&4)))return n;
 const amount=n*(1+.25*(task.scars||0));
 task.scars=Math.min(3,(task.scars||0)+1);task.expire=total+5;
 return amount
}
function scarInfo(){
 if(!task.scars)return '';
 return '<span class="scar">蝕痕 ×'+task.scars+' '+Math.ceil(task.expire-total)+'s</span>'
}
