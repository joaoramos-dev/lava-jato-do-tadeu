import { Fragment } from "react";
import { MAPS, PHOTOS, REVIEWS } from "./data";
import { FaixaInfinita } from "./FaixaInfinita";
import { Foto } from "./Foto";

const FOTOS = Object.keys(PHOTOS) as (keyof typeof PHOTOS)[];

/** Prova real: fotos de veículos atendidos e trechos das avaliações, passando como carros na rua. */
export function Clientes() {
  return (
    <section
      aria-labelledby="clientes"
      className="relative z-10 bg-background pt-[clamp(4rem,12svh,8rem)]"
    >
      <div className="px-page flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h2 id="clientes" className="titulo titulo-menor">
          Esses já saíram.
        </h2>
        <a href={MAPS} target="_blank" rel="noreferrer" className="link-line font-semibold">
          Avaliações no Google
        </a>
      </div>
      <div className="mt-[clamp(1.75rem,5svh,3.5rem)]">
        <FaixaInfinita rotulo="Fotos de veículos atendidos e avaliações">
          {FOTOS.map((f, i) => {
            const r = REVIEWS[i];
            return (
              <Fragment key={f}>
                <Foto
                  qual={f}
                  className="h-[clamp(24rem,64svh,40rem)] w-auto max-w-none shrink-0"
                />
                {r && (
                  <blockquote className="flex w-[min(80vw,27rem)] shrink-0 flex-col justify-end gap-4 px-7 pb-20 md:px-10">
                    <p className="text-[clamp(1.25rem,1.7vw,1.625rem)] leading-snug font-medium">
                      {r.text}
                    </p>
                    <footer className="font-semibold text-muted-foreground">
                      {r.name}, no Google
                    </footer>
                  </blockquote>
                )}
              </Fragment>
            );
          })}
        </FaixaInfinita>
      </div>
    </section>
  );
}
