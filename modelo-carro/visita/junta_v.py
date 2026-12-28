import numpy as np,json,glob,os
J={};B=[];off=0
def poe(k,**a):
    global off;d={}
    for n,v in a.items():
        v=np.ascontiguousarray(v,'<u4' if n=='f' else '<f4');d[n]=[off,int(v.size)];b=v.tobytes();B.append(b);off+=len(b)
    J[k]=d
m=json.load(open('glt/m.json'));raw=open('glt/m.bin','rb').read()
for k,q in m.items():
    nv,ni,o=q['nv'],q['ni'],q['o'];p=np.frombuffer(raw,'<f4',nv*3,o).reshape(-1,3);n=np.frombuffer(raw,'<f4',nv*3,o+nv*12).reshape(-1,3);f=np.frombuffer(raw,'<u4',ni,o+nv*24).reshape(-1,3)
    if k in('motor','metal'):print(k,p.min(0),p.max(0));
    if k=='motor':continue
    if k in('placa','texto','costura','metal'):
        c=p[f].mean(1);dentro=(c[:,0]>.92)&(c[:,0]<1.74)&(abs(c[:,2])<.68)&(c[:,1]>.4)&(c[:,1]<.95);f=f[~dentro];print(k,'fica',len(f))
        if not len(f):continue
    poe('carro/'+k,p=p,n=n,f=f.ravel())
for k in('loja','piso','tubos','letreiro'):
    z=np.load(f'v/{k}.npz');a=dict(p=z['p'],n=z['n'],f=z['f'])
    if k!='tubos':a['u']=z['u']
    if k=='loja':a['c']=z['c']
    poe('loja/'+k,**a)
for k in('motor','motormetal'):z=np.load(f'v/{k}.npz');poe('pecas/'+k,p=z['p'],n=z['n'],f=z['f'],c=z['c'])
z=np.load('v/espuma.npz');poe('pecas/espuma',p=z['p'],n=z['n'],f=z['f'])
G={}
for f in sorted(glob.glob('v/t_*.npz')):
    q=os.path.basename(f)[2:-4].split('_');k=q[0]+'_'+q[1].split('.')[0];G.setdefault(k,[]).append(np.load(f))
for k,zs in G.items():
    P=[];N=[];F=[];n=0
    for z in zs:P.append(z['p']);N.append(z['n']);F.append(z['f']+n);n+=len(z['p'])
    P=np.concatenate(P);print(k,P.min(0).round(3),P.max(0).round(3));poe('pecas/'+k,p=P,n=np.concatenate(N),f=np.concatenate(F))
open('glt/v.bin','wb').write(b''.join(B));json.dump(J,open('glt/v.json','w'))
g=np.load('v/gotas.npz');a=np.zeros((len(g['r']),7),'<i2');a[:,:3]=np.round(g['p']*8192);a[:,3:6]=np.round(g['n']*32767);a[:,6]=np.round(g['r']*1e6);a.tofile('v/gotas.bin');print('gotas',a.nbytes)
