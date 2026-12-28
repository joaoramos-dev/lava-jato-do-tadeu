import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, prune } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import fs from "fs";
import zlib from "zlib";
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const J = JSON.parse(fs.readFileSync("r.json")),
  B = fs.readFileSync("r.bin");
// erro máximo em metros, e quanto pesa a normal
const S = {
  pintura: [0.00025, 4],
  capo: [0.0002, 5],
  vidro: [0.0002, 6],
  fora: [0.0008, 0.1],
  luzes: [0.0006, 0.1],
  estofado: [0.0006, 0.12],
  cabine: [0.001, 0.08],
  motor: [0.0012, 0.1],
  motormetal: [0.0012, 0.1],
  espuma: [0.0062, 0.02],
  politriz: [0.0002, 0.1],
  lanca: [0.0006, 0.1],
  extratora: [0.0002, 0.1],
  acrilico: [0.0003, 0.1],
  caldo: [0.0005, 0.1],
  pano: [0.0006, 0.12],
  loja: [0.0004, 0.1],
  ...JSON.parse(process.env.S || "{}"),
};
for (const arq of process.argv.slice(2)) {
  const d = new Document(),
    buf = d.createBuffer(),
    sc = d.createScene();
  let tot = 0;
  const tira = ([o, n], C = Float32Array) =>
    new C(B.buffer.slice(B.byteOffset + o, B.byteOffset + o + n * 4));
  for (const [k, a] of Object.entries(J)) {
    const [q, nome] = k.split("/");
    if (q !== arq) continue;
    let p = tira(a.p),
      f = tira(a.f, Uint32Array),
      n = tira(a.n),
      c = a.c && tira(a.c),
      e = a.d && tira(a.d),
      u = a.u && tira(a.u);
    const nv = p.length / 3,
      antes = f.length / 3;
    if (S[nome]) {
      const [err, wn] = S[nome];
      const st = 3 + (c ? 4 : 0) + (e ? 2 : 0),
        at = new Float32Array(nv * st),
        w = [wn, wn, wn, ...(c ? [0.6, 0.6, 0.6, 0.3] : []), ...(e ? [0.25, 2] : [])];
      for (let i = 0; i < nv; i++) {
        let j = i * st;
        for (let x = 0; x < 3; x++) at[j++] = n[i * 3 + x];
        if (c) for (let x = 0; x < 4; x++) at[j++] = c[i * 4 + x];
        if (e) for (let x = 0; x < 2; x++) at[j++] = e[i * 2 + x];
      }
      const alvo = Math.floor(+(S[nome][2] || 0) * antes) * 3;
      [f] = MeshoptSimplifier.simplifyWithAttributes(
        f,
        p,
        3,
        at,
        st,
        w.map((x) => x * (+process.env.K || 0.01)),
        null,
        alvo,
        err,
        ["ErrorAbsolute", "Prune"],
      );
    }
    const [mapa, uni] = MeshoptEncoder.reorderMesh(f, true, true);
    const re = (v, s) => {
      if (!v) return;
      const r = new Float32Array(uni * s);
      for (let i = 0; i < nv; i++)
        if (mapa[i] !== 0xffffffff) for (let x = 0; x < s; x++) r[mapa[i] * s + x] = v[i * s + x];
      return r;
    };
    p = re(p, 3);
    n = re(n, 3);
    c = re(c, 4);
    e = re(e, 2);
    u = re(u, 2);
    const ac = (t, v) => d.createAccessor().setType(t).setArray(v).setBuffer(buf),
      pr = d.createPrimitive().setAttribute("POSITION", ac("VEC3", p)).setIndices(ac("SCALAR", f));
    if (nome !== "toque") pr.setAttribute("NORMAL", ac("VEC3", n));
    if (u) pr.setAttribute("TEXCOORD_0", ac("VEC2", u));
    if (c) pr.setAttribute("COLOR_0", ac("VEC4", c));
    if (e) pr.setAttribute("_DADO", ac("VEC2", e));
    pr.setMaterial(d.createMaterial(nome));
    sc.addChild(d.createNode(nome).setMesh(d.createMesh(nome).addPrimitive(pr)));
    tot += f.length / 3;
    console.log(" ", nome, antes, "->", f.length / 3, "v", uni);
  }
  await d.transform(
    meshopt({
      encoder: MeshoptEncoder,
      level: "medium",
      quantizePosition: 14,
      quantizeNormal: 9,
      quantizeTexcoord: 14,
      quantizeColor: 8,
      quantizeGeneric: 8,
    }),
  );
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
  const g = await io.writeBinary(d);
  fs.writeFileSync(arq + "-r.glb", g);
  fs.writeFileSync(arq + ".bin", zlib.gzipSync(g, { level: 9 }));
  console.log(
    arq,
    "tris",
    tot,
    "KB",
    (g.length / 1024) | 0,
    "br",
    (zlib.brotliCompressSync(g).length / 1024) | 0,
  );
}
