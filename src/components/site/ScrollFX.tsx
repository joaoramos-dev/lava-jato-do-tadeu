import "lenis/dist/lenis.css";
import { useEffect } from "react";

/**
 * Lenis suaviza a rolagem da página inteira. ScrollTrigger mede a passagem de cada
 * [data-cena] e avisa pelo evento "progresso" (0 a 1), também gravado em data-progresso.
 * Quem prende a cena na tela é o CSS (sticky), para o layout não saltar.
 */
export function ScrollFX() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let desfazer = () => {};
    let cancelado = false;

    void (async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("lenis"),
      ]);
      if (cancelado) return;
      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({ duration: 1.1, smoothWheel: true, anchors: true });
      lenis.on("scroll", ScrollTrigger.update);
      const quadro = (t: number) => lenis.raf(t * 1000);
      gsap.ticker.add(quadro);
      gsap.ticker.lagSmoothing(0);

      const contexto = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>("[data-cena]").forEach((cena) => {
          // Presa na tela, a cena anda do topo ao fim da pista; solta, enquanto cruza a janela.
          const presa = () => cena.offsetHeight > window.innerHeight * 1.4;
          ScrollTrigger.create({
            trigger: cena,
            start: () => (presa() ? "top top" : "top 45%"),
            end: () => (presa() ? "bottom bottom" : "bottom 30%"),
            invalidateOnRefresh: true,
            onUpdate: ({ progress }) => {
              cena.dataset["progresso"] = progress.toFixed(4);
              cena.dispatchEvent(new Event("progresso"));
            },
          });
        });
      });

      desfazer = () => {
        contexto.revert();
        gsap.ticker.remove(quadro);
        lenis.destroy();
      };
    })();

    return () => {
      cancelado = true;
      desfazer();
    };
  }, []);
  return null;
}
