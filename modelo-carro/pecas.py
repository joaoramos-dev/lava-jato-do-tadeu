# peças modeladas à parte: rodas, pneus, discos, retrovisores, maçanetas, placa, fundo
def novo(nome,me,m):
    o=bpy.data.objects.new(nome,me);bpy.context.collection.objects.link(o);me.materials.clear();me.materials.append(MAT[m]);return o
def torno(perfil,n,nome,m,liso=True,ang=35):
    """gira (raio, y) em torno do eixo y"""
    v=[];f=[];k=len(perfil)
    for i in range(n):
        a=2*math.pi*i/n
        for r,y in perfil:v.append((r*math.cos(a),y,r*math.sin(a)))
    for i in range(n):
        for j in range(k-1):
            a,b=i*k+j,((i+1)%n)*k+j;f.append((a,a+1,b+1,b))
    me=bpy.data.meshes.new(nome);me.from_pydata(v,[],f)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    me.shade_smooth();me.set_sharp_from_angle(angle=math.radians(ang));return novo(nome,me,m)
def aplica(o):
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me;return o
def mod_bevel(o,w,s=2):
    b=o.modifiers.new('b','BEVEL');b.width=w;b.segments=s;b.limit_method='ANGLE';b.angle_limit=math.radians(30);b.harden_normals=False
def junta(nome,obs,m):
    bm=bmesh.new()
    for o in obs:
        t=o.data.copy();t.transform(o.matrix_basis);bm.from_mesh(t)
    me=bpy.data.meshes.new(nome);bm.to_mesh(me);bm.free()
    for o in obs:bpy.data.objects.remove(o)
    me.shade_smooth();me.set_sharp_from_angle(angle=math.radians(40));return novo(nome,me,m)
W=.105 # meia largura; +y = lado de fora
pneu=torno([(.232,-W+.012),(.250,-W),(.285,-W-.004),(.304,-W+.014),(.3135,-W+.034),(.3135,-.040),(.306,-.037),(.306,-.030),(.3145,-.027),(.3145,-.004),(.307,-.002),(.307,.002),(.3145,.004),(.3145,.027),(.306,.030),(.306,.037),(.3135,.040),(.3135,W-.034),(.304,W-.014),(.285,W+.004),(.262,W+.002),(.250,W),(.232,W-.012)],56,'pneu','pneu',ang=50)
aro=torno([(.226,-W+.01),(.236,-W+.004),(.238,-W+.012),(.215,-W+.03),(.205,-.02),(.212,W-.045),(.226,W-.018),(.231,W-.002),(.237,W+.002),(.239,W-.006),(.236,W-.014)],56,'aro','roda')
def raio(a0):
    """um raio duplo em Y: contorno em (r, t) com espessura"""
    pts=[(.045,-.030),(.115,-.022),(.150,-.030),(.216,-.062),(.219,-.038),(.166,-.008),(.166,.008),(.219,.038),(.216,.062),(.150,.030),(.115,.022),(.045,.030)]
    bm=bmesh.new();fr=[];tr=[]
    for r,t in pts:
        y=W-.022-.030*(1-(r/.22)**2)*.9+.006
        x_,z_=r*math.cos(a0)-t*math.sin(a0),r*math.sin(a0)+t*math.cos(a0)
        fr.append(bm.verts.new((x_,y,z_)));tr.append(bm.verts.new((x_*.99,y-.030,z_*.99)))
    n=len(pts)
    for s in(fr,tr):
        q_=[(0,1,10,11),(1,2,9,10),(2,3,4,5),(6,7,8,9),(2,5,6,9)]
        for f_ in q_:bm.faces.new([s[i] for i in f_])
    for i in range(n):bm.faces.new((fr[i],fr[(i+1)%n],tr[(i+1)%n],tr[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('raio');bm.to_mesh(me);bm.free();o=novo('raio',me,'roda');mod_bevel(o,.0045,2);return aplica(o)
cubo=torno([(0,W-.030),(.024,W-.031),(.030,W-.036),(.054,W-.040),(.060,W-.05),(.058,W-.085)],28,'cubo','roda')
raios=[raio(math.pi/2+2*math.pi*i/5) for i in range(5)]
roda=junta('roda',[aro,cubo]+raios,'roda')
disco=torno([(.03,.012),(.148,.012),(.150,.008),(.150,-.008),(.148,-.012),(.03,-.012)],40,'disco','disco')
lista={'pneu':[],'roda':[],'disco':[]}
for cx in(RF,RT):
    for s in(1,-1):
        for o in(pneu,roda,disco):
            c=o.copy();c.data=o.data.copy();bpy.context.collection.objects.link(c)
            c.matrix_basis=Matrix.Translation((cx,s*.745,RZ))@(Matrix.Rotation(math.pi,4,'Z') if s<0 else Matrix.Identity(4))@Matrix.Rotation(.2+cx,4,'Y')
            lista[o.name.split('.')[0]].append(c)
for o in(pneu,roda,disco):bpy.data.objects.remove(o)
for k,v in lista.items():junta(k+'s',v,k)
# interior da caixa de roda e fundo
def tubo(cx):
    v=[];f=[];n=20
    for i in range(n+1):
        a=math.pi*(-.06+1.12*i/n)
        for y in(.50,.845):v.append((cx+.392*math.cos(a),y,RZ+.392*math.sin(a)))
    for i in range(n):f.append((2*i,2*i+1,2*i+3,2*i+2))
    c0=len(v);v.append((cx,.50,RZ))
    for i in range(n):f.append((2*i,2*i+2,c0))
    v2=[(a,-b,c) for a,b,c in v];L_=len(v);f2=[tuple(L_+i for i in reversed(t)) for t in f]
    me=bpy.data.meshes.new('caixa');me.from_pydata(v+v2,[],f+f2);return novo('caixa',me,'fresta')
bpy.ops.mesh.primitive_cube_add(size=1);fundo=bpy.context.object;fundo.matrix_basis=Matrix.Translation((0,0,.24))@Matrix.Diagonal((3.5,1.1,.10,1));fundo.data.materials.append(MAT['fresta'])
junta('frestas',[tubo(RF),tubo(RT),fundo],'fresta')
# peças orgânicas por subdivisão
def organico(nome,m,secoes,nivel=2):
    """secoes: lista de (centro, semi-eixo u, semi-eixo v) -> casco fechado de 8 lados"""
    v=[];f=[];k=8
    for c,u,w_ in secoes:
        for i in range(k):
            a=2*math.pi*(i+.5)/k;v.append(tuple(Vector(c)+Vector(u)*math.cos(a)*1.12+Vector(w_)*math.sin(a)*1.12))
    for s in range(len(secoes)-1):
        for i in range(k):f.append((s*k+i,s*k+(i+1)%k,(s+1)*k+(i+1)%k,(s+1)*k+i))
    f.append(tuple(range(k-1,-1,-1)));f.append(tuple((len(secoes)-1)*k+i for i in range(k)))
    v+= [(a,-b,c) for a,b,c in v];n=len(secoes)*k;f+=[tuple(n+i for i in reversed(t)) for t in f]
    me=bpy.data.meshes.new(nome);me.from_pydata(v,[],f);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    o=novo(nome,me,m);s=o.modifiers.new('s','SUBSURF');s.levels=nivel;aplica(o);o.data.shade_smooth();return o
X=lambda a:(a,0,0)
Zz=lambda a:(0,0,a)
ret=organico('retrovisor','grade',[((.560,.838,1.040),X(.050),Zz(.045)),((.565,.856,1.050),X(.082),Zz(.074)),((.560,.90,1.055),X(.088),Zz(.082)),((.545,.99,1.057),X(.082),Zz(.078)),((.530,1.022,1.055),X(.062),Zz(.062)),((.522,1.036,1.053),X(.035),Zz(.038))],2)
bra=organico('braco','plastico',[((.56,.75,.985),X(.050),Zz(.018)),((.555,.82,.998),X(.038),Zz(.016)),((.55,.90,1.005),X(.045),Zz(.020))],1)
esp=organico('espelho','vidro',[((.492,.935,1.055),(0,.062,0),Zz(.056)),((.470,.935,1.055),(0,.060,0),Zz(.054))],1)
mac=[]
for x0 in(-.22,-1.0):
    y0=.868
    mac.append(organico('mac','pintura',[((x0+.085,y0-.012,.865),(0,.012,0),Zz(.012)),((x0+.065,y0+.012,.866),(0,.010,0),Zz(.015)),((x0,y0+.017,.868),(0,.010,0),Zz(.016)),((x0-.065,y0+.012,.866),(0,.010,0),Zz(.015)),((x0-.085,y0-.012,.865),(0,.012,0),Zz(.012))],1))
junta('grades',[ret],'grade');junta('pinturas',mac,'pintura');junta('plasticos',[bra],'plastico');junta('espelhos',[esp],'vidro')
# placas com o nome da casa
def placa(x,z,ang,rot):
    bpy.ops.mesh.primitive_cube_add(size=1);p=bpy.context.object;M_=Matrix.Translation((x,0,z))@Matrix.Rotation(rot,4,'Z')@Matrix.Rotation(ang,4,'Y')
    p.data.transform(Matrix.Diagonal((.010,.40,.13,1)));p.matrix_basis=M_;p.data.materials.append(MAT['placa']);mod_bevel(p,.004);aplica(p)
    cu=bpy.data.curves.new('t','FONT');cu.body='TADEU';cu.size=.112;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.0008;cu.resolution_u=3;cu.space_character=1.12
    t=bpy.data.objects.new('t',cu);bpy.context.collection.objects.link(t);me=bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(t)
    me.transform(Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Rotation(math.pi/2,4,'X'));me.transform(Matrix.Translation((.0065,0,-.006)));t=novo('txt',me,'texto');t.matrix_basis=M_
    return p,t
a=placa(2.0,.43,-.05,0);b=placa(-1.968,.66,0,math.pi)
junta('placas',[a[0],b[0]],'placa');junta('textos',[a[1],b[1]],'texto')

# ---------- cofre do motor (aparece com o capô aberto) ----------
def caixa(nome,m,c,t,b=.02,rot=None,seg_=3):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.data.transform(Matrix.Diagonal((*t,1)));o.matrix_basis=Matrix.Translation(c)@(rot or Matrix.Identity(4));o.data.materials.append(MAT[m]);mod_bevel(o,b,seg_);aplica(o);o.data.shade_smooth();return o
def cil(m,c,r,h,eixo='Z',n=24):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=n);o=bpy.context.object;o.matrix_basis=Matrix.Translation(c)@(Matrix.Rotation(math.pi/2,4,{'X':'Y','Y':'X'}[eixo]) if eixo!='Z' else Matrix.Identity(4));o.data.materials.append(MAT[m]);mod_bevel(o,.006,2);aplica(o);return o
def cano(m,pts,r):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=3;cu.resolution_u=6;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for bp,p_ in zip(sp.bezier_points,pts):bp.co=p_;bp.handle_left_type=bp.handle_right_type='AUTO'
    t=bpy.data.objects.new('c',cu);bpy.context.collection.objects.link(t);me=bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(t);return novo('cano',me,m)
# bandeja: caixa aberta em cima, faces para dentro
def bandeja(nome,m,x0,x1,y,z0,z1,fr=1):
    v=[(x,s*y*(fr if x==x1 else 1),z) for x in(x0,x1) for s in(-1,1) for z in(z0,z1)]
    f=[(0,4,6,2),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)]
    me=bpy.data.meshes.new(nome);me.from_pydata(v,[],f);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bmesh.ops.reverse_faces(bm,faces=bm.faces);bm.to_mesh(me);bm.free();return novo(nome,me,m)
M1=[caixa('m','motor',(1.36,.02,.70),(.40,.58,.24),.035),caixa('m','motor',(1.33,.03,.845),(.27,.50,.05),.022)]
M1+=[caixa('m','motor',(1.33,.03+k*.075,.874),(.20,.022,.018),.007,seg_=2) for k in(-3,-2,-1,1,2,3)]
M1+=[caixa('m','motor',(1.20,-.50,.74),(.27,.20,.18),.02),caixa('m','motor',(1.12,.50,.78),(.30,.24,.15),.03),caixa('m','motor',(1.68,0,.66),(.05,.95,.20),.012)]
M1+=[cano('motor',[(1.12,.45,.86),(1.28,.42,.87),(1.40,.32,.84),(1.45,.20,.80)],.042),cano('motor',[(1.66,-.38,.76),(1.52,-.36,.80),(1.40,-.32,.76)],.026)]
M2=[cil('metal',(1.40,-.36,.80),.052,.05,'Y'),cil('metal',(1.52,-.34,.68),.075,.04,'Y'),cil('metal',(1.45,-.13,.862),.030,.03),cil('metal',(1.13,-.45,.842),.013,.03),cil('metal',(1.13,-.56,.842),.013,.03),cil('metal',(1.02,.40,.83),.055,.04),cil('metal',(1.02,-.40,.83),.055,.04),caixa('m','metal',(1.33,.03,.874),(.045,.13,.014),.005,seg_=2)]
M3=[caixa('m','placa',(1.47,.46,.73),(.18,.14,.13),.03),cil('texto',(1.47,.46,.805),.030,.03),cano('costura',[(1.13,-.45,.86),(1.2,-.3,.89),(1.36,-.26,.86)],.009),cil('costura',(1.24,.24,.868),.022,.02)]
junta('cofre',[bandeja('b','fresta',.92,1.70,.66,.42,.79,.80)],'fresta');junta('motor',M1,'motor');junta('metal',M2,'metal')
junta('placa2',[M3[0]],'placa');junta('texto2',[M3[1]],'texto');junta('costura2',M3[2:],'costura')
# ---------- interior ----------
def banco(x,y,larg,tomb=.28):
    R_=Matrix.Rotation(-tomb,4,'Y');o=[]
    o.append(caixa('b','estofado',(x,y,.60),(.50,larg,.15),.05,Matrix.Rotation(-.10,4,'Y')))
    o.append(caixa('b','estofado',(x-.30,y,.88),(.13,larg*.96,.60),.05,R_))
    return o
B=[];K=[]
for y in(.37,-.37):
    B+=banco(-.02,y,.50);B.append(caixa('b','estofado',(-.42,y,1.25),(.09,.26,.17),.04,Matrix.Rotation(-.2,4,'Y')))
    for d in(-.13,.13):K.append(cano('costura',[(.20,y+d,.692),(-.02,y+d,.682),(-.20,y+d,.675)],.006));K.append(cano('costura',[(-.235,y+d,.76),(-.27,y+d,.90),(-.325,y+d,1.10)],.006))
B+=banco(-.92,0,1.24,.36)
for y in(.38,-.38):B.append(caixa('b','estofado',(-1.33,y,1.19),(.08,.24,.13),.035,Matrix.Rotation(-.3,4,'Y')))
B.append(caixa('b','estofado',(.62,0,.90),(.34,1.38,.17),.06));B.append(caixa('b','estofado',(.10,0,.62),(.80,.17,.18),.03))
bpy.ops.mesh.primitive_torus_add(major_radius=.175,minor_radius=.016,major_segments=36,minor_segments=8);v_=bpy.context.object;v_.data.materials.append(MAT['fresta']);Rv=Matrix.Translation((.36,.37,.95))@Matrix.Rotation(-1.12,4,'Y');v_.matrix_basis=Rv
e_=caixa('b','fresta',(0,0,0),(.05,.33,.03),.01);e_.matrix_basis=Rv;h_=cil('fresta',(0,0,0),.055,.045);h_.matrix_basis=Rv
junta('volante',[v_,e_,h_],'fresta');junta('estofado',B,'estofado');junta('costura',K,'costura')
junta('tela',[caixa('b','vidro',(.475,-.02,1.0),(.018,.27,.15),.008,Matrix.Rotation(-.15,4,'Y'))],'vidro')
bd=bandeja('assoalho','plastico',-1.60,.70,.72,.34,.955)
