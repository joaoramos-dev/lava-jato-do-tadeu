import {
  CanvasTexture,
  Color,
  Data3DTexture,
  DoubleSide,
  LinearFilter,
  type Material,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NormalBlending,
  RedFormat,
  RepeatWrapping,
  ShaderChunk,
  ShaderMaterial,
  type Texture,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { DOBRADICA } from "./carro";
import type { Estado } from "./roteiro";

// O mesmo tratamento de cor dos quadros aprovados: AgX com contraste médio-alto.
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  /* glsl */ `vec3 CustomToneMapping( vec3 color ) {
    vec3 c = pow( max( AgXToneMapping( color ), 0. ), vec3( 1. / 2.2 ) );
    c = clamp( ( c - .46 ) * 1.22 + .45, 0., 1. );
    float l = dot( c, vec3( .2126, .7152, .0722 ) );
    return pow( clamp( mix( vec3( l ), c, 1.1 ), 0., 1. ), vec3( 2.2 ) );
  }`,
);

/** Ruído suave num cubo de 32³ que se repete: uma leitura de textura por amostra. */
function criarRuido() {
  const n = 32;
  const dados = new Uint8Array(n ** 3);
  let s = 9;
  for (let i = 0; i < dados.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    dados[i] = s >>> 24;
  }
  const t = new Data3DTexture(dados, n, n, n);
  t.format = RedFormat;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** Riscos em espiral de pano sujo, vistos de cima. */
function criarRiscos() {
  const lado = 1024;
  const tela = document.createElement("canvas");
  tela.width = tela.height = lado;
  const c = tela.getContext("2d");
  if (!c) return new CanvasTexture(tela);
  c.fillStyle = "#000";
  c.fillRect(0, 0, lado, lado);
  let s = 5;
  const acaso = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  for (let i = 0; i < 2600; i++) {
    const [x, y, r] = [acaso() * lado, acaso() * lado, 40 + acaso() * 300];
    const [a, giro] = [acaso() * 7, 0.12 + acaso() * 0.6];
    c.strokeStyle = `rgb(255 255 255 / ${0.05 + acaso() ** 3 * 0.75})`;
    c.lineWidth = 0.4 + acaso() * 0.7;
    for (const dx of [-lado, 0, lado])
      for (const dy of [-lado, 0, lado]) {
        c.beginPath();
        c.arc(x + dx, y + dy, r, a, a + giro);
        c.stroke();
      }
  }
  const t = new CanvasTexture(tela);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Valores que todos os materiais leem. `atualizar` traduz o estado da visita para cá. */
export function criarControles() {
  const u = {
    uRuido: { value: criarRuido() },
    uRiscosMapa: { value: criarRiscos() },
    uPoeira: { value: 9 },
    uEspuma: { value: new Vector2(0, 9) },
    uFerro: { value: new Vector2(0, 9) },
    uRiscos: { value: new Vector2(0, 9) },
    uCera: { value: new Vector2(0, 9) },
    uGotas: { value: new Vector2(9, 0) },
    uGraxa: { value: 9 },
    uBanco: { value: 9 },
    uDentro: { value: 0 },
    uCor: { value: new Color() },
    uTempo: { value: 0 },
    /** a câmera está a um palmo da pintura */
    uMacro: { value: 0 },
  };
  return {
    u,
    atualizar(e: Estado) {
      u.uPoeira.value = e.poeira;
      u.uEspuma.value.set(e.espuma.cobre, e.espuma.corte);
      u.uFerro.value.set(e.ferro.quanto, e.ferro.corte);
      u.uRiscos.value.set(e.riscos.quanto, e.riscos.corte);
      u.uCera.value.set(e.cera.quanto, e.cera.corte);
      u.uGotas.value.set(e.gotas.corte, e.gotas.sai);
      u.uGraxa.value = e.graxa;
      u.uBanco.value = e.banco;
      u.uMacro.value = e.macro;
      u.uDentro.value = e.dentro ? 1 : 0;
    },
    soltar() {
      u.uRuido.value.dispose();
      u.uRiscosMapa.value.dispose();
    },
  };
}
export type Controles = ReturnType<typeof criarControles>;

const COMUM = /* glsl */ `
varying vec3 vP;
varying vec3 vMundo;
uniform highp sampler3D uRuido;
uniform sampler2D uRiscosMapa;
uniform float uPoeira, uMacro, uGraxa, uBanco, uDentro, uTempo;
uniform vec2 uEspuma, uFerro, uCera, uGotas, uRiscos;
uniform vec3 uCor;
float ru(vec3 p){ return texture(uRuido, p / 32.).r; }
float ac(float n){ return fract(sin(n * 78.233) * 43758.5453); }
// Reflexo com a profundidade certa: o raio bate nas paredes da loja, não no infinito.
vec3 naLoja(vec3 r){
  const vec3 A = vec3(-6.4, -.02, -3.3), B = vec3(6.2, 3.46, 3.3);
  if (any(lessThan(vMundo, A - .05)) || any(greaterThan(vMundo, B + .05))) return r;
  vec3 s = mix(vec3(-1.), vec3(1.), step(0., r)) * max(abs(r), 1e-4);
  vec3 f = max((A - vMundo) / s, (B - vMundo) / s);
  return vMundo + s * min(f.x, min(f.y, f.z)) - vec3(0., 1.1, 0.);
}
`;
const REFLEXO = ShaderChunk.envmap_physical_pars_fragment.replaceAll(
  "envMapRotation * reflectVec",
  "naLoja( reflectVec )",
);
const SEM_LUZ_DOBRADA = ShaderChunk.lights_fragment_maps.replace(
  "irradiance += getIBLIrradiance( geometryNormal );",
  "",
);

type Vestir = {
  /** roda depois da cor: mexe em diffuseColor, fosco, aspereza e metal */
  cor?: string;
  normal?: string;
  brilho?: string;
  /** onde o ponto está no carro, antes de peças que se mexem */
  noCarro?: string;
  /** a luz já vem gravada: do ambiente só o reflexo */
  gravada?: boolean;
  inicio?: string;
  vertice?: string;
  chave: string;
};

export function vestir<M extends MeshStandardMaterial>(
  m: M,
  { u }: Controles,
  {
    cor = "",
    normal = "",
    brilho = "",
    noCarro = "position",
    gravada,
    inicio = "",
    vertice = "",
    chave,
  }: Vestir,
): M {
  const verniz = m instanceof MeshPhysicalMaterial;
  m.customProgramCacheKey = () => chave;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vP;\nvarying vec3 vMundo;\n${inicio}`,
      )
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvP = ${noCarro};\n${vertice}`)
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 mundo = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
        mundo = instanceMatrix * mundo;
        #endif
        vMundo = (modelMatrix * mundo).xyz;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${COMUM}`)
      .replace("#include <envmap_physical_pars_fragment>", REFLEXO)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float fosco = 0., aspero = -1., nevoa = 0.;
        vec3 q = vec3(vP.x, -vP.z, vP.y);
        ${cor}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nif (aspero >= 0.) roughnessFactor = aspero;\nroughnessFactor = mix(roughnessFactor, .95, fosco);",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - fosco;",
      )
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${normal}`)
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1. - fosco * .8;\n${brilho}`,
      );
    if (gravada)
      s.fragmentShader = s.fragmentShader
        .replace("#include <lights_fragment_maps>", SEM_LUZ_DOBRADA)
        // A luz de apoio é só do carro; a da loja já está na textura.
        .replace(
          "#include <lights_fragment_end>",
          "#include <lights_fragment_end>\nreflectedLight.directDiffuse = reflectedLight.directSpecular = vec3(0.);",
        );
    if (verniz)
      s.fragmentShader = s.fragmentShader.replace(
        "#include <lights_physical_fragment>",
        "#include <lights_physical_fragment>\nmaterial.clearcoat *= 1. - fosco;\nmaterial.clearcoatRoughness = max(material.clearcoatRoughness, nevoa);",
      );
  };
  return m;
}

/** Terra da estrada, até a linha da água. */
const POEIRA = /* glsl */ `
if (!gl_FrontFacing || (uDentro > .5 && abs(q.y) < .74 && q.x < 1.2)) diffuseColor.rgb *= .4;
else if (uPoeira > -5.) {
  float sujo = 1. - smoothstep(-.03, .03, q.x - uPoeira + (ru(q * 14.) - .5) * .14);
  float g = ru(q * 2.4) * .6 + ru(q * 5.3 + 7.) * .4;
  float fino = ru(q * 41.) * .6 + ru(q * 97.) * .4;
  float v = g * .75 + .55 * smoothstep(1.15, .15, q.z) + (ru(q * vec3(7., 7., 1.3) + 3.) - .5) * .5 + (fino - .5) * .4;
  v = mix(.2, .96, smoothstep(.28, .8, v)) * sujo;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .145, .095) * (.75 + .5 * fino), v);
  fosco = min(1., v * 1.6);
}`;

/** O removedor reage com o ferro grudado, fica roxo e escorre. Depois é enxaguado. */
const FERRO = /* glsl */ `
if (uFerro.x > 0.) {
  float resta = 1. - smoothstep(-.02, .02, q.x - uFerro.y + (ru(q * 11.) - .5) * .1);
  float roxo = 0.;
  for (float c = 0.; c < 2.; c++) {
    float lado = q.x * (24. + 21. * c) + (ru(vec3(q.x * 3., 5. * c, q.z * 9.)) - .5) * .5;
    float n = floor(lado) + c * 57.;
    float topo = .28 + 1.05 * ac(n), desce = topo - q.z;
    float corre = uFerro.x * (.1 + .5 * ac(n + 9.));
    float larg = (.07 + .24 * ac(n + 4.)) * (1. - .45 * smoothstep(0., corre, desce));
    float fio = smoothstep(larg, larg * .5, abs(fract(lado) - .5));
    float pingo = smoothstep(.05, .0, length(vec2((fract(lado) - .5) * .05, desce - corre)) - .006);
    roxo = max(roxo, max(fio * step(0., desce) * step(desce, corre), pingo * step(.0, desce)) * step(.32, ac(n + 2.)));
  }
  float mancha = smoothstep(.64, .7, ru(q * 34.) * .6 + ru(q * 80.) * .4) ;
  roxo = max(roxo, mancha * uFerro.x) * resta * smoothstep(0., .1, uFerro.x);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.115, .003, .125), roxo * .93);
  aspero = mix(aspero < 0. ? .3 : aspero, .12, roxo);
}`;

/** Película fosca de cristalizador, que o pano leva embora. */
const CERA = /* glsl */ `
if (uCera.x > 0. && uCera.y > -5.) {
  float resta = 1. - smoothstep(-.012, .012, q.x - uCera.y + (ru(q * vec3(6., 6., 18.)) - .5) * .05);
  float pele = ru(q * vec3(9., 9., 26.)) * .5 + ru(q * vec3(31., 31., 60.)) * .3 + ru(q * 120.) * .2;
  float v = resta * uCera.x * mix(.42, .95, smoothstep(.3, .7, pele));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .51, .53), v * .82);
  diffuseColor.a = mix(diffuseColor.a, 1., v);
  fosco = max(fosco, v);
}`;

const PINTURA = /* glsl */ `
if (!gl_FrontFacing) { 
  // Avesso: forro da cabine e manta do capô.
  vec2 gomo = abs(fract(q.xy * vec2(7., 6.)) - .5);
  diffuseColor.rgb = mix(vec3(.012), vec3(.13) * (.35 + 1.1 * smoothstep(.5, .3, max(gomo.x, gomo.y))), step(.96, q.x));
  fosco = 1.;
  }
else {
  float baco = uRiscos.x * (1. - smoothstep(-.02, .02, vP.z - uRiscos.y + (ru(q * 3.) - .5) * .07));
  float risco = texture2D(uRiscosMapa, q.xy * .92 + q.z * .35).r * baco;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .7 + vec3(.045, .05, .058), baco * .75);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .64, .7), risco * .6);
  nevoa = max(baco * .2, uMacro * .075);
  // Perto do chão chega menos luz.
  diffuseColor.rgb *= mix(.3, 1., smoothstep(.05, .95, q.z));
  ${POEIRA}
  ${FERRO}
  ${CERA}
}`;

const VIDRO = /* glsl */ `
if (uDentro > .5) {
  vec2 a = vec2(q.y - .56, (q.z - .93) * 1.75), b = vec2(q.y + .10, (q.z - .93) * 1.75);
  float limpo = max(smoothstep(.07, .09, length(a)) * smoothstep(.672, .648, length(a)),
                    smoothstep(.07, .09, length(b)) * smoothstep(.612, .588, length(b)));
  float p = ru(q * 9.) * .4 + ru(q * 23.) * .25 + ru(q * 130.) * .45;
  p = mix(.06, .66, smoothstep(.34, .74, p)) * (1. - limpo * .94);
  diffuseColor = vec4(vec3(.36, .3, .23), p * step(q.x, uPoeira) * step(-5., uPoeira));
  fosco = 1.;
} else {
  ${POEIRA}
  diffuseColor.a = mix(diffuseColor.a, 1., fosco);
  ${CERA}
}`;

const GRAXA = /* glsl */ `
if (uGraxa > -5. && q.x > .9 && q.x < 1.74 && abs(q.y) < .69 && q.z > .42 && q.z < 1.) {
  float suja = 1. - smoothstep(-.03, .03, vP.z - uGraxa + (ru(q * 11.) - .5) * .12);
  float v = suja * mix(.55, 1., smoothstep(.3, .6, ru(q * 9.) * .4 + ru(q * 23.) * .35 + ru(q * 70.) * .25));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.05, .032, .018), vec3(.13, .09, .055), ru(q * 47.)), v * .93);
  fosco = max(fosco, v);
}`;

const TECIDO = /* glsl */ `
float painel = smoothstep(.28, .32, q.x);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02), painel);
float trama = sin((q.x + q.z) * 1100.) * sin(q.y * 1100.);
float perto = 1. - smoothstep(.12, .4, max(fwidth(q.y * 1100.), fwidth((q.x + q.z) * 1100.)) / 3.14);
diffuseColor.rgb *= 1. + trama * .22 * perto;
if (uBanco > -5.) {
  float suja = 1. - smoothstep(-.006, .006, vP.z - uBanco + (ru(q * 60.) - .5) * .01);
  float m = ru(q * 5. + 2.) * .5 + ru(q * 11.) * .3 + ru(q * 40.) * .2;
  float v = suja * mix(.5, .97, smoothstep(.34, .6, m)) * (1. - painel);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105, .066, .036), v);
}`;

type Receita = {
  cor: [number, number, number];
  aspereza: number;
  metal?: number;
  luz?: number;
  efeito?: string;
};
const FORA = POEIRA + FERRO;
const RECEITAS: Record<string, Receita> = {
  pintura: { cor: [0.022, 0.075, 0.235], aspereza: 0.38, efeito: PINTURA },
  capo: { cor: [0.022, 0.075, 0.235], aspereza: 0.38, efeito: PINTURA },
  vidro: { cor: [0.01, 0.013, 0.016], aspereza: 0.03, efeito: VIDRO },
  borracha: { cor: [0.008, 0.008, 0.009], aspereza: 0.42, efeito: POEIRA + CERA },
  fresta: { cor: [0.004, 0.004, 0.004], aspereza: 0.8, efeito: GRAXA },
  plastico: { cor: [0.016, 0.017, 0.018], aspereza: 0.55, efeito: FORA },
  grade: { cor: [0.007, 0.007, 0.008], aspereza: 0.4, efeito: POEIRA },
  farol: { cor: [0.03, 0.035, 0.04], aspereza: 0.06, efeito: POEIRA },
  projetor: { cor: [0.75, 0.8, 0.85], aspereza: 0.08, metal: 1, efeito: POEIRA },
  led: { cor: [1, 0.97, 0.9], aspereza: 0.3, luz: 5, efeito: POEIRA },
  lanterna: { cor: [0.2, 0.002, 0.004], aspereza: 0.1, efeito: POEIRA },
  ledtras: { cor: [1, 0.02, 0.02], aspereza: 0.3, luz: 2, efeito: POEIRA },
  pneu: { cor: [0.011, 0.011, 0.012], aspereza: 0.72, efeito: FORA },
  roda: { cor: [0.62, 0.64, 0.67], aspereza: 0.22, metal: 1, efeito: FORA },
  disco: { cor: [0.25, 0.25, 0.26], aspereza: 0.4, metal: 1 },
  placa: { cor: [0.75, 0.76, 0.78], aspereza: 0.4, efeito: POEIRA },
  texto: { cor: [0.01, 0.012, 0.02], aspereza: 0.5, efeito: POEIRA },
  estofado: { cor: [0.34, 0.33, 0.31], aspereza: 0.95, efeito: TECIDO },
  costura: { cor: [0.4, 0.012, 0.016], aspereza: 0.6 },
  corpo: { cor: [0.02, 0.02, 0.022], aspereza: 0.4 },
  detalhe: { cor: [0.6, 0.012, 0.01], aspereza: 0.3 },
  boina: { cor: [0.85, 0.3, 0.02], aspereza: 0.9 },
  aco: { cor: [0.6, 0.6, 0.62], aspereza: 0.25, metal: 1 },
};
const DUAS_FACES = new Set([
  "pintura",
  "capo",
  "vidro",
  "fresta",
  "plastico",
  "borracha",
  "estofado",
]);

/** O material de uma peça do carro ou de uma ferramenta, pelo nome que ela tem no arquivo. */
export function criarPeca(nome: string, c: Controles) {
  const r = RECEITAS[nome] ?? { cor: [0.2, 0.2, 0.2], aspereza: 0.6 };
  const base = { color: new Color(...r.cor), roughness: r.aspereza, metalness: r.metal ?? 0 };
  const verniz = nome === "pintura" || nome === "capo";
  const m = verniz
    ? new MeshPhysicalMaterial({
        ...base,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        specularIntensity: 0.4,
      })
    : new MeshStandardMaterial(base);
  if (r.luz) {
    m.emissive.copy(m.color);
    m.emissiveIntensity = r.luz;
  }
  if (DUAS_FACES.has(nome)) m.side = DoubleSide;
  if (nome === "vidro") {
    m.transparent = true;
    m.opacity = 0.94;
  }
  return vestir(m, c, {
    cor: r.efeito ?? "",
    chave: `peca-${nome}`,
    noCarro: nome === "capo" ? `position + vec3(${DOBRADICA.x}, ${DOBRADICA.y}, 0.)` : "position",
    normal:
      nome === "estofado"
        ? "normal = normalize(normal + vec3(dFdx(trama), dFdy(trama), 0.) * -.12 * perto);"
        : "",
  });
}

/** Motor: cor por vértice, com a aspereza no canal alfa. */
export const criarMotor = (metal: boolean, c: Controles) =>
  vestir(new MeshStandardMaterial({ vertexColors: true, metalness: metal ? 1 : 0 }), c, {
    cor: `aspero = vColor.a;\n${GRAXA}`,
    chave: `motor-${metal}`,
  });

/** Paredes, teto e fachada: luz gravada no Blender mais o reflexo do ambiente. */
export const criarLoja = (luz: Texture, c: Controles) =>
  vestir(
    new MeshStandardMaterial({
      vertexColors: true,
      lightMap: luz,
      lightMapIntensity: 16 * Math.PI,
    }),
    c,
    { cor: "aspero = max(vColor.a, .12);", gravada: true, chave: "loja" },
  );

/** Piso de placas caneladas, com o xadrez vermelho perto das paredes e poças d'água. */
export const criarPiso = (luz: Texture, c: Controles) =>
  vestir(new MeshStandardMaterial({ lightMap: luz, lightMapIntensity: 16 * Math.PI }), c, {
    gravada: true,
    chave: "piso",
    cor: /* glsl */ `
      vec2 placa = q.xy / .4, casa = floor(placa), dentro = fract(placa);
      float par = mod(casa.x + casa.y, 2.);
      float vermelho = par * step(1.6, abs(q.y));
      float canal = (par > .5 ? dentro.x : dentro.y) * 14.;
      float nitido = 1. - smoothstep(.18, .55, fwidth(canal));
      float onda = sin(canal * 6.2832);
      vec2 junta = min(dentro, 1. - dentro);
      float fresta = 1. - smoothstep(.0, .012 + fwidth(placa.x) * .5, min(junta.x, junta.y));
      diffuseColor.rgb = mix(vec3(.034), vec3(.27, .009, .009), vermelho) * (1. - .55 * nitido * smoothstep(.2, -.8, onda)) * (1. - .7 * fresta);
      float poca = smoothstep(.46, .6, ru(q * .9) * .65 + ru(q * 2.7) * .35);
      aspero = mix(mix(.42, .32, nitido), .15, poca);`,
    normal: /* glsl */ `
      vec3 inclina = (par > .5 ? vec3(1., 0., 0.) : vec3(0., 0., 1.)) * cos(canal * 6.2832) * .3 * nitido * (1. - .88 * poca);
      normal = normalize(normal + (viewMatrix * vec4(inclina, 0.)).xyz);`,
  });

export const criarTubos = () => new MeshBasicMaterial({ color: new Color(26, 25.4, 24.6) });

/** Espuma: cai sobre o carro no caminho até a lavagem e some onde o jato já passou. */
export const criarEspuma = (c: Controles) =>
  vestir(new MeshStandardMaterial({ color: new Color(0.62, 0.64, 0.66), roughness: 1 }), c, {
    chave: "espuma",
    inicio: "uniform vec2 uEspuma;",
    vertice: "transformed -= objectNormal * .05 * (1. - uEspuma.x);",
    cor: /* glsl */ `
      float grao = ru(q * 60.) * .6 + ru(q * 140.) * .4;
      float falta = q.x - uEspuma.y + (ru(q * 9.) - .5) * .24 + (grao - .5) * .16;
      float caiu = q.z - mix(1.75, -.1, uEspuma.x) + (ru(q * vec3(8., 8., 2.)) - .5) * .5;
      if (falta > 0. || caiu < 0. || uEspuma.x <= 0.) discard;
      vec3 b = vP * 27.;
      float monte = ru(b);
      vec3 sobe = vec3(ru(b + vec3(.4, 0., 0.)), ru(b + vec3(0., .4, 0.)), ru(b + vec3(0., 0., .4))) - monte;
      float fundo = smoothstep(.2, .75, monte * .7 + grao * .3);
      diffuseColor.rgb *= mix(.55, 1.05, fundo);`,
    normal: "normal = normalize(normal - (viewMatrix * vec4(sobe, 0.)).xyz * 1.5);",
    brilho:
      "totalEmissiveRadiance += vec3(.2, .215, .235) * mix(.45, 1., fundo) * mix(.3, 1., smoothstep(-.6, .9, (vec4(normal, 0.) * viewMatrix).y));",
  });

/** Pano de microfibra. */
export const criarPano = (c: Controles) =>
  vestir(
    new MeshStandardMaterial({ color: new Color(0.8, 0.42, 0.01), roughness: 1, side: DoubleSide }),
    c,
    {
      chave: "pano",
      cor: "float felpa = ru(q * 330.) * .5 + ru(q * 520.) * .5; diffuseColor.rgb *= .8 + .34 * felpa;",
      normal:
        "normal = normalize(normal + (vec3(ru(q * 330.), ru(q * 330. + 9.), 0.5) - .5) * .2);",
    },
  );

/** Gota sobre a pintura vitrificada: a cor do carro por dentro, espelho por fora. */
export const criarGota = (c: Controles) =>
  vestir(
    new MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0,
    }),
    c,
    {
      chave: "gota",
      inicio: "uniform vec2 uGotas;\nattribute vec4 aGota;",
      vertice: /* glsl */ `
      float cai = smoothstep(0., .16 + .12 * aGota.w, aGota.y - uGotas.x);
      float tam = cai * (1. - smoothstep(aGota.w * .5, aGota.w * .5 + .5, uGotas.y));
      transformed *= tam * (1. + .25 * sin(cai * 9.) * (1. - cai));`,
      cor: "diffuseColor.rgb = uCor * 1.1;",
      brilho: /* glsl */ `
      float borda = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
      totalEmissiveRadiance += (uCor * 1.6 + .01) * smoothstep(-.2, .9, -normal.y + .4 * borda) * (1. - borda * .6);`,
    },
  );

export const criarAcrilico = () =>
  new MeshStandardMaterial({
    color: 0x20262b,
    roughness: 0.05,
    envMapIntensity: 2,
    transparent: true,
    opacity: 0.5,
    side: DoubleSide,
    depthWrite: false,
  });

/** Água sob pressão ou vapor: grãos que saem do bico, batem na lataria e espirram. */
export const criarJato = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: {
      uBico: { value: new Vector3() },
      uAlvo: { value: new Vector3(1, 0, 0) },
      uNormal: { value: new Vector3(0, 1, 0) },
      uTempo: { value: 0 },
      uForca: { value: 0 },
      uAltura: { value: 800 },
      /** velocidade, abertura, tamanho do grão (m), opacidade */
      uTipo: { value: new Vector4() },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aAcaso;
      uniform vec3 uBico, uAlvo, uNormal; uniform float uTempo, uForca, uAltura; uniform vec4 uTipo;
      varying float vA;
      void main(){
        float vida = fract(aAcaso.x + uTempo * uTipo.x * (.8 + .4 * aAcaso.y));
        vec3 eixo = uAlvo - uBico, d = normalize(eixo);
        vec3 l = normalize(cross(d, vec3(0., 1., 0.))), c = cross(l, d);
        vec2 r = (aAcaso.yz - .5) * 2.;
        float ida = .4;
        vec3 p; float a, tam;
        // O leque é estreito de um lado e aberto do outro, como o bico de verdade.
        vec3 abre = (l * r.x * .22 + c * r.y) * uTipo.y;
        if (vida < ida) { float k = vida / ida; p = uBico + eixo * k + abre * k; a = .85 - .3 * k; tam = mix(.5, 1., k); }
        else {
          float k = (vida - ida) / (1. - ida);
          vec3 fora = normalize(uNormal + (vec3(aAcaso.w, aAcaso.y, aAcaso.z) - .5) * 2.1);
          p = uAlvo + abre + fora * k * (.12 + .5 * aAcaso.w) * (uTipo.y * 4. + .2); p.y -= k * k * .35 * step(.5, uTipo.w);
          a = (1. - k) * .7; tam = 1. + 1.4 * k;
        }
        vA = a * uForca * uTipo.w;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uTipo.z * tam * (.5 + aAcaso.w) * uAltura * projectionMatrix[1][1] / -mv.z, 1., 160.);
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main(){
        float d = length(gl_PointCoord - .5) * 2.;
        float a = smoothstep(1., .1, d) * vA;
        if (a < .01) discard;
        gl_FragColor = vec4(vec3(.86, .92, .96), a);
      }`,
  });

/** O leque contínuo de água entre o bico e a lataria, feito de fios que correm. */
export const criarLeque = (uniforms: Record<string, { value: unknown }>) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms,
    vertexShader: /* glsl */ `
      uniform vec3 uBico, uAlvo; uniform vec4 uTipo;
      varying vec2 vU;
      void main(){
        vU = uv;
        vec3 d = normalize(uAlvo - uBico), c = normalize(cross(normalize(cross(d, vec3(0., 1., 0.))), d));
        vec3 p = mix(uBico, uAlvo, uv.y) + c * (uv.x - .5) * 2. * mix(.012, uTipo.y, uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTempo, uForca; uniform vec4 uTipo;
      varying vec2 vU;
      float ac(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(ac(i), ac(i + vec2(1., 0.)), f.x), mix(ac(i + vec2(0., 1.)), ac(i + 1.), f.x), f.y); }
      void main(){
        float fio = ru(vec2(vU.x * 46., vU.y * 5. - uTempo * 26.)) * .6 + ru(vec2(vU.x * 110., vU.y * 11. - uTempo * 41.)) * .4;
        float borda = smoothstep(0., .12, vU.x) * smoothstep(1., .88, vU.x);
        float a = mix(.75, .28, vU.y) * smoothstep(.3, .75, fio) * borda * uForca * smoothstep(.3, .6, uTipo.w);
        gl_FragColor = vec4(vec3(.82, .89, .94), a);
      }`,
  });

/** Sombra de contato: uma mancha macia no formato do carro, sem mapa de sombra. */
export const criarSombra = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: /* glsl */ `
      varying vec2 p;
      float caixa(vec2 q, vec2 b, float r){ vec2 d = abs(q) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
      void main(){
        float d = caixa(p, vec2(1.9, .84), .35);
        float perto = 1. - smoothstep(-.34, .12, d);
        float longe = 1. - smoothstep(-.3, 1., d);
        gl_FragColor = vec4(0., 0., 0., .8 * perto * perto + .5 * longe * longe);
      }`,
  });

export const soltar = (m: Material | Material[]) =>
  (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
