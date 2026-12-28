import bpy,bmesh,math,os,sys,random,numpy as np
from mathutils import Vector,Matrix,noise
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('loja.blend'))
src=open('loja.py').read()
sc=bpy.context.scene;MAT={m.name:m for m in bpy.data.materials}
CARRO=[o for o in bpy.data.objects if o.get('carro')]
exec(src[src.index('def cor('):src.index('AZUL=')]);AZUL=(.022,.075,.235)
exec(src[src.index('def render('):src.index('THREADS=4')]);exec(src[src.index('def area('):src.index("area((.3,0,H-.3)")])
RAPIDO='rapido' in sys.argv;THREADS=2 if '2t' in sys.argv else 4;EXPO=0
_r=render
def render(n,p,t,lens=35,**k):
    if RAPIDO:k.update(w_=640,h_=360,am=12)
    else:k.update(w_=1440,h_=810,am=k.get('am',44))
    _r(n,p,t,lens,**k)
def mat(n,cor,rug=.5,met=0,coat=0,trans=0,ior=1.45,em=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];I=b.inputs
    I['Base Color'].default_value=(*cor,1);I['Roughness'].default_value=rug;I['Metallic'].default_value=met;I['Coat Weight'].default_value=coat;I['Transmission Weight'].default_value=trans;I['IOR'].default_value=ior
    if em:I['Emission Color'].default_value=(*cor,1);I['Emission Strength'].default_value=em
    MAT[n]=m;return m
def obj(n,me,m,M_=None):
    o=bpy.data.objects.new(n,me);sc.collection.objects.link(o)
    if m:
        me.materials.clear();me.materials.append(MAT[m])
    if M_ is not None:o.matrix_world=M_
    return o
class Nos:
    """atalho para montar máscaras em nós"""
    def __init__(s,m):s.t=m.node_tree;s.b=s.t.nodes['Principled BSDF'];g=s.n('NewGeometry');s.pos=g.outputs['Position'];s.nor=g.outputs['Normal'];s.back=g.outputs['Backfacing'];x=s.n('SeparateXYZ');s.l(s.pos,x.inputs[0]);s.x,s.y,s.z=x.outputs
    def n(s,k):return s.t.nodes.new('ShaderNode'+k)
    def l(s,a,b):s.t.links.new(a,b)
    def liga(s,v,i):
        if hasattr(v,'node'):s.l(v,i)
        else:i.default_value=v
    def M(s,op,a,b=None,c=None,clamp=False):
        q=s.n('Math');q.operation=op;q.use_clamp=clamp
        for i,v in enumerate((a,b,c)):
            if v is not None:s.liga(v,q.inputs[i])
        return q.outputs[0]
    def ruido(s,esc,det=5,sc_=(1,1,1),dist=0,rug=.55):
        m=s.n('Mapping');m.inputs['Scale'].default_value=sc_;s.l(s.pos,m.inputs[0]);q=s.n('TexNoise');q.inputs['Scale'].default_value=esc;q.inputs['Detail'].default_value=det;q.inputs['Distortion'].default_value=dist;q.inputs['Roughness'].default_value=rug;s.l(m.outputs[0],q.inputs['Vector']);return q.outputs[0]
    def faixa(s,v,a,b,c=0,d=1):
        q=s.n('MapRange');q.interpolation_type='SMOOTHSTEP';s.liga(v,q.inputs[0])
        for i,k in zip((1,2,3,4),(a,b,c,d)):q.inputs[i].default_value=k
        return q.outputs[0]
    def mistura(s,ent,novo,f):
        i=s.b.inputs[ent];old=i.links[0].from_socket if i.links else i.default_value
        q=s.n('Mix');c=ent.endswith('Color')
        q.data_type='RGBA' if c else 'FLOAT';A,B=(6,7) if c else (2,3)
        if hasattr(old,'node'):s.l(old,q.inputs[A])
        else:q.inputs[A].default_value=old
        s.liga((*novo,1) if isinstance(novo,tuple) else novo,q.inputs[B]);s.liga(f,q.inputs[0]);s.l(q.outputs[2 if c else 0],i)
    def relevo(s,h,forca,dist):
        i=s.b.inputs['Normal'];q=s.n('Bump');q.inputs['Strength'].default_value=forca;q.inputs['Distance'].default_value=dist;s.l(h,q.inputs['Height'])
        if i.links:s.l(i.links[0].from_socket,q.inputs['Normal'])
        s.l(q.outputs[0],i)
SUJA=('pintura','capo','vidro','borracha','plastico','placa','farol','pneu','roda','grade','lanterna','texto')
def sujar(f=1.0,onde=None):
    for k in SUJA:
        s=Nos(MAT[k]);g=s.ruido(2.4,8,dist=.6);fino=s.ruido(38,4);esc=s.ruido(7,5,(1,1,.18))
        baixo=s.faixa(s.z,1.15,.15,.0,.55)
        v=s.M('ADD',s.M('MULTIPLY',g,.75),s.M('ADD',baixo,s.M('MULTIPLY',s.M('SUBTRACT',esc,.5),.5)))
        v=s.M('ADD',v,s.M('MULTIPLY',s.M('SUBTRACT',fino,.5),.35));v=s.M('MULTIPLY',s.faixa(v,.30,.80,.12 if k!='vidro' else .05,.95),f)
        if onde:v=s.M('MULTIPLY',v,onde(s))
        s.mistura('Base Color',(.20,.145,.095),v);s.mistura('Roughness',.92,s.M('MULTIPLY',v,1.6,clamp=True));s.mistura('Coat Weight',0.,s.M('MULTIPLY',v,1.8,clamp=True));s.mistura('Metallic',0.,v)
def gira(M_):
    for o in CARRO:o.matrix_world=M_@o.matrix_world
def molhar():
    s=Nos(MAT['piso']);p=s.faixa(s.ruido(.9,4,dist=.5),.42,.56);s.mistura('Roughness',.025,p)
    b=[n for n in s.t.nodes if n.type=='BUMP']
    for q in b:q.inputs['Strength'].default_value=.35
def malha(nomes):
    """junta a casca do carro num só conjunto de triângulos"""
    V=[];F=[]
    for o in CARRO:
        if o.data.materials[0].name not in nomes:continue
        me=o.data;me.calc_loop_triangles();n=len(V);V+=[o.matrix_world@v.co for v in me.vertices];F+=[tuple(n+i for i in t.vertices) for t in me.loop_triangles]
    return V,F
def amostra(V,F,n,filtro=None,seed=1):
    r=np.random.default_rng(seed);v=np.array([tuple(a) for a in V]);f=np.array(F);a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]];cr=np.cross(b-a,c-a);ar=np.linalg.norm(cr,axis=1);N=cr/np.maximum(ar,1e-12)[:,None]
    ct=(a+b+c)/3;w=ar.copy()
    if filtro is not None:w*=filtro(ct,N)
    i=r.choice(len(f),n,p=w/w.sum());u=r.random((n,2));m=u.sum(1)>1;u[m]=1-u[m]
    return a[i]+(b-a)[i]*u[:,:1]+(c-a)[i]*u[:,1:],N[i],r
def instancias(nome,me,pts,mats):
    for p,M_ in zip(pts,mats):
        o=bpy.data.objects.new(nome,me);sc.collection.objects.link(o);o.matrix_world=Matrix.Translation(p)@M_

def dia(f=1.0,sol=2.4):
    b=sc.world.node_tree.nodes['Background'];b.inputs[0].default_value=(.56,.72,.93,1);b.inputs[1].default_value=f
    l=bpy.data.lights.new('sol','SUN');l.energy=sol;l.angle=.02;l.color=(1,.93,.82);o=bpy.data.objects.new('sol',l);sc.collection.objects.link(o);o.rotation_euler=Vector((-.75,.5,-.75)).to_track_quat('-Z','Y').to_euler()

cor(AZUL,.14,.4)
