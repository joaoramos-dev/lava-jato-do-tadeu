exec(open('cena.py').read())
# descontaminação: o produto reage com o ferro e escorre roxo
dia(.5,1.5);molhar()
for k in('pintura','roda','pneu','plastico','disco'):
    s=Nos(MAT[k]);fio=s.ruido(26,3,(1,1,.07));mancha=s.ruido(5,5);pint=s.ruido(75,2,(1,1,.55))
    v=s.M('ADD',s.M('MULTIPLY',fio,.85),s.M('MULTIPLY',mancha,.55));zona=1 if k!='pintura' else s.faixa(s.z,.98,.55)
    v=s.M('MULTIPLY',s.faixa(v,.74,.86),zona);v=s.M('MAXIMUM',v,s.M('MULTIPLY',s.faixa(pint,.66,.72),zona))
    if k=='pneu':v=s.M('MULTIPLY',v,.5)
    s.mistura('Base Color',(.085,.002,.075),v);s.mistura('Metallic',0.,v);s.mistura('Roughness',.08,v);s.relevo(v,.6,.006)
area((2.3,2.6,1.2),(1.27,.8,.35),1.6,.8,95);area((.4,2.4,.9),(1.27,.8,.35),1.,.6,40)
rng=random.Random(5);mat('roxo',(.085,.002,.075),.04,0,1);g=bpy.data.meshes.new('g');bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1);bm.to_mesh(g);bm.free();g.shade_smooth();g.materials.append(MAT['roxo']);P=[];Ms=[]
for k in range(420):
    x=1.27+rng.gauss(0,.24);y=.92+abs(rng.gauss(0,.10));e=rng.uniform(.004,.03)*(1 if abs(x-1.27)<.25 else .5);P.append((x,y,.0));Ms.append(Matrix.Diagonal((e*rng.uniform(1,2.4),e,e*.16)).to_4x4())
instancias('r',g,P,Ms)
SHIFT=(.02,-.13)
render("4",(2.02,2.25,.50),(1.22,.80,.42),34,dof=((1.27,.9,.45),3.2))
