# A loja: x cresce para o fundo. Boca em x=-5.6, fundo em x=6.2, largura 6.6, pé-direito 3.5
import sys,random,os
exec(open('cortes.py').read());exec(open('pecas.py').read())
random.seed(4)
from mathutils import noise as _n
noise_=_n.noise
W=3.3;H=3.5;XB=-5.6;XF=6.2
sc=bpy.context.scene
def nos(n,cor,rug=.5,**k):
    m=mat(n,cor,rug,**k);MAT[n]=m;return m,m.node_tree,m.node_tree.nodes['Principled BSDF']
def bloco(m,c,t,b=0,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.data.transform(Matrix.Diagonal((*t,1)));o.matrix_world=Matrix.Translation(c)@(rot or Matrix.Identity(4));o.data.materials.append(MAT[m])
    if b:mod_bevel(o,b,2)
    return o
def prisma(m,pts,plano,a,b):
    # polígono extrudado entre a e b no eixo normal ao plano
    n=len(pts);f3={'xz':lambda p,s:(p[0],s,p[1]),'yz':lambda p,s:(s,p[0],p[1])}[plano]
    v=[f3(p,a) for p in pts]+[f3(p,b) for p in pts];f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    me=bpy.data.meshes.new('p');me.from_pydata(v,[],f);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    return novo('p',me,m)
# materiais da loja
_,t,b=nos('preto',(.006,.006,.007),.16)
nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=2.2;nz.inputs['Detail'].default_value=6
bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.10;bp.inputs['Distance'].default_value=.05;t.links.new(nz.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
_,t,b=nos('verm',(.62,.010,.008),.22)
bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.10;bp.inputs['Distance'].default_value=.04;nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=3;t.links.new(nz.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
nos('cimento',(.30,.30,.30),.8);nos('rua',(.09,.09,.09),.85);nos('branco',(.66,.63,.55),.5);nos('trilho',(.02,.02,.02),.4)
m,t,b=nos('led',(1,1,1),.5);b.inputs['Emission Color'].default_value=(1,.97,.92,1);b.inputs['Emission Strength'].default_value=26
nos('perola',(.02,.02,.022),.12)
# piso: placas de pvc canelado, xadrez cinza com vermelho perto das paredes
m,t,b=nos('piso',(.03,.03,.03),.38);N=t.nodes;L=t.links
gc=N.new('ShaderNodeNewGeometry');sp=N.new('ShaderNodeSeparateXYZ');L.new(gc.outputs['Position'],sp.inputs[0])
def M(op,a,b_=None,c_=None):
    q=N.new('ShaderNodeMath');q.operation=op
    for i,v in enumerate((a,b_,c_)):
        if v is None:continue
        if isinstance(v,(int,float)):q.inputs[i].default_value=v
        else:L.new(v,q.inputs[i])
    return q.outputs[0]
P=.40
ix=M('FLOOR',M('DIVIDE',sp.outputs[0],P));iy=M('FLOOR',M('DIVIDE',sp.outputs[1],P));par=M('PINGPONG',M('ADD',ix,iy),1)
fx=M('MULTIPLY',M('FRACT',M('DIVIDE',sp.outputs[0],P)),1);fy=M('FRACT',M('DIVIDE',sp.outputs[1],P))
coord=M('ADD',M('MULTIPLY',fx,par),M('MULTIPLY',fy,M('SUBTRACT',1,par)))
can=M('SINE',M('MULTIPLY',coord,2*math.pi*11))
bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.8;bp.inputs['Distance'].default_value=.006;L.new(can,bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal'])
borda=M('GREATER_THAN',M('ABSOLUTE',sp.outputs[1]),1.6)
mx=N.new('ShaderNodeMix');mx.data_type='RGBA';L.new(M('MULTIPLY',borda,par),mx.inputs[0]);mx.inputs[6].default_value=(.045,.046,.05,1);mx.inputs[7].default_value=(.30,.008,.008,1);L.new(mx.outputs[2],b.inputs['Base Color'])
nz=N.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=1.1;nz.inputs['Detail'].default_value=5;nz.inputs['Distortion'].default_value=.4
rp=N.new('ShaderNodeMapRange');rp.inputs[1].default_value=.45;rp.inputs[2].default_value=.62;rp.inputs[3].default_value=.42;rp.inputs[4].default_value=.06;L.new(nz.outputs[0],rp.inputs[0]);L.new(rp.outputs[0],b.inputs['Roughness'])
# casca
bloco('piso',(.3,0,-.05),(XF-XB,2*W,.1));bloco('rua',(-14,0,-.06),(16.8,40,.1));bloco('mato' if 0 else 'cimento',(-120,0,-.2),(200,400,.1))
bloco('preto',(.3,W+.05,H/2),(XF-XB,.1,H));bloco('preto',(.3,-W-.05,H/2),(XF-XB,.1,H));bloco('preto',(XF+.05,0,H/2),(.1,2*W,H));bloco('preto',(.3,0,H+.05),(XF-XB,2*W,.1))
# faixa vermelha em ângulo, como na loja
z0,z1=2.36,2.82
for s in(-1,1):
    y=s*(W-.012)
    prisma('verm',[(XB,z0-.0),(XB+.9,z0),(XB+.55,.0),(XB,.0)],'xz',y,y-s*.02)
    prisma('verm',[(XB,z1),(XF,z1),(XF,z0),(XB,z0)],'xz',y,y-s*.02)
    prisma('verm',[(1.2,z0),(1.75,z0),(1.2,1.5),(.65,1.5)],'xz',y,y-s*.02);prisma('verm',[(.65,1.5),(1.2,1.5),(1.2,0),(.65,0)],'xz',y,y-s*.02)
prisma('verm',[(-W,z1),(W,z1),(W,z0),(-W,z0)],'yz',XF-.012,XF-.03)
prisma('verm',[(W-.35,z0),(W,z0),(W,0),(W-.35,0)],'yz',XF-.012,XF-.03);prisma('verm',[(-W,z0),(-W+.35,z0),(-W+.35,0),(-W,0)],'yz',XF-.012,XF-.03)
# pilar, armário, porta, painel de ferramentas
bloco('branco',(1.0,-W+.22,H/2),(.34,.36,H));bloco('branco',(XF-.2,1.7,1.1),(.36,1.0,2.2),.01);bloco('trilho',(XF-.39,1.7,1.0),(.01,.9,.75))
bloco('branco',(XF-.06,-1.5,1.08),(.06,.85,2.15),.008)
for i in range(5):bloco('placa' if i%2 else 'trilho',(XF-.42,1.4+i*.14,.76),(.08,.08,.24),.02)
bloco('branco',(3.6,W-.04,1.5),(1.3,.03,.9))
nos('pano',(.75,.55,.06),.95);nos('pano2',(.75,.75,.72),.95)
for i,k in enumerate(('pano','pano2','pano','trilho','verm')):bloco(k,(3.15+i*.22,W-.09,1.42-.05*(i%2)),(.13,.05,.42),.02)
# teto: fileiras de tubos em zigue-zague, com perfil
seg_=.62;nf=11;ZL=H-.16
for r in range(nf):
    x0=XB+1.1+r*.92
    pts=[(x0+(.30 if k%2 else 0),-W+.35+k*(2*W-.7)/10) for k in range(11)]
    for(a,b_) in zip(pts,pts[1:]):
        d=Vector((b_[0]-a[0],b_[1]-a[1],0));l=d.length;ang=math.atan2(d.y,d.x);c=((a[0]+b_[0])/2,(a[1]+b_[1])/2,ZL)
        R=Matrix.Rotation(ang,4,'Z');o=bloco('led',c,(l*.90,.030,.022),0,R);o.name='tubo';bloco('trilho',(c[0],c[1],c[2]+.03),(l,.045,.03),0,R)
# fachada
nos('pilarf',(.42,.42,.43),.75)
for s in(-1,1):bloco('pilarf',(XB-.1,s*(W+.55),2.3),(.7,1.1,4.6),.02)
bloco('pilarf',(XB-.1,0,4.7),(.9,2*W+2.2,.9),.02);bloco('trilho',(XB-.15,0,4.2),(.3,2*W,.12))
img=bpy.data.images.load(os.path.abspath('../s3/placa.png'))
m,t,b=nos('letreiro',(1,1,1),.35);ti=t.nodes.new('ShaderNodeTexImage');ti.image=img;t.links.new(ti.outputs[0],b.inputs['Base Color']);t.links.new(ti.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=.25
me=bpy.data.meshes.new('l');xs=XB-.32;hh=2*W*300/2000
me.from_pydata([(xs,W,3.22),(xs,-W,3.22),(xs,-W,3.22+hh),(xs,W,3.22+hh)],[],[(0,1,2,3)]);uv=me.uv_layers.new()
for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=q
novo('letreiro',me,'letreiro');bloco('trilho',(xs+.12,0,3.22+hh/2),(.2,2*W,hh))
nos('calcada',(.34,.33,.31),.85);nos('casa1',(.52,.40,.26),.9);nos('casa2',(.45,.50,.50),.9);nos('casa3',(.55,.28,.20),.9);nos('mato',(.05,.10,.035),.95);nos('serra1',(.13,.20,.22),1);nos('serra2',(.30,.40,.47),1)
bloco('calcada',(-17.5,0,.05),(2.4,40,.14),.02)
yy=-19
while yy<19:
    l_=random.uniform(3.6,5.4);h_=random.uniform(3.2,6.4);bloco(random.choice(('casa1','casa2','casa3','pilarf')),(-21,yy+l_/2,h_/2),(4,l_-.1,h_))
    for k in range(int(l_//1.6)):bloco('trilho',(-18.98,yy+.9+k*1.6,1.3 if h_<4.5 else 1.5),(.05,.9,1.5))
    yy+=l_
for i in range(9):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=1.3,location=(-17.6,-17+i*4.3+random.random(),3.3));o=bpy.context.object;o.data.materials.append(MAT['mato'])
    for v in o.data.vertices:v.co*=1+.45*noise_(v.co*1.6+Vector((i*7,0,0)))+.2*noise_(v.co*6)
    bloco('trilho',(-17.6,o.location.y,1.2),(.14,.14,2.6))
def serra(m,x,base,alt,sem,dedo=None):
    pts=[]
    for k in range(161):
        y=-140+k*1.75;h=base+alt*(.55+.6*noise_(Vector((y*.018,sem,0)))+.22*noise_(Vector((y*.07,sem,3)))+.07*noise_(Vector((y*.3,sem,5))))
        if dedo:
            for c,a,g in dedo:h+=a*math.exp(-abs((y-c)/g)**2.6)
        pts.append((y,h))
    prisma(m,[(-140,0)]+pts+[(140,0)],'yz',x,x-.5)
serra('serra2',-190,10,34,2.2,[(18,26,3.2),(26,13,3.5),(8,14,5),(-4,10,5)]);serra('serra1',-120,4,18,8.1)
# luz do dia do lado de fora
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.62,.74,.88,1);bg.inputs[1].default_value=.55
def area(p,t_,sx,sy,e,cor=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=cor;o=bpy.data.objects.new('a',l);sc.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector(t_)-Vector(p)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;o.visible_glossy=False;return o
area((.3,0,H-.3),(.3,0,0),9,5,190,(1,.97,.93))
CARRO=[o for o in bpy.data.objects if o.type=='MESH' and o.data.materials and o.data.materials[0].name in dict(capo=1,motor=1,metal=1,estofado=1,costura=1,pintura=1,vidro=1,borracha=1,fresta=1,plastico=1,placa=1,texto=1,farol=1,led=0,pneu=1,roda=1,disco=1,grade=1,lanterna=1,projetor=1,ledtras=1) and not o.name.startswith(('Cube','p.','tubo','letreiro'))]
def cor(c,rug=.16,met=.0):
    for k in('pintura','capo'):
        b=MAT[k].node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rug;b.inputs['Metallic'].default_value=met;b.inputs['Coat Roughness'].default_value=.02
AZUL=(.10,.24,.50);cor(AZUL,.30,.55)
def render(nome,p,t_,lens=35,w_=1280,h_=720,am=48,dof=None,roll=0):
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.lens=lens;co.location=p;co.rotation_euler=(Vector(t_)-Vector(p)).to_track_quat('-Z','Y').to_euler();cam.clip_start=.02;cam.shift_x,cam.shift_y=globals().get("SHIFT",(0,0))
    if dof:cam.dof.use_dof=True;cam.dof.focus_distance=(Vector(dof[0])-Vector(p)).length;cam.dof.aperture_fstop=dof[1]
    sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=am;cy.use_denoising=True;cy.max_bounces=7;cy.sample_clamp_indirect=6;cy.caustics_reflective=False;cy.caustics_refractive=False;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.03
    sc.render.threads_mode='FIXED';sc.render.threads=THREADS;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=EXPO
    sc.render.resolution_x=w_;sc.render.resolution_y=h_;sc.render.image_settings.file_format='PNG';sc.render.filepath=os.path.abspath('../s3/q-%s.png'%nome);bpy.ops.render.render(write_still=True)
THREADS=4;EXPO=0
