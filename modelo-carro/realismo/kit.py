"""Peças em numpy: caixas arredondadas deformáveis, lofts, tubos. Cada peça leva cor, aspereza e tipo de matéria."""
import numpy as np, math
LISO,GRAO,COURO,FELTRO,METAL=0,1,2,3,4
class Peca:
    def __init__(s,V,F,cor=(.02,.02,.02),rug=.5,tipo=0):
        s.V=np.asarray(V,float);s.F=np.asarray(F,int);n=len(s.V)
        s.C=np.tile(np.array([*cor,rug],float),(n,1));s.T=np.full(n,tipo,float)
    def mov(s,d):s.V=s.V+np.array(d);return s
    def gira(s,eixo,a):
        c,q=math.cos(a),math.sin(a);R={'x':[[1,0,0],[0,c,-q],[0,q,c]],'y':[[c,0,q],[0,1,0],[-q,0,c]],'z':[[c,-q,0],[q,c,0],[0,0,1]]}[eixo]
        s.V=s.V@np.array(R).T;return s
    def base(s,X,Y,Z,o):s.V=s.V@np.array([X,Y,Z],float)+np.array(o);return s
    def esp(s):
        """copia espelhada no outro lado do carro"""
        q=Peca(s.V*[1,-1,1],s.F[:,::-1]);q.C=s.C.copy();q.T=s.T.copy();return q
    def pinta(s,m,cor=None,rug=None,tipo=None):
        if cor is not None:s.C[m,:3]=cor
        if rug is not None:s.C[m,3]=rug
        if tipo is not None:s.T[m]=tipo
        return s
def sm(a,b,x):
    t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def eixo_(h,r,n,k=4):
    a=np.tan(np.linspace(0,math.pi/4,k+1))
    if h-r<1e-6:q=np.concatenate([-h+r*(1-a[::-1]),h-r*(1-a[1:])]);return q
    ini=-h+r*(1-a[::-1]);m=np.linspace(-(h-r),h-r,n+1)[1:-1];return np.concatenate([ini,m,-ini[::-1]])
def bloco(h,r,n=(4,4,4),k=3,**kw):
    """caixa de meia-medida h com quinas de raio r"""
    h=np.array(h,float);r=min(r,h.min()-1e-6);E=[eixo_(h[i],r,n[i],k) for i in range(3)];V=[];F=[]
    for ax in range(3):
        u,v=(ax+1)%3,(ax+2)%3;U,W=np.meshgrid(E[u],E[v],indexing='ij');nu,nv=U.shape
        for s_ in(-1,1):
            P=np.zeros((nu*nv,3));P[:,ax]=s_*h[ax];P[:,u]=U.ravel();P[:,v]=W.ravel();o=sum(len(x) for x in V);V.append(P)
            i,j=np.meshgrid(np.arange(nu-1),np.arange(nv-1),indexing='ij');a=(i*nv+j).ravel()+o
            q=np.stack([a,a+nv,a+nv+1,a+1],1)
            if s_<0:q=q[:,::-1]
            F+=[q[:,[0,1,2]],q[:,[0,2,3]]]
    V=np.concatenate(V);F=np.concatenate(F);c=np.clip(V,-(h-r),h-r);d=V-c;V=c+r*d/np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-12)
    V,F=solda(V,F);return Peca(V,F,**kw)
def solda(V,F,e=1e-5):
    q=np.round(V/e).astype(np.int64);_,i,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);F=inv.ravel()[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];return V[i],F
def grade_(P,fecha_u=False,fecha_v=False,**kw):
    """superfície de uma grade (nu,nv,3)"""
    P=np.asarray(P,float);nu,nv=P.shape[:2];F=[]
    for i in range(nu if fecha_u else nu-1):
        for j in range(nv if fecha_v else nv-1):
            a,b,c,d=i*nv+j,((i+1)%nu)*nv+j,((i+1)%nu)*nv+(j+1)%nv,i*nv+(j+1)%nv;F+=[(a,b,c),(a,c,d)]
    return Peca(P.reshape(-1,3),F,**kw)
def spline(p,n):
    p=np.array(p,float);k=len(p);t=np.linspace(0,k-1,n);i=np.minimum(t.astype(int),k-2);f=(t-i)[:,None];g=lambda j:p[np.clip(j,0,k-1)];a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
    return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
def tubo(p,r,n=24,lados=10,achata=1,reto=False,**kw):
    p=spline(p,n) if not reto else np.array(p,float);n=len(p);r=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(np.atleast_1d(r))),np.atleast_1d(r));t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)
    up=np.array([0,0,1.]) if abs(t[0][2])<.9 else np.array([1.,0,0]);P=[]
    for i in range(n):
        a=np.cross(up,t[i]);a/=np.linalg.norm(a);b=np.cross(t[i],a);up=b;w=np.arange(lados)*2*math.pi/lados;P.append(p[i]+r[i]*(np.cos(w)[:,None]*a+achata*np.sin(w)[:,None]*b))
    q=grade_(P,fecha_v=True,**kw);m=len(q.V);q.V=np.vstack([q.V,p[0],p[-1]]);q.C=np.vstack([q.C,q.C[:2]]);q.T=np.append(q.T,q.T[:2])
    F=[(m,(j+1)%lados,j) for j in range(lados)]+[(m+1,(n-1)*lados+j,(n-1)*lados+(j+1)%lados) for j in range(lados)];q.F=np.vstack([q.F,F]);return q
def torno(perf,n=32,**kw):
    """perfil (raio, altura) girado em z"""
    a=np.arange(n)*2*math.pi/n;p=np.array(perf,float);P=np.stack([np.stack([p[:,0]*math.cos(t),p[:,0]*math.sin(t),p[:,1]],1) for t in a]);q=grade_(P,fecha_u=True,**kw);
    V,F=solda(q.V,q.F);r=Peca(V,F,**kw);return r
def fita(p,larg,dir_,**kw):
    """cinto: fita fina de largura larg na direção dir_"""
    p=spline(p,40);d=np.array(dir_,float);d=d if d.ndim==2 else np.tile(d,(40,1));P=np.stack([p-d*larg/2,p,p+d*larg/2],1);return grade_(P,**kw)
def normais(V,F,ang=50):
    """normais suaves por canto, quebrando arestas mais fechadas que ang; devolve malha aberta por normal"""
    V,F=solda(V,F);a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]];fn=np.cross(b-a,c-a);ar=np.linalg.norm(fn,axis=1);ok=ar>1e-12;F=F[ok];fn=fn[ok];ar=ar[ok];u=fn/ar[:,None]
    viz=[[] for _ in V]
    for i,t in enumerate(F):
        for k in t:viz[k].append(i)
    lim=math.cos(math.radians(ang));P=[];N=[];G=[];mp={}
    for i,t in enumerate(F):
        g=[]
        for k in t:
            w=[j for j in viz[k] if u[j]@u[i]>lim];n=fn[w].sum(0);n/=max(np.linalg.norm(n),1e-12);ch=(int(k),*np.round(n,2))
            if ch not in mp:mp[ch]=len(P);P.append(V[k]);N.append(n)
            g.append(mp[ch])
        G.append(g)
    return np.array(P),np.array(N),np.array(G),
def fecha(pecas,ang=50):
    """junta peças numa malha só: p, n, c, t, f"""
    P=[];N=[];C=[];T=[];F=[];o=0
    for q in pecas:
        # cor e tipo seguem o vértice de origem mais próximo (posição idêntica)
        ch={tuple(np.round(v/1e-5).astype(np.int64)):i for i,v in enumerate(q.V)};p,n,f=normais(q.V,q.F,ang);i=[ch[tuple(np.round(v/1e-5).astype(np.int64))] for v in p]
        P.append(p);N.append(n);C.append(q.C[i]);T.append(q.T[i]);F.append(f+o);o+=len(p)
    return tuple(np.concatenate(x) for x in(P,N,C,T,F))
