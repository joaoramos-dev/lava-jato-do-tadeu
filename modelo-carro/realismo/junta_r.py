import numpy as np,json,glob,os,sys
J={};B=[];off=0
def poe(k,z,so=None):
    global off;d={}
    for n in z.files:
        v=np.ascontiguousarray(z[n],'<u4' if n=='f' else '<f4').ravel();d[n]=[off,int(v.size)];b=v.tobytes();B.append(b);off+=len(b)
    J[k]=d
for a in glob.glob('v/r_*.npz'):
    k=os.path.basename(a)[2:-4];poe('carro/'+k,np.load(a))
poe('carro/toque',np.load('v/toque.npz'))
for a in glob.glob('v/l_*.npz'):poe('loja/'+os.path.basename(a)[2:-4],np.load(a))
for a in glob.glob('v/p_*.npz'):poe('pecas/'+os.path.basename(a)[2:-4],np.load(a))
open('glt/r.bin','wb').write(b''.join(B));json.dump(J,open('glt/r.json','w'))
