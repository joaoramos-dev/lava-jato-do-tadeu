import { createFileRoute } from "@tanstack/react-router";
import { Clientes } from "@/components/site/Clientes";
import { HOURS, INSTAGRAM, SITE_URL } from "@/components/site/data";
import { Rodape } from "@/components/site/Rodape";
import { Visita } from "@/components/site/visita/Visita";
import { usePedido } from "@/hooks/use-pedido";

const TITULO = "Lava Jato do Tadeu: lavagem de carros e motos em Teresópolis";
const DESCRICAO =
  "Entre com o carro, veja cada serviço funcionando e peça horário pelo WhatsApp. Lavagem, polimento, vitrificação, motor e limpeza por dentro na Várzea, em Teresópolis.";
const CARTAZ = `${SITE_URL}/compartilhar.jpg`;

const hora = (h: number) => `${String(h).padStart(2, "0")}:00`;
const NEGOCIO = {
  "@context": "https://schema.org",
  "@type": "AutoWash",
  name: "Lava Jato do Tadeu",
  url: SITE_URL,
  image: CARTAZ,
  telephone: "+5521973233825",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Av. Feliciano Sodré, 171, Várzea",
    addressLocality: "Teresópolis",
    addressRegion: "RJ",
    postalCode: "25963-083",
    addressCountry: "BR",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: hora(HOURS.opens),
      closes: hora(HOURS.closesWeekday),
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Sunday",
      opens: hora(HOURS.opens),
      closes: hora(HOURS.closesSunday),
    },
  ],
  sameAs: [INSTAGRAM],
};

export const Route = createFileRoute("/")({
  loader: () => ({ agora: Date.now() }),
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRICAO },
      { property: "og:title", content: "Pode entrar. Lava Jato do Tadeu, em Teresópolis" },
      { property: "og:description", content: DESCRICAO },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE_URL },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:image", content: CARTAZ },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: CARTAZ },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(NEGOCIO) }],
  }),
  component: Index,
});

function Index() {
  const pedido = usePedido(Route.useLoaderData().agora);
  return (
    <>
      <main>
        <Visita pedido={pedido} />
        <Clientes />
      </main>
      <Rodape />
    </>
  );
}
