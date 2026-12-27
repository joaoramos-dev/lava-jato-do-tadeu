/* PROTÓTIPO C, "Passe o dedo": a visita começa lavando um carro empoeirado; o carro é o menu de serviços. */
import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { ADDRESS, INSTAGRAM, PHONE_DISPLAY, WHATSAPP } from "@/components/site/data";
import { MapLink } from "@/components/site/MapLink";
import { avaliacao, linkPedido, proximosDias, SERVICOS, situacao } from "./agenda";
import { Foto, Marca } from "./pecas";

const CORPO =
  "M38 262c-10-4-14-14-13-28l5-46c2-16 10-25 28-29l150-27C262 82 316 52 392 46c86-6 178-4 236 8 56 12 104 44 150 82l96 16c50 9 80 26 88 60l8 34c2 12-4 20-18 21l-52 3a84 84 0 0 0-168 0H332a84 84 0 0 0-168 0z";
const RODAS = [248, 816];

function Carro({ parte }: { parte?: string }) {
  const on = (p: string) => (!parte || parte === "lavagem" ? "" : parte === p ? "vc-on" : "vc-off");
  return (
    <svg viewBox="0 0 1000 360" className="vc-svg" aria-hidden="true">
      <ellipse cx="500" cy="340" rx="470" ry="12" fill="#0b3a55" opacity=".22" />
      <path
        d="M150 262a98 90 0 0 1 196 0v18H150zM718 262a98 90 0 0 1 196 0v18H718z"
        fill="#15181d"
      />
      <path d="M330 262h388v14H330z" fill="#15181d" />
      <g className={on("pintura")}>
        <path d={CORPO} fill="#e0161f" />
        <path
          d="M30 212c230-26 620-26 936 0l4 34c2 12-4 20-18 21l-52 3a84 84 0 0 0-168 0H332a84 84 0 0 0-168 0l-126-8c-10-4-14-14-13-28z"
          fill="#b80e16"
        />
        <path d="M60 172c210-34 560-36 812-10-250-12-560-8-812 10z" fill="#fff" opacity=".55" />
        <path d="M300 74c70-26 230-28 316-12-90-6-230-4-316 12z" fill="#fff" opacity=".5" />
      </g>
      <g className={on("interior")}>
        <path d="M238 134c46-40 92-64 156-68h66v72z" fill="#143445" />
        <path d="M478 66h110c62 4 108 30 156 70l-266 2z" fill="#143445" />
        <path
          d="M300 130c30-28 60-46 94-52l-46 54zM520 74h34l-40 58h-28z"
          fill="#fff"
          opacity=".28"
        />
      </g>
      <g className={on("motor")}>
        <path d="M770 146c60 6 130 14 176 46-50-14-120-22-186-26z" fill="#e0161f" />
        <path
          d="M762 138c70 10 140 20 176 48"
          fill="none"
          stroke="#8d0a11"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M908 176c22 4 38 12 46 28-20 2-38-4-52-16z" fill="#fff6d6" />
      </g>
      <g fill="none" stroke="#8d0a11" strokeWidth="3">
        <path d="M469 66v196M236 140c-6 40 4 70 30 82M744 138c10 40 4 84-18 122" />
      </g>
      <path d="M404 172h38M560 172h38" stroke="#8d0a11" strokeWidth="8" strokeLinecap="round" />
      <path d="M32 176c18-2 32 2 34 12s-10 18-37 18z" fill="#7d0910" />
      <g className={on("lavagem")}>
        {RODAS.map((x) => (
          <g key={x} transform={`translate(${x} 270)`}>
            <circle r="68" fill="#1a1d22" />
            <circle r="44" fill="#dfe6ea" />
            <circle r="36" fill="#59646c" />
            {[0, 72, 144, 216, 288].map((a) => (
              <path key={a} d="M-7-8-10-40H10L7-8z" fill="#eef3f5" transform={`rotate(${a})`} />
            ))}
            <circle r="11" fill="#e0161f" />
          </g>
        ))}
      </g>
    </svg>
  );
}

function Lavar({ aoLimpar }: { aoLimpar: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const ult = useRef<{ x: number; y: number } | null>(null);
  const raf = useRef(0);
  const [pct, setPct] = useState(0);

  const passar = useCallback((x: number, y: number, r = 46) => {
    const g = cv.current?.getContext("2d");
    if (!g) return;
    g.globalCompositeOperation = "destination-out";
    g.lineCap = "round";
    g.lineWidth = r * 2;
    g.beginPath();
    const u = ult.current ?? { x, y };
    g.moveTo(u.x, u.y);
    g.lineTo(x + 0.1, y);
    g.stroke();
    ult.current = { x, y };
  }, []);

  const medir = useCallback(() => {
    const c = cv.current,
      g = c?.getContext("2d");
    if (!c || !g) return;
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let cheio = 0;
    for (let i = 3; i < px.length; i += 4 * 97) if (px[i]! > 40) cheio++;
    const total = Number(c.dataset["total"]);
    const p = Math.min(100, Math.round(100 * (1 - cheio / total)));
    setPct(p > 88 ? 100 : p);
    if (p > 88) {
      g.clearRect(0, 0, c.width, c.height);
      aoLimpar();
    }
  }, [aoLimpar]);

  const faixa = useCallback(
    (y0: number, y1: number, ms: number) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        for (let x = -40; x <= 1040; x += 20) passar(x, y0 + ((x + 40) / 1080) * (y1 - y0), 60);
        ult.current = null;
        medir();
        return;
      }
      const t0 = performance.now();
      const f = (t: number) => {
        const k = Math.min(1, (t - t0) / ms),
          e = 1 - Math.pow(1 - k, 4);
        passar(-40 + e * 1080, y0 + e * (y1 - y0), 60);
        if (k < 1) raf.current = requestAnimationFrame(f);
        else {
          ult.current = null;
          medir();
        }
      };
      cancelAnimationFrame(raf.current);
      ult.current = null;
      raf.current = requestAnimationFrame(f);
    },
    [passar, medir],
  );

  useEffect(() => {
    const c = cv.current,
      g = c?.getContext("2d", { willReadFrequently: true });
    if (!c || !g) return;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, c.width, c.height);
    g.save();
    const p = new Path2D(CORPO);
    RODAS.forEach((x) => p.arc(x, 270, 68, 0, 7));
    g.clip(p);
    g.fillStyle = "rgba(176,150,112,.86)";
    g.fillRect(0, 0, 1000, 360);
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * 1000,
        y = Math.random() * 360,
        s = Math.random();
      g.fillStyle = s > 0.5 ? "rgba(120,96,64,.28)" : "rgba(214,194,160,.3)";
      g.beginPath();
      g.arc(x, y, 1 + s * 5 * (0.4 + y / 360), 0, 7);
      g.fill();
    }
    g.fillStyle = "rgba(92,70,44,.5)";
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * 1000;
      g.beginPath();
      g.ellipse(
        x,
        262 - Math.random() * 50,
        5 + Math.random() * 20,
        4 + Math.random() * 9,
        0,
        0,
        7,
      );
      g.fill();
    }
    g.restore();
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < px.length; i += 4 * 97) if (px[i]! > 40) n++;
    c.dataset["total"] = String(n);
    const t = setTimeout(() => faixa(120, 150, 1300), 700);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf.current);
    };
  }, [faixa]);

  const pos = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect();
    return [
      ((e.clientX - r.left) / r.width) * 1000,
      ((e.clientY - r.top) / r.height) * 360,
    ] as const;
  };
  const tudo = () => {
    [70, 150, 225, 300].forEach((y, i) => setTimeout(() => faixa(y, y + 12, 420), i * 440));
  };

  return (
    <div className="vc-lavar">
      <Carro />
      <canvas
        ref={cv}
        width={1000}
        height={360}
        aria-hidden="true"
        onPointerDown={(e) => {
          cancelAnimationFrame(raf.current);
          e.currentTarget.setPointerCapture(e.pointerId);
          ult.current = null;
          passar(...pos(e));
        }}
        onPointerMove={(e) => {
          if (e.buttons || e.pointerType === "touch") passar(...pos(e));
        }}
        onPointerUp={() => {
          ult.current = null;
          medir();
        }}
        onPointerCancel={() => {
          ult.current = null;
          medir();
        }}
      />
      <p className="vc-medidor" aria-live="polite">
        {pct === 100 ? (
          "Limpo. Agora o seu."
        ) : (
          <>
            <span>{pct}% limpo</span>
            <button onClick={tudo}>Lavar tudo de uma vez</button>
          </>
        )}
      </p>
    </div>
  );
}

const PARTES = [
  { id: "lavagem", nome: "Por fora", ids: ["lavagem"] },
  { id: "interior", nome: "Por dentro", ids: ["interior"] },
  { id: "motor", nome: "Motor", ids: ["motor"] },
  {
    id: "pintura",
    nome: "Pintura",
    ids: ["polimento", "cristalizacao", "vitrificacao", "descontaminacao"],
  },
];

export function VersaoC() {
  const [agora] = useState(() => new Date());
  const dias = proximosDias(agora);
  const st = situacao(agora);
  const [limpo, setLimpo] = useState(false);
  const [parte, setParte] = useState("lavagem");
  const [dia, setDia] = useState(dias[0]!.id);
  const d = dias.find((x) => x.id === dia) ?? dias[0]!;
  const p = PARTES.find((x) => x.id === parte)!;
  const aoLimpar = useCallback(() => setLimpo(true), []);
  const s = avaliacao("Sabrina"),
    g = avaliacao("Glaydson");

  return (
    <main className="vc">
      <section className="vc-hero">
        <header>
          <a href="/prototipo?v=c">
            <Marca fundo="var(--verm)" />
            Lava Jato do Tadeu
          </a>
          <p>{st.texto}</p>
        </header>
        <div className="vc-txt">
          <h1>
            Passe o dedo.
            <br />O resto é com a gente.
          </h1>
          <div>
            <p>Lava jato na Várzea, em Teresópolis. Carros e motos, todos os dias.</p>
            <a
              className={`vc-botao ${limpo ? "vc-pronto" : ""}`}
              href={linkPedido({ servico: "lavagem", veiculo: "carro" })}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle />
              {limpo ? "Quero o meu assim" : "Agendar no WhatsApp"}
            </a>
          </div>
        </div>
        <Lavar aoLimpar={aoLimpar} />
      </section>

      <section className="vc-partes">
        <h2>Onde está sujo?</h2>
        <div className="vc-mapa">
          <div className="vc-fig">
            <Carro parte={parte} />
          </div>
          <div className="vc-abas" role="radiogroup" aria-label="Parte do carro">
            {PARTES.map((x) => (
              <label key={x.id}>
                <input
                  type="radio"
                  name="parte"
                  checked={x.id === parte}
                  onChange={() => setParte(x.id)}
                />
                <span>{x.nome}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="vc-det">
          <label className="vc-quando">
            Quando?
            <select value={d.id} onChange={(e) => setDia(e.target.value)}>
              {dias.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nome}, {x.data}
                </option>
              ))}
            </select>
          </label>
          <ul aria-live="polite">
            {p.ids.map((id) => {
              const sv = SERVICOS.find((x) => x.id === id)!;
              return (
                <li key={id}>
                  <div>
                    <h3>{sv.nome}</h3>
                    <p>{sv.desc}</p>
                  </div>
                  <a
                    href={linkPedido({ servico: id, veiculo: "carro", dia: d })}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Pedir horário
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="vc-moto">
            É moto?{" "}
            <a
              href={linkPedido({ servico: "lavagem", veiculo: "moto", dia: d })}
              target="_blank"
              rel="noreferrer"
            >
              A gente lava também.
            </a>
          </p>
        </div>
      </section>

      <section className="vc-gente">
        <blockquote>
          <p>{s.text}</p>
          <footer>{s.name}, no Google</footer>
        </blockquote>
      </section>

      <section className="vc-fotos" aria-label="Trabalhos realizados">
        <Foto qual="haval" />
        <Foto qual="porsche" />
        <Foto qual="bmw" />
        <Foto qual="yamaha" />
        <Foto qual="triton" />
      </section>

      <section className="vc-gente vc-dois">
        <blockquote>
          <p>{g.text}</p>
          <footer>{g.name}, no Google</footer>
        </blockquote>
        <div>
          {["Lucas", "Felipe", "Anderson"].map(avaliacao).map((r) => (
            <blockquote key={r.name}>
              <p>{r.text}</p>
              <footer>{r.name}, no Google</footer>
            </blockquote>
          ))}
        </div>
      </section>

      <footer className="vc-fim">
        <h2>Traz pra cá.</h2>
        <div>
          <p>
            <MapLink>{ADDRESS}</MapLink>
          </p>
          <p>
            Segunda a sábado, 7h às 17h
            <br />
            Domingo, 7h às 14h
          </p>
          <p>
            <a href={WHATSAPP()} target="_blank" rel="noreferrer">
              {PHONE_DISPLAY}
            </a>
            <br />
            <a href={INSTAGRAM} target="_blank" rel="noreferrer">
              @lavajatodotadeu
            </a>
          </p>
        </div>
      </footer>
    </main>
  );
}
