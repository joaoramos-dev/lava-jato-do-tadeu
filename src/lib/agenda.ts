/**
 * Regras do pedido, sem interface: quando a loja está aberta, em que dias dá para
 * trazer o veículo e qual mensagem vai para o WhatsApp.
 */
import { HOURS, WHATSAPP } from "@/components/site/data";

export type Veiculo = "carro" | "moto";
export type Servico = {
  id: string;
  nome: string;
  /** nome curto, para a pista de atalhos e o resumo */
  curto: string;
  /** como entra na mensagem do WhatsApp */
  pedido: string;
  desc: string;
  soCarro?: true;
};

/** Na ordem em que o carro passa por eles na visita. */
export const SERVICOS = [
  {
    id: "lavagem",
    nome: "Lavagem detalhada",
    curto: "Lavagem",
    pedido: "uma lavagem",
    desc: "Lavagem minuciosa de cada detalhe, de carros a motos.",
  },
  {
    id: "descontaminacao",
    nome: "Descontaminação",
    curto: "Descontaminação",
    pedido: "uma descontaminação de pintura",
    desc: "Remove resíduos grudados e chuva ácida e prepara a superfície.",
  },
  {
    id: "polimento",
    nome: "Polimento",
    curto: "Polimento",
    pedido: "um polimento",
    desc: "Remove riscos superficiais e devolve brilho e profundidade à cor.",
  },
  {
    id: "cristalizacao",
    nome: "Cristalização",
    curto: "Cristalização",
    pedido: "uma cristalização",
    desc: "Protege a pintura, com efeito espelhado e acabamento uniforme.",
  },
  {
    id: "vitrificacao",
    nome: "Vitrificação",
    curto: "Vitrificação",
    pedido: "uma vitrificação",
    desc: "Camada de proteção que realça o brilho e facilita a limpeza do dia a dia.",
  },
  {
    id: "motor",
    nome: "Lavagem de motor",
    curto: "Motor",
    pedido: "uma lavagem de motor",
    desc: "Limpeza cuidadosa do cofre do motor com produtos adequados.",
  },
  {
    id: "interior",
    nome: "Limpeza por dentro",
    curto: "Por dentro",
    pedido: "uma limpeza por dentro",
    desc: "Bancos, carpetes, painel e forros limpos e renovados.",
    soCarro: true,
  },
] as const satisfies readonly Servico[];
export type ServicoId = (typeof SERVICOS)[number]["id"];

/** Moto não tem interior; o resto vale para os dois. */
export const servicosPara = (veiculo: Veiculo) =>
  SERVICOS.filter((s) => veiculo === "carro" || !("soCarro" in s));

export type Dia = {
  /** data em ISO, estável entre renderizações */
  id: string;
  /** "hoje", "amanhã" ou o dia da semana */
  nome: string;
  curto: string;
  data: string;
  horas: string;
  /** como o dia entra na mensagem: "na terça (29/12)" */
  frase: string;
};

const FUSO = "America/Sao_Paulo";
const UM_DIA = 86_400_000;
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;
const fechaAs = (diaDaSemana: number) =>
  diaDaSemana === 0 ? HOURS.closesSunday : HOURS.closesWeekday;

/** Data e hora de parede em Teresópolis, onde quer que o visitante esteja. */
function naLoja(agora: number) {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(agora);
  const v = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value);
  const meiaNoite = Date.UTC(v("year"), v("month") - 1, v("day"));
  return { meiaNoite, diaDaSemana: new Date(meiaNoite).getUTCDay(), hora: v("hour") };
}

export function situacao(agora: number): { aberto: boolean; texto: string } {
  const { diaDaSemana, hora } = naLoja(agora);
  const fecha = fechaAs(diaDaSemana);
  if (hora >= HOURS.opens && hora < fecha)
    return { aberto: true, texto: `Aberto agora, até as ${fecha}h` };
  return {
    aberto: false,
    texto: `Fechado agora, abre ${hora < HOURS.opens ? "hoje" : "amanhã"} às ${HOURS.opens}h`,
  };
}

/** Os próximos 7 dias em que dá para trazer o veículo. A loja abre todos os dias. */
export function proximosDias(agora: number): [Dia, ...Dia[]] {
  const { meiaNoite, diaDaSemana, hora } = naLoja(agora);
  const primeiro = hora >= fechaAs(diaDaSemana) ? 1 : 0;
  const dia = (distancia: number): Dia => {
    const d = new Date(meiaNoite + distancia * UM_DIA);
    const w = d.getUTCDay();
    const semana = SEMANA[w] ?? "";
    const iso = d.toISOString().slice(0, 10);
    const data = `${iso.slice(8)}/${iso.slice(5, 7)}`;
    const nome = distancia === 0 ? "hoje" : distancia === 1 ? "amanhã" : semana;
    const artigo = distancia < 2 ? "" : w === 0 || w === 6 ? "no " : "na ";
    return {
      id: iso,
      nome,
      data,
      curto: distancia === 0 ? "hoje" : semana.slice(0, 3),
      horas: `${HOURS.opens}h às ${fechaAs(w)}h`,
      frase: `${artigo}${nome} (${data})`,
    };
  };
  return [dia(primeiro), ...[1, 2, 3, 4, 5, 6].map((n) => dia(primeiro + n))];
}

export type Pedido = { servicos: readonly Servico[]; veiculo: Veiculo; dia: Dia };

const lista = new Intl.ListFormat("pt-BR", { type: "conjunction" });

export const mensagem = ({ servicos, veiculo, dia }: Pedido) =>
  `Olá! Quero agendar ${lista.format(servicos.map((s) => s.pedido)) || "um horário"} para ${veiculo === "moto" ? "a minha moto" : "o meu carro"} ${dia.frase}. Qual o valor e quais horários vocês têm?`;

export const linkDoPedido = (p: Pedido) => WHATSAPP(mensagem(p));
