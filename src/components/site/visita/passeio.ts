import { daRolagem, type Momento, PARADAS } from "./roteiro";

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
