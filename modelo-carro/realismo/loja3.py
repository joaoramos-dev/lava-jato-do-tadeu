# loja: a casca de sempre com os objetos das fotos (armário com frascos, painel de panos, porta) e equipamento de trabalho; luz gravada de novo
import time,itertools;t0=time.time()
exec(open('cena.py').read())
for o in list(CARRO):bpy.data.objects.remove(o)
from kit import *
def caixa(m,c,t):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.data.transform(Matrix.Diagonal((*t,1)));o.matrix_world=Matrix.Translation(c);o.data.materials.append(MAT[m]);return o
mat('viz1',(.34,.30,.25),.9);mat('viz2',(.22,.24,.25),.9);mat('cinza2',(.20,.20,.21),.9)
caixa('viz1',(-5.35,8.6,4),(.5,9.6,8));caixa('viz2',(-5.35,-8.6,4),(.5,9.6,8));caixa('cinza2',(-5.5,0,6.6),(.6,8.8,3.0))
for s in(-1,1):caixa('trilho',(-5.62,s*7.4,1.35),(.06,3.6,2.7))
dia(.55,0)
RUA=('casa1','casa2','casa3','mato','calcada','serra1','serra2');W=3.3;H=3.5;XB=-5.6;XF=6.2
# sai a mobília antiga: caixas brancas do fundo, panos e quadrinho
for o in [o for o in bpy.data.objects if o.type=='MESH']:
    m=o.data.materials[0].name.split('.')[0];c=o.matrix_world@Vector([sum(k[i] for k in o.bound_box)/8 for i in range(3)])
    if (m in('pano','pano2')) or (m=='branco' and c.x>3) or (m in('placa','trilho') and c.x>5.6 and c.z<2) or (m in('trilho','verm') and abs(c.y)>3.1 and 3<c.x<4.4 and abs(c.z-1.4)<.2 and o.dimensions.x<.3):bpy.data.objects.remove(o)
OBJ=[]
BR=(.62,.60,.54);BRS=(.52,.50,.44);PR=(.012,.012,.013);CZ=(.16,.16,.165);AC=(.45,.45,.46);AM=(.72,.42,.02);VE=(.50,.010,.010);AZ=(.02,.10,.32)
def p(q,ang=40):
    v,n,c,t,f=fecha([q],ang);me=bpy.data.meshes.new('p');me.from_pydata(v.tolist(),[],f.tolist());me.shade_smooth();o=bpy.data.objects.new('p',me);sc.collection.objects.link(o);me.materials.append(MAT['cinza2']);OBJ.append((o,c,n));return o
import bmesh
def chanfro(h,r,**kw):
    """caixa com um só chanfro nas quinas: 44 triângulos no lugar de 108"""
    h=np.array(h,float);r=min(r,h.min()*.9);V=np.array([[(h[i]-(0 if i==a else r))*s[i] for i in range(3)] for a in range(3) for s in itertools.product((-1,1),repeat=3)]);bm=bmesh.new();[bm.verts.new(v) for v in V];bmesh.ops.convex_hull(bm,input=bm.verts);bm.verts.index_update();V=np.array([v.co[:] for v in bm.verts]);F=np.array([[v.index for v in f.verts] for f in bm.faces]);bm.free();return Peca(V,F,**kw)
def B(c,h,cor,rug=.45,r=.006,k=1):
    # o que tem menos de 2 cm ou quase não tem espessura vira caixa simples: ninguém vê a quina
    miudo=min(h)<.0045 or max(h)<.03 or c[2]<.01;return p((bloco(h,.0,(1,1,1),1,cor=cor,rug=rug) if miudo else chanfro(h,r,cor=cor,rug=rug) if k==1 else bloco(h,r,(1,1,1),k,cor=cor,rug=rug)).mov(c))
Tn=lambda perf,c,cor,rug=.4,n=16,pinta=None:p((lambda q:(q.pinta(q.V[:,2]>pinta[0],pinta[1]) if pinta else q,q.mov(c))[1])(torno(perf,n,cor=cor,rug=rug)))
# armário branco: portas em cima, nicho com frascos, portas embaixo
x,y=XF-.02,1.72
B((x-.19,y,2.10),(.19,.52,.52),BR,.38);B((x-.19,y,.40),(.19,.52,.40),BR,.38)
for s in(-1,1):B((x-.19,y+s*.505,1.19),(.19,.015,.40),BR,.38)
B((x-.012,y,1.19),(.012,.50,.40),BRS,.5);B((x-.19,y,1.20),(.185,.49,.009),BR,.4)
for s in(-1,1):
    for z,h in((2.10,.505),(.40,.385)):B((x-.388,y+s*.258,z),(.009,.252,h),BR,.34,.004);B((x-.402,y+s*.045,z-h*.55 if z>1 else z+h*.6),(.006,.006,.055),AC,.25,.004)
rs=random.Random(5)
FR=[(0,0),(.034,0),(.036,.01),(.036,.13),(.030,.155),(.013,.170),(.013,.185)]
def frasco(c,cor,t=1.,gat=True):
    Tn([(a*t,b*t) for a,b in FR],c,cor,.25,12)
    if gat:B((c[0]-.012*t,c[1],c[2]+.205*t),(.030*t,.010*t,.018*t),rs.choice((PR,VE,(.5,.5,.5))),.4,.004);B((c[0]-.036*t,c[1],c[2]+.180*t),(.004*t,.006*t,.020*t),PR,.4,.002)
    else:Tn([(.0,.215*t),(.016*t,.213*t),(.017*t,.18*t)],c,PR,.4,10)
    p(torno([(.0368*t,.035*t),(.0368*t,.105*t)],12,cor=rs.choice((VE,(.55,.55,.52),AM,(.5,.5,.5))),rug=.4).mov(c))
for i in range(9):frasco((x-.19+rs.uniform(-.05,.03),y-.42+i*.105,1.21),rs.choice((PR,PR,PR,(.05,.05,.055),(.30,.012,.012))),rs.uniform(.95,1.25),i%3!=0)
for i in range(8):frasco((x-.19+rs.uniform(-.05,.03),y-.40+i*.115,.805),rs.choice((PR,PR,AZ,(.5,.5,.46),AM)),rs.uniform(1.0,1.35),i%2==0)
# porta branca com fechadura, papel e interruptor; quadro de luz e relógio
B((XF-.035,-1.50,1.08),(.035,.44,1.08),BR,.42);
for s in(-1,1):B((XF-.05,-1.50+s*.475,1.10),(.05,.035,1.12),BRS,.5)
B((XF-.05,-1.50,2.20),(.05,.51,.035),BRS,.5);Tn([(0,0),(.022,0),(.024,.05),(.0,.055)],(XF-.13,-1.15,1.02),AC,.25);B((XF-.075,-1.42,1.62),(.002,.105,.148),(.66,.66,.62),.8,.001);B((XF-.075,-1.60,1.45),(.002,.075,.105),(.60,.52,.10),.8,.001)
B((XF-.02,-.70,1.70),(.02,.16,.22),(.42,.42,.41),.45);B((XF-.02,-.72,1.18),(.012,.035,.055),BR,.5);p(torno([(0,.02),(.150,.02),(.158,.035),(.170,.03),(.172,0)],28,cor=PR,rug=.35).pinta(slice(0,0)).gira('y',-math.pi/2).mov((XF-.002,.35,2.02)));p(torno([(0,.022),(.149,.022)],28,cor=(.62,.62,.60),rug=.5).gira('y',-math.pi/2).mov((XF-.002,.35,2.02)))
for a,l in((.9,.085),(2.6,.125)):p(tubo([(XF-.027,.35,2.02),(XF-.027,.35+l*math.cos(a),2.02+l*math.sin(a))],.005,2,5,cor=PR,rug=.5))
# painel perfurado com panos de microfibra pendurados e escovas
yw=W-.025
B((3.45,yw,1.62),(.80,.012,.55),(.60,.59,.55),.55,.004)
for i in range(13):
    for j in range(9):p(torno([(0,.0),(.009,.0)],6,cor=(.02,.02,.02),rug=.9).gira('x',math.pi/2).mov((2.76+i*.115,yw-.0128,1.16+j*.115)))
def panoP(cx_,z,l,h,cor):
    U,V_=np.meshgrid(np.linspace(-1,1,12),np.linspace(0,1,8),indexing='ij');s=rs.uniform(0,9);ap=.35+.65*V_**.6
    X_=cx_+U*l*ap;Z_=z-V_*h*(1-.10*np.abs(U)*rs.uniform(-1,1))-.02*U**2;Y_=yw-.045-.028*np.sin(U*7+s+V_*1.2)*(.4+.6*V_)-.018*np.cos(U*15+s)*V_-.02*V_
    p(grade_(np.stack([X_,Y_,Z_],2),cor=cor,rug=.95),80);p(tubo([(cx_,yw,z+.005),(cx_,yw-.05,z+.004),(cx_,yw-.062,z+.03)],.005,6,6,cor=AC,rug=.3))
for cx_,z,l,h,cor in((2.86,2.02,.105,.46,AM),(3.12,2.04,.120,.56,(.74,.47,.04)),(3.40,2.00,.10,.40,(.60,.60,.57)),(3.64,2.03,.115,.52,AM),(3.18,1.56,.10,.36,(.66,.38,.02)),(3.90,2.0,.095,.42,(.05,.16,.38))):panoP(cx_,z,l,h,cor)
for i,(cx_,cor) in enumerate(((3.62,VE),(3.78,PR),(3.94,AZ),(4.08,AM))):B((cx_,yw-.045,1.47),(.013,.012,.075),cor,.4,.008);p(torno([(0,-.01),(.022,-.01),(.026,-.045),(.024,-.075),(0,-.076)],10,cor=PR,rug=.9).mov((cx_,yw-.045,1.40)))
# prateleira de ferro com galões
for z in(.50,.95):
    B((1.95,W-.20,z),(.42,.17,.010),CZ,.4,.003)
    for i in range(5):
        c=rs.choice(((.60,.60,.56),AM,VE,AZ,PR));t=rs.uniform(.9,1.1);xx=1.63+i*.16;B((xx,W-.20,z+.01+.115*t),(.062,.075,.115*t),c,.35,.018,2);Tn([(0,.03),(.019,.03),(.021,.0)],(xx+.02,W-.20,z+.012+.23*t),PR,.4,10);B((xx,W-.277,z+.01+.11*t),(.045,.0015,.06),(.60,.60,.57),.6,.001)
for dx in(-.40,.40):
    for dy in(-.36,-.05):B((1.95+dx,W+dy,.52),(.012,.012,.52),CZ,.4,.002)
# lavadora de alta pressão, com mangueira
lx,ly=2.45,-W+.52
B((lx,ly,.50),(.17,.15,.235),(.52,.012,.012),.30,.05,3);B((lx,ly,.755),(.15,.13,.05),PR,.4,.03,2);B((lx-.172,ly,.52),(.006,.085,.10),PR,.35,.004)
for s in(-1,1):
    p(torno([(.05,.0),(.125,.0),(.135,.012),(.135,.045),(.12,.055),(.05,.05)],24,cor=PR,rug=.7).gira('x',math.pi/2).mov((lx+.05,ly+s*.175+.026,.137)));p(torno([(0,.0),(.05,.0),(.055,.02)],16,cor=AC,rug=.3).gira('x',math.pi/2).mov((lx+.05,ly+s*.205+.0,.137)))
    p(tubo([(lx+.15,ly+s*.13,.30),(lx+.17,ly+s*.13,.80),(lx+.19,ly+s*.13,1.02)],.013,8,8,cor=AC,rug=.25))
p(tubo([(lx+.19,ly-.13,1.02),(lx+.19,ly+.13,1.02)],.017,3,8,cor=PR,rug=.6));B((lx-.05,ly,.20),(.16,.10,.045),PR,.5,.02)
h=[(lx-.17,ly+.06,.36),(lx-.30,ly+.10,.18),(lx-.42,ly+.02,.022)]
for k in range(46):a=k*.42;r=.26-.0016*k;h.append((lx-.70+r*math.cos(a),ly-.02+r*.9*math.sin(a),.018+.028*(k//15)))
p(tubo(h,.0125,170,5,cor=(.014,.014,.015),rug=.45))
# carretel de mangueira na parede da direita
p(torno([(.05,-.02),(.21,-.02),(.215,-.01),(.05,.0)],26,cor=VE,rug=.35).gira('x',-math.pi/2).mov((4.35,-W+.04,1.55)));p(torno([(.05,-.0),(.21,.0),(.215,.01),(.05,.012)],26,cor=VE,rug=.35).gira('x',-math.pi/2).mov((4.35,-W+.20,1.55)))
for k in range(5):
    a=np.linspace(0,2*math.pi,24);r=.175+.012*(k%2);p(tubo(np.stack([4.35+r*np.cos(a),np.full(24,-W+.065+.028*k),1.55+r*np.sin(a)],1),.0155,24,5,cor=(.60,.36,.02),rug=.4,reto=True))
p(tubo([(4.52,-W+.12,1.52),(4.56,-W+.12,1.1),(4.50,-W+.14,.62),(4.44,-W+.13,.40)],.0155,20,8,cor=(.60,.36,.02),rug=.4))
# baldes com grade de fundo, extratora
for bx,by,cor in((3.35,-W+.42,PR),(3.72,-W+.40,(.46,.012,.012)),(4.62,W-.45,PR)):
    p(torno([(0,.01),(.125,.01),(.128,.0),(.152,.335),(.163,.337),(.163,.350),(.150,.352),(.146,.33),(.130,.05)],26,cor=cor,rug=.38).mov((bx,by,0)));p(tubo([(bx-.155,by,.32),(bx-.10,by+.10,.24),(bx,by+.155,.20),(bx+.10,by+.10,.24),(bx+.155,by,.32)],.004,16,5,cor=AC,rug=.3))
ex,ey=5.45,-W+.62
p(torno([(0,.10),(.20,.10),(.215,.13),(.215,.44),(.205,.46)],28,cor=AC,rug=.24).mov((ex,ey,0)));p(torno([(.205,.455),(.222,.46),(.222,.50),(.19,.62),(.13,.66),(0,.665)],28,cor=(.48,.30,.02),rug=.4).mov((ex,ey,0)));B((ex,ey,.69),(.07,.018,.02),PR,.5,.012)
for s in(-1,1):
    for t in(-1,1):p(torno([(0,0),(.035,.0),(.04,.03),(.03,.065),(.0,.07)],12,cor=PR,rug=.5).mov((ex+s*.16,ey+t*.16,0)))
p(tubo([(ex-.215,ey,.33),(ex-.38,ey+.05,.36),(ex-.50,ey+.12,.12),(ex-.72,ey+.05,.03),(ex-.95,ey-.12,.03)],.022,44,8,cor=(.02,.02,.022),rug=.45))
# banquinho com rodinhas do detalhista e refletor em tripé
p(torno([(0,.40),(.155,.40),(.165,.385),(.165,.35),(.0,.345)],24,cor=(.35,.010,.010),rug=.45).mov((5.35,2.65,0)));p(tubo([(5.35,2.65,.35),(5.35,2.65,.12)],.022,3,10,cor=AC,rug=.2))
for k in range(5):a=k*math.tau/5;p(tubo([(5.35,2.65,.12),(5.35+.20*math.cos(a),2.65+.20*math.sin(a),.07)],.013,3,6,cor=PR,rug=.4));p(torno([(0,-.012),(.026,-.012),(.026,.012),(0,.012)],10,cor=PR,rug=.5).gira('x',math.pi/2).mov((5.35+.20*math.cos(a),2.65+.20*math.sin(a),.028)))
# ralo na boca da loja, rodapé, canos e emendas das luminárias
for i in range(41):B((-5.18,-3.24+i*.162,.0035),(.075,.055,.0035),(.10,.10,.105),.5,.002)
B((-5.18,0,.0012),(.085,W,.0012),(.004,.004,.004),.9,.001)
for s in(-1,1):p(tubo([(-5.3,s*(W-.03),3.12),(0,s*(W-.03),3.12),(6.1,s*(W-.03),3.12)],.013,3,8,cor=(.10,.10,.10),rug=.5,reto=True))
p(tubo([(1.0,-W+.42,3.40),(1.0,-W+.42,1.45)],.012,2,8,cor=(.45,.44,.41),rug=.5,reto=True));B((1.0,-W+.415,1.40),(.045,.014,.065),BR,.4,.008)
lum=[o for o in bpy.data.objects if o.name.startswith('tubo')]
for o in lum:
    a=o.matrix_world;l=max(v.co.x for v in o.data.vertices)
    for s in(-1,1):
        q=bloco((.030,.021,.017),.0,(1,1,1),1,cor=(.30,.30,.30),rug=.5);M_=np.array(a);q.V=(np.c_[q.V+[s*(l+.022),0,.004],np.ones(len(q.V))]@M_.T)[:,:3];p(q)
for r_ in range(0,11,2):
    xx=XB+1.1+r_*.92+.15
    for yy in(-2.0,0,2.0):p(tubo([(xx,yy,H-.13),(xx,yy,H)],.003,2,4,cor=(.2,.2,.2),rug=.5,reto=True))
print('objetos',len(OBJ),time.time()-t0,flush=True)
if os.environ.get('CONTA'):
    import collections;Z=[]
    for o,c,n in OBJ:
        t=sum(len(f.vertices)-2 for f in o.data.polygons);Z.append((t,len(o.data.vertices),tuple(round(v,2) for v in o.dimensions)))
    print(sum(z[0] for z in Z),sum(z[1] for z in Z));H=collections.Counter()
    for z in Z:H[z[0]]+=1
    print(sorted([(t*k,t,k) for t,k in H.items()],reverse=True)[:22]);sys.exit()
S_=open('ex_loja2.py').read();S_=S_[S_.index("dep=bpy.context"):]
S_=S_.replace("for o in [o for o in bpy.data.objects if o.type=='MESH']:\n    m=o.data","IDS={o.name:(c,n) for o,c,n in OBJ};nomes=set(IDS)\nfor o in [o for o in bpy.data.objects if o.type=='MESH']:\n    m=o.data",1)
S_=S_.replace("cor_=tuple(pr['Base Color'].default_value)[:3]+(pr['Roughness'].default_value,);n=len(V)","cor_=tuple(pr['Base Color'].default_value)[:3]+(pr['Roughness'].default_value,);n=len(V);meu=IDS.get(o.name)")
S_=S_.replace("if c.z<-.04 and nn.z<.5 or","if meu is not None:pass\n                elif c.z<-.04 and nn.z<.5 or").replace("F.append(tuple(n+i for i in p.vertices));A.append(cor_)","F.append(tuple(n+i for i in p.vertices));A.append(cor_ if meu is None else tuple(meu[0][p.vertices[0]]));SU.append(meu is not None)")
S_=S_.replace("V=[];F=[];A=[];U=[]","V=[];F=[];A=[];U=[];SU=[]").replace("me=bpy.data.meshes.new(nome);me.from_pydata(V,[],F);at","me=bpy.data.meshes.new(nome);me.from_pydata(V,[],F);me.polygons.foreach_set('use_smooth',SU);at")
LADO=int(os.environ.get('LADO','1280'));AMO=int(os.environ.get('AMO','420'))
S_=S_.replace("cy.samples=900","cy.samples=AMO").replace("('loja',1024),('piso',256)","('loja',LADO),('piso',384)").replace("bake.margin=6","bake.margin=5").replace("island_margin=.003","island_margin=.0016").replace("lm2_%s","lm3_%s").replace("np.savez('../v/%s.npz'%k,p=","np.savez('../v/l_%s.npz'%k,p=")
S_=S_.replace("sc.render.threads=4","sc.render.threads=int(os.environ.get('T','4'))")
if os.environ.get('VER'):
    S_=S_[:S_.index("for v in G.values():")]
exec(S_)
if os.environ.get('VER'):
    for nome,a,b in(('a',(-3.5,-.6,1.5),(5,1.2,1.1)),('b',(-1,1.0,1.4),(4,-3,.6)),('c',(1.2,-.8,1.5),(3.4,3.3,1.3))):
        cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.lens=24;co.location=a;co.rotation_euler=(Vector(b)-Vector(a)).to_track_quat('-Z','Y').to_euler();sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.render.threads_mode='FIXED';sc.render.threads=2;sc.view_settings.view_transform='AgX'
        sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=os.path.abspath('../s3/v%s.png'%nome)
        # cores dos objetos novos, só para olhar
        if nome=='a':
            nm=bpy.data.materials.new('b');nm.use_nodes=True;t=nm.node_tree;at=t.nodes.new('ShaderNodeVertexColor');at.layer_name='alb';t.links.new(at.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']);t.nodes['Principled BSDF'].inputs['Roughness'].default_value=.35
            for v in G['loja']:v[0].hide_render=True
            J['loja'].data.materials.append(nm)
        bpy.ops.render.render(write_still=True)
print('fim',time.time()-t0)
