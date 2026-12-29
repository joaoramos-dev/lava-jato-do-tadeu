import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  Color,
  CustomToneMapping,
  DirectionalLight,
  DoubleSide,
  FileLoader,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  Object3D,
  MeshBasicMaterial,
  type MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type PerspectiveCamera,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector2,
  Vector3,
  type WebGLRenderTarget,
} from "three";
import carroUrl from "@/assets/visita/carro.bin?url";
import gotasUrl from "@/assets/visita/gotas.bin?url";
import lojaUrl from "@/assets/visita/loja.bin?url";
import luzLojaUrl from "@/assets/visita/luz-loja.webp?url";
import luzPisoUrl from "@/assets/visita/luz-piso.webp?url";
import pecasUrl from "@/assets/visita/pecas.bin?url";
import placaUrl from "@/assets/visita/placa.webp?url";
import ruaUrl from "@/assets/visita/rua.webp?url";
import { DOBRADICA, useMalhas } from "./carro";
import {
  type Controles,
  criarAcrilico,
  criarCaldo,
  criarControles,
  criarEspuma,
  criarGota,
  criarLogo,
  criarLoja,
  criarLuzes,
  criarMotor,
  criarPano,
  criarPeca,
  criarPiso,
  criarRua,
  criarSombra,
  criarTela,
  criarTubos,
  ehPeca,
} from "./materiais";
import { criarImagem } from "./imagem";
import { criarJato, criarLeque, criarPo } from "./particulas";
import { type Passeio, seguir } from "./passeio";
import { estado, ferramenta, linha, olhar, PARADAS, suave } from "./roteiro";

const CIMA = new Vector3(0, 1, 0);
const CEU = new Color("#aebfca");
const lampada = new Vector3();
const tela = new Vector2();

const TEXTURAS_DA_LOJA = [luzLojaUrl, luzPisoUrl, placaUrl, ruaUrl];
// Tudo começa a baixar junto, e não um arquivo depois do outro.
for (const url of [carroUrl, lojaUrl, pecasUrl]) useMalhas.preload(url);
for (const url of [TEXTURAS_DA_LOJA, placaUrl, ruaUrl]) useLoader.preload(TextureLoader, url);

/** O momento atual da visita, que persegue o alvo do passeio. */
type Quadro = { tempo: number; lugar: number; feito: number[] };

function Loja({ controles }: { controles: Controles }) {
  const { gl, scene } = useThree();
  const malhas = useMalhas(lojaUrl);
  const [luzLoja, luzPiso, placa, rua] = useLoader(TextureLoader, TEXTURAS_DA_LOJA) as [
    Texture,
    Texture,
    Texture,
    Texture,
  ];

  const loja = useMemo(() => {
    for (const t of [luzLoja, luzPiso, placa, rua]) {
      t.colorSpace = SRGBColorSpace;
      t.needsUpdate = true;
    }
    luzLoja.flipY = luzPiso.flipY = placa.flipY = false;
    placa.anisotropy = 8;
    const g = new Group();
    // O carro é desenhado antes: o que ele tapa da loja nem chega a ser calculado.
    const poe = (nome: string, m: Mesh["material"], ordem: number) => {
      const malha = malhas.get(nome);
      if (!malha) return;
      const peca = new Mesh(malha, m);
      peca.renderOrder = ordem;
      peca.name = nome;
      peca.receiveShadow = nome === "piso";
      g.add(peca);
    };
    poe("loja", criarLoja(luzLoja, controles), 2);
    poe("piso", criarPiso(luzPiso, controles), 3);
    poe("tubos", criarTubos(), 1);
    poe(
      "letreiro",
      new MeshStandardMaterial({
        map: placa,
        roughness: 0.5,
        emissive: 0xffffff,
        emissiveMap: placa,
        emissiveIntensity: 0.42,
        side: DoubleSide,
      }),
      1,
    );
    const fundo = new Mesh(new PlaneGeometry(29, 11.6), criarRua(rua));
    fundo.position.set(-15.5, 2.35, 0);
    fundo.rotation.y = Math.PI / 2;
    fundo.renderOrder = 4;
    g.add(fundo);
    return g;
  }, [malhas, luzLoja, luzPiso, placa, rua, controles]);

  // O carro reflete a própria loja: o ambiente é fotografado do meio dela.
  useEffect(() => {
    const estudio = new Scene();
    estudio.background = CEU;
    estudio.add(loja.clone());
    const gerador = new PMREMGenerator(gl);
    const alvo = gerador.fromScene(estudio, 0, 0.1, 60, {
      size: matchMedia("(pointer: coarse)").matches ? 512 : 1024,
      position: new Vector3(0, 1.1, 0),
    });
    gerador.dispose();
    scene.environment = alvo.texture;
    scene.background = CEU;
    return () => {
      scene.environment = null;
      alvo.dispose();
    };
  }, [gl, scene, loja]);

  return <primitive object={loja} />;
}

/** Tudo o que só aparece a partir da lavagem: chega depois, sem segurar a entrada. */
function useFerramentas(controles: Controles, leve: boolean) {
  const malhas = useMalhas(pecasUrl);
  const gotas = useLoader(FileLoader, gotasUrl, (l) => {
    l.setResponseType("arraybuffer");
  }) as ArrayBuffer;

  return useMemo(() => {
    const peca = (nome: string, m: Mesh["material"]) => {
      const p = new Mesh(malhas.get(nome), m);
      p.name = nome;
      return p;
    };
    const grupo = (...filhos: Mesh[]) => {
      const g = new Group();
      g.add(...filhos);
      g.visible = false;
      return g;
    };
    const motor = grupo(
      peca("motor", criarMotor(false, controles)),
      peca("motormetal", criarMotor(true, controles)),
    );
    // A espuma tapa o carro inteiro: também vem antes dele.
    const espuma = grupo(peca("espuma", criarEspuma(controles)));
    for (const m of espuma.children) m.renderOrder = -5;
    const ferro = criarPeca("ferramenta", controles);
    const politriz = grupo(peca("politriz", ferro));
    const pano = grupo(peca("pano", criarPano(controles)));
    const extratora = grupo(
      peca("caldo", criarCaldo(controles)),
      peca("acrilico", criarAcrilico()),
      peca("extratora", ferro),
    );
    // Lança: o bico fica na origem e o cano segue para trás.
    const lanca = grupo(peca("lanca", ferro));
    for (const g of [motor, espuma, politriz, pano, extratora, lanca])
      for (const m of g.children) {
        m.receiveShadow = true;
        // A espuma tem o recorte dela no material: quem faz a sombra é a lataria por baixo.
        m.castShadow = g !== espuma && g !== motor && m.name !== "acrilico";
      }

    const jato = criarJato(leve ? 2400 : 5200);
    jato.renderOrder = 5;
    const leque = new Mesh(new PlaneGeometry(1, 1), criarLeque(jato.material.uniforms));
    leque.frustumCulled = false;
    leque.renderOrder = 4;

    // Gotas: as grandes têm mais faces que as miúdas.
    const n = new Int16Array(gotas);
    const total = n.length / 7;
    const raio = (i: number) => (n[i * 7 + 6] ?? 0) / 1e6;
    const todas = Array.from({ length: total }, (_, i) => i);
    const material = criarGota(controles);
    const lote = (quais: number[], lados: number, aneis: number) => {
      const meia = new SphereGeometry(1, lados, aneis, 0, Math.PI * 2, 0, Math.PI * 0.52);
      const m = new InstancedMesh(meia, material, quais.length);
      const dados = new Float32Array(quais.length * 4);
      const [p, nn, q, e, mat] = [
        new Vector3(),
        new Vector3(),
        new Quaternion(),
        new Vector3(),
        new Matrix4(),
      ];
      quais.forEach((i, k) => {
        const o = i * 7;
        p.set(n[o] ?? 0, n[o + 1] ?? 0, n[o + 2] ?? 0).divideScalar(8192);
        nn.set(n[o + 3] ?? 0, n[o + 4] ?? 0, n[o + 5] ?? 0).normalize();
        const r = raio(i);
        m.setMatrixAt(k, mat.compose(p, q.setFromUnitVectors(CIMA, nn), e.set(r, r * 0.62, r)));
        dados.set([p.x, p.z, r, Math.random()], k * 4);
      });
      meia.setAttribute("aGota", new InstancedBufferAttribute(dados, 4));
      m.frustumCulled = false;
      m.visible = false;
      return m;
    };
    const gotinhas = [
      lote(
        todas.filter((i) => raio(i) >= 0.0052),
        18,
        7,
      ),
      lote(
        todas.filter((i) => raio(i) < 0.0052),
        9,
        3,
      ),
    ];
    return { motor, espuma, politriz, pano, extratora, lanca, jato, leque, gotinhas };
  }, [malhas, gotas, controles, leve]);
}

function Ferramentas({
  leve,
  controles,
  toque,
  quadro,
  aoCarregar,
}: {
  leve: boolean;
  controles: Controles;
  toque: Mesh;
  quadro: { current: (v: Quadro) => void };
  aoCarregar: () => void;
}) {
  const f = useFerramentas(controles, leve);
  const { gl } = useThree();

  useEffect(() => {
    const raio = new Raycaster();
    /** onde uma reta encosta na lataria */
    const encosta = (de: Vector3, dir: Vector3) => {
      raio.set(de, dir.normalize());
      const h = raio.intersectObject(toque, false)[0];
      const n = h?.face?.normal.clone();
      if (n && n.dot(dir) > 0) n.negate();
      return h && n ? { p: h.point.clone(), n } : undefined;
    };
    const bico = new Vector3();
    const alvo = new Vector3(0.9, 0.8, -0.85);
    const normal = new Vector3(0, 0, -1);
    const q = new Quaternion();
    const u = f.jato.material.uniforms as Record<string, { value: never }> & {
      uBico: { value: Vector3 };
      uAlvo: { value: Vector3 };
      uNormal: { value: Vector3 };
      uTipo: { value: { set(a: number, b: number, c: number, d: number): void } };
      uForca: { value: number };
      uTempo: { value: number };
      uTela: { value: Vector2 };
    };
    const lateral0 = encosta(new Vector3(0.05, 0.72, -3), new Vector3(0, 0, 1))?.p.z ?? -0.85;

    quadro.current = ({ tempo, lugar, feito }) => {
      const uso = ferramenta({ lugar, feito });
      const o = uso?.oficio;
      const presente = uso?.presente ?? 0;
      const t = feito[PARADAS.indexOf(o ?? "chegada")] ?? 0;
      const x = o ? linha(o, t) : 0;
      const perto = (i: number, a = 1, b = 1) => lugar > i - a && lugar < i + b;

      f.espuma.visible = perto(2, 0.85, 0.4);
      f.motor.visible = perto(7, 0.75, 0.6);
      f.gotinhas.forEach((g) => (g.visible = perto(6, 0.5, 0.75)));
      f.politriz.visible = o === "polimento";
      f.pano.visible = o === "cristalizacao";
      f.extratora.visible = o === "interior";

      const agua = o === "lavagem" || (o === "descontaminacao" && t > 0.44);
      const vapor = o === "motor";
      const nevoa = o === "descontaminacao" && t <= 0.44;
      const trabalha = t < 0.995 ? presente : 0;
      f.lanca.visible = (agua || vapor) && trabalha > 0;
      f.jato.visible = (agua || vapor || nevoa) && trabalha > 0;
      f.leque.visible = agua && trabalha > 0;
      u.uTempo.value = tempo;
      u.uForca.value = trabalha;
      gl.getDrawingBufferSize(u.uTela.value).multiplyScalar(0.5);

      if (o === "lavagem" || o === "descontaminacao") {
        const corte =
          o === "lavagem" ? x : linha("descontaminacao", nevoa ? 0.5 : suave(0.42, 1, t));
        const alto =
          o === "lavagem"
            ? 0.82 + 0.3 * Math.sin(tempo * 1.7)
            : 0.52 + 0.26 * Math.sin(tempo * 1.9);
        const h = encosta(new Vector3(corte, alto, -3), new Vector3(0, 0, 1));
        if (h) {
          alvo.copy(h.p);
          normal.copy(h.n);
        }
        if (nevoa) bico.set(1.15 + 0.35 * Math.sin(tempo), 0.75, -2.1);
        else
          bico
            .copy(alvo)
            .add(new Vector3(-0.5, 0.42, -0.72).multiplyScalar(o === "lavagem" ? 1 : 0.6));
        if (nevoa) u.uTipo.value.set(0.5, 0.55, 0.012, 0.16);
        else u.uTipo.value.set(1.9, o === "lavagem" ? 0.24 : 0.15, 0.0095, 0.75);
      } else if (vapor) {
        alvo.set(1.32 + 0.24 * Math.sin(tempo * 1.4), 0.84, x);
        normal.copy(CIMA);
        bico.copy(alvo).add(new Vector3(-0.12, 0.3, -0.26));
        u.uTipo.value.set(0.75, 0.1, 0.04, 0.16);
      }
      u.uBico.value.copy(bico);
      u.uAlvo.value.copy(alvo);
      u.uNormal.value.copy(normal);
      if (f.lanca.visible) {
        const tras = bico.clone().sub(alvo).normalize();
        f.lanca.position.copy(bico).addScaledVector(tras, (1 - presente) * 1.5);
        f.lanca.quaternion.setFromUnitVectors(CIMA, tras);
      }

      const foge = 1 - presente;
      if (f.politriz.visible) {
        const h = encosta(
          new Vector3(1.38 + 0.13 * Math.sin(tempo * 1.1), 2, x),
          new Vector3(0, -1, 0),
        );
        if (h) {
          f.politriz.position.copy(h.p).addScaledVector(CIMA, 0.004 + foge * 0.9);
          f.politriz.quaternion
            .setFromUnitVectors(CIMA, h.n)
            .multiply(q.setFromAxisAngle(CIMA, -0.55 + 0.05 * Math.sin(tempo * 2.3)));
        }
      }
      if (f.pano.visible) {
        const sobe = 0.05 * Math.sin(tempo * 2.4);
        const h = encosta(new Vector3(x, 0.72 + sobe, -3), new Vector3(0, 0, 1));
        f.pano.position.set(
          x - 0.05,
          sobe - foge * 1.2,
          (h?.p.z ?? lateral0) - lateral0 - 0.004 - foge * 0.4,
        );
      }
      if (f.extratora.visible) {
        const s = 0.02 + 0.15 * Math.sin(tempo * 1.2);
        f.extratora.position.set(
          -0.255 - 0.287 * s + foge * 0.6,
          0.86 + 0.958 * s + foge * 0.7,
          x + 0.07,
        );
      }
    };
    aoCarregar();
    return () => {
      quadro.current = () => {};
    };
  }, [f, toque, quadro, aoCarregar, gl]);

  return (
    <>
      {[
        f.motor,
        f.espuma,
        f.politriz,
        f.pano,
        f.extratora,
        f.lanca,
        f.leque,
        f.jato,
        ...f.gotinhas,
      ].map((o) => (
        <primitive key={o.uuid} object={o} />
      ))}
    </>
  );
}

function Visita({ passeio, aoFicarPronto }: CenaProps) {
  const { gl, scene, camera, size, invalidate, setDpr, setFrameloop } = useThree();
  const controles = useMemo(criarControles, []);
  const malhas = useMalhas(carroUrl);
  const placa = useLoader(TextureLoader, placaUrl);
  const rua = useLoader(TextureLoader, ruaUrl);
  const ferramentas = useRef<(v: Quadro) => void>(() => {});
  const carro = useRef<Group>(null);
  const chao = useRef<Mesh>(null);
  const cabineAcesa = useRef<WebGLRenderTarget>(undefined);
  const leve = useMemo(() => matchMedia("(pointer: coarse)").matches, []);
  const luz = useMemo(() => {
    const l = new DirectionalLight();
    l.castShadow = true;
    l.shadow.mapSize.setScalar(leve ? 1024 : 2048);
    l.shadow.radius = 2.5;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.012;
    const c = l.shadow.camera;
    [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-2.5, 2.5, 2.5, -2.5, 1, 11];
    return l;
  }, [leve]);
  const atual = useRef<Quadro>({
    tempo: 0,
    lugar: passeio.alvo.lugar,
    feito: [...passeio.alvo.feito],
  });
  const quadros = useRef(0);
  const lentos = useRef(0);

  const { pecas, toque, sombra } = useMemo(() => {
    const lista: Record<string, Mesh> = {};
    for (const [nome, g] of malhas) {
      const material = ehPeca(nome)
        ? criarPeca(nome, controles)
        : nome === "luzes"
          ? criarLuzes(controles)
          : nome === "logo"
            ? criarLogo(placa, controles)
            : nome === "tela"
              ? criarTela(rua)
              : undefined;
      if (!material) continue;
      const m = new Mesh(g, material);
      if (nome === "capo") m.position.set(DOBRADICA.x, DOBRADICA.y, 0);
      // A lataria tapa as peças de baixo: vem antes, para elas nem serem calculadas.
      m.renderOrder = { capo: -3, pintura: -2, vidro: 2 }[nome] ?? 0;
      m.receiveShadow = nome !== "vidro";
      m.castShadow = !["vidro", "luzes", "logo", "tela"].includes(nome);
      lista[nome] = m;
    }
    return {
      pecas: lista,
      toque: new Mesh(
        malhas.get("toque") ?? new BoxGeometry(),
        new MeshBasicMaterial({ side: DoubleSide }),
      ),
      sombra: criarSombra(),
    };
  }, [malhas, placa, rua, controles]);

  // Prepara os materiais fora da linha principal: a página continua rolando enquanto isso. A
  // cena só começa a desenhar depois, e as ferramentas passam por aqui quando chegam.
  const { po, u: ar } = useMemo(() => criarPo(leve ? 260 : 600), [leve]);
  const imagem = useMemo(
    () =>
      criarImagem({
        gl,
        scene,
        luz,
        leve,
        ruido: controles.u.uRuido.value,
        espelho: controles.espelho,
        foraDoEspelho: () => [
          chao.current ?? undefined,
          po,
          scene.getObjectByName("piso"),
          pecas["cabine"],
          pecas["estofado"],
          pecas["tela"],
        ],
      }),
    [gl, scene, luz, leve, controles, pecas, po],
  );
  useEffect(() => () => imagem.soltar(), [imagem]);

  const preparar = useCallback(() => {
    const c = camera as PerspectiveCamera;
    void imagem.preparar(c).then(() => {
      setFrameloop("demand");
      invalidate();
    });
  }, [imagem, camera, invalidate, setFrameloop]);
  useEffect(preparar, [preparar]);

  /** A cabine reflete a si mesma: fotografada de dentro, sem os vidros, com a loja em volta. */
  const acenderCabine = useCallback(() => {
    const [vidro, grupo] = [pecas["vidro"], carro.current];
    if (!vidro || !grupo || cabineAcesa.current) return;
    const antes = Object.values(pecas).map((p) => [p, p.visible] as const);
    const x = grupo.position.x;
    const giro = grupo.rotation.y;
    grupo.position.setX(0);
    grupo.rotation.set(0, 0, 0);
    for (const [p] of antes) p.visible = p !== vidro;
    controles.atualizar(estado({ lugar: PARADAS.indexOf("entrega"), feito: [] }), 0);
    const gerador = new PMREMGenerator(gl);
    const alvo = gerador.fromScene(scene, 0, 0.05, 40, {
      // Do mesmo tamanho da loja: assim o material é um só.
      size: leve ? 512 : 1024,
      position: new Vector3(-0.2, 1.1, 0),
    });
    gerador.dispose();
    grupo.position.setX(x);
    grupo.rotation.set(0, giro, 0);
    for (const [p, v] of antes) p.visible = v;
    cabineAcesa.current = alvo;
    invalidate();
  }, [gl, scene, pecas, controles, leve, invalidate]);
  const espera = useRef(0);
  useEffect(
    () => () => {
      window.clearTimeout(espera.current);
      cabineAcesa.current?.dispose();
    },
    [],
  );

  useEffect(() => () => controles.soltar(), [controles]);
  useEffect(() => passeio.ouvir(invalidate), [passeio, invalidate]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const v = atual.current;
    let anda = seguir(v, passeio, dt);

    const uso = ferramenta(v);
    const viva =
      uso !== undefined &&
      uso.oficio !== "vitrificacao" &&
      (v.feito[PARADAS.indexOf(uso.oficio)] ?? 1) < 0.995;
    if (viva) {
      v.tempo += dt;
      anda = true;
    }

    const e = estado(v);
    controles.atualizar(e, v.tempo);
    const cor = controles.u.uCor.value.set(passeio.pintura.cor);
    for (const nome of ["pintura", "capo"]) {
      const m = pecas[nome]?.material as MeshPhysicalMaterial | undefined;
      if (!m) continue;
      m.color.copy(cor);
      m.metalness = passeio.pintura.metal;
    }
    // Dentro do carro quase não entra luz da loja.
    for (const nome of ["estofado", "cabine"]) {
      const m = pecas[nome]?.material as MeshStandardMaterial | undefined;
      if (m) {
        // Na chegada a loja está à frente; lá dentro, quem cerca o banco é a própria cabine.
        m.envMap = (e.naChegada < 0.5 && cabineAcesa.current?.texture) || scene.environment;
        m.envMapIntensity = e.naChegada > 0.5 ? 2.2 : 3.4;
      }
      const p = pecas[nome];
      if (!p) continue;
      // De fora, a película dos vidros esconde a cabine: nem vale desenhar.
      p.renderOrder = -4;
      p.visible = e.dentro;
    }
    const vidro = pecas["vidro"];
    // Na limpeza do banco só se vê a cabine.
    const soBanco = e.dentro && e.naChegada < 0.5;
    for (const nome of ["fora", "luzes", "logo"]) {
      const p = pecas[nome];
      if (p) p.visible = !soBanco;
    }
    if (vidro) {
      vidro.renderOrder = e.dentro ? 6 : 2;
      // De dentro, a umidade da loja tem de aparecer do outro lado do vidro.
      (vidro.material as MeshStandardMaterial).depthWrite = !e.dentro;
      (vidro.material as MeshStandardMaterial).opacity = e.dentro ? 0.9 : 1;
    }
    if (pecas["capo"]) pecas["capo"].rotation.z = e.capo * 0.98;
    carro.current?.position.setX(e.carroX);
    carro.current?.rotation.set(0, e.giro, 0);
    ferramentas.current(v);

    const c = camera as PerspectiveCamera;
    const o = olhar(v, size.width / size.height);
    const [seno, cosseno] = [Math.sin(e.giro), Math.cos(e.giro)];
    const daqui = ([x, y, z]: [number, number, number]) =>
      [x * cosseno + z * seno + e.carroX, y, z * cosseno - x * seno] as const;
    c.position.set(...daqui(o.de));
    c.lookAt(...daqui(o.para));
    c.fov = o.abertura;
    c.setViewOffset(
      size.width,
      size.height,
      -o.desvio[0] * size.width,
      -o.desvio[1] * size.height,
      size.width,
      size.height,
    );
    c.updateMatrixWorld();
    // A luz vem de longe, para o mapa de sombras caber nela; o facho no ar sai da lâmpada.
    luz.position.set(o.luz[0], o.luz[1], o.luz[2]);
    lampada.set(...daqui([o.luz[0], o.luz[1], o.luz[2]]));
    luz.position.setLength(6);
    luz.intensity = o.luz[3];
    // Pela janela a luz entra larga: a borda da sombra é mais macia.
    luz.shadow.radius = soBanco ? 5 : 2.5;

    if (uso) {
      const eixoZ = ["polimento", "vitrificacao", "motor", "interior"].includes(uso.oficio);
      const p = new Vector3();
      const naTela = (t: number) => {
        const l = linha(uso.oficio, t);
        if (eixoZ) p.set(uso.oficio === "interior" ? -0.25 : 1.36, 0.88, l);
        else p.set(l, 0.7, -0.85);
        return p.project(c).x / 2 + 0.5;
      };
      passeio.trilho = [naTela(0), naTela(1)];
    }

    // Aparelho lento: menos pontos por quadro antes de perder a fluidez.
    if (quadros.current > 4 && delta < 0.5)
      lentos.current = lentos.current * 0.92 + (delta > 0.034 ? 0.08 : 0);
    if (lentos.current > 0.75) {
      lentos.current = -2;
      if (gl.getPixelRatio() > 1) setDpr(1);
      else imagem.aliviar();
    }

    ar.uTempo.value = v.tempo;
    ar.uForca.value = e.macro > 0 ? 0 : luz.intensity * (0.35 + e.ar);
    ar.uAltura.value = gl.getDrawingBufferSize(tela).y / 2;
    ar.uLampada.value.copy(lampada);
    ar.uRumo.value.set(e.carroX, 0, 0).sub(lampada).normalize();

    imagem.desenhar(c, { tempo: v.tempo, ar: e.ar, espelho: e.espelho, lampada });
    if (++quadros.current === 3) {
      aoFicarPronto();
      // Só depois de a visita aparecer, com a página parada.
      espera.current = window.setTimeout(acenderCabine, 400);
    }
    if (anda || quadros.current < 4) invalidate();
    // Com prioridade, quem desenha é esta função, e não o canvas.
  }, 1);

  return (
    <>
      <Loja controles={controles} />
      <primitive object={po} />
      <group ref={carro}>
        {/* O alvo anda com o carro: a luz vem sempre do mesmo lado dele. */}
        <primitive object={luz} />
        <primitive object={luz.target} />
        {Object.entries(pecas).map(([nome, m]) => (
          <primitive key={nome} object={m} />
        ))}
        <mesh ref={chao} rotation-x={-Math.PI / 2} position-y={0.006} material={sombra}>
          <planeGeometry args={[6.4, 4.2]} />
        </mesh>
        <Suspense fallback={null}>
          <Ferramentas
            leve={leve}
            controles={controles}
            toque={toque}
            quadro={ferramentas}
            aoCarregar={preparar}
          />
        </Suspense>
      </group>
    </>
  );
}

export type CenaProps = { passeio: Passeio; aoFicarPronto: () => void };

export default function Cena(props: CenaProps) {
  return (
    <Canvas
      aria-hidden="true"
      frameloop="never"
      dpr={[1, 1.75]}
      camera={{ fov: 50, near: 0.04, far: 45 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = CustomToneMapping;
        gl.toneMappingExposure = 1;
      }}
    >
      <Suspense fallback={null}>
        <Visita {...props} />
      </Suspense>
    </Canvas>
  );
}
