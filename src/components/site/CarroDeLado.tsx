import type { Parte } from "@/lib/agenda";
import { cn } from "@/lib/utils";
import { CARROCERIA, RODAS } from "./carro-contorno";

export function CarroDeLado({ destaque }: { destaque?: Parte | undefined }) {
  const on = (p: Parte) =>
    cn(
      "transition-opacity duration-300",
      destaque && destaque !== "fora" && destaque !== p && "opacity-15",
    );
  return (
    <svg viewBox="0 0 1000 360" className="block h-auto w-full" aria-hidden="true">
      <ellipse cx="500" cy="340" rx="470" ry="12" fill="var(--sea)" opacity=".22" />
      <path
        d="M150 262a98 90 0 0 1 196 0v18H150zM718 262a98 90 0 0 1 196 0v18H718z"
        fill="#15181d"
      />
      <path d="M330 262h388v14H330z" fill="#15181d" />
      <g className={on("pintura")}>
        <path d={CARROCERIA} fill="var(--primary)" />
        <path
          d="M30 212c230-26 620-26 936 0l4 34c2 12-4 20-18 21l-52 3a84 84 0 0 0-168 0H332a84 84 0 0 0-168 0l-126-8c-10-4-14-14-13-28z"
          fill="var(--primary-strong)"
        />
        <path d="M60 172c210-34 560-36 812-10-250-12-560-8-812 10z" fill="#fff" opacity=".55" />
        <path d="M300 74c70-26 230-28 316-12-90-6-230-4-316 12z" fill="#fff" opacity=".5" />
      </g>
      <g className={on("dentro")}>
        <path d="M238 134c46-40 92-64 156-68h66v72z" fill="#143445" />
        <path d="M478 66h110c62 4 108 30 156 70l-266 2z" fill="#143445" />
        <path
          d="M300 130c30-28 60-46 94-52l-46 54zM520 74h34l-40 58h-28z"
          fill="#fff"
          opacity=".28"
        />
      </g>
      <g className={on("motor")}>
        <path d="M770 146c60 6 130 14 176 46-50-14-120-22-186-26z" fill="var(--primary)" />
        <path
          d="M762 138c70 10 140 20 176 48"
          fill="none"
          stroke="#8d0a11"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M908 176c22 4 38 12 46 28-20 2-38-4-52-16z" fill="#fff6d6" />
      </g>
      <g fill="none" stroke="#8d0a11" strokeWidth="3">
        <path d="M469 66v196M236 140c-6 40 4 70 30 82M744 138c10 40 4 84-18 122" />
      </g>
      <path d="M404 172h38M560 172h38" stroke="#8d0a11" strokeWidth="8" strokeLinecap="round" />
      <path d="M32 176c18-2 32 2 34 12s-10 18-37 18z" fill="#7d0910" />
      <g className={on("fora")}>
        {RODAS.map((x) => (
          <g key={x} transform={`translate(${x} 270)`}>
            <circle r="68" fill="#1a1d22" />
            <circle r="44" fill="#dfe6ea" />
            <circle r="36" fill="#59646c" />
            {[0, 72, 144, 216, 288].map((a) => (
              <path key={a} d="M-7-8-10-40H10L7-8z" fill="#eef3f5" transform={`rotate(${a})`} />
            ))}
            <circle r="11" fill="var(--primary)" />
          </g>
        ))}
      </g>
    </svg>
  );
}
