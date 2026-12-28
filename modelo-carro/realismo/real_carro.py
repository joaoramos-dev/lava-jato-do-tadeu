import time;t0=time.time()
exec(open('cortes.py').read());S_=open('pecas.py').read()
# do modelo antigo ficam retrovisores, braços, maçanetas, caixas de roda; o resto é refeito
exec(S_[:S_.index("cubo=torno([")]);bpy.data.objects.remove(pneu);bpy.data.objects.remove(aro)
exec(S_[S_.index("# interior da caixa de roda e fundo"):S_.index("# placas com o nome da casa")])
exec(S_[S_.index("# bandeja: caixa aberta"):S_.index("M1=[caixa(")]);bandeja('b','fresta',.92,1.70,.66,.42,.79,.80)
for o in bpy.data.objects:
    if o.type=='MESH' and o.data.materials and o.data.materials[0].name=='plastico' and o.matrix_basis==Matrix.Identity(4):
        for v in o.data.vertices:
            if v.co.z<.232 and abs(abs(v.co.x)-1.27)<.45 and abs(v.co.y)>.5:v.co.z=.232
# retrovisor na cor do carro, mais baixo e com o vinco do meio
for o in bpy.data.objects:
    if o.type=='MESH' and o.name.startswith('grades'):
        o.data.materials.clear();o.data.materials.append(MAT['pintura'])
        for v in o.data.vertices:
            a,b,c=v.co;t=(c-1.05)/.085;v.co.z=1.052+(c-1.05)*.80;v.co.x=.555+(a-.555)*(.98 if a<.555 else 1.12-.25*t*t);v.co.x-=.10*max(0,abs(b)-.88)
G={}
for o in [o for o in bpy.data.objects if o.type=='MESH']:G.setdefault('capo' if o.name=='capo' else o.data.materials[0].name,[]).append(o)
MA={}
for m,obs in G.items():
    V_=[];N_=[];F_=[]
    for o in obs:
        me=o.data;me.calc_loop_triangles();M_=o.matrix_world if o.matrix_world!=Matrix.Identity(4) else o.matrix_basis;R3=M_.to_3x3().inverted().transposed();cn=me.corner_normals;mp={}
        for t in me.loop_triangles:
            f=[]
            for l in t.loops:
                vi=me.loops[l].vertex_index;n=cn[l].vector;k=(vi,round(n.x,2),round(n.y,2),round(n.z,2))
                if k not in mp:mp[k]=len(V_);V_.append(tuple(M_@me.vertices[vi].co));N_.append(tuple((R3@n).normalized()))
                f.append(mp[k])
            if len(set(f))==3:F_.append(tuple(f))
    MA[m]=(np.array(V_),np.array(N_),np.array(F_));print(m,len(V_),len(F_))
print('casca',time.time()-t0)
import kit;from fora import detalhes,PNEU,COLMEIA,LENTE
from cabine import CAB,EST,COST,TELAS
casca=[MA[k] for k in('pintura','capo','vidro','grade','plastico','farol','borracha','lanterna','fresta') if k in MA];V=[];F=[];o=0
for v,n,f in casca:V.append(v);F.append(f+o);o+=len(v)
V2=[];F2=[];o=0
for k in('pintura','capo','vidro','borracha'):
    v,n,f=MA[k];c=v[f].mean(1);f=f[~((np.abs(c[:,1])>.80)&(c[:,2]>.93)&(c[:,0]>.4))];V2.append(v);F2.append(f+o);o+=len(v)
FO,_,LOGO=detalhes((np.concatenate(V),np.concatenate(F)),(np.concatenate(V2),np.concatenate(F2)))
S={}
def sai(k,P,N,F,C=None,T=None,U=None):S[k]=dict(p=P,n=N,f=F,c=C,t=T,u=U)
for k in('pintura','capo','vidro'):sai(k,*MA[k])
# tudo que é opaco por fora vira uma malha só, com cor, aspereza e matéria por vértice
CF=dict(borracha=((.008,.008,.009),.42,0),fresta=((.004,.004,.004),.8,0),plastico=((.016,.017,.018),.55,kit.GRAO),grade=((.007,.007,.008),.35,COLMEIA),farol=((.022,.026,.031),.04,LENTE),projetor=((.022,.026,.031),.06,LENTE),lanterna=((.16,.002,.004),.06,LENTE))
P=[];N=[];C=[];T=[];F=[];o=0
for k,(c,r,t) in CF.items():
    v,n,f=MA[k];P.append(v);N.append(n);F.append(f+o);C.append(np.tile([*c,r],(len(v),1)));T.append(np.full(len(v),float(t)));o+=len(v)
p,n,c,t,f=kit.fecha(FO,42);P.append(p);N.append(n);F.append(f+o);C.append(c);T.append(t);sai('fora',*map(np.concatenate,(P,N,F,C,T)))
P=[];N=[];C=[];F=[];o=0
for k,c in(('led',(1,.97,.9,1)),('ledtras',(.40,.004,.006,1))):v,n,f=MA[k];P.append(v);N.append(n);F.append(f+o);C.append(np.tile(c,(len(v),1)));o+=len(v)
sai('luzes',*map(np.concatenate,(P,N,F,C)))
p,n,c,t,f=kit.fecha(EST,60);sai('estofado',p,n,f)
p,n,c,t,f=kit.fecha(CAB,45);P=[p];N=[n];C=[c];T=[t];F=[f];o=len(p)
for q in COST:
    v,g=q.V,q.F;a=np.cross(v[g[:,1]]-v[g[:,0]],v[g[:,2]]-v[g[:,0]]);nn=np.zeros_like(v)
    for i in range(3):np.add.at(nn,g[:,i],a)
    P.append(v);N.append(nn/np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12));C.append(np.tile([.42,.012,.014,.6],(len(v),1)));T.append(np.full(len(v),3.));F.append(g+o);o+=len(v)
sai('cabine',*map(np.concatenate,(P,N,F,C,T)))
P=[];N=[];U=[];F=[];o=0
for v,u,n in TELAS:P.append(v);U.append(u);N.append(np.tile(n,(4,1)));F.append(np.array([(0,1,2),(0,2,3)])+o);o+=4
sai('tela',*map(np.concatenate,(P,N,F)),U=np.concatenate(U))
P=[];N=[];U=[];F=[];o=0
for q,u in LOGO:P.append(q.V);U.append(u);F.append(q.F+o);a=np.cross(*(q.V[q.F[0]][1:]-q.V[q.F[0]][0]));N.append(np.tile(np.sign(q.V[:,0:1].mean())*np.array([[1.,0,0]]),(len(q.V),1)));o+=len(q.V)
sai('logo',*map(np.concatenate,(P,N,F)),U=np.concatenate(U))
for k,s in S.items():print(k,len(s['p']),len(s['f']))
print('peças',time.time()-t0)
import pickle;pickle.dump(S,open('../v/real.pkl','wb'))
