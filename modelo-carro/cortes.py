exec(open('carro.py').read())
# malha fina só onde há desenho pequeno
C.refinar(lambda P,N:(P[:,0]>1.45)&(P[:,2]>.62)&(P[:,2]<.84)&(np.abs(P[:,1])>.42),.020)
C.refinar(lambda P,N:(P[:,0]>1.5)&(P[:,2]>.33)&(P[:,2]<.56)&(np.abs(P[:,1])>.6),.024)
C.refinar(lambda P,N:(P[:,0]<-1.42)&(P[:,2]>.74)&(P[:,2]<.95)&(np.abs(P[:,1])>.38),.022)
# caixas de roda
for cx in(RF,RT):
    C.cortar(no_lado(lambda u,v,cx=cx:np.hypot(u-cx,v-RZ)-.375,.12),sempre('_'))
    C.cortar(no_lado(lambda u,v,cx=cx:np.hypot(u-cx,v-RZ)-.40,.12),so('plastico','pintura'))
# saia e base preta
C.cortar(lambda P,N:P[:,2]-(.235+.0*P[:,0]),so('plastico','pintura'))
# vidros laterais
lat=poli([(.60,1.015),(.10,1.335),(-.35,1.378),(-.85,1.365),(-1.17,1.315),(-1.36,1.12),(-1.30,1.03),(-.35,1.012)],.018)
C.cortar(no_lado(lambda u,v:lat(u,v)-.016,.3),so('borracha','pintura'))
C.cortar(no_lado(lat,.3),so('vidro','borracha'))
C.cortar(no_lado(seg((-.36,.9),(-.38,1.45),.028),.3),so('borracha','vidro'))
C.cortar(no_lado(seg((.33,.9),(.33,1.45),.010),.3),so('borracha','vidro'))
C.cortar(no_lado(seg((-1.10,.9),(-1.04,1.45),.020),.3),so('borracha','vidro'))
# para-brisa
pb=poli([(-.62,1.045),(.62,1.045),(.505,1.375),(.25,1.405),(-.25,1.405),(-.505,1.375)],.02)
frente=lambda g:lambda P,N:np.maximum(g(P[:,1],P[:,2]),np.maximum((.02-P[:,0]),(.25-N[:,0])*.3))
C.cortar(frente(lambda u,v:pb(u,v)-.018),so('borracha','pintura'))
C.cortar(frente(pb),so('vidro','borracha'))
# vigia
vg=poli([(-.55,1.055),(.55,1.055),(.47,1.33),(-.47,1.33)],.03)
tras=lambda g:lambda P,N:np.maximum(g(P[:,1],P[:,2]),np.maximum((P[:,0]+1.40),(.2+N[:,0])*.3))
C.cortar(tras(lambda u,v:vg(u,v)-.016),so('borracha','pintura'))
C.cortar(tras(vg),so('vidro','borracha'))
# frestas
G=.0032
pd=poli([(.72,.30),(.76,.60),(.74,.90),(.62,.985),(-.33,.985),(-.33,.30)],.03)
pt=poli([(-.40,.30),(-.40,.985),(-1.12,.99),(-1.06,.80),(-.90,.62),(-.82,.30)],.03)
lim=lambda P,N:(.25-np.abs(N[:,1]))*.3
xz=lambda g:lambda P,N:g(P[:,0],P[:,2])
for g in(pd,pt):C.faixa(xz(g),G,'pintura','fresta',lim)
C.faixa(xz(poli([(-1.40,.80),(-1.27,.80),(-1.27,.90),(-1.40,.90)],.022)),G*.7,'pintura','fresta',lambda P,N:np.maximum(lim(P,N),P[:,1]))
cap=poli([(.93,-.9),(.93,.60),(1.30,.65),(1.57,.575),(1.735,.42),(1.82,0),(1.84,-.9)],.03)
lc=lambda P,N:np.maximum((.35-N[:,2])*.3,.80-P[:,0])
C.faixa(lambda P,N:cap(P[:,0],ay(P)),G,'pintura','fresta',lc)
C.cortar(lambda P,N:np.maximum(cap(P[:,0],ay(P)),lc(P,N)),so('capo','pintura'))
tampa=poli([(-.505,1.385),(-.60,1.04),(-.60,.60),(.60,.60),(.60,1.04),(.505,1.385)],.03)
C.faixa(lambda P,N:tampa(P[:,1],P[:,2]),G,'pintura','fresta',lambda P,N:np.maximum(P[:,0]+1.40,(.30+N[:,0])*.3))
# frente: faróis, grade, entrada inferior
fr=lambda g,x0=1.35:lambda P,N:np.maximum(g(ay(P),P[:,2]),np.maximum(x0-P[:,0],(P[:,2]-.90)))
farol=poli([(.46,.665),(.60,.655),(.815,.715),(.835,.80),(.66,.775),(.50,.735)],.012)
C.cortar(fr(lambda u,v:farol(u,v)-.007),so('fresta','pintura'))
C.cortar(fr(farol),so('farol','fresta'))
_c=C.P[np.array(C.T)].mean(1);_d=farol(np.abs(_c[:,1]),_c[:,2])
C.L=['pintura' if l=='fresta' and x>1.36 and z>.6 and .0072<d<.03 else l for l,x,z,d in zip(C.L,_c[:,0],_c[:,2],_d)]
fio=lambda us,vs:lambda P,N:P[:,2]-np.interp(ay(P),us,vs)
C.faixa(fio([.50,.60,.80],[.684,.675,.730]),.0075,'farol','led',lambda P,N:np.maximum(np.abs(ay(P)-.65)-.148,1.35-P[:,0]))
for u,v in((.60,.722),(.70,.745)):C.cortar(fr(lambda a,b,u=u,v=v:np.hypot(a-u,b-v)-.021),so('projetor','farol'))
gr=poli([(-.1,.665),(.42,.665),(.44,.725),(-.1,.725)],.012)
C.cortar(fr(gr),so('grade','pintura'))
ent=poli([(-.1,.30),(.56,.30),(.50,.50),(-.1,.52)],.03)
C.cortar(fr(ent),so('grade','pintura','plastico'))
neb=poli([(.63,.36),(.735,.38),(.745,.52),(.68,.50)],.015)
C.cortar(fr(neb),so('plastico','pintura'))
C.cortar(fr(curva([(.69,.44),(.715,.45)],.024)),so('projetor','plastico'))
# traseira: lanternas e difusor
tr=lambda g,x0=-1.45:lambda P,N:np.maximum(g(ay(P),P[:,2]),np.maximum(P[:,0]-x0,(P[:,2]-1.02)))
lan=poli([(.42,.80),(.66,.77),(.86,.80),(.86,.90),(.66,.925),(.42,.90)],.014)
C.cortar(tr(lambda u,v:lan(u,v)-.006),so('fresta','pintura'))
C.cortar(tr(lan),so('lanterna','fresta'))
anel=poli([(.455,.825),(.64,.803),(.79,.825),(.79,.875),(.64,.893),(.455,.875)],.004)
C.faixa(lambda P,N:anel(ay(P),P[:,2]),.0085,'lanterna','ledtras',lambda P,N:P[:,0]+1.45)
dif=poli([(-.1,.2),(.66,.2),(.60,.37),(-.1,.39)],.03)
C.cortar(tr(dif),so('plastico','pintura'))
# relevo dos recortes: grade e placa afundam
def afundar(rot,prof,campo):
    ids={i for t,l in zip(C.T,C.L) if l in rot for i in t};ids=np.array(sorted(ids))
    d=-campo(C.P,C.N)[ids];C.P[ids]-=C.N[ids]*(prof*suave(0,.03,d))[:,None]
afundar({'grade'},.05,fr(ent));afundar({'grade'},.03,fr(gr))
def obj(nome,rot,P=None):
    P=C.P if P is None else P
    ts=[t for t,l in zip(C.T,C.L) if l==rot];
    if not ts:print('vazio',rot);return
    ids=sorted({i for t in ts for i in t});mp={k:i for i,k in enumerate(ids)}
    me=bpy.data.meshes.new(nome);me.from_pydata([P[i] for i in ids],[],[[mp[i] for i in t] for t in ts])
    me.shade_smooth();me.normals_split_custom_set_from_vertices([Vector(C.N[i]) for i in ids])
    o=bpy.data.objects.new(nome,me);bpy.context.collection.objects.link(o);o.data.materials.append(MAT[nome.split('.')[0]]);return o
def mat(n,cor,rug=.5,met=0,coat=0,em=None,trans=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*cor,1);b.inputs['Roughness'].default_value=rug;b.inputs['Metallic'].default_value=met;b.inputs['Coat Weight'].default_value=coat
    if em:b.inputs['Emission Color'].default_value=(*em,1);b.inputs['Emission Strength'].default_value=2.5
    return m
MAT={k:mat(k,*v) for k,v in dict(capo=((.62,.012,.018),.28,0,1),motor=((.035,.037,.04),.55),metal=((.55,.57,.6),.35,1),estofado=((.045,.04,.04),.8),costura=((.5,.015,.02),.6),pintura=((.62,.012,.018),.28,0,1),vidro=((.012,.016,.02),.03,0,1),borracha=((.008,.008,.009),.45),fresta=((.002,.002,.002),.9),plastico=((.018,.019,.021),.62),
  grade=((.006,.006,.007),.5),farol=((.03,.035,.04),.08,.2,1),projetor=((.75,.8,.85),.08,1,1),led=((1,1,1),.3,0,0,(1,.97,.9)),lanterna=((.16,.002,.004),.1,0,1),ledtras=((1,.02,.02),.3,0,0,(1,.02,.02)),
  pneu=((.013,.013,.014),.82),roda=((.62,.64,.67),.26,1),disco=((.25,.25,.26),.4,1),placa=((.85,.86,.88),.4),texto=((.01,.02,.08),.5)).items()}
_c=C.P[np.array(C.T)].mean(1)
C.L=['_' if abs(y)>.5 and z<.6 and min(math.hypot(x-RF,z-RZ),math.hypot(x-RT,z-RZ))<.37 else l for l,(x,y,z) in zip(C.L,_c)]
for r in sorted(set(C.L)-{'_'}):obj(r,r)
