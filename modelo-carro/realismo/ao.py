"""Oclusão por vértice: raios em volta da normal contra a cena inteira. Uma vez só, aqui; no site é só uma multiplicação."""
import numpy as np, math, os, pickle
from multiprocessing import get_context
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
_T=None
def _raios(n):
    i=np.arange(n)+.5;r=np.sqrt(i/n);a=i*math.pi*(3-math.sqrt(5));return np.stack([r*np.cos(a),r*np.sin(a),np.sqrt(1-r*r)],1)
def _lote(arg):
    P,N,dist,n,duas=arg;R=_raios(n);out=np.empty(len(P));rc=_T.ray_cast
    for k,(p,q) in enumerate(zip(P,N)):
        a=np.array([0,0,1.]) if abs(q[2])<.9 else np.array([1.,0,0]);u=np.cross(a,q);u/=np.linalg.norm(u);v=np.cross(q,u);D=R@np.stack([u,v,q]);o=Vector(p+q*.0015);s=0
        for d in D:
            h=rc(o,Vector(d),dist)[3]
            if h is not None:s+=(1-h/dist)**.5
        out[k]=1-s/n
    return out
def oclusao(P,N,V,F,dist=.45,n=40,proc=4):
    global _T;_T=BVHTree.FromPolygons([tuple(v) for v in V],[tuple(int(i) for i in f) for f in F],all_triangles=True)
    I=np.array_split(np.arange(len(P)),max(1,proc*4))
    with get_context('fork').Pool(proc) as p:return np.clip(np.concatenate(p.map(_lote,[(P[i],N[i],dist,n,0) for i in I])),0,1)
