exec(open('cena.py').read())
dia(.4,1.5)
R=Matrix.Translation((.95,0,.985))@Matrix.Rotation(-.98,4,'Y')@Matrix.Translation((-.95,0,-.985));o=bpy.data.objects['capo'];o.matrix_world=R@o.matrix_world
for k in('motor','metal','fresta','placa','texto','costura'):
    s=Nos(MAT[k]);l=s.faixa(s.M('ADD',s.y,s.M('MULTIPLY',s.M('SUBTRACT',s.ruido(6,3),.5),.22)),.02,.10);v=s.M('MULTIPLY',l,s.faixa(s.M('ADD',s.M('MULTIPLY',s.ruido(9,7),.7),s.M('MULTIPLY',s.ruido(60,4),.3)),.32,.6,.45,1))
    dentro=s.M('MULTIPLY',s.M('GREATER_THAN',s.x,.9),s.M('LESS_THAN',s.x,1.74));v=s.M('MULTIPLY',v,dentro)
    s.mistura('Base Color',(.055,.036,.022),v);s.mistura('Roughness',.95,v);s.mistura('Metallic',0.,v)
MAT['motor'].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.6
area((1.5,-.2,1.75),(1.35,0,.8),.9,.12,45);area((2.4,1.2,1.5),(1.35,0,.8),.6,.3,30)
render('8',(2.72,.62,1.62),(1.22,.0,.80),34,dof=((1.4,.05,.85),4))
