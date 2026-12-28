import { describe, expect, it } from "vitest";
import { criarPasseio } from "@/components/site/visita/passeio";
import {
  daRolagem,
  estado,
  ferramenta,
  indice,
  olhar,
  PARADAS,
} from "@/components/site/visita/roteiro";
import { SERVICOS } from "@/lib/agenda";

const em = (lugar: number, feito = 0.5) => ({
  lugar,
  feito: PARADAS.map((_, i) =>
    i < Math.floor(lugar) ? 1 : i === Math.floor(lugar) ? feito : 0.24,
  ),
});

it("toda parada de serviço existe na lista de serviços, na mesma ordem", () => {
  expect(PARADAS.slice(2, -1)).toEqual(SERVICOS.map((s) => s.id));
});

describe("estado do carro", () => {
  it("chega sujo da rua e sai limpo, virado para ela", () => {
    const chegada = estado(em(0, 0));
    expect(chegada.carroX).toBeCloseTo(-12.6);
    expect(chegada.poeira).toBeGreaterThan(5);
    const entrega = estado(em(PARADAS.length - 1));
    expect(entrega.carroX).toBe(0);
    expect(entrega.giro).toBeCloseTo(Math.PI);
    for (const linha of [entrega.poeira, entrega.riscos.corte, entrega.banco])
      expect(linha).toBeLessThan(-5);
    expect(entrega.ferro.quanto).toBe(0);
    expect(entrega.capo).toBe(0);
  });
  it("o capô só abre no motor", () => {
    expect(estado(em(indice("vitrificacao"))).capo).toBe(0);
    expect(estado(em(indice("motor"))).capo).toBe(1);
  });
  it("a linha entre antes e depois acompanha o serviço", () => {
    const i = indice("lavagem");
    expect(estado(em(i, 0.8)).poeira).toBeLessThan(estado(em(i, 0.2)).poeira);
  });
});

describe("câmera", () => {
  it("anda sem saltos do começo ao fim, no computador e no celular", () => {
    for (const proporcao of [16 / 9, 0.46]) {
      let antes = olhar(em(0, 0), proporcao);
      for (let l = 0.01; l < PARADAS.length - 1; l += 0.01) {
        const agora = olhar({ lugar: l, feito: PARADAS.map(() => 0.5) }, proporcao);
        if (l > 0.02)
          expect(Math.hypot(...agora.de.map((v, i) => v - (antes.de[i] ?? 0)))).toBeLessThan(0.35);
        antes = agora;
      }
    }
  });
});

describe("ferramenta", () => {
  it("só aparece perto da parada dela", () => {
    expect(ferramenta(em(1))).toBeUndefined();
    expect(ferramenta(em(4))).toMatchObject({ oficio: "polimento", presente: 1 });
    expect(ferramenta(em(4.5))).toBeUndefined();
  });
});

describe("passeio", () => {
  it("o dedo manda na ferramenta até a página rolar de novo", () => {
    const p = criarPasseio();
    p.rolar(4, 0.3, 0);
    expect(p.alvo.feito[4]).toBeCloseTo(daRolagem(0.3));
    p.mover(4, 0.9);
    expect(p.alvo.feito[4]).toBe(0.9);
    p.rolar(4, 0.35, 0);
    expect(p.alvo.feito[4]).toBe(0.9);
    p.rolar(4, 0.6, 0);
    expect(p.alvo.feito[4]).toBeCloseTo(daRolagem(0.6));
  });
  it("paradas que ficaram para trás estão prontas e as da frente ainda não", () => {
    const p = criarPasseio();
    p.rolar(5, 0, 0);
    expect(p.alvo.feito[3]).toBe(1);
    expect(p.alvo.feito[7]).toBe(daRolagem(0));
  });
});
