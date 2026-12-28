exec(open('cena.py').read())
# chegada: dentro do carro, no banco do motorista, para-brisa sujo e a loja acesa na frente
gira(Matrix.Translation((-12.6,0,0)))
for k in('pintura','capo'):
    s=Nos(MAT[k]);s.mistura('Base Color',(.012,.012,.013),s.back);s.mistura('Roughness',.9,s.back);s.mistura('Coat Weight',0.,s.back);s.mistura('Metallic',0.,s.back)
m=MAT['vidro'];s=Nos(m);t=s.t;tr=s.n('BsdfTransparent');tr.inputs[0].default_value=(.88,.92,.92,1);po=s.n('BsdfDiffuse');po.inputs[0].default_value=(.42,.34,.25,1);tl=s.n('BsdfTranslucent');tl.inputs[0].default_value=(.62,.5,.36,1);ad=s.n('MixShader');ad.inputs[0].default_value=.6;s.l(po.outputs[0],ad.inputs[1]);s.l(tl.outputs[0],ad.inputs[2])
# arcos do limpador (centros na base do vidro)
def arco(cy,r0,r1):
    d=s.M('SQRT',s.M('ADD',s.M('POWER',s.M('SUBTRACT',s.y,cy),2),s.M('POWER',s.M('MULTIPLY',s.M('SUBTRACT',s.z,.93),1.75),2)))
    return s.M('MULTIPLY',s.faixa(d,r0-.01,r0+.01),s.faixa(d,r1+.012,r1-.012))
lim=s.M('MAXIMUM',arco(.56,.08,.66),arco(-.10,.08,.60))
p=s.M('ADD',s.M('MULTIPLY',s.ruido(9,8,dist=.5),.6),s.M('MULTIPLY',s.ruido(120,3),.45));p=s.faixa(p,.36,.74,.10,.82);p=s.M('MULTIPLY',p,s.M('SUBTRACT',1,s.M('MULTIPLY',lim,.95)))
gl=s.n('BsdfGlossy');gl.inputs[1].default_value=.02;fr=s.n('LayerWeight');fr.inputs[0].default_value=.12
a=s.n('MixShader');s.l(p,a.inputs[0]);s.l(tr.outputs[0],a.inputs[1]);s.l(ad.outputs[0],a.inputs[2]);b=s.n('MixShader');s.l(s.M('MULTIPLY',fr.outputs[1],.25),b.inputs[0]);s.l(a.outputs[0],b.inputs[1]);s.l(gl.outputs[0],b.inputs[2]);s.l(b.outputs[0],[n for n in t.nodes if n.type=='OUTPUT_MATERIAL'][0].inputs[0])
dia(.42,.0)
l=area((-12.9,-.1,1.32),(-12.0,.1,.9),.6,.3,6,(1,.95,.9))
render('1',(-12.6-.13,.36,1.18),(-6,.0,1.62),19,dof=((-6,0,1.6),8))
