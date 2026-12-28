# a rua vista de dentro da loja: sobrados, comércio de porta de aço, árvores com folhas, fiação, carros na vaga e a serra
import bpy,math,random,pickle,sys,os,numpy as np;from mathutils import Vector,Matrix,noise
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;random.seed(11);R=random
MAT={}
def mat(n,cor,rug=.8,met=0,suja=0,coat=0,trans=0,em=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];I=b.inputs;I['Base Color'].default_value=(*cor,1);I['Roughness'].default_value=rug;I['Metallic'].default_value=met;I['Coat Weight'].default_value=coat;I['Transmission Weight'].default_value=trans
    if em:I['Emission Color'].default_value=(*cor,1);I['Emission Strength'].default_value=em
    if suja:
        g=t.nodes.new('ShaderNodeNewGeometry');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,2.2,.35);t.links.new(g.outputs['Position'],mp.inputs[0]);nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=1.7;nz.inputs['Detail'].default_value=9;nz.inputs['Roughness'].default_value=.68;t.links.new(mp.outputs[0],nz.inputs['Vector'])
        r=t.nodes.new('ShaderNodeMapRange');r.inputs[1].default_value=.40;r.inputs[2].default_value=.72;r.inputs[3].default_value=0;r.inputs[4].default_value=suja;t.links.new(nz.outputs[0],r.inputs[0]);x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[6].default_value=(*cor,1);x.inputs[7].default_value=(*[c*.32+.02 for c in cor],1);t.links.new(r.outputs[0],x.inputs[0]);t.links.new(x.outputs[2],I['Base Color'])
    MAT[n]=m;return n
for n,c in dict(creme=(.66,.58,.42),terra=(.50,.24,.15),azulado=(.36,.45,.50),branco=(.72,.70,.65),ocre=(.62,.42,.18),verde=(.33,.42,.32),cinza=(.40,.40,.39),rosa=(.60,.40,.34)).items():mat(n,c,.88,suja=.75)
mat('caixilho',(.62,.60,.55),.5);mat('madeira',(.16,.08,.04),.6);mat('vidro',(.03,.045,.055),.04,coat=1);mat('aco',(.33,.34,.35),.42,.7,suja=.6);mat('escuro',(.012,.012,.013),.6);mat('telha',(.36,.13,.07),.85,suja=.6);mat('asfalto',(.075,.075,.078),.9,suja=.5);mat('calcada',(.40,.38,.35),.9,suja=.6);mat('meiofio',(.50,.49,.46),.85,suja=.5);mat('faixa',(.72,.72,.68),.7);mat('tronco',(.12,.085,.055),.95,suja=.4);mat('poste',(.38,.37,.35),.85,suja=.4);mat('fio',(.01,.01,.01),.6);mat('toldo1',(.30,.03,.03),.8);mat('toldo2',(.05,.14,.09),.8);mat('toldo3',(.55,.50,.40),.8);mat('placa1',(.60,.50,.08),.5);mat('placa2',(.06,.12,.30),.5);mat('luz',(1,.80,.55),.5,em=2.2)
for n,c in(('folha1',(.055,.135,.022)),('folha2',(.09,.19,.03)),('folha3',(.03,.085,.018))):
    mat(n,c,.55);b=MAT[n].node_tree.nodes['Principled BSDF'].inputs;b['Transmission Weight'].default_value=.0;b['Subsurface Weight'].default_value=.0
V={};F={}
def quad(m,vs,fs):
    v=V.setdefault(m,[]);f=F.setdefault(m,[]);o=len(v);v+=vs;f+=[tuple(o+i for i in q) for q in fs]
CX=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
def cx(m,x0,x1,y0,y1,z0,z1):quad(m,[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)],CX)
def cil(m,a,b,r0,r1=None,n=12):
    a,b=Vector(a),Vector(b);r1=r0 if r1 is None else r1;q=(b-a).to_track_quat('Z','Y').to_matrix();vs=[];
    for k in range(n):t=k*math.tau/n;d=q@Vector((math.cos(t),math.sin(t),0));vs+=[tuple(a+d*r0),tuple(b+d*r1)]
    quad(m,vs,[(2*k,2*((k+1)%n),2*((k+1)%n)+1,2*k+1) for k in range(n)]+[tuple(range(1,2*n,2))])
X=-18.7   # testada dos prédios
def janela(y,z,l,h,cor,tipo):
    cx('vidro',X-.12,X-.10,y,y+l,z,z+h);
    for a,b,c,d in((y-.07,y,z-.05,z+h+.07),(y+l,y+l+.07,z-.05,z+h+.07),(y-.07,y+l+.07,z+h,z+h+.08),(y-.14,y+l+.14,z-.12,z-.03)):cx('caixilho',X-.10,X+(.10 if c<z-.1 else .05),a,b,c,d)
    cx('caixilho',X-.10,X-.05,y+l/2-.025,y+l/2+.025,z,z+h);cx('caixilho',X-.10,X-.05,y,y+l,z+h*.68,z+h*.68+.04)
    if tipo==1:
        for s in(y-.07-l*.48,y+l+.07):
            cx('madeira',X,X+.05,s,s+l*.48,z-.03,z+h+.05)
            for k in range(int(h/.07)):cx('madeira',X+.05,X+.065,s+.05,s+l*.48-.05,z+.03+k*.07,z+.065+k*.07)
    if tipo==2:
        cx('cinza',X,X+.75,y-.25,y+l+.25,z-.30,z-.18)
        for k in range(int((l+.5)/.11)+1):cil('escuro',(X+.70,y-.25+k*.11,z-.18),(X+.70,y-.25+k*.11,z+.70),.010,n=5)
        cx('escuro',X+.67,X+.73,y-.27,y+l+.27,z+.70,z+.74)
    if tipo==3:cx('branco',X+.02,X+.32,y+l+.22,y+l+.85,z-.1,z+.34);cx('escuro',X+.32,X+.33,y+l+.30,y+l+.68,z-.04,z+.28)
def porta_aco(y,l,h,aberta):
    z=.12;ab=h*aberta
    if aberta:
        cx('escuro',X-2.4,X-2.35,y,y+l,z,z+h);cx('cinza',X-2.4,X-.05,y-.02,y,z,z+h);cx('cinza',X-2.4,X-.05,y+l,y+l+.02,z,z+h);cx('luz',X-1.6,X-1.4,y+.3,y+l-.3,z+h-.12,z+h-.06)
        for k in range(4):
            cx('caixilho',X-2.2,X-1.8,y+.1,y+l-.1,z+.3+k*.5,z+.34+k*.5)
            for j in range(int(l/.16)):cx(R.choice(('placa1','placa2','toldo1','branco','folha2','ocre')),X-2.1,X-1.95,y+.15+j*.16,y+.15+j*.16+R.uniform(.06,.12),z+.34+k*.5,z+.34+k*.5+R.uniform(.12,.34))
    k=z+ab
    while k<z+h:cx('aco',X-.06,X-.02,y,y+l,k,k+.045);cx('aco',X-.08,X-.05,y,y+l,k+.045,k+.085);k+=.085
    cx('aco',X-.1,X+.03,y-.09,y,z,z+h+.1);cx('aco',X-.1,X+.03,y+l,y+l+.09,z,z+h+.1);cx('caixilho',X-.1,X+.10,y-.12,y+l+.12,z+h,z+h+.32)
def toldo(m,y,l,z):quad(m,[(X,y,z),(X,y+l,z),(X+1.25,y+l,z-.42),(X+1.25,y,z-.42),(X+1.25,y+l,z-.62),(X+1.25,y,z-.62)],[(0,1,2,3),(3,2,4,5)])
def predio(y,l,h,m,andares,telhado):
    # fachada recortada por vãos simples: caixas maciças atrás das esquadrias
    n=max(1,round(l/3.0));w=l/n;hp=2.75;cx(m,X-7,X-2.45,y,y+l,.0,h);cx(m,X-2.5,X-.0,y,y+l,.12+hp+.0,h) if 0 else None
    for i in range(n):
        a=y+i*w;cx(m,X-2.5,X,a,a+.30,.0,3.05);cx(m,X-2.5,X,a+w-.30,a+w,.0,3.05);porta_aco(a+.42,w-.84,hp-.25,R.choice((0,0,.55,1,1)))
        cx(m,X-.30,X,a+.30,a+.42,0,3.05);cx(m,X-.30,X,a+w-.42,a+w-.30,0,3.05)
    cx(m,X-2.5,X,y,y+l,2.95,3.35);cx('caixilho',X,X+.09,y,y+l,3.24,3.36)
    if R.random()<.6:toldo(R.choice(('toldo1','toldo2','toldo3')),y+.25,l-.5,3.18)
    else:cx(R.choice(('placa1','placa2','branco')),X,X+.10,y+.4,y+l-.4,2.62,3.12)
    for a in range(andares):
        z=3.35+a*2.85;cx(m,X-2.5,X-.14,y,y+l,z,z+2.85);k=max(1,round(l/2.1));wj=l/k;tp=R.choice((0,1,2,3));lj=min(1.15,wj*.55)
        for i in range(k):
            c=y+(i+.5)*wj;janela(c-lj/2,z+.95,lj,1.25,m,tp if tp!=3 or i%2 else 0)
        # panos de parede em volta das janelas
        for i in range(k):c=y+(i+.5)*wj;cx(m,X-.14,X,y+i*wj,c-lj/2,z,z+2.85);cx(m,X-.14,X,c+lj/2,y+(i+1)*wj,z,z+2.85);cx(m,X-.14,X,c-lj/2,c+lj/2,z,z+.95);cx(m,X-.14,X,c-lj/2,c+lj/2,z+2.2,z+2.85)
        cx('caixilho',X,X+.06,y,y+l,z+2.80,z+2.88)
    z=3.35+andares*2.85
    if telhado:
        for k in range(int(l/.20)):
            yy=y-.1+k*.20
            for j in range(9):quad('telha',[(X+.45-j*.38,yy,z+.02+j*.16),(X+.45-j*.38,yy+.10,z+.085+j*.16),(X+.45-j*.38,yy+.20,z+.02+j*.16),(X+.45-j*.38-.42,yy,z+.18+j*.16),(X+.45-j*.38-.42,yy+.10,z+.235+j*.16),(X+.45-j*.38-.42,yy+.20,z+.18+j*.16)],[(0,1,4,3),(1,2,5,4)])
        cx('madeira',X-.2,X+.45,y-.1,y+l+.1,z-.10,z-.0)
    else:cx(m,X-.25,X+.02,y,y+l,z,z+.85);cx('caixilho',X-.30,X+.10,y-.05,y+l+.05,z+.85,z+.95);cil('azulado',(X-3,y+l*.6,z+.2),(X-3,y+l*.6,z+1.4),.75,n=20)
y=-21
for l,m,a,t in((5.2,'creme',1,1),(4.4,'azulado',2,0),(6.0,'terra',1,0),(4.6,'branco',1,1),(5.6,'ocre',2,0),(4.2,'verde',0,1),(5.4,'rosa',1,1),(5.0,'cinza',2,0),(5.0,'creme',1,0)):predio(y,l-.04,0,m,a,t);y+=l
cx('asfalto',-15.9,-6.2,-60,60,-.1,0);cx('calcada',X-.2,-16.2,-60,60,-.1,.12);cx('meiofio',-16.2,-16.02,-60,60,-.1,.14)
for k in range(-12,13):cx('faixa',-11.15,-11.03,k*4,k*4+2,0,.004)
for k in range(-60,60):cx('escuro',X-.2,-16.2,k*1.0,k*1.0+.012,.12,.1212)
# postes e fiação
for y in(-13.5,2.4,17.5):
    cil('poste',(-16.45,y,0),(-16.45,y,8.4),.15,.10,14);cx('madeira',-16.52,-16.38,y-.95,y+.95,7.7,7.82);cil('cinza',(-16.45,y+.32,6.5),(-16.45,y+.32,7.3),.22,n=16);cil('cinza',(-16.45,y,7.0),(-14.6,y,7.5),.035,n=8);cx('cinza',-15.0,-14.35,y-.10,y+.10,7.46,7.56)
P=[-30,-13.5,2.4,17.5,33]
for dz,dy in((7.85,0),(7.85,.0),(6.6,0),(6.35,0),(6.1,0),(5.95,0)):
    of=R.uniform(-.8,.8)
    for a,b in zip(P,P[1:]):
        pt=[(-16.45+(of if dz>7 else .1),a+(b-a)*t/14,dz-.42*(1-(2*t/14-1)**2)*(1 if dz>7 else 1.4)) for t in range(15)]
        for u,v in zip(pt,pt[1:]):cil('fio',u,v,.013 if dz>7 else .022,n=5)
# árvores: tronco, galhos e milhares de folhas
def arvore(x,y,h,copa,n,sem):
    r=random.Random(sem);cil('tronco',(x,y,0),(x+.1,y,h*.5),.15,.11,12);cent=[]
    for k in range(9):
        a=r.uniform(0,math.tau);d=copa*r.uniform(.25,.75);c=Vector((x+math.cos(a)*d,y+math.sin(a)*d,h*r.uniform(.72,1.08)));cil('tronco',(x+.1,y,h*.48),tuple(c),.06,.015,7);cent.append((c,copa*r.uniform(.42,.66)))
    for k in range(n):
        c,ra=cent[r.randrange(9)];d=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized()*ra*r.random()**.35;d.z*=.72;p=c+d;u=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,.6))).normalized();w=u.cross(Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1)))).normalized();s=r.uniform(.055,.115)
        quad(r.choice(('folha1','folha1','folha2','folha3')),[tuple(p-u*s),tuple(p+w*s*.45),tuple(p+u*s),tuple(p-w*s*.45)],[(0,1,2,3)])
for y,h,c,s in((-16.6,5.0,1.6,1),(-9.6,4.6,1.5,2),(-3.6,5.4,1.75,3),(6.6,4.9,1.6,4),(12.4,5.3,1.7,5),(19.4,4.8,1.6,6)):
    arvore(-17.0,y,h,c,15000,s);cx('meiofio',-17.5,-16.5,y-.5,y+.5,.10,.16)
for m in V:
    me=bpy.data.meshes.new(m);me.from_pydata(V[m],[],F[m]);me.materials.append(MAT[m]);o=bpy.data.objects.new(m,me);sc.collection.objects.link(o)
# carros na vaga: o próprio modelo do site, em outras cores
S=pickle.load(open('../v/real.pkl','rb'))
def carro(x,y,rot,cor):
    M=Matrix.Translation((x,y,0))@Matrix.Rotation(rot,4,'Z');mat('tinta%.2f'%y,cor,.35,coat=1)
    for k,m in(('pintura','tinta%.2f'%y),('capo','tinta%.2f'%y),('vidro','vidro'),('fora',None),('luzes','luz')):
        s=S[k];me=bpy.data.meshes.new(k);me.from_pydata(s['p'].tolist(),[],s['f'].tolist())
        if m is None:
            m='pecas'
            if m not in MAT:
                mat(m,(.02,.02,.02),.45);t=MAT[m].node_tree;a=t.nodes.new('ShaderNodeVertexColor');a.layer_name='c';t.links.new(a.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color'])
            at=me.color_attributes.new('c','FLOAT_COLOR','POINT');at.data.foreach_set('color',np.c_[s['c'][:,:3],np.ones(len(s['p']))].astype('f4').ravel())
        me.materials.append(MAT[m]);me.shade_smooth();o=bpy.data.objects.new(k,me);sc.collection.objects.link(o);o.matrix_world=M
carro(-14.9,-7.0,math.pi/2,(.55,.55,.54));carro(-14.95,8.9,math.pi/2,(.30,.012,.014));carro(-14.9,-15.6,math.pi/2,(.02,.022,.026))
# serra ao fundo, com o Dedo de Deus
def serra(x,cor,base,alt,sem,dedo=()):
    mat('s%d'%x,cor,1);pts=[]
    for k in range(400):
        y=-150+k*.75;h=base+alt*(.55+.6*noise.noise(Vector((y*.018,sem,0)))+.22*noise.noise(Vector((y*.07,sem,3)))+.09*noise.noise(Vector((y*.3,sem,5)))+.03*noise.noise(Vector((y*1.1,sem,5))))
        for c,a,g in dedo:h+=a*math.exp(-abs((y-c)/g)**2.6)
        pts.append((y,h))
    vs=[(x,y,0) for y,h in pts]+[(x,y,h) for y,h in pts];n=len(pts);me=bpy.data.meshes.new('s');me.from_pydata(vs,[],[(i,i+1,n+i+1,n+i) for i in range(n-1)]);me.materials.append(MAT['s%d'%x]);o=bpy.data.objects.new('s',me);sc.collection.objects.link(o)
serra(-190,(.33,.44,.54),14,44,2.2,[(18,34,3.2),(26,17,3.5),(8,18,5),(-4,13,5)]);serra(-120,(.12,.20,.19),8,26,8.1)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;b=t.nodes['Background'];g=t.nodes.new('ShaderNodeTexCoord');sx=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(g.outputs['Generated'],sx.inputs[0]);rp=t.nodes.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].color=(.80,.87,.93,1);rp.color_ramp.elements[1].color=(.23,.44,.78,1);rp.color_ramp.elements[1].position=.55
nz=t.nodes.new('ShaderNodeTexNoise');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,1,3.2);t.links.new(g.outputs['Generated'],mp.inputs[0]);t.links.new(mp.outputs[0],nz.inputs['Vector']);nz.inputs['Scale'].default_value=2.6;nz.inputs['Detail'].default_value=8;mr=t.nodes.new('ShaderNodeMapRange');mr.inputs[1].default_value=.50;mr.inputs[2].default_value=.70;t.links.new(nz.outputs[0],mr.inputs[0]);mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[7].default_value=(.96,.96,.97,1);t.links.new(sx.outputs[2],rp.inputs[0]);t.links.new(rp.outputs[0],mx.inputs[6]);t.links.new(mr.outputs[0],mx.inputs[0]);t.links.new(mx.outputs[2],b.inputs[0]);b.inputs[1].default_value=.95
l=bpy.data.lights.new('sol','SUN');l.energy=3.6;l.angle=.009;l.color=(1,.92,.80);o=bpy.data.objects.new('sol',l);sc.collection.objects.link(o);o.rotation_euler=Vector((-.70,.62,-.72)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.lens=20;co.location=(0,0,1.4);co.rotation_euler=(Vector((-19,0,2.6))-Vector((0,0,1.4))).to_track_quat('-Z','Y').to_euler();cam.dof.use_dof=True;cam.dof.focus_distance=2.6;cam.dof.aperture_fstop=float(os.environ.get('FS','2.0'));cam.clip_end=500
q=float(os.environ.get('Q','1'));sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=int(os.environ.get('AM','64'));cy.use_denoising=True;cy.max_bounces=5;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.04;sc.render.threads_mode='FIXED';sc.render.threads=int(os.environ.get('T','2'));sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.25
sc.render.resolution_x=int(1600*q);sc.render.resolution_y=int(640*q);sc.render.image_settings.file_format='PNG';sc.render.filepath=os.path.abspath('../s3/rua2.png');bpy.ops.render.render(write_still=True)
