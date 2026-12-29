import { describe, expect, it } from "vitest";
import { criarPasseio, seguir } from "@/components/site/visita/passeio";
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

describe("luz e reflexo", () => {
  const em = (lugar: number) => estado({ lugar, feito: PARADAS.map(() => 0.5) });
  it("a névoa sobe na lavagem e some dentro do carro", () => {
    expect(em(2.3).ar).toBeGreaterThan(em(5).ar);
    expect(em(PARADAS.indexOf("interior")).ar).toBe(0);
    for (let l = 0; l <= PARADAS.length - 1; l += 0.05) expect(em(l).ar).toBeLessThanOrEqual(1);
  });
  it("o piso só é espelhado onde aparece", () => {
    for (const p of ["recepcao", "lavagem", "entrega"] as const)
      expect(em(PARADAS.indexOf(p)).espelho).toBe(1);
    for (const p of ["polimento", "interior"] as const)
      expect(em(PARADAS.indexOf(p)).espelho).toBe(0);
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
  describe("o ritmo da ferramenta", () => {
    const quadro = 1 / 60;
    const embalo = () => {
      const p = criarPasseio();
      p.rolar(4, 0, 0);
      const v = { lugar: 4, feito: [...p.alvo.feito] };
      return { p, v };
    };
    it("um gesto forte não faz o serviço num piscar de olhos", () => {
      const { p, v } = embalo();
      p.rolar(4, 1, 0);
      let segundos = 0;
      while ((v.feito[4] ?? 0) < 0.9) {
        seguir(v, p, quadro);
        segundos += quadro;
      }
      expect(segundos).toBeGreaterThan(1.5);
      expect(segundos).toBeLessThan(3);
    });
    it("a câmera leva mais de um segundo de um serviço ao outro", () => {
      const { p, v } = embalo();
      p.rolar(5, 0, 0);
      let segundos = 0;
      while (v.lugar < 4.95) {
        seguir(v, p, quadro);
        segundos += quadro;
      }
      expect(segundos).toBeGreaterThan(1);
    });
    it("na mão, a ferramenta acompanha o mouse", () => {
      const { p, v } = embalo();
      p.mover(4, 0.9);
      for (let t = 0; t < 0.3; t += quadro) seguir(v, p, quadro);
      expect(v.feito[4]).toBeGreaterThan(0.8);
    });
    it("um atalho para longe não atravessa a visita inteira", () => {
      const { p, v } = embalo();
      p.rolar(9, 0, 0);
      seguir(v, p, quadro);
      expect(v.lugar).toBe(9);
    });
  });
  it("paradas que ficaram para trás estão prontas e as da frente ainda não", () => {
    const p = criarPasseio();
    p.rolar(5, 0, 0);
    expect(p.alvo.feito[3]).toBe(1);
    expect(p.alvo.feito[7]).toBe(daRolagem(0));
  });
});
