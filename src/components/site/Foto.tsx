import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PHOTO_NAMES, PHOTOS } from "./data";

/** Foto real do veículo. Se o arquivo não carregar, a vaga aparece identificada em vez de quebrada. */
export function Foto({ qual, className }: { qual: keyof typeof PHOTOS; className?: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [falhou, setFalhou] = useState(false);
  // O erro pode acontecer antes de o React assumir a página.
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth === 0) setFalhou(true);
  }, []);

  if (falhou)
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-1 bg-secondary p-4 text-center text-foreground",
          className,
        )}
      >
        <svg viewBox="0 0 60 22" className="mb-2 w-24 max-w-1/2 text-primary" aria-hidden="true">
          <path
            d="M4 20 16 4h28l12 16M1 15l3-2h5M59 15l-3-2h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
        <span className="font-semibold">{PHOTO_NAMES[qual]}</span>
      </div>
    );
  return (
    <img
      ref={ref}
      src={PHOTOS[qual]}
      alt={`${PHOTO_NAMES[qual]} no Lava Jato do Tadeu`}
      loading="lazy"
      decoding="async"
      onError={() => setFalhou(true)}
      className={cn("object-cover", className)}
    />
  );
}
