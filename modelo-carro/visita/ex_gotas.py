# espuma, gotas e ferramentas
exec(open('cena.py').read())
def grava(nome,me,M_=None):
    if M_ is not None:me.transform(M_)
    me.calc_loop_triangles();n=len(me.vertices);p=np.empty(n*3,'f4');me.vertices.foreach_get('co',p);p=p.reshape(-1,3);q=np.empty(n*3,'f4');me.vertex_normals.foreach_get('vector',q);q=q.reshape(-1,3);f=np.array([t.vertices[:] for t in me.loop_triangles],'u4').ravel()
    z=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1);np.savez('../v/%s.npz'%nome,p=z(p),n=z(q),f=f);print(nome,n,len(f)//3)
def avalia(o):return bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
# gotas sobre o capô e o para-lama
V,F=malha(('capo','pintura'));f=lambda c,N:(c[:,0]>1.02)*(c[:,0]<2.0)*(c[:,1]>-.62)*(c[:,1]<.80)*(c[:,2]>.66)*(N[:,2]>.45)*1.
p,N,r=amostra(V,F,30000,f,3);R=.0016+.0165*r.random(len(p))**3.1;g=[];
tr=np.zeros((5201,4))
for i in np.argsort(-R):
    q=np.array([*p[i],R[i]])
    if len(g) and (np.linalg.norm(tr[:len(g),:3]-q[:3],axis=1)<(tr[:len(g),3]+q[3])*1.04).any():continue
    tr[len(g)]=q;g.append((*p[i],*N[i],R[i]))
    if len(g)>=5200:break
g=np.array(g,'f4');np.savez('../v/gotas.npz',p=g[:,[0,2,1]]*[1,1,-1],n=g[:,[3,5,4]]*[1,1,-1],r=g[:,6]);print('gotas',len(g))
