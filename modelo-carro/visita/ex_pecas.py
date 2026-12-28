# espuma, gotas e ferramentas
exec(open('cena.py').read())
def grava(nome,me,M_=None):
    if M_ is not None:me.transform(M_)
    me.calc_loop_triangles();n=len(me.vertices);p=np.empty(n*3,'f4');me.vertices.foreach_get('co',p);p=p.reshape(-1,3);q=np.empty(n*3,'f4');me.vertex_normals.foreach_get('vector',q);q=q.reshape(-1,3);f=np.array([t.vertices[:] for t in me.loop_triangles],'u4').ravel()
    z=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1);np.savez('../v/%s.npz'%nome,p=z(p),n=z(q),f=f);print(nome,n,len(f)//3)
def avalia(o):return bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
E1=open('q3.py').read()
# espuma sem o recorte do jato: quem abre caminho é o site
t=E1[E1.index("V,F=malha"):E1.index("m=mat('espuma'")].replace("if y>.3:esc-=","if 0:esc-=").replace("esc<.10","esc<.04").replace("rm.voxel_size=.0085","rm.voxel_size=.011")
exec(t);grava('espuma',me)
# gotas sobre o capô e o para-lama
V,F=malha(('capo','pintura'));f=lambda c,N:(c[:,0]>.80)*(c[:,2]>.70)*(N[:,2]>.55)*1.
p,N,r=amostra(V,F,9000,f,3);R=.0016+.0125*r.random(len(p))**3.4;g=[];
tr=np.zeros((0,4))
for i in np.argsort(-R):
    q=np.array([*p[i],R[i]])
    if len(tr) and (np.linalg.norm(tr[:,:3]-q[:3],axis=1)<(tr[:,3]+q[3])*1.05).any():continue
    tr=np.vstack([tr,q]);g.append((*p[i],*N[i],R[i]))
    if len(g)>=3600:break
g=np.array(g,'f4');np.savez('../v/gotas.npz',p=g[:,[0,2,1]]*[1,1,-1],n=g[:,[3,5,4]]*[1,1,-1],r=g[:,6]);print('gotas',len(g))
def separa(antes):return [o for o in bpy.data.objects if o not in antes and o.type in('MESH','CURVE')]
# politriz no próprio eixo: base em 0, eixo para cima
ant=set(bpy.data.objects);S_=open('q5.py').read();B=Matrix.Identity(4);exec(S_[S_.index("mat('boina'"):S_.index("render('5'")].replace(";B=",";B_=") )
for o in separa(ant):bpy.context.view_layer.update();me=avalia(o);grava('t_politriz_%s_%s'%(o.data.materials[0].name,o.name.replace('.','').replace(' ','')),me,o.matrix_world)
# pano
ant=set(bpy.data.objects);S_=open('q6.py').read();S_=S_[S_.index('from mathutils.bvhtree'):S_.index("render('6'")];mat('micro',(.86,.52,.02));exec(S_)
for o in separa(ant):bpy.context.view_layer.update();me=avalia(o);grava('t_pano_micro_a',me)
# extratora
ant=set(bpy.data.objects);S_=open('q9.py').read();exec(S_[S_.index("mat('acril'"):S_.index("area((.35")])
for i,o in enumerate(separa(ant)):bpy.context.view_layer.update();me=avalia(o);grava('t_extratora_%s_%d'%(o.data.materials[0].name,i),me,Matrix.Translation(-p0))
