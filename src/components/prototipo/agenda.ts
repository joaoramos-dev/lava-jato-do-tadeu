/* PROTÓTIPO DESCARTÁVEL. Regras do pedido, sem interface: horário da loja, dias e mensagem. */
import { REVIEWS, WHATSAPP } from "@/components/site/data";

export type Veiculo = "carro" | "moto";
export type Servico = {
  id: string;
  nome: string;
  artigo: string;
  desc: string;
  grupo: "lavar" | "fundo" | "pintura";
  soCarro?: boolean;
};

// Descrições vindas de SERVICES (data.ts), com nomes do dia a dia.
export const SERVICOS: Servico[] = [
  {
    id: "lavagem",
    nome: "Lavagem detalhada",
    artigo: "uma lavagem",
    desc: "Lavagem minuciosa de cada detalhe, de carros a motos.",
    grupo: "lavar",
  },
  {
    id: "interior",
    nome: "Limpeza por dentro",
    artigo: "uma limpeza por dentro",
    desc: "Bancos, carpetes, painel e forros limpos e renovados.",
    grupo: "fundo",
    soCarro: true,
  },
  {
    id: "motor",
    nome: "Lavagem de motor",
    artigo: "uma lavagem de motor",
    desc: "Limpeza cuidadosa do cofre do motor com produtos adequados.",
    grupo: "fundo",
  },
  {
    id: "polimento",
    nome: "Polimento",
    artigo: "um polimento",
    desc: "Remove riscos superficiais e devolve brilho e profundidade à cor.",
    grupo: "pintura",
  },
  {
    id: "cristalizacao",
    nome: "Cristalização",
    artigo: "uma cristalização",
    desc: "Protege a pintura, com efeito espelhado e acabamento uniforme.",
    grupo: "pintura",
  },
  {
    id: "vitrificacao",
    nome: "Vitrificação",
    artigo: "uma vitrificação",
    desc: "Camada de proteção que realça o brilho e facilita a limpeza do dia a dia.",
    grupo: "pintura",
  },
  {
    id: "descontaminacao",
    nome: "Descontaminação",
    artigo: "uma descontaminação de pintura",
    desc: "Remove resíduos grudados e chuva ácida e prepara a superfície.",
    grupo: "pintura",
  },
];
export const servico = (id: string) => SERVICOS.find((s) => s.id === id) ?? SERVICOS[0]!;
export const servicosPara = (v: Veiculo) => SERVICOS.filter((s) => v === "carro" || !s.soCarro);

const TZ = "America/Sao_Paulo";
const NOMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const fecha = (dow: number) => (dow === 0 ? 14 : 17);
const ABRE = 7;

function local(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hour12: false,
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  const dia = new Date(Date.UTC(Number(p["year"]), Number(p["month"]) - 1, Number(p["day"])));
  return { dia, dow: dia.getUTCDay(), hora: Number(p["hour"]) % 24 };
}

export function situacao(agora: Date) {
  const { dow, hora } = local(agora);
  if (hora >= ABRE && hora < fecha(dow))
    return { aberto: true, texto: `Aberto agora, até as ${fecha(dow)}h` };
  return {
    aberto: false,
    texto: hora < ABRE ? "Fechado agora, abre hoje às 7h" : "Fechado agora, abre amanhã às 7h",
  };
}

export type Dia = {
  id: string;
  nome: string;
  curto: string;
  data: string;
  horas: string;
  frase: string;
};

/** Próximos 7 dias em que dá para trazer o veículo. A loja abre todos os dias. */
export function proximosDias(agora: Date): Dia[] {
  const { dia, dow, hora } = local(agora);
  const pula = hora >= fecha(dow) ? 1 : 0;
  return Array.from({ length: 7 }, (_, i) => {
    const n = i + pula;
    const d = new Date(dia.getTime() + n * 86400000);
    const w = d.getUTCDay();
    const data = `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const nome = n === 0 ? "hoje" : n === 1 ? "amanhã" : NOMES[w]!;
    return {
      id: data,
      nome,
      curto: n === 0 ? "hoje" : NOMES[w]!.slice(0, 3),
      data,
      horas: `7h às ${fecha(w)}h`,
      frase: `${n < 2 ? nome : (w === 0 || w === 6 ? "no " : "na ") + nome} (${data})`,
    };
  });
}

export function pedido(p: { servico: string; veiculo: Veiculo; dia?: Dia }) {
  const quem = p.veiculo === "moto" ? "a minha moto" : "o meu carro";
  return `Olá! Quero agendar ${servico(p.servico).artigo} para ${quem}${p.dia ? ` ${p.dia.frase}` : ""}. Qual o valor e quais horários vocês têm?`;
}
export const linkPedido = (p: Parameters<typeof pedido>[0]) => WHATSAPP(pedido(p));

export const avaliacao = (nome: string) => REVIEWS.find((r) => r.name.startsWith(nome))!;
export const FOTOS_ALT = {
  porsche: "Porsche Macan",
  bmw: "BMW Série 3",
  haval: "Haval",
  triton: "Mitsubishi Triton",
  yamaha: "Yamaha XJ6",
} as const;
