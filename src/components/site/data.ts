import haval from "@/assets/haval.png.asset.json";
import porsche from "@/assets/porsche-macan.png.asset.json";
import triton from "@/assets/mitsubishi-triton.png.asset.json";
import bmw from "@/assets/bmw-serie3.png.asset.json";
import yamaha from "@/assets/yamaha-moto.png.asset.json";

export const PHONE_DISPLAY = "(21) 97323-3825";
export const WHATSAPP = (msg = "Olá! Gostaria de agendar um serviço no Lava Jato do Tadeu.") =>
  `https://wa.me/5521973233825?text=${encodeURIComponent(msg)}`;
export const INSTAGRAM = "https://instagram.com/lavajatodotadeu";
export const ADDRESS = "Av. Feliciano Sodré, 171 - Várzea, Teresópolis - RJ, 25963-083";
export const MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`;
export const APPLE_MAPS = `https://maps.apple.com/?q=${encodeURIComponent(`Lava Jato do Tadeu, ${ADDRESS}`)}`;
export const MAP_LINK = (platform = "") =>
  /iPhone|iPad|iPod|Mac/.test(platform) ? APPLE_MAPS : MAPS;
/** Horário da loja em horas cheias. Fonte única: textos, agenda e dados para o Google saem daqui. */
export const HOURS = { opens: 7, closesWeekday: 17, closesSunday: 14 };
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;
export const OPENING_HOURS = {
  weekdays: `${hh(HOURS.opens)} – ${hh(HOURS.closesWeekday)}`,
  sunday: `${hh(HOURS.opens)} – ${hh(HOURS.closesSunday)}`,
};
export const SITE_URL = "https://lava-jato-do-tadeu.vercel.app";

// Verbatim excerpts from the Google reviews supplied by the business. No invented ratings.
export const REVIEWS = [
  {
    name: "Anderson Andrade",
    text: "Excelente atendimento, limpeza impecável, os profissionais estão de parabéns, super recomendo.",
    guide: true,
  },
  {
    name: "Felipe Cordeiro",
    text: "Super indico o local para lavar o carro. Toda semana estou lá com o meu carango.",
    guide: true,
  },
  {
    name: "Glaydson Andrade",
    text: "Tenho uma segunda casa em Teresópolis, RJ, e sempre que venho, deixo minha Porsche no Lava Jato do Tadeu. O trabalho deles é impecável – cuidam do carro com um profissionalismo e atenção que são difíceis de encontrar.",
    guide: false,
  },
  {
    name: "Sabrina Xavier",
    text: "Sempre lavo meu carro com neste lava jato. Meninos educados, caprichosos, sabem lavar e cantar ao mesmo tempo, isso mostra alegria no que faz o capricho nós vemos. Recomendo!",
    guide: false,
  },
  {
    name: "Lucas Rodrigues",
    text: "Super rápido, com rapazes sempre educados. Vou toda semana!",
    guide: false,
  },
];

export const PHOTOS = {
  haval: haval.url,
  porsche: porsche.url,
  triton: triton.url,
  bmw: bmw.url,
  yamaha: yamaha.url,
};

export const PHOTO_NAMES: Record<keyof typeof PHOTOS, string> = {
  porsche: "Porsche Macan",
  bmw: "BMW Série 3",
  haval: "Haval",
  triton: "Mitsubishi Triton",
  yamaha: "Yamaha XJ6",
};
