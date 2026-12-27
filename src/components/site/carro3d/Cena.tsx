import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import {
  BufferAttribute,
  type BufferGeometry,
  DoubleSide,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  type PerspectiveCamera,
  Raycaster,
  Vector2,
  Vector3,
} from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import carroUrl from "@/assets/carro.glb?url";
import type { Parte } from "@/lib/agenda";
import { criarMaterial, criarReflexo, criarSombra, DOBRADICA, PEGA_POEIRA } from "./materiais";
import {
  areaPorVertice,
  type Casca,
  enxaguarAte,
  esfregar,
  porcentagem,
  type Ponto,
} from "./sujeira";

/** De onde se olha: giro em volta do carro, altura, distância e para onde se aponta. */
type Pose = { giro: number; altura: number; longe: number; x: number; y: number; z: number };

const GRAU = Math.PI / 180;
const PROPORCAO = 16 / 9; // a mesma das imagens em public/carro-*.webp
const RAIO = 0.36;
const LIMPO = 82; // acima disso a água termina o serviço

/** A rolagem dá a volta no carro, da frente à traseira. */
const daRolagem = (p: number): Pose => ({
  giro: (-40 - 108 * p) * GRAU,
  altura: (11 + 5 * Math.sin(p * Math.PI)) * GRAU,
  longe: 6,
  x: 0,
  y: 0.7,
  z: 0,
});
const DA_PARTE: Record<Parte, Pose> = {
  fora: { giro: -52 * GRAU, altura: 13 * GRAU, longe: 5.9, x: 0, y: 0.7, z: 0 },
  dentro: { giro: -78 * GRAU, altura: 25 * GRAU, longe: 5.4, x: 0, y: 0.76, z: 0 },
  motor: { giro: -30 * GRAU, altura: 33 * GRAU, longe: 5.3, x: 0.6, y: 0.85, z: 0 },
  pintura: { giro: -36 * GRAU, altura: 19 * GRAU, longe: 5.2, x: 0.35, y: 0.72, z: 0 },
};

export type CenaProps = {
  /** elemento que recebe o evento "progresso" da rolagem */
  palco: RefObject<HTMLElement | null>;
  /** caixa em que o carro inteiro deve caber */
  quadro: RefObject<HTMLElement | null>;
  parte: Parte | undefined;
  /** muda de valor a cada pedido de lavar tudo */
  lavagem: number;
  aoLavar: (porcentagem: number) => void;
  aoFicarPronto: () => void;
  aoRolar: () => void;
};

function useCarro() {
  const gltf = useLoader(GLTFLoader, carroUrl, (l) => {
    l.setMeshoptDecoder(MeshoptDecoder);
  });
  return useMemo(() => {
    gltf.scene.updateMatrixWorld(true);
    const pecas: Record<string, Mesh> = {};
    const cascas: Casca[] = [];
    const limpos: BufferAttribute[] = [];
    let toque = new Mesh();
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const nome = (o.material as { name: string }).name;
      const geometria = o.geometry as BufferGeometry;
      const comprimida = geometria.getAttribute("position");
      // O arquivo guarda posições em 16 bits; aqui voltam a metros, no espaço do carro.
      const posicoes = new Float32Array(comprimida.count * 3);
      const v = new Vector3();
      for (let i = 0; i < comprimida.count; i++)
        v.fromBufferAttribute(comprimida, i)
          .applyMatrix4(o.matrixWorld)
          .toArray(posicoes, i * 3);
      const nova = geometria.clone().setAttribute("position", new BufferAttribute(posicoes, 3));
      nova.computeBoundingBox();
      nova.computeBoundingSphere();
      if (nome === "toque") {
        toque = new Mesh(nova, new MeshBasicMaterial({ side: DoubleSide }));
        return;
      }
      if (PEGA_POEIRA.has(nome)) {
        const limpo = new Uint8Array(comprimida.count);
        const atributo = new BufferAttribute(limpo, 1, true);
        nova.setAttribute("limpo", atributo);
        limpos.push(atributo);
        const conta = nome === "pintura" || nome === "capo" || nome === "vidro";
        const indices = nova.getIndex()?.array;
        cascas.push({
          posicoes: nome === "capo" ? posicoes.slice() : posicoes,
          limpo,
          peso: conta && indices ? areaPorVertice(posicoes, indices) : undefined,
        });
      }
      const peca = new Mesh(nova, criarMaterial(nome));
      if (nome === "capo") {
        nova.translate(-DOBRADICA.x, -DOBRADICA.y, 0);
        peca.position.set(DOBRADICA.x, DOBRADICA.y, 0);
      }
      pecas[nome] = peca;
    });
    return { pecas, cascas, limpos, toque };
  }, [gltf]);
}

function Carro({
  palco,
  quadro,
  parte,
  lavagem,
  aoLavar,
  aoFicarPronto,
  aoRolar,
  parado,
}: CenaProps & { parado: boolean }) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const { pecas, cascas, limpos, toque } = useCarro();
  const sombra = useMemo(criarSombra, []);
  const rolagem = useRef(0);
  const arraste = useRef(0); // giro que a pessoa deu com o dedo no fundo
  const pose = useRef<Pose>(daRolagem(0));
  const abertura = useRef(0); // capô
  const agua = useRef<{ frente: number } | { faixa: number } | null>(null);
  const pronto = useRef(false);

  const atualizar = useCallback(() => {
    for (const a of limpos) a.needsUpdate = true;
    invalidate();
  }, [limpos, invalidate]);
  const medir = useCallback(() => {
    const p = porcentagem(cascas);
    if (p >= LIMPO && p < 100 && !agua.current) agua.current = { frente: 2.5 };
    aoLavar(p >= 99 ? 100 : p);
    invalidate();
  }, [cascas, aoLavar, invalidate]);

  useEffect(() => {
    const reflexo = criarReflexo(gl);
    scene.environment = reflexo.texture;
    invalidate();
    return () => {
      scene.environment = null;
      reflexo.dispose();
    };
  }, [gl, scene, invalidate]);

  // Enquadra o carro dentro de `quadro`, embora a tela do 3D seja maior: nada aparece cortado.
  useEffect(() => {
    const alvo = quadro.current?.getBoundingClientRect();
    if (!alvo) return;
    const tela = gl.domElement.getBoundingClientRect();
    const c = camera as PerspectiveCamera;
    const { width, height } = size;
    const altura = Math.min(alvo.height, alvo.width / PROPORCAO);
    c.fov = (2 * Math.atan((Math.tan(15 * GRAU) * height) / altura)) / GRAU;
    c.setViewOffset(
      width,
      height,
      width / 2 - (alvo.left - tela.left + alvo.width / 2),
      height / 2 - (alvo.top - tela.top + alvo.height / 2),
      width,
      height,
    );
    invalidate();
  }, [gl, camera, size, quadro, invalidate]);

  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    const ler = () => {
      const p = Number(el.dataset["progresso"] ?? 0);
      if (Math.abs(p - rolagem.current) > 0.002) aoRolar();
      rolagem.current = p;
      invalidate();
    };
    ler();
    el.addEventListener("progresso", ler);
    return () => el.removeEventListener("progresso", ler);
  }, [palco, aoRolar, invalidate]);

  useEffect(() => {
    arraste.current = 0;
    invalidate();
  }, [parte, invalidate]);

  useEffect(() => {
    if (!lavagem) return;
    agua.current = { frente: 2.5 };
    invalidate();
  }, [lavagem, invalidate]);

  // No carro o dedo lava; fora dele, gira.
  useEffect(() => {
    const tela = gl.domElement;
    const raio = new Raycaster();
    const mira = new Vector2();
    let ultimo: Ponto | null = null;
    let girando: number | null = null;
    const acertar = (e: PointerEvent): Ponto | null => {
      const r = tela.getBoundingClientRect();
      mira.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      raio.setFromCamera(mira, camera);
      return raio.intersectObject(toque, false)[0]?.point ?? null;
    };
    const lavar = (de: Ponto, para: Ponto) => {
      esfregar(cascas, de, para, RAIO);
      atualizar();
    };
    const apertar = (e: PointerEvent) => {
      if (e.button !== 0) return;
      tela.setPointerCapture(e.pointerId);
      const p = acertar(e);
      if (agua.current && "faixa" in agua.current) agua.current = null;
      if (p) {
        ultimo = p;
        lavar(p, p);
      } else girando = e.clientX;
    };
    const mover = (e: PointerEvent) => {
      if (girando !== null) {
        // Quem começou ao lado e chegou ao carro quer lavar.
        const p = acertar(e);
        if (p) {
          girando = null;
          ultimo = p;
          lavar(p, p);
          return;
        }
        arraste.current += (e.clientX - girando) * 0.004;
        girando = e.clientX;
        invalidate();
      } else if (ultimo) {
        const p = acertar(e);
        if (!p) return;
        lavar(ultimo, p);
        ultimo = p;
      } else if (e.pointerType === "mouse") {
        tela.style.cursor = acertar(e) ? "" : "ew-resize";
      }
    };
    const soltar = () => {
      if (ultimo) medir();
      ultimo = null;
      girando = null;
    };
    tela.addEventListener("pointerdown", apertar);
    tela.addEventListener("pointermove", mover);
    tela.addEventListener("pointerup", soltar);
    tela.addEventListener("pointercancel", soltar);
    return () => {
      tela.removeEventListener("pointerdown", apertar);
      tela.removeEventListener("pointermove", mover);
      tela.removeEventListener("pointerup", soltar);
      tela.removeEventListener("pointercancel", soltar);
    };
  }, [gl, camera, toque, cascas, atualizar, medir, invalidate]);

  // A primeira passada acontece sozinha quando o carro aparece, para mostrar o que fazer.
  useEffect(() => {
    const olho = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        olho.disconnect();
        if (!agua.current) agua.current = { faixa: 0 };
        invalidate();
      },
      { threshold: 0.6 },
    );
    olho.observe(gl.domElement);
    return () => olho.disconnect();
  }, [gl, invalidate]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    let mexendo = false;

    const a = agua.current;
    if (a && pronto.current) {
      mexendo = true;
      if ("frente" in a) {
        a.frente = parado ? -3 : a.frente - dt * 3.4;
        enxaguarAte(cascas, a.frente);
        if (a.frente < -2.6) {
          agua.current = null;
          medir();
        }
      } else {
        const de = a.faixa;
        a.faixa = parado ? 1 : Math.min(1, de + dt / 1.3);
        const ponto = (k: number) => {
          const s = k * k * (3 - 2 * k);
          return { x: 1.05 - 1.9 * s, y: 0.74 + 0.1 * Math.sin(s * 9), z: 0.86 };
        };
        esfregar(cascas, ponto(de), ponto(a.faixa), RAIO);
        if (a.faixa === 1) {
          agua.current = null;
          medir();
        }
      }
      for (const l of limpos) l.needsUpdate = true;
    }

    const meta = parte ? DA_PARTE[parte] : daRolagem(rolagem.current);
    const p = pose.current;
    const seguir = (de: number, para: number, ritmo = 4.5) => {
      if (Math.abs(de - para) < 0.0004) return para;
      mexendo = true;
      return parado ? para : MathUtils.damp(de, para, ritmo, dt);
    };
    p.giro = seguir(p.giro, meta.giro + arraste.current);
    p.altura = seguir(p.altura, meta.altura);
    p.longe = seguir(p.longe, meta.longe);
    p.x = seguir(p.x, meta.x);
    p.y = seguir(p.y, meta.y);
    p.z = seguir(p.z, meta.z);
    camera.position.set(
      p.x + p.longe * Math.cos(p.altura) * Math.cos(p.giro),
      p.y + p.longe * Math.sin(p.altura),
      p.z + p.longe * Math.cos(p.altura) * Math.sin(p.giro),
    );
    camera.lookAt(p.x, p.y, p.z);

    abertura.current = seguir(abertura.current, parte === "motor" ? 1 : 0, 5);
    const capo = pecas["capo"];
    if (capo) capo.rotation.z = abertura.current * 0.95;
    const vidro = pecas["vidro"]?.material;
    if (vidro && !Array.isArray(vidro))
      vidro.opacity = seguir(vidro.opacity, parte === "dentro" ? 0.1 : 0.93);
    // No polimento, as luzes do teto correm pela pintura.
    scene.environmentRotation.y = seguir(
      scene.environmentRotation.y,
      parte === "pintura" ? 1.5 : 0,
      1.6,
    );

    if (!pronto.current) {
      pronto.current = true;
      mexendo = true;
      requestAnimationFrame(aoFicarPronto);
    }
    if (mexendo) invalidate();
  });

  return (
    <>
      <directionalLight position={[3, 6, -4]} intensity={0.8} />
      {Object.entries(pecas).map(([nome, peca]) => (
        <primitive key={nome} object={peca} />
      ))}
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} material={sombra}>
        <planeGeometry args={[6.4, 4.2]} />
      </mesh>
    </>
  );
}

export default function Cena(props: CenaProps) {
  const parado = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  return (
    <Canvas
      aria-hidden="true"
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ fov: 30, near: 0.5, far: 30 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
      }}
      style={{ touchAction: "pan-y" }}
    >
      <Suspense fallback={null}>
        <Carro {...props} parado={parado} />
      </Suspense>
    </Canvas>
  );
}
