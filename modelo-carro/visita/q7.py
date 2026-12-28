exec(open('cena.py').read())
# vitrificação: a água vira gota e corre
dia(.12,0);V,F=malha(('capo','pintura'))
f=lambda c,N:(c[:,0]>.75)*(c[:,2]>.70)*(N[:,2]>.55)*1.
gota=bpy.data.meshes.new('g');bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1);bm.to_mesh(gota);bm.free();gota.shade_smooth()
mat('agua',(1,1,1),0,trans=1,ior=1.33);gota.materials.append(MAT['agua'])
p,N,r=amostra(V,F,15000,f);R=.0011+.0125*r.random(len(p))**4.2;od=np.argsort(-R);g={};P=[];Ms=[]
for i in od:
    q=Vector(p[i]);e=float(R[i]);k=tuple(int(c//.012) for c in q);ok=True
    for a in(-1,0,1):
        for b in(-1,0,1):
            for c in(-1,0,1):
                for(w_,t) in g.get((k[0]+a,k[1]+b,k[2]+c),()):
                    if (w_-q).length<(t+e)*1.04:ok=False
    if not ok:continue
    g.setdefault(k,[]).append((q,e));n_=Vector(N[i]);P.append(q+n_*e*.30);Ms.append(n_.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((e*(1+.25*r.random()),e,e*.66)).to_4x4())
print('gotas',len(P));instancias('g',gota,P,Ms)
c=Vector((1.62,.16,.86));render('7',(2.18,.52,1.085),c,50,dof=((1.60,.17,.87),2.4),am=110)
