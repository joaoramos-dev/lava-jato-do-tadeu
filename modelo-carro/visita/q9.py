exec(open('cena.py').read())
# por dentro: o bico extrai a sujeira do banco e deixa a faixa clara
dia(.4,0)
for k in('pintura','capo'):s=Nos(MAT[k]);s.mistura('Base Color',(.05,.05,.052),s.back);s.mistura('Coat Weight',0.,s.back);s.mistura('Roughness',.9,s.back);s.mistura('Metallic',0.,s.back)
b=MAT['estofado'].node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.34,.33,.31,1);b.inputs['Roughness'].default_value=.95;b.inputs['Sheen Weight'].default_value=.5
s=Nos(MAT['estofado']);tr=s.M('MULTIPLY',s.M('SINE',s.M('MULTIPLY',s.M('ADD',s.x,s.z),900.)),s.M('SINE',s.M('MULTIPLY',s.y,900.)));s.relevo(tr,.35,.002)
limpo=s.M('MULTIPLY',s.faixa(s.y,.285,.295),s.faixa(s.y,.445,.435));topo=s.faixa(s.z,.855,.865);limpo=s.M('MULTIPLY',limpo,topo)
su=s.faixa(s.M('ADD',s.M('MULTIPLY',s.ruido(5,6,dist=1.),.8),s.M('MULTIPLY',s.ruido(40,3),.2)),.36,.68,.35,.95);v=s.M('MULTIPLY',su,s.M('SUBTRACT',1,s.M('MULTIPLY',limpo,.97)))
s.mistura('Base Color',(.105,.066,.036),v)
mat('acril',(.95,.97,1),.03,trans=1,ior=1.2);mat('corpo',(.02,.02,.022),.4)
p0=Vector((-.255,.365,.86));cima=Vector((-.30,0,1)).normalized();fora=Vector((1,0,.30)).normalized()
def peca(m,a,b_,w0,w1,e0,e1):
    Yv=Vector((0,1,0));me=bpy.data.meshes.new('x');vs=[]
    for c,w_,e in((a,w0,e0),(b_,w1,e1)):
        n_=((b_-a).normalized()).cross(Yv).normalized()
        vs+=[c-Yv*w_-n_*e,c+Yv*w_-n_*e,c+Yv*w_+n_*e,c-Yv*w_+n_*e]
    me.from_pydata([tuple(v_) for v_ in vs],[],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]);o=obj('x',me,m);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();q=o.modifiers.new('b','BEVEL');q.width=.004;q.segments=3
a=p0+fora*.012;c1=a+fora*.09+cima*.10;peca('acril',a,c1,.075,.030,.008,.016);c2=c1+fora*.10+cima*.14;peca('corpo',c1,c2,.022,.018,.018,.018);c3=c2+fora*.30+cima*.10+Vector((0,-.1,0));peca('corpo',c2,c3,.017,.017,.017,.017)
area((.35,-.2,1.33),(-.3,.3,.7),.5,.3,22,(1,.97,.93));area((.1,1.6,1.3),(-.2,.3,.8),.8,.5,30)
render('9',(.42,-.10,1.14),(-.32,.34,.86),25,dof=((-.25,.36,.86),4))
