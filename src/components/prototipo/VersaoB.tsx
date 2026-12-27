/* PROTÓTIPO B, "Pátio": cada dia da semana é uma vaga; o veículo estaciona no dia escolhido. */
import { useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { MapPin, MessageCircle } from "lucide-react";
import { ADDRESS, INSTAGRAM, PHONE_DISPLAY, WHATSAPP } from "@/components/site/data";
import { MapLink } from "@/components/site/MapLink";
import {
  avaliacao,
  linkPedido,
  proximosDias,
  servico,
  servicosPara,
  situacao,
  type Veiculo,
} from "./agenda";
import { Foto, Marca } from "./pecas";

function DeCima({ veiculo }: { veiculo: Veiculo }) {
  if (veiculo === "moto")
    return (
      <svg viewBox="0 0 60 120" aria-hidden="true">
        <rect x="26" y="4" width="8" height="26" rx="4" fill="#16181c" />
        <rect x="25" y="88" width="10" height="28" rx="5" fill="#16181c" />
        <path
          d="M8 34c8-7 14-8 22-8s14 1 22 8"
          fill="none"
          stroke="#16181c"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M21 30c0-7 18-7 18 0l3 26c0 7-5 9-5 14H23c0-5-5-7-5-14z" fill="#e0161f" />
        <rect x="22" y="66" width="16" height="34" rx="8" fill="#2c3038" />
        <circle cx="30" cy="25" r="4" fill="#fff" />
      </svg>
    );
  return (
    <svg viewBox="0 0 60 120" aria-hidden="true">
      <path d="M4 40h52v6H4z" fill="#a30d14" />
      <path d="M8 24C8 8 16 3 30 3s22 5 22 21v78c0 11-7 15-22 15S8 113 8 102z" fill="#e0161f" />
      <path d="M13 42c4-6 30-6 34 0l-4 14H17z" fill="#20242b" />
      <path d="M17 94h26l3 9c-6 4-26 4-32 0z" fill="#20242b" />
      <path d="M12 48l3 11v30l-3 8zM48 48l-3 11v30l3 8z" fill="#20242b" />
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

export function VersaoB() {
  const [agora] = useState(() => new Date());
  const dias = proximosDias(agora);
  const st = situacao(agora);
  const [veiculo, setVeiculo] = useState<Veiculo>("carro");
  const [sv, setSv] = useState("lavagem");
  const [dia, setDia] = useState(dias[0]!.id);
  const d = dias.find((x) => x.id === dia) ?? dias[0]!;
  const lista = servicosPara(veiculo);
  const troca = (v: Veiculo) => {
    setVeiculo(v);
    if (v === "moto" && servico(sv).soCarro) setSv("lavagem");
  };
  const href = linkPedido({ servico: sv, veiculo, dia: d });
  const vozes = ["Glaydson", "Anderson", "Sabrina", "Felipe", "Lucas"].map(avaliacao);

  return (
    <MotionConfig reducedMotion="user">
      <main className="vb">
        <header className="vb-topo">
          <a href="/prototipo?v=b">
            <Marca fundo="var(--verm)" />
            Lava Jato do Tadeu
          </a>
          <p className={st.aberto ? "on" : ""}>{st.texto}</p>
          <MapLink>
            <MapPin size={18} />
            Av. Feliciano Sodré, 171
          </MapLink>
        </header>

        <section className="vb-agenda">
          <div className="vb-titulo">
            <h1>Que dia você traz {veiculo === "moto" ? "a moto" : "o carro"}?</h1>
            <div role="radiogroup" aria-label="Veículo" className="vb-veic">
              {(["carro", "moto"] as const).map((v) => (
                <label key={v}>
                  <input
                    type="radio"
                    name="veic"
                    checked={veiculo === v}
                    onChange={() => troca(v)}
                  />
                  <span>{v === "carro" ? "Carro" : "Moto"}</span>
                </label>
              ))}
            </div>
          </div>

          <div role="radiogroup" aria-label="Dia" className="vb-patio">
            {dias.map((x) => (
              <label key={x.id} className="vb-vaga">
                <input
                  type="radio"
                  name="dia"
                  checked={d.id === x.id}
                  onChange={() => setDia(x.id)}
                  aria-label={`${x.nome}, ${x.data}, ${x.horas}`}
                />
                <span className="vb-dia">
                  <b>{x.curto}</b>
                  {x.data}
                </span>
                <span className="vb-box">
                  {d.id === x.id && (
                    <motion.span
                      layoutId="veiculo"
                      className="vb-carro"
                      transition={{ type: "spring", stiffness: 170, damping: 23 }}
                    >
                      <DeCima veiculo={veiculo} />
                    </motion.span>
                  )}
                </span>
                <span className="vb-hora">{x.horas}</span>
              </label>
            ))}
          </div>

          <div className="vb-serv">
            <h2>Para fazer o quê?</h2>
            <div role="radiogroup" aria-label="Serviço">
              {lista.map((s) => (
                <label key={s.id}>
                  <input
                    type="radio"
                    name="serv"
                    checked={sv === s.id}
                    onChange={() => setSv(s.id)}
                  />
                  <span>{s.nome}</span>
                </label>
              ))}
            </div>
            <p aria-live="polite">{servico(sv).desc}</p>
          </div>
        </section>

        <div className="vb-barra">
          <p>
            <b>{servico(sv).nome}</b>
            <span>
              {veiculo}, {d.nome}, {d.data}
            </span>
          </p>
          <a href={href} target="_blank" rel="noreferrer">
            <MessageCircle />
            Pedir horário<span>no WhatsApp</span>
          </a>
        </div>

        <section className="vb-fotos">
          <h2>Já estacionaram aqui</h2>
          <div>
            {(["porsche", "bmw", "haval", "triton", "yamaha"] as const).map((f) => (
              <Foto key={f} qual={f} />
            ))}
          </div>
        </section>

        <section className="vb-vozes">
          <h2>“Vou toda semana!”</h2>
          <div>
            {vozes.map((r) => (
              <blockquote key={r.name}>
                <p>{r.text}</p>
                <footer>{r.name}, no Google</footer>
              </blockquote>
            ))}
          </div>
        </section>

        <footer className="vb-fim">
          <div>
            <h2>Como chegar</h2>
            <MapLink className="vb-end">{ADDRESS}</MapLink>
          </div>
          <table>
            <tbody>
              <tr>
                <th scope="row">Segunda a sábado</th>
                <td>7h às 17h</td>
              </tr>
              <tr>
                <th scope="row">Domingo</th>
                <td>7h às 14h</td>
              </tr>
            </tbody>
          </table>
          <p>
            <a href={WHATSAPP()} target="_blank" rel="noreferrer">
              {PHONE_DISPLAY}
            </a>
            <a href={INSTAGRAM} target="_blank" rel="noreferrer">
              @lavajatodotadeu
            </a>
          </p>
        </footer>
      </main>
    </MotionConfig>
  );
}
