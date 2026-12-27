import { useCallback, useEffect, useRef, useState } from "react";
import type { PedidoEmMontagem } from "@/hooks/use-pedido";
import { PARTES, type Parte } from "@/lib/agenda";
import { CARROCERIA, RODAS } from "./carro-contorno";
import { CarroDeLado } from "./CarroDeLado";
import { Opcao } from "./Opcao";

const L = 1000;
const A = 360;
const PASSO = 4 * 97; // amostra 1 a cada 97 pixels ao medir a sujeira

function sujar(g: CanvasRenderingContext2D) {
  g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, L, A);
  g.save();
  const silhueta = new Path2D(CARROCERIA);
  RODAS.forEach((x) => silhueta.arc(x, 270, 68, 0, 7));
  g.clip(silhueta);
  g.fillStyle = "rgba(176,150,112,.86)";
  g.fillRect(0, 0, L, A);
  for (let i = 0; i < 2600; i++) {
    const y = Math.random() * A;
    g.fillStyle = i % 2 ? "rgba(120,96,64,.28)" : "rgba(214,194,160,.3)";
    g.beginPath();
    g.arc(Math.random() * L, y, 1 + Math.random() * 5 * (0.4 + y / A), 0, 7);
    g.fill();
  }
  g.fillStyle = "rgba(92,70,44,.5)";
  for (let i = 0; i < 90; i++) {
    g.beginPath();
    g.ellipse(
      Math.random() * L,
      262 - Math.random() * 50,
      5 + Math.random() * 20,
      4 + Math.random() * 9,
      0,
      0,
      7,
    );
    g.fill();
  }
  g.restore();
}

function sujeira(g: CanvasRenderingContext2D) {
  const px = g.getImageData(0, 0, L, A).data;
  let n = 0;
  for (let i = 3; i < px.length; i += PASSO) if ((px[i] ?? 0) > 40) n++;
  return n;
}

function passar(
  g: CanvasRenderingContext2D,
  de: { x: number; y: number },
  para: { x: number; y: number },
  raio: number,
) {
  g.globalCompositeOperation = "destination-out";
  g.lineCap = "round";
  g.lineWidth = raio * 2;
  g.beginPath();
  g.moveTo(de.x, de.y);
  g.lineTo(para.x + 0.1, para.y);
  g.stroke();
}

/** Carro empoeirado que se limpa com o dedo. As partes do carro escolhem o serviço do mesmo pedido. */
export function LavaCarro({ pedido }: { pedido: PedidoEmMontagem }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const total = useRef(0);
  const ultimo = useRef<{ x: number; y: number } | null>(null);
  const quadro = useRef(0);
  const [limpo, setLimpo] = useState(0);
  const [destaque, setDestaque] = useState<Parte | undefined>();

  const ctx = () => canvas.current?.getContext("2d", { willReadFrequently: true }) ?? null;

  const medir = useCallback(() => {
    const g = ctx();
    if (!g || !total.current) return;
    const pct = Math.round(100 * (1 - sujeira(g) / total.current));
    if (pct > 88) g.clearRect(0, 0, L, A);
    setLimpo(pct > 88 ? 100 : pct);
  }, []);

  /** Passa faixas de água de um lado ao outro, uma altura por vez. */
  const enxaguar = useCallback(
    (alturas: number[], ms: number) => {
      const g = ctx();
      if (!g) return;
      cancelAnimationFrame(quadro.current);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        alturas.forEach((y) => passar(g, { x: -40, y }, { x: L + 40, y: y + 20 }, 60));
        medir();
        return;
      }
      const inicio = performance.now();
      let faixa = 0;
      let x0 = -40;
      const desenhar = (t: number) => {
        const y = alturas[faixa];
        if (y === undefined) return medir();
        const k = Math.min(1, Math.max(0, (t - inicio - faixa * ms) / ms));
        const x = -40 + (1 - (1 - k) ** 4) * (L + 80);
        passar(g, { x: x0, y }, { x, y }, 60);
        x0 = x;
        if (k === 1) {
          faixa++;
          x0 = -40;
        }
        quadro.current = requestAnimationFrame(desenhar);
      };
      quadro.current = requestAnimationFrame(desenhar);
    },
    [medir],
  );

  // Suja ao montar; a primeira faixa de água passa quando o carro aparece e mostra o que fazer.
  useEffect(() => {
    const c = canvas.current;
    const g = ctx();
    if (!c || !g) return;
    sujar(g);
    total.current = sujeira(g);
    const olho = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        olho.disconnect();
        enxaguar([130], 1300);
      },
      { threshold: 0.6 },
    );
    olho.observe(c);
    return () => {
      olho.disconnect();
      cancelAnimationFrame(quadro.current);
    };
  }, [enxaguar]);

  const ponto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * L, y: ((e.clientY - r.top) / r.height) * A };
  };
  const esfregar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = ctx();
    if (!g) return;
    const p = ponto(e);
    passar(g, ultimo.current ?? p, p, 46);
    ultimo.current = p;
  };
  const soltar = () => {
    if (!ultimo.current) return;
    ultimo.current = null;
    medir();
  };
  const lavarTudo = () => enxaguar([70, 150, 225, 300], 380);

  const partes = PARTES.filter((p) => pedido.servicos.some((s) => s.parte === p.id));
  const daParte = pedido.servicos.filter((s) => s.parte === pedido.servico.parte);
  const escolherParte = (parte: Parte) => {
    const primeiro = pedido.servicos.find((s) => s.parte === parte);
    if (primeiro) pedido.setServico(primeiro.id);
    setDestaque(parte);
    if (limpo < 100) lavarTudo();
  };

  return (
    <section aria-labelledby="lavar" className="py-section overflow-hidden bg-sky text-sea">
      <h2
        id="lavar"
        className="px-page text-[clamp(1.75rem,8.6vw,2.375rem)] md:text-[clamp(2.375rem,6vw,5.5rem)]"
      >
        Passe o dedo.
        <br />O resto é com a gente.
      </h2>
      <div className="relative mx-auto mt-8 w-[112%] max-w-[1180px] max-md:-mx-[6%] md:w-[88%]">
        <CarroDeLado destaque={limpo === 100 ? destaque : undefined} />
        <canvas
          ref={canvas}
          width={L}
          height={A}
          aria-hidden="true"
          className="absolute inset-0 h-auto w-full cursor-grab touch-pan-y active:cursor-grabbing"
          onPointerDown={(e) => {
            cancelAnimationFrame(quadro.current);
            e.currentTarget.setPointerCapture(e.pointerId);
            ultimo.current = null;
            esfregar(e);
          }}
          onPointerMove={(e) => {
            if (ultimo.current) esfregar(e);
          }}
          onPointerUp={soltar}
          onPointerCancel={soltar}
        />
      </div>
      <p className="px-page flex min-h-12 items-center justify-center gap-4 font-semibold tabular-nums">
        {limpo === 100 ? (
          <span role="status">Limpo. Agora o seu.</span>
        ) : (
          <>
            <span>{limpo}% limpo</span>
            <button
              type="button"
              onClick={lavarTudo}
              className="link-line cursor-pointer font-extrabold"
            >
              Lavar tudo de uma vez
            </button>
          </>
        )}
      </p>

      <div className="px-page mx-auto mt-8 max-w-[1180px]">
        <h3 id="partes" className="mb-4 text-2xl font-extrabold">
          Onde está precisando?
        </h3>
        <div
          role="radiogroup"
          aria-labelledby="partes"
          className="grid grid-cols-2 gap-2.5 md:flex md:*:flex-1"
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
        <ul className="mt-6 md:columns-2 md:gap-14">
          {daParte.map((s) => (
            <li
              key={s.id}
              className="flex break-inside-avoid items-center justify-between gap-5 py-3"
            >
              <div>
                <p className="text-xl leading-tight font-extrabold">{s.nome}</p>
                <p>{s.desc}</p>
              </div>
              {daParte.length > 1 && (
                <button
                  type="button"
                  aria-pressed={pedido.servico.id === s.id}
                  aria-label={`Escolher ${s.nome}`}
                  onClick={() => pedido.setServico(s.id)}
                  className="min-h-12 shrink-0 cursor-pointer rounded-lg bg-sea px-4 font-semibold text-white transition-colors hover:bg-foreground aria-pressed:bg-primary"
                >
                  {pedido.servico.id === s.id ? "Escolhido" : "Escolher"}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
