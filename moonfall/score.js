"use strict";
// Two overlapping Web Audio sources keep the old cue alive until its successor decodes.
// Audio is unlocked by ui.js from the first user gesture, including on mobile Safari.
score=(()=>{
 const buffers=new Map();
 let active=null,requested='',epoch=0,unlocked=false;
 const cue=()=>!p||['end','deal','map'].includes(mode)||cinema?.ending?'school':
  chief?'boss':['battle','frost','fire','fire'][realm];
 const volume=()=>mode==='run'?.33:mode==='film'?.28:!p||mode==='end'?.26:.11;
 function ramp(node,value,seconds){
  const g=node.gain,t=ac.currentTime;
  const from=g.value;
  g.cancelScheduledValues(t);g.setValueAtTime(from,t);g.linearRampToValueAtTime(value,t+seconds)
 }
 function get(name){
  if(!buffers.has(name)){
   const pending=fetch(name+'.mp3').then(r=>{
    if(!r.ok)throw Error('Missing music '+name);
    return r.arrayBuffer()
   }).then(bytes=>ac.decodeAudioData(bytes));
   buffers.set(name,pending);
   pending.catch(()=>{if(buffers.get(name)===pending)buffers.delete(name)});
   if(buffers.size>3)buffers.delete(buffers.keys().next().value)
  }
  return buffers.get(name)
 }
 function start(name,buffer){
  const source=ac.createBufferSource(),node=ac.createGain();
  source.buffer=buffer;source.loop=true;node.gain.value=0;
  source.connect(node);node.connect(bus);
  source.onended=()=>{source.disconnect();node.disconnect()};
  source.start();
  if(active){
   ramp(active.node,0,1.05);active.source.stop(ac.currentTime+1.1)
  }
  ramp(node,volume(),active?1.12:.45);
  active={name,source,node}
 }
 let bus;
 function sync(){
  if(!unlocked)return;
  if(save.mute||document.hidden){
   bus.gain.value=0;
   if(document.hidden&&ac.state==='running')ac.suspend().catch(()=>{});
   return
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  bus.gain.value=1;
  const name=cue();
  if(active)ramp(active.node,volume(),.24);
  if(name===requested)return;
  requested=name;const token=++epoch;
  if(active?.name===name)return;
  get(name).then(buffer=>{
   if(token===epoch)start(name,buffer)
  }).catch(()=>{
   if(token!==epoch)return;
   requested='';
   if(!active&&name!=='battle')get('battle').then(b=>{
    if(token===epoch)start('battle',b)
   }).catch(()=>{})
  })
 }
 return {sync,cue,unlock(){
  if(!unlocked){bus=ac.createGain();bus.connect(ac.destination);unlocked=true}
  if(!requested)sync()
 },get playing(){return active?.name}}
})();
