"""Ferramentas: politriz, lança, bico de extração e pano. Saem em v/p_*.npz."""
import pickle,sys;from kit import *;import bpy
from mathutils import Vector;from mathutils.bvhtree import BVHTree;from ao import oclusao
PT=(.016,.0165,.018);PT2=(.030,.031,.033);VM=(.50,.011,.010);ACO=(.60,.60,.62);LAT=(.55,.36,.10);LJ=(.82,.27,.018)
z=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1).astype('f4')
def grava(nome,pecas,ang=45,ao=True,dist=.10):
    p,n,c,t,f=fecha(pecas,ang);d=dict(p=z(p),n=z(n),f=f.astype('u4').ravel(),c=c.astype('f4'))
    if ao:d['d']=np.stack([oclusao(p,n,p,f,dist,32),t/8],1).astype('f4')
    np.savez('../v/p_%s.npz'%nome,**d);print(nome,len(p),len(f))
# ---- politriz: base em z=0, cabo para -x ----
Q=[]
b=torno([(0,.0),(.030,.0002),(.066,.0010),(.0755,.0035),(.0800,.010),(.0808,.018),(.0790,.026),(.0760,.029)],72,cor=LJ,rug=.95,tipo=FELTRO)
g=np.hypot(b.V[:,0],b.V[:,1]);b.V[:,:2]*=(1+.010*np.sin(np.arctan2(b.V[:,1],b.V[:,0])*18)*(g>.07))[:,None];Q.append(b)
Q+=[torno([(.0745,.028),(.0755,.031),(.0745,.034),(.050,.0385),(.024,.041)],64,cor=(.045,.046,.048),rug=.5),torno([(.0205,.040),(.0205,.054),(.016,.056)],36,cor=ACO,rug=.2,tipo=METAL)]
Q.append(torno([(.030,.053),(.0465,.0545),(.0500,.058),(.0505,.066),(.0490,.070),(.0488,.0705),(.0488,.074),(.0498,.0745),(.0500,.100),(.0475,.110),(.0455,.112)],64,cor=PT,rug=.42,tipo=GRAO))
Q.append(torno([(.0460,.1115),(.0475,.113),(.0475,.120),(.0460,.1215)],64,cor=VM,rug=.28));Q.append(torno([(.0455,.121),(.0452,.140),(.0425,.153),(.0360,.1615),(.0230,.1655),(0,.1665)],56,cor=PT,rug=.36,tipo=GRAO));Q.append(torno([(0,.1675),(.0125,.1672),(.0145,.166)],30,cor=ACO,rug=.24,tipo=METAL))
for i in range(4):
    a=math.pi/4+i*math.pi/2;Q.append(torno([(0,.0035),(.0036,.0033),(.0046,.0015),(.0046,-.004)],14,cor=(.30,.30,.31),rug=.3,tipo=METAL).mov((.0385*math.cos(a),.0385*math.sin(a),.1555)))
def cab(p,r,n,l=28,ach=1,**k):return tubo(p,r,n,l,ach,**k)
eix=[(-.030,0,.112),(-.10,0,.122),(-.17,0,.1275),(-.24,0,.1285),(-.315,0,.1255),(-.352,0,.1225)]
Q.append(cab(eix,[.036,.0345,.0325,.0290,.0305,.0320,.0290,.020],40,32,1.06,cor=PT,rug=.44,tipo=GRAO))
# empunhadura emborrachada, com nervuras
g=cab([(-.150,0,.1262),(-.205,0,.1285),(-.262,0,.1283)],[.0345,.0342,.0330,.0338],44,32,1.06,cor=VM,rug=.55,tipo=GRAO);t=g.V[:,0];g.V[:,1]*=1+.018*np.sin(t*520)*(np.abs(t+.205)<.045);Q.append(g)
for s in(-1,1):
    for i in range(6):Q.append(bloco((.0030,.0022,.0105),.0018,(1,1,2),2,cor=(.004,.004,.004),rug=.9).gira('y',.25).mov((-.078-i*.0095,s*(.0342-i*.0002),.1205+i*.0009)))
    for i in range(4):Q.append(bloco((.0025,.0020,.0085),.0016,(1,1,2),2,cor=(.004,.004,.004),rug=.9).gira('y',.25).mov((-.292-i*.0085,s*.0318,.1262)))
Q.append(bloco((.034,.0095,.0075),.006,(5,2,1),3,cor=PT2,rug=.35).gira('y',-.02).mov((-.205,0,.0945)));Q.append(torno([(0,.006),(.0085,.006),(.0098,.0045),(.0098,-.003)],24,cor=PT2,rug=.4,tipo=GRAO).mov((-.300,0,.1560)))
Q.append(bloco((.028,.0004,.0095),.0003,(1,1,1),1,cor=(.55,.55,.56),rug=.4).mov((-.100,-.0365,.121)))
Q.append(tubo([(-.350,0,.1225),(-.372,.002,.1215),(-.395,.005,.1225)],[.0125,.0100,.0075],24,14,cor=PT,rug=.6));Q.append(tubo([(-.390,.005,.1225),(-.47,.03,.140),(-.62,.12,.112),(-.80,.27,.040),(-1.02,.46,-.06)],.0048,60,10,cor=(.013,.013,.014),rug=.55))
grava('politriz',Q)
# ---- lança: bico na origem, cano para +z ----
Q=[torno([(.0035,-.002),(.0090,.0),(.0125,.006),(.0130,.030),(.0155,.034),(.0160,.052),(.0140,.056)],36,cor=VM,rug=.3),torno([(.0,.004),(.0040,.003),(.0042,-.001)],14,cor=(.003,.003,.003),rug=.9),
 torno([(.0135,.054),(.0150,.057),(.0150,.074),(.0135,.077),(.0118,.078)],6,cor=LAT,rug=.24,tipo=METAL),torno([(.0118,.076),(.0118,.098),(.0100,.101)],28,cor=ACO,rug=.18,tipo=METAL),torno([(.0088,.098),(.0088,.70)],24,cor=ACO,rug=.16,tipo=METAL),
 torno([(.0118,.690),(.0118,.722),(.0150,.724),(.0155,.730),(.0155,.752),(.0140,.756)],28,cor=LAT,rug=.26,tipo=METAL)]
pf=[(.012,.750),(.0195,.754),(.0215,.762)]
for i in range(26):pf+=[(.0215,.768+i*.016),(.0200,.7705+i*.016),(.0200,.7775+i*.016),(.0215,.780+i*.016)]
pf+=[(.0215,1.19),(.019,1.20),(.012,1.202)];Q.append(torno(pf,28,cor=PT,rug=.62,tipo=GRAO));Q.append(torno([(.0088,1.20),(.0088,1.42)],24,cor=ACO,rug=.16,tipo=METAL))
Q.append(bloco((.021,.020,.055),.014,(3,3,4),4,cor=PT,rug=.5,tipo=GRAO).mov((0,0,1.46)));Q.append(tubo([(.0,.0,1.47),(.03,.0,1.54),(.05,.0,1.64)],[.020,.0185,.021],20,20,1.25,cor=PT,rug=.55,tipo=GRAO));Q.append(tubo([(.05,0,1.63),(.10,.02,1.80),(.12,.10,2.05),(.02,.22,2.4)],.0105,40,12,cor=(.013,.013,.014),rug=.5))
grava('lanca',Q)
# ---- bico de extração: encosta em 0, sobe por "cima" e abre para "fora" ----
ci=np.array([-.30,0,1.]);ci/=np.linalg.norm(ci);fo=np.array([1.,0,.30]);fo/=np.linalg.norm(fo);Y=np.array([0,1.,0])
def boca(secs,m=22,**k):
    P=[]
    for c,w,e in secs:
        a=np.arange(m)*2*math.pi/m;x=np.sign(np.cos(a))*np.abs(np.cos(a))**.35;y=np.sign(np.sin(a))*np.abs(np.sin(a))**.55;P.append([c+Y*w*u+nrm*e*v for u,v in zip(x,y)])
    return grade_(np.array(P),fecha_v=True,**k)
eixo=(ci*.10+fo*.09);eixo/=np.linalg.norm(eixo);nrm=np.cross(eixo,Y)
o=lambda s:fo*.004+ci*.002+eixo*s
A=boca([(o(0),.076,.0060),(o(.012),.0755,.0070),(o(.050),.062,.0085),(o(.090),.040,.0120),(o(.120),.024,.0165),(o(.140),.0195,.0185)]);IN=boca([(o(.002),.072,.0030),(o(.040),.060,.0040),(o(.090),.036,.0065),(o(.135),.0145,.012)])
p,n,c,t,f=fecha([A],60);np.savez('../v/p_acrilico.npz',p=z(p),n=z(n),f=f.astype('u4').ravel())
p,n,c,t,f=fecha([IN],60);np.savez('../v/p_caldo.npz',p=z(p),n=z(n),f=f.astype('u4').ravel())
T_=lambda s,r:(o(s),r,r)
Q=[boca([(o(-.0015),.0775,.0078),(o(.004),.0775,.0085),(o(.0055),.0760,.0075)],cor=PT,rug=.5),boca([T_(.134,.0205),T_(.137,.0225),T_(.162,.0225),T_(.166,.0205)],cor=PT,rug=.4)]
pega=[o(.160),o(.25),o(.34)+ci*.010,o(.42)+ci*.004]
Q.append(tubo([pega[0],pega[1]],.0165,4,28,cor=ACO,rug=.2,tipo=METAL));Q.append(tubo(pega[1:],[.0225,.0215,.0230,.0215],30,28,cor=PT,rug=.55,tipo=GRAO));Q.append(tubo([o(.243),o(.253)],.0235,3,28,cor=VM,rug=.35))
Q.append(tubo([o(.275)+fo*.030-ci*.012,o(.30)+fo*.036-ci*.014,o(.335)+fo*.031-ci*.012],[.005,.0065,.005],10,10,cor=PT2,rug=.35));Q.append(tubo([o(.26)-nrm*.026,o(.17)-nrm*.029,o(.10)-nrm*.021,o(.062)-nrm*.017],.0036,24,10,cor=ACO,rug=.18,tipo=METAL));Q.append(bloco((.011,.011,.008),.004,(1,1,1),3,cor=VM,rug=.35).base(eixo,Y,nrm,o(.060)-nrm*.014))
# a mangueira sai pela janela do motorista, longe de quem olha
h=[pega[3],o(.49)+[.0,.012,-.01],o(.57)+[-.02,.07,-.06],o(.64)+[-.03,.20,-.13],o(.70)+[-.03,.40,-.22],o(.74)+[-.02,.62,-.36]];k=spline(h,150)
tb=tubo(k,.0185,150,18,cor=(.022,.022,.024),rug=.42,reto=True);L=np.repeat(np.arange(150),18);ce=np.repeat(k,18,0);tb.V[:len(ce)]=ce+(tb.V[:len(ce)]-ce)*(1+.13*(np.arange(150)%2))[L][:,None];Q.append(tb)
grava('extratora',Q)
# ---- pano de microfibra dobrado, encostado na porta ----
S=pickle.load(open('../v/real.pkl','rb'));V=np.concatenate([S['pintura']['p'],S['vidro']['p']]);F=np.concatenate([S['pintura']['f'],S['vidro']['f']+len(S['pintura']['p'])]);T=BVHTree.FromPolygons([tuple(v) for v in V],[tuple(int(i) for i in t) for t in F])
from mathutils import noise as nz
def camada(lx,lz,esp,alt,dx,dz,gi,sem,rug_=1.):
    q=bloco((lx,esp/2,lz),esp*.49,(44,1,34),4);u,v=q.V[:,0]/lx,q.V[:,2]/lz;fr=q.V[:,1]/(esp/2);W=np.zeros(len(u))
    for (ax,az,fq,am,ph) in((.9,.45,9.,.0042,.3),(.55,.85,13.,.0030,1.7),(1,-.25,17.,.0018,4.)):
        s=(ax*u+az*v)*fq*.5+ph+1.6*np.array([nz.noise((a*1.5+sem,b*1.5,ph)) for a,b in zip(u,v)]);W+=am*(1-np.abs(np.sin(s)))**2.2*rug_
    W+=np.array([.0050*nz.noise((a*2.2+sem,b*2.2,7)) for a,b in zip(u,v)])
    ond=1+.035*np.array([nz.noise((a*2.4,b*2.4,sem)) for a,b in zip(u,v)]);x=q.V[:,0]*ond+dx;zz=q.V[:,2]*ond+dz-.010*(u**2)*v;c,s=math.cos(gi),math.sin(gi);X=.05+x*c-zz*s;Z=.72+x*s+zz*c;borda=np.clip(np.minimum(1-np.abs(u),1-np.abs(v))/.16,0,1)
    Yb=np.array([ (lambda h:h[0].y if h[0] else .86)(T.ray_cast(Vector((a,2,b)),Vector((0,-1,0)))) for a,b in zip(X,Z)]);q.V=np.stack([X,Yb+alt+esp/2+q.V[:,1]*(1-.25*(1-borda))+W*(.35+.65*borda)*(fr>-.2)-.002*(1-borda),Z],1);q.C[:,:3]=(.80,.40,.010);return q
Q=[camada(.172,.130,.0110,.000,0,0,.42,1.),camada(.164,.124,.0105,.0100,-.005,.004,.42,5.),camada(.160,.066,.0110,.0205,.002,.048,.44,9.,.8)]
grava('pano',Q,60)
