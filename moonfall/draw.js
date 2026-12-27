"use strict";
const world=$('world'),c=world.getContext('2d');
let W,H,S,D,L,B,last=performance.now(),real=0,arena,arenaType=-1;
const palette={x:'#050b1a',k:'#12243d',n:'#26436a',a:'#527ea5',s:'#9bcde1',w:'#f7ffff',b:'#40d5fd',u:'#1886be',r:'#ff3841',d:'#981831',h:'#531530',g:'#ffa648',y:'#ffed93',v:'#9b54d8',p:'#f1abff'};
function buffer(w,h){let v=document.createElement('canvas');v.width=w;v.height=h;return v}
function sprite(rows,replace={}){let lines=rows.trim().split('\n'),v=buffer(Math.max(...lines.map(a=>a.length)),lines.length),q=v.getContext('2d');lines.forEach((s,y)=>[...s].forEach((k,x)=>{if(k!=='.'){q.fillStyle=replace[k]||palette[k];q.fillRect(x,y,1,1)}}));return v}
const demon=`
.....g.........g.....
.....yg.......gy.....
.....gyg..r..gyg.....
..x..dggdrrrdggd..x..
..kkxhddgggggddhxkk..
..xnnnkdrrrrrdknnnx..
...xanrrdrrrdrrnax...
....xdrwxrrrxwrdx....
....xhdyyyryyydhx....
..nnkxdrdxgxdrrxknn..
.nnaaxggwxxxwggxaann.
xauunkxrywwwyrxknuuax
xnkkkdxkgggggkxdk kknx
.xxddrdnndrdnndrd dxx.
.grhxrkrnykynrkrxhrg.
.ggxknnkrgygrknnkxgg.
..xkkakngrrrgnkakkx..
.xknaknndggg dnnkankx.
.xkknnkndrh rdnknnkkx.
xknnkkxkkxxxkkxkknnkx
.xkkxxnnx...xnnxxkkx.
...xxgggx...xgggxx...
`.replaceAll(' ','');
const sprites={
hero:sprite(`
.....w..........w....
.....ww........ww....
.....wsw..wsw.www....
..s..wrwwwwwwwwrw....
...wwswwwwwswwrsw....
....wwwwswwwwwwww....
..swwwwwswwwwwwrs....
...swswsknwswrrwwa...
..sswwsannawxdrww....
....swanxnnwrrswww...
..aswaaxkknwswwrx....
.....knxdrdrrwwx.....
..xnnxrrggrrrdx......
.xabbnxdddrddxnx.....
..xaunknnnknnnanx....
...xkxakuxkngxxgx....
...xsnkggggyknaxx....
..xannnnkdgnkknnx....
.xankunkkddknnunax...
.xkkknkkkrdkkknkkx...
...xxnaaxx..xnknx....
....xkknx....xsnkx...
...xannnx....xnnnnx..
`),
skel:sprite(`
.....xxx.....
...xxaaaxx...
..xassssasx..
..xsswwsssx..
..xsxsssxax..
..xnrrxrrnx..
...xsaxasx...
..xxnssanxx..
.xnnxdddxnax.
.xaknaaanknx.
.xsxkssskxsx.
..x.nankn.x..
...xnnknnx...
..xkkx.xkkx..
.xnax...xanx.
`),
bat:sprite(`
xx.............xx
xdxx.........xxdx
xrrhx..x.x..xhrrx
.xrddxxrxrxxddrx.
.xhhhhdrdrdhhhhx.
..xhhxyyxyyxhhx..
..xhxxrdhdrxxhx..
..xx.xhhhhhx.xx..
.....xxwxwxx.....
.......xxx.......
`),
priest:sprite(`
......y......
.....xgx.....
....xrvvx....
...xvppvvx...
..xvpvvvdvx..
.xvvvxkxvvvx.
xvnnknxxknnvx
.xxkrgxgrkxx.
..xnxwxwxnx..
..xvnygynvx..
.xvpxvryvvvx.
xvnkxvgvvknvx
xx.xnkvvkn.xx
..xvnknnknx..
..xvxxnxxvx..
.xvx..x..xvx.
`),
brute:sprite(demon),
chief0:sprite(demon,{g:'#ffce71',r:'#ff4824',a:'#ec755c',n:'#833448'}),
chief1:sprite(`
...........y...........
....p.....gyg.....p....
....vp..gvgygvg..pv....
.....vppvdpgpdvppv.....
..gg.vvvvxvvvxvvvv.gg..
...ygxrrxnxpxnxrrxgy...
...pxndnasssssandnxp...
...vknnnsrrrrrsnnnkv...
..vknnwnsnnknnsnwnnkv..
..vxnnpnnsrgrsnnnpnnxv.
.vxynavxpppspppxvanyxv.
..pvvnxkkgnyngkkxn vvp..
..vvvkpvvggpggvvpkvvv..
.vvvvpvvgyypyygvvpvvvv.
.vnapppvvgpypgvvpppanv.
pnnvppnvkdrrrdkvnppvnnp
vnvppvnknnvkvnnknvppvnv
vppv.nnkvkvpvkvknn.vppv
pvv..nknvnv pvn vnkn..vvp
v...vknvppvvvppvnkv...v
...vkvpvkvv p vvkvpvkv...
..vppvvv..vvv..vvvppv..
.ppvv......v......vvpp.
`.replaceAll(' ','')),
chief2:sprite(`
..y.........y.........y..
..gy...g...gyg...g...yg..
...gy.gyg.gyryg.gyg.yg...
...rgydgyygdrygyygdygr...
..xrggdrddrgggrddrdggrx..
.xnhrrggggggrggggggrrhnx.
xkxnnnrwssssgsssswrnnnxkx
.nrrhwwwwwwwwwwwwwwwhrrn.
..xnrdwwknswwwsnkwwdrnx..
.rnhwwwwrrdwgwdrrwwwwhnr.
xnkwwnnwwggwywggwwnnwwknx
.xnwwnxwswrwxwrwswxnwwnx.
.gnsnxxssnwwwww nssxxnsng.
gygknnrkdkgyyygkdkrnnkgyg
xdggrkkrggrdrdrggrkkrggdx
.xkrrdrdxnngygnnxdrdrrkx.
..rknknrknnkrknnkrnknkr..
.ggrknkxgggggggggxknkrgg.
ygynxxknndrrgrrdnnkxxnygy
.xxnknnrnrrgygrrnrnnknxx.
..xnnnkkndrgggrdnkknnnx..
.xnnhnkknnrdddrnnkknhnnx.
.xhhnnxnngxrdrxgnnxnnhhx.
xhhxxxggggx.d.xggggxxxhhx
`.replaceAll(' ','')),
wolf:sprite(`
..xx.......xx..
..xgx.....xgx..
..xrgx...xgrx..
.xndggxgxggdnx.
..xnrddgddrnx..
.xnkyyrdryyknx.
..xkgdxxx dgkx..
...xkdwwwdkx...
..xndrgggrdnx..
.xngkddrddkgnx.
.xkkxnhhhnxkkx.
.ggxkknnnkkxgg.
..xknndrdnnkx..
..xkxxhdhxxkx..
.xnnx..d..xnnx.
`.replaceAll(' ','')),
torii:sprite(`
x.......................x
xnnnnnnnnnnnnnnnnnnnnnnnx
.xkkkkkkkkkkkkkkkkkkkkkx.
..ddddrrrrrrrrrrrrrdddd..
....xrx....xgyx...xrx....
....xrx....xggx...xrx....
..ddrrdrrrrddddrrrdrrdd..
....xrx...........xrx....
....xrx...........xrx....
....xrx...........xrx....
....xrx...........xrx....
....xrx...........xrx....
....xrx...........xrx....
....xrx...........xrx....
....xrx...........xrx....
....xgx...........xgx....
...xnnnx.........xnnnx...
...xkkkx.........xkkkx...
`),
lamp:sprite(`
.....a.....
....nak....
...nnank...
..naannnk..
xnnnkkknnnx
.xkdgggdkx.
..kywwwyk..
..kgyyygk..
..kdgggdk..
.xnnnaannx.
...xnkx....
...xnax....
...xnkx....
..xnan kx...
.xnnnnnnkx.
`.replaceAll(' ',''))};
function resize(){D=Math.min(2,devicePixelRatio||1);L=innerWidth;B=innerHeight;world.width=Math.floor(L*D);world.height=Math.floor(B*D);S=Math.min(L/660,B/460,Math.max(.69,Math.min(L/1070,B/685)));W=L/S;H=B/S;c.imageSmoothingEnabled=false}
resize();addEventListener('resize',resize);
function terrain(k){
 let v=buffer(600,600),q=v.getContext('2d'),seed=1321,r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),i=n=>Math.floor(r()*n),tile=(x,y,w,h,col)=>{q.fillStyle=col;q.fillRect(Math.floor(x),Math.floor(y),w,h)};
 let [dark,base,light,fern,moss,brick,edge]=[
 ['#09182a','#10263a','#142f43','#19505a','#2c7070','#20374b','#2d4b5c'],
 ['#100f27','#221c36','#302441','#533445','#8c484b','#332940','#533e55'],
 ['#100e20','#20182e','#2b1d36','#462044','#803257','#302238','#573349']][k];
 tile(0,0,600,600,base);
 for(let j=0;j<800;j++){let x=i(600),y=i(600),col=i(2)?dark:light;for(let l=0;l<25;l++)tile(x+i(40)-20,y+i(31)-15,i(16)+2,i(9)+1,col+'80')}
 for(let a=0;a<600;a+=20)for(let b=0;b<600;b+=15){
 let path=Math.min(Math.abs(a-290+sin(b*TAU/600)*25),Math.abs(b-295+sin(a*TAU/600)*18)),x=a+i(3),y=b+i(2);
 if(path>45+i(48)||r()<.13)continue;
 tile(x,y,18,14,dark);tile(x,y,18,12,brick);tile(x+1,y,16,1,edge);tile(x+2,y+2,i(8)+2,2,edge+'62');tile(x+i(14),y+9,4,2,base);tile(x+17,y,1,2,base);
 if(r()<.4){let m=x+i(14);for(let n=0;n<i(8);n++)tile(m+i(3),y+n,1,1,dark)}
 }
 for(let a=0;a<4200;a++){let x=i(600),y=i(600);tile(x,y,i(3)+1,1,r()<.5?edge+'7a':dark+'88')}
 for(let j=0;j<690;j++){let x=i(600),y=i(600);if((Math.abs(x-300)<62||Math.abs(y-300)<63)&&i(6))continue;let n=i(7)+2;tile(x-3,y,n+5,2,dark);
 for(let l=0;l<n;l++){let h=i(4)+2;tile(x+l,y-h,1,h,i(3)?fern:light);tile(x+l,y-h-1,1,2,i(3)?fern:moss)}
 if(r()<.115)for(let t=0;t<4;t++){let tx=x+i(13)-3,ty=y-i(7);tile(tx,ty,1,5,fern);tile(tx-1,ty-1,3,2,'#9b213c');tile(tx,ty-2,1,2,'#f95852')}
 }
 for(let j=0;j<185;j++){let x=i(600),y=i(600);tile(x,y,3,1,'#c13d4a');tile(x+1,y-1,1,2,'#8e2c47')}
 return v
}
function circle(x,y,r,col,stroke=0){c.beginPath();c.arc(x,y,r,0,TAU);if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}}
function glow(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function blit(v,x,y,z,face=1){c.save();c.translate(Math.round(x),Math.round(y));c.scale(face,1);c.drawImage(v,-Math.floor(v.width*z/2),-Math.floor(v.height*z/2),v.width*z,v.height*z);c.restore()}
function shadow(a,w){c.fillStyle='#02051185';c.beginPath();c.ellipse(a.x,a.y+w*.69,w,.36*w,0,0,TAU);c.fill()}
function ring(a,r,col,t){fxs.push({x:a.x,y:a.y,r,type:'ring',t,max:t,col})}
function burst(a,col,n){for(let j=0;j<n;j++){let b=visualRand(0,TAU),v=visualRand(30,165);fxs.push({x:a.x,y:a.y,vx:cos(b)*v,vy:sin(b)*v,type:'dot',t:.28,max:.28,col:j%4?col:'#fff3ae'})}}
function label(a,n,col,big=false){fxs.push({x:a.x+visualRand(-10,10),y:a.y-22,vx:visualRand(-16,16),vy:-53,type:'text',n,t:.59,max:.59,col,big})}
function lineFx(a,b,col,t,w,zap=false){let pts=[[a.x,a.y]];if(zap)for(let j=1;j<7;j++)pts.push([a.x+(b.x-a.x)*j/7+visualRand(-10,10),a.y+(b.y-a.y)*j/7+visualRand(-10,10)]);pts.push([b.x,b.y]);fxs.push({type:'line',pts,col,t,max:t,w})}
const floors=document.createElement('img');floors.src='grounds.webp';
function paintFloor(){
 if(!floors.naturalWidth)return originalFloor();
 let size=780,w=floors.naturalWidth/2,h=floors.naturalHeight/2;
 let left=camX-W/2,top=camY-H/2;
 c.save();c.imageSmoothingEnabled=true;
 for(let j=Math.floor(left/size-.5);j<=Math.floor((left+W)/size-.5);j++)
 for(let k=Math.floor(top/size-.5);k<=Math.floor((top+H)/size-.5);k++){
  c.save();c.translate((j+.5+(j&1))*size,(k+.5+(k&1))*size);c.scale(j&1?-1:1,k&1?-1:1);
  c.drawImage(floors,realm%2*w+4,(realm>>1)*h+4,w-8,h-8,0,0,size+1,size+1);c.restore()
 }
 c.fillStyle=['#02142276','#0012229b','#120c20a1','#08071b85'][realm];
 c.fillRect(left-1,top-1,W+2,H+2);
 let col=routes[realm][2];
 for(let i=0;i<64;i++){
  let x=left+((i*175.71+total*18+13*sin(i+total)-left)%W+W)%W,
   y=top+((i*97.51+total*(realm===1?52:realm===2?-46:-12)*(1+i%3*.36)-top)%H+H)%H;
  c.globalAlpha=.46+.32*sin(total*2+i);circle(x,y,1+(i%3)*.52,col);if(!realm||realm===3)glow(x,y,8,col+'a3')
 }
 c.restore()
}
function drawField(){
 for(let h of threats){
  if(h.tide&&h.t< -h.tell)continue;
  let warn=h.t<0,u=warn?1+h.t/(h.tell||h.delay):h.t/h.life,r=h.r,tone=h.col;
  c.save();c.translate(h.x,h.y);c.rotate(h.a);
  c.strokeStyle=warn?tone:'#fff1d2';c.lineWidth=warn?2:3;
  c.fillStyle=tone+(warn?(u>.78?'66':'37'):'b8');
  if(h.type==='annulus'){drawMoonRing(h,u,warn)}else if(h.type==='line'){
   let n=h.len;
   c.fillRect(-n,-r,n*2,r*2);c.strokeRect(-n,-r,2*n,2*r);
   if(warn){
    c.fillStyle=tone+'94';c.fillRect(-n,-r*u,2*n,r*u*2);
    c.fillStyle='#ffedde';for(let j=-n+10;j<n;j+=45)c.fillRect(j,-1,20,2)
   }else{c.fillStyle='#fff5d5';c.fillRect(-n,-3,n*2,6)}
   if(h.spin){
    for(let b of [-1,1]){c.save();if(b<0)c.rotate(Math.PI);c.scale(1,Math.sign(h.spin));
     for(let q=80;q<420;q+=113){c.beginPath();c.moveTo(q-9,r+4);c.lineTo(q,r+14);c.lineTo(q+9,r+4);c.stroke()}c.restore()}
    glow(0,0,45,tone)
   }
  }else if(h.type==='ring'){
   let rad=36+Math.max(0,h.t)*h.speed;
   circle(0,0,rad,tone+(warn?'74':'ae'),2*r);circle(0,0,rad,warn?tone:'#fff3ae',4);
   if(warn)circle(0,0,rad+55*(1-u),tone,2)
  }else{
   let arc=h.arc||Math.PI;
   c.beginPath();if(h.arc)c.moveTo(0,0);c.arc(0,0,r,-arc,arc);c.closePath();c.fill();c.stroke();
   if(warn){
    c.beginPath();c.arc(0,0,r*(1-u),-arc,arc);c.strokeStyle='#fff0c7';c.lineWidth=2;c.stroke();
    if(h.ice)atlas('skills',2,.52,0,0,r*1.72)
   }else if(h.arc){
    c.beginPath();c.arc(0,0,r*.91,-arc,-arc+2*arc*u);c.strokeStyle='#fff2d6';c.lineWidth=12;c.stroke()
   }else{atlas('skills',h.ice?2:3,h.t*1.9%1,0,0,r*2.35)}
  }
  c.restore()
 }
 const s=chief?.seal;
 if(s){
  let {x,y,progress}=s;
  circle(x,y,68,'#32ffde4f');circle(x,y,68,'#80ffe1',3);atlas('skills',4,real%1,x,y,145);
  c.beginPath();c.arc(x,y,64,-Math.PI/2,TAU*progress/1.15-Math.PI/2);c.strokeStyle='#fcffcf';c.lineWidth=7;c.stroke();
  c.save();c.textAlign='center';c.font='bold 17px system-ui';c.fillStyle='#06282a';c.fillRect(x-31,y+38,62,24);c.fillStyle='#82fff2';c.fillText('月印',x,y+56);c.restore()
 }
}
function drawLamp(m){
 let {x,y}=m;
 c.save();c.translate(x,y);
 glow(0,0,62,'#ffc038cb');circle(0,0,31,'#ffec9c',2);
 c.translate(0,3*sin(m.t*3));let g=c.createLinearGradient(-18,0,18,0);
 ['#b73704','#ffba26','#fffbb5','#ffba26','#b73704'].forEach((a,i)=>g.addColorStop(i/4,a));
 c.fillStyle=g;c.beginPath();c.ellipse(0,0,18,22,0,0,TAU);c.fill();
 c.fillStyle='#703012';for(let i=-1;i<=1;i++)c.fillRect(-17,i*10,34,1);
 for(let i of [-1,1]){c.fillRect(-11,i*20-2,22,4);c.fillRect(i*9,21,2,12)}
 c.fillStyle='#0c0a1a';c.fillRect(-24,-44,48,7);c.fillStyle='#ffe899';c.fillRect(-23,-43,46*m.hp/m.max,5);c.restore()
}

function originalFloor(){
 if(arenaType!==stage%3){arenaType=stage%3;arena=terrain(arenaType)}
 let x0=Math.floor((camX-W/2-70)/1200),y0=Math.floor((camY-H/2-70)/1200);
 for(let j=x0;j<=(camX+W/2+70)/1200;j++)for(let k=y0;k<=(camY+H/2+70)/1200;k++){
 let x=j*1200,y=k*1200;c.drawImage(arena,x,y,1201,1201);
 for(let [a,b] of [[455,450],[726,450],[455,732],[726,732],[185,160],[1004,936],[160,957],[966,184]]){
 blit(sprites.lamp,x+a,y+b,3);glow(x+a,y+b-4,69+sin(real*5+a)*5,'#ff912a67')}
 }
}
// Transparent orthographic passes rendered in Blender. Angles in world space.
const sheets={};
for(const [id,n,cell] of [['avatars',12,184],['foes',10,152],['skills',12,232]]){
 let img=document.createElement('img');img.decoding='async';img.src=id+'.webp'+(id==='foes'?'?v=7':id==='avatars'?'?v=9':'');sheets[id]={img,n,cell}
}
function atlas(key,row,phase,x,y,size,face=1,angle=0){
 const {img,n,cell}=sheets[key];if(!img.naturalWidth)return false;
 const j=Math.min(n-1,Math.floor(Math.max(0,phase)*n));
 c.save();c.translate(x,y);if(angle)c.rotate(angle);if(face<0)c.scale(-1,1);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
 c.drawImage(img,j*cell+1,row*cell+1,cell-2,cell-2,-size*.5,-size*.5,size,size);
 c.restore();return true
}
function streak(x,y,a,l,w,col){
 c.save();c.translate(x,y);c.rotate(a);
 let fill=c.createLinearGradient(-l,0,4,0);fill.addColorStop(0,col+'00');fill.addColorStop(.85,col+'b8');fill.addColorStop(1,'#ffffff');
 c.beginPath();c.moveTo(-l,0);c.lineTo(-2,w);c.lineTo(7,0);c.lineTo(-2,-w);c.closePath();c.fillStyle=fill;c.fill();c.restore()
}
function foeRow(k){return k===5?5+stage%3:k>=6?k+2:k}
function drawMob(m){
 if(m.lamp){drawLamp(m);monsterOverlay(m);return}
 const h=m.k===5,x=m.x,y=m.y,sz=[68,58,77,92,76,176,67,98][m.k]*(m.target?1.65:m.elite?1.32:1),j=foeRow(m.k);
 shadow({x,y:y+sz*.108},m.r*1.12);
 if(m.elite||h){
  glow(x,y,h?86:46,h?'#ff365468':'#ffb13f69');
  if(m.elite){c.save();c.translate(x,y-sz*.363);c.beginPath();c.moveTo(-9,-7);c.lineTo(-4,-2);c.lineTo(0,-10);c.lineTo(4,-2);c.lineTo(9,-7);c.lineTo(7,1);c.lineTo(-7,1);c.fillStyle='#ffdf83';c.fill();c.restore()}
  if(h){c.save();c.translate(x,y+21);c.scale(1,.52);c.rotate(-m.t*.75);c.globalAlpha=.55;atlas('skills',4,m.t%1,0,0,190);c.restore()}
 }
 if(m.ward>0){circle(x,y,68,'#ffd25a35');circle(x,y,68,'#ffec92',2.4);atlas('skills',4,m.t%1,x,y,166,1,m.t)}
 if(m.frozen>0)atlas('skills',2,.52,x,y,sz*1.12);if(m.slow>0)circle(x,y+5,m.r+3,'#77dcff77',2);
 if((m.k===2&&m.cd<.55)||m.wind>0)glow(x,y,sz*.65,'#fd3960ac');
 if(m.rush>0)streak(x,y,m.aim,80,10,'#ff2255');
 const pace=m.k===1?2.36:h?.92:1.55;
 if(!atlas('foes',j,m.t*pace%1,x,y-3,sz,m.face,m.rush>0?.29*m.face:m.wind>0?-.13*m.face:0)){
  blit(h?sprites['chief'+stage%3]:[sprites.skel,sprites.bat,sprites.priest,sprites.brute,sprites.wolf][j]||(m.k===6?sprites.skel:sprites.priest),x,y,h?4:2,m.face)
 }
 monsterOverlay(m);sigil(m);
 if(m.hurt>0){c.save();c.globalAlpha=Math.min(1,m.hurt*9);c.globalCompositeOperation='lighter';glow(x,y,m.r*1.65,'#ffffea');c.restore()}
 if(!h&&(m.k===3||m.elite)&&m.hp<m.max){c.fillStyle='#060616';c.fillRect(x-15,y-sz*.36,30,4);c.fillStyle='#ee596f';c.fillRect(x-14,y-sz*.36+1,28*m.hp/m.max,2)}
}
function drawPlayer(){
 let {x,y}=p,age=total-(p.actAt??-10),a=p.actAngle||0,end=[.305,.257,.368][chosen]/(1+p.l[5]*.068);
 let row=chosen,phase=total*.78%1,face=p.face,rot=0;
 if(p.move){row+=3;phase=total*2.35%1}
 if(age<end){row=6+chosen;phase=age/end;face=cos(a)>0?1:-1;rot=.19*face*sin(a)}
 if(p.rush>0){row=9+chosen;phase=1-p.rush/.155;face=p.dx<0?-1:1;rot=.36*face*p.dy}
 if(boost>2.06&&p.rush<=0){row=12+chosen;phase=(2.65-boost)/.59;rot=-.19*face*sin(phase*TAU)}
 let tint=colors[chosen],scale=boost>2.06?151:126;
 shadow({x,y:y+12},23);glow(x,y,54,tint+'48');
 if(p.awake||p.charge>=100){c.save();c.translate(x,y+23);c.scale(1,.48);c.globalAlpha=.82;atlas('skills',4,total%1,0,0,107,1,total);c.restore()}
 if(p.ifr>0){c.save();c.globalAlpha=Math.min(.66,p.ifr*4);circle(x,y,35,'#9bfcffa6',1.45);c.restore()}
 if(row===8){let m=pos(p,a,33);glow(m.x,m.y,47,'#d981ffbc');atlas('skills',4,phase,m.x,m.y,65,1,phase*4)}
 if(!atlas('avatars',row,phase,x,y-1,scale,face,rot))blit(sprites.hero,x,y,3,face);
 for(let j=0;j<p.l[4];j++){
  let a=p.orbit+TAU*j/p.l[4],b=pos(p,a,84);
  glow(b.x,b.y,27,'#de75ff9a');
  for(let i=1;i<=5;i++){c.beginPath();c.arc(x,y,84,a-.125*i,a-.125*(i-1));c.lineWidth=7-i;c.strokeStyle='#d5a5ff'+['','dd','99','66','44','22'][i];c.stroke()}
  atlas('skills',6,total*6%1,b.x,b.y,46)
 }
}
function drawShot(a){
 let {x,y}=a;
 if(a.star){streak(x,y,a.a,39,3,'#39f2d2');atlas('skills',5,total*8%1,x,y,33,1,a.a)}
 else{
  c.save();c.translate(x,y);c.rotate(a.a);c.globalCompositeOperation='lighter';
  streak(0,0,0,68,4.2,'#12cfcb');streak(2,0,0,42,1.8,'#a5ffff');
  c.beginPath();c.moveTo(11,0);c.lineTo(-6,-6);c.lineTo(-2,0);c.lineTo(-6,6);c.closePath();c.fillStyle='#ffed9b';c.fill();c.restore()
 }
}
function drawEffects(f){
 let k=f.t/f.max,u=1-k;c.save();c.globalAlpha=Math.min(1,k*1.6);
 if(f.type==='seal'){
  c.globalCompositeOperation='lighter';c.globalAlpha=.76*k;
  atlas('skills',4,u,f.x,f.y,f.r*(1.55+u),1,u*2);
  circle(f.x,f.y,f.r*(.64+.4*u),f.cl,2*k)
 }
 if(f.type==='dot'){
  c.translate(f.x,f.y);c.rotate(Math.atan2(f.vy,f.vx));
  c.fillStyle=f.col;c.beginPath();c.moveTo(0,-1.7);c.lineTo(3*k,0);c.lineTo(0,1.7);c.lineTo(-10*k,0);c.fill()
 }
 if(f.type==='impact'){c.globalCompositeOperation='lighter';atlas('skills',7,u,f.x,f.y,f.size,1,f.a)}
 if(f.type==='ring'){
  let r=f.r*(1-k*k);
  if(f.col==='#7aeaff'||f.col==='#ff7945'){
   c.globalAlpha=Math.min(.88,k*2.2);c.globalCompositeOperation='lighter';
   atlas('skills',f.col==='#7aeaff'?2:3,u,f.x,f.y,f.r*2.4,1,f.x);
  }else if(f.col==='#bf87ff'||f.col==='#ffc061'){
   c.globalAlpha*=.67;circle(f.x,f.y,r,f.col+'29');circle(f.x,f.y,r,f.col,2*k+.4);
   atlas('skills',7,u,f.x,f.y,f.r,1,f.x)
  }else{circle(f.x,f.y,r,f.col+'1e');circle(f.x,f.y,r,f.col,4*k+.5)}
 }
 if(f.type==='text'){c.font='900 '+(f.big?21:15)+'px system-ui';c.textAlign='center';c.strokeStyle='#0c1123';c.lineWidth=3;c.strokeText(f.n,f.x,f.y-9);c.fillStyle=f.col;c.fillText(f.n,f.x,f.y-9)}
 if(f.type==='ghost'){
  c.globalAlpha=k*.32;c.globalCompositeOperation='lighter';atlas('avatars',9+chosen,u,f.x,f.y,124,f.face);
  streak(f.x,f.y+f.d,f.a,61,3.8,'#50edff')
 }
 if(f.type==='line'){
  c.globalCompositeOperation='lighter';
  let n=f.pts.length;c.beginPath();
  for(let j=0;j<n;j++){
   let [x,y]=f.pts[j];if(j&&j<n-1){x+=5*k*sin(j*11+u*19);y+=6*k*cos(j*9+u*25)}c.lineTo(x,y)
  }
  for(const [w,col] of [[8,f.col+'30'],[3.6,f.col+'8a'],[1.2,'#fafaff']]){c.strokeStyle=col;c.lineWidth=f.w*w*(.55+.47*k);c.stroke()}
  if(n>2){
   let [x,y]=f.pts[n-1];atlas('skills',7,u,x,y,82);
   for(let j=1;j<n-1;j+=2){
    let [a,b]=f.pts[j];c.beginPath();c.moveTo(a,b);c.lineTo(a-18,b+7);c.lineTo(a-13,b+9);c.lineTo(a-32,b+22);c.strokeStyle='#e8a9ff';c.lineWidth=k*1.6;c.stroke()
   }
  }
 }
 if(f.type==='slash'){
  c.translate(f.x,f.y);c.rotate(f.a);if(f.flip)c.scale(1,-1);
  let r=f.r,span=f.full?Math.PI:1.71;
  let grd=c.createRadialGradient(0,0,0,0,0,r);
  grd.addColorStop(0,'#1cf2ff00');grd.addColorStop(.74,'#ff38442a');grd.addColorStop(1,'#ff513977');
  c.beginPath();c.moveTo(0,0);c.arc(0,0,r*(1-.18*k),-span,Math.min(span,-span+span*4*u));c.closePath();c.fillStyle=grd;c.fill();
  c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,k*2.5);
  atlas('skills',+f.full,u,0,0,2.38*r);
  if(f.full){c.globalAlpha*=.62;atlas('skills',1,u,0,0,1.87*r,1,Math.PI)}
  if(p.awake){c.globalAlpha=.38*k;atlas('skills',4,u,0,0,2.35*r,1,-u*.91)}
 }
 c.restore()
}
function eclipse(){
 const t=2.65-boost;if(t<0||boost<=0)return;
 let v=Math.min(1,boost*2),d=Math.min(W,H),q=Math.min(1,t/.65);
 c.save();c.globalAlpha=v;
 c.fillStyle='#040d24ac';c.fillRect(camX-W/2,camY-H/2,W,H);
 c.translate(p.x,p.y);
 let r=d*(.133+q*.17);
 c.globalCompositeOperation='lighter';glow(0,0,r*1.61,'#0084ff73');
 c.globalAlpha*=.84-.38*q;
 atlas('skills',4,(total*.86)%1,0,0,r*2.58,1,t*.93);
 for(let i=0;i<8;i++){
  c.rotate(TAU/8);streak(0,-r*1.1,-Math.PI/2,r*.46,1.4,'#86eaff')
 }
 if(t<.78){
  c.globalAlpha=1-q*.84;
  for(let i=0;i<3;i++)atlas('skills',1,t/.8,0,0,(1.02+.153*i)*d,1,i*TAU/3)
 }
 c.restore()
}
function pointTo(obj,col,txt){
 let a=angle(p,obj),r=Math.min((W*.46-15)/Math.max(.001,Math.abs(cos(a))),(H*.39-45)/Math.max(.001,Math.abs(sin(a))));
 if(dist(p,obj)<r+35)return;
 let b=pos(p,a,r);c.save();c.translate(b.x,b.y);c.fillStyle=col;c.textAlign='center';c.font='bold 15px system-ui';c.fillText(txt,0,-18);c.rotate(a);c.beginPath();c.moveTo(12,0);c.lineTo(-8,-9);c.lineTo(-4,0);c.lineTo(-8,9);c.fill();c.restore()
}
function drawRun(){
 camX=Math.round(p.x+visualRand(-shake,shake));camY=Math.round(p.y+visualRand(-shake,shake));
 c.save();c.scale(S,S);c.translate(W/2-camX,H/2-camY);
 paintFloor();
 eclipse();
 if(temple){
 let {x,y,progress}=temple;circle(x,y,86,'#ffb64427');circle(x,y,86,'#ffe995',2);
 c.beginPath();c.arc(x,y,81,-Math.PI/2,TAU*progress/3-Math.PI/2);c.strokeStyle='#ffbc46';c.lineWidth=7;c.stroke();
 glow(x,y,80,'#f9a34977');blit(sprites.torii,x,y-24,3);c.font='bold 16px system-ui';c.textAlign='center';c.fillStyle='#ffeb99';c.fillText('神龕  '+Math.ceil(3-progress)+'s',x,y+53)
 }
 for(let a of gems){let x=a.x,y=a.y+sin(total*4+a.x)*2;
 if(a.red){glow(x,y,22,'#ff696999');c.fillStyle='#ff5660';c.fillRect(x-7,y-5,14,10);c.fillRect(x-4,y+5,8,3);c.fillStyle='#fff4c2';c.fillRect(x-4,y-8,8,4)}
 else{c.save();c.translate(x,y);c.rotate(.7854);c.fillStyle='#36cafa33';c.fillRect(-6,-6,12,12);c.fillStyle=a.value>1?'#e684ff':'#13bafa';c.fillRect(-4,-4,8,8);c.fillStyle='#dbffff';c.fillRect(-3,-3,4,4);c.restore()}}
 drawField();
 for(let m of mobs)if(m.wind>0){c.save();c.translate(m.x,m.y);c.rotate(m.aim);c.fillStyle='#ff324339';c.fillRect(0,-m.r,m.length,2*m.r);c.fillStyle='#ff564e';c.fillRect(0,-1,m.length,2);c.restore()}
 for(let f of marks){circle(f.x,f.y,f.r,'#ff2b3a36');circle(f.x,f.y,f.r,'#ff4a4b',2);circle(f.x,f.y,f.r*Math.min(1,f.t),'#ffb499',2)}
 for(let m of mobs)if(Math.abs(m.x-camX)<W*.5+72&&Math.abs(m.y-camY)<H*.5+74)drawMob(m);
 for(let a of arrows)drawShot(a);
 for(let f of fxs)if(f.type!=='text')drawEffects(f);
 paintEye();drawPlayer();
 for(let b of bolts){streak(b.x,b.y,b.a,27,5,'#fc1649');circle(b.x,b.y,10,'#ff002b65');circle(b.x,b.y,6.6,'#fa3555');circle(b.x,b.y,3.8,'#fff1c7')}
 for(let f of fxs)if(f.type==='text')drawEffects(f);
 if(chief?.seal)pointTo(chief.seal,'#80ffe1','月印');for(let l of mobs)if(l.lamp)pointTo(l,'#ffe792','魂燈');
 drawObjectives();
 if(temple)pointTo(temple,'#ffe596','神龕');if(chief)pointTo(chief,'#ff6376','首領');
 c.restore();
 let g=c.createRadialGradient(L/2,B/2,B*.24,L/2,B/2,Math.hypot(L,B)*.53);g.addColorStop(0,'#00000000');g.addColorStop(1,hitRed>0?'#ed133595':'#02071795');c.fillStyle=g;c.fillRect(0,0,L,B);
 if(flash>0){c.fillStyle='rgba(185,243,255,'+flash+')';c.fillRect(0,0,L,B)}
 if(joy){circle(joy.x,joy.y,45,'#e1faff54',2);let len=Math.max(1,Math.hypot(joy.a,joy.b)/37);circle(joy.x+joy.a/len,joy.y+joy.b/len,18,'#87eaff90')}
}
function leaves(){
 for(let i=1;i<=38;i++){let x=(i*127.3+real*(i%4+1)*9+19*sin(i+real))%(L+24)-12,y=(i*149+real*(15+i%3*12))%(B+24)-12;
 c.save();c.translate(x,y);c.rotate(real*1.6+i);c.globalAlpha=.42+.36*sin(i+real*1.6);if(i%3){c.fillStyle=i%2?'#ffa6ce':'#ffceeb';c.fillRect(-4,-2,7,3);c.fillRect(-1,-4,2,7)}else{c.fillStyle='#fff6b8';c.fillRect(0,0,2,2)}c.restore()}
}
function frame(now){
 let dt=Math.min(.09,Math.max(0,(now-last)/1000));last=now;real+=dt;
 if(mode==='run'){simulate(dt);hud()}
 if(!cinema?.covering){
  c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,L,B);
  if(p)drawRun();else leaves();
 }
 if(mode==='film')cinema.step(dt);
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
