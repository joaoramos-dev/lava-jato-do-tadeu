import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { BufferAttribute, type BufferGeometry, Mesh, type Object3D, Vector3 } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Onde o capô gira, no espaço do carro. A malha dele fica centrada aqui. */
export const DOBRADICA = { x: 0.95, y: 0.985 };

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
    g.computeBoundingBox();
    g.computeBoundingSphere();
    malhas.set(nome, g);
  });
  return malhas;
}

/** Baixa um modelo e devolve as malhas dele pelo nome do material. */
export function useMalhas(url: string) {
  const gltf = useLoader(GLTFLoader, url, (l) => {
    l.setMeshoptDecoder(MeshoptDecoder);
  });
  return useMemo(() => emMetros(gltf.scene), [gltf]);
}
