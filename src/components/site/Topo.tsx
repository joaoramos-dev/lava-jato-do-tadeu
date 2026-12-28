/** Letreiro fino por cima da visita: nome da loja e se está aberta agora. */
export function Topo({ loja }: { loja: { aberto: boolean; texto: string } }) {
  return (
    <header className="px-page pointer-events-none sticky top-0 z-30 -mb-(--topo) flex h-(--topo) items-center justify-between gap-4">
      <a
        href="/"
        className="pointer-events-auto flex min-h-11 items-center font-placa text-[1.0625rem] leading-none whitespace-nowrap md:text-[1.4375rem]"
      >
        Lava Jato do Tadeu
      </a>
      <p className="flex items-center gap-2 text-right text-[0.9375rem] leading-tight font-semibold max-sm:max-w-[8em] md:text-[1.0625rem]">
        <span
          className={`size-2.5 shrink-0 rounded-full ${loja.aberto ? "bg-open" : "bg-muted-foreground"}`}
          aria-hidden="true"
        />
        {loja.texto}
      </p>
    </header>
  );
}
