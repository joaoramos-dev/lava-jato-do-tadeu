import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, weld, simplifyPrimitive, prune } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import fs from "fs";
import zlib from "zlib";
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const J = JSON.parse(fs.readFileSync("m.json")),
  B = fs.readFileSync("m.bin");
const d = new Document(),
  buf = d.createBuffer(),
  sc = d.createScene();
const S = {
  roda: 0.0008,
  pneu: 0.0008,
  fresta: 0.0008,
  estofado: 0.001,
  costura: 0.001,
  plastico: 0.0002,
  borracha: 0.0006,
  disco: 0.001,
  motor: 0.0008,
  metal: 0.0008,
  projetor: 0.001,
  texto: 0.0004,
};
let tot = 0;
for (const [k, { o, nv, ni }] of Object.entries(J)) {
  const ab = B.buffer.slice(B.byteOffset + o, B.byteOffset + o + nv * 24 + ni * 4);
  const p = d
    .createPrimitive()
    .setAttribute(
      "POSITION",
      d
        .createAccessor()
        .setType("VEC3")
        .setArray(new Float32Array(ab, 0, nv * 3))
        .setBuffer(buf),
    )
    .setIndices(
      d
        .createAccessor()
        .setType("SCALAR")
        .setArray(new Uint32Array(ab, nv * 24, ni))
        .setBuffer(buf),
    );
  if (k !== "toque")
    p.setAttribute(
      "NORMAL",
      d
        .createAccessor()
        .setType("VEC3")
        .setArray(new Float32Array(ab, nv * 12, nv * 3))
        .setBuffer(buf),
    );
  p.setMaterial(d.createMaterial(k));
  sc.addChild(d.createNode(k).setMesh(d.createMesh(k).addPrimitive(p)));
}
await d.transform(weld());
for (const m of d.getRoot().listMeshes()) {
  const k = m.getName(),
    p = m.listPrimitives()[0],
    a = p.getIndices().getCount() / 3;
  if (S[k])
    simplifyPrimitive(p, {
      simplifier: MeshoptSimplifier,
      ratio: 0,
      error: S[k],
      lockBorder: false,
    });
  const b = p.getIndices().getCount() / 3;
  tot += b;
  console.log(k, a, b);
}
await d.transform(
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 14, quantizeNormal: 10 }),
);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const g = await io.writeBinary(d);
fs.writeFileSync("carro.glb", g);
console.log(
  "tris",
  tot,
  "KB",
  (g.length / 1024) | 0,
  "gz",
  (zlib.gzipSync(g).length / 1024) | 0,
  "br",
  (zlib.brotliCompressSync(g).length / 1024) | 0,
);
