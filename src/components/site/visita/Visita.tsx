import { type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { ADDRESS } from "@/components/site/data";
import { MapLink } from "@/components/site/MapLink";
import { Topo } from "@/components/site/Topo";
import type { PedidoEmMontagem } from "@/hooks/use-pedido";
import { SERVICOS, type ServicoId } from "@/lib/agenda";
import { cn } from "@/lib/utils";
import { Palco } from "./Palco";
import { criarPasseio, type Passeio } from "./passeio";
import { ehOficio, indice, limitar, type Oficio, type Parada, PARADAS, TELAS } from "./roteiro";
import { useRolagem } from "./use-rolagem";

const DICAS: Record<Oficio, string> = {
  lavagem: "Arraste o jato",
  descontaminacao: "Arraste para borrifar e enxaguar",
  polimento: "Arraste a politriz",
  cristalizacao: "Arraste o pano",
  vitrificacao: "Arraste para jogar água",
  motor: "Arraste o vapor",
  interior: "Arraste a extratora",
};

const CORES = [
  { nome: "Azul", cor: "#0e2f6b", metal: 0.4 },
  { nome: "Branco", cor: "#dcdcd8", metal: 0 },
  { nome: "Prata", cor: "#8b8f94", metal: 0.75 },
  { nome: "Preto", cor: "#0c0d0f", metal: 0 },
  { nome: "Vermelho", cor: "#8f0a0d", metal: 0 },
];

/** No toque a rolagem conduz a ferramenta sozinha; arrastar é para quem usa mouse. */
const soRola = () => window.matchMedia("(pointer: coarse)").matches;

/**
 * Quadro da parada: aparece até o 3D ficar pronto e fica quando não há 3D. Nos serviços são
 * dois, antes e depois, e a rolagem passa um por cima do outro.
 */
function Quadro({ parada, depois }: { parada: Parada; depois?: boolean }) {
  const n = String(indice(parada) + 1).padStart(2, "0") + (depois ? "-depois" : "");
  const primeira = parada === "chegada";
  return (
    <picture className={cn("quadro", depois && "quadro-depois")}>
      <source media="(max-aspect-ratio: 9/10)" srcSet={`/visita/${n}-empe.webp`} />
      <img
        src={`/visita/${n}.webp`}
        alt=""
        width={1440}
        height={810}
        loading={primeira ? "eager" : "lazy"}
        fetchPriority={primeira ? "high" : "auto"}
        decoding="async"
      />
    </picture>
  );
}

function Trecho({
  parada,
  altura,
  toque = altura,
  children,
  className,
  ...eventos
}: {
  parada: Parada;
  /** quanto a página rola aqui, em alturas de tela; no toque o embalo do dedo pede mais */
  altura: number;
  toque?: number;
  children: ReactNode;
  className?: string;
} & Pick<
  React.ComponentProps<"div">,
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel"
>) {
  return (
    <section
      id={parada}
      data-parada
      aria-labelledby={`t-${parada}`}
      className="trecho relative"
      style={
        {
          "--altura": `${altura * 100}svh`,
          "--altura-toque": `${toque * 100}svh`,
        } as React.CSSProperties
      }
    >
      <div className={cn("palanque sticky top-0 h-svh overflow-hidden", className)} {...eventos}>
        <Quadro parada={parada} />
        {ehOficio(parada) && <Quadro parada={parada} depois />}
        {children}
      </div>
    </section>
  );
}

function Titulo({
  parada,
  children,
  className,
  letras = 1,
  nivel: N = "h2",
}: {
  parada: Parada;
  children: ReactNode;
  className?: string;
  /** tamanho da maior palavra, para ela caber no celular */
  letras?: number;
  nivel?: "h1" | "h2";
}) {
  return (
    <N
      id={`t-${parada}`}

      className={cn("titulo", className)}
      style={{ "--letras": letras } as React.CSSProperties}
    >
      {children}
    </N>
  );
}

function NoPedido({ id, pedido }: { id: ServicoId; pedido: PedidoEmMontagem }) {
  const dentro = pedido.servicos.some((s) => s.id === id);
  return (
    <button
      type="button"
      aria-pressed={dentro}
      onClick={() => pedido.alternar(id)}
      className={cn("botao", dentro && "botao-claro")}
    >
      {dentro ? "Está no pedido" : "Quero no meu carro"}
    </button>
  );
}

function Servico({
  id,
  pedido,
  passeio,
}: {
  id: ServicoId;
  pedido: PedidoEmMontagem;
  passeio: Passeio;
}) {
  const servico = SERVICOS.find((s) => s.id === id) ?? SERVICOS[0];
  const i = indice(id);
  const pegou = useRef(false);
  const [feito, setFeito] = useState(24);

  const levar = (f: number) => {
    passeio.mover(i, f);
    setFeito(Math.round(f * 100));
  };
  const doPonteiro = (e: PointerEvent<HTMLDivElement>) => {
    const [a, b] = passeio.trilho;
    levar(limitar((e.clientX / window.innerWidth - a) / (b - a || 1)));
  };

  return (
    <Trecho
      parada={id}
      altura={TELAS.mouse}
      toque={TELAS.toque}
      className="pointer-fine:cursor-ew-resize pointer-fine:touch-pan-y pointer-fine:select-none"
      onPointerDown={(e) => {
        if (soRola() || e.button !== 0 || (e.target as Element).closest("button, a, input")) return;
        pegou.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        doPonteiro(e);
      }}
      onPointerMove={(e) => pegou.current && doPonteiro(e)}
      onPointerUp={() => (pegou.current = false)}
      onPointerCancel={() => (pegou.current = false)}
    >
      <div data-bloco className="chao">
        <div className="max-w-[34rem] lg:max-w-[46rem]">
          <Titulo parada={id} letras={servico.curto.length}>
            {servico.curto}
          </Titulo>
          <p className="texto">{servico.desc}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 md:items-end">
          <label className="dica relative flex items-center gap-3 font-semibold pointer-coarse:absolute pointer-coarse:inset-x-4 pointer-coarse:top-0">
            <span className="pointer-coarse:sr-only">{DICAS[id]}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={feito}
              onChange={(e) => levar(Number(e.currentTarget.value) / 100)}
              className="regua"
            />
          </label>
          <NoPedido id={id} pedido={pedido} />
        </div>
      </div>
    </Trecho>
  );
}

function Recepcao({ pedido, passeio }: { pedido: PedidoEmMontagem; passeio: Passeio }) {
  const [cor, setCor] = useState(CORES[0]?.nome);
  return (
    <Trecho parada="recepcao" altura={1.7} className="palanque-lateral">
      <div
        data-bloco
        className="px-page flex h-full flex-col justify-end gap-[2.2svh] pb-[calc(var(--pista)+2.2svh)] md:justify-center md:pt-(--topo) lg:max-w-[52rem]"
      >
        <Titulo parada="recepcao" className="titulo-menor">
          O que vamos fazer nele?
        </Titulo>
        <ul className="grid justify-items-start">
          {SERVICOS.map((s) => (
            <li key={s.id}>
              <label className="escolha">
                <input
                  type="checkbox"
                  checked={pedido.servicos.some((p) => p.id === s.id)}
                  onChange={() => pedido.alternar(s.id)}
                  className="peer sr-only"
                />
                <span>{s.nome}</span>
              </label>
            </li>
          ))}
        </ul>
        <fieldset className="tem-3d flex flex-wrap items-center gap-x-2 gap-y-2 md:gap-x-3">
          <legend className="float-left mr-1 font-semibold">A cor do seu</legend>
          {CORES.map((c) => (
            <label key={c.nome} className="amostra" style={{ backgroundColor: c.cor }}>
              <input
                type="radio"
                name="cor"
                className="sr-only"
                checked={cor === c.nome}
                onChange={() => {
                  setCor(c.nome);
                  passeio.pintar(c.cor, c.metal);
                }}
              />
              <span className="sr-only">{c.nome}</span>
            </label>
          ))}
        </fieldset>
      </div>
    </Trecho>
  );
}

function Entrega({ pedido }: { pedido: PedidoEmMontagem }) {
  const { servicos, veiculo, dias, dia, link } = pedido;
  return (
    <Trecho parada="entrega" altura={1.5}>
      <div data-bloco className="chao">
        <div className="w-full min-w-0 md:max-lg:max-w-[52rem]">
          <Titulo parada="entrega" className="titulo-menor">
            Que dia você traz {veiculo === "moto" ? "a sua" : "o seu"}?
          </Titulo>
          <p className="texto" aria-live="polite">
            {servicos.length > 0
              ? servicos.map((s) => s.curto).join(", ")
              : "Nenhum serviço escolhido ainda. Dá para combinar no WhatsApp."}
          </p>
          <div
            role="radiogroup"
            aria-label="Dia"
            className="mt-4 grid max-w-[52rem] grid-cols-7 gap-1 md:gap-2"
          >
            {dias.map((d) => (
              <label key={d.id} className="dia">
                <input
                  type="radio"
                  name="dia"
                  checked={dia.id === d.id}
                  onChange={() => pedido.setDia(d.id)}
                  aria-label={`${d.nome}, ${d.data}, ${d.horas}`}
                  className="sr-only"
                />
                <b>{d.curto}</b>
                <span>{d.data}</span>
              </label>
            ))}
          </div>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-5 text-base">
            <span>Atendimento das {dia.horas}</span>
            <MapLink className="link-line">{ADDRESS.split(" - ")[0]}</MapLink>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3 md:flex-col md:items-end">
          <div role="radiogroup" aria-label="Veículo" className="flex gap-1">
            {(["carro", "moto"] as const).map((v) => (
              <label key={v} className="veiculo">
                <input
                  type="radio"
                  name="veiculo"
                  checked={veiculo === v}
                  onChange={() => pedido.setVeiculo(v)}
                  className="sr-only"
                />
                {v === "moto" ? "Moto" : "Carro"}
              </label>
            ))}
          </div>
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="botao whitespace-nowrap max-md:flex-1 max-md:px-3 max-md:text-lg"
          >
            Pedir no WhatsApp
          </a>
        </div>
      </div>
    </Trecho>
  );
}

/** Atalhos para os serviços e o botão de pedir horário, sempre à mão. */
function Pista({ parada, pedido }: { parada: Parada | undefined; pedido: PedidoEmMontagem }) {
  const trilho = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = trilho.current;
    const item = ul?.querySelector<HTMLElement>("[aria-current]");
    if (ul && item)
      ul.scrollTo({ left: item.offsetLeft - ul.clientWidth / 2 + item.offsetWidth / 2 });
  }, [parada]);
  const n = pedido.servicos.length;
  return (
    <nav aria-label="Serviços" className="pista">
      <ul ref={trilho}>
        {SERVICOS.map((s) => {
          const dentro = pedido.servicos.some((p) => p.id === s.id);
          return (
            <li key={s.id}>
              <a href={`#${s.id}`} aria-current={parada === s.id ? "step" : undefined}>
                {s.curto}
                {dentro && (
                  <svg viewBox="0 0 12 10" className="ml-1.5 w-3" role="img" aria-label="no pedido">
                    <path
                      d="M1 5l3.5 3.5L11 1.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                    />
                  </svg>
                )}
              </a>
            </li>
          );
        })}
      </ul>
      {parada !== "chegada" && parada !== "entrega" && (
        <a href="#entrega" className="pista-pedir">
          Pedir horário
          {n > 0 && (
            <span className="tabular-nums">, {n === 1 ? "1 serviço" : `${n} serviços`}</span>
          )}
        </a>
      )}
    </nav>
  );
}

/** A visita inteira: da rua ao carro pronto, com um serviço por parada. */
export function Visita({ pedido }: { pedido: PedidoEmMontagem }) {
  const raiz = useRef<HTMLDivElement>(null);
  const [passeio] = useState(criarPasseio);
  const [aoVivo, setAoVivo] = useState(false);
  const [parada, setParada] = useState<Parada | undefined>("chegada");
  useRolagem(raiz, passeio);

  useEffect(() => {
    const olho = new IntersectionObserver(
      (vistas) => {
        for (const v of vistas) {
          const id = v.target.id as Parada;
          if (v.isIntersecting) setParada(id);
        }
      },
      { rootMargin: "-50% 0px" },
    );
    raiz.current?.querySelectorAll("[data-parada]").forEach((el) => olho.observe(el));
    return () => olho.disconnect();
  }, []);

  const aoFicarPronto = useCallback(() => setAoVivo(true), []);

  return (
    <div ref={raiz} className="visita relative" data-aovivo={aoVivo || undefined}>
      <Palco passeio={passeio} aoFicarPronto={aoFicarPronto} lateral={parada === "recepcao"} />
      <Topo loja={pedido.loja} />
      <Trecho parada="chegada" altura={1.8}>
        <div data-bloco className="chao">
          <div className="max-w-[46rem]">
            <Titulo parada="chegada" nivel="h1">
              Pode entrar.
            </Titulo>
            <p className="texto max-w-[27em]">
              Lavagem e estética automotiva na Várzea, em Teresópolis. Traga o carro como ele
              estiver.
            </p>
          </div>
          <a href="#entrega" className="botao">
            Pedir horário
          </a>
        </div>
      </Trecho>
      <Recepcao pedido={pedido} passeio={passeio} />
      {PARADAS.slice(2, -1).map((id) => (
        <Servico key={id} id={id as ServicoId} pedido={pedido} passeio={passeio} />
      ))}
      <Entrega pedido={pedido} />
      <Pista parada={parada} pedido={pedido} />
    </div>
  );
}
