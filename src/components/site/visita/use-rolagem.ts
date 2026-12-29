import "lenis/dist/lenis.css";
import { type RefObject, useEffect } from "react";
import type { Passeio } from "./passeio";
import { COMECO, FIM } from "./roteiro";

/**
 * Lenis suaviza a rolagem da página. ScrollTrigger mede cada [data-parada]: a parte em que
 * ela fica presa na tela é o serviço; a última altura de tela é o caminho até a seguinte.
 * Quem prende é o CSS (sticky), para o layout não saltar. O texto abre e fecha num corte
 * inclinado como a faixa vermelha da loja.
 */
export function useRolagem(raiz: RefObject<HTMLElement | null>, passeio: Passeio) {
  useEffect(() => {
    // Quem reduz movimento fica só com o antes e depois, que anda exatamente com o dedo.
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let desfazer = () => {};
    let cancelado = false;

    void (async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        calmo ? { default: undefined } : import("lenis"),
      ]);
      if (cancelado || !raiz.current) return;
      gsap.registerPlugin(ScrollTrigger);

      const lenis = Lenis && new Lenis({ duration: 1.1, smoothWheel: true, anchors: true });
      lenis?.on("scroll", ScrollTrigger.update);
      const quadro = (t: number) => lenis?.raf(t * 1000);
      gsap.ticker.add(quadro);
      gsap.ticker.lagSmoothing(0);

      const contexto = gsap.context(() => {
        const paradas = gsap.utils.toArray<HTMLElement>("[data-parada]");
        paradas.forEach((el, i) => {
          const ultima = i === paradas.length - 1;
          // A altura do que fica preso, e não a da janela: ela muda com a barra do navegador.
          const preso = el.firstElementChild as HTMLElement;
          const medir = (st: { progress: number }) => {
            const tela = preso.offsetHeight;
            const presa = Math.max(1, el.offsetHeight - tela);
            const andou = st.progress * el.offsetHeight;
            passeio.rolar(
              i,
              Math.min(1, andou / presa),
              ultima ? 0 : Math.min(1, Math.max(0, (andou - presa) / tela)),
            );
          };
          ScrollTrigger.create({
            trigger: el,
            start: "top top",
            end: "bottom top",
            onUpdate: medir,
            onToggle: (st) => st.isActive && medir(st),
          });
          const depois = el.querySelector(".quadro-depois");
          if (depois)
            gsap.fromTo(
              depois,
              { "--feito": COMECO },
              {
                "--feito": 1,
                ease: "none",
                scrollTrigger: {
                  trigger: el,
                  start: "top top",
                  end: () => `+=${(el.offsetHeight - preso.offsetHeight) * FIM}`,
                  scrub: calmo || 0.8,
                },
              },
            );
          const bloco = el.querySelector("[data-bloco]");
          if (!bloco || calmo) return;
          const [fechado, aberto, passou] = [
            "polygon(-20% -10%, -20% -10%, -45% 125%, -45% 125%)",
            "polygon(-20% -10%, 130% -10%, 105% 125%, -45% 125%)",
            "polygon(130% -10%, 130% -10%, 105% 125%, 105% 125%)",
          ];
          if (i > 0)
            gsap.fromTo(
              bloco,
              { clipPath: fechado },
              {
                clipPath: aberto,
                ease: "none",
                scrollTrigger: { trigger: el, start: "top 40%", end: "top top", scrub: true },
              },
            );
          if (!ultima)
            gsap.fromTo(
              bloco,
              { clipPath: aberto },
              {
                clipPath: passou,
                ease: "none",
                immediateRender: false,
                scrollTrigger: {
                  trigger: el,
                  start: "bottom bottom",
                  end: "bottom 64%",
                  scrub: true,
                },
              },
            );
        });
      }, raiz.current);

      desfazer = () => {
        contexto.revert();
        gsap.ticker.remove(quadro);
        lenis?.destroy();
      };
    })();

    return () => {
      cancelado = true;
      desfazer();
    };
  }, [raiz, passeio]);
}
