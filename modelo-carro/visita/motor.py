# cofre do motor detalhado: um só objeto com cor por vértice (alfa = aspereza) e outro de metal
import bpy,math,numpy as np,random
from mathutils import Vector as V,Matrix as M
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;L={'motor':[],'motormetal':[]};random.seed(4)
def fim(o,m,cor,rug,bev=0,seg=2):
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=.6
    L[m].append((o,(*cor,rug)));return o
PR=(.028,.029,.032);CZ=(.10,.104,.11);AL=(.62,.63,.65);BR=(.72,.72,.68);VM=(.55,.012,.012);AM=(.85,.52,.02);AZ=(.02,.08,.30)
def cx(c,t,cor=PR,rug=.55,bev=.008,m='motor',rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.data.transform(M.Diagonal((*t,1)));o.matrix_world=M.Translation(c)@(rot or M()).to_4x4();return fim(o,m,cor,rug,bev)
def cil(a,b,r,cor=PR,rug=.5,m='motor',n=28,bev=.003,r2=None):
    a,b=V(a),V(b);bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r if r2 is None else r2,depth=(b-a).length,vertices=n);o=bpy.context.object;o.matrix_world=M.Translation((a+b)/2)@(b-a).to_track_quat('Z','Y').to_matrix().to_4x4();return fim(o,m,cor,rug,bev)
def cano(p,r,cor=PR,rug=.5,m='motor',sanf=0,res=4):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=res;cu.resolution_u=8;cu.use_fill_caps=True;s=cu.splines.new('BEZIER');s.bezier_points.add(len(p)-1)
    for a,q in zip(s.bezier_points,p):a.co=q;a.handle_left_type=a.handle_right_type='AUTO'
    o=bpy.data.objects.new('c',cu);sc.collection.objects.link(o);bpy.context.view_layer.update()
    if sanf:
        pts=[o.matrix_world@v.co for v in s.bezier_points];from mathutils.geometry import interpolate_bezier as ib
        P=[]
        for a,b in zip(s.bezier_points[:-1],s.bezier_points[1:]):P+=ib(a.co,a.handle_right,b.handle_left,b.co,24)
        d=0;u=0
        for a,b in zip(P[:-1],P[1:]):
            d+=(b-a).length
            if d-u>sanf and (b-a).length>1e-6:u=d;t=(b-a).normalized()*sanf*.28;cil(b-t,b+t,r*1.13,cor,rug,m,20,.002)
    return fim(o,m,cor,rug)
def para(c,r=.007,h=.006,ei=(0,0,1)):
    c=V(c);e=V(ei);cil(c,c+e*h,r,AL,.3,'motormetal',6,.001)
# bloco, cabeçote e tampa com friso
cx((1.34,.0,.64),(.36,.60,.22),CZ,.6,.02);cx((1.32,.0,.765),(.27,.56,.05),AL,.42,.008,'motormetal')
cx((1.33,.0,.812),(.235,.52,.05),PR,.38,.022);cx((1.33,.0,.842),(.19,.46,.016),(.02,.02,.022),.28,.01)
for k in range(9):cx((1.33,-.20+k*.05,.853),(.15,.012,.010),PR,.32,.004)
cx((1.225,.0,.842),(.022,.44,.022),VM,.3,.006)
for y in(-.245,.245):
    for x in(1.235,1.425):para((x,y,.837),.008,.007)
# bobinas e cabos
for y in(-.165,-.055,.055,.165):cx((1.445,y,.822),(.05,.045,.045),PR,.4,.007);para((1.462,y+.012,.845),.005,.004);cano([(1.47,y,.822),(1.50,y+.01,.812),(1.505,y+.035,.795)],.005,PR,.6)
cano([(1.505,-.25,.79),(1.508,0,.795),(1.505,.25,.79)],.0085,PR,.7,sanf=.012)
# coletor: quatro dutos e tanque
for y in(-.18,-.06,.06,.18):cano([(1.20,y,.79),(1.13,y,.815),(1.065,y,.775)],.026,CZ,.42)
cil((1.055,-.27,.765),(1.055,.25,.765),.046,CZ,.4,bev=.012);cil((1.055,.25,.765),(1.055,.30,.765),.036,AL,.35,'motormetal');cil((1.055,.262,.765),(1.055,.272,.765),.050,AL,.3,'motormetal',36)
# caixa de ar, sanfona e abraçadeiras
cx((1.20,.505,.735),(.30,.24,.16),PR,.5,.022);cx((1.20,.505,.822),(.31,.25,.022),PR,.4,.008)
for k in range(6):cx((1.09+k*.044,.505,.836),(.014,.19,.010),PR,.45,.004)
for x,y in((1.06,.387),(1.34,.387),(1.06,.623),(1.34,.623)):cx((x,y,.805),(.030,.010,.05),AL,.3,.002,'motormetal')
cano([(1.055,.30,.765),(1.055,.355,.775),(1.09,.40,.785),(1.13,.42,.79)],.040,PR,.5,sanf=.015)
# bateria
cx((1.17,-.49,.715),(.25,.19,.16),PR,.45,.010);cx((1.17,-.49,.803),(.255,.195,.022),(.05,.05,.055),.4,.006);cx((1.17,-.49,.818),(.10,.12,.004),AM,.5,.001);cx((1.17,-.5815,.72),(.17,.004,.08),AZ,.4,.001)
for y,c in((-.555,VM),(-.425,PR)):cil((1.09,y,.812),(1.09,y,.838),.011,AL,.35,'motormetal');cx((1.09,y,.832),(.034,.030,.014),AL,.35,.003,'motormetal')
cx((1.085,-.555,.846),(.055,.046,.016),VM,.4,.006);cano([(1.09,-.555,.845),(1.13,-.50,.872),(1.21,-.37,.868),(1.25,-.30,.82)],.0095,VM,.45);cano([(1.09,-.425,.84),(1.04,-.38,.85),(1.00,-.36,.79),(1.0,-.36,.70)],.0095,PR,.5)
cano([(1.17,-.40,.80),(1.17,-.49,.828),(1.17,-.585,.80)],.005,AL,.3,'motormetal')
# correia, polias e alternador (lado direito do bloco)
P=[(1.42,.62,.060),(1.24,.70,.036),(1.42,.775,.034),(1.52,.70,.030)]
for x,z,r in P:
    cil((x,-.335,z),(x,-.310,z),r,AL,.34,'motormetal',40,.003);cil((x,-.342,z),(x,-.332,z),r*.45,PR,.5);para((x,-.342,z),.009,-.006,(0,1,0))
A=[]
for i,(x,z,r) in enumerate(P):
    a0=[math.pi*1.25,math.pi*.9,math.pi*.42,-.15][i]
    for d in(-.45,0,.45):A.append((x+math.cos(a0-d)*(r+.003),-.322,z+math.sin(a0-d)*(r+.003)))
A.append(A[0]);cano(A,.007,(.012,.012,.012),.7,res=2)
cil((1.52,-.305,.70),(1.52,-.20,.70),.055,AL,.4,'motormetal',36,.006)
for k in range(12):t=k/12*math.tau;cx((1.52+math.cos(t)*.055,-.25,.70+math.sin(t)*.055),(.008,.075,.008),AL,.4,.001,'motormetal')
# radiador, ventoinha e mangueiras
cx((1.70,.0,.665),(.035,.86,.25),(.05,.05,.055),.5,.006);cx((1.70,.0,.80),(.055,.88,.032),PR,.4,.010)
for k in range(5):cx((1.70,-.36+k*.18,.819),(.045,.012,.012),PR,.45,.003)
cil((1.70,.30,.815),(1.70,.30,.842),.026,PR,.35);cx((1.70,.30,.846),(.012,.045,.008),PR,.35,.003)
cx((1.655,-.02,.66),(.03,.42,.23),PR,.55,.010)
cano([(1.69,-.33,.775),(1.60,-.36,.80),(1.50,-.31,.795),(1.42,-.27,.775)],.024,PR,.42);cil((1.615,-.357,.797),(1.603,-.359,.80),.0268,AL,.3,'motormetal');cil((1.485,-.302,.793),(1.473,-.297,.79),.0268,AL,.3,'motormetal')
cano([(1.69,.30,.62),(1.60,.36,.63),(1.50,.32,.60)],.022,PR,.45)
# reservatórios
cx((1.52,.52,.715),(.15,.15,.14),BR,.45,.03);cil((1.52,.52,.785),(1.52,.52,.815),.030,AZ,.4);cil((1.52,.52,.813),(1.52,.52,.822),.033,AZ,.35);cx((1.52,.597,.70),(.10,.003,.05),(.75,.30,.30),.5,.001);cano([(1.55,.50,.78),(1.60,.42,.80),(1.67,.33,.81)],.006,PR,.5)
cx((1.00,.27,.80),(.085,.075,.06),BR,.45,.016);cil((1.00,.27,.83),(1.00,.27,.852),.024,PR,.45);cil((.955,.27,.79),(.90,.27,.79),.075,PR,.4,bev=.01)
cil((1.53,-.53,.70),(1.53,-.53,.78),.045,BR,.45,bev=.01);cil((1.53,-.53,.78),(1.53,-.53,.803),.028,AZ,.4)
# óleo e vareta
cil((1.27,-.17,.85),(1.27,-.17,.872),.026,AM,.45);cx((1.27,-.17,.874),(.012,.044,.008),AM,.45,.003);cano([(1.47,.225,.77),(1.475,.235,.85),(1.475,.235,.862)],.005,AM,.4);cil((1.475,.225,.866),(1.475,.245,.866),.010,AM,.4)
# torres da suspensão, caixa de fusíveis, chicote e parede corta-fogo
for s in(-1,1):
    cil((1.27,s*.665,.72),(1.27,s*.665,.775),.075,CZ,.5,bev=.012,r2=.062);cil((1.27,s*.665,.775),(1.27,s*.665,.79),.024,AL,.3,'motormetal')
    for k in range(3):t=k*math.tau/3+.4;para((1.27+math.cos(t)*.043,s*.665+math.sin(t)*.043,.775),.008,.010)
cx((1.40,-.545,.755),(.11,.13,.07),PR,.45,.010);cx((1.40,-.545,.796),(.115,.135,.014),PR,.35,.006)
cano([(1.40,-.48,.77),(1.36,-.40,.80),(1.27,-.33,.79),(1.0,-.30,.80),(.97,0,.81),(.97,.18,.80)],.012,PR,.75,sanf=.016)
cano([(1.45,-.50,.77),(1.58,-.46,.74),(1.655,-.30,.76)],.009,PR,.75,sanf=.014)
cano([(1.10,.10,.80),(1.03,.16,.85),(1.0,.23,.82)],.008,PR,.5);cano([(1.21,.23,.84),(1.17,.32,.85),(1.14,.39,.80)],.012,PR,.5)
cx((.955,0,.72),(.02,1.24,.22),(.02,.02,.021),.85,.004)
dep=bpy.context.evaluated_depsgraph_get()
for k,os_ in L.items():
    P=[];N=[];C=[];F=[]
    for o,c in os_:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dep));me.transform(o.matrix_world);me.shade_smooth();me.set_sharp_from_angle(angle=.7);me.calc_loop_triangles();cn=me.corner_normals;mp={}
        for t in me.loop_triangles:
            for l in t.loops:
                vi=me.loops[l].vertex_index;n=cn[l].vector;q=(vi,round(n.x,2),round(n.y,2),round(n.z,2))
                if q not in mp:p=me.vertices[vi].co;mp[q]=len(P);P.append((p.x,p.z,-p.y));N.append((n.x,n.z,-n.y));C.append(c)
                F.append(mp[q])
    np.savez(f'../v/{k}.npz',p=np.array(P,'f4'),n=np.array(N,'f4'),c=np.array(C,'f4'),f=np.array(F,'u4'));print(k,len(P),len(F)//3)
