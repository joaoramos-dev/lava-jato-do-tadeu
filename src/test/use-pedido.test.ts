import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePedido } from "@/hooks/use-pedido";

const inicio = Date.parse("2026-12-28T16:59:30-03:00");
beforeEach(() => void vi.useFakeTimers({ now: inicio }));
afterEach(() => void vi.useRealTimers());

it("junta os serviços na ordem da visita, não na ordem do toque, e tira ao tocar de novo", () => {
  const { result } = renderHook(() => usePedido(inicio));
  const ids = () => result.current.servicos.map((s) => s.id);
  expect(ids()).toEqual([]);
  act(() => result.current.alternar("motor"));
  act(() => result.current.alternar("lavagem"));
  expect(ids()).toEqual(["lavagem", "motor"]);
  act(() => result.current.alternar("motor"));
  expect(ids()).toEqual(["lavagem"]);
});

it("moto não leva limpeza por dentro, e o carro a recebe de volta", () => {
  const { result } = renderHook(() => usePedido(inicio));
  act(() => result.current.alternar("interior"));
  act(() => result.current.setVeiculo("moto"));
  expect(result.current.servicos).toEqual([]);
  act(() => result.current.setVeiculo("carro"));
  expect(result.current.servicos.map((s) => s.id)).toEqual(["interior"]);
});

it("quando a loja fecha com a página aberta, o pedido passa para amanhã", () => {
  const { result } = renderHook(() => usePedido(inicio));
  expect(result.current.dia.nome).toBe("hoje");
  act(() => void vi.advanceTimersByTime(60_000));
  expect(result.current.loja.aberto).toBe(false);
  expect(result.current.dia.nome).toBe("amanhã");
});
