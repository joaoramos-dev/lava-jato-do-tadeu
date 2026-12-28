# luz gravada -> webp: tira o ruído, espalha para fora das ilhas e codifica (x/16)^(1/2.2)
import numpy as np,sys;from PIL import Image,ImageFilter
def med(a,r=1):
    q=[np.roll(a,(i,j),(0,1)) for i in range(-r,r+1) for j in range(-r,r+1)];return np.median(np.stack(q),0)
for k,s in(('loja',1.),('piso',1.)):
    x=np.load('v/lm3_%s.npy'%k).astype('f4');vz=x.sum(2)<=1e-7
    # vaza-lumes: só troca o texel que destoa muito dos vizinhos
    m=med(x);d=np.abs(x-m).max(2)>.35*(m.max(2)+.004);x=np.where((d&~vz)[...,None],m,x)
    # filtro bilateral em escala logarítmica: alisa o grão sem borrar sombra nem borda de ilha
    for _ in range(2):
        L=np.log(x+.01);A=np.zeros_like(x);W=np.zeros(x.shape[:2]+(1,),'f4')
        for i in range(-3,4):
            for j in range(-3,4):
                if i*i+j*j>10:continue
                y=np.roll(L,(i,j),(0,1));w=np.exp(-(i*i+j*j)/9-((y-L)**2).mean(2,keepdims=True)/(2*.20**2));A+=np.roll(x,(i,j),(0,1))*w;W+=w
        x=np.where(vz[...,None],x,A/W)
    e=np.clip(x/16,0,1)**(1/2.2);im=Image.fromarray((e*255+.5).astype('u1'))
    f='/home/user/lava-jato-do-tadeu/src/assets/visita/luz-%s.webp'%k;old=np.asarray(Image.open(f).convert('RGB'),'f4')/255;im.save(f,quality=88 if k=='loja' else 90,method=6);import os
    print(k,x.shape,'cheio %.2f'%(1-vz.mean()),'antes',old[old.sum(2)>0].mean(),'agora',e[~vz].mean(),os.path.getsize(f))
