import pickle,numpy as np,time;t0=time.time();from ao import oclusao
S=pickle.load(open('../v/real.pkl','rb'))
V=[];F=[];o=0
for k in('pintura','capo','fora','estofado','cabine'):v,f=S[k]['p'],S[k]['f'];V.append(v);F.append(f+o);o+=len(v)
c=np.array([(-6,-6,0),(6,-6,0),(6,6,0),(-6,6,0)],float);V.append(c);F.append(np.array([(0,1,2),(0,2,3)])+o);V=np.concatenate(V);F=np.concatenate(F)
for k,d,n in(('pintura',.40,24),('capo',.4,24),('fora',.22,32),('estofado',.40,48),('cabine',.40,32)):S[k]['ao']=oclusao(S[k]['p'],S[k]['n'],V,F,d,n);print(k,S[k]['ao'].mean(),time.time()-t0,flush=True)
z=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1).astype('f4')
for k,s in S.items():
    d=dict(p=z(s['p']),n=z(s['n']),f=np.asarray(s['f'],'u4').ravel())
    for q in('c','u'):
        if s.get(q) is not None:d[q]=np.asarray(s[q],'f4')
    if s.get('ao') is not None:d['d']=np.stack([s['ao'],(s['t'] if s.get('t') is not None else np.zeros(len(s['p'])))/8],1).astype('f4')
    np.savez('../v/r_%s.npz'%k,**d)
