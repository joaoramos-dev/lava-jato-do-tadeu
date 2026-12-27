import { describe, expect, it } from "vitest";
import {
  areaPorVertice,
  type Casca,
  enxaguarAte,
  esfregar,
  porcentagem,
} from "@/components/site/carro3d/sujeira";

/** Uma lateral de cada lado do carro: 21 pontos de x = -2 a 2, em z = 0,8 e z = -0,8. */
function laterais(): Casca {
  const pontos = [0.8, -0.8].flatMap((z) =>
    Array.from({ length: 21 }, (_, i) => [-2 + i * 0.2, 0.7, z]),
  );
  const posicoes = new Float32Array(pontos.flat());
  return {
    posicoes,
    limpo: new Uint8Array(pontos.length),
    peso: new Float32Array(pontos.length).fill(1),
  };
}

describe("Sujeira do carro", () => {
  it("começa toda suja e termina limpa depois da cortina de água", () => {
    const c = laterais();
    expect(porcentagem([c])).toBe(0);
    enxaguarAte([c], 0);
    expect(porcentagem([c])).toBeGreaterThan(30);
    expect(porcentagem([c])).toBeLessThan(60);
    enxaguarAte([c], -3);
    expect(porcentagem([c])).toBe(100);
  });

  it("limpa os dois lados ao esfregar um", () => {
    const c = laterais();
    esfregar([c], { x: 0, y: 0.7, z: 0.8 }, { x: 0, y: 0.7, z: 0.8 }, 0.36);
    expect(c.limpo[10]).toBe(255);
    expect(c.limpo[31]).toBe(255);
    expect(c.limpo[0]).toBe(0);
  });

  it("não deixa falha entre dois pontos de um gesto rápido", () => {
    const c = laterais();
    esfregar([c], { x: -2, y: 0.7, z: 0.8 }, { x: 2, y: 0.7, z: 0.8 }, 0.36);
    expect(porcentagem([c])).toBe(100);
  });

  it("nunca suja de novo o que já foi lavado", () => {
    const c = laterais();
    enxaguarAte([c], -3);
    esfregar([c], { x: 0, y: 0.7, z: 0.8 }, { x: 0.1, y: 0.7, z: 0.8 }, 0.36);
    expect(porcentagem([c])).toBe(100);
  });

  it("reparte a área dos triângulos entre os vértices e ignora cascas sem peso", () => {
    const area = areaPorVertice(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), [0, 1, 2]);
    expect(area.reduce((a, b) => a + b)).toBeCloseTo(0.5);
    const { posicoes, limpo } = laterais();
    expect(porcentagem([{ posicoes, limpo }])).toBe(0);
  });
});
