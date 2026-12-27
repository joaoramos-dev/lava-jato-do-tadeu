import { Pause, Play } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

const PASSO = 46; // px por segundo

/**
 * Faixa que anda sem fim, acompanha a velocidade da rolagem e pode ser arrastada.
 * Sem JavaScript ou com movimento reduzido, vira uma lista que se rola para o lado.
 */
export function FaixaInfinita({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  const janela = useRef<HTMLDivElement>(null);
  const trilho = useRef<HTMLDivElement>(null);
  const [anda, setAnda] = useState(false);
  const [pausada, setPausada] = useState(false);
  const parada = useRef(false);
  parada.current = pausada;

  useEffect(() => {
    const j = janela.current;
    const t = trilho.current;
    if (!j || !t || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setAnda(true);
    let desfazer = () => {};
    let cancelado = false;

    void import("gsap").then(({ gsap }) => {
      if (cancelado) return;
      let x = 0;
      let impulso = 0;
      let rolagem = window.scrollY;
      let dedo: number | null = null;
      let visivel = false;
      let sobre = false;
      const mover = gsap.quickSetter(t, "x", "px");

      const quadro = (_: number, ms: number) => {
        const y = window.scrollY;
        const delta = y - rolagem;
        rolagem = y;
        if (!visivel) return;
        const largura = t.scrollWidth / 2;
        if (dedo === null) {
          impulso = impulso * 0.92 + delta * 0.05;
          const quieta = parada.current || sobre;
          x -= quieta ? impulso * 0.4 : (PASSO * Math.min(ms, 50)) / 1000 + impulso;
        }
        x = gsap.utils.wrap(-largura, 0, x);
        mover(x);
      };
      gsap.ticker.add(quadro);

      const olho = new IntersectionObserver(([e]) => {
        visivel = e?.isIntersecting ?? false;
      });
      olho.observe(j);

      const pegar = (e: PointerEvent) => {
        if (e.button !== 0) return;
        dedo = e.clientX;
        j.setPointerCapture(e.pointerId);
      };
      const arrastar = (e: PointerEvent) => {
        if (dedo === null) return;
        x += e.clientX - dedo;
        impulso = -(e.clientX - dedo) * 0.7;
        dedo = e.clientX;
      };
      const largar = () => {
        dedo = null;
      };
      const entrar = (e: PointerEvent) => {
        sobre = e.pointerType === "mouse";
      };
      const sair = () => {
        sobre = false;
      };
      j.addEventListener("pointerdown", pegar);
      j.addEventListener("pointermove", arrastar);
      j.addEventListener("pointerup", largar);
      j.addEventListener("pointercancel", largar);
      j.addEventListener("pointerenter", entrar);
      j.addEventListener("pointerleave", sair);
      desfazer = () => {
        gsap.ticker.remove(quadro);
        olho.disconnect();
        j.removeEventListener("pointerdown", pegar);
        j.removeEventListener("pointermove", arrastar);
        j.removeEventListener("pointerup", largar);
        j.removeEventListener("pointercancel", largar);
        j.removeEventListener("pointerenter", entrar);
        j.removeEventListener("pointerleave", sair);
      };
    });
    return () => {
      cancelado = true;
      desfazer();
    };
  }, []);

  return (
    <div className="relative">
      <div
        ref={janela}
        role="group"
        aria-label={rotulo}
        tabIndex={anda ? undefined : 0}
        className={
          anda
            ? "cursor-grab touch-pan-y overflow-hidden select-none active:cursor-grabbing"
            : "overflow-x-auto"
        }
      >
        <div ref={trilho} className="flex w-max">
          <div className="flex">{children}</div>
          {anda && (
            <div className="flex" aria-hidden="true">
              {children}
            </div>
          )}
        </div>
      </div>
      {anda && (
        <button
          type="button"
          onClick={() => setPausada((p) => !p)}
          aria-label={pausada ? "Continuar a faixa de fotos" : "Pausar a faixa de fotos"}
          className="absolute right-4 bottom-4 grid size-12 cursor-pointer place-items-center rounded-lg bg-white text-foreground transition-colors hover:bg-accent md:right-8"
        >
          {pausada ? (
            <Play className="size-5" aria-hidden="true" />
          ) : (
            <Pause className="size-5" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}
