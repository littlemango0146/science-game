# blender -b --factory-startup --python tools/avatars.py -- avatars
# convert avatars.png -quality 91 avatars.webp
import bpy, math, sys, os, random
from math import sin,cos,pi,sqrt
from mathutils import Vector as V, Matrix as M
from functools import lru_cache
argv=sys.argv[sys.argv.index('--')+1:]
job=argv[0]
tau=2*pi
def rz(a):return M.Rotation(a,3,'Z')
def rx(a):return M.Rotation(a,3,'X')
def ry(a):return M.Rotation(a,3,'Y')
def clamp(x):return max(0,min(1,x))
def mix(a,b,x):return a+(b-a)*x
def smooth(x):
 x=clamp(x);return x*x*(3-2*x)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine='CYCLES';S.cycles.samples=4;S.cycles.use_denoising=False;S.cycles.max_bounces=0
S.cycles.use_adaptive_sampling=False
S.render.film_transparent=True
S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA'
S.render.resolution_percentage=100
S.view_settings.view_transform='Standard'
S.render.fps=24
camD=bpy.data.cameras.new('Orthographic • battlefield')
cam=bpy.data.objects.new('Moon camera',camD);S.collection.objects.link(cam);S.camera=cam
camD.type='ORTHO';camD.clip_end=500
TILT=.34
def camera(size,nx,ny,res):
 global TILT
 cam.rotation_euler=(pi/2-TILT,0,0);cam.location=(0,-85*cos(TILT),85*sin(TILT))
 camD.ortho_scale=size*max(nx,ny)
 S.render.resolution_x=res*nx;S.render.resolution_y=res*ny
 S.render.filepath=os.path.abspath(job+'.png')
camera(6,1,1,512)
mat=bpy.data.materials.new('Moonlit lacquer • hand cut colour');mat.use_nodes=True
nodes=mat.node_tree.nodes;links=mat.node_tree.links;nodes.clear()
out=nodes.new('ShaderNodeOutputMaterial');em=nodes.new('ShaderNodeEmission');att=nodes.new('ShaderNodeVertexColor');att.layer_name='Ink'
att.location=(-470,0);em.location=(-200,0);links.new(att.outputs[0],em.inputs[0]);links.new(em.outputs[0],out.inputs[0])
W='effbff';I='091225';A='19294b';B='365386';C='68b9e8';L='a9eaff';G='ffc366';Y='fff3ac';R='ff253d';D='9f1033';P='ede7ff';H='54efff';K='060920'
@lru_cache(None)
def rgb(h):return tuple((int(h[i:i+2],16)/255.)**2.2 for i in [0,2,4])
def start():
 global verts,faces,cols,rot,org
 verts=[];faces=[];cols=[];rot=M.Identity(3);org=V((0,0,0))
def frame(o=(0,0,0),r=M.Identity(3)):
 global org,rot
 org=V(o);rot=r
def loc(v):return rot@V(v)+org
def face(indices,col):
 faces.append(tuple(indices));cols.append(col)
def poly(pts,col):
 m=len(verts);verts.extend(loc(p) for p in pts);face(range(m,len(verts)),col)
def bands(rows,col,closed=True):
 m=len(verts);n=len(rows[0])
 for row in rows:verts.extend(loc(h) for h in row)
 for j in range(len(rows)-1):
  a=m+j*n
  for i in range(n if closed else n-1):
   b=(i+1)%n;face([a+i,a+b,a+b+n,a+i+n],col[j%len(col)] if isinstance(col,list) else col)
 if closed:
  face(range(m+n-1,m-1,-1),col[0] if isinstance(col,list) else col)
  face(range(len(verts)-n,len(verts)),col[-1] if isinstance(col,list) else col)
def profile(rows,col,n=10):
 bands([[(x+cos(tau*i/n)*w,y+sin(tau*i/n)*d,z) for i in range(n)] for x,y,z,w,d in rows],col)
def orb(o,scale,col,n=10):
 x,y,z=o
 if type(scale) in (float,int):scale=(scale,)*3
 w,d,h=scale
 profile([(x,y,z+h*sin(t),w*cos(t),d*cos(t)) for t in [-1.52,-.96,-.48,0,.48,.96,1.52]],col,n)
def hose(pts,rad,col,n=7,up=(0,1,0)):
 pts=list(map(V,pts));rings=[];axis=V(up)
 for i,p in enumerate(pts):
  v=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
  if abs(v.dot(axis))>.98:axis=V((1,0,0)) if abs(v.x)<.8 else V((0,1,0))
  u=axis.cross(v).normalized();axis=v.cross(u).normalized()
  r=rad[i] if isinstance(rad,list) else rad
  a,b=r if isinstance(r,tuple) else (r,r)
  rings.append([p+u*(a*cos(tau*j/n))+axis*(b*sin(tau*j/n)) for j in range(n)])
 bands(rings,col)
def rod(a,b,w,col,r=None,n=7):hose([a,b],[w,w if r==None else r],col,n)
def ribbon(points,widths,col,axis=(0,0,1)):
 rows=[]
 for i,p in enumerate(points):
  v=V(axis)*widths[i];rows.append([V(p)-v,V(p)+v])
 bands(rows,col,False)
def finish(name,offset=(0,0,0)):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 ob=bpy.data.objects.new(name,mesh);S.collection.objects.link(ob);ob.location=offset;ob.data.materials.append(mat)
 data=mesh.color_attributes.new(name='Ink',type='BYTE_COLOR',domain='CORNER').data
 light=V((-.47,-.47,.76)).normalized();eye=V((0,-cos(TILT),sin(TILT)))
 pixels=[]
 for f,key in zip(mesh.polygons,cols):
  normal=f.normal
  if normal.dot(eye)<0:normal=-normal
  h=key.lstrip('!');a,b,c=rgb(h)
  if not key.startswith('!'):
   d=normal.dot(light);rim=abs(normal.dot(eye))
   s=1.13 if d>.66 else .91 if d>.26 else .65 if d>-.18 else .39 if d>-.51 else .235
   a,b,c=a*s*(.68+.32*s),b*s*(.83+.17*s),c*s+.026*(1-s)
   if rim<.28 and normal.z>-.48:
    t=(.28-rim)*1.58
    a+=t*.34;b+=t*.72;c+=t
  rgba=(min(1,a),min(1,b),min(1,c),1)
  pixels.extend(rgba*f.loop_total)
 data.foreach_set('color',pixels)
 return ob

def portrait(w,u,run,dash):
 # Large lacquered anime eyes and silhouette-specific school club hairstyles.
 hair,light,dark,iris=[('f1e7fc','ffffff','bba8cd','ff8e20'),('106177','52d9df','123151','0dede4'),('643c9e','c98ff5','352455','af54ff')][w]
 origin,orient=org.copy(),rot.copy()
 frame(origin,orient@M.Diagonal(V((1.21,1.21,1.21))))
 orb((0,.086,.102),(.604,.54,.625),hair,16)
 profile([(0,-.339,-.476,.086,.108),(0,-.238,-.369,.32,.282),(0,-.17,-.135,.478,.402),(0,-.11,.217,.512,.438),(0,-.108,.473,.431,.291),(0,-.06,.63,.24,.264)],'!ffe0cd',16)
 for s in (-1,1):
  x=s*.224
  orb((x,-.537,-.099),(.151,.049,.153),'!fffaf3')
  orb((x,-.578,-.089),(.108,.029,.152),'!251830')
  orb((x,-.606,-.108),(.082,.019,.113),'!'+iris)
  orb((x,-.621,-.068),(.051,.013,.087),'!281732')
  orb((x-.036,-.641,-.039),.034,'!ffffff')
  orb((x+.021,-.641,-.176),.015,'!ffffff')
  hose([(s*.072,-.589,-.053),(x,-.601,.061),(s*.356,-.549,.04),(s*.433,-.492,.085)],[.012,.035,.038,.004],'!22162d')
  orb((s*.318,-.489,-.22),(.074,.022,.03),'!ffaeaa')
  for i in range(5):
   a=(s*(.33+.04*i),-.28+.15*i,.42)
   b=V((s*(.484+.027*i),-.27+.15*i,.09))
   d=V((s*(.508+.044*i),-.27+.206*i,-.51-.045*i+.052*sin(i+u)))
   if w==2:d.z-=.36
   hose([a,b,d],[.18,.136,.004],hair if i<3 else dark)
   rod(b+V((0,-.132,0)),d,.031,light,.001)
  for j in range(3):
   a=V((-.07*s,-.228+.082*j,.577))
   b=V((s*(.128+.13*j),-.490+.045*j,.36+.044*j))
   tip=V((s*(.057+j*.19),-.609+.044*j,(-.06,.12,-.04)[j]+.028*sin(u+.9*j)))
   if w==2:tip.z=.09+.028*sin(u+.9*j)
   hose([a,b,tip],[.165,.143,.005],hair)
   hose([a+V((0,-.163,0)),b+V((0,-.145,0)),tip],[.012,.032,.001],light,4)
 rod((-.047,-.536,-.293),(.051,-.536,-.281),.014,'!a54459')
 if w==1:
  for j in range(2):
   x=V((-.501+j*.12,-.489,.186+.17*j))
   poly([x+V((sin(t*pi/5)*(.145 if t%2==0 else .058),0,cos(t*pi/5)*(.145 if t%2==0 else .058))) for t in range(10)],'!ffd65b')
  return
 if w==2:
  pts=[(-.462+.15*cos(i*.55+1.32),-.513,.293+.15*sin(i*.55+1.32)) for i in range(9)]
  hose(pts,[.004,.022,.033,.044,.049,.042,.03,.018,.002],'!ffdb65')
 else:
  for s in (-1,1):
   hose([(-.18,.14,.692),(-.18+s*.238,.15,.78),(-.18+s*.324,.16,.886)],[.06,.143,.019],R)
  orb((-.18,.1,.713),.108,D)
 frame(origin)
 for j in range(9):
  f=(j-4)/4
  b=.71 if w==0 else .14
  flow=run*.35+dash*.56
  tip=(-1.44+f*.23-flow*.5+.126*sin(u+j*.64),.42+.5*f,b-1.6+.21*sin(u+j*.4)+flow)
  hose([(-.14,.36,b),(-.58,.44+.16*f,b+(.15 if not w else -.27)),(-.95,.58+.35*f,b-.37+.25*f),(-1.16,.47+.41*f,b-1+.35*flow+.21*sin(u+f)),tip],[.156,.223,.201,.147,.004],light if j in (1,7) else hair if j%3 else dark,7)

def katana(a,b):
 v=V(b).normalized();o=V(a);n=V((0,1,0)).cross(v).normalized()
 if n.z<0:n=-n
 rod(o-.42*v,o+.21*v,.058,K)
 for i in range(4):rod(o+v*(-.42+.163*i),o+v*(-.37+.163*i),.063,G)
 rod(o+.18*v,o+.29*v,.199,G,.16,10);rod(o+.214*v,o+.245*v,.21,I,.211,10)
 points=[o+v*f+n*(.045*f*f) for f in [.29,.398,1.08,1.85,2.095]]
 hose(points,[(.119,.054),(.109,.041),(.077,.032),(.06,.018),(.002,.002)],['!ff1638','!ff1b26','!ff263e','!ffffff'],4)
 ribbon([p+n*h for p,h in zip(points,[.066,.065,.064,.04,0])],[.028,.03,.031,.023,.003],'!ffffff',n)
def bow(o,anchor,t):
 for s in (-1,1):
  pts=[o+V((x,y,z*s)) for x,y,z in [(0,0,0),(.065,0,.36),(.008,.04,.68),(-.219,.1,.97),(-.12,.13,1.21)]]
  hose(pts,[.055,.084,.093,.069,.004],[G,'f69935',G,Y])
  rod(anchor,pts[-1],.015,'!ffe693')
  hose([pts[1],pts[2]+V((.15,0,-s*.099)),pts[2]+V((.192,0,s*.199))],[.075,.083,.002],G,5)
 if t<.34 or t>.8:
  f=o+V((.55,0,.05));rod(anchor,f,.027,'!56ffee');rod(f,f+V((.21,0,0)),.109,'!ffbf47',.001,4)
def spell(o,t):
 for j in range(3):
  u=t*4.4+j*tau/3;x=o+V((.35*cos(u),.263*sin(u),.23+.085*cos(u)))
  a=V((.121,0,.041*sin(u)));b=V((-.083*sin(u),0,.211))
  poly([x-a-b,x+a-b,x+a+b,x-a+b],'!ffedab')
  rod(x-b*.57,x+b*.6,.042,'!a92038',n=4)
 orb(o+V((0,0,.18)),.165,'!dfa2ff')

def hero(weapon,mode,t):
 global A,B,C,R,D
 A,B,C,R,D=[('221b2c','512337','ffae43','fc1535','8a071e'),('0d3140','097b8e','5beadc','57f7ed','0b988e'),('2c124a','56258d','d29aff','c459ff','6b1ca2')][weapon]
 run=mode=='run';attack=mode=='strike';dash=mode=='dash';ult=mode=='ult'
 u=t*tau;wave=sin(u);gait=wave if run else 0
 slash=sin(pi*t)**1.3 if attack else 0
 swing=(smooth((t-.05)/.49)-smooth((t-.6)/.4)) if attack else 0
 height=1.435+(.105*abs(gait) if run else .036*wave)-.196*dash-.114*slash+.28*ult*sin(t*pi)
 base=V((0,0,height));yaw=.61+.23*run+.53*dash-.2*slash
 R0=rz(yaw);frame(base,R0)
 A='191c40';B='36386a';C='eeedff'
 # Pleated skirt. Cloth follows the stride, with two piped hems.
 for j in range(18):
  rows=[]
  for z,r in [(.09,.357),(-.504,.64),(-.538,.65),(-.588,.664),(-.604,.67)]:
   row=[]
   for k in (0,.72,1):
    a=tau*(j+k)/18;d=r*(.916 if k==1 else 1)
    row.append((d*cos(a),d*.89*sin(a)-z*.22*run,z+.105*gait*cos(a)*z))
   rows.append(row)
  bands(rows,[B if j%2 else A,C,A,C],False)
 for s in (-1,1):
  a=gait*s if not dash else s*.95
  hip=V((s*.193,0,.03));foot=V((s*(.355+slash*.16),a*.689+s*.095+(dash*.35),-height+.119+.46*run*max(0,s*cos(u))+.21*dash+.26*ult*sin(t*pi)))
  knee=hip.lerp(foot,.54)+V((s*.069,-.183-.163*abs(a),.045))
  hose([hip,knee,foot],[.149,.114,.088],'242142',8)
  rod(knee,foot,.12,'252446',.084)
  rod(knee,knee.lerp(foot,.069),.127,W,.12)
  orb(foot+V((0,-.081,0)),(.136,.225,.121),'431f32')
  rod(foot+V((-.104,-.185,.046)),foot+V((.097,-.185,.046)),.028,'976053')
 lean=-.19*run-.52*dash-.21*slash
 yaw2=yaw+(.12*sin(u) if run else 0)+(.32-1.08*swing if attack else 0)
 O=rz(yaw2)@rx(-lean)
 frame(base,O)
 profile([(0,0,-.04,.38,.32),(0,0,.13,.342,.274),(0,0,.58,.458,.304),(0,0,.743,.422,.283)],A,12)
 poly([(-.312,-.32,.759),(.312,-.32,.759),(0,-.364,.326)],'!f2ebff')
 for s in (-1,1):
  rod((s*.421,-.26,.715),(s*.028,-.391,.321),.104,B)
  for j in range(2):
   rod((s*(.415-.074*j),-.361,.708),(s*(.046-.064*j),-.493,.323),.017,'!ffffff')
  hose([(0,-.475,.34),(s*.162,-.491,.404),(s*.26,-.471,.427)],[.054,.129,.087],R)
  hose([(0,-.46,.335),(s*.1,-.482,.143),(s*.18,-.455,.026)],[.045,.079,.047],R)
 orb((0,-.53,.348),.081,'!'+R)
 neck=loc((0,0,.808))
 # world-space weapon poses
 near=V((-.408,-.51,1.38));far=V((.598,-.042,1.39))
 v=V((1,-.225,.25+.14*sin(u)))
 if weapon==0:
  near+=V((.56,-.11,.06));far=near+V((.21,.115,.033))
  if attack:
   aa=1.17-2.06*swing+.31*sin(pi*t)
   if t>.68:aa=-.89+1.14*smooth((t-.68)/.32)
   v=V((cos(aa),-.45*sin(pi*t)-.19,sin(aa)))
   near+=V((.56*slash+.19*(1-swing),-.14*slash,.34*sin(u)));far=near+v*.211
  if run or dash:
   near=V((-.25,-.53,1.214));v=V((-1,.08,.28 if dash else .482))
   far=V((.66,-.156,1.35+.276*gait))
  if ult:
   near=V((.28,-.6,1.18+.65*sin(pi*t)));v=V((cos(t*tau+.3),-.55,sin(t*tau+.3)));far=near+.19*v
 elif weapon==1:
  draw=1-smooth(t/.4) if attack else .29
  far=V((.949,-.281,1.782+.12*sin(u)))
  near=V((.034-.37*draw,-.569,far.z-.159))
 else:
  near=V((-.427,-.629,1.11+.42*slash));far=V((.782+.26*slash,-.281,1.596+.4*slash+.056*wave))
 for i,s in enumerate((-1,1)):
  frame(base,O)
  shoulder=loc((s*.491,0,.581))
  orb((s*.455,0,.566),(.162,.221,.199),B)
  frame()
  hand=[near,far][i];elbow=shoulder.lerp(hand,.52)+V((s*.17,-.135,-.19-.11*sin(u)*run*s))
  hose([shoulder,elbow,elbow.lerp(hand,.66),elbow.lerp(hand,.84),hand],[.173,.159,.146,.119,.082],[A,B,W,A],9)
  orb(hand,(.111,.108,.103),'!ffe1cd')
 # wind trailing ribbons
 for i in range(2 if weapon==0 else 0):
  rows=[];phase=tau*t+i*.72
  for j in range(21):
   f=j/20;x=-f*(2.18+.462*run+.4*dash-.365*i)
   y=.26+.36*f+.108*sin(f*6+phase)
   z=.15*f+.255*sin(f*6.8-phase)*sqrt(f)+(.408 if i==0 else -.487)*f+.281*dash*f
   w=(.14-.048*i)*(1-.91*f**5);twist=.78*cos(f*8-phase)
   o=neck+V((x,y,z));n=V((.1,twist,1)).normalized()
   rows.append([o-w*n,o+V((0,-.083,0)),o+w*n])
  bands(rows,[R,D] if i==0 else D,False)
  ribbon([r[2] for r in rows],[.018]*len(rows),'!'+C)
 frame(neck+V((.046+.112*run+.28*dash,-.08,.599-.061*run-.278*dash)),rz(.31+.30*run+.39*dash-.12*slash)@rx(-.25+.095*run+.188*dash)@ry(.068*sin(u)+.059*slash))
 portrait(weapon,u,run,dash)
 frame()
 if weapon==0:katana(near,v)
 elif weapon==1:bow(far,near,t if attack else .12)
 else:spell(far,t)
def single():
 start();hero(0,'idle',.13);finish('Fox • test',(0,0,-1.685))
 camera(5.5,1,1,640);S.cycles.samples=6;bpy.ops.render.render(write_still=True)
if job=='test':single()
def grid(size,nx,ny,res,fn):
 camera(size,nx,ny,res)
 for y in range(ny):
  for x in range(nx):
   start()
   name,z=fn(y,x/nx)
   offset=(size*(x-(nx-1)/2),size*((ny-1)/2-y)*sin(TILT),size*((ny-1)/2-y)*cos(TILT)-z)
   finish(name+' %02d'%(x+1),offset)
 S.cycles.samples=6
 bpy.ops.render.render(write_still=True)
def mainpose(r,t):
 mode=['idle','run','strike','dash','ult'][r//3 if r<9 else 3 if r<12 else 4]
 weapon=r%3
 hero(weapon,mode,t)
 return mode+str(weapon),1.89
if job=='avatars':grid(6.14,12,15,184,mainpose)
