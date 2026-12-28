"""Espuma: manto grosso e contínuo sobre a lataria, com montes, beirada recortada e fios que escorrem. Só a face de fora."""
import bpy,bmesh,pickle,numpy as np,math,time;from mathutils import Vector,noise;from mathutils.bvhtree import BVHTree;from ao import oclusao
t0=time.time();S=pickle.load(open('../v/real.pkl','rb'));V=[];F=[];o=0
for k in('pintura','capo','vidro','fora'):
    v,f=S[k]['p'],S[k]['f']
    if k=='fora':
        c=v[f].mean(1);f=f[~((np.abs(c[:,1])<.60)&(c[:,2]<.9)&(np.abs(c[:,0])<1.75))]
    V.append(v);F.append(f+o);o+=len(v)
V=np.concatenate(V);F=np.concatenate(F);T=BVHTree.FromPolygons([tuple(v) for v in V],[tuple(int(i) for i in t) for t in F],all_triangles=True)
r=np.random.default_rng(4);n=noise.noise
# pontos vistos de fora: raios que chegam de todos os lados
def chuva(N):
    P=[];Q=[]
    for i in range(N):
        t=r.random()
        if t<.42:s=1 if r.random()<.5 else -1;a=(r.uniform(-2.02,2.05),s*2,r.uniform(.17,1.5));d=(0,-s,0)
        elif t<.82:a=(r.uniform(-2.02,2.05),r.uniform(-.98,.98),2.5);d=(0,0,-1)
        elif t<.91:a=(3,r.uniform(-.9,.9),r.uniform(.17,1.45));d=(-1,0,0)
        else:a=(-3,r.uniform(-.9,.9),r.uniform(.17,1.45));d=(1,0,0)
        h,m,_,_=T.ray_cast(Vector(a),Vector(d))
        if h is None:continue
        m=np.array(m);m=m if m@np.array(d)<0 else -m
        if -(m@np.array(d))<.30:continue
        P.append(h[:]);Q.append(m)
    return np.array(P),np.array(Q)
P,N=chuva(90000);B=[]
roda=lambda x,z:min(math.hypot(x-1.27,z-.315),math.hypot(x+1.27,z-.315))<.345
for p,m in zip(P,N):
    x,y,z=map(float,p)
    if abs(y)>.62 and roda(x,z):
        if n((x*7,y*3,z*7))<-.05:continue
        B.append((p+m*.004,.012+.008*r.random()));continue
    g=n((x*2.1,y*2.1,z*1.7));h=n((x*6.5,y*6.5,z*4.+9));k=n((x*15,y*15,z*9+3))
    # a saia desmancha embaixo em pontas irregulares
    barra=.30+.12*n((x*4.2,y*4.2,5))+.055*n((x*14,y*14,8))
    if z<barra:continue
    fina=min(1,(z-barra)/.10);cima=max(0,m[2]);esp=(.026+.011*g+.012*max(0,h)+.007*k+.012*cima)*(.45+.55*fina)
    if m[2]<-.15:esp*=.6
    B.append((p+m*(esp-.013),max(.0135,.0165+.003*r.random()+.010*max(0,k)*r.random())))
base=len(B)
def cola(p):
    h,m,_,_=T.find_nearest(Vector(p));m=np.array(m);h=np.array(h);return h,m
# fios escorrendo, com a gota pesada na ponta
lado=[i for i in range(len(P)) if abs(N[i][2])<.62 and P[i][2]>.30 and not(abs(P[i][1])>.62 and roda(P[i][0],P[i][2]-.05))];r.shuffle(lado)
for i in lado[:520]:
    p=P[i].copy();m=N[i];L=r.uniform(.05,.24);ra=r.uniform(.008,.0145);ns=int(L/.0065);dx=0
    for s in range(ns):
        t=s/ns;q=p-[0,0,L*t];q=q+np.array([dx,0,0]);dx+=r.normal(0,.0007);h,mm=cola(q)
        if mm@m<0:mm=-mm
        if q[2]<.16 or np.linalg.norm(h-q)>.06:break
        rr=ra*(1.15-.55*t)+ra*.75*math.exp(-((t-.95)/.07)**2);B.append((h+mm*(.016*(1-t)+rr*.55),rr))
# montes: capô, teto, beirada do para-brisa, retrovisores
topo=[i for i in range(len(P)) if N[i][2]>.45];r.shuffle(topo)
for i in topo[:900]:
    a=r.uniform(.014,.034);c=P[i]+N[i]*(.018+.4*a)
    for _ in range(5):B.append((c+r.normal(0,a*.6,3)*[1,1,.5],a*r.uniform(.5,.9)))
C=np.array([b[0] for b in B]);R=np.array([b[1] for b in B]);print('bolhas',len(B),base,time.time()-t0,flush=True)
bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1);bv=np.array([v.co[:] for v in bm.verts]);bf=np.array([[v.index for v in f.verts] for f in bm.faces]);bm.free()
vs=(C[:,None]+bv[None]*R[:,None,None]).reshape(-1,3);fs=(bf[None]+np.arange(len(B))[:,None,None]*len(bv)).reshape(-1,3)
me=bpy.data.meshes.new('e');me.vertices.add(len(vs));me.vertices.foreach_set('co',vs.astype('f4').ravel());me.loops.add(len(fs)*3);me.loops.foreach_set('vertex_index',fs.astype('i4').ravel());me.polygons.add(len(fs));me.polygons.foreach_set('loop_start',np.arange(len(fs),dtype='i4')*3);me.update()
o=bpy.data.objects.new('e',me);bpy.context.collection.objects.link(o);m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=.0095;m=o.modifiers.new('s','SMOOTH');m.factor=.5;m.iterations=3
me=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();me.calc_loop_triangles();v=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',v);v=v.reshape(-1,3);f=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('vertices',f);f=f.reshape(-1,3);print('remesh',len(v),len(f),time.time()-t0,flush=True)
fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);nn=np.zeros((len(v),3))
for i in range(3):np.add.at(nn,f[:,i],fn)
nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12)
# fora a parte que encosta no carro: ninguém vê
dentro=np.zeros(len(v),bool)
for i,(a,b) in enumerate(zip(v,nn)):
    h,m_,_,d=T.find_nearest(Vector(a))
    if d<.03:
        k=(Vector(a)-h);m_=np.array(m_)
        dentro[i]=(b@m_<-.25 and np.abs(np.array(k)@m_)<.03) or (np.array(k)@m_<-.0015)
f=f[~dentro[f].all(1)]
# ilhas pequenas também saem
pai=np.arange(len(v))
def ac(i):
    while pai[i]!=i:pai[i]=pai[pai[i]];i=pai[i]
    return i
for a,b,c in f:
    x,y,z_=ac(a),ac(b),ac(c);pai[y]=x;pai[z_]=x
rz=np.array([ac(i) for i in f[:,0]]);u,ct=np.unique(rz,return_counts=True);f=f[np.isin(rz,u[ct>60])];us,inv=np.unique(f,return_inverse=True);v=v[us];nn=nn[us];f=inv.reshape(-1,3)
VV=np.concatenate([V,v]);FF=np.concatenate([F,f+len(V)]);ao=oclusao(v,nn,VV,FF,.16,28);print('fora',len(v),len(f),'ao',ao.mean(),time.time()-t0)
z=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1).astype('f4');np.savez('../v/p_espuma.npz',p=z(v),n=z(nn),f=f.astype('u4').ravel(),d=np.stack([ao,0*ao],1).astype('f4'))
