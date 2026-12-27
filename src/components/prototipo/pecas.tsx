/* PROTÓTIPO DESCARTÁVEL. Peças pequenas comuns: marca, foto com espaço reservado e troca de versão. */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PHOTOS } from "@/components/site/data";
import { FOTOS_ALT } from "./agenda";

/** Redesenho vetorial provisório do símbolo em public/favicon.png. Trocar pela logo original. */
export function Marca({
  fundo = "currentColor",
  linha = "#fff",
  className,
}: {
  fundo?: string;
  linha?: string;
  className?: string;
}) {
  return (
    <svg viewBox="4 11 52 40" className={className} role="img" aria-label="Lava Jato do Tadeu">
      <rect x="5" y="12.3" width="50" height="17.6" rx="2.6" fill={fundo} />
      <rect x="5" y="32.6" width="50" height="17.4" rx="2.6" fill={fundo} />
      <g fill="none" stroke={linha} strokeLinejoin="round">
        <path d="M12.6 30 20 20.2h20l7.4 9.8" strokeWidth="3.7" />
        <path d="M9.6 27l1.6-1.1h3M50.4 27l-1.6-1.1h-3" strokeWidth="2" strokeLinecap="round" />
      </g>
      <path
        d="M18.6 36.4 11 50h3.6l6.2-12.8zM25.4 36.4 22.2 50h3.8l1.6-13.2zM34.6 36.4 37.8 50H34l-1.6-13.2zM41.4 36.4 49 50h-3.6l-6.2-12.8z"
        fill={linha}
      />
    </svg>
  );
}

/** Usa a foto real; se o arquivo não carregar, mostra um espaço reservado identificado. */
export function Foto({ qual, className = "" }: { qual: keyof typeof PHOTOS; className?: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [falta, setFalta] = useState(false);
  useEffect(() => {
    const i = ref.current;
    if (i?.complete && i.naturalWidth === 0) setFalta(true);
  }, []);
  if (falta)
    return (
      <div
        className={`pt-foto pt-falta ${className}`}
        role="img"
        aria-label={`Espaço para a foto: ${FOTOS_ALT[qual]}`}
      >
        <svg viewBox="0 0 60 22" aria-hidden="true">
          <path
            d="M4 20 16 4h28l12 16M1 15l3-2h5M59 15l-3-2h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
        <span>{FOTOS_ALT[qual]}</span>
        <small>sua foto entra aqui</small>
      </div>
    );
  return (
    <img
      ref={ref}
      src={PHOTOS[qual]}
      alt={`${FOTOS_ALT[qual]} no Lava Jato do Tadeu`}
      className={`pt-foto ${className}`}
      onError={() => setFalta(true)}
    />
  );
}

export const VERSOES = { a: "Fachada", b: "Pátio", c: "Passe o dedo" } as const;
export type Versao = keyof typeof VERSOES;

export function Trocador({ atual }: { atual: Versao }) {
  const navigate = useNavigate();
  const ks = Object.keys(VERSOES) as Versao[];
  const ir = (n: number) => {
    const v = ks[(ks.indexOf(atual) + n + ks.length) % ks.length]!;
    void navigate({ to: "/prototipo", search: { v } });
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable],[role=radiogroup]",
        )
      )
        return;
      if (e.key === "ArrowRight") ir(1);
      if (e.key === "ArrowLeft") ir(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  return (
    <div className="pt-trocador" role="navigation" aria-label="Trocar versão do protótipo">
      <button onClick={() => ir(-1)} aria-label="Versão anterior">
        <ChevronLeft size={20} />
      </button>
      <span aria-live="polite">
        Versão {atual.toUpperCase()}: {VERSOES[atual]}
      </span>
      <button onClick={() => ir(1)} aria-label="Próxima versão">
        <ChevronRight size={20} />
      </button>
    </div>
  );
}
