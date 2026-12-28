# loja: casca numa malha só (cor por vértice + luz gravada), piso, tubos e placa
exec(open('cena.py').read())
for o in list(CARRO):bpy.data.objects.remove(o)
# vizinhos, para a fachada não flutuar no céu
def caixa(m,c,t):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.data.transform(Matrix.Diagonal((*t,1)));o.matrix_world=Matrix.Translation(c);o.data.materials.append(MAT[m])
mat('viz1',(.34,.30,.25),.9);mat('viz2',(.22,.24,.25),.9);mat('cinza2',(.20,.20,.21),.9)
caixa('viz1',(-5.35,8.6,4),(.5,9.6,8));caixa('viz2',(-5.35,-8.6,4),(.5,9.6,8));caixa('cinza2',(-5.5,0,6.6),(.6,8.8,3.0))
for s in(-1,1):caixa('trilho',(-5.62,s*7.4,1.35),(.06,3.6,2.7))
dia(.55,0)
RUA=('casa1','casa2','casa3','mato','calcada','serra1','serra2');W=3.3;H=3.5;XB=-5.6;XF=6.2
dep=bpy.context.evaluated_depsgraph_get();G={'loja':[],'piso':[],'tubos':[],'letreiro':[]}
for o in [o for o in bpy.data.objects if o.type=='MESH']:
    m=o.data.materials[0].name.split('.')[0];c=o.matrix_world@Vector([sum(k[i] for k in o.bound_box)/8 for i in range(3)])
    if m in RUA or (m=='pilarf' and c.x<-10) or (m in('trilho','cimento') and c.x<-10):continue
    k='tubos' if o.name.startswith('tubo') else m if m in('piso','letreiro') else 'loja'
    if m=='rua':k='loja'
    G[k].append((o,m))
def junta(nome,obs):
    V=[];F=[];A=[];U=[]
    for o,m in obs:
        me=o.evaluated_get(dep).data;M_=o.matrix_world;pr=MAT[m].node_tree.nodes['Principled BSDF'].inputs
        cor_=tuple(pr['Base Color'].default_value)[:3]+(pr['Roughness'].default_value,);n=len(V)
        V+=[tuple(M_@v.co) for v in me.vertices]
        for p in me.polygons:
            c=M_@p.center;nn=(M_.to_3x3()@p.normal).normalized()
            if nome=='loja':
                if c.z<-.04 and nn.z<.5 or c.z>H+.06 and c.x>XB+.1 or c.x>XF+.02 or abs(c.y)>W+.02 and c.x>XB+.4:continue
                if m=='rua' and nn.z<.5:continue
            if nome=='piso' and nn.z<.5:continue
            F.append(tuple(n+i for i in p.vertices));A.append(cor_)
            if nome=='letreiro':U.append([tuple(me.uv_layers[0].data[l].uv) for l in p.loop_indices])
    me=bpy.data.meshes.new(nome);me.from_pydata(V,[],F);at=me.color_attributes.new('alb','FLOAT_COLOR','CORNER')
    for p,c in zip(me.polygons,A):
        for l in p.loop_indices:at.data[l].color=c
    if U:
        uv=me.uv_layers.new()
        for p,u in zip(me.polygons,U):
            for l,q in zip(p.loop_indices,u):uv.data[l].uv=q
    o=bpy.data.objects.new(nome,me);sc.collection.objects.link(o);return o
J={k:junta(k,v) for k,v in G.items()}
for v in G.values():
    for o,_ in v:bpy.data.objects.remove(o)
# cor de volta para a luz rebater certo
nm=bpy.data.materials.new('b');nm.use_nodes=True;t=nm.node_tree;a=t.nodes.new('ShaderNodeVertexColor');a.layer_name='alb';t.links.new(a.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']);t.nodes['Principled BSDF'].inputs['Roughness'].default_value=.35
J['loja'].data.materials.append(nm);J['piso'].data.materials.append(MAT['piso']);J['tubos'].data.materials.append(bpy.data.materials.get('led.001') or MAT['led']);J['letreiro'].data.materials.append(MAT['letreiro'])
print('mat tubos',J['tubos'].data.materials[0].name,J['tubos'].data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value)
sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=900;cy.max_bounces=6;cy.sample_clamp_indirect=4;sc.render.threads_mode='FIXED';sc.render.threads=4;sc.render.bake.use_pass_color=False;sc.render.bake.use_pass_direct=True;sc.render.bake.use_pass_indirect=True;sc.render.bake.margin=6
for k,lado in(('loja',1024),('piso',256)):
    o=J[k];bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    if not o.data.uv_layers:o.data.uv_layers.new()
    if k=='loja':
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.003);bpy.ops.object.mode_set(mode='OBJECT')
    else:
        uv=o.data.uv_layers[0]
        for p in o.data.polygons:
            for l in p.loop_indices:
                v=o.data.vertices[o.data.loops[l].vertex_index].co;uv.data[l].uv=((v.x-XB)/(XF-XB),(v.y+W)/(2*W))
    im=bpy.data.images.new('lm_'+k,lado,lado,float_buffer=True,is_data=True);mt=o.data.materials[0];n=mt.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;mt.node_tree.nodes.active=n
    bpy.ops.object.bake(type='DIFFUSE');px=np.array(im.pixels[:],'f4').reshape(lado,lado,4)[::-1,:,:3];np.save('../v/lm2_%s.npy'%k,px);print(k,px.mean((0,1)),np.percentile(px,99),px.max())
for k,o in J.items():
    me=o.data;me.calc_loop_triangles();cn=me.corner_normals;uv=me.uv_layers[0].data if me.uv_layers else None;al=me.color_attributes['alb'].data;mp={};P=[];N=[];U=[];C=[];F=[]
    for t in me.loop_triangles:
        for l in t.loops:
            vi=me.loops[l].vertex_index;p=me.vertices[vi].co;n=cn[l].vector;u=tuple(uv[l].uv) if uv else (0,0);c=tuple(al[l].color);key=(vi,round(n.x,2),round(n.y,2),round(n.z,2),round(u[0],5),round(u[1],5),c)
            if key not in mp:mp[key]=len(P);P.append((p.x,p.z,-p.y));N.append((n.x,n.z,-n.y));U.append((u[0],1-u[1]));C.append(c)
            F.append(mp[key])
    np.savez('../v/%s.npz'%k,p=np.array(P,'f4'),n=np.array(N,'f4'),u=np.array(U,'f4'),c=np.array(C,'f4'),f=np.array(F,'u4'));print(k,len(P),len(F)//3)
