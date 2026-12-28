# pano de fundo: a rua vista de dentro, já fora de foco
exec(open('cena.py').read())
for o in list(CARRO):bpy.data.objects.remove(o)
for o in list(bpy.data.objects):
    if o.type=='MESH' and (o.matrix_world@Vector(o.bound_box[0])).x>-7:bpy.data.objects.remove(o)
dia(.8,2.8);THREADS=2
cam=dict(w_=1280,h_=512,am=40);_r('rua',(0,0,1.4),(-19,0,2.6),20,dof=((-1.6,0,1.4),1.1),**cam)
