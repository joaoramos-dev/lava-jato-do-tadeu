import { useCallback, useEffect, useState } from "react";
import {
  linkDoPedido,
  proximosDias,
  type ServicoId,
  servicosPara,
  situacao,
  type Veiculo,
} from "@/lib/agenda";

/**
 * O pedido em montagem. Garante que a escolha é sempre válida: moto não leva limpeza
 * por dentro, e um dia que já passou volta para o primeiro disponível.
 * `inicial` vem do servidor para o primeiro desenho bater com o HTML recebido.
 */
export function usePedido(inicial: number) {
  const [agora, setAgora] = useState(inicial);
  const [veiculo, setVeiculo] = useState<Veiculo>("carro");
  const [escolhidos, setEscolhidos] = useState<ReadonlySet<ServicoId>>(new Set());
  const [diaId, setDia] = useState("");

  useEffect(() => {
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  /** põe o serviço no pedido ou tira */
  const alternar = useCallback(
    (id: ServicoId) =>
      setEscolhidos((antes) => {
        const depois = new Set(antes);
        if (!depois.delete(id)) depois.add(id);
        return depois;
      }),
    [],
  );

  const dias = proximosDias(agora);
  const servicos = servicosPara(veiculo).filter((s) => escolhidos.has(s.id));
  const dia = dias.find((d) => d.id === diaId) ?? dias[0];

  return {
    veiculo,
    /** os escolhidos, na ordem da visita */
    servicos,
    dia,
    dias,
    loja: situacao(agora),
    link: linkDoPedido({ servicos, veiculo, dia }),
    alternar,
    setVeiculo,
    setDia,
  };
}
export type PedidoEmMontagem = ReturnType<typeof usePedido>;
