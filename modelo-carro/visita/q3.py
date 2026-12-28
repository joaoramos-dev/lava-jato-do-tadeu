exec(open('cena.py').read())
# lavagem: espuma cobrindo o carro e o jato abrindo caminho
molhar();dia(.6,2);
V,F=malha(('pintura','capo','vidro','farol','grade','plastico','lanterna'))
n=noise.noise;p,N,r=amostra(V,F,60000,lambda c,N:(c[:,2]>.30)*(1.+1.2*(N[:,2]>.4)));vs=[];fs=[]
bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1);bv=np.array([v.co[:] for v in bm.verts]);bf=np.array([[v.index for v in f.verts] for f in bm.faces]);bm.free();k_=0
for a_,q_,t in zip(p,N,r.random(len(p))):
    x,y,z=map(float,a_)
    g=n((x*1.9,y*1.9,z*1.2));h=n((x*6,y*6,z*1.6+9))
    esc=.5*g+.45*h+.24+(.22 if q_[2]>.45 else 0)-max(0,.70-z)*.45
    if y>.3:esc-=max(0,1.15-(((x-.50)/.62)**2+((z-.66)/.36)**2)**.5)*1.6
    if esc<.10:continue
    R=(.010+.034*t**2)*min(1.25,.55+esc*1.3);cs=Vector((x,y,z))+Vector(q_)*R*.35
    vs.append(bv*(R,R,R*.85)+np.array(cs));fs.append(bf+k_*len(bv));k_+=1
vs=np.concatenate(vs);fs=np.concatenate(fs);me=bpy.data.meshes.new('e');me.from_pydata(vs.tolist(),[],fs.tolist());o=obj('espuma',me,None)
rm=o.modifiers.new('r','REMESH');rm.mode='VOXEL';rm.voxel_size=.0085;sm=o.modifiers.new('s','SMOOTH');sm.factor=.5;sm.iterations=3
me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o);me.shade_smooth();print('espuma',k_,len(me.polygons))
m=mat('espuma',(.93,.95,.97),.45);b=m.node_tree.nodes['Principled BSDF'];b.inputs['Subsurface Weight'].default_value=.6;b.inputs['Subsurface Radius'].default_value=(.05,.05,.05);b.inputs['Subsurface Scale'].default_value=.6
s=Nos(m);vo=s.n('TexVoronoi');vo.inputs['Scale'].default_value=85;s.l(s.pos,vo.inputs['Vector']);s.relevo(vo.outputs[0],.55,.008);s.relevo(s.ruido(28,6),.5,.02)
obj('espuma',me,'espuma')
# poças de espuma no chão
rng=random.Random(3);bola=bpy.data.meshes.new('b');bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1);bm.to_mesh(bola);bm.free();bola.shade_smooth();bola.materials.append(MAT['espuma'])
P=[];Ms=[]
for k in range(1500):
    a=rng.random()*6.283;q=1+abs(rng.gauss(0,.22));x=2.05*math.cos(a)*q;y=1.0*math.sin(a)*q
    if n((x*1.3,y*1.3,4))<-.02:continue
    t=rng.uniform(.012,.05)*(1.4-min(1,(q-1)*2));P.append((x,y,.002));Ms.append(Matrix.Diagonal((t*1.5,t*1.5,t*.55)).to_4x4())
instancias('p',bola,P,Ms)
# lança e jato
mat('agua',(.95,.98,1),.0,trans=1,ior=1.33);mat('nevoa',(.95,.97,1),.6,trans=.4)
bic=Vector((2.05,2.15,1.12));alvo=Vector((.62,.86,.66));dr=(alvo-bic).normalized()
for r_,a_,b_,m_ in((.016,-.75,0,'metal'),(.024,-1.25,-.70,'plastico'),(.022,-.10,0,'fresta')):
    bpy.ops.mesh.primitive_cylinder_add(radius=r_,depth=b_-a_,vertices=24);o=bpy.context.object;o.matrix_world=Matrix.Translation(bic+dr*(a_+b_)/2)@dr.to_track_quat('Z','Y').to_matrix().to_4x4();o.data.materials.append(MAT[m_])
gota=bpy.data.meshes.new('g');bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1);bm.to_mesh(gota);bm.free();gota.shade_smooth();gota.materials.append(MAT['nevoa'])
L_=(alvo-bic).length;q_=dr.to_track_quat('Z','Y').to_matrix().to_4x4();P=[];Ms=[]
for k in range(9000):
    t=rng.random()**.8;ab=t*.17*L_;u=Vector((rng.gauss(0,.10)*ab*2.2,rng.uniform(-1,1)*ab,0));P.append(bic+dr*(t*L_)+(q_.to_3x3()@u));e=rng.uniform(.0008,.0030);Ms.append(q_@Matrix.Diagonal((e,e,e*rng.uniform(4,16))).to_4x4())
nr=Vector((.1,.95,.15))
for k in range(7000):
    t=abs(rng.gauss(0,.22));v=Vector((rng.gauss(0,1),abs(rng.gauss(0,.6)),rng.gauss(.2,1))).normalized();P.append(alvo+v*t*1.3+Vector((rng.gauss(0,.06),0,rng.gauss(0,.12))));e=rng.uniform(.0008,.0036)*(1.2-min(1,t));Ms.append(Matrix.Diagonal((e,e,e)).to_4x4())
instancias('g',gota,P,Ms)
render('3',(3.55,2.75,1.02),(.35,.30,.70),30,dof=((.9,.9,.75),2.2))
