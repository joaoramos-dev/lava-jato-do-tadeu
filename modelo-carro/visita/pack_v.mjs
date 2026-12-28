import {Document,NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {meshopt,weld,simplifyPrimitive,prune} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import fs from 'fs';import zlib from 'zlib';
await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const J=JSON.parse(fs.readFileSync('v.json')),B=fs.readFileSync('v.bin');
const S={roda:[0,.0008],pneu:[0,.0008],fresta:[0,.00008],estofado:[0,.0006],costura:[0,.001],plastico:[0,.0002],borracha:[0,.0006],disco:[0,.001],projetor:[0,.001],texto:[0,.0004],espuma:[.075,.02],pano_micro:[.11,.006],motor:[0,.0006],motormetal:[0,.0008]};
for(const arq of ['carro','loja','pecas']){
 const d=new Document(),buf=d.createBuffer(),sc=d.createScene();let tot=0;
 const ac=(t,[o,n],C=Float32Array)=>d.createAccessor().setType(t).setArray(new C(B.buffer.slice(B.byteOffset+o,B.byteOffset+o+n*4))).setBuffer(buf);
 for(const [k,a] of Object.entries(J)){const [q,nome]=k.split('/');if(q!==arq)continue;
  const p=d.createPrimitive().setAttribute('POSITION',ac('VEC3',a.p)).setIndices(ac('SCALAR',a.f,Uint32Array));
  if(nome!=='toque')p.setAttribute('NORMAL',ac('VEC3',a.n));if(a.u)p.setAttribute('TEXCOORD_0',ac('VEC2',a.u));if(a.c)p.setAttribute('COLOR_0',ac('VEC4',a.c));
  p.setMaterial(d.createMaterial(nome));sc.addChild(d.createNode(nome).setMesh(d.createMesh(nome).addPrimitive(p)))}
 await d.transform(weld());
 for(const m of d.getRoot().listMeshes()){const k=m.getName(),p=m.listPrimitives()[0],a=p.getIndices().getCount()/3;if(S[k])simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:S[k][0],error:S[k][1],lockBorder:false});const b=p.getIndices().getCount()/3;tot+=b;if(a!==b||arq!=='carro')console.log(' ',k,a,b)}
 await d.transform(prune({keepAttributes:true}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeNormal:10,quantizeTexcoord:14,quantizeColor:8}));
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
 const g=await io.writeBinary(d);fs.writeFileSync(arq+'-v.glb',g);console.log(arq,'tris',tot,'KB',g.length/1024|0,'br',zlib.brotliCompressSync(g).length/1024|0)}
