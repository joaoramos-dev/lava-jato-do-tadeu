/**
 * O roteiro da visita, sem 3D e sem React: que paradas existem, onde a câmera fica em
 * cada uma e em que ponto está cada serviço. Coordenadas do carro: x para a frente,
 * y para cima, z para a direita do motorista, em metros, com o carro no centro da loja.
 */
export const PARADAS = [
  "chegada",
  "recepcao",
  "lavagem",
  "descontaminacao",
  "polimento",
  "cristalizacao",
  "vitrificacao",
  "motor",
  "interior",
  "entrega",
] as const;
export type Parada = (typeof PARADAS)[number];
/** As paradas em que uma ferramenta trabalha, na ordem em que o carro passa por elas. */
export type Oficio = Exclude<Parada, "chegada" | "recepcao" | "entrega">;

export const ehOficio = (p: Parada): p is Oficio =>
  p !== "chegada" && p !== "recepcao" && p !== "entrega";
/** Alturas de tela que a página rola em cada serviço, contando a que leva ao seguinte. */
export const TELAS = { mouse: 2.5, toque: 4 };

export const indice = (p: Parada) => PARADAS.indexOf(p);

export type Vec = readonly [number, number, number];
export type Camera = {
  de: Vec;
  para: Vec;
  /** distância focal, em mm, numa tela 16:9 */
  lente: number;
  /** quanto a cena anda na tela, em fração da largura e da altura */
  desvio?: readonly [number, number];
  /** o mesmo no celular em pé, com a abertura horizontal em fração da original */
  empe?: { abre?: number; desvio?: readonly [number, number]; de?: Vec; para?: Vec };
  /** luz de apoio sobre o carro: de onde vem e com que força */
  luz?: readonly [number, number, number, number];
  /** passeio da câmera enquanto o serviço avança */
  passeio?: Vec;
};

export const CAMERAS: Record<Parada, Camera> = {
  chegada: {
    luz: [-1.6, 2.4, 1.2, 3],
    de: [-0.13, 1.18, -0.36],
    para: [6.6, 1.62, 0],
    lente: 19,
    empe: { abre: 0.62 },
  },
  recepcao: {
    luz: [-3.6, 2.9, -2.4, 1.3],
    de: [4.15, 0.78, -1.75],
    para: [0.55, 0.8, -0.18],
    lente: 25,
    desvio: [0.17, -0.08],
    empe: { abre: 0.62, desvio: [0.02, -0.27], de: [4.7, 1.0, -1.9] },
  },
  lavagem: {
    luz: [2, 3, -4, 1.1],
    de: [3.55, 1.02, -2.75],
    para: [0.35, 0.7, -0.3],
    lente: 30,
    empe: { abre: 0.7, desvio: [0.02, -0.13] },
    passeio: [-0.5, 0.15, -0.35],
  },
  descontaminacao: {
    luz: [2.4, 1.6, -3, 3.4],
    de: [2.02, 0.5, -2.25],
    para: [1.22, 0.42, -0.8],
    lente: 34,
    desvio: [0.02, -0.1],
    empe: { abre: 0.72, desvio: [0, -0.1] },
    passeio: [-0.16, 0.06, 0],
  },
  polimento: {
    luz: [1, 4, -1, 0.5],
    de: [2.42, 1.42, -0.1],
    para: [1.22, 0.9, -0.02],
    lente: 36,
    empe: { abre: 0.72, desvio: [0, -0.06] },
    passeio: [0, 0, -0.16],
  },
  cristalizacao: {
    luz: [1.5, 2, -4, 1.3],
    de: [1.62, 1.02, -1.98],
    para: [-0.06, 0.74, -0.8],
    lente: 36,
    empe: { abre: 0.72, desvio: [0, -0.08] },
    passeio: [-0.55, 0.05, 0],
  },
  vitrificacao: {
    de: [2.18, 1.085, -0.52],
    para: [1.62, 0.86, -0.16],
    lente: 50,
    empe: { abre: 0.7 },
    passeio: [0.02, 0.03, -0.1],
  },
  motor: {
    luz: [1.6, 3, -0.6, 2.2],
    de: [2.72, 1.62, -0.62],
    para: [1.22, 0.8, 0],
    lente: 34,
    desvio: [0, -0.05],
    empe: { abre: 0.72, desvio: [0, -0.1] },
    passeio: [-0.1, 0.06, -0.2],
  },
  interior: {
    luz: [1.7, 1.3, 2.5, 2.7],
    de: [0.42, 1.14, 0.1],
    para: [-0.32, 0.86, -0.34],
    lente: 25,
    empe: { abre: 0.66, desvio: [0, -0.06] },
    passeio: [0, 0.02, -0.08],
  },
  entrega: {
    luz: [-4.4, 3.1, 1.3, 1.1],
    de: [4.45, 0.92, 0],
    para: [0, 1.0, 0],
    lente: 20.5,
    desvio: [0, -0.26],
    empe: { abre: 0.56, desvio: [0, -0.24], de: [5.0, 1.15, 0] },
  },
};

/** Pontos por onde a câmera passa ao sair de uma parada para a seguinte. */
const PASSAGENS: Partial<Record<Parada, readonly { de: Vec; para: Vec }[]>> = {
  chegada: [
    { de: [1.2, 1.42, -0.42], para: [6, 1.3, -0.3] },
    { de: [3.3, 1.35, -1.0], para: [4.6, 1.0, 1.6] },
  ],
  recepcao: [{ de: [4.1, 1.0, -2.5], para: [0.5, 0.75, -0.3] }],
  motor: [
    { de: [2.3, 1.75, -0.3], para: [0.2, 1.05, -0.1] },
    { de: [1.0, 1.42, 0.0], para: [-0.6, 0.95, -0.25] },
  ],
  interior: [
    { de: [1.1, 1.45, 0.05], para: [2.8, 1.25, 0.1] },
    { de: [3.3, 1.7, 1.7], para: [0.8, 0.9, 0.1] },
  ],
};

export const limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const misturar = (a: number, b: number, k: number) => a + (b - a) * k;
export const suave = (a: number, b: number, v: number) => {
  const k = limitar((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** Curva que passa por todos os pontos, com chegada e saída macias. */
function curva(pontos: readonly Vec[], k: number): [number, number, number] {
  const n = pontos.length - 1;
  const u = suave(0, 1, k) * n;
  const i = Math.min(n - 1, Math.floor(u));
  const t = u - i;
  const p = (j: number) => pontos[limitar(j, 0, n)] ?? [0, 0, 0];
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  const eixo = (e: 0 | 1 | 2) =>
    0.5 *
    (2 * b[e] +
      (c[e] - a[e]) * t +
      (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t +
      (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t);
  return [eixo(0), eixo(1), eixo(2)];
}

/**
 * Onde a visita está. `lugar` inteiro é uma parada; a fração é o caminho até a seguinte.
 * `feito` diz, em cada parada, quanto do serviço já passou (0 a 1).
 */
export type Momento = { lugar: number; feito: readonly number[] };

export type Olhar = {
  de: [number, number, number];
  para: [number, number, number];
  /** abertura vertical, em graus */
  abertura: number;
  desvio: [number, number];
  /** posição e força da luz de apoio */
  luz: [number, number, number, number];
};

function parado(i: number, feito: number, empe: boolean) {
  const c = CAMERAS[PARADAS[i] ?? "chegada"];
  const e = empe ? c.empe : undefined;
  const s = c.passeio ?? [0, 0, 0];
  const k = feito - 0.5;
  const soma = (v: Vec, m: number): Vec => [v[0] + s[0] * m, v[1] + s[1] * m, v[2] + s[2] * m];
  return {
    de: soma(e?.de ?? c.de, k),
    para: soma(e?.para ?? c.para, k * 0.8),
    desvio: e?.desvio ?? c.desvio ?? [0, 0],
    meia: (18 / c.lente) * (e?.abre ?? 1),
    luz: c.luz ?? ([2, 3, -3, 0] as const),
  };
}

export function olhar({ lugar, feito }: Momento, proporcao: number): Olhar {
  const empe = proporcao < 0.9;
  const i = Math.min(PARADAS.length - 1, Math.floor(lugar));
  const k = lugar - i;
  const a = parado(i, feito[i] ?? 0, empe);
  const b = k > 0 ? parado(i + 1, feito[i + 1] ?? 0, empe) : a;
  const meio = k > 0 ? (PASSAGENS[PARADAS[i] ?? "chegada"] ?? []) : [];
  const s = suave(0, 1, k);
  const meia = misturar(a.meia, b.meia, s);
  // Tela mais baixa que 16:9 corta em cima e embaixo; mais estreita, dos lados.
  const razao = empe ? proporcao : Math.max(proporcao, 1.45);
  return {
    de: curva([a.de, ...meio.map((m) => m.de), b.de], k),
    para: curva([a.para, ...meio.map((m) => m.para), b.para], k),
    abertura: (2 * Math.atan(meia / razao) * 180) / Math.PI,
    luz: [0, 1, 2, 3].map((n) => misturar(a.luz[n] ?? 0, b.luz[n] ?? 0, s)) as Olhar["luz"],
    desvio: [misturar(a.desvio[0], b.desvio[0], s), misturar(a.desvio[1], b.desvio[1], s)],
  };
}

const LONGE = 9;
/** A linha entre antes e depois, no eixo em que a ferramenta anda. */
const LINHAS: Record<Oficio, readonly [number, number]> = {
  lavagem: [1.75, -2.35],
  descontaminacao: [2.15, 0.25],
  polimento: [0.62, -0.72],
  cristalizacao: [1.25, -1.6],
  vitrificacao: [0.5, -0.75],
  motor: [0.6, -0.68],
  interior: [-0.1, -0.66],
};
export const linha = (o: Oficio, feito: number) => misturar(LINHAS[o][0], LINHAS[o][1], feito);

/** Tudo o que muda no carro ao longo da visita. Linhas em ±9 significam "tudo" ou "nada". */
export function estado({ lugar, feito }: Momento) {
  const de = (o: Oficio) => {
    const i = indice(o);
    const t = feito[i] ?? 0;
    return {
      t,
      /** entra em cena no caminho até a parada, sai no caminho seguinte */
      entra: limitar(lugar - i + 1),
      sai: limitar(lugar - i),
      corte:
        lugar <= i - 1
          ? LONGE
          : lugar >= i + 0.35
            ? -LONGE
            : // A linha entra em cena vindo de fora do carro, com a ferramenta.
              misturar(LONGE / 3, linha(o, t), suave(0.62, 0.97, lugar - i + 1)),
    };
  };
  const lav = de("lavagem");
  const des = de("descontaminacao");
  const pol = de("polimento");
  const cri = de("cristalizacao");
  const vit = de("vitrificacao");
  const mot = de("motor");
  const int = de("interior");
  const entrega = indice("entrega");
  return {
    /** o carro chega da rua e, no fim, vira de frente para ela */
    carroX:
      lugar < 1 ? misturar(misturar(-12.6, -9.4, feito[0] ?? 0), 0, suave(0, 0.62, lugar)) : 0,
    giro: Math.PI * suave(entrega - 0.8, entrega - 0.05, lugar),
    dentro: lugar < 0.3 || (lugar > 7.62 && lugar < 8.42),
    naChegada: 1 - suave(0.28, 0.5, lugar),
    poeira: lav.corte,
    espuma: { cobre: suave(0.25, 1, lav.entra), corte: lav.corte },
    ferro: {
      quanto: suave(0.7, 1, des.entra) * suave(0, 0.42, des.t) * (des.sai > 0.35 ? 0 : 1),
      corte: des.sai > 0.35 ? -LONGE : linha("descontaminacao", suave(0.42, 1, des.t)),
    },
    riscos: { quanto: suave(0.35, 1, pol.entra), corte: pol.corte },
    cera: { quanto: suave(0.35, 0.95, cri.entra), corte: cri.corte },
    gotas: { corte: vit.corte, sai: suave(0, 0.7, vit.sai) },
    /** a sujeira do cofre só existe com o capô aberto */
    graxa: mot.entra > 0.3 ? mot.corte : -LONGE,
    macro: suave(0.5, 1, vit.entra) * (1 - suave(0, 0.5, vit.sai)),
    banco: int.corte,
    /** a terra cai com o carro parado; a água da lavagem a leva embora e seca depois */
    chao: {
      terra: suave(0.6, 0.95, lugar) * (1 - suave(0.35, 0.9, lav.entra)),
      agua: suave(1.75, 2, lugar) * (1 - suave(3.3, 4, lugar)),
    },
    /** umidade no ar: a lavagem e o vapor enchem a loja, que depois seca */
    ar:
      (0.2 +
        0.5 * suave(1.7, 2.05, lugar) * (1 - suave(2.5, 2.95, lugar)) +
        0.3 * suave(6.6, 7, lugar) * (1 - suave(7.3, 7.7, lugar)) +
        0.08 * suave(entrega - 0.5, entrega, lugar)) *
      (1 - suave(7.5, 7.8, lugar) * (1 - suave(8.3, 8.6, lugar))),
    /** o piso só é espelhado onde a câmera o vê de frente */
    espelho: Math.max(
      1 - suave(3.45, 3.7, lugar),
      suave(4.5, 4.7, lugar) * (1 - suave(5.4, 5.6, lugar)),
      suave(entrega - 0.55, entrega - 0.3, lugar),
    ),
    capo: suave(0.35, 1, mot.entra) * (1 - suave(0, 0.4, mot.sai)),
  };
}
export type Estado = ReturnType<typeof estado>;

/** Ferramenta em cena agora, com a força da presença dela (0 a 1). */
export function ferramenta({ lugar }: Momento): { oficio: Oficio; presente: number } | undefined {
  const i = Math.round(lugar);
  const p = PARADAS[i];
  if (!p || !ehOficio(p)) return undefined;
  const presente = 1 - suave(0.08, 0.32, Math.abs(lugar - i));
  return presente > 0 ? { oficio: p, presente } : undefined;
}

/** Quanto do serviço a rolagem já fez. Começa com a linha à vista, para mostrar o antes e o depois. */
export const COMECO = 0.24;
export const FIM = 0.9;
export const daRolagem = (preso: number) => misturar(COMECO, 1, limitar(preso / FIM));
