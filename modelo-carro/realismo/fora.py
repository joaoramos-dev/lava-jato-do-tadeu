"""Detalhes de fora: rodas, pneus, freios, faróis, grade, limpadores, emblema, placa da casa."""
from kit import *
PNEU,COLMEIA,LENTE=5,6,7
from mathutils import Vector
from mathutils.bvhtree import BVHTree
FO=[];LUZ=[];LOGO=[]
RF,RT,RZ=1.27,-1.27,.315
CROMO=(.62,.63,.65);USIN=(.80,.81,.83);GRAF=(.12,.123,.13);PT=(.013,.0135,.0145);BOR=(.010,.010,.0105)
def detalhes(casca,lisa):
    """casca: (V,F) da lataria, para apoiar as peças nela"""
    T=BVHTree.FromPolygons([tuple(v) for v in casca[0]],[tuple(int(i) for i in f) for f in casca[1]],all_triangles=True)
    TL=BVHTree.FromPolygons([tuple(v) for v in lisa[0]],[tuple(int(i) for i in f) for f in lisa[1]],all_triangles=True)
    def em(o,d,T=T):
        h=T.ray_cast(Vector(o),Vector(d).normalized());n=np.array(h[1]);d=np.array(d,float);return np.array(h[0]),(n if n@d<0 else -n)
    def assenta(q,o,d,up=(0,0,1),fora=0,mist=1.):
        """encosta a peça (eixo z para fora) onde o raio bate"""
        p,n=em(o,d);n=n*mist-np.array(d,float)/np.linalg.norm(d)*(1-mist);n/=np.linalg.norm(n);x=np.cross(up,n);x/=np.linalg.norm(x);return q.base(x,np.cross(n,x),n,p+n*fora)
    # ---- roda (eixo z local = lado de fora) ----
    W=.105;R=[]
    aro=torno([(.205,-W+.03),(.226,-W+.012),(.236,-W+.004),(.239,-W+.010),(.232,-W+.03),(.214,-W+.045),(.206,-.02),(.210,W-.050),(.2185,W-.030),(.2255,W-.016),(.2300,W-.004),(.2350,W+.0015),(.2385,W-.001),(.2390,W-.007),(.2350,W-.013)],72,cor=GRAF,rug=.32,tipo=METAL);r=np.hypot(aro.V[:,0],aro.V[:,1]);aro.pinta((aro.V[:,2]>W-.0165)&(r<.2375),USIN,.16);R.append(aro)
    face=lambda r:W-.0165-.030*(1-np.clip((r-.03)/.195,0,1)**1.7)
    for i in range(5):
        for s in(-1,1):
            P=[]
            for r in np.linspace(.030,.2235,22):
                k=(r-.03)/.1935;t=s*(.0105+.0265*k**1.15+.010*max(0,k-.86)/.14);w=.0070+.0018*k+.0075*max(0,(k-.88)/.12)**2+.004*(1-k)**4;y=face(r);e=.030-.006*k
                P.append([(r,t-w-.0035,y-e),(r,t-w-.0015,y-.0045),(r,t-w,y-.0008),(r,t-w+.0012,y),(r,t+w-.0012,y),(r,t+w,y-.0008),(r,t+w+.0015,y-.0045),(r,t+w+.0035,y-e)])
            q=grade_(np.array(P),cor=GRAF,rug=.32,tipo=METAL);j=np.tile(np.arange(8),22);q.pinta((j>1)&(j<6),USIN,.16);q.gira('z',2*math.pi*i/5+math.pi/2);R.append(q)
        a=2*math.pi*i/5+math.pi/2+math.pi/5;b=torno([(0,.012),(.0055,.012),(.0062,.011),(.0062,0)],6,cor=(.35,.35,.36),rug=.25,tipo=METAL).mov((.0385*math.cos(a),.0385*math.sin(a),face(.0385)-.012));R.append(b);R.append(torno([(.0068,.0),(.0105,.002),(.0115,-.012)],16,cor=GRAF,rug=.35,tipo=METAL).mov((.0385*math.cos(a),.0385*math.sin(a),face(.0385)-.004)))
    R.append(torno([(.0265,face(.03)+.001),(.034,face(.034)),(.052,face(.05)-.003),(.058,face(.05)-.010),(.060,W-.085)],40,cor=GRAF,rug=.32,tipo=METAL));R.append(torno([(0,face(.03)+.0045),(.020,face(.03)+.004),(.0245,face(.03)+.002),(.0265,face(.03)-.002)],32,cor=PT,rug=.18));R.append(torno([(0,face(.03)+.0052),(.0085,face(.03)+.005),(.0095,face(.03)+.004)],24,cor=(.50,.010,.012),rug=.25))
    R.append(tubo([(.206,.012,W-.045),(.198,.012,W-.028),(.193,.012,W-.016)],.0032,4,8,cor=(.02,.02,.02),rug=.5))
    # ---- pneu ----
    pf=[(.2325,-W+.012),(.246,-W+.002),(.262,-W-.004),(.283,-W-.005),(.299,-W+.004),(.3085,-W+.016),(.3128,-W+.032),(.3142,-.0445),(.3142,-.0405),(.3075,-.0395),(.3075,-.0315),(.3148,-.0305),(.3150,-.0045),(.3080,-.0035),(.3080,.0035),(.3150,.0045),(.3148,.0305),(.3075,.0315),(.3075,.0395),(.3142,.0405),(.3142,.0445),(.3128,W-.032),(.3085,W-.016),(.299,W-.004),(.2915,W+.0035),(.2895,W+.0062),(.2872,W+.0045),(.270,W+.0052),(.2562,W+.0030),(.2545,W+.0050),(.2515,W+.0030),(.243,W-.001),(.2325,W-.012)]
    pn=torno(pf,80,cor=BOR,rug=.78,tipo=PNEU);R.append(pn)
    # ---- disco e pinça ----
    di=[torno([(.045,.020),(.078,.020),(.083,.016),(.084,.010),(.147,.010),(.1500,.008),(.1500,.002),(.147,.000),(.05,.0)],56,cor=(.30,.30,.31),rug=.30,tipo=METAL)]
    di[0].pinta(np.hypot(di[0].V[:,0],di[0].V[:,1])<.0835,(.06,.06,.063),.55)
    for cx in(RF,RT):
        for s in(1,-1):
            g=.2+cx
            for q in R:
                k=Peca(q.V.copy(),q.F);k.C=q.C.copy();k.T=q.T.copy();k.gira('z',g);k.V=np.stack([k.V[:,0],k.V[:,2]*s,k.V[:,1]],1)+[cx,s*.745,RZ];k.F=k.F if s<0 else k.F[:,::-1];FO.append(k)
            for q in di:
                k=Peca(q.V.copy(),q.F);k.C=q.C.copy();k.T=q.T.copy();k.V=np.stack([k.V[:,0],k.V[:,2]*s,k.V[:,1]],1)+[cx,s*.757,RZ];k.F=k.F if s<0 else k.F[:,::-1];FO.append(k)
            P=[]   # pinça vermelha abraçando o disco por trás
            a0=math.pi*.98 if cx>0 else math.pi*.02
            for t in np.linspace(-.42,.42,14):
                ex=math.sqrt(max(0,1-(abs(t)/.46)**6));P.append([(rr*math.cos(a0+t),yy,rr*math.sin(a0+t)) for rr,yy in((.100,.036*ex+.01),(.104,.044*ex+.008),(.150,.044*ex+.008),(.163,.036*ex+.008),(.165,.0),(.163,-.02),(.100,-.02))])
            k=grade_(np.array(P),cor=(.42,.010,.010),rug=.30);k.V=k.V*[1,s,1]+[cx,s*.757,RZ];k.F=k.F if s>0 else k.F[:,::-1];FO.append(k)
    # ---- faróis: projetores com lente, refletor em gomos ----
    for y,z in((.60,.722),(.70,.745)):
        for s in(1,-1):
            for q in(torno([(.0245,.0005),(.0262,.0035),(.0225,.0042),(.0205,.0015),(.0195,-.001)],30,cor=CROMO,rug=.12,tipo=METAL),torno([(0,.0095),(.008,.0088),(.0145,.0062),(.0185,.0022),(.0200,-.001)],28,cor=(.05,.06,.075),rug=.02,tipo=LENTE),):FO.append(assenta(q,(3,s*y,z),(-1,0,0),fora=.0006,mist=.65))
    # ---- grade: lâminas, friso, emblema ----
    def fio(us,z,r,cor,rug,tipo,fora=0,achata=1,lados=8):
        p=[]
        for u in us:
            h,n=em((3,u,z),(-1,0,0));p.append(h+n*fora)
        p=np.array(p);p[:,0]=np.convolve(np.pad(p[:,0],3,mode='edge'),np.ones(7)/7,'valid');FO.append(tubo(p,r,len(us)*2,lados,achata,cor=cor,rug=rug,tipo=tipo))
    us=np.linspace(-.415,.415,40);fio(us,.695,.0042,PT,.25,0,-.004);fio(us,.679,.0032,PT,.25,0,-.004);fio(us,.711,.0032,PT,.25,0,-.004)
    for z in(.335,.375,.485):fio(np.linspace(-.50,.50,40),z,.0065,(.020,.020,.021),.35,0,-.022)
    fio(np.linspace(-.545,.545,44),.292,.0045,CROMO,.16,METAL,.001)
    for q in(torno([(.0305,.0),(.0335,.0055),(.0385,.0055),(.0405,.0)],40,cor=CROMO,rug=.10,tipo=METAL),torno([(0,.0045),(.030,.0035),(.0325,.0)],40,cor=PT,rug=.12)):FO.append(assenta(q,(3,0,.695),(-1,0,0),fora=.004))
    FO.append(assenta(bloco((.019,.0036,.002),.0015,(1,1,1),1,cor=CROMO,rug=.12,tipo=METAL).mov((0,.0095,0)),(3,0,.695),(-1,0,0),fora=.0095));FO.append(assenta(bloco((.0036,.0135,.002),.0015,(1,1,1),1,cor=CROMO,rug=.12,tipo=METAL).mov((0,-.004,0)),(3,0,.695),(-1,0,0),fora=.0095))
    for q in(torno([(.0305,.0),(.0335,.0055),(.0385,.0055),(.0405,.0)],40,cor=CROMO,rug=.10,tipo=METAL),torno([(0,.0045),(.030,.0035),(.0325,.0)],40,cor=PT,rug=.12)):FO.append(assenta(q,(-3,0,.985),(1,0,0),fora=.001))
    for y in(-.50,-.20,.20,.50):FO.append(assenta(torno([(0,.0012),(.0088,.0012),(.0098,.0)],18,cor=(.10,.11,.12),rug=.35),(3,y,.585),(-1,0,0),fora=.0004))
    # faróis de neblina
    for s in(1,-1):
        for q in(torno([(.0235,.0),(.026,.004),(.0215,.0045),(.0195,.0)],26,cor=CROMO,rug=.15,tipo=METAL),torno([(0,.0065),(.010,.0055),(.0195,.0015)],24,cor=(.20,.21,.22),rug=.05,tipo=LENTE)):FO.append(assenta(q,(3,s*.702,.445),(-1,0,0),fora=.0015,mist=.6))
    # ---- limpadores ----
    for ya,yb,yp in((.10,.64,.44),(-.52,.02,-.13)):
        p=[];
        for t in np.linspace(0,1,14):
            y=ya+(yb-ya)*t;h,n=em((2.2,y,1.062+.020*math.sin(math.pi*t)),(-1,0,0),TL);p.append((h,n))
        FO.append(tubo([h+n*.007 for h,n in p],.0048,28,6,1.6,cor=(.012,.012,.012),rug=.5));FO.append(tubo([h+n*.015 for h,n in p[1:-1]],.0040,24,6,1,cor=PT,rug=.35))
        h,n=p[7];b,nb=em((h[0]+.075,yp-.09,1.4),(0,0,-1),TL);FO.append(tubo([b+[0,0,.004],b+[-.02,.01,.022],(b+h)/2+n*.030,h+n*.020],[.012,.0085,.0060,.0045],16,8,.8,cor=PT,rug=.35));FO.append(torno([(0,.018),(.012,.017),(.0155,.010),(.017,-.01)],18,cor=PT,rug=.4).mov(b))
    # ---- antena, escape, esguicho, refletores ----
    a=[];
    for t in np.linspace(0,1,12):
        l=.013*math.sin(math.pi*min(1,t*1.15+.06))**.6+.001;al=.052*(1-(1-t)**2.2)*(1 if t<.8 else 1-((t-.8)/.2)**2*.95);a.append([(-1.16-t*.15,y_*l,al*z_-.004) for y_,z_ in((1,0),(.9,.45),(.45,.92),(0,1),(-.45,.92),(-.9,.45),(-1,0))])
    q=grade_(np.array(a),cor=PT,rug=.14);h,_=em((-1.22,0,3),(0,0,-1));q.V[:,2]+=h[2]-.004;FO.append(q)
    for s in(1,-1):FO.append(torno([(.030,.0),(.033,.004),(.033,.07),(.029,.071),(.027,.05),(.026,.0)],28,cor=(.34,.34,.35),rug=.16,tipo=METAL).gira('y',-math.pi/2).mov((-1.885,s*.46,.262)))
    for s in(1,-1):
        FO.append(assenta(bloco((.055,.011,.003),.0028,(2,1,1),2,cor=(.35,.006,.008),rug=.12,tipo=LENTE),(-3,s*.56,.425),(1,0,0),fora=.001))
        b=bloco((.045,.0032,.0045),.003,(6,1,1),2,cor=(.55,.16,.01),rug=.12,tipo=LENTE).gira('z',-s*.12).mov((.612,s*.955,1.066));FO.append(b)
    # frisos cromados na base dos vidros laterais
    for s in(1,-1):
        p=[]
        for x in np.linspace(.60,-1.30,60):
            h,n=em((x,s*3,1.0055),(0,-s,0),TL);p.append(h+n*.0015)
        FO.append(tubo(p,.0040,90,6,1.3,cor=CROMO,rug=.14,tipo=METAL))
    # ---- placa preta da casa, com o logo do letreiro ----
    for x,z,inc,s in((2.004,.43,-.05,1),(-1.973,.66,0,-1)):
        q=bloco((.0045,.202,.066),.004,(1,6,2),2,cor=(.0065,.0065,.007),rug=.22);k=torno([(0,.0008),(.0585,.0008),(.0590,.0)],48,cor=(1,1,1),rug=.3);k.gira('y',math.pi/2).mov((.0050,0,0));o=lambda p:p.gira('y',inc).gira('z',0 if s>0 else math.pi).mov((x,0,z))
        uv=np.stack([.5055+.0765*(k.V[:,1]/.0585),.548-.505*(k.V[:,2]/.0585)*1.0],1);FO.append(o(q));o(k);k.F=k.F if (np.cross(k.V[k.F[0][1]]-k.V[k.F[0][0]],k.V[k.F[0][2]]-k.V[k.F[0][0]])[0]>0)==(s>0) else k.F[:,::-1];LOGO.append((k,uv))
    return FO,LUZ,LOGO
