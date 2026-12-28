import { describe, expect, it } from "vitest";
import {
  linkDoPedido,
  mensagem,
  proximosDias,
  SERVICOS,
  servicosPara,
  situacao,
} from "@/lib/agenda";

// Teresópolis está em UTC-3. 27/12/2026 é domingo.
const em = (iso: string) => Date.parse(`${iso}-03:00`);

describe("situação da loja", () => {
  it.each([
    ["2026-12-28T06:59:00", false, "Fechado agora, abre hoje às 7h"],
    ["2026-12-28T07:00:00", true, "Aberto agora, até as 17h"],
    ["2026-12-28T16:59:00", true, "Aberto agora, até as 17h"],
    ["2026-12-28T17:00:00", false, "Fechado agora, abre amanhã às 7h"],
    ["2026-12-27T13:59:00", true, "Aberto agora, até as 14h"],
    ["2026-12-27T14:00:00", false, "Fechado agora, abre amanhã às 7h"],
    ["2026-12-28T00:30:00", false, "Fechado agora, abre hoje às 7h"],
  ])("%s", (quando, aberto, texto) => {
    expect(situacao(em(quando))).toEqual({ aberto, texto });
  });
});

describe("próximos dias", () => {
  it("começa hoje enquanto a loja ainda atende e usa o horário de domingo", () => {
    const dias = proximosDias(em("2026-12-27T13:00:00"));
    expect(dias).toHaveLength(7);
    expect(dias[0]).toMatchObject({ nome: "hoje", data: "27/12", horas: "7h às 14h" });
  });
  it("não oferece hoje depois de fechar", () => {
    expect(proximosDias(em("2026-12-27T14:00:00"))[0]).toMatchObject({
      nome: "amanhã",
      curto: "seg",
      data: "28/12",
    });
  });
  it("vira o ano", () => {
    expect(
      proximosDias(em("2026-12-31T10:00:00"))
        .map((d) => d.data)
        .slice(0, 2),
    ).toEqual(["31/12", "01/01"]);
  });
});

describe("mensagem do WhatsApp", () => {
  const dias = proximosDias(em("2026-12-27T10:00:00"));
  it("leva serviço, veículo e dia", () => {
    const pedido = { servicos: [SERVICOS[0]], veiculo: "carro" as const, dia: dias[2]! };
    expect(mensagem(pedido)).toBe(
      "Olá! Quero agendar uma lavagem para o meu carro na terça (29/12). Qual o valor e quais horários vocês têm?",
    );
    expect(new URL(linkDoPedido(pedido)).searchParams.get("text")).toBe(mensagem(pedido));
  });
  it("junta vários serviços numa frase só e aceita pedido sem serviço", () => {
    const base = { veiculo: "carro" as const, dia: dias[2]! };
    expect(mensagem({ ...base, servicos: [SERVICOS[0], SERVICOS[2], SERVICOS[5]] })).toContain(
      "agendar uma lavagem, um polimento e uma lavagem de motor para o meu carro",
    );
    expect(mensagem({ ...base, servicos: [] })).toContain("agendar um horário para o meu carro");
  });
  it("usa o artigo certo no fim de semana e para moto", () => {
    expect(mensagem({ servicos: [SERVICOS[0]], veiculo: "moto", dia: dias[6]! })).toContain(
      "para a minha moto no sábado (02/01)",
    );
  });
  it("não oferece limpeza interna para moto", () => {
    expect(servicosPara("moto").map((s) => s.id)).not.toContain("interior");
  });
});
