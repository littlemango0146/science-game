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
 # Deliberately low-poly faces with flat-painted eyes, swept bangs, ribbons and weighted hair tips.
 hair,light,dark,trim=[('e8ebfa','ffffff','9098bc','ff2640'),('086c7c','47ebdb','102940','23eddc'),('442464','b982ed','211436','df68ff')][w]
 skin='ffd2ae' if w!=1 else 'ffe0bf'
 origin,orient=org.copy(),rot.copy()
 orb((0,.09,.13),(.595,.534,.606),hair,14)
 profile([(0,-.335,-.48,.06,.113),(0,-.246,-.34,.306,.292),(0,-.17,-.135,.478,.402),(0,-.123,.217,.512,.438),(0,-.108,.473,.431,.291),(0,-.06,.63,.24,.264)],skin,14)
 for s in (-1,1):
  def side(pts,c):poly([(s*x,y,z) for x,y,z in pts],c)
  orb((s*.48,-.103,-.074),(.105,.114,.163),skin)
  side([(.062,-.601,-.053),(.288,-.552,-.117),(.424,-.442,.052),(.269,-.567,.009)],'!351727')
  side([(.101,-.606,-.07),(.281,-.567,-.142),(.365,-.51,-.034)],'!fff5ed')
  orb((s*.223,-.588,-.075),(.076,.03,.078 if w==1 else .059),'!'+trim)
  orb((s*.218,-.614,-.059),(.036,.012,.05),I)
  orb((s*.239,-.63,-.044),.019,'!fffbe4')
  hose([(s*.067,-.595,-.002),(s*.232,-.572,.083),(s*.384,-.473,.106)],[.016,.031,.009],dark,5)
  rod((s*.525,-.15,-.103),(s*.55,-.176,-.352),.019,G)
  orb((s*.55,-.18,-.34),.054,'!'+trim)
  # Locks at cheek and behind ear
  for i in range(4):
   a=V((s*(.312+.04*i),-.295+.17*i,.39))
   b=V((s*(.496+.03*i),-.293+.153*i,.024))
   d=V((s*(.537+.057*i),-.241+.235*i,-(.514+.107*i if w else .378+.05*i)+.1*sin(i+u)))
   hose([a,b,d],[.19,.112,.005],hair if i%2 else dark)
   rod(b+V((0,-.109,0)),d,.031,light,.002)
  for j in range(3):
   a=V((-.07*s,-.228+.082*j,.577))
   b=V((s*(.128+.13*j),-.490+.045*j,.36+.044*j))
   tip=V((s*(.086+j*.187),-.598+.079*j,(.06 if w==1 else -.012)+j*.036+.032*sin(u+.9*j)))
   if w==2 and s<0:tip.x+=.23;tip.z-=.154
   hose([a,b,tip],[.165,.143,.002],hair if j!=2 else dark)
   hose([a+V((0,-.163,0)),b+V((0,-.141,0)),tip],[.012,.03,.001],light,4)
  for j in range(3):
   hose([(0,0,.49),(s*(.31+.087*j),.07,.59-.138*j),(s*(.59+.049*j),.42,.65-.148*j),(s*(.712+j*.04),.727,.45-.143*j+.065*sin(u+j))],[.211,.169,.108,.004],hair if j%2==0 else light)
 rod((-.084,-.56,-.27),(.076,-.56,-.268),.012,'!933637')
 # Crowns and ponytails, bending with the running cycle.
 frame(origin)
 if w==2:
  for i in range(-2,3):
   hose([(.09,.01,.46),(.12+i*.149,0,.74),(.07+i*.234,.2,1.116-.105*abs(i))],[.087,.078,.002],G,5)
  orb((.106,-.13,.683),.143,G);orb((.106,-.245,.694),.103,'!4dffe0')
 for j in range(8):
  f=(j-3.5)/3.5;z=.48 if w!=2 else .12
  d=-1.52-.26*run-.32*dash+.25*f
  end=(d+.2*sin(u+j*.64),.314+.42*f,z-(1.14 if w!=2 else 1.65)+.39*f+.21*sin(u+j*.4)+.43*run+.43*dash)
  hose([(-.22,.25,z),(-.58,.312+.118*f,z+(.307 if w!=2 else -.186)),(-1.07,.26+.32*f,z-.14+.21*f),(-1.32,.37+.24*f,z-.688+.35*f+.16*sin(u+f)+.358*run),end],[.108,.165,.143,.12,.005],light if j in (1,5,7) else hair if j%3 else dark,6)
 orb((-.417,.256,z+.148),(.146,.239,.23),G)
 # Small tilted porcelain festival mask.
 frame(origin+V((-.393,-.282,.375)),rz(-.46)@ry(-.61))
 profile([(0,-.217,-.441,.061,.08),(0,-.127,-.11,.315,.211),(0,-.066,.15,.384,.243),(0,0,.335,.207,.168)],W,10)
 for s in (-1,1):
  hose([(s*.21,.014,.194),(s*.293,.05,.402),(s*.354,.092,.657)],[.167,.098,.003],W)
  poly([(s*.15,-.141,.288),(s*.327,-.121,.254),(s*.343,-.052,.517)],'!e32142')
  poly([(s*.033,-.353,-.082),(s*.204,-.312,-.11),(s*.311,-.253,.055)],'!1a0c1e')
  hose([(s*.029,-.355,-.03),(s*.178,-.321,.05),(s*.337,-.234,.194)],[.019,.032,.006],'!e02034',5)
  rod((s*.113,-.34,-.177),(s*.225,-.286,-.133),.026,R,.008)
 orb((0,-.332,-.298),.043,I)
 orb((0,-.332,.138),(.052,.031,.103),R)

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
 if weapon==2:
  for j in range(9):
   t0=j*tau/9
   low=(1.03*cos(t0)+.084*sin(u),1.01*sin(t0)+.283,-.966+.168*cos(u+j))
   hose([(.25*cos(t0),.26*sin(t0),.42),(.54*cos(t0),.48*sin(t0),-.26),low],[.18,.228,.088],A if j%2 else B)
   rod(low,(low[0],low[1],low[2]+.086),.117,G)
 for s in (-1,1):
  a=gait*s if not dash else s*.95
  hip=V((s*.193,0,.03));foot=V((s*(.355+slash*.16),a*.689+s*.095+(dash*.35),-height+.119+.46*run*max(0,s*cos(u))+.21*dash+.26*ult*sin(t*pi)))
  knee=hip.lerp(foot,.54)+V((s*.069,-.183-.163*abs(a),.045))
  hose([hip,knee,foot],[.24,.194,.11],A,8);orb(knee,(.192,.191,.164),B)
  rod(knee,foot,.162,I,.111)
  for j in range(3):rod(knee.lerp(foot,.18+.21*j),knee.lerp(foot,.3+.21*j),.161-j*.012,G if j==0 else C,.15-j*.012)
  orb(foot+V((0,-.076,0)),(.149,.244,.124),I)
  orb(foot+V((0,-.161,.04)),(.144,.165,.099),B)
  # split armoured hakama
  low=V((s*.374,.194+a*.239,-.527+.127*abs(a)))
  profile([(*low,.34,.525),(s*.302,.104,-.282,.286,.442),(s*.154,0,.073,.261,.275)],[A,I],9)
  for j in range(3):
   off=V((s*(.29+j*.065),a*.049*j,.013-.145*j))
   profile([(*off,.254,.344),(*(off+V((-.04*s,0,.16))),.227,.296)],[B,A,B][j],8)
   rod(off+V((-.134,-.295,0)),off+V((.129,-.295,0)),.019,G if j==2 else C)
 lean=-.19*run-.52*dash-.21*slash
 yaw2=yaw+(.12*sin(u) if run else 0)+(.32-1.08*swing if attack else 0)
 O=rz(yaw2)@rx(-lean)
 frame(base,O)
 profile([(0,0,-.11,.332,.27),(0,0,.116,.346,.258),(0,0,.62,.56,.303),(0,0,.83,.432,.32)],I,12)
 for j in range(4):
  z=.13+j*.121;profile([(0,-.032,z,.402+j*.036,.279+j*.017),(0,-.032,z+.114,.385+j*.035,.269+j*.01)],A if j%2 else B,10)
 for s in (-1,1):
  rod((s*.412,-.244,.695),(s*.046,-.37,.136),.062,I)
  rod((s*.4,-.285,.695),(s*.036,-.411,.136),.023,G)
 profile([(0,0,-.065,.436,.33),(0,0,.126,.405,.326)],D,12)
 rod((0,-.351,.024),(0,-.45,.024),.148,G,.12,6);orb((0,-.45,.024),.074,R)
 for s in (-1,1):
  hose([(0,-.31,.026),(s*.121,-.372,-.253),(s*.174,-.372+a*.122,-.489)],[(.08,.04),(.092,.04),(.04,.023)],R)
 neck=loc((0,0,.794))
 for i in range(3):orb((0,-.033,.704+i*.085),(.48+i*.043,.394+i*.034,.134),[D,R,'fb1a33'][i])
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
  for j in range(3):
   profile([(s*(.544+.037*j),0,.498-.103*j,.261,.348),(s*(.493+.033*j),0,.647-.105*j,.244,.321)],[B,A,B][j],8)
   rod((s*(.327+.037*j),-.281,.529-.105*j),(s*(.713+.047*j),-.255,.51-.105*j),.027,G if j==0 else C)
  if weapon==1:
   for j in range(6):
    hose([(s*.31,.11,.73),(s*.604,-.27+.101*j,.602),(s*(.801+.051*j),-.37+.159*j,.294-.087*j+.05*wave)],[.133,.118,.008],W if j%2 else 'b8e7d8')
  if weapon==2:
   hose([(s*.42,.01,.62),(s*.69,.04,.293),(s*.849,.087,-.412+.13*wave)],[.233,.312,.27],B)
  frame()
  hand=[near,far][i];elbow=shoulder.lerp(hand,.52)+V((s*.17,-.135,-.19-.11*sin(u)*run*s))
  rod(shoulder,elbow,.19,I,.175);rod(elbow,hand,.174,A,.126)
  rod(elbow.lerp(hand,.175),elbow.lerp(hand,.75),.18,B,.14)
  rod(elbow.lerp(hand,.769),elbow.lerp(hand,.927),.145,G,.132)
  orb(hand,(.144,.136,.146),I)
  rod(hand+V((0,-.084,-.041)),hand+V((0,-.104,.057)),.101,B)
 # wind trailing ribbons
 for i in range(2):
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
 frame(neck+V((.046+.112*run+.28*dash,-.08,.496-.061*run-.278*dash)),rz(.46+.35*run+.47*dash-.12*slash)@rx(-.105+.163*run+.248*dash)@ry(.068*sin(u)+.059*slash))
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
 return mode+str(weapon),1.829
if job=='avatars':grid(6.14,12,15,184,mainpose)
