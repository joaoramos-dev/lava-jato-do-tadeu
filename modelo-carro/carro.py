"""Hatch do Lava Jato do Tadeu. Gaiola Catmull-Clark -> superfície densa -> recortes por campos de distância."""
import bpy, bmesh, math, sys, numpy as np
from mathutils import Matrix, Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
NIVEL = 3
RF, RT, RZ, RR = 1.27, -1.27, 0.315, 0.315   # eixos, altura e raio das rodas

# ---------- gaiola (metade y>=0). x: frente +, z: cima ----------
# coluna: (x, y, z do ombro, recuo do ombro)
COL = [(2.00,0,.77,.10),(1.99,.24,.77,.10),(1.955,.45,.775,.10),(1.885,.63,.785,.10),(1.76,.765,.80,.09),(1.58,.835,.82,.07),
       (1.28,.862,.86,.055),(.98,.862,.895,.05),(.72,.860,.915,.045),(.42,.860,.93,.04),(.08,.862,.94,.04),(-.35,.865,.95,.04),(-.85,.872,.96,.04),(-1.28,.872,.97,.05),(-1.55,.855,.975,.06),
       (-1.74,.80,.975,.07),(-1.84,.70,.975,.06),(-1.90,.55,.975,.05),(-1.935,.38,.975,.05),(-1.955,.19,.975,.05),(-1.96,0,.975,.05)]
nC=len(COL); CF,CT=5,15
V=[];F=[];vid={}
def add(k,p):
    vid[k]=len(V);V.append(p);return vid[k]
def normal2d(c):
    a=COL[max(c-1,0)];b=COL[min(c+1,nC-1)];tx,ty=b[0]-a[0],b[1]-a[1];l=math.hypot(tx,ty);n=(-ty/l*-1,tx/l*-1)
    if c==0:return(1,0)
    if c==nC-1:return(-1,0)
    return n
for c,(x,y,zs,rec) in enumerate(COL):
    nx,ny=normal2d(c)
    frente=max(0,(x-1.4)/.6);tras=max(0,(-x-1.5)/.46)
    base=.17+.03*frente+.06*tras
    #         (z, recuo)
    rows=[(base,.09),(base+.035,.03),(.36,.012-.02*frente-.02*tras),(.56,.0-.012*frente),(zs-.115,-.006+.036*frente+.01*tras),(zs,rec)]
    for r,(z,d) in enumerate(rows):
        px=x-nx*d;py=y-ny*d
        if c in(0,nC-1):py=0
        add(('S',c,r),(px,py,z))
R=6
for c in range(nC-1):
    for r in range(R-1):F.append([vid['S',c,r],vid['S',c+1,r],vid['S',c+1,r+1],vid['S',c,r+1]])
# topo: j=0 ombro ... j=5 centro
T={1:[None,(1.30,.67,.905),(1.31,.50,.925),(1.32,.33,.935),(1.33,.17,.94),(1.33,0,.942)],
   2:[None,(1.00,.70,.945),(1.02,.55,.965),(1.05,.37,.98),(1.07,.19,.988),(1.075,0,.99)],
   3:[None,(.76,.745,.95),(.80,.655,.975),(.855,.48,1.0),(.90,.25,1.015),(.91,0,1.02)],
   4:[None,(.42,.765,.97),(.43,.705,1.10),(.455,.625,1.215),(.55,.33,1.255),(.575,0,1.265)],
   5:[None,(.08,.77,.98),(.07,.70,1.22),(.075,.585,1.395),(.155,.31,1.445),(.175,0,1.455)],
   6:[None,(-.35,.775,.99),(-.35,.705,1.24),(-.35,.60,1.445),(-.35,.32,1.497),(-.35,0,1.505)],
   7:[None,(-.85,.775,1.0),(-.85,.70,1.24),(-.85,.59,1.435),(-.87,.31,1.488),(-.88,0,1.497)],
   8:[None,(-1.28,.765,1.01),(-1.30,.685,1.24),(-1.36,.57,1.405),(-1.44,.30,1.45),(-1.47,0,1.46)],
   9:[None,(-1.54,.74,1.01),(-1.57,.66,1.15),(-1.615,.55,1.25),(-1.68,.29,1.285),(-1.705,0,1.29)]}
nS=CT-CF
def q(i,j):
    if i==0:return vid['S',CF-j,R-1]
    if i==nS:return vid['S',CT+j,R-1]
    if j==0:return vid['S',CF+i,R-1]
    return vid['T',i,j]
assert CF==5 and nC-1-CT==5
for i,row in T.items():
    for j in range(1,6):add(('T',i,j),row[j])
for i in range(nS):
    for j in range(5):F.append([q(i,j),q(i,j+1),q(i+1,j+1),q(i+1,j)])
# vincos: (chave a, chave b) -> peso
def ch(a,b,w):CR[tuple(sorted((a,b)))]=w
CR={}
for c in range(nC-1):
    ch(vid['S',c,1],vid['S',c+1,1],.5)
    ch(vid['S',c,4],vid['S',c+1,4],.7)
    ch(vid['S',c,5],vid['S',c+1,5],.45 if c<5 else (.35 if c<15 else .5))
for j in range(5):
    ch(q(3,j),q(3,j+1),.6); ch(q(5,j),q(5,j+1),.25); ch(q(8,j),q(8,j+1),.65)
for i in range(1,nS): ch(q(i,1),q(i+1,1) if i+1<nS else q(nS,1),.5) if i<nS else 0
for i in range(3,8): ch(q(i,3),q(i+1,3),.3)
# espelha
nV=len(V);mir={}
for k in range(nV):
    x,y,z=V[k]
    if abs(y)<1e-9:mir[k]=k
    else:mir[k]=len(V);V.append((x,-y,z))
FF=[f for f in F]+[[mir[k] for k in reversed(f)] for f in F]
CR.update({tuple(sorted((mir[a],mir[b]))):w for (a,b),w in list(CR.items())})
me=bpy.data.meshes.new('gaiola');me.from_pydata(V,[],FF);me.update()
at=me.attributes.new('crease_edge','FLOAT','EDGE')
for e in me.edges:at.data[e.index].value=CR.get(tuple(sorted(e.vertices)),0)
ob=bpy.data.objects.new('gaiola',me);bpy.context.collection.objects.link(ob)
bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
m=ob.modifiers.new('s','SUBSURF');m.levels=NIVEL;m.render_levels=NIVEL;m.subdivision_type='CATMULL_CLARK'
dg=bpy.context.evaluated_depsgraph_get();ev=ob.evaluated_get(dg).to_mesh()
P=np.array([v.co[:] for v in ev.vertices]);Q=[list(p.vertices) for p in ev.polygons]
bpy.data.objects.remove(ob)

# ---------- volumes esculpidos na superfície densa ----------
def suave(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def normais(P,tri):
    n=np.zeros_like(P);a,b,c=P[tri[:,0]],P[tri[:,1]],P[tri[:,2]];f=np.cross(b-a,c-a)
    for i in range(3):np.add.at(n,tri[:,i],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
TRI=[]
for f in Q:
    for i in range(1,len(f)-1):TRI.append((f[0],f[i],f[i+1]))
TRI=np.array(TRI);N=normais(P,TRI)
if (N[:,2]*(P[:,2]>1.3)).sum()<0:TRI=TRI[:,::-1];N=-N
lado=suave(.45,.8,np.abs(N[:,1]))*(P[:,2]<.9)
desl=np.zeros(len(P))
for cx in(RF,RT):
    d=np.hypot(P[:,0]-cx,P[:,2]-RZ)
    desl+=.020*(1-suave(.36,.56,d))*lado            # caixas de roda musculosas
z=P[:,2];x=P[:,0]
porta=(suave(-1.0,-.75,x)-suave(.75,1.0,x))
desl-=.022*porta*lado*np.exp(-((z-(.40+.03*(x*-1)))/.075)**2)   # cava na porta
P=P+N*desl[:,None]
N=normais(P,TRI)

# ---------- recortes por campo ----------
class Malha:
    def __init__(s,P,N,T,L):s.P,s.N,s.T,s.L=P,N,T,L
    def cortar(s,campo,novo):
        """faces com campo<0 recebem `novo` (função do rótulo antigo); arestas são partidas exatamente em campo=0."""
        f=campo(s.P,s.N);f=np.where(np.abs(f)<6e-4,6e-4,f)
        P=[*s.P];N=[*s.N];T=[];L=[];cache={}
        def meio(a,b):
            k=(a,b) if a<b else (b,a)
            if k not in cache:
                t=f[a]/(f[a]-f[b]);p=s.P[a]*(1-t)+s.P[b]*t;n=s.N[a]*(1-t)+s.N[b]*t
                cache[k]=len(P);P.append(p);N.append(n/np.linalg.norm(n))
            return cache[k]
        neg=f<0
        for t,l in zip(s.T,s.L):
            k=neg[t];c=k.sum()
            nl=novo(l)
            if c==0 or nl==l:
                if c in(1,2):pass
                else:
                    T.append(tuple(t));L.append(l);continue
            if c==3:T.append(tuple(t));L.append(nl);continue
            alvo=1 if c==1 else 0
            i=[j for j in range(3) if k[j]==bool(alvo)][0]
            a,b,d=int(t[i]),int(t[(i+1)%3]),int(t[(i+2)%3])
            ab,ad=meio(a,b),meio(a,d)
            la,lo=(nl,l) if alvo else (l,nl)
            T+= [(a,ab,ad),(ab,b,d),(ab,d,ad)];L+=[la,lo,lo]
        s.P,s.N,s.T,s.L=np.array(P),np.array(N),np.array(T),L
    def faixa(s,g,meia,rot,nome,limite):
        """linha de largura 2*meia sobre g=0, mais fina que a malha: dois cortes, um de cada lado"""
        s.cortar(lambda P,N:np.maximum(g(P,N)-meia,limite(P,N)),so('#',rot));s.cortar(lambda P,N:np.maximum(g(P,N)+meia,limite(P,N)),so(rot,'#'));s.L=[nome if l=='#' else l for l in s.L]
    def refinar(s,regiao,h,vezes=4):
        """parte ao meio as arestas maiores que h dentro da região; arestas compartilhadas partem juntas"""
        for _ in range(vezes):
            P=[*s.P];N=[*s.N];T=[];L=[];cache={};dentro=regiao(s.P,s.N)
            def m(a,b):
                k=(a,b) if a<b else (b,a)
                if k not in cache:
                    r=None
                    if (dentro[a] or dentro[b]) and np.linalg.norm(s.P[a]-s.P[b])>h:
                        r=len(P);P.append((s.P[a]+s.P[b])/2);n=s.N[a]+s.N[b];N.append(n/np.linalg.norm(n))
                    cache[k]=r
                return cache[k]
            for t,l in zip(s.T,s.L):
                v=[int(i) for i in t];e=[m(v[0],v[1]),m(v[1],v[2]),m(v[2],v[0])];c=sum(x is not None for x in e)
                if c==0:n=[tuple(v)]
                elif c==3:n=[(v[0],e[0],e[2]),(e[0],v[1],e[1]),(e[2],e[1],v[2]),(e[0],e[1],e[2])]
                else:
                    if c==1:i=[x is not None for x in e].index(True)
                    else:i=([x is None for x in e].index(True)+1)%3
                    v=v[i:]+v[:i];e=e[i:]+e[:i]
                    n=[(v[0],e[0],v[2]),(e[0],v[1],v[2])] if c==1 else [(e[0],v[1],e[1]),(v[0],e[0],e[1]),(v[0],e[1],v[2])]
                T+=n;L+=[l]*len(n)
            fim=len(P)==len(s.P);s.P,s.N,s.T,s.L=np.array(P),np.array(N),np.array(T),L
            if fim:break
def poli(pts,r=0):
    """distância com sinal a um polígono 2D, com cantos arredondados de raio r"""
    A=np.array(pts,float)
    def g(u,v):
        q=np.stack([u,v],1);d=np.full(len(q),1e9);s=np.ones(len(q));n=len(A)
        for i in range(n):
            a,b=A[i],A[i-1];e=b-a;w=q-a
            t=np.clip((w@e)/(e@e),0,1);d=np.minimum(d,((w-t[:,None]*e)**2).sum(1))
            c1=q[:,1]>=a[1];c2=q[:,1]<b[1];c3=e[0]*w[:,1]>e[1]*w[:,0]
            s=np.where((c1&c2&c3)|(~c1&~c2&~c3),-s,s)
        return s*np.sqrt(d)-r
    return g
def linha(g,w):return lambda u,v:np.abs(g(u,v))-w
def seg(a,b,w):
    a,b=np.array(a,float),np.array(b,float)
    def g(u,v):
        q=np.stack([u,v],1)-a;e=b-a;t=np.clip((q@e)/(e@e),0,1);return np.sqrt(((q-t[:,None]*e)**2).sum(1))-w
    return g
def curva(pts,w):
    gs=[seg(pts[i],pts[i+1],w) for i in range(len(pts)-1)];return lambda u,v:np.min([g(u,v) for g in gs],0)
ay=lambda P:np.abs(P[:,1])
# campos só valem na face certa do carro (normal), contínuos para o corte não rasgar
no_lado=lambda g,lim=.45:lambda P,N:np.maximum(g(P[:,0],P[:,2]),(lim-np.abs(N[:,1]))*.3)
na_frente=lambda g:lambda P,N:np.maximum(g(ay(P),P[:,2]),(.9-P[:,0])*1.)
no_tras=lambda g:lambda P,N:np.maximum(g(ay(P),P[:,2]),(P[:,0]+1.30)*1.)
de_cima=lambda g,lim=.5:lambda P,N:np.maximum(g(P[:,0],ay(P)),(lim-N[:,2])*.3)
C=Malha(P,N,TRI,['pintura']*len(TRI))
sempre=lambda n:lambda l:n
so=lambda n,*de:lambda l:n if l in de else l

E_='''fim'''
