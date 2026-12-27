import { createFileRoute } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { BarraDoPedido } from "@/components/site/BarraDoPedido";
import {
  ADDRESS,
  HOURS,
  INSTAGRAM,
  MAPS,
  PHONE_DISPLAY,
  REVIEWS,
  SITE_URL,
  WHATSAPP,
} from "@/components/site/data";
import { Foto } from "@/components/site/Foto";
import { LavaCarro } from "@/components/site/LavaCarro";
import { MapLink } from "@/components/site/MapLink";
import { Marca } from "@/components/site/Marca";
import { Patio } from "@/components/site/Patio";
import { usePedido } from "@/hooks/use-pedido";

const TITULO = "Lava Jato do Tadeu: lavagem de carros e motos em Teresópolis";
const DESCRICAO =
  "Escolha o dia e o serviço e peça horário pelo WhatsApp. Lavagem, limpeza por dentro, motor e pintura na Várzea, em Teresópolis. Aberto todos os dias.";
const CARTAZ = `${SITE_URL}/compartilhar.png`;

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
      { property: "og:title", content: "Que dia você traz o carro?" },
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

function Topo({ loja }: { loja: { aberto: boolean; texto: string } }) {
  return (
    <header className="px-page flex items-center justify-between gap-4 py-2 text-[0.9375rem] font-semibold md:gap-8 md:py-3 md:text-[1.0625rem]">
      <a
        href="/"
        className="flex shrink-0 min-h-12 items-center gap-2.5 text-base leading-none font-extrabold md:text-[1.1875rem]"
      >
        <Marca className="w-10 shrink-0 md:w-12" />
        <span>
          Lava Jato <span className="max-sm:block">do Tadeu</span>
        </span>
      </a>
      <p className="ml-auto flex items-center gap-2 leading-tight max-md:max-w-[9em]">
        <span
          className={`size-2.5 shrink-0 rounded-full ${loja.aberto ? "bg-open" : "bg-muted-foreground"}`}
          aria-hidden="true"
        />
        {loja.texto}
      </p>
      <MapLink className="hidden min-h-12 items-center gap-2 hover:text-primary-strong md:flex">
        <MapPin className="size-[1.1em]" aria-hidden="true" />
        Av. Feliciano Sodré, 171
      </MapLink>
    </header>
  );
}

function Fotos() {
  return (
    <section aria-labelledby="fotos" className="pt-[clamp(4rem,9vw,8rem)]">
      <h2 id="fotos" className="px-page mb-8 text-[clamp(2.125rem,5vw,4.625rem)]">
        Já estacionaram aqui
      </h2>
      <div
        tabIndex={0}
        role="group"
        aria-label="Fotos de trabalhos, role para o lado"
        className="bg-asphalt-grain flex snap-x overflow-x-auto md:grid md:grid-cols-5 md:px-[clamp(1rem,4vw,4rem)]"
      >
        {(["porsche", "bmw", "haval", "triton", "yamaha"] as const).map((f) => (
          <div
            key={f}
            className="w-[72vw] shrink-0 snap-center border-l-6 border-white px-3.5 py-6 last:border-r-6 md:w-auto"
          >
            <Foto qual={f} className="h-[24rem] w-full rounded-lg md:h-[clamp(20rem,36vw,34rem)]" />
          </div>
        ))}
      </div>
    </section>
  );
}

function Avaliacoes() {
  const cantoria = REVIEWS.find((r) => r.name === "Sabrina Xavier");
  return (
    <section aria-label="Avaliações de clientes">
      {cantoria && (
        <blockquote className="px-page py-section bg-primary text-white">
          <p className="max-w-[24em] text-[clamp(1.6875rem,3.9vw,3.75rem)] leading-[1.14] font-extrabold tracking-[-0.02em] text-pretty">
            {cantoria.text}
          </p>
          <footer className="mt-5 text-xl font-semibold">{cantoria.name}, no Google</footer>
        </blockquote>
      )}
      <div className="px-page py-section">
        <h2 className="mb-8 text-[clamp(2.125rem,5vw,4.625rem)]">Quem lava aqui volta</h2>
        <div className="grid gap-x-14 gap-y-9 md:grid-cols-2 lg:grid-cols-4">
          {REVIEWS.filter((r) => r !== cantoria).map((r) => (
            <blockquote key={r.name}>
              <p>{r.text}</p>
              <footer className="mt-2 font-semibold text-primary-strong">
                {r.name}, no Google
              </footer>
            </blockquote>
          ))}
        </div>
        <p className="mt-8">
          <a href={MAPS} target="_blank" rel="noreferrer" className="link-line font-semibold">
            Ver a loja no Google Maps
          </a>
        </p>
      </div>
    </section>
  );
}

function Rodape() {
  return (
    <footer className="bg-asphalt-grain px-page py-section text-white">
      <h2 className="text-[clamp(3rem,10vw,9rem)]">Traz pra cá.</h2>
      <div className="mt-8 grid gap-x-14 gap-y-6 text-xl md:grid-cols-[2fr_1.4fr_auto]">
        <MapLink className="link-line justify-self-start">{ADDRESS}</MapLink>
        <p>
          Segunda a sábado, {HOURS.opens}h às {HOURS.closesWeekday}h<br />
          Domingo, {HOURS.opens}h às {HOURS.closesSunday}h
        </p>
        <p className="flex flex-col items-start">
          <a href={WHATSAPP()} target="_blank" rel="noreferrer" className="link-line">
            {PHONE_DISPLAY}
          </a>
          <a href={INSTAGRAM} target="_blank" rel="noreferrer" className="link-line">
            @lavajatodotadeu
          </a>
        </p>
      </div>
    </footer>
  );
}

function Index() {
  const pedido = usePedido(Route.useLoaderData().agora);
  return (
    <>
      <main>
        <Topo loja={pedido.loja} />
        <Patio pedido={pedido} />
        <LavaCarro pedido={pedido} />
        <Fotos />
        <Avaliacoes />
        <BarraDoPedido pedido={pedido} />
      </main>
      <Rodape />
    </>
  );
}
