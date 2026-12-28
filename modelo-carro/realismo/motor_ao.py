import numpy as np;from ao import oclusao
Z={k:np.load(f'../v/{k}.npz') for k in('motor','motormetal')};S=np.load('../v/r_fora.npz')
V=[];F=[];o=0
for z in(*Z.values(),S):V.append(z['p']);F.append(z['f'].reshape(-1,3).astype(int)+o);o+=len(z['p'])
V=np.concatenate(V);F=np.concatenate(F);c=V[F].mean(1);F=F[(c[:,0]>.8)&(c[:,0]<1.95)&(abs(c[:,2])<.8)]
for k,z in Z.items():
    a=oclusao(z['p'].astype(float),z['n'].astype(float),V,F,.16,40);np.savez(f'../v/p_{k}.npz',p=z['p'],n=z['n'],f=z['f'],c=z['c'],d=np.stack([a,a*0],1).astype('f4'));print(k,a.mean())
