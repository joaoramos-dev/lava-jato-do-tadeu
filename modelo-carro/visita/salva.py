exec(open('loja.py').read())
for o in CARRO:o['carro']=1
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('loja.blend'))
