import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { BufferAttribute, type BufferGeometry, Mesh, type Object3D, Vector3 } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { olhar, PARADAS } from "./roteiro";

/** Onde o capô gira, no espaço do carro. A malha dele fica centrada aqui. */
export const DOBRADICA = { x: 0.95, y: 0.985 };

/** De onde se vê a cabine: o banco do motorista na chegada e a limpeza do banco. */
const OLHOS = [PARADAS.indexOf("chegada"), PARADAS.indexOf("interior")].map(
  (lugar) => new Vector3(...olhar({ lugar, feito: [] }, 1.6).de),
);

/**
 * Põe na frente da fila o que costuma tapar o resto: por fora, o que está virado para a
 * rua; na cabine, o que está perto de quem olha. O que fica tapado nem chega a ser calculado.
 */
function ordenar(g: BufferGeometry, cabine: boolean) {
  const f = g.getIndex()?.array;
  if (!f) return;
  const p = g.getAttribute("position").array;
  const PEDACO = 64 * 3;
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const [ab, ac, n] = [new Vector3(), new Vector3(), new Vector3()];
  const meio = new Vector3();
  const pedacos: { de: number; frente: number }[] = [];
  for (let de = 0; de < f.length; de += PEDACO) {
    let [soma, area] = [0, 0];
    const fim = Math.min(de + PEDACO, f.length);
    meio.set(0, 0, 0);
    for (let i = de; i < fim; i += 3) {
      a.fromArray(p, (f[i] ?? 0) * 3);
      b.fromArray(p, (f[i + 1] ?? 0) * 3);
      c.fromArray(p, (f[i + 2] ?? 0) * 3);
      n.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a));
      a.add(b).add(c).divideScalar(3);
      meio.add(a);
      soma += n.dot(a) - n.y * 0.6;
      area += n.length();
    }
    meio.divideScalar((fim - de) / 3);
    const perto = Math.min(...OLHOS.map((o) => o.distanceTo(meio)));
    pedacos.push({ de, frente: cabine ? -perto : soma / (area || 1) });
  }
  pedacos.sort((x, y) => y.frente - x.frente);
  const ordem = f.slice();
  let i = 0;
  for (const { de } of pedacos) {
    const trecho = f.slice(de, de + PEDACO);
    ordem.set(trecho, i);
    i += trecho.length;
  }
  g.setIndex(new BufferAttribute(ordem, 1));
}

/** O arquivo guarda posições em 16 bits; aqui voltam a metros, no espaço do carro. */
function emMetros(raiz: Object3D) {
  raiz.updateMatrixWorld(true);
  const malhas = new Map<string, BufferGeometry>();
  const v = new Vector3();
  raiz.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const origem = o.geometry as BufferGeometry;
    const p = origem.getAttribute("position");
    const metros = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++)
      v.fromBufferAttribute(p, i)
        .applyMatrix4(o.matrixWorld)
        .toArray(metros, i * 3);
    const g = origem.clone().setAttribute("position", new BufferAttribute(metros, 3));
    const nome = (o.material as { name: string }).name;
    if (nome === "capo") g.translate(-DOBRADICA.x, -DOBRADICA.y, 0);
    if (nome === "fora" || nome === "cabine") ordenar(g, nome === "cabine");
    g.computeBoundingBox();
    g.computeBoundingSphere();
    malhas.set(nome, g);
  });
  return malhas;
}

/** O modelo viaja em gzip, metade do tamanho, e é aberto aqui. */
async function abrir(dados: ArrayBuffer): Promise<ArrayBuffer> {
  const [a, b] = new Uint8Array(dados, 0, 2);
  if (a !== 0x1f || b !== 0x8b) return dados;
  if (typeof DecompressionStream !== "undefined") {
    const aberto = new Blob([dados]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(aberto).arrayBuffer();
  }
  const { gunzipSync } = await import("three/examples/jsm/libs/fflate.module.js");
  return gunzipSync(new Uint8Array(dados)).slice().buffer;
}

class CarregaModelo extends GLTFLoader {
  override parse(...[dados, caminho, pronto, falhou]: Parameters<GLTFLoader["parse"]>) {
    if (typeof dados === "string") return super.parse(dados, caminho, pronto, falhou);
    abrir(dados as ArrayBuffer)
      .then((d) => super.parse(d, caminho, pronto, falhou))
      .catch((e) => falhou?.(e));
  }
}

/** Baixa um modelo e devolve as malhas dele pelo nome do material. */
const comMeshopt = (l: GLTFLoader) => void l.setMeshoptDecoder(MeshoptDecoder);

export function useMalhas(url: string) {
  const gltf = useLoader(CarregaModelo, url, comMeshopt);
  return useMemo(() => emMetros(gltf.scene), [gltf]);
}
useMalhas.preload = (url: string) => useLoader.preload(CarregaModelo, url, comMeshopt);
