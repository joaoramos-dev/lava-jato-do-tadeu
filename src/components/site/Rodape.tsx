import { ADDRESS, HOURS, INSTAGRAM, PHONE_DISPLAY, WHATSAPP } from "./data";
import { MapLink } from "./MapLink";

/** A faixa vermelha da parede vira o fim da página: endereço, horário e contato. */
export function Rodape() {
  const [rua, resto] = [ADDRESS.split(" - ")[0], ADDRESS.split(" - ").slice(1).join(", ")];
  return (
    <footer className="rodape px-page relative z-10 bg-primary text-white">
      <h2 className="titulo">{rua}</h2>
      <div className="mt-8 grid gap-x-14 gap-y-8 text-xl font-medium md:grid-cols-[1.3fr_1fr_auto] md:items-end">
        <div>
          <p>{resto}</p>
          <MapLink className="botao botao-claro mt-5">Traçar rota</MapLink>
        </div>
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
