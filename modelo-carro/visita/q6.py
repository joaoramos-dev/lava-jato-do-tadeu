exec(open('cena.py').read())
# cristalização: o véu do produto sai com o pano e deixa o espelho
dia(.35,0)
for k in('pintura',):
    s=Nos(MAT[k]);on=s.M('MULTIPLY',s.M('SUBTRACT',s.ruido(3.5,3),.5),.16)
    lim=s.faixa(s.M('ADD',s.M('ADD',s.x,s.M('MULTIPLY',s.z,-.55)),on),-.36,-.30,1,0)
    rst=s.M('ADD',.62,s.M('MULTIPLY',s.ruido(9,6,(1,1,3.5),dist=2.2),.6));v=s.M('MULTIPLY',lim,s.faixa(rst,.70,1.05,.35,.95))
    s.mistura('Base Color',(.62,.66,.70),s.M('MULTIPLY',v,.8));s.mistura('Roughness',.75,v);s.mistura('Coat Weight',0.,v);s.mistura('Metallic',0.,v)
mat('micro',(.86,.52,.02),.95).node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=1
from mathutils.bvhtree import BVHTree
V,F=malha(('pintura','vidro','fresta','plastico'));T=BVHTree.FromPolygons(V,F);nk=260;vs=[];fs=[]
for i in range(nk):
    for j in range(nk):
        u=(i/(nk-1)-.5)*2;w_=(j/(nk-1)-.5)*2;n=noise.noise
        cu=u*(1+.10*n((w_*1.6,2,0))-.12*w_*w_);cw=w_*(1+.12*n((u*1.6,5,0)))
        x=.05+(cu*.20*math.cos(.5)-cw*.15*math.sin(.5));z=.72+(cu*.20*math.sin(.5)+cw*.15*math.cos(.5))
        h=T.ray_cast(Vector((x,2,z)),Vector((0,-1,0)))[0];y0=h.y if h else .86
        dob=abs(math.sin((cu*2.2+cw*.9+.5*n((cu*2,cw*2,3)))*3.0))**.7;bd=max(abs(u),abs(w_))
        y=y0+.006+.030*dob*(1-bd**6*.7)+.016*n((cu*4,cw*4,8))*(1-bd**4)+.0022*n((x*330,z*330,1))
        vs.append((x,y,z))
for i in range(nk-1):
    for j in range(nk-1):k=i*nk+j;fs.append((k,k+1,k+nk+1,k+nk))
me=bpy.data.meshes.new('pano');me.from_pydata(vs,[],fs);me.shade_smooth();o=obj('pano',me,'micro');so=o.modifiers.new('s','SOLIDIFY');so.thickness=.010;so.offset=0
render('6',(1.62,1.98,1.02),(-.06,.80,.74),36,dof=((.2,.88,.75),4))
