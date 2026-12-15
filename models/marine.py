"""Marine library, built in the same Blender scene as the terrestrial assets."""
ink=(.003,.009,.027)
pearl=(.86,.96,.94)
aqua=(.015,.86,1.)
amber=(1.,.39,.012)
def fish(k):
    m=Model()
    base=[(.013,.22,.84),(.99,.155,.014),(.014,.48,.39)][k]
    trim=[amber,(1.,.58,.045),(.98,.16,.34)][k]
    high=[.216,.157,.114][k]
    def section(t):
        # Tail stock, arched forehead, cheek and the lower jaw
        w=(sin(pi*t)**.55)*(.45+.9*t)
        w*=1-.55*exp(-((t-.105)/.13)**2)
        return .104*w,high*w,high*(.043*sin(t*pi*2)-.128*t**7),-.36+.74*t
    def skin(t,u):
        a=T*u;w,h,y,z=section(t);v=sin(a)
        c=mix(base,pearl,.73*max(0,-v)**2)
        if k==0:
            stripe=abs(v-.21-.31*sin(5*t))
            c=mix(c,ink,exp(-(stripe/.24)**4))
            if t<.16:c=trim
            if v>.88:c=mix(base,aqua,.6)
        elif k==1:
            d=min(abs(t-x+.048*v*v+.031*v) for x in [.21,.51,.78])
            c=mix(c,ink,exp(-(d/.075)**8))
            c=mix(c,pearl,exp(-(d/.047)**8))
        else:
            c=mix(c,ink,.79*exp(-((v-.1)/.26)**2))
            c=mix(c,aqua,.85*exp(-((v-.4)/.15)**2))
            if t<.53 and v<.02:c=trim
        return (w*cos(a),y+h*v,z),scale(c,.78+.22*cos(v*1.8)**2)
    m.patch(44,28,skin)
    for side in [-1,1]:
        w,h,y,z=section(.849)
        x=side*w*.95
        for dx,r,c in [(0,.036,ink),(.009,.03,trim),(.017,.022,ink)]:
            m.ell((x+side*dx,y+.26*h,z),(.016,r,r),c,4,12)
        m.ell((x+side*.033,y+.26*h+.009,z+.006),(.003,.005,.005),pearl,6,8)
        for j in range(2):
            path=[skin(.736+.02*j-.04*sin(pi*b/12),.9+b/60 if side==1 else .6-b/60)[0] for b in range(13)]
            m.tube([(x*1.016,y,z) for x,y,z in path],.0024,ink if not j else trim,4,5)
        def pectoral(t,u):
            return (side*(.076+t*(.116+.04*sin(pi*u))),high*(.04-.37*u)-t*.052+.03*sin(pi*t),.138-.06*u-.155*t*sin(pi*u)**.55),mix(base,trim,t)
        m.patch(7,12,pectoral,4,False)
        for j in range(6):
            u=.08+.16*j
            m.tube([pectoral(t/6,u)[0] for t in range(7)],.0018,trim,4,4)
        for j in range(11):
            t=.23+j*.039
            p,_=skin(t,.097+.022*sin(t*10) if side>0 else .403-.022*sin(t*10))
            m.ell(p,(.004,.005,.009),aqua if k!=1 else amber,6,6)
    for sign in [-1,1]:
        def sail(t,u):
            w,h,y,z=section(.125+.65*u)
            rise=(sin(pi*u)**.53)*(.039+.072*(1-u)**3+(.11 if k==0 else .028)*exp(-((u-.71)/.14)**2))
            return (.007*sin(17*u)*t,y+sign*(.85*h+t*rise*(1 if sign==1 else .56)),z-t*.10*sin(pi*u)),mix(ink if k==1 else base,trim,t**3)
        m.patch(6,24,sail,4,False)
        for j in range(12):
            u=(.5+j)/12
            m.tube([sail(t/6,u)[0] for t in range(7)],.0018,scale(trim,.58),4,4)
    def fluke(t,u):
        v=2*u-1
        tip=.168+.074*abs(v)**1.65-.053*(v**10)
        return (.007*t*sin(10*u),v*(.021+t*(.112+.043*(k==2))),-.304-t*tip),mix(trim,ink if k==1 else base,.8*t**8)
    m.patch(9,24,fluke,4,False)
    for j in range(13):
        u=j/12
        m.tube([fluke(t/7,u)[0] for t in range(8)],.0019,scale(trim,.58),4,4)
    for sign in [-1,1]:
        m.tube([(.042*cos(pi*j/12),-.019+sign*.006*sin(pi*j/12),.355+.026*sin(pi*j/12)) for j in range(13)],.004,scale(trim,.6),4,6)
    m.finish(['sunTang','emberClown','ribbonWrasse'][k],(k*1.35,9,1))
for k in range(3):fish(k)

def rose():
    m=Model()
    for j in range(7):
        a=j*2.4
        def plate(t,u):
            b=u*T;r=(.38+.31*j/7)*(.93+.067*sin(7*b+j)+.05*sin(11*b))*t
            y=.49-.059*j+.21*t**3+.068*sin(5*b+j)*t**2+.023*sin(31*b)*t
            c=mix((.35,.008,.052),(.99,.18,.084),t)
            return (cos(b)*r+.32*cos(a),y,sin(b)*r+.32*sin(a)),mix(c,(1.,.68,.38),t**14)
        m.patch(7,72,plate)
        m.tube([(0,-.29,0),(.21*cos(a),.07,.21*sin(a)),plate(.01,0)[0]],[.126,.088,.043],(.42,.04,.07),4,7)
    m.finish('roseCoral',(5,9,0))
rose()
def polyps():
    m=Model()
    for j in range(9):
        a=2.4*j;h=.34+.68*R();r=.065+.066*R();d=sqrt(j)*.18
        def vase(t,u):
            b=T*u
            radius=[.78,.98,.89,1.11,1.19,1.10,.81,.64,.51][round(t*8)]*r
            height=[-.25,.11,.63,.88,.98,1.,.98,.89,.35][round(t*8)]*h
            c=mix((.16,.012,.19),(.99,.32,.054),sin(pi*t)**2)
            return (cos(a)*d*(.7+.48*height)+radius*cos(b),height+.015*sin(4*b),sin(a)*d*(.7+.48*height)+radius*sin(b)),c
        m.patch(8,24,vase)
        m.ell((cos(a)*d*(.7+.38*h),.76*h,sin(a)*d*(.7+.38*h)),(.52*r,.043,.52*r),amber,6,8)
    m.finish('cupSponge',(7,9,0))
polyps()
def anemone():
    m=Model()
    m.ell((0,0,0),(.49,.26,.49),(.21,.018,.145),4,18)
    for j in range(40):
        a=j*2.4;r=.41*sqrt(j/40);l=.42+.26*R()
        path=[]
        for k in range(8):
            t=k/7;q=r*(.68+.94*t)+.063*sin(6*t+a)
            path.append((cos(a)*q,.08+l*t,sin(a)*q+.081*t*sin(a+t*4)))
        m.tube(path,[.059,.061,.054,.044,.034,.032,.029,.023],mix((.34,.06,.42),(.05,.46,.58),R()),7,6)
        m.ell(path[-1],(.034,.049,.034),(.13,.96,.89),6,7)
    m.finish('seaAnemone',(9,9,0))
anemone()
def frond():
    m=Model()
    for j in range(9):
        a=j*2.4;l=.48+R()*.61;d=.18+.3*R()
        def blade(t,u):
            b=a+1.3*t+.24*sin(t*8+j);w=(u-.5)*.25*sin(t*pi)**.61
            r=d*t+.03*sin(t*8+a)+.018*sin(24*t)*(u-.5)
            return (cos(a)*r+w*sin(b),l*t-.09,sin(a)*r+w*cos(b)),mix((.008,.07,.058),(.16,.68,.31),.79*t+.2*sin(pi*u))
        m.patch(14,4,blade,7,False)
    m.finish('ribbonKelp',(11,9,0))
frond()
def chime():
    m=Model()
    profile=[(.01,0),(.61,.015),(.62,.05),(.53,.12),(.445,.17),(.38,.26),(.33,.52),(.29,.67),(.23,.73),(.11,.77),(.086,.86),(.01,.88)]
    def shell(t,u):
        i=round(t*(len(profile)-1));a=u*T;r,y=profile[i];r*=1+.034*cos(a*16)
        return (r*cos(a),y,r*sin(a)),mix((.09,.16,.17),(.98,.45,.075),.5+.46*sin(a*16))
    m.patch(len(profile)-1,64,shell)
    for r,y in [(.594,.078),(.386,.257),(.29,.686)]:
        m.tube([(r*cos(T*i/64),y,r*sin(T*i/64)) for i in range(65)],.018,(.95,.59,.17),6,7)
    m.ell((0,-.066,0),(.119,.156,.119),amber,6,16)
    m.finish('tideBell',(13,9,0))
chime()
jade=(.056,.215,.216)
brass=(.82,.41,.093)
def lathe(m,profile,c,n=32,flutes=0,mat=4):
    def surface(t,u):
        r,y=profile[round(t*(len(profile)-1))]
        a=T*u;v=cos(flutes*a)
        return (r*cos(a)*(1+.034*v),y,r*sin(a)*(1+.034*v)),scale(c,.84+.16*v)
    m.patch(len(profile)-1,n,surface,mat)
def citadel(k):
    m=Model()
    N=10 if k==0 else 8
    lathe(m,[(1.34,-.08),(1.29,.12),(1.07,.16),(.89,.46),(.83,.68),(.88,.76),(.91,.8),(.83,.84),(.12,.85)],jade,N*5,N)
    for j in range(N):
        a=j*T/N
        points=[(cos(a)*r,y,sin(a)*r) for r,y in [(1.32,0),(1.23,.17),(1.06,.24),(.94,.46),(.88,.69),(1.17,.8),(1.05,.92),(.97,.97)]]
        m.tube(points,[.163,.111,.088,.079,.07,.09,.052,.003],brass,4,7)
        for b in range(4):
            y=.215+b*.143;r=1.07-.088*b
            def window(t,u):
                angle=a+pi/N+.13*(2*u-1)*sin(t*pi)**.51
                radius=r-.071*t
                return (cos(angle)*radius,y+.104*t,radius*sin(angle)),scale(amber if (j+b)%3==0 else aqua,.42+.58*sin(t*pi))
            m.patch(6,3,window,6,False)
    for r,y in [(1.21,.14),(.968,.442),(.887,.61),(1.08,.77),(1.07,.816)]:
        lathe(m,[(r*.93,y-.026),(r,y-.006),(r,y+.006),(r*.91,y+.016)],brass,N*4,N)
        lathe(m,[(r*1.002,y-.002),(r*1.002,y+.002)],aqua,N*4,N,6)
    profile=[(.85,.8),(.856,.83),(.81,.87),(.71,.91),(.57,.94),(.38,.96),(.18,.97),(.11,1),(.006,1.07)]
    if k:profile=[(.86,.8),(.69,.87),(.74,.91),(.83,.95),(.76,.99),(.51,1.04),(.16,1.08),(.07,1.1),(.01,1.18)]
    lathe(m,profile,(.038,.42,.42),N*6,N)
    for j in range(N):
        a=T*j/N
        m.tube([(1.034*r*cos(a),y,1.034*r*sin(a)) for r,y in profile],[.034]*7+[.023,.001],brass,4,5)
    lathe(m,[(.01,.966),(.082,profile[-2][1]),(.001,profile[-1][1]+.04)],amber,24,0,6)
    m.finish('belfry'+str(k),(k*4,13,0))
for k in range(2):citadel(k)
def lantern():
    m=Model()
    lathe(m,[(.31,-.34),(.26,.03),(.21,.12),(.148,.16),(.088,.44),(.16,.61),(.21,.65),(.18,.69),(.01,.7)],brass,24,6)
    m.ell((0,.866,0),(.148,.239,.148),(1.,.56,.12),6,18)
    for j in range(6):
        a=j*T/6
        m.tube([(cos(a)*r,y,sin(a)*r) for r,y in [(.16,.65),(.211,.84),(.184,.97),(.07,1.12),(.005,1.2)]],[.027,.021,.018,.024,.008],jade,4,6)
    m.finish('lantern',(7,13,0))
lantern()
def seal():
    m=Model()
    for j in range(18):
        a=T*j/18
        def petal(t,u):
            b=a+.27*t+.17*(2*u-1)
            r=.06+.94*t
            return (r*cos(b),r*sin(b),-.056*sin(pi*u)-.052*sin(t*pi)),mix(jade,brass,.76*abs(2*u-1)**5)
        m.patch(9,8,petal,4,False)
        m.tube([petal(t/12,.5)[0] for t in range(13)],.007,brass,4,5)
    for r in [.16,.31,.83,.98]:
        m.tube([(r*cos(T*i/96),r*sin(T*i/96),-.114) for i in range(97)],.013,aqua if r<.32 else amber,6,6)
    m.ell((0,0,-.14),(.133,.133,.093),aqua,6,24)
    m.finish('vaultSeal',(10,13,1))
seal()
def pedestal():
    m=Model()
    lathe(m,[(1.26,-1.4),(1.27,.01),(1.25,.12),(1.11,.18),(1.11,.23),(.96,.29),(.89,.38),(.92,.46),(1.1,.49),(1.12,.54),(1.09,.58),(.9,.59),(.75,.55),(.01,.55)],jade,72,12)
    for y,r in [(.11,1.27),(.24,1.12),(.46,.96),(.59,1.07)]:
        lathe(m,[(r-.09,y-.037),(r,y-.018),(r,y+.012),(r-.09,y+.031)],brass,72,12)
    for j in range(24):
        a=j*T/24
        m.tube([(cos(a)*r,y,sin(a)*r) for r,y in [(1.19,.18),(1.03,.26),(.94,.38),(.98,.46)]],[.047,.042,.029,.027],brass,4,7)
    lathe(m,[(.64,.553),(.61,.56),(.57,.56)],aqua,48,0,6)
    m.finish('chorusBase',(14,13,0))
pedestal()
def door():
    m=Model()
    def vault(t,u):
        a=pi*u
        r=4.51
        return (r*cos(a),-1.7+t*(4.3+r*sin(a)),.086*cos(24*a)),mix(jade,brass,.24*max(0.,cos(24*a)))
    m.patch(12,144,vault)
    for j in range(19):
        a=j*pi/18
        p=vault(1,j/18)[0]
        m.tube([(p[0],-1.7,.02),(p[0],p[1],.02)],.048,brass,4,7)
    for r,c in [(4.51,brass),(4.34,aqua),(4.19,brass)]:
        m.tube([(r*cos(pi*i/96),2.6+r*sin(pi*i/96),-.106) for i in range(97)],.049,c,6 if c==aqua else 4,8)
    m.finish('floodgate',(21,13,1))
door()
