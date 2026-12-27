"use strict";
// Wall time only. Neither simulation time nor the seeded combat streams advance here.
cinema=(()=>{
 const layer=$('reel'),screen=$('film'),ctx=screen.getContext('2d'),slate=$('slate');
 const photo=file=>{const img=new Image();img.src=file;return img};
 const maps=photo('realms.webp'),roof=photo('rooftop.webp'),bosses=photo('nemesis.webp');
 const lines=[
  '放學鐘響了十三下。天台上，多了一座鳥居。',
  '竹葉停止搖動，四周只剩下狼的喘息。',
  '「交出校徽，我就讓妳回去。」',
  '冰面下的三盞燈，映出了失蹤同學的臉。',
  '有人在冰下敲出校歌的節拍。再撐一下！',
  '「每熄一盞燈，就能放走一個夢。」',
  '最後一盞燈熄滅了。火海那端，是學校的鐘樓。',
  '兩道影子，把守着通往天台的最後一道門。',
  '「只要鐘聲不響，明天就永遠不會來。」'
 ];
 const tints=['#86ffe0','#9eeaff','#ffab79','#dfafff'];
 const clamp=v=>Math.min(1,Math.max(0,v));
 let shot=null;
 function play(kind,done){
  const closing=kind==='ending',reward=kind==='clear',resume=kind==='resume';
  const boss=!trial&&gate().kind==='boss',idx=gateIndex();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const length=reward?1.12:resume?1.85:closing?4.8:boss||round===0?4.1:3.35;
  const number=gateNo()-(reward&&!boss?1:0);
  shot={kind,done,age:0,length,reduced,boss,idx,reward,closing,hit:false,paused:document.hidden};
  mode='film';clearMove();soundState();
  $('hud').inert=$('tools').inert=true;
  // Preserve the last frame and menu through the first dissolve.
  if(!reward){
   $('overlay').inert=true;
   if(closing)$('overlay').hidden=true;
   $('hud').hidden=$('tools').hidden=true
  }
  const title=closing?'放學了，回家吧。':reward?(boss||trial?'首領討伐':'關卡突破'):trial?zone[realm]:gate().name;
  const label=closing?'EPILOGUE　 /　 放課後夜行部':reward?'CLEAR　 /　 '+(trial?pad(stage+1):pad(number)):
    (resume?'續 戰':boss?'首領戰':'第 '+(stage+1)+' 幕')+'　 /　 '+(trial?'自由試煉':'第 '+pad(number)+' 關');
  const line=closing?'第十四聲鐘響之前，三人一起踏回了天台。':reward?'':resume?gate().hint:trial?routes[realm][1]:lines[idx];
  slate.innerHTML='<small>'+label+'</small><strong>'+title+'</strong>'+(line?'<span>'+line+'</span>':'');
  layer.className=(reward?'reward':closing?'closing':boss?'nemesis':'arrival');
  layer.style.setProperty('--ink',boss&&!closing?'#ff9b94':closing?'#ffcee6':tints[realm]);
  layer.hidden=false;$('skip').hidden=reward;
  if(!reward)$('skip').focus({preventScroll:true});
  if(reward){fx(740,.33,990,.055);fx(990,.55,1480,.039)}
  paint()
 }
 function exit(){
  if(!shot)return;
  const {done,closing}=shot;
  shot=null;layer.hidden=true;
  $('overlay').inert=false;
  $('overlay').hidden=!closing;
  $('hud').hidden=$('tools').hidden=false;
  done();last=performance.now()
 }
 function step(dt){
  if(!shot||document.hidden||shot.paused)return;
  shot.age+=dt;
  if(shot.age>=shot.length)return exit();
  paint()
 }
 function tile(image,n,index,x,y,w,h,pan=.5){
  if(!image.naturalWidth)return;
  const tw=image.naturalWidth/n,th=image.naturalHeight/n,scale=Math.max(w/(tw-8),h/(th-8));
  let sw=w/scale,sh=h/scale;
  ctx.drawImage(image,tw*(index%n)+4+(tw-sw-8)*pan,th*Math.floor(index/n)+4+(th-sh-8)*.39,sw,sh,x,y,w,h)
 }
 function particles(t,tint){
  const m=Math.min(L,B)/640;
  for(let i=0;i<64;i++){
   const k=i%4+1,x=((i*.618+t*.06*k)%1)*L,y=((i*.247+t*(realm>=2?-.08:.071)*k+3)%1)*B;
   ctx.save();ctx.translate(x,y);ctx.rotate(i+t*k*2);ctx.globalAlpha=(.28+.5*Math.abs(sin(i+t*2)));
   ctx.fillStyle=i%3?tint:'#fff7dd';ctx.beginPath();
   ctx.ellipse(0,0,(realm===0?2.45:1.04)*k*m,1.24*k*m,0,0,TAU);ctx.fill();ctx.restore()
  }
 }
 function crossing(t,progress,tint,boss){
  const unit=Math.min(L*.31,B*(boss?.255:.36)),y=B*(boss?.834:.777);
  const charge=clamp((progress-.64)/.16),strike=clamp((progress-.78)/.15);
  const x=L*(.055+.54*Math.min(progress,.64)+.22*charge+.49*strike);
  const floor=y+unit*.265;
  ctx.fillStyle='#070d21';ctx.fillRect(0,floor,L,B);
  ctx.fillStyle=tint;ctx.fillRect(0,floor,L,1);
  // Scrolling walkway, its near railing and a rotating sigil in the doorway.
  for(let j=0;j<20;j++){
   const px=(j/18-(t*.29)% (1/18))*L;
   ctx.fillStyle='#182038';ctx.fillRect(px,floor-unit*.135,unit*.024,unit*.135)
  }
  ctx.fillStyle='#24293d';ctx.fillRect(0,floor-unit*.121,L,unit*.019);
  ctx.save();ctx.translate(L*.696,y);ctx.rotate(t*1.25);
  ctx.strokeStyle=tint;ctx.shadowColor=tint;ctx.shadowBlur=15;ctx.globalAlpha=1-strike;
  for(let j=0;j<3;j++){
   const r=unit*(.26+j*.046)*(1+strike*2);
   ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.lineWidth=j===1?2:1;ctx.stroke()
  }
  for(let j=0;j<8;j++){ctx.rotate(TAU/8);ctx.strokeRect(-unit*.17,-unit*.17,unit*.34,unit*.34)}
  ctx.restore();
  const img=sheets.avatars.img;
  if(img.naturalWidth){
   const row=chosen+(strike?6:charge?9:3),phase=strike||charge||t*2.35%1;
   ctx.drawImage(img,Math.min(11,Math.floor(phase*12))*184,row*184,184,184,x-unit/2,y-unit/2,unit,unit)
  }
  if(strike){
   ctx.save();ctx.translate(L*.696,y);ctx.rotate(-.28);ctx.globalAlpha=1-strike;
   ctx.shadowBlur=22;ctx.shadowColor=tint;ctx.fillStyle='white';
   ctx.fillRect(-L*strike,-4,L*2*strike,8*(1-strike));ctx.restore()
  }
 }
 function paint(){
  const s=shot,q=s.age/s.length,flow=s.reduced?.45:q,t=flow*s.length;
  const fadeIn=clamp(q/(s.reward?.18:.104)),fadeOut=clamp((1-q)/(s.reward?.2:.139));
  if(!s.reward&&fadeIn===1){
   $('overlay').hidden=!s.closing;
   $('hud').hidden=$('tools').hidden=false
  }
  layer.style.opacity=Math.min(fadeIn,fadeOut);
  const show=clamp((q-.052)/.122);
  slate.style.opacity=show;
  slate.style.transform='translateY('+((1-show)*(s.reduced?0:22))+'px)';
  if(screen.width!==world.width||screen.height!==world.height){screen.width=world.width;screen.height=world.height}
  ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,L,B);
  const ink=s.closing?'#ffbfed':s.boss?'#ff8b89':tints[realm];
  if(s.reward){
   ctx.fillStyle='#080d20b0';ctx.fillRect(0,0,L,B);
   const v=clamp(flow*3);
   ctx.fillStyle=ink;
   for(const z of [.365,.635])ctx.fillRect(L*(1-v)/2,B*z,L*v,1)
  }else{
   ctx.fillStyle='#090e24';ctx.fillRect(0,0,L,B);
   if(s.closing)tile(roof,1,0,0,0,L,B,.91);
   else if(s.boss){
    tile(maps,2,realm,0,0,L,B,.5);
    if(bosses.naturalWidth){
     const h=B*.41,w=Math.max(L,h*3.1)*(1.08-flow*.076);
     const band=bosses.naturalHeight/3,v=w/3;
     ctx.save();ctx.beginPath();ctx.rect(0,B*.066,L,h);ctx.clip();
     ctx.drawImage(bosses,0,band*Math.floor(s.idx/3)+6,bosses.naturalWidth,band-14,(L-w)/2,B*.066+(h-v)*.395,w,v);
     ctx.restore();ctx.fillStyle=ink;ctx.fillRect(0,B*.476,L,1.5)
    }
   }
   else tile(maps,2,realm,0,0,L,B,.24+flow*.53);
   const gradient=ctx.createLinearGradient(0,0,0,B);
   gradient.addColorStop(0,'#05071c24');
   if(s.boss&&!s.closing){
    gradient.addColorStop(.33,'#04091e08');gradient.addColorStop(.48,'#04091ecd')
   }else gradient.addColorStop(s.closing?.79:.45,s.closing?'#05081ad9':'#04091ebf');
   gradient.addColorStop(1,'#040a20f7');ctx.fillStyle=gradient;ctx.fillRect(0,0,L,B);
   if(!s.closing){
    crossing(t,flow,ink,s.boss);
    if(!s.hit&&q>=.78){
     s.hit=true;fx(1860,.25,160,.06,'noise');fx(390,.36,1080,.052)
    }
   }
   ctx.fillStyle='#040718';const bar=B*.066;
   ctx.fillRect(0,0,L,bar);ctx.fillRect(0,B-bar,L,bar)
  }
  particles(t,ink)
 }
 return {play,step,skip:()=>{if(shot&&!shot.reward&&shot.age>.16)exit()},get covering(){return shot&&!shot.reward&&shot.age<shot.length*.104},get ending(){return !!shot?.closing},
  hold(v){if(shot)shot.paused=v}}
})();
document.addEventListener('visibilitychange',()=>cinema.hold(document.hidden));
addEventListener('blur',()=>cinema.hold(true));
addEventListener('focus',()=>cinema.hold(false));
