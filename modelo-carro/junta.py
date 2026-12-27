import numpy as np,glob,json
out={};b=bytearray()
for f in sorted(glob.glob('m_*.npz')):
    d=np.load(f);k=f[2:-4]
    v=d['v'][:,[0,2,1]]*np.array([1,1,-1],'f4');n=d['n'][:,[0,2,1]]*np.array([1,1,-1],'f4')
    if d['f'].size==0:continue
    out[k]=dict(o=len(b),nv=len(v),ni=d['f'].size);b+=v.astype('f4').tobytes()+n.astype('f4').tobytes()+d['f'].astype('u4').tobytes()
open('m.bin','wb').write(b);json.dump(out,open('m.json','w'))
