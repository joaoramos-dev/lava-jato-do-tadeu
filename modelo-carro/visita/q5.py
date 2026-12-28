exec(open('cena.py').read())
# polimento: metade riscada, metade espelho
dia(.15,0)
for k in('capo','pintura'):
    s=Nos(MAT[k]);lado=s.faixa(s.M('ADD',s.y,s.M('MULTIPLY',s.M('SUBTRACT',s.ruido(3,2),.5),.10)),-.015,.02)
    h=None
    for i,(cx,cy) in enumerate(((1.35,.30),(1.62,.52),(1.15,.55),(1.52,.12),(1.05,.18),(1.75,.30))):
        d=s.M('SQRT',s.M('ADD',s.M('POWER',s.M('SUBTRACT',s.x,cx),2),s.M('POWER',s.M('SUBTRACT',s.y,cy),2)))
        c=s.n('CombineXYZ');s.l(s.M('MULTIPLY',d,260.),c.inputs[0]);c.inputs[1].default_value=i*9.;ang=s.M('ARCTAN2',s.M('SUBTRACT',s.y,cy),s.M('SUBTRACT',s.x,cx));s.l(s.M('MULTIPLY',ang,1.6),c.inputs[2])
        q=s.n('TexNoise');q.inputs['Scale'].default_value=1;q.inputs['Detail'].default_value=2;s.l(c.outputs[0],q.inputs['Vector']);r=s.faixa(q.outputs[0],.60,.70);h=r if h is None else s.M('MAXIMUM',h,r)
    h=s.M('MULTIPLY',h,lado)
    s.mistura('Roughness',.34,lado);s.b.inputs['Coat Roughness'].default_value=.02
    s.mistura('Coat Roughness',.16,lado);s.mistura('Base Color',(.10,.115,.14),s.M('MULTIPLY',lado,.55));s.mistura('Base Color',(.62,.66,.72),s.M('MULTIPLY',h,.42));s.relevo(h,.5,.0015)
# politriz sobre a linha
V,F=malha(('capo',));bv=min(V,key=lambda v:(v.x-1.36)**2+(v.y-.0)**2);base=Vector((1.36,0,bv.z));eix=Vector((.10,0,1)).normalized();B=Matrix.Translation(base+eix*.004)@eix.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Rotation(-.55,4,'Z')
mat('boina',(.85,.30,.02),.95);mat('corpo',(.02,.02,.022),.42);mat('detalhe',(.60,.012,.01),.35,0,1);mat('aco',(.6,.6,.62),.25,1)
def cilr(m,z0_,z1_,r0,r1,x=0):
    bpy.ops.mesh.primitive_cone_add(radius1=r0,radius2=r1,depth=z1_-z0_,vertices=64);o=bpy.context.object;o.matrix_world=B@Matrix.Translation((x,0,(z0_+z1_)/2));o.data.materials.append(MAT[m]);b=o.modifiers.new('b','BEVEL');b.width=.006;b.segments=3;b.limit_method='ANGLE';o.data.shade_smooth();return o
cilr('boina',0,.030,.078,.084);cilr('corpo',.030,.040,.074,.070);cilr('aco',.040,.060,.018,.018);cilr('corpo',.058,.105,.052,.047);cilr('detalhe',.105,.118,.048,.046);cilr('corpo',.118,.165,.046,.036)
def tubo_(m,pts,rs):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=8;cu.resolution_u=10;cu.use_fill_caps=True;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for p_,q_,r_ in zip(sp.bezier_points,pts,rs):p_.co=q_;p_.radius=r_;p_.handle_left_type=p_.handle_right_type='AUTO'
    o=bpy.data.objects.new('c',cu);sc.collection.objects.link(o);cu.materials.append(MAT[m]);o.matrix_world=B;return o
tubo_('corpo',[(.0,0,.115),(-.10,0,.128),(-.22,0,.135),(-.33,0,.128)],[.036,.033,.029,.031]);tubo_('detalhe',[(-.12,0,.128),(-.145,0,.130)],[.0345,.0340])
tubo_('corpo',[(-.33,0,.128),(-.46,.03,.15),(-.62,.12,.12),(-.95,.42,.02)],[.006,.005,.005,.005])
render('5',(2.42,.10,1.42),(1.22,.02,.90),36,dof=((1.45,.04,.90),4))
