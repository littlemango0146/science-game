# blender -b --factory-startup --python tools/yokai.py -- foes
# convert foes.png -quality 91 foes.webp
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
def beast(k,t):
 u=t*tau;g=sin(u);oracle=k in (2,6);boss=k>4;bat=k==1;wolf=k==4;giant=k in (3,5,7)
 paint=[('203657','9fcae1','ff3253'),('60275f','d0274a','ff8c56'),('452662','a660e5','ff80ef'),('533042','ed4b32','ffc24b'),('8d1635','fb6930','ffe28a'),('602034','ff4426','ffc968'),('473282','af6bfc','5dfff5'),('391e4d','fe3176','ffd559')][k]
 base,col,shine=paint;fire='!'+shine
 root=V((0,0,(1.28+.112*g if oracle or bat else .96+.096*abs(g))))
 turn=rz(.46 if not boss else .26)
 if k==7 or k==6:
  frame(root+V((0,.63,.74)))
  # broken celestial halo
  for i in range(12):
   a=i*tau/12+t*tau/12
   pts=[(1.42*cos(a+j*.093),0,1.42*sin(a+j*.093)) for j in range(6)]
   hose(pts,.026,fire,5);rod((1.38*cos(a),0,1.38*sin(a)),(1.69*cos(a),0,1.69*sin(a)),.103,G if k==7 else L,.005,4)
 if bat:
  frame(root,turn)
  for h in [-1,1]:
   w=V((h*.35,0,.24));mid=V((h*1.1,.13,.53+.54*g));tip=V((h*1.98,.44,.28+1.23*g))
   hose([w,mid,tip],[.116,.124,.002],col)
   for j in range(3):
    q=w.lerp(tip,j/3)+V((0,.13,-.763*sin((j+1)*pi/4)))
    end=w.lerp(tip,(j+1)/3)+V((0,.13,-.763*sin((j+2)*pi/4)))
    poly([mid,q,q.lerp(end,.53)+V((0,0,.21)),end],D if j%2 else col)
    rod(mid,q,.07,base,.01)
   rod(w,q,.09,base,.01)
  orb((0,.073,-.073),(.46,.45,.61),base)
 else:
  frame(root,turn)
  scale=1.33 if giant else .85
  if not oracle:
   for s in (-1,1):
    foot=V((s*.371,g*s*.368,.195-root.z+.216*max(0,s*cos(u))))
    knee=foot+V((0,-.116,.322));hip=V((s*.231,0,0))
    rod(hip,knee,.261,base,.188);rod(knee,foot,.196,A,.144);orb(foot,(.22,.294,.155),I)
    rod(knee,knee.lerp(foot,.39),.204,col,.193)
  else:
   for j in range(9):
    a=j*tau/9
    hose([(0,0,.15),(.48*sin(a),.48*cos(a),-.295),(.823*sin(a+.2*g),.823*cos(a+.2*g),-.84+.174*sin(u+j))],[.239,.248,.007],base if j%2 else col)
  profile([(0,0,-.246,.58*scale,.416),(0,0,.109,.398*scale,.345),(0,0,.644,.661*scale,.484),(0,0,.736,.428*scale,.358)], [base,I,base],10)
  profile([(0,0,-.09,.51*scale,.427),(0,0,.051,.502*scale,.39)],G if boss else col,10)
  orb((0,-.432,.294),(.15,.128,.213),fire)
  for s in [-1,1]:
   shoulder=V((s*.55*scale,0,.54));elbow=shoulder+V((s*.16,-.18,-.286))
   hand=elbow+V((s*.09,-.29+g*s*.21,(-.27+.143*s*cos(u)) if not oracle else .246+g*.14))
   hose([shoulder,elbow,hand],[.221*scale,.19*scale,.137*scale],base)
   orb(shoulder,(.327*scale,.36,.304),col if giant else base)
   orb(hand,.185*scale,G if k==5 else col)
   if giant:
    rod(shoulder,shoulder+V((s*.445,.01,.402)),.18,G,.002,5)
    rod(elbow,hand,.293,I,.186)
    rod(elbow,elbow.lerp(hand,.222),.301,G,.263)
   if wolf or k==7:
    for j in range(3):
     o=hand+V((.097*(j-1),0,0))
     rod(o,o+V((s*.153,-.36,-.321)),.076,Y,.001,4)
   if k==5 and s==-1:
    q=hand+V((-.51,0,1.15))
    rod(hand,q,.079,G);rod(q,q+V((-.21,0,.55)),.23,I,.147)
    for j in range(5):rod(q+V((-.12,.0,.22)),q+V((.49*cos(tau*j/5)-.12,.41*sin(tau*j/5),.19)),.147,G,.003)
   if k==6:
    orb(hand+V((0,0,.41)),.18,'!ff56b4')
   if (k==2 or k==0) and s==1:
    rod(hand+V((0,0,-.365)),hand+V((.168,0,1.39)),.042,G)
    if k==2:orb(hand+V((.156,0,1.41)),.203,fire)
    else:rod(hand,hand+V((.228,-.29,.922)),.114,L,.002,4)
 frame(root+V((0,-.212,.0 if bat else 1.117)),turn@rx(.08-.066*g))
 if wolf:
  orb((0,.054,.03),(.674,.583,.626),D)
  for i in range(8):
   a=i*pi/4;rod((0,0,0),(.851*cos(a),.21,1.02*sin(a)),.334,col,.006,5)
  orb((0,-.634,-.185),(.317,.375,.235),A)
  orb((0,-.97,-.171),(.196,.118,.139),I)
 if oracle:
  orb((0,.076,0),(.674,.614,.752),base)
  if k==2:
   rod((0,0,.192),(0,0,.938),1.27,col,.044,12)
   rod((0,0,.158),(0,0,.252),1.34,base,1.22,12)
   rod((0,0,.417),(0,0,.5),.897,G,.764,12)
  else:
   for s in [-1,1]:
    hose([(s*.36,.116,.26),(s*.598,.3,-.338),(s*.896,.22,-.92),(s*1.32,.22,-1.34+.14*g)],[.368,.289,.227,.006],'c490ff',7)
    for a in range(3):rod((s*.193,0,.224),(s*(.124+a*.356),0,1.033-.18*a),.174,G,.002,5)
 else:
  orb((0,.06,.02),(.643,.56,.58),col if giant or wolf else base)
  if k==0:orb((0,-.025,.066),(.664,.593,.57),'b5d6e5')
  if k==7:
   for j in range(9):
    a=tau*j/9+u*.06
    hose([(0,0,.012),(.616*cos(a),.22,.56*sin(a)),(1.085*cos(a),.53,.968*sin(a))],[.348,.297,.009],W)
 orb((0,-.472,-.042),(.567,.231,.371),I if k!=6 else P)
 for s in [-1,1]:
  if not oracle:
   if k==0:rod((s*.42,0,.358),(s*.647,.126,.759),.146,base,.002)
   else:hose([(s*.34,0,.261),(s*.679,.067,.623),(s*(1.025 if giant else .795),.123,1.044 if giant else .868)],[.22,.151,.002],G if giant else col)
  poly([(s*.044,-.731,-.099),(s*.356,-.696,-.141),(s*.535,-.663,.164)],fire if k!=6 else '!b11972')
  if not oracle:
   rod((s*.32,-.562,-.235),(s*.241,-.771,-.466),.122,W,.003,5)
  if giant or k==6:
   hose([(0,-.621,.135),(s*.398,-.623,.246),(s*.845,-.407,.534)],[.091,.103,.015],G if boss else R,5)
 if boss:orb((0,-.694,.205),(.094,.075,.165),fire)
 if k==0:
  for j in range(-1,2):rod((j*.136,-.623,-.245),(j*.132,-.656,-.427),.067,W,.05)
 return 'Yokai '+str(k),1.29 if k!=1 else 1.38

def forge(k,t):
 u=tau*t;g=sin(u)
 if k<8:
  name,z=beast(k,t)
  if k>=5:return name,z
  root=V((0,0,(1.28+.112*g if k in (1,2) else .96+.096*abs(g))))
  frame(root,rz(.46))
  for s in (-1,1):
   if k==0:
    # Foot soldier: triangular indigo jingasa with bright red cord
    rod((0,-.17,1.38),(0,-.11,1.97),.95,A,.05,12)
    rod((0,-.17,1.38),(0,-.17,1.44),.969,'88b9d1',.88,12)
    rod((0,-.16,1.57),(0,-.16,1.65),.705,R,.59,12)
    hose([(s*.27,.1,.79),(s*.69,.36,.83),(s*.86,.8,.58+.15*g)],[.12,.1,.006],R)
   if k==1:
    orb((0,-.66,.08),(.24,.17,.285),'!ff5052')
    orb((0,-.82,.09),(.069,.048,.193),'!fff9b8')
    hose([(s*.26,.13,.22),(s*.56,.23,.62),(s*.86,.5,1.17)],[.31,.24,.01],'c43a70',5)
    rod((s*.37,-.42,-.22),(s*.32,-.44,-.7),.136,Y,.01)
   if k==2:
    # Swinging red spirit lanterns on hat brim
    x=s*1.14+.15*g
    rod((s*1.17,-.37,1.28),(x,-.45,.78),.035,G)
    orb((x,-.45,.61),(.17,.18,.27),'!ff5963')
    for h in (.4,.81):rod((x,-.45,h),(x,-.45,h+.068),.15,G)
    rod((x,-.45,.4),(x,-.48,.14),.07,R,.027)
   if k==3:
    for j in range(3):
     q=.78-j*.236
     rod((s*.94,-.09,q),(s*1.1,-.12,q-.19),.442,'df3920',.5,8)
     rod((s*1.1,-.12,q-.19),(s*1.11,-.13,q-.24),.517,G,.5,8)
    rod((0,-.21,1.32),(0,-.21,1.99),.886,'532234',.23,10)
    hose([(0,-.89,1.47),(s*.65,-.79,1.75),(s*1.33,-.46,2.38)],[.16,.19,.01],G)
   if k==4:
    for j in range(3):
     hose([(s*.36,.02,1.31-.23*j),(s*.75,.01,1.08-.23*j),(s*(1.12-.07*j),.51,.83-.25*j+.17*g)],[.24,.21,.01],['ff6327','ffd68e'])
    hose([(0,.2,0),(s*.65,.8,.05),(s*1.07,1.07,.42),(s*1.23,1.16,.95+.36*g)],[.19,.28,.21,.016],['bb1131','f44a1c','ffcb64'])
  return name,z+.17
 if k==8:
  # Kiln ogre: a mobile coal brazier, ceramic scales and bending tongues of flame
  frame((0,0,1.02+.14*abs(g)),rz(.35+.12*g))
  for s in (-1,1):
   orb((s*.42,-.09+.3*s*g,-.65+.19*s*cos(u)),(.27,.39,.24),'541c2c')
   hose([(s*.59,0,0),(s*.96,-.24,.17+s*.26*g),(s*1.14,-.38,.36+s*.35*g)],[.198,.19,.29],'cd3022')
   orb((s*1.14,-.42,.39+s*.35*g),.28,'ffb226')
  orb((0,0,.19),(.95,.83,.88),'eb3a1c',12)
  for j in range(7):
   a=tau*j/7
   x,y=.64*cos(a),.58*sin(a)
   hose([(x,y,.69),(x*1.2,y,.99),(x*1.41+.19*sin(u+j),y,1.33+.18*cos(u+j)),(x*1.3-.18*sin(u+j),y,1.69+.26*cos(u+j))],[.3,.28,.17,.005],['!ff4913','!ff9e14','!ffed6a'])
  hose([(0,0,.8),(.23*sin(u),0,1.53),(-.24*cos(u),0,2.24+.17*g)],[.59,.34,.005],['!ffda32','!fffdb7'])
  for h,r,col in [(-.39,.79,I),(-.3,.87,G),(.78,.89,I),(.88,.96,G)]:
   rod((0,0,h),(0,0,h+.1),r,col,r,12)
  orb((0,-.52,.23),(.85,.38,.55),'421428')
  for s in (-1,1):
   poly([(s*.07,-.94,.27),(s*.5,-.87,.19),(s*.72,-.74,.65)],'!fff58c')
   rod((s*.31,-.85,-.16),(s*.38,-.94,.05),.09,Y,.01)
   hose([(s*.64,-.37,.57),(s*.99,-.35,.96),(s*1.04,-.29,1.4)],[.206,.14,.012],['641937',G])
  return 'Kiln ogre',1.55
 # Barrier priest: rotating six-sided scripture wheel and suspended paper talismans
 frame((0,0,1.65+.155*g),rz(.18))
 for j in range(6):
  a=tau*j/6+u/6
  def wheel(b,r):return (r*cos(b),.57,r*sin(b))
  rod(wheel(a,1.74),wheel(a+tau/6,1.74),.063,'!c075ff')
  orb(wheel(a,1.74),.14,G)
  rod(wheel(a,1.73),wheel(a,2.02),.154,'!ff9cff',.002,4)
  x=1.48*cos(a);z=1.49*sin(a)
  if abs(x)>.68:
   poly([(x-.14,-.35,z+.33),(x+.14,-.35,z+.33),(x+.14,-.38,z-.33),(x-.14,-.38,z-.33)],'!ffe9bf')
   rod((x,-.4,z+.18),(x,-.4,z-.13),.06,'!ac2277')
 profile([(0,0,-1.23,1.08,.64),(0,0,-.36,.41,.42),(0,0,.08,.82,.53),(0,0,.51,.28,.28)],['7421ca','351268','db9bff'])
 for s in (-1,1):
  hose([(s*.4,.04,.05),(s*.75,-.18,-.21),(s*.99,-.31,.17+.16*g)],[.26,.31,.43],'9a5ef8')
  orb((s*.97,-.31,.35+.16*g),.16,'!65fff1')
  hose([(0,-.4,.11),(s*.27,-.53,-.44),(s*.81,-.55,-1.23)],[.059,.063,.094],G)
 orb((0,0,.58),(.69,.66,.82),'34104f')
 profile([(0,-.54,-.05,.08,.06),(0,-.45,.46,.54,.34),(0,-.39,.95,.56,.27),(0,-.32,1.24,.12,.19)],['e6d3ff',W,G])
 for s in (-1,1):
  poly([(s*.052,-.843,.39),(s*.37,-.76,.46),(s*.51,-.71,.76)],'!36135e')
  hose([(0,-.64,1.02),(s*.53,-.5,1.2),(s*.85,-.4,1.64)],[.069,.15,.01],G)
 orb((0,-.74,.88),(.108,.09,.19),'!f83384')
 return 'Mirror priest',1.57
grid(4.85,10,10,152,forge)
