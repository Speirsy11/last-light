"""Run with the Blender bpy Python module. Creates editable game assets and indexed buffers."""
import bpy, bmesh, random, math, base64, struct, json
from math import pi,sin,cos,sqrt,exp
from mathutils import Vector as Vec, noise
from pathlib import Path
root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
random.seed(41)
R=random.random
T=2*pi
def scale(c,k):return tuple(x*k for x in c)
def mix(a,b,k):return tuple(x+(y-x)*k for x,y in zip(a,b))
def norm(v):return Vec(v).normalized()
def signedpow(v,k):return math.copysign(abs(v)**k,v)
assets={}
materials={}
for i,name in [(1,'Stratified stone'),(4,'Pigment'),(5,'Glacier'),(6,'Photophores'),(7,'Foliage'),(8,'Floating stone'),(9,'Velvet')]:
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    a=nodes.new('ShaderNodeVertexColor');a.layer_name='Pigment';a.location=(-320,120)
    principled=nodes.get('Principled BSDF')
    m.node_tree.links.new(a.outputs['Color'],principled.inputs['Base Color'])
    if i==6:
        m.node_tree.links.new(a.outputs['Color'],principled.inputs['Emission Color'])
        principled.inputs['Emission Strength'].default_value=2.5
    materials[i]=m
class Model:
    def __init__(self):
        self.v=[];self.f=[];self.c=[];self.m=[]
    def point(self,p,c,m):
        x,y,z=p
        self.v.append((x,-z,y));self.c.append(c);self.m.append(m)
        return len(self.v)-1
    def patch(self,rows,cols,fn,mat=4,loop=True):
        prev=None
        for j in range(rows+1):
            cur=[]
            for i in range(cols+(not loop)):
                p,c=fn(j/rows,i/cols)
                cur.append(self.point(p,c,mat))
            if prev:
                for i in range(cols):
                    k=(i+1)%len(cur)
                    self.f.append((prev[i],prev[k],cur[k],cur[i]))
            prev=cur
    def ell(self,p,r,c,m=4,n=10):
        def fn(t,u):
            a,b=u*T,pi*(.002+.996*t)
            return (p[0]+r[0]*cos(a)*sin(b),p[1]+r[1]*cos(b),p[2]+r[2]*sin(a)*sin(b)),c
        self.patch(n//2,n,fn,m)
    def tube(self,path,r,c,m=4,n=6):
        points=list(map(Vec,path))
        axis=Vec((0,0,1))
        for j,p in enumerate(points):
            tangent=(points[min(len(points)-1,j+1)]-points[max(0,j-1)]).normalized()
            if abs(axis.dot(tangent))>.96:axis=Vec((1,0,0))
            u=axis.cross(tangent).normalized();axis=tangent.cross(u).normalized()
            radius=r[j] if isinstance(r,list) else r
            row=[self.point(p+radius*(cos(i*T/n)*u+sin(i*T/n)*axis),c,m) for i in range(n)]
            if j:
                for i in range(n):self.f.append((prev[i-1],prev[i],row[i],row[i-1]))
            prev=row
    def finish(self,key,loc):
        mesh=bpy.data.meshes.new(key);mesh.from_pydata(self.v,[],self.f);mesh.update()
        obj=bpy.data.objects.new(key,mesh);bpy.context.collection.objects.link(obj);obj.location=loc
        for m in materials.values():mesh.materials.append(m)
        colors=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        attr=mesh.attributes.new(name='Surface',type='INT',domain='POINT')
        colors=mesh.color_attributes['Pigment']
        for i,c in enumerate(self.c):
            colors.data[i].color=(*c,1)
            attr.data[i].value=self.m[i]
        for p in mesh.polygons:
            p.material_index=list(materials).index(self.m[p.vertices[0]])
            p.use_smooth=True
        bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
        mesh.update();mesh.calc_loop_triangles()
        colors=mesh.color_attributes['Pigment'];attr=mesh.attributes['Surface']
        verts=bytearray();indices=bytearray()
        assert len(mesh.vertices)<65536
        for v in mesh.vertices:
            x,z,y=v.co;nx,nz,ny=v.normal
            verts.extend(struct.pack('<3h3b4B',*[round(f*4096) for f in (x,y,-z)],*[round(f*127) for f in (nx,ny,-nz)],*[round(255*sqrt(min(1,max(0,f)))) for f in colors.data[v.index].color[:3]],attr.data[v.index].value))
        for tri in mesh.loop_triangles:indices.extend(struct.pack('<3H',*tri.vertices))
        assets[key]=[base64.b64encode(x).decode() for x in [verts,indices]]
        print(key,len(mesh.vertices),len(mesh.loop_triangles))
def stone(index,subdiv):
    obj=Model()
    bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=subdiv,radius=1)
    bm.verts.ensure_lookup_table();bm.verts.index_update()
    for v in bm.verts:
        x,y,z=v.co
        seed=12.85*index
        def nz(a,b,c):return noise.noise(Vec((a+seed,b+17,c-21)),noise_basis='PERLIN_NEW')
        # Wind erosion, planar fractures and horizontal bedding.
        strength=[.72,.55,.84,.59,.69,.79][index]
        X,Y,Z=[signedpow(q,strength) for q in (x,y,z)]
        ridge=.5+.5*nz(1.5*x,1.4*y,z)
        d=1+.37*(ridge-.5)+.11*nz(4*x,4*y,4*z)+.055*nz(8*x,8*y,8*z)
        strata=Y+.17*x+.12*z+.08*nz(x,3*y,z)
        seam=abs(sin(6.5*strata+seed))
        d-=.077*exp(-seam*7)
        X,Z=X*d,Z*d
        X=min(X,.92-.38*Y+.11*Z);Z=max(Z,-.87+.21*X+.27*Y)
        Y=Y*.704+.295+.14*X-.13*Z+.12*nz(x*2,y*2,z*2)
        k=(.65+.32*ridge+.15*nz(x*7,y*7,z*7))*(.65+.35*min(1,seam*3))*(.78+.22*Y)
        obj.point((X+.11*Y,Y,Z),scale((.91,.94,1),k),1)
    obj.f=[tuple(v.index for v in f.verts) for f in bm.faces];bm.free()
    obj.finish('stone'+str(index),(index*2.8,0,0))
for i in range(6):stone(i,[4,4,4,3,3,2][i])
def arch():
    obj=Model()
    def fn(t,u):
        a=pi*t;b=T*u
        x=cos(a);y=sin(a)
        d=noise.fractal(Vec((x*4,y*6,cos(b)*1.8+sin(b))),1.,2.,4)
        r=.23+.16*abs(x)**4+.078*d+.025*sin(13*a+3*b)+.028*sin(32*a+b)
        return (x*(1+r*cos(b)),y*1.32-.09+r*cos(b)*y+.07*sin(4*a),r*sin(b)+.12*sin(5*a)),scale((.84,.91,.94),.76+.18*cos(b)+.12*d)
    obj.patch(112,34,fn,1);obj.finish('seaArch',(1,4,0))
arch()
def manta():
    m=Model()
    dark=(.012,.053,.097);blue=(.02,.253,.36);pearl=(.4,.81,.82);cyan=(.09,.86,1.)
    def wing(t,u):
        s=t*2-1;q=abs(s);a=T*u
        # Closed lenticular cross sections and scalloped trailing edge.
        front=1.24-.26*q-1.35*q**2
        rear=-1.22+.56*q+.43*q**2+.07*sin(30*q)*q
        z=(front+rear)*.5+(front-rear)*.5*cos(a)
        thickness=(.34*exp(-q*q*18)+.106*(1-q)**.55+.012)*(1.-q**8)
        y=sin(a)*thickness+.13*sin(5*q)-.11*q+.35*q**5
        pattern=.52+.24*sin(q*24+z*5)+.2*cos(q*39-z*7)
        c=mix(dark,blue,pattern) if sin(a)>0 else mix(blue,pearl,.74-.64*q)
        if cos(a)<-.91:c=scale(c,.47)
        return (s*3.05,y,z),c
    m.patch(64,26,wing)
    for side in (-1,1):
        for k in range(3):
            path=[]
            for j in range(25):
                q=.12+j*.033
                u=.5+.038*k+.008*sin(q*14+k)
                p,_=wing((1+side*q)/2,u)
                path.append((p[0],p[1]-.008,p[2]))
            m.tube(path,[.004+.013*sin(j*pi/24) for j in range(25)],cyan if k==0 else dark,6 if k==0 else 4,4)
        for j in range(15):
            q=.15+j*.049
            p,_=wing((1+side*q)/2,.19+.047*sin(j*1.8))
            m.ell(p,(.033,.018,.047),cyan,6,6)
        for j in range(5):
            q=.037+j*.027
            p,_=wing((1+side*q)/2,.742)
            m.ell((p[0],p[1]-.006,p[2]+.27),(.021,.019,.155),dark,4,8)
        x=side*.412
        m.ell((x,.045,1.01),(.185,.16,.22),dark)
        m.ell((x+side*.07,.085,1.154),(.097,.096,.095),cyan,6)
        m.ell((x+side*.086,.092,1.186),(.075,.08,.079),(.006,.016,.025))
        path=[(side*(.36+.21*sin(t*pi*.83)),.02+.26*t*t-.075*sin(t*pi),.93+.83*t) for t in [j/14 for j in range(15)]]
        m.tube(path,[.128*(1-j/15)+.013 for j in range(15)],blue,4,10)
        m.tube([(x,y-.045,z) for x,y,z in path],.013,cyan,6,5)
    m.tube([(0,.04+.18*sin(t*5),-.79-3.67*t) for t in [j/28 for j in range(29)]],[.144*(1-j/29)**2+.011 for j in range(29)],dark,4,8)
    m.ell((0,-.132,-4.45),(.051,.045,.19),cyan,6)
    m.finish('veilRay',(6,5,1))
manta()
def bell(lod):
    m=Model()
    def axis(t):return .078*sin(t*4),.047*sin(t*7)
    def stem(t,u):
        a=u*T;x,z=axis(t)
        r=(.024+.102*(1-t)**7+.046*t**9)*(.94+.11*sin(7*a+t*9))
        return (x+cos(a)*r,t-.06,z+sin(a)*r),scale((.21,.1,.25),.5+.3*sin(7*a+t*9)+.23*t)
    m.patch(9 if lod else 24,8 if lod else 16,stem,9)
    x,z=axis(1)
    def bellpoint(a,t):
        r=.294*t*(1+.086*sin(5*a)+.049*cos(9*a))
        return (x+r*cos(a),.943+.18*cos(t*1.47)+.014*sin(5*a)*t*t-.016*sin(a*2)*t,z+r*sin(a))
    def cap(t,u):
        a=u*T
        return bellpoint(a,t),scale((.32,.062,.32),(.68+.21*sin(17*a+3*t)+.12*cos(29*a))*(.68+t*.68))
    def underside(t,u):
        a=u*T;X,Y,Z=bellpoint(a,t)
        return (X,.85+t**.57*(Y-.85)*t**3,Z),scale((.69,.175,.65),.45+.28*sin(25*a)+.27*t)
    m.patch(5 if lod else 12,18 if lod else 64,cap,9)
    m.patch(4 if lod else 8,18 if lod else 64,underside,6)
    if not lod:
        for j in range(25):
            a=T*j/25
            m.tube([underside(t,a/T)[0] for t in [.13,.26,.4,.58,.72,.86,.95,1]],[.003,.004,.005,.005,.004,.003,.002,.001],(.89,.36,.62),6,4)
        for j in range(9):
            a=j*T/9;x0,y0,z0=bellpoint(a,.94);l=.04+.18*R()
            path=[(x0+.014*sin(t*5+a)*t,y0-l*t,z0+.012*cos(6*t+a)*t) for t in [i/6 for i in range(7)]]
            m.tube(path,.0017,(.38,.13,.46),4,4);m.ell(path[-1],(.006,.011,.006),(.16,.92,.89),6,6)
        for j in range(20):
            t=R()*.62+.24;a=j*2.4
            m.ell(bellpoint(a,t),(.007,.004,.008),(.86,.39,.7),6,6)
        for j in range(6):
            a=j*T/6
            m.tube([(cos(a)*.19*(1-t)**2+.078*sin(t*1.6),.38*t-.04,sin(a)*.19*(1-t)**2+.047*sin(t*2.8)) for t in [i/6 for i in range(7)]],[.03,.038,.036,.024,.02,.012,.003],(.12,.046,.16),9,6)
    m.finish('bellSmall' if lod else 'bell',(10+lod*2,4,.1))
bell(False);bell(True)
def palm():
    m=Model()
    def trunk(t,u):
        a=u*T;r=.023*(1+.76*(1.-t)**6+.14*cos(t*21*pi))
        return (.19*t*t+r*cos(a),t-.05,.065*sin(t*4)+r*sin(a)),scale((.19,.088,.038),.67+.24*sin(t*21*pi))
    m.patch(43,9,trunk,4)
    for j in range(15):
        a=j*2.399;run=.35+.21*R();sag=.61-.033*j
        def line(t,w=0):
            r=run*t
            return (.19+cos(a)*r-sin(a)*w,.946+.51*t-sag*t*t-.35*abs(w),-.049+sin(a)*r+cos(a)*w)
        m.tube([line(i/10) for i in range(11)],[.007*(1-i/11) for i in range(11)],(.16,.21,.041),7,4)
        for s in [-1,1]:
            for i in range(14):
                t=.07+.061*i;l=(.031+.086*sin(t*pi))*(.76+.32*R());w=s*l
                c=scale((.048,.237,.083),.53+.58*R()+.017*j)
                pts=[line(t),line(t+.066),line(t+.11,w*.72),line(t+.13,w),line(t+.057,w*.57)]
                pts[3]=(pts[3][0],pts[3][1]-.055*R(),pts[3][2])
                m.f.append(tuple(m.point(p,c,7) for p in pts))
    m.finish('palm',(13,4,0))
palm()
def coral():
    m=Model()
    def limb(p,a,l,r,n):
        q=Vec(p)+Vec((l*sin(a),l*cos(a),l*(R()-.5)*.55))
        m.tube([p,Vec(p).lerp(q,.51)+Vec((.012,.018,0)),q],[r,.81*r,.63*r],(.77,.17,.066) if n>0 else (.92,.34,.12),4,6)
        if n:
            limb(q,a-.21-R()*.43,l*.7,r*.67,n-1);limb(q,a+.24+R()*.46,l*.68,r*.65,n-1)
        else:m.ell(q,(r,r*1.46,r),(.08,.83,.81),6,6)
    for a in [-.84,-.29,.38,.92]:limb((0,0,0),a,.29,.044,3)
    m.finish('fan',(14,4,.12))
coral()
def floe(variant):
    m=Model()
    for j in range([6,3,9][variant]):
        a=j*2.4;h=1 if j==0 else .29+.49*R();size=.214 if j==0 else .085+.072*R()
        tilt=[0,.25,-.12][variant] if j==0 else [.32,.14,.47][variant]+R()*.14
        for k in range(6):
            def facet(t,u):
                b=T*(k+u)/6;Y=[-.15,.06,.72+.088*sin(b),.91,1][round(t*4)];r=size*[1.1,1,.82,.54,.015][round(t*4)]
                return (tilt*Y*cos(a)+r*cos(b),Y*h,tilt*Y*sin(a)+r*sin(b)),mix((.016,.11,.27),(.39,.89,1.),t**1.4*(.56+.39*abs(cos(b))))
            m.patch(4,1,facet,5,False)
    m.finish('prism'+str(variant),(15+variant*1.7,4,.2))
for variant in range(3):floe(variant)
def column():
    m=Model()
    for j in range(8):
        a=j*2.4;h=.99 if j==0 else .53+R()*.44
        rad=.37 if j==0 else .58+R()*.18
        for k in range(6):
            def band(t,u):
                b=T*(k+u)/6;r=.41*(1-.31*t**8)
                return (rad*cos(a)+r*cos(b)+.17*t,h*t*1.25-.22,rad*sin(a)+r*sin(b)),scale((.64,.64,.67),.61+.31*t)
            m.patch(6,1,band,1,False)
        m.f.append(tuple(m.point(band(1,u)[0],(.59,.57,.56),1) for u in [0,1,2,3,4,5]))
    m.finish('organPipes',(16,0,0))
column()
def moonmoth():
    m=Model()
    m.ell((0,0,0),(.055,.051,.266),(.112,.042,.13),4,12)
    m.ell((0,.013,.185),(.082,.056,.086),(.85,.44,.18),6,10)
    for side in [-1,1]:
        m.tube([(side*.03,.034,.21),(side*.045,.064,.29),(side*.122,.096,.36),(side*.156,.109,.42)],[.008,.006,.004,.002],(.85,.51,.22),6,4)
        for front in [True,False]:
            def shape(t,u):
                a=pi*u
                edge=(.84-.42*u-.12*cos(2*a)) if front else .39+.085*sin(a*4)
                x=.033+t*edge
                z=(.19+t*.25-u*(.16+.39*t)) if front else (.018-u*.19-t*(.12+u*.22)+.055*sin(a*4)*t)
                y=.06*sin(pi*t)+.041*sin(pi*u)+.044*t*t
                dots=exp(-((t-.71)**2+(u-.36)**2)*130.)
                c=mix((.15,.033,.36),(.16,.88,.87),.25+.5*sin(pi*u)*sin(pi*t))
                c=mix(c,(1.,.51,.12),dots)
                if t>.91:c=(.054,.018,.18)
                return (side*x,y,z),c
            m.patch(12,12,shape,6,False)
            for k in range(6):
                m.tube([shape(.17+j*.097,k/5)[0] for j in range(9)],.004,(.042,.013,.088),4,4)
    m.finish('moonMoth',(11,6,1))
moonmoth()

exec((root/"marine.py").read_text())
exec((root/"worlds.py").read_text())


for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.region_3d.view_distance=16
        area.spaces.active.region_3d.view_location=(7,3,0)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Last-Light.blend'),compress=True)
(root/'meshes.json').write_text(json.dumps(assets,separators=(',',':')))
