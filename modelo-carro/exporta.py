exec(open('cortes.py').read());exec(open('pecas.py').read())
G={}
# para-barro: nada desce abaixo da saia
for o in bpy.data.objects:
    if o.type=='MESH' and o.data.materials and o.data.materials[0].name=='plastico' and o.matrix_basis==Matrix.Identity(4):
        for v in o.data.vertices:
            if v.co.z<.232 and abs(abs(v.co.x)-1.27)<.45 and abs(v.co.y)>.5:v.co.z=.232
for o in [o for o in bpy.data.objects if o.type=='MESH']:G.setdefault('capo' if o.name=='capo' else o.data.materials[0].name,[]).append(o)
for m,obs in G.items():
    V_=[];N_=[];F_=[];
    for o in obs:
        me=o.data;me.calc_loop_triangles();M_=o.matrix_world if o.matrix_world!=Matrix.Identity(4) else o.matrix_basis;R3=M_.to_3x3().inverted().transposed()
        cn=me.corner_normals;mp={}
        for t in me.loop_triangles:
            f=[]
            for l in t.loops:
                vi=me.loops[l].vertex_index;n=cn[l].vector;k=(vi,round(n.x,2),round(n.y,2),round(n.z,2))
                if k not in mp:mp[k]=len(V_);V_.append(tuple(M_@me.vertices[vi].co));N_.append(tuple((R3@n).normalized()))
                f.append(mp[k])
            if len(set(f))==3:F_.append(tuple(f))
    np.savez(f'm_{m}.npz',v=np.array(V_,'f4'),n=np.array(N_,'f4'),f=np.array(F_,'u4'));print(m,len(V_),len(F_))
