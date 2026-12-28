import { Component, lazy, type ReactNode, Suspense, useEffect, useState } from "react";
import type { Passeio } from "./passeio";

const Cena = lazy(() => import("./Cena"));

/** Se o 3D falhar, a visita segue com os quadros parados. */
class SeFalhar extends Component<{ children: ReactNode }> {
  override state = { falhou: false };
  static getDerivedStateFromError() {
    return { falhou: true };
  }
  override render() {
    return this.state.falhou ? null : this.props.children;
  }
}

function aguenta3d() {
  const rede = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (rede?.saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gl !== null;
}

/** A loja em 3D, atrás das paradas. Só começa a baixar depois que a primeira tela apareceu. */
export function Palco({
  lateral,
  passeio,
  aoFicarPronto,
}: {
  passeio: Passeio;
  aoFicarPronto: () => void;
  lateral: boolean;
}) {
  const [monta, setMonta] = useState(false);
  useEffect(() => {
    if (!aguenta3d()) return;
    const espera = window.setTimeout(() => setMonta(true), 60);
    return () => window.clearTimeout(espera);
  }, []);
  return (
    <div className="absolute inset-0" aria-hidden="true">
      <div className="sticky top-0 h-lvh w-full bg-background">
        {monta && (
          <SeFalhar>
            <Suspense fallback={null}>
              <Cena passeio={passeio} aoFicarPronto={aoFicarPronto} />
            </Suspense>
          </SeFalhar>
        )}
        <div className="cortina" />
        <div className="cortina cortina-lateral" data-acesa={lateral || undefined} />
      </div>
    </div>
  );
}
