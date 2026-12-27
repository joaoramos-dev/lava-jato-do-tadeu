/* PROTÓTIPO A, "Fachada": a primeira tela é a logo ampliada e o título é o próprio pedido. */
import { useState } from "react";
import { ChevronDown, MessageCircle } from "lucide-react";
import { ADDRESS, INSTAGRAM, PHONE_DISPLAY, WHATSAPP } from "@/components/site/data";
import { MapLink } from "@/components/site/MapLink";
import {
  avaliacao,
  linkPedido,
  proximosDias,
  SERVICOS,
  servico,
  servicosPara,
  situacao,
  type Servico,
  type Veiculo,
} from "./agenda";
import { Foto, Marca } from "./pecas";

function Placa({
  rotulo,
  valor,
  onChange,
  opcoes,
}: {
  rotulo: string;
  valor: string;
  onChange: (v: string) => void;
  opcoes: [string, string][];
}) {
  return (
    <span
      className={`va-placa ${opcoes.some((o) => o[0] === valor && /\S{14,}/.test(o[1])) ? "va-longa" : ""}`}
    >
      <span aria-hidden="true">
        {opcoes.find((o) => o[0] === valor)?.[1]}
        <ChevronDown strokeWidth={3.5} />
      </span>
      <select aria-label={rotulo} value={valor} onChange={(e) => onChange(e.target.value)}>
        {opcoes.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </span>
  );
}

const GRUPOS: { g: Servico["grupo"]; titulo: string }[] = [
  { g: "lavar", titulo: "Para toda semana" },
  { g: "fundo", titulo: "Para limpar a fundo" },
  { g: "pintura", titulo: "Para cuidar da pintura" },
];

export function VersaoA() {
  const [agora] = useState(() => new Date());
  const dias = proximosDias(agora);
  const st = situacao(agora);
  const [veiculo, setVeiculo] = useState<Veiculo>("carro");
  const [sv, setSv] = useState("lavagem");
  const [dia, setDia] = useState(dias[0]!.id);
  const d = dias.find((x) => x.id === dia) ?? dias[0]!;
  const trocaVeiculo = (v: string) => {
    setVeiculo(v as Veiculo);
    if (v === "moto" && servico(sv).soCarro) setSv("lavagem");
  };
  const sabrina = avaliacao("Sabrina");
  const outras = ["Glaydson", "Lucas", "Felipe", "Anderson"].map(avaliacao);

  return (
    <main className="va">
      <section className="va-fachada">
        <div className="va-cima">
          <header>
            <a href="/prototipo?v=a" className="va-nome">
              <Marca fundo="#fff" linha="var(--verm)" />
              Lava Jato do Tadeu
            </a>
            <p>{st.texto}</p>
          </header>
          <h1>
            Quero{" "}
            <Placa
              rotulo="Serviço"
              valor={sv}
              onChange={setSv}
              opcoes={servicosPara(veiculo).map((s) => [s.id, s.artigo.replace(" de pintura", "")])}
            />{" "}
            para{" "}
            <Placa
              rotulo="Veículo"
              valor={veiculo}
              onChange={trocaVeiculo}
              opcoes={[
                ["carro", "meu carro"],
                ["moto", "minha moto"],
              ]}
            />{" "}
            <Placa
              rotulo="Dia"
              valor={d.id}
              onChange={setDia}
              opcoes={dias.map((x) => [x.id, x.nome])}
            />
          </h1>
          <div className="va-acao">
            <a
              className="va-botao"
              href={linkPedido({ servico: sv, veiculo, dia: d })}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle />
              Pedir horário no WhatsApp
            </a>
            <p>A mensagem já vai escrita. O Tadeu responde com valor e horário.</p>
          </div>
        </div>
        <div className="va-pista">
          <svg viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M398 44 270 240h44L420 44zM462 44 432 240h40L484 44zM516 44 528 240h40L538 44zM580 44 686 240h44L602 44z"
              fill="#fff"
            />
          </svg>
        </div>
        <div className="va-poeira" aria-hidden="true" />
      </section>

      <section className="va-quadro">
        <h2>O que a gente faz</h2>
        {GRUPOS.map(({ g, titulo }) => (
          <div key={g} className={`va-grupo va-${g}`}>
            <h3>{titulo}</h3>
            <ul>
              {SERVICOS.filter((s) => s.grupo === g).map((s) => (
                <li key={s.id}>
                  <a href={linkPedido({ servico: s.id, veiculo })} target="_blank" rel="noreferrer">
                    <strong>{s.nome}</strong>
                    <span>{s.desc}</span>
                    <em>Consultar valor</em>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="va-canto">
        <blockquote>
          <p>“…sabem lavar e cantar ao mesmo tempo…”</p>
          <footer>
            <b>{sabrina.name}</b>, no Google: “{sabrina.text}”
          </footer>
        </blockquote>
      </section>

      <section className="va-fotos">
        <h2>Passaram por aqui</h2>
        <div>
          <Foto qual="porsche" />
          <Foto qual="triton" />
          <Foto qual="yamaha" />
          <Foto qual="bmw" />
          <Foto qual="haval" />
        </div>
      </section>

      <section className="va-vozes">
        <h2>Quem lava aqui volta</h2>
        <div>
          {outras.map((r) => (
            <blockquote key={r.name}>
              <p>{r.text}</p>
              <footer>{r.name}, no Google</footer>
            </blockquote>
          ))}
        </div>
      </section>

      <footer className="va-chegar">
        <h2>Várzea, Teresópolis. Aberto todos os dias.</h2>
        <dl>
          <div>
            <dt>Endereço</dt>
            <dd>
              <MapLink>{ADDRESS}</MapLink>
            </dd>
          </div>
          <div>
            <dt>Segunda a sábado</dt>
            <dd>7h às 17h</dd>
          </div>
          <div>
            <dt>Domingo</dt>
            <dd>7h às 14h</dd>
          </div>
          <div>
            <dt>Fale com a gente</dt>
            <dd>
              <a href={WHATSAPP()} target="_blank" rel="noreferrer">
                {PHONE_DISPLAY}
              </a>
              <br />
              <a href={INSTAGRAM} target="_blank" rel="noreferrer">
                @lavajatodotadeu
              </a>
            </dd>
          </div>
        </dl>
      </footer>
    </main>
  );
}
