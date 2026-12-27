import {
  Component,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { PedidoEmMontagem } from "@/hooks/use-pedido";
import { PARTES, type Parte } from "@/lib/agenda";
import { cn } from "@/lib/utils";
import { Opcao } from "./Opcao";

const Cena = lazy(() => import("./carro3d/Cena"));

/** Se o 3D falhar, a página segue com a imagem do carro. */
class SeFalhar extends Component<{ aoFalhar: () => void; children: ReactNode }> {
  override state = { falhou: false };
  static getDerivedStateFromError() {
    return { falhou: true };
  }
  override componentDidCatch() {
    this.props.aoFalhar();
  }
  override render() {
    return this.state.falhou ? null : this.props.children;
  }
}

type Estado = "imagem" | "carregando" | "pronto" | "sem3d";

/** Carro em 3D, empoeirado, que se lava com o dedo. As partes do carro escolhem o serviço do mesmo pedido. */
export function LavaCarro({ pedido }: { pedido: PedidoEmMontagem }) {
  const cena = useRef<HTMLElement>(null);
  const quadro = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<Estado>("imagem");
  const [limpo, setLimpo] = useState(0);
  const [lavagem, setLavagem] = useState(0);
  const [olhando, setOlhando] = useState<Parte | undefined>();
  const rolou = useRef(0);

  // O 3D só é baixado quando a seção está a uma tela de distância.
  useEffect(() => {
    const el = cena.current;
    if (!el) return;
    const olho = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        olho.disconnect();
        const gl = document.createElement("canvas").getContext("webgl2");
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
        setEstado(gl ? "carregando" : "sem3d");
      },
      { rootMargin: "100% 0px" },
    );
    olho.observe(el);
    return () => olho.disconnect();
  }, []);

  const aoFicarPronto = useCallback(() => setEstado("pronto"), []);
  const aoFalhar = useCallback(() => setEstado("sem3d"), []);
  // Quem escolheu uma parte continua olhando para ela até voltar a rolar de verdade.
  const aoRolar = useCallback(() => {
    const y = window.scrollY;
    if (Math.abs(y - rolou.current) > window.innerHeight * 0.25) setOlhando(undefined);
  }, []);

  const partes = PARTES.filter((p) => pedido.servicos.some((s) => s.parte === p.id));
  const daParte = pedido.servicos.filter((s) => s.parte === pedido.servico.parte);
  const escolherParte = (parte: Parte) => {
    const primeiro = pedido.servicos.find((s) => s.parte === parte);
    if (primeiro) pedido.setServico(primeiro.id);
    rolou.current = window.scrollY;
    setOlhando(parte);
    if (limpo < 100) setLavagem((n) => n + 1);
  };

  return (
    <section
      ref={cena}
      data-cena
      aria-labelledby="lavar"
      className="bg-sky text-sea palco:h-[230svh]"
    >
      <div className="py-section lg:px-page palco:sticky palco:top-0 palco:h-svh palco:pt-8 palco:pb-24 lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-10">
        <div className="relative flex min-w-0 flex-col">
          <h2
            id="lavar"
            className="pointer-events-none relative z-10 text-[clamp(1.75rem,8.6vw,2.375rem)] max-lg:px-page md:text-[clamp(2.375rem,min(5.2vw,9.5svh),5rem)]"
          >
            Passe o dedo.
            <br />O resto é com a gente.
          </h2>
          <div
            ref={quadro}
            className="relative aspect-[3/2] md:aspect-video palco:aspect-auto palco:min-h-0 palco:flex-1"
          >
            <img
              src={estado === "sem3d" ? "/carro-limpo.webp" : "/carro-sujo.webp"}
              alt=""
              width={1280}
              height={720}
              loading="lazy"
              decoding="async"
              className={cn(
                "absolute inset-0 size-full object-contain transition-opacity duration-300",
                estado === "pronto" && "opacity-0",
              )}
            />
          </div>
          {(estado === "carregando" || estado === "pronto") && (
            <div
              className={cn(
                "absolute inset-0 cursor-grab transition-opacity duration-300 active:cursor-grabbing lg:-right-10 lg:-left-[4vw] palco:-bottom-24",
                estado !== "pronto" && "opacity-0",
              )}
            >
              <SeFalhar aoFalhar={aoFalhar}>
                <Suspense fallback={null}>
                  <Cena
                    palco={cena}
                    quadro={quadro}
                    parte={olhando}
                    lavagem={lavagem}
                    aoLavar={setLimpo}
                    aoFicarPronto={aoFicarPronto}
                    aoRolar={aoRolar}
                  />
                </Suspense>
              </SeFalhar>
            </div>
          )}
          <p className="px-page pointer-events-none relative z-10 flex min-h-12 items-center justify-center gap-4 font-semibold tabular-nums">
            {estado === "pronto" &&
              (limpo === 100 ? (
                <span role="status">Limpo. Agora o seu.</span>
              ) : (
                <>
                  <span>{limpo}% limpo</span>
                  <button
                    type="button"
                    onClick={() => setLavagem((n) => n + 1)}
                    className="link-line pointer-events-auto cursor-pointer font-extrabold"
                  >
                    Lavar tudo de uma vez
                  </button>
                </>
              ))}
          </p>
        </div>

        <div className="max-lg:px-page max-lg:mt-8 lg:self-center">
          <h3 id="partes" className="mb-3 text-2xl font-extrabold">
            Onde está precisando?
          </h3>
          <div
            role="radiogroup"
            aria-labelledby="partes"
            className="grid grid-cols-2 gap-2.5 md:max-lg:flex md:max-lg:*:flex-1"
          >
            {partes.map((p) => (
              <Opcao
                key={p.id}
                grupo="parte"
                marcada={pedido.servico.parte === p.id}
                aoMarcar={() => escolherParte(p.id)}
              >
                {p.nome}
              </Opcao>
            ))}
          </div>
          <ul className="mt-4 md:max-lg:columns-2 md:max-lg:gap-14 lg:min-h-[21rem]">
            {daParte.map((s) => (
              <li
                key={s.id}
                className="flex break-inside-avoid items-center justify-between gap-4 py-2"
              >
                <div>
                  <p className="text-xl leading-tight font-extrabold">{s.nome}</p>
                  <p className="leading-snug lg:text-base lg:leading-snug">{s.desc}</p>
                </div>
                {daParte.length > 1 && (
                  <button
                    type="button"
                    aria-pressed={pedido.servico.id === s.id}
                    aria-label={`Escolher ${s.nome}`}
                    onClick={() => pedido.setServico(s.id)}
                    className="min-h-12 shrink-0 cursor-pointer rounded-lg bg-sea px-3.5 text-base font-semibold text-white transition-colors hover:bg-foreground aria-pressed:bg-primary"
                  >
                    {pedido.servico.id === s.id ? "Escolhido" : "Escolher"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
