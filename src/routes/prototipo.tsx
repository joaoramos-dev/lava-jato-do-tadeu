/*
 * PROTÓTIPO DESCARTÁVEL, não levar para a main.
 * Pergunta: que cara tem o novo site? Três versões em /prototipo?v=a|b|c.
 */
import { createFileRoute } from "@tanstack/react-router";
import css from "@/components/prototipo/prototipo.css?url";
import { Trocador, VERSOES, type Versao } from "@/components/prototipo/pecas";
import { VersaoA } from "@/components/prototipo/VersaoA";
import { VersaoB } from "@/components/prototipo/VersaoB";
import { VersaoC } from "@/components/prototipo/VersaoC";

export const Route = createFileRoute("/prototipo")({
  validateSearch: (s: Record<string, unknown>): { v?: Versao } => ({
    v: typeof s["v"] === "string" && s["v"] in VERSOES ? (s["v"] as Versao) : "a",
  }),
  head: () => ({
    meta: [
      { title: "Protótipo: novo site do Lava Jato do Tadeu" },
      { name: "robots", content: "noindex" },
    ],
    links: [
      { rel: "stylesheet", href: css },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bowlby+One&family=Figtree:wght@400;600;700&family=Gabarito:wght@400;600;800&family=Rubik:wght@400;500;700;900&display=swap",
      },
    ],
  }),
  component: Prototipo,
});

function Prototipo() {
  const { v = "a" } = Route.useSearch();
  return (
    <>
      <Trocador atual={v} />
      {v === "a" && <VersaoA />}
      {v === "b" && <VersaoB />}
      {v === "c" && <VersaoC />}
    </>
  );
}
