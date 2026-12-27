import { MessageCircle } from "lucide-react";
import type { PedidoEmMontagem } from "@/hooks/use-pedido";

/** Resumo do pedido e o único botão principal da página. Acompanha a rolagem até o rodapé. */
export function BarraDoPedido({
  pedido: { servico, veiculo, dia, link },
}: {
  pedido: PedidoEmMontagem;
}) {
  return (
    <div className="px-page sticky bottom-0 z-20 flex items-center justify-between gap-4 bg-foreground py-2.5 text-white md:py-3">
      <p className="min-w-0 text-[0.9375rem] leading-tight md:text-lg" aria-live="polite">
        <b className="block text-[1.0625rem] font-extrabold md:mr-3 md:inline md:text-xl">
          {servico.nome}
        </b>
        {veiculo}, {dia.nome}, {dia.data}
      </p>
      <a
        href={link}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-13 shrink-0 items-center gap-2.5 rounded-lg bg-primary px-4 text-[1.0625rem] font-extrabold transition-colors hover:bg-primary-strong focus-visible:outline-white md:px-6 md:text-[1.1875rem]"
      >
        <MessageCircle className="size-[1.25em] shrink-0" aria-hidden="true" />
        <span>
          Pedir horário<span className="sr-only md:not-sr-only"> no WhatsApp</span>
        </span>
      </a>
    </div>
  );
}
