"""Interior do hatch. x: frente, y: esquerda (motorista), z: cima."""
from kit import *
CAB=[];EST=[];COST=[]   # couro/plástico, tecido, pontos de costura
ESC=(.017,.0175,.019);PAN=(.030,.031,.034);BEGE=(.30,.295,.28);TEC=(.34,.33,.31);COU=(.026,.026,.028);ALU=(.55,.56,.58);PIANO=(.008,.008,.009);VERM=(.42,.012,.014);CARP=(.022,.022,.024)
def poe(*q):CAB.extend(q);return q[0]
def par(q):CAB.extend([q,q.esp()])
def separa(q,m):
    """faces do miolo vão para o tecido, o resto fica no couro"""
    k=m[q.F].all(1);a=Peca(q.V,q.F[k]);b=Peca(q.V,q.F[~k]);a.C=q.C.copy();a.T=q.T.copy();b.C=q.C.copy();b.T=q.T.copy();return a,b
def pontos(curva,normal,passo=.0085,comp=.0052):
    """costura: pontinhos de linha ao longo de uma curva sobre o estofado"""
    c=np.array(curva,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];s=np.arange(passo/2,d[-1],passo);nn=np.array(normal,float)
    nn=nn if nn.ndim==2 else np.tile(nn,(len(c),1))
    for q in s:
        a=np.array([np.interp(q-comp/2,d,c[:,i]) for i in range(3)]);b=np.array([np.interp(q+comp/2,d,c[:,i]) for i in range(3)]);n=np.array([np.interp(q,d,nn[:,i]) for i in range(3)]);n/=np.linalg.norm(n)
        t=(b-a)/np.linalg.norm(b-a);l=np.cross(n,t)*.0009;h=n*.0013;V=[a-l,a+l,b+l,b-l,a+h+t*.0008,b+h-t*.0008];COST.append(Peca(V,[(0,4,1),(2,5,3),(1,4,5),(1,5,2),(3,5,4),(3,4,0)]))
# ---------------- bancos da frente ----------------
def dobras(s,w,semente,n,meio,meia,comp,larg=.0065,prof=.0022,giro=.45):
    """vincos de uso: vales estreitos com a borda cheia, atravessados na almofada. s: ao longo, w: de lado (m)"""
    r=np.random.default_rng(semente);h=np.zeros(np.shape(s))
    for s0 in np.linspace(meio-meia,meio+meia,n)+r.uniform(-.4,.4,n)*2*meia/n:
        a=r.uniform(-giro,giro);w0=r.uniform(-.012,.012);c=comp*r.uniform(.55,1.1);l=larg*r.uniform(.7,1.4);p=prof*r.uniform(.45,1.1)
        d=(s-s0)*math.cos(a)-(w-w0)*math.sin(a)+.004*np.sin((w-w0)*70+s0*90);k=(s-s0)*math.sin(a)+(w-w0)*math.cos(a)
        h+=p*(-np.exp(-(d/l)**2)+.5*np.exp(-((np.abs(d)-2.1*l)/(1.2*l))**2))*np.exp(-(k/c)**4)
    return h
def franzido(s,d,semente,amp=.0013,alcance=.017):
    """o couro puxado pela costura: ondinhas que morrem a um dedo da linha. d: distância da costura (m)"""
    r=np.random.default_rng(semente);f=r.uniform(0,6.28,4);o=np.sin(s*250+f[0]+1.6*np.sin(s*37+f[1]))*(.55+.45*np.sin(s*61+f[2]))
    return amp*o*np.exp(-(np.abs(d)/alcance)**1.5)*sm(0,.003,np.abs(d))
def almofada(u,d=.0): return np.sin(np.clip((u-.62)/.38,0,1)*math.pi)**.7
def forma_assento(V,larg,comp,k):
    x,y,z=V.T;u=np.abs(y)/larg;t=x/comp;topo=sm(-.02,.05,z);lado=np.sign(y);w=(u-.80)*larg
    dz=.040*sm(.60,.78,u)*(1-sm(.93,1.03,u)*.5)*(1-.35*sm(.4,1,t))+.010*almofada(u)*(1-.5*sm(.4,1,t))-.012*(1-sm(.45,.7,u))-.030*sm(.55,1,t)
    gom=np.abs(np.sin(math.pi*(x+.27)/.09));dz+=(.0085*gom**.55-.004)*(1-sm(.52,.60,u))*(1-sm(.80,.92,np.abs(t)))
    dz-=.013*np.exp(-((u-.605)/.022)**2)+.009*np.exp(-((t-.80)/.028)**2)*(u<.605)+.0055*np.exp(-((u-.905)/.014)**2)*(np.abs(t)<.96)
    couro=sm(.615,.635,u);dz+=couro*(1-sm(.93,1.,u))*np.where(lado>0,dobras(x,w,k,9,-.06,.20,.036),dobras(x,w,k+1,9,-.04,.20,.036))
    dz+=couro*franzido(x,(u-.605)*larg,k+2)+couro*franzido(x,(u-.905)*larg,k+3,.0010,.012)+(1-sm(.70,.78,np.abs(t)))*0
    dz+=sm(.82,.86,t)*(u<.6)*(dobras(y,(t-.9)*comp,k+4,6,0,.13,.018,.006,.0015)+franzido(y,(t-.80)*comp,k+5))
    return np.stack([x,y*(1-.06*sm(.2,1,t)),z+dz*topo],1)
def forma_encosto(V,larg,alt,k):
    x,y,z=V.T;u=np.abs(y)/larg;t=z/alt;fr=sm(-.02,.04,x);lado=np.sign(y);w=(u-.80)*larg;forte=(1-.65*sm(.15,.85,t))*(.75+.25*sm(-1,-.5,t))
    dx=.044*sm(.60,.78,u)*(1-sm(.93,1.03,u)*.45)*forte+.011*almofada(u)*forte-.012*(1-sm(.45,.7,u))+.016*np.exp(-((t+.35)/.35)**2)
    gom=np.abs(np.sin(math.pi*(z+alt)/.0957));dx+=(.0085*gom**.55-.004)*(1-sm(.52,.60,u))*(1-sm(.62,.72,t))*sm(-.95,-.85,t)
    dx-=.013*np.exp(-((u-.605)/.022)**2)*(1-sm(.70,.74,t))+.010*np.exp(-((t-.695)/.022)**2)*(u<.62)+.0055*np.exp(-((u-.905)/.014)**2)*(np.abs(t)<.93)
    couro=sm(.615,.635,u);dx+=couro*(1-sm(.93,1.,u))*np.where(lado>0,dobras(z,w,k,11,-.10,.24,.034),dobras(z,w,k+1,11,-.10,.24,.034))
    dx+=couro*(1-sm(.68,.74,t))*franzido(z,(u-.605)*larg,k+2)+couro*franzido(z,(u-.905)*larg,k+3,.0010,.012)
    dx+=sm(.71,.75,t)*(1-sm(.62,.80,u))*(dobras(y,(t-.83)*alt,k+4,6,0,.14,.030,.007,.0014)+franzido(y,(t-.695)*alt,k+5))+.006*np.exp(-((t-.84)/.10)**2)*(1-sm(.5,.8,u))
    return np.stack([x+dx*fr,y*(1-.24*sm(.35,1,t)),z-.03*sm(.6,1,u)*sm(.5,1,t)],1)
def assento(k,larg=.262,comp=.27):
    q=bloco((comp,larg,.078),.052,(74,78,3),4,cor=COU,rug=.5,tipo=COURO);x,y,z=q.V.T;u=np.abs(y)/larg;t=x/comp;m=(u<.612)&(z>.02)&(t<.808);f=lambda V:forma_assento(np.array(V,float),larg,comp,k);q.V=f(q.V);q.pinta(m,TEC,.95,FELTRO);return q,m,f
def encosto(k,larg=.255,alt=.335):
    q=bloco((.066,larg,alt),.050,(3,76,92),4,cor=COU,rug=.5,tipo=COURO);x,y,z=q.V.T;u=np.abs(y)/larg;t=z/alt;m=(u<.612)&(x>.015)&(t<.70)&(t>-.96);f=lambda V:forma_encosto(np.array(V,float),larg,alt,k);q.V=f(q.V);q.pinta(m,TEC,.95,FELTRO);return q,m,f
def vivo(c,r=.0027):
    """o cordão forrado que fecha a emenda do couro com o tecido"""
    return tubo(c,r,len(c),6,cor=(.021,.021,.022),rug=.42,tipo=COURO,reto=True)
TOMB=.29
def banco(cy):
    sem=100 if cy>0 else 200
    q,m,g=assento(sem);a=lambda p:p.gira('y',-.11).mov((-.03,cy,.585));solto=lambda V:a(Peca(np.array(V,float),[(0,1,2)])).V
    a(q);f,c=separa(q,m);EST.append(f);CAB.append(c);L,Cc,T_=.262,.27,.078
    beira=lambda u,v,n=70:[(x,u*L,T_) for x in np.linspace(*v,n)]
    p=g(beira(-.606,(-.215,.216))+[(.216,y,T_) for y in np.linspace(-.150,.150,40)]+beira(.606,(.216,-.215)));p[:,2]+=.0030;poe(vivo(solto(p)))
    for s in(-1,1):
        p=g(beira(s*.648,(-.215,.235),90));p[:,2]+=.0004;pontos(solto(p),(0,-s*.35,1))
        for v in(.888,.922):p=g(beira(s*v,(-.21,.22),90));p[:,2]+=.0004;pontos(solto(p),(0,s*.3,1))
    e,m,g2=encosto(sem+50);b_=lambda p:p.gira('y',-TOMB).mov((-.330,cy,.905));solto2=lambda V:b_(Peca(np.array(V,float),[(0,1,2)])).V
    b_(e);f,c=separa(e,m);EST.append(f);CAB.append(c);L,A=.255,.335
    beira=lambda u,v,n=80:[(.066,u*L,z) for z in np.linspace(*v,n)]
    p=g2(beira(-.606,(-.30,.233))+[(.066,y,.233) for y in np.linspace(-.150,.150,40)]+beira(.606,(.233,-.30)));p[:,0]+=.0030;poe(vivo(solto2(p)))
    for s in(-1,1):
        p=g2(beira(s*.648,(-.29,.25),110));p[:,0]+=.0004;pontos(solto2(p),(1,-s*.4,.3))
        for v in(.888,.922):p=g2(beira(s*v,(-.27,.25),110));p[:,0]+=.0004;pontos(solto2(p),(1,s*.3,.3))
    p=g2([(.066,y,.2445) for y in np.linspace(-.150,.150,60)]);p[:,0]+=.0004;pontos(solto2(p),(1,0,.3))
    # apoio de cabeça, hastes, concha de trás, trilho e alavanca
    h=bloco((.044,.132,.088),.040,(3,44,30),4,cor=COU,rug=.5,tipo=COURO);u=h.V[:,1]/.132;hz=h.V[:,2].copy();fh=sm(0,.03,h.V[:,0]);m=(np.abs(u)<.70)&(h.V[:,0]>.02);h.V[:,0]+=.014*u**2-.006+fh*(-.006*np.exp(-((np.abs(u)-.70)/.05)**2)+(np.abs(u)>.72)*(franzido(hz,(np.abs(u)-.70)*.132,sem+80)+dobras(hz,(np.abs(u)-.85)*.132,sem+81,4,0,.05,.014,.005,.0014)));h.V[:,2]-=.012*u**2;h.pinta(m,TEC,.95,FELTRO);h.gira('y',-.20).mov((-.462,cy,1.315));f,c=separa(h,m);EST.append(f);CAB.append(c)
    for s in(-1,1):poe(tubo([(-.428,cy+s*.055,1.17),(-.452,cy+s*.055,1.26)],.0062,4,10,cor=ALU,rug=.18,tipo=METAL));poe(torno([(0,.012),(.013,.012),(.016,.006),(.016,-.01)],14,cor=ESC,rug=.4).gira('y',-TOMB).mov((-.424,cy+s*.055,1.205)))
    b=bloco((.012,.215,.27),.010,(2,10,10),2,cor=PAN,rug=.55,tipo=GRAO);b.V[:,1]*=1-.2*sm(.0,.27,b.V[:,2]);b.gira('y',-TOMB).mov((-.405,cy,.90));poe(b)
    po=bloco((.008,.17,.10),.007,(2,8,4),2,cor=(.02,.02,.021),rug=.9,tipo=FELTRO).gira('y',-TOMB).mov((-.40,cy,.76));poe(po)
    for s in(-1,1):
        t=bloco((.25,.020,.045),.016,(10,2,3),3,cor=ESC,rug=.45,tipo=GRAO);t.V[:,2]+=.012*(t.V[:,0]/.25)**2;t.mov((-.06,cy+s*.268,.515));poe(t);poe(bloco((.27,.018,.016),.004,(2,1,1),1,cor=(.10,.10,.105),rug=.4,tipo=METAL).mov((-.05,cy+s*.20,.385)))
        for dx in(-.2,.14):poe(bloco((.02,.012,.06),.004,(1,1,1),1,cor=ESC,rug=.5).mov((-.05+dx,cy+s*.20,.44)))
    fo=1 if cy>0 else -1;poe(bloco((.062,.010,.013),.009,(4,1,1),3,cor=ESC,rug=.35).mov((.05,cy+fo*.293,.525)));poe(torno([(0,.02),(.030,.018),(.034,.0)],20,cor=ESC,rug=.4,tipo=GRAO).gira('x',-fo*math.pi/2).mov((-.24,cy+fo*.283,.545)))
    poe(bloco((.016,.012,.055),.007,(1,1,2),2,cor=ESC,rug=.35).gira('y',-.25).mov((-.20,cy-fo*.292,.62)));poe(bloco((.013,.009,.010),.004,(1,1,1),2,cor=(.5,.015,.012),rug=.35).gira('y',-.25).mov((-.215,cy-fo*.292,.676)))
for cy in(.37,-.37):banco(cy)
# ---------------- banco de trás ----------------
q=bloco((.26,.64,.080),.055,(58,150,2),4,cor=COU,rug=.5,tipo=COURO);x,y,z=q.V.T;top=sm(-.02,.05,z);pos=[np.exp(-((y-c)/.17)**4) for c in(-.40,.40)];ce=np.exp(-(y/.12)**4)
gom=np.abs(np.sin(math.pi*(x+.26)/.104));lat=np.maximum(pos[0],pos[1]);dz=-.018*lat+.005*ce+.007*gom**.6*lat*(np.abs(x)<.21)-.025*sm(.15,.26,x)
meio_=1-sm(.185,.20,np.abs(y));fora_=sm(.605,.615,np.abs(y));dz+=meio_*(.006*np.abs(np.sin(math.pi*(x+.26)/.065))**.55+dobras(y,x,301,7,0,.15,.05,.007,.0016))+fora_*dobras(x,np.abs(y)-.625,302,6,0,.2,.02)
for c in(-.60,-.205,.205,.60):dz-=.010*np.exp(-((y-c)/.008)**2);dz+=(1-lat)*franzido(x,y-c,310+int(c*100))
def costura_tras(q_,eixo,h_):
    for s_ in(-1,1):
        for c in(.186,.619):
            i=np.linspace(-.20,.20,60)if eixo==2 else np.linspace(-.27,.27,80);L_=[]
            for v in i:
                d_=(q_.V[:,0 if eixo==2 else 2]-v)**2+(q_.V[:,1]-s_*c)**2+(q_.V[:,eixo]<h_)*9;L_.append(q_.V[np.argmin(d_)])
            p=np.array(L_);p[:,1]=s_*c;p[1:-1,eixo]=(p[:-2,eixo]+p[1:-1,eixo]*2+p[2:,eixo])/4;p[:,eixo]+=.0012;CT.append((p,s_))
CT=[]
q.V[:,2]+=dz*top;costura_tras(q,2,.03);m=(((np.abs(np.abs(y)-.4025))<.196)&(z>.02)&(x<.23));q.pinta(m,TEC,.95,FELTRO);q.gira('y',-.13).mov((-.95,0,.60))
for p,s_ in CT:pontos(Peca(p,[(0,1,2)]).gira('y',-.13).mov((-.95,0,.60)).V,(0,0,1))
f,c=separa(q,m);EST.append(f);CAB.append(c)
q=bloco((.070,.64,.33),.050,(3,150,74),4,cor=COU,rug=.5,tipo=COURO);x,y,z=q.V.T;fr=sm(-.02,.05,x);lat=np.exp(-((np.abs(y)-.40)/.17)**4);ce=np.exp(-(y/.12)**4);gom=np.abs(np.sin(math.pi*(z+.33)/.11));dx=-.018*lat+.006*ce+.007*gom**.6*lat*(np.abs(z)<.27)
meio_=1-sm(.185,.20,np.abs(y));fora_=sm(.605,.615,np.abs(y));dx+=meio_*(.006*np.abs(np.sin(math.pi*(z+.33)/.066))**.55+dobras(y,z,303,7,0,.15,.05,.007,.0016))+fora_*dobras(z,np.abs(y)-.625,304,7,0,.26,.02)
for c in(-.60,-.205,.205,.60):dx-=.010*np.exp(-((y-c)/.008)**2);dx+=(1-lat)*franzido(z,y-c,330+int(c*100))
CT=[]
q.V[:,0]+=dx*fr;costura_tras(q,0,.02);m=((np.abs(np.abs(y)-.4025))<.196)&(x>.02)&(np.abs(z)<.29);q.pinta(m,TEC,.95,FELTRO);q.gira('y',-.37).mov((-1.235,0,.905))
for p,s_ in CT:pontos(Peca(p,[(0,1,2)]).gira('y',-.37).mov((-1.235,0,.905)).V,(1,0,.3))
f,c=separa(q,m);EST.append(f);CAB.append(c)
for cy in(-.40,0,.40):
    h=bloco((.036,.115,.062),.033,(2,10,5),4,cor=COU,rug=.5,tipo=COURO);u=h.V[:,1]/.115;m=(np.abs(u)<.74)&(h.V[:,0]>.015);h.pinta(m,TEC,.95,FELTRO);h.gira('y',-.32).mov((-1.385,cy,1.262));f,c=separa(h,m);EST.append(f);CAB.append(c)
    for s in(-1,1):poe(tubo([(-1.345,cy+s*.045,1.16),(-1.372,cy+s*.045,1.225)],.0055,3,8,cor=ALU,rug=.18,tipo=METAL))
for cy in(-.17,.17,-.62):poe(bloco((.012,.011,.04),.006,(1,1,2),2,cor=ESC,rug=.35).gira('y',-.5).mov((-1.055,cy,.715)));poe(bloco((.010,.008,.007),.003,(1,1,1),1,cor=(.5,.015,.012),rug=.35).gira('y',-.5).mov((-1.075,cy,.755)))
# prateleira do porta-malas
poe(bloco((.17,.60,.010),.008,(3,6,1),2,cor=(.03,.03,.031),rug=.95,tipo=FELTRO).mov((-1.56,0,1.03)))
# ---------------- painel ----------------
ys=np.linspace(-.755,.755,76);nv=34;P=[]
for y in ys:
    ay=abs(y);xf=.86-.24*(ay/.74)**2.2;cen=math.exp(-(y/.17)**4);clu=math.exp(-((y-.37)/.19)**4);lado=sm(.60,.75,ay)
    pr=np.array([(xf+.03,.955),(xf,.985),(xf-.08,.998),(.56-.02*cen,1.000+.004*clu),(.495-.02*cen-.01*clu,.996+.002*clu),(.462-.022*cen-.012*clu,.978),(.455-.024*cen-.010*clu,.955),(.468-.022*cen,.935),(.488-.020*cen,.915),(.490-.022*cen,.870),(.484-.026*cen,.845),(.470-.030*cen,.825),(.462-.030*cen,.790),(.480-.028*cen,.720),(.520-.026*cen,.640),(.570-.03*cen,.575),(.66,.53)],float)
    pr[:,1]-=.018*lado;pr[:,0]+=.028*lado;P.append(np.stack([*(lambda c:(c[:,0],np.full(nv,y),c[:,1]))(spline(pr,nv))],1))
q=grade_(P,cor=PAN,rug=.60,tipo=GRAO);z=q.V[:,2];faixa_=(z>.868)&(z<.925)&(q.V[:,0]<.62);q.pinta(z<.868,ESC,.6,GRAO);poe(q);PAINEL=q
# costura dupla na borda do painel
for zz in(4,5):
    c=np.array([P[i][int(6.1+zz*1.75)] for i in range(len(ys))]);pontos(c+[-.001,0,.0016],(-.45,0,.9),.0095,.006)
# friso de alumínio escovado que atravessa o painel
pr=np.array([[ (np.interp(y,ys,[p[17,0] for p in P])-.004,y,zz) for zz in(.876,.879,.917,.920)] for y in np.linspace(-.72,.72,60)]);pr[:,[0,3],0]+=.010;poe(grade_(pr,cor=(.30,.31,.33),rug=.34,tipo=METAL))
xf=lambda y,z:float(np.interp(z,[p[2] for p in P[int(np.argmin(abs(ys-y)))][::-1]],[p[0] for p in P[int(np.argmin(abs(ys-y)))][::-1]]))
def saida(y,larg,z=.897,alt=.026):
    """saída de ar: moldura, fundo e aletas"""
    x=xf(y,z)-.006;poe(bloco((.012,larg,alt),.010,(1,6,2),3,cor=PIANO,rug=.12).mov((x,y,z)));poe(bloco((.004,larg-.008,alt-.007),.003,(1,1,1),1,cor=(.003,.003,.003),rug=.9).mov((x-.0095,y,z)))
    for k in range(4):poe(bloco((.007,larg-.009,.0016),.0014,(1,2,1),1,cor=(.03,.03,.032),rug=.4).gira('y',.25).mov((x-.014,y,z-.0145+k*.0097)))
    poe(bloco((.006,.005,.009),.003,(1,1,1),2,cor=ALU,rug=.25,tipo=METAL).mov((x-.021,y,z)))
for y,l in((.655,.052),(-.655,.052),(.105,.062),(-.105,.062)):saida(y,l)
# quadro de instrumentos: capota e tela
n=40;a=np.linspace(-1,1,n);cap=[]
for t in a:
    y=.37+.178*t;alt=.082*(1-abs(t)**3.4);cap.append([(.60,y,.985+alt*.55),(.52,y,1.0+alt*.98),(.455,y,1.003+alt),(.446,y,.999+alt),(.449,y,.994+alt*.96),(.50,y,.99+alt*.86)])
poe(grade_(np.array(cap),cor=PAN,rug=.62,tipo=GRAO));pontos(np.array([c[2] for c in cap])+[.012,0,.0012],(0,0,1),.0095,.006)
TELAS=[]
def quadro(x,l,h):
    a,b=.10,.10;V=np.array([(0,l,-h),(0,-l,-h),(0,-l,h),(0,l,h)],float);R1=np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]]);R2=np.array([[math.cos(b),-math.sin(b),0],[math.sin(b),math.cos(b),0],[0,0,1]]);return V@R1.T@R2.T+[x,0,1.317]
def tela(c,larg,alt,incl,uv,moldura=.007,esp=.008):
    """vidro da tela com a imagem em uv=(u0,v0,u1,v1)"""
    X=np.array([math.cos(incl),0,math.sin(incl)]);Z=np.array([-math.sin(incl),0,math.cos(incl)]);Y=np.array([0,1.,0]);c=np.array(c,float)
    poe(bloco((esp,larg+moldura,alt+moldura),.0075,(1,6,4),3,cor=PIANO,rug=.10).base(X,Y,Z,c+X*esp));k=c-X*.0008;V=[k+Y*larg-Z*alt,k-Y*larg-Z*alt,k-Y*larg+Z*alt,k+Y*larg+Z*alt];u0,v0,u1,v1=uv;TELAS.append((np.array(V),np.array([(u0,v0),(u1,v0),(u1,v1),(u0,v1)]),-X))
tela((.508,.37,1.034),.132,.036,.22,(0,.5,.5,1),.010)
tela((.425,-.015,1.062),.128,.072,.16,(.5,.5,1,1))
poe(bloco((.02,.05,.03),.008,(1,1,1),2,cor=ESC,rug=.5).mov((.455,-.015,.985)))
# comandos do ar, partida, porta-luvas
for y in(-.115,-.015,.085):
    x=xf(y,.80);k=torno([(0,.026),(.0185,.026),(.0205,.023),(.0215,.002),(.027,.0),(.027,-.006)],30,cor=ESC,rug=.35);k.pinta(k.V[:,2]>.0225,ALU,.22,METAL);k.pinta(k.V[:,2]<.003,PIANO,.15);k.gira('y',-math.pi/2+.12).mov((x-.001,y,.80));poe(k)
for i in range(7):
    y=-.135+i*.040;x=xf(y,.755);poe(bloco((.005,.0165,.0085),.0035,(1,2,1),2,cor=PIANO,rug=.2).gira('y',-.1).mov((x-.002,y,.755)))
x=xf(.215,.845);poe(torno([(0,.006),(.012,.006),(.014,.004),(.0145,0)],24,cor=(.05,.05,.052),rug=.25).gira('y',-math.pi/2).mov((x-.002,.205,.845)))
pl=bloco((.012,.205,.082),.012,(1,14,6),3,cor=ESC,rug=.6,tipo=GRAO).gira('y',.22).mov((.466,-.44,.735));poe(pl);poe(bloco((.006,.045,.008),.004,(1,2,1),2,cor=PIANO,rug=.2).mov((.440,-.44,.795)))
# ---------------- volante ----------------
Rv=np.array([(0,1,0),(.4357,0,.9),(-.9,0,.4357)]);Cv=np.array((.36,.37,.95))   # colunas locais: x=esquerda, y=cima do aro, z=para o motorista
def vol(q):return q.base(Rv[0]*-1,Rv[1],Rv[2],Cv)
a=np.linspace(0,2*math.pi,96,endpoint=False);b=np.linspace(0,2*math.pi,16,endpoint=False);P_=[]
for t in a:
    d=np.array([math.cos(t),math.sin(t)]);R=.178*(1-.055*sm(.80,1,-d[1]));g=.0165+.0030*sum(math.exp(-((math.remainder(t-c,2*math.pi))/.20)**2) for c in(math.radians(35),math.radians(145)))-.0008*(abs(math.remainder(t-math.pi/2,2*math.pi))<.1)
    P_.append([(d[0]*(R+g*math.cos(w)),d[1]*(R+g*math.cos(w)),g*1.08*math.sin(w)) for w in b])
q=grade_(np.array(P_),True,True,cor=(.020,.020,.021),rug=.46,tipo=COURO);poe(vol(q))
c=Peca([(math.cos(t)*.1645*(1-.055*sm(.8,1,-math.sin(t))),math.sin(t)*.1645*(1-.055*sm(.8,1,-math.sin(t))),.0085) for t in np.linspace(0,2*math.pi,150)],[(0,1,2)]);vol(c);pontos(c.V,Rv[2],.010,.0062)
al=bloco((.066,.052,.022),.020,(12,10,3),4,cor=(.014,.014,.015),rug=.55,tipo=GRAO);x,y,z=al.V.T;al.V[:,0]*=1-.30*sm(.0,-.052,y);al.V[:,2]+=.010*(1-(x/.066)**2)*(1-(y/.052)**2)*(z>0);al.mov((0,-.004,.004));poe(vol(al))
poe(vol(torno([(0,.0345),(.0155,.0345),(.0185,.033),(.0195,.030)],36,cor=ALU,rug=.16,tipo=METAL).mov((0,.004,.004))));poe(vol(torno([(0,.0355),(.0150,.0352),(.0152,.034)],36,cor=(.35,.008,.010),rug=.25).mov((0,.004,.004))))
for s in(-1,1):
    r=bloco((.052,.019,.009),.008,(10,4,1),3,cor=PIANO,rug=.16);x=r.V[:,0]/.052;r.V[:,1]*=1+.35*x*s;r.V[:,2]+=-.006*x*s;r.mov((s*.112,.002,.006));poe(vol(r))
    f=bloco((.046,.0016,.0025),.0012,(8,1,1),1,cor=ALU,rug=.2,tipo=METAL).mov((s*.112,-.0215,.012));poe(vol(f))
    for i in range(2):
        for j in range(2):poe(vol(bloco((.0085,.0058,.0025),.002,(1,1,1),2,cor=(.035,.035,.037),rug=.4).mov((s*(.095+.024*i),.0085-.0145*j,.0155))))
r=bloco((.017,.050,.008),.007,(4,8,1),3,cor=(.35,.36,.38),rug=.26,tipo=METAL);r.V[:,0]*=1+.25*r.V[:,1]/-.05;r.mov((0,-.112,.004));poe(vol(r))
poe(vol(torno([(.034,-.085),(.040,-.03),(.050,-.018),(.058,-.012)],24,cor=ESC,rug=.6,tipo=GRAO)))
cs=bloco((.055,.045,.075),.022,(3,3,3),3,cor=ESC,rug=.6,tipo=GRAO).mov((0,-.004,-.135));poe(vol(cs))
for s in(-1,1):poe(vol(tubo([(s*.03,.012,-.052),(s*.085,.022,-.050),(s*.150,.030,-.046)],[.0055,.0055,.009],10,10,cor=ESC,rug=.45)))
# ---------------- console, câmbio, freio ----------------
n=30;P=[]
for x in np.linspace(.56,-.30,n):
    alt=np.interp(x,[-.30,-.06,.05,.30,.45,.56],[.615,.615,.605,.625,.70,.78]);w=np.interp(x,[-.3,.1,.56],[.100,.112,.135]);P.append([(x,s*w_,z_) for s,w_,z_ in((1,w+.015,.37),(1,w+.006,.50),(1,w,alt-.028),(1,w-.006,alt-.008),(1,w-.020,alt),(0,0,alt+.0005),(-1,w-.020,alt),(-1,w-.006,alt-.008),(-1,w,alt-.028),(-1,w+.006,.50),(-1,w+.015,.37))])
poe(grade_(np.array(P)[::-1],cor=PAN,rug=.6,tipo=GRAO));poe(Peca([(x_,s*w_,z_) for x_,w_,z_ in((-.30,.115,.37),(-.30,.10,.615)) for s in(-1,1)],[(0,2,1),(1,2,3)],PAN,.6,GRAO))
poe(bloco((.150,.082,.006),.005,(6,6,1),2,cor=PIANO,rug=.10).gira('y',-.05).mov((.20,0,.617)))
b=torno([(.044,0),(.040,.012),(.041,.018),(.031,.030),(.032,.036),(.022,.048),(.0135,.062),(.010,.075)],22,cor=(.018,.018,.018),rug=.7,tipo=COURO);b.V[:,0]*=1.25;b.mov((.235,0,.622));poe(b)
poe(torno([(.054,0),(.054,.004),(.050,.0065),(.046,.004)],30,cor=ALU,rug=.2,tipo=METAL).mov((.235,0,.621)));poe(tubo([(.235,0,.69),(.224,0,.745)],.0065,3,10,cor=ALU,rug=.18,tipo=METAL))
m_=bloco((.021,.021,.032),.020,(3,3,4),5,cor=COU,rug=.42,tipo=COURO);m_.V[:,:2]*=(1+.16*(m_.V[:,2:3]/.032));m_.gira('y',-.18).mov((.220,0,.765));poe(m_);poe(torno([(0,.0),(.013,-.001),(.0145,-.004)],20,cor=ALU,rug=.2,tipo=METAL).gira('y',-.18).mov((.2142,0,.7985)))
for y in(-.034,.034):
    poe(torno([(.0,-.045),(.030,-.045),(.033,.001),(.038,.003),(.039,-.001)],28,cor=(.012,.012,.013),rug=.5).mov((.095,y*1.15,.614)));poe(torno([(.0345,.0025),(.0375,.0045),(.0395,.002)],28,cor=ALU,rug=.2,tipo=METAL).mov((.095,y*1.15,.614)))
poe(bloco((.016,.013,.006),.004,(1,1,1),2,cor=(.03,.03,.031),rug=.3).mov((.155,.06,.627)))
br=bloco((.135,.086,.030),.022,(44,30,2),4,cor=COU,rug=.5,tipo=COURO);bx,by,bz=br.V.T.copy();br.V[:,2]+=.006*(1-(by/.086)**2)+sm(0,.02,bz)*(-.0035*np.exp(-((np.abs(by)-.066)/.004)**2)+franzido(bx,np.abs(by)-.066,401,.0010,.014)+dobras(bx,by,402,5,0,.10,.045,.007,.0014));br.mov((-.150,0,.655));poe(br)
for s in(-1,1):pontos([(x_,s*.062,.6885) for x_ in np.linspace(-.262,-.04,30)],(0,0,1))
# ---------------- portas ----------------
def porta(x0,x1,frente):
    cx,h=(x0+x1)/2,(x1-x0)/2;q=bloco((h,.030,.300),.022,(80,2,56),3,cor=PAN,rug=.62,tipo=GRAO);x,y,z=q.V.T;den=sm(.005,.02,-y);t=z/.3;forro=sm(-.25,-.21,t)*(1-sm(.42,.46,t));alma=.011*np.sin(np.clip((t+.25)/.71,0,1)*math.pi)**.5+forro*(franzido(x,(t-.47)*.3,501)+franzido(x,(t+.25)*.3,502)+dobras(x,z-.03,503,8,-.05,h*.8,.05,.008,.0017))
    d=.018*sm(.62,.98,t)+.010*sm(-.35,-.75,t)*0-.008*np.exp(-((t-.50)/.035)**2)-.007*np.exp(-((t+.28)/.03)**2)+alma;q.V[:,1]-=d*den;q.pinta((t<.47)&(t>-.25)&(y<-.02),(.024,.024,.026),.55,COURO);q.pinta(t<-.31,ESC,.6,GRAO);q.mov((cx,.762,.680));par(q)
    ab=bloco((h*.56,.034,.024),.020,(12,3,2),4,cor=COU,rug=.5,tipo=COURO);ab.V[:,2]+=.018*sm(.0,h*.56,ab.V[:,0]);ab.mov((cx-.02,.712,.735));par(ab)
    k=bloco((h*.30,.010,.012),.007,(6,1,1),2,cor=PIANO,rug=.14).gira('y',-.09).mov((cx+h*.32,.700,.768));par(k)
    for i in range(3 if frente else 1):par(bloco((.013,.0062,.0045),.003,(1,1,1),2,cor=(.045,.045,.048),rug=.35).gira('y',-.09).mov((cx+h*.18+i*.036,.700,.779+i*.0035)))
    par(bloco((.052,.009,.022),.009,(4,1,2),3,cor=PIANO,rug=.2).mov((cx+h*.55,.730,.875)));par(tubo([(cx+h*.55-.032,.722,.878),(cx+h*.55,.711,.876),(cx+h*.55+.034,.720,.874)],.0062,8,8,cor=ALU,rug=.2,tipo=METAL))
    sp=torno([(0,.004),(.050,.0045),(.066,.003),(.070,.006),(.075,.0055),(.078,0)],36,cor=(.012,.012,.013),rug=.7,tipo=GRAO);sp.pinta(np.hypot(sp.V[:,0],sp.V[:,1])>.067,(.06,.06,.062),.3);sp.gira('x',math.pi/2).mov((cx+h*.55 if frente else cx,.730,.505));par(sp)
    pk=bloco((h*.5,.022,.050),.014,(8,1,3),3,cor=ESC,rug=.6,tipo=GRAO).mov((cx-h*.30,.716,.455));par(pk)
    c=[(cx+v*h*.92,.726,.832) for v in np.linspace(-1,1,40)];n0=len(COST);pontos(c,(0,-1,0));COST.extend([p.esp() for p in COST[n0:]])
    par(bloco((h*.99,.018,.016),.010,(12,1,1),2,cor=ESC,rug=.6,tipo=GRAO).mov((cx,.762,.990)))
porta(-.33,.60,True);porta(-1.08,-.42,False)
# ---------------- colunas, cintos, teto ----------------
par(bloco((.050,.016,.31),.014,(2,1,6),2,cor=(.055,.055,.057),rug=.7,tipo=GRAO).mov((-.375,.760,.70)))
cb=bloco((.036,.013,.21),.012,(2,1,8),2,cor=(.20,.197,.19),rug=.8,tipo=GRAO);cb.V[:,1]-=.165*(cb.V[:,2]+.21)/.42*.95;cb.mov((-.372,.768,1.195));par(cb)
for s in(1,-1):
    k=lambda *p:[(x_,s*y_,z_) for x_,y_,z_ in p]
    f=fita(k((-.372,.640,1.318),(-.374,.690,1.10),(-.380,.728,.85),(-.385,.742,.48)),.046,(1,0,0),cor=(.030,.030,.032),rug=.8,tipo=FELTRO);poe(f)
    poe(bloco((.030,.006,.020),.005,(2,1,2),2,cor=ESC,rug=.35).gira('x',s*.25).mov((-.372,s*.634,1.322)));poe(bloco((.020,.004,.028),.003,(1,1,1),1,cor=ALU,rug=.2,tipo=METAL).mov((-.379,s*.716,.93)))
    vi=bloco((.058,.150,.007),.007,(4,8,1),2,cor=(.27,.265,.25),rug=.9,tipo=FELTRO).gira('y',.13).mov((.075,s*.36,1.398));poe(vi)
    pg=tubo(k((-.02,.60,1.372),(-.05,.572,1.352),(-.13,.565,1.350),(-.21,.572,1.352),(-.24,.60,1.372)),.0085,18,8,cor=(.25,.245,.235),rug=.6);poe(pg)
er=bloco((.013,.112,.032),.012,(1,12,3),4,cor=ESC,rug=.35).gira('y',.10).gira('z',.10).mov((.255,.0,1.318));poe(er)
_r=bloco((.0012,.104,.025),.001,(1,1,1),1).gira('y',.10).gira('z',.10);TELAS.append((quadro(.2392,.103,.0245),np.array([(0,0),(1,0),(1,.5),(0,.5)]),np.array([-1.,0,0])));poe(tubo([(.27,.0,1.33),(.31,0,1.362),(.33,0,1.378)],[.007,.007,.017],6,10,cor=ESC,rug=.4))
poe(bloco((.075,.055,.012),.010,(3,3,1),2,cor=(.27,.265,.25),rug=.8).mov((.09,0,1.415)));poe(bloco((.022,.034,.004),.003,(1,1,1),1,cor=(.7,.7,.66),rug=.3).mov((.07,0,1.4025)))
# ---------------- assoalho, tapetes, pedais ----------------
x0,x1,yy,z0,z1=-1.62,.74,.752,.345,.62
poe(Peca([(x0,-yy,z0),(x1,-yy,z0),(x1,yy,z0),(x0,yy,z0),(x0,-yy,z1),(x1,-yy,z1),(x1,yy,z1),(x0,yy,z1)],[(0,1,2),(0,2,3),(0,4,5),(0,5,1),(3,2,6),(3,6,7),(1,5,6),(1,6,2),(0,3,7),(0,7,4)],CARP,.95,FELTRO))
par(bloco((.23,.19,.006),.005,(6,5,1),2,cor=(.012,.012,.013),rug=.9,tipo=FELTRO).mov((.40,.40,.356)));par(bloco((.15,.21,.006),.005,(4,5,1),2,cor=(.012,.012,.013),rug=.9,tipo=FELTRO).mov((-.56,.40,.356)))
for y,w,z in((.30,.022,.46),(.40,.030,.48)):poe(bloco((.006,w,.034),.005,(1,2,2),2,cor=(.03,.03,.032),rug=.7).gira('y',.5).mov((.60,y,z)))
