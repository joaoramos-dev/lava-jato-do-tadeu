import { cn } from "@/lib/utils";
import { PHOTO_NAMES, PHOTOS } from "./data";

/** Foto real de um veículo atendido, em dois tamanhos (public/fotos). */
export function Foto({ qual, className }: { qual: keyof typeof PHOTOS; className?: string }) {
  const arquivo = `/fotos/${PHOTOS[qual]}`;
  return (
    <img
      src={`${arquivo}-960.webp`}
      srcSet={`${arquivo}-480.webp 480w, ${arquivo}-960.webp 960w`}
      sizes="(min-width: 48rem) 30vw, 72vw"
      width={960}
      height={1117}
      alt={`${PHOTO_NAMES[qual]} no Lava Jato do Tadeu`}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={cn("object-cover", className)}
    />
  );
}
