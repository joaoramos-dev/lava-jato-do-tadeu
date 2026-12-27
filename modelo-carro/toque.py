import re
s=open('carro.py').read();s=s[:s.index("me=bpy.data.meshes.new('gaiola')")]
exec(s)
me=bpy.data.meshes.new('p');me.from_pydata(V,[],FF);o=bpy.data.objects.new('p',me);bpy.context.collection.objects.link(o)
m=o.modifiers.new('s','SUBSURF');m.levels=1
e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles()
import numpy as np
np.savez('m_toque.npz',v=np.array([v.co[:] for v in e.vertices],'f4'),n=np.array([v.normal[:] for v in e.vertices],'f4'),f=np.array([t.vertices[:] for t in e.loop_triangles],'u4'));print(len(e.loop_triangles))
