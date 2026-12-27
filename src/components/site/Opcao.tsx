import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Botão de rádio em forma de pílula. Usa o input nativo: setas do teclado e leitores de tela funcionam. */
export function Opcao({
  grupo,
  marcada,
  aoMarcar,
  children,
  className,
}: {
  grupo: string;
  marcada: boolean;
  aoMarcar: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("relative cursor-pointer", className)}>
      <input
        type="radio"
        name={grupo}
        checked={marcada}
        onChange={aoMarcar}
        className="peer pointer-events-none absolute inset-0 opacity-0"
      />
      <span className="grid min-h-12 place-items-center rounded-lg bg-secondary px-4 text-center font-semibold transition-colors hover:bg-accent peer-checked:bg-primary peer-checked:hover:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ring sm:px-5">
        {children}
      </span>
    </label>
  );
}
