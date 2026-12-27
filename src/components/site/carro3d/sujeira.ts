/**
 * Sujeira do carro, guardada por vértice: 0 = empoeirado, 255 = limpo.
 * Os dois lados do carro são espelhados, então limpar um limpa o outro.
 */
export type Casca = {
  /** x, y, z de cada vértice, no espaço do carro (x para a frente, y para cima) */
  posicoes: Float32Array;
  limpo: Uint8Array;
  /** quanto cada vértice pesa na porcentagem; sem isso, a casca não conta */
  peso?: Float32Array | undefined;
};
export type Ponto = { x: number; y: number; z: number };

/** Área de lataria ao redor de cada vértice. */
export function areaPorVertice(posicoes: Float32Array, indices: ArrayLike<number>) {
  const area = new Float32Array(posicoes.length / 3);
  const p = (i: number, eixo: number) => posicoes[i * 3 + eixo] ?? 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] ?? 0;
    const b = indices[i + 1] ?? 0;
    const c = indices[i + 2] ?? 0;
    const ux = p(b, 0) - p(a, 0);
    const uy = p(b, 1) - p(a, 1);
    const uz = p(b, 2) - p(a, 2);
    const vx = p(c, 0) - p(a, 0);
    const vy = p(c, 1) - p(a, 1);
    const vz = p(c, 2) - p(a, 2);
    const s = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 6;
    for (const v of [a, b, c]) area[v] = (area[v] ?? 0) + s;
  }
  return area;
}

function limpar(cascas: Casca[], quanto: (x: number, y: number, z: number) => number) {
  for (const { posicoes, limpo } of cascas)
    for (let i = 0, j = 0; i < limpo.length; i++, j += 3) {
      const antes = limpo[i] ?? 0;
      if (antes === 255) continue;
      const k = quanto(posicoes[j] ?? 0, posicoes[j + 1] ?? 0, posicoes[j + 2] ?? 0);
      if (k > 0) limpo[i] = Math.max(antes, Math.min(255, k * 255));
    }
}

/** Passa a esponja de um ponto a outro. A borda fica meio limpa, onde a espuma aparece. */
export function esfregar(cascas: Casca[], de: Ponto, para: Ponto, raio: number) {
  const dx = para.x - de.x;
  const dy = para.y - de.y;
  const dz = Math.abs(para.z) - Math.abs(de.z);
  const comprimento = dx * dx + dy * dy + dz * dz;
  const z0 = Math.abs(de.z);
  limpar(cascas, (x, y, z) => {
    const px = x - de.x;
    const py = y - de.y;
    const pz = Math.abs(z) - z0;
    const t = comprimento
      ? Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / comprimento))
      : 0;
    return 2 * (1 - Math.hypot(px - t * dx, py - t * dy, pz - t * dz) / raio);
  });
}

/** Cortina de água: limpa tudo que já ficou para trás de `frente`, do capô à traseira. */
export function enxaguarAte(cascas: Casca[], frente: number) {
  limpar(cascas, (x) => (x - frente) / 0.45);
}

/** Quanto da lataria está limpa, de 0 a 100. */
export function porcentagem(cascas: Casca[]) {
  let total = 0;
  let limpa = 0;
  for (const { limpo, peso } of cascas) {
    if (!peso) continue;
    for (let i = 0; i < limpo.length; i++) {
      const s = peso[i] ?? 0;
      total += s;
      if ((limpo[i] ?? 0) > 150) limpa += s;
    }
  }
  return total ? Math.round((100 * limpa) / total) : 0;
}
