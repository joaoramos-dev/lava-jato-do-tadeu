import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePedido } from "@/hooks/use-pedido";

const inicio = Date.parse("2026-12-28T16:59:30-03:00");
beforeEach(() => void vi.useFakeTimers({ now: inicio }));
afterEach(() => void vi.useRealTimers());

it("trocar para moto larga a limpeza por dentro", () => {
  const { result } = renderHook(() => usePedido(inicio));
  act(() => result.current.setServico("interior"));
  expect(result.current.servico.id).toBe("interior");
  act(() => result.current.setVeiculo("moto"));
  expect(result.current.servico.id).toBe("lavagem");
});

it("quando a loja fecha com a página aberta, o pedido passa para amanhã", () => {
  const { result } = renderHook(() => usePedido(inicio));
  expect(result.current.dia.nome).toBe("hoje");
  act(() => void vi.advanceTimersByTime(60_000));
  expect(result.current.loja.aberto).toBe(false);
  expect(result.current.dia.nome).toBe("amanhã");
});
