import { useEffect, useState } from "react";
import {
  linkDoPedido,
  proximosDias,
  servicosPara,
  SERVICOS,
  situacao,
  type Veiculo,
} from "@/lib/agenda";

/**
 * O pedido em montagem. Garante que a escolha é sempre válida: trocar para moto larga
 * a limpeza interna, e um dia que já passou volta para o primeiro disponível.
 * `inicial` vem do servidor para o primeiro desenho bater com o HTML recebido.
 */
export function usePedido(inicial: number) {
  const [agora, setAgora] = useState(inicial);
  const [veiculo, setVeiculo] = useState<Veiculo>("carro");
  const [servicoId, setServico] = useState(SERVICOS[0].id);
  const [diaId, setDia] = useState("");

  useEffect(() => {
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const dias = proximosDias(agora);
  const servicos = servicosPara(veiculo);
  const servico = servicos.find((s) => s.id === servicoId) ?? SERVICOS[0];
  const dia = dias.find((d) => d.id === diaId) ?? dias[0];

  return {
    veiculo,
    servico,
    dia,
    dias,
    servicos,
    loja: situacao(agora),
    link: linkDoPedido({ servico, veiculo, dia }),
    setVeiculo,
    setServico,
    setDia,
  };
}
export type PedidoEmMontagem = ReturnType<typeof usePedido>;
