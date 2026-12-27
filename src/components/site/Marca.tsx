/** Símbolo da loja redesenhado em vetor a partir de public/favicon.png. Trocar quando houver o arquivo original. */
export function Marca({ className }: { className?: string }) {
  return (
    <svg viewBox="4 11 52 40" className={className} aria-hidden="true">
      <rect x="5" y="12.3" width="50" height="17.6" rx="2.6" fill="var(--primary)" />
      <rect x="5" y="32.6" width="50" height="17.4" rx="2.6" fill="var(--primary)" />
      <g fill="none" stroke="#fff" strokeLinejoin="round">
        <path d="M12.6 30 20 20.2h20l7.4 9.8" strokeWidth="3.7" />
        <path d="M9.6 27l1.6-1.1h3M50.4 27l-1.6-1.1h-3" strokeWidth="2" strokeLinecap="round" />
      </g>
      <path
        d="M18.6 36.4 11 50h3.6l6.2-12.8zM25.4 36.4 22.2 50h3.8l1.6-13.2zM34.6 36.4 37.8 50H34l-1.6-13.2zM41.4 36.4 49 50h-3.6l-6.2-12.8z"
        fill="#fff"
      />
    </svg>
  );
}
