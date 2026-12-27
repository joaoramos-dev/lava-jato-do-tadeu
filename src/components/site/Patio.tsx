import { motion, MotionConfig } from "motion/react";
import type { PedidoEmMontagem } from "@/hooks/use-pedido";
import type { Veiculo } from "@/lib/agenda";
import { Opcao } from "./Opcao";

function VistoDeCima({ veiculo }: { veiculo: Veiculo }) {
  if (veiculo === "moto")
    return (
      <svg viewBox="0 0 60 120" className="size-full" aria-hidden="true">
        <rect x="26" y="4" width="8" height="26" rx="4" fill="#16181c" />
        <rect x="25" y="88" width="10" height="28" rx="5" fill="#16181c" />
        <path
          d="M8 34c8-7 14-8 22-8s14 1 22 8"
          fill="none"
          stroke="#16181c"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M21 30c0-7 18-7 18 0l3 26c0 7-5 9-5 14H23c0-5-5-7-5-14z" fill="var(--primary)" />
        <rect x="22" y="66" width="16" height="34" rx="8" fill="#2c3038" />
        <circle cx="30" cy="25" r="4" fill="#fff" />
      </svg>
    );
  return (
    <svg viewBox="0 0 60 120" className="size-full" aria-hidden="true">
      <path d="M4 40h52v6H4z" fill="var(--primary-strong)" />
      <path
        d="M8 24C8 8 16 3 30 3s22 5 22 21v78c0 11-7 15-22 15S8 113 8 102z"
        fill="var(--primary)"
      />
      <path
        d="M13 42c4-6 30-6 34 0l-4 14H17zM17 94h26l3 9c-6 4-26 4-32 0zM12 48l3 11v30l-3 8zM48 48l-3 11v30l3 8z"
        fill="#20242b"
      />
      <path
        d="M17 12c3-4 6-5 9-5M43 12c-3-4-6-5-9-5"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M23 62h4v26h-4z" fill="#fff" opacity=".35" />
    </svg>
  );
}

/** Primeira tela: cada dia é uma vaga, e o veículo estaciona no dia escolhido. */
export function Patio({ pedido }: { pedido: PedidoEmMontagem }) {
  const { veiculo, servico, dia, dias, servicos } = pedido;
  return (
    <section aria-labelledby="agendar">
      <div className="px-page flex flex-wrap items-end justify-between gap-4 pt-2 pb-4 md:pt-[2.6vh] md:pb-6">
        <h1 id="agendar" className="text-[clamp(2.375rem,5.6vw,5.25rem)]">
          Que dia você traz {veiculo === "moto" ? "a moto" : "o carro"}?
        </h1>
        <div
          role="radiogroup"
          aria-label="Veículo"
          className="flex w-full rounded-lg bg-secondary p-1 md:w-auto"
        >
          <Opcao
            grupo="veiculo"
            marcada={veiculo === "carro"}
            aoMarcar={() => pedido.setVeiculo("carro")}
            className="flex-1"
          >
            Carro
          </Opcao>
          <Opcao
            grupo="veiculo"
            marcada={veiculo === "moto"}
            aoMarcar={() => pedido.setVeiculo("moto")}
            className="flex-1"
          >
            Moto
          </Opcao>
        </div>
      </div>

      <MotionConfig reducedMotion="user">
        <div
          role="radiogroup"
          aria-label="Dia"
          className="bg-asphalt-grain grid grid-cols-7 text-white md:px-[clamp(1rem,4vw,4rem)]"
        >
          {dias.map((d) => (
            <label
              key={d.id}
              className="relative flex cursor-pointer flex-col items-center gap-1 border-l-3 border-white pt-3 pb-3 transition-colors first:border-l-0 hover:bg-white/8 has-checked:bg-white/12 has-focus-visible:outline-3 has-focus-visible:-outline-offset-6 has-focus-visible:outline-white md:border-l-6 md:pt-4 md:first:border-l-6 md:last:border-r-6"
            >
              <input
                type="radio"
                name="dia"
                checked={dia.id === d.id}
                onChange={() => pedido.setDia(d.id)}
                aria-label={`${d.nome}, ${d.data}, ${d.horas}`}
                className="absolute inset-0 opacity-0"
              />
              <span className="flex flex-col items-center text-sm leading-tight tabular-nums md:text-[1.0625rem]">
                <b className="text-[clamp(1.0625rem,2.2vw,2rem)] font-extrabold">{d.curto}</b>
                {d.data}
              </span>
              <span className="flex h-[clamp(6rem,16vh,8.25rem)] w-full justify-center md:h-[clamp(7.5rem,27vh,15.5rem)]">
                {dia.id === d.id && (
                  <motion.span
                    layoutId="veiculo"
                    transition={{ type: "spring", stiffness: 170, damping: 23 }}
                    className="z-10 block aspect-1/2 h-full drop-shadow-[5px_9px_7px_oklch(0_0_0/0.4)]"
                  >
                    <VistoDeCima veiculo={veiculo} />
                  </motion.span>
                )}
              </span>
              <span className="w-min text-center text-sm leading-tight font-semibold md:w-auto md:text-base">
                {d.horas}
              </span>
            </label>
          ))}
        </div>
      </MotionConfig>

      <div className="px-page pt-6 pb-8 md:pt-[3.4vh]">
        <h2 className="mb-4 text-[clamp(1.5rem,2.4vw,2.125rem)]">Para fazer o quê?</h2>
        <div role="radiogroup" aria-label="Serviço" className="flex flex-wrap gap-2.5">
          {servicos.map((s) => (
            <Opcao
              key={s.id}
              grupo="servico"
              marcada={servico.id === s.id}
              aoMarcar={() => pedido.setServico(s.id)}
            >
              {s.nome}
            </Opcao>
          ))}
        </div>
        <p aria-live="polite" className="mt-4 min-h-[3em] max-w-[38em] sm:min-h-[1.5em]">
          {servico.desc}
        </p>
      </div>
    </section>
  );
}
