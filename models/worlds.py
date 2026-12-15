"""The five terrestrial collections. Metres, Y up, animals face +Z."""
coal=(.026,.022,.037);fire=(1.,.135,.009);bone=(.96,.74,.46)
violet=(.28,.046,.49);mint=(.03,1.,.64);cobalt=(.033,.106,.29)
frost=(.66,.88,1.);verdigris=(.023,.19,.21);copper=(.61,.238,.065)
def polar(a,r,y):return (cos(a)*r,y,sin(a)*r)
def strand(m,points,radius,color,material=4,sides=9):
    # Uniformly sampled cubic interpolation of the sculpted centre line.
    ps=list(map(Vec,points));rr=[];path=[]
    for j in range(len(ps)-1):
        a,b,c,d=ps[max(0,j-1)],ps[j],ps[j+1],ps[min(j+2,len(ps)-1)]
        for i in range(4):
            t=i/4
            path.append(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d))))
            rr.append(radius[j]*(1-t)+radius[j+1]*t)
    m.tube(path+[ps[-1]],rr+[radius[-1]],color,material,sides)
def eyes(m,x,y,z,r,iris):
    for s in [-1,1]:
        for dx,dz,k,c,mat in [(0,0,1.26,ink,4),(.29,.25,1,iris,6),(.48,.42,.65,ink,4),(.79,.63,.19,pearl,6)]:
            m.ell((s*(x+r*dx),y+(.32*r if k<.2 else 0),z+dz*r),(.52*k*r,k*r,k*r),c,mat,12)
def crawler():
    m=Model()
    m.ell((0,.61,0),(.69,.39,.86),coal,4,32)
    # Overlapping transverse plates with a molten seam at the edge.
    for j in range(7):
        z=-.82+j*.239;w=.76-.34*z*z
        def plate(t,u):
            a=pi*u
            return (cos(a)*w,.52+sin(a)*(.57-.3*z*z)+.06*sin(pi*t),z+t*.295-.1*sin(a)),mix((.084,.029,.028),(.27,.077,.024),sin(a)*t)
        m.patch(8,24,plate,4,False)
        m.tube([plate(.02,i/24)[0] for i in range(25)],.019,fire,6,6)
    for s in [-1,1]:
        for j in range(4):
            z=-.61+j*.38
            pts=[(s*.43,.59,z),(s*.95,.85,z*1.3),(s*1.19,.7,z*1.5),(s*1.37,.19,z*1.68),(s*1.46,.01,z*1.85)]
            strand(m,pts,[.14,.113,.088,.064,.004],coal)
            m.ell(pts[1],(.144,.137,.134),copper,4,12)
            m.ell(pts[2],(.093,.096,.098),fire,6,10)
        strand(m,[(s*.36,.49,.58),(s*.78,.33,.95),(s*.85,.58,1.26),(s*.59,.64,1.6)],[.13,.17,.195,.012],(.18,.044,.031))
        strand(m,[(s*.77,.52,1.11),(s*.57,.46,1.31),(s*.49,.54,1.54)],[.145,.088,.004],copper)
        strand(m,[(s*.18,.8,.78),(s*.22,1.13,1.07),(s*.36,1.24,1.52)],[.026,.016,.002],fire,6)
    m.ell((0,.63,.79),(.48,.31,.29),coal,4,20)
    eyes(m,.29,.735,1.,.085,amber)
    m.finish('slagCrab',(0,19,0))
crawler()

def beast(k):
    m=Model()
    fox=k==5;stag=k==6
    fur={2:(.62,.263,.074),5:(.28,.43,.69),6:(.062,.046,.17)}[k]
    accent={2:bone,5:cobalt,6:mint}[k]
    H=.75 if fox else 1.42
    head=H+(.32 if fox else .91)
    # One continuous trunk with shoulder and haunch masses, tapered belly and countershading.
    def coat(t,u):
        a=u*T;v=sin(a);q=sin(t*pi)**.48
        r=q*(.43+.072*cos(4*t*pi))
        c=mix(fur,pearl if fox else accent,.56*max(0,-v)**2)
        if stag:c=mix(c,violet,.44*max(0,v))
        return (r*cos(a),H+q*v*(.47+.044*cos(t*4*pi)),(t-.5)*2.16),c
    m.patch(32,24,coat)
    if fox:
        for s in [-1,1]:
            strand(m,[(s*.16,H+.06,.68),(s*.18,H+.01,.85),(s*.095,H-.28,.92)],[.14,.16,.014],frost)
            strand(m,[(s*.14,head+.25,1.06),(s*.23,head+.37,1.014),(s*.288,head+.536,.915)],[.071,.05,.003],cobalt)

    strand(m,[(0,H-.064,.44),(0,H+.17,.71),(0,head-.14,.96),(0,head,1.02)],[.39,.339,.221,.19],fur,4,20)
    m.ell((0,head,1.08),(.274,.286,.322),fur,4,24)
    strand(m,[(0,head-.036,1.14),(0,head-.086,1.36),(0,head-.11,1.56)],[.208,.153,.094],pearl if fox else fur,4,18)
    m.ell((0,head-.093,1.562),(.1,.069,.066),ink,4,14)
    eyes(m,.207,head+.046,1.265,.047,aqua if k!=2 else amber)
    for s in [-1,1]:
        def ear(t,u):
            a=u*T;w=.113*(1-t)**.73
            return (s*(.146+t*(.15 if fox else .325))+w*cos(a),head+.145+t*(.415 if fox else .252)+w*.27*cos(a),1.046-t*.16+w*.55*sin(a)),mix(fur,accent,.72*max(0,sin(a)))
        m.patch(13,14,ear)
        for j in [-1,1]:
            x=s*.251;z=.59*j
            pts=[(x,H+.076,z),(x,H*.69,z+j*.08),(x,H*.44,z-.108),(x,H*.155,z+.012),(x,.062,z+.063)]
            strand(m,pts,[.218,.16,.092,.058,.063],fur,4,12)
            m.ell((x,.078,z+.103),(.097,.083,.151),cobalt if fox else ink,4,14)
            m.ell(pts[2],(.099,.115,.095),fur,4,12)
        if not fox:
            horn=[(s*.14,head+.2,.99),(s*.24,head+.54,.87),(s*.42,head+.87,.51),(s*.57,head+1.03,.1),(s*.64,head+.99,-.28)]
            if stag:horn=[(s*.14,head+.19,1.02),(s*.28,head+.6,.91),(s*.69,head+.86,.82),(s*.91,head+1.25,.63),(s*.94,head+1.56,.38)]
            strand(m,horn,[.092,.082,.067,.044,.003],accent if stag else (.176,.077,.046),6 if stag else 4,12)
            if stag:
                for j in range(1,4):
                    x,y,z=horn[j]
                    strand(m,[horn[j],(x-s*.08,y+.25,z+.1),(x-s*.12,y+.56,z+.25)],[.056,.032,.002],mint,6)
            else:
                for i in range(13):
                    t=i/4;j=int(t);p=Vec(horn[j]).lerp(Vec(horn[j+1]),t-j)
                    r=.099-.0041*i
                    m.ell(p,(r,r,r),copper,4,10)
        if stag:
            for j in range(14):
                t=.17+.05*j
                p,_=coat(t,.054+.031*sin(11*j) if s>0 else .446-.031*sin(11*j))
                m.ell(p,(.019,.034,.044),aqua,6,7)
        if fox:
            for i in range(5):
                strand(m,[(s*.118,head-.13,1.41),(s*.31,head-.111+i*.013,1.44),(s*.46,head-.14+i*.023,1.41)],[.005,.003,.001],pearl)
    if fox:
        strand(m,[(0,H,-.7),(.16,H-.12,-1.12),(.32,H-.23,-1.49),(.49,H-.12,-1.88),(.54,H+.15,-2.14)],[.14,.235,.256,.141,.01],frost,4,18)
    else:
        strand(m,[(0,H+.16,-.85),(0,H+.03,-1.12),(0,H-.25,-1.19)],[.094,.136,.012],accent)
    m.finish({2:'duneIbex',5:'snowFox',6:'starStag'}[k],({2:4,5:8,6:12}[k],19,0))
for k in [2,5,6]:beast(k)

def kite():
    m=Model()
    strand(m,[(0,0,-1.25),(0,.02,-.49),(0,0,.28),(0,.16,.85),(0,.26,1.12)],[.033,.23,.29,.17,.117],(.41,.094,.024),4,20)
    m.ell((0,.24,1.12),(.23,.224,.29),bone,4,20)
    strand(m,[(0,.22,1.28),(0,.21,1.47),(0,.125,1.55)],[.114,.061,.005],amber)
    eyes(m,.177,.3,1.235,.046,amber)
    for s in [-1,1]:
        def wing(t,u):
            return (s*(.14+2.36*t),.23*sin(pi*t)+.073*sin(pi*u),.61-.18*t-.74*t*t-u*(1.08-.71*t)),mix(copper,amber,.74*t+.19*u)
        m.patch(22,12,wing,4,False)
        for j in range(19):
            f=j/19;origin=wing(f,.46)[0]
            def feather(t,u):
                dx=.164*sin(t*pi)**.48*(u*2-1)
                return (origin[0]+s*(t*(.084+f**3*.79)+dx),origin[1]-.065*t+.068*t*t+.016*sin(u*pi),origin[2]-t*(.89+.26*sin(pi*f))+.45*f*dx),mix(amber if j%2 else copper,pearl,t**5)
            m.patch(10,5,feather,4,False)
            m.tube([feather(i/9,.5)[0] for i in range(10)],.009,amber,6,5)
        for j in range(4):
            strand(m,[(0,0,-.69),(s*.09*j,-.07,-1.3),(s*(.19+j*.114),.06,-2.86+j*.4)],[.078,.103,.005],amber if j%2 else bone)
    m.finish('solarKite',(18,19,0))
kite()

def flora(key,N,w,h,color,tip,style,loc):
    m=Model()
    for j in range(N):
        a=j*2.39996;f=(j+.5)/N;length=h*(.55+.45*R())
        def leaf(t,u):
            l=(u*2-1)*w*sin(pi*t)**.64
            b=a+.33*t
            r=length*t*(f**.74+.08)
            y=length*t*(1.08-.69*f)+.147*sin(t*pi)-.17*t**3+.086*abs(u-.5)
            if style=='flower':
                r=length*t*(.46+f*.54);y=.37+.84*t**2*(1.18-f)+.145*sin(pi*t)-.085*sin(u*pi)
            if style=='fern':
                l*=.71+.29*sin(17*pi*t);y+=.32*sin(pi*t)
            c=mix(color,tip,.21+.7*t**2+.07*sin(u*pi))
            return (cos(b)*r-sin(b)*l,y-.04,sin(b)*r+cos(b)*l),c
        m.patch(20,6,leaf,4,False)
        if j%2==0:m.tube([leaf(i/16,.5)[0] for i in range(17)],.009,tip,6,5)
    if style=='flower':
        lathe(m,[(.12,-.29),(.115,.06),(.159,.27),(.34,.4)],color,16)
        m.ell((0,.46,0),(.33,.27,.33),tip,6,18)
        for j in range(22):
            a=T*j/22;p=polar(a,.38,.69+.06*sin(5*a))
            m.tube([(0,.39,0),polar(a,.31,.52),p],[.023,.018,.009],color,4,6)
            m.ell(p,(.028,.05,.028),tip,6,9)
    m.finish(key,loc)
flora('fireSucculent',15,.126,.98,coal,fire,'leaf',(0,24,0))
flora('duneAloe',17,.122,1.31,verdigris,amber,'leaf',(3,24,0))
flora('sunPlume',11,.09,1.74,(.42,.14,.018),bone,'fern',(6,24,0))
flora('frostLily',13,.14,.96,(.078,.188,.47),(.054,.56,.68),'flower',(9,24,0))
flora('auroraFern',13,.136,1.25,(.044,.024,.26),mint,'fern',(12,24,0))
flora('heartOrchid',31,.28,1.48,(.38,.013,.43),(1.,.22,.58),'flower',(16,24,0))

def formations():
    m=Model()
    for j in range(8):
        a=j*2.4;r=.27+.11*R();h=1.28-.095*j;d=.32*sqrt(j)
        def chimney(t,u):
            b=T*u
            y=[-.32,.26,.58,.76,.93,1,.97,.76,.29][round(t*8)]
            w=r*[1.31,.96,.84,.96,.82,.68,.48,.45,.14][round(t*8)]*(1+.066*sin(b*8+3*t)+.083*sin(3*b))
            return (d*cos(a)+w*cos(b)+.1*y,y*h+.037*sin(6*b),d*sin(a)+w*sin(b)),mix(coal,(.58,.08,.008),t**3)
        m.patch(8,32,chimney,1)
        m.tube([chimney(.75,i/32)[0] for i in range(33)],.026,fire,6,5)
        m.ell((d*cos(a)+.074,h*.73,d*sin(a)),(r*.47,.038,r*.47),fire,6,12)
    m.finish('fumarole',(0,28,0))
    m=Model()
    def stack(t,u):
        a=T*u
        r=.61+.37*t*t+.086*sin(t*41)+.047*cos(t*72+a)+.092*cos(4*a+t*3)
        return (r*cos(a)+.19*t,t*1.16-.21,r*sin(a)),scale((.81,.385,.166),.58+.27*sin(t*41)+.12*sin(t*113))
    m.patch(46,37,stack,1)
    m.ell((.19,.945,0),(1.03,.118,1.01),(.74,.32,.09),1,32)
    m.finish('windStack',(3,28,0))
    m=Model()
    for j in range(10):
        a=2.4*j;d=.208*sqrt(j);h=1.49-.104*j
        def shard(t,u):
            b=T*u;r=(.31+.08*sin(a))*sin((.01+.75*t)*pi)**.65*(1+.12*cos(5*b))
            return (d*cos(a)*(.45+.55*t)+r*cos(b),-h*(1-t),d*sin(a)*(.45+.55*t)+r*sin(b)),mix((.12,.058,.087),(.69,.39,.143),t)
        m.patch(12,14,shard,8)
    m.ell((0,0,0),(.95,.18,.92),(.83,.49,.12),8,26)
    m.finish('driftIsle',(6,28,1.6))
    m=Model()
    def ice(t,u):
        a=t*pi;b=u*T
        radius=.178+.15*abs(cos(a))**3+.032*sin(13*a+2*b)+.019*sin(21*a+b)+.01*sin(29*a+4*b)
        depth=.23*sin(b)+.041*sin(9*a)
        return (cos(a)*(1+radius*cos(b)),sin(a)*(1.06+radius*cos(b))-.07,depth),mix((.016,.14,.34),(.62,.88,.99),.52+.31*cos(b)+.14*sin(21*a+3*b))
    m.patch(112,30,ice,5)
    for j in range(44):
        t=.16+.68*R();x,y,z=ice(t,.455+.08*R())[0]
        strand(m,[(x,y+.069,z),(x+.01,y-.009,z),(x+.011,y-.026-R()*.21,z)],[.022+R()*.022,.019,.0006],(.29,.67,.88),5,7)
    m.finish('glacialBridge',(10,28,0))
    m=Model()
    for j in range(10):
        a=j*T/10
        strand(m,[polar(a,.84,-.11),polar(a,.38,.11),polar(a+.52,.185,.39),polar(a+1.17,.16,.8),polar(a+1.78,.54,1.23)],[.117,.13,.093,.074,.017],(.086,.039,.145))
        for k in range(3):
            b=a+1.58+k*.31
            strand(m,[polar(a+1.17,.16,.8),polar(b,.39,1.04),polar(b,.78,1.16)],[.054,.029,.003],violet)
            strand(m,[polar(b,.76,1.16),polar(b,.78,.98),polar(b,.76,.67+R()*.22)],[.009,.007,.003],mint,6,5)
            m.ell(polar(b,.67,1.165),(.14,.081,.166),(.22,.042,.36),4,10)
    m.finish('veilWillow',(13,28,0))
formations()

def instruments():
    m=Model()
    lathe(m,[(1.44,-1.16),(1.37,.09),(1.28,.27),(1.04,.33),(.98,.56),(.72,.64),(.62,.87),(.57,1.94),(.75,2.01),(.73,2.13),(.48,2.18),(.43,.94)],coal,64,12)
    for j in range(12):
        a=T*j/12
        strand(m,[polar(a,1.32,.14),polar(a,1.22,.61),polar(a,.9,.75),polar(a,.86,1.65),polar(a,.65,1.89)],[.087,.086,.084,.081,.08],copper)
        m.tube([polar(a,.636,.72),polar(a,.609,1.92)],.043,fire,6,8)
    for y,r in [(.26,1.35),(.55,1.07),(.99,.94),(1.55,.94),(2.1,.77)]:
        lathe(m,[(r-.05,y-.062),(r,y-.043),(r,y+.042),(r-.05,y+.064)],brass,48)
    m.ell((0,2.03,0),(.48,.16,.48),fire,6,22)
    m.finish('heatExchanger',(0,33,0))
    m=Model()
    lathe(m,[(1.46,-1.31),(1.45,.08),(1.26,.21),(1.16,.3),(.79,.41),(.57,.58),(.54,.96),(.9,1.14),(1.48,1.2),(1.42,1.34),(.01,1.34)],(.48,.22,.073),64,16)
    for i in range(48):
        a=T*i/48
        m.tube([polar(a,.97 if i%4==0 else 1.19,1.353),polar(a,1.39,1.353)],.025,brass if i%4 else aqua,4 if i%4 else 6,6)
    for r in [.7,1.44]:
        m.tube([polar(i*T/80,r,1.346) for i in range(81)],.029,brass,4,7)
    strand(m,[(0,1.27,0),(0,1.68,0),(0,2.45,.61)],[.26,.163,.011],verdigris)
    m.ell((0,2.45,.61),(.128,.128,.128),amber,6,18)
    m.finish('heliograph',(4,33,0))
    m=Model()
    for s in [-1,1]:
        def cloth(t,u):
            width=(1-t**1.47)*1.34
            return (s*(.11+width*u),.47+3.75*t+.41*u*(1-t),.44*sin(pi*u)*sin(t*pi)+.13*sin(t*7)),mix((.94,.27,.029),bone,.34+.29*cos(u*17)+.29*t)
        m.patch(32,19,cloth,4,False)
        for i in range(6):
            m.tube([cloth(j/27,i/5)[0] for j in range(28)],.019,amber if i in [0,5] else copper,6 if i in [0,5] else 4,6)
    lathe(m,[(.65,-1),(.73,.12),(.24,.45),(.118,.52),(.074,4.37),(.003,4.65)],brass,24)
    m.finish('stormSail',(8,33,0))
    m=Model()
    for j in range(6):
        a=T*j/6
        strand(m,[polar(a,.49,-.72),polar(a,.88,.35),polar(a,1.16,1.28),polar(a,1.01,2.16),polar(a,.65,2.76)],[.38,.26,.18,.089,.001],cobalt,5,12)
        strand(m,[polar(a,.49,.2),polar(a,1.12,1.27),polar(a,.99,2.17)],[.027,.033,.003],aqua,6)
    m.ell((0,1.44,0),(.69,.83,.69),(.28,.78,1.),5,32)
    for j in range(3):
        a=j*pi/3
        m.tube([(cos(b)*.71*cos(a),1.44+.85*sin(b),cos(b)*.71*sin(a)) for b in [T*i/48 for i in range(49)]],.023,aqua,6,7)
    m.finish('iceLens',(12,33,0))
instruments()
