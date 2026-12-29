import { daRolagem, limitar, type Momento, PARADAS } from "./roteiro";

/**
 * O fio entre a página e o 3D. A página diz onde a rolagem está e quando alguém arrasta a
 * ferramenta; a cena persegue esse alvo quadro a quadro e avisa onde a ferramenta está na tela.
 */
export type Passeio = ReturnType<typeof criarPasseio>;

/** Rolagem, em fração da parada, que devolve a ferramenta à página depois de um arraste. */
const RETOMA = 0.12;

export function criarPasseio() {
  const n = PARADAS.length;
  const presos: number[] = Array.from({ length: n }, () => 0);
  /** ponto em que o dedo deixou a ferramenta e onde a rolagem estava */
  const maos: ({ feito: number; preso: number } | undefined)[] = Array.from({ length: n });
  const ouvintes = new Set<() => void>();
  const alvo = { lugar: 0, feito: presos.map(() => daRolagem(0)) } satisfies Momento;
  alvo.feito[0] = 0;

  const refazer = () => {
    for (let i = 0; i < n; i++) {
      const preso = presos[i] ?? 0;
      const mao = maos[i];
      if (mao && Math.abs(mao.preso - preso) > RETOMA) maos[i] = undefined;
      alvo.feito[i] = i === 0 ? preso : (maos[i]?.feito ?? daRolagem(preso));
    }
    ouvintes.forEach((f) => f());
  };

  return {
    alvo: alvo as Momento,
    /** cor da pintura, em hexadecimal, e se ela é metálica */
    pintura: { cor: "#0e2f6b", metal: 0.4 },
    /** de onde a onde a ferramenta anda na tela, em fração da largura; a cena preenche */
    trilho: [0.2, 0.8] as [number, number],
    /** `preso`: quanto da parada já rolou; `caminho`: quanto do trajeto até a próxima. */
    rolar(i: number, preso: number, caminho: number) {
      presos[i] = preso;
      for (let j = 0; j < n; j++) if (j !== i) presos[j] = j < i ? 1 : 0;
      alvo.lugar = i + caminho;
      refazer();
    },
    /** a pessoa pôs a ferramenta em `feito` com o dedo ou o teclado */
    mover(i: number, feito: number) {
      maos[i] = { feito, preso: presos[i] ?? 0 };
      refazer();
    },
    /** se a ferramenta da parada está na mão de alguém, e não na rolagem */
    naMao: (i: number) => maos[i] !== undefined,
    pintar(cor: string, metal: number) {
      this.pintura = { cor, metal };
      ouvintes.forEach((f) => f());
    },
    ouvir(f: () => void) {
      ouvintes.add(f);
      return () => void ouvintes.delete(f);
    },
  };
}

/** O mais rápido que a cena anda, por segundo, por mais forte que seja o gesto. */
const PRESSA = { servico: 0.4, caminho: 0.8 };
/** Distância, em paradas, a partir da qual a cena corta em vez de andar. */
const CORTE = 1.6;

/**
 * Leva a cena um passo na direção do alvo do passeio e diz se ela ainda está andando. O dedo
 * escolhe até onde ir; o ritmo é o de quem trabalha no carro.
 */
export function seguir(v: { lugar: number; feito: number[] }, passeio: Passeio, dt: number) {
  const { alvo } = passeio;
  let anda = false;
  const passo = (de: number, para: number, macio: number, pressa: number) => {
    if (Math.abs(para - de) < 0.0003) return para;
    anda = true;
    const quer = (para - de) * (1 - Math.exp(-macio * dt));
    return de + limitar(quer, -pressa * dt, pressa * dt);
  };
  v.lugar =
    Math.abs(v.lugar - alvo.lugar) > CORTE
      ? alvo.lugar
      : passo(v.lugar, alvo.lugar, 6, PRESSA.caminho);
  v.feito.forEach((f, i) => {
    const mao = passeio.naMao(i);
    v.feito[i] = passo(f, alvo.feito[i] ?? 0, mao ? 9 : 5, mao ? Infinity : PRESSA.servico);
  });
  return anda;
}
