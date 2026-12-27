import {
  BoxGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  BackSide,
  type WebGLRenderer,
} from "three";

type Receita = {
  cor: [number, number, number];
  aspereza: number;
  metal?: number;
  verniz?: boolean;
  luz?: number;
};

/** Um material para cada peça do modelo; os nomes são os do arquivo carro.glb. */
const RECEITAS: Record<string, Receita> = {
  pintura: { cor: [0.46, 0.004, 0.008], aspereza: 0.45, verniz: true },
  capo: { cor: [0.46, 0.004, 0.008], aspereza: 0.45, verniz: true },
  vidro: { cor: [0.012, 0.017, 0.022], aspereza: 0.04 },
  borracha: { cor: [0.008, 0.008, 0.009], aspereza: 0.45 },
  fresta: { cor: [0.003, 0.003, 0.003], aspereza: 0.9 },
  plastico: { cor: [0.018, 0.019, 0.021], aspereza: 0.62 },
  grade: { cor: [0.007, 0.007, 0.008], aspereza: 0.5 },
  farol: { cor: [0.03, 0.035, 0.04], aspereza: 0.08 },
  projetor: { cor: [0.75, 0.8, 0.85], aspereza: 0.08, metal: 1 },
  led: { cor: [1, 0.97, 0.9], aspereza: 0.3, luz: 1.6 },
  lanterna: { cor: [0.16, 0.002, 0.004], aspereza: 0.1 },
  ledtras: { cor: [1, 0.02, 0.02], aspereza: 0.3, luz: 1.3 },
  pneu: { cor: [0.013, 0.013, 0.014], aspereza: 0.82 },
  roda: { cor: [0.62, 0.64, 0.67], aspereza: 0.26, metal: 1 },
  disco: { cor: [0.25, 0.25, 0.26], aspereza: 0.4, metal: 1 },
  placa: { cor: [0.85, 0.86, 0.88], aspereza: 0.4 },
  texto: { cor: [0.01, 0.02, 0.08], aspereza: 0.5 },
  motor: { cor: [0.035, 0.037, 0.04], aspereza: 0.55 },
  metal: { cor: [0.55, 0.57, 0.6], aspereza: 0.35, metal: 1 },
  estofado: { cor: [0.06, 0.054, 0.052], aspereza: 0.8 },
  costura: { cor: [0.5, 0.015, 0.02], aspereza: 0.6 },
};

/** Onde o capô gira, no espaço do carro. A malha dele fica centrada aqui. */
export const DOBRADICA = { x: 0.95, y: 0.985 };

/** Peças do lado de fora, que pegam poeira. */
export const PEGA_POEIRA = new Set(
  "pintura capo vidro borracha plastico grade farol projetor led lanterna ledtras pneu roda placa texto".split(
    " ",
  ),
);

const RUIDO = /* glsl */ `
varying float vLimpo;
varying vec3 vNoCarro;
float acaso(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(acaso(i), acaso(i + vec3(1,0,0)), f.x), mix(acaso(i + vec3(0,1,0)), acaso(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(acaso(i + vec3(0,0,1)), acaso(i + vec3(1,0,1)), f.x), mix(acaso(i + vec3(0,1,1)), acaso(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;

/** Poeira onde não foi lavado, espuma na borda da esponja, brilho no resto. */
const POEIRA = /* glsl */ `
#include <color_fragment>
float grosso = ruido(vNoCarro * 5.) * .6 + ruido(vNoCarro * 17.) * .4;
float miudo = ruido(vNoCarro * 70.);
float bolha = ruido(vNoCarro * 42.) * .6 + ruido(vNoCarro * 95.) * .4;
float lavado = vLimpo + (grosso - .5) * 1.6 * vLimpo * (1. - vLimpo);
float limpeza = smoothstep(.56, .66, lavado);
float espuma = smoothstep(.16, .34, lavado + (bolha - .5) * .3) * (1. - smoothstep(.52, .7, lavado + (bolha - .5) * .34));
float barro = smoothstep(.75, .15, vNoCarro.y + (grosso - .5) * .7);
float poeira = (1. - limpeza) * clamp(.8 + .16 * grosso + .1 * barro + (miudo - .5) * .16, 0., 1.);
vec3 corPoeira = mix(vec3(.43, .335, .215), vec3(.19, .125, .07), barro * .8) * (.8 + .4 * miudo);
diffuseColor.rgb = mix(diffuseColor.rgb, corPoeira, poeira);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .92, .95) * (.78 + .3 * bolha), espuma);
float fosco = max(poeira, espuma * .8);
diffuseColor.a = mix(diffuseColor.a, 1., fosco);
`;

function empoeirar(material: MeshStandardMaterial, noCarro: string) {
  const verniz = material instanceof MeshPhysicalMaterial;
  material.customProgramCacheKey = () => noCarro;
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float limpo;\nvarying float vLimpo;\nvarying vec3 vNoCarro;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\nvLimpo = limpo;\nvNoCarro = ${noCarro};`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${RUIDO}`)
      .replace("#include <color_fragment>", POEIRA)
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, fosco);",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - fosco;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1. - fosco * .8;",
      );
    if (verniz)
      s.fragmentShader = s.fragmentShader.replace(
        "#include <lights_physical_fragment>",
        "#include <lights_physical_fragment>\nmaterial.clearcoat *= 1. - fosco;",
      );
  };
}

export function criarMaterial(nome: string) {
  const r = RECEITAS[nome] ?? { cor: [0.2, 0.2, 0.2], aspereza: 0.6 };
  const base = {
    color: new Color().setRGB(...r.cor),
    roughness: r.aspereza,
    metalness: r.metal ?? 0,
  };
  const material = r.verniz
    ? new MeshPhysicalMaterial({
        ...base,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        specularIntensity: 0.3,
      })
    : new MeshStandardMaterial(base);
  if (r.luz) {
    material.emissive.copy(material.color);
    material.emissiveIntensity = r.luz;
  }
  if (["pintura", "capo", "fresta", "plastico", "borracha"].includes(nome))
    material.side = DoubleSide;
  if (nome === "vidro") {
    material.transparent = true;
    material.opacity = 0.93;
  }
  if (PEGA_POEIRA.has(nome))
    empoeirar(
      material,
      nome === "capo" ? `position + vec3(${DOBRADICA.x}, ${DOBRADICA.y}, 0.)` : "position",
    );
  return material;
}

/** O que a pintura reflete: o teto da loja, com os LEDs em zigue-zague e a faixa vermelha. */
export function criarReflexo(gl: WebGLRenderer) {
  const cena = new Scene();
  const caixa = new BoxGeometry();
  const luz = (r: number, g: number, b: number) =>
    new MeshBasicMaterial({ color: new Color().setRGB(r, g, b), toneMapped: false });
  const bloco = (m: MeshBasicMaterial, p: number[], t: number[]) => {
    const o = new Mesh(caixa, m);
    o.position.fromArray(p);
    o.scale.fromArray(t);
    cena.add(o);
  };
  const parede = luz(0.3, 0.4, 0.47);
  parede.side = BackSide;
  bloco(parede, [0, 1.6, 0], [15, 6, 13]);
  bloco(luz(0.2, 0.25, 0.28), [0, -1, 0], [14.9, 0.1, 12.9]);
  bloco(luz(0.05, 0.055, 0.065), [0, 4.3, 0], [13, 0.1, 9]);
  const faixa = luz(0.75, 0.03, 0.04);
  bloco(faixa, [0, 3.6, -5.2], [13, 0.5, 0.1]);
  bloco(faixa, [0, 3.6, 5.2], [13, 0.5, 0.1]);

  const fileiras = 7;
  const passos = 14;
  const tubos = new InstancedMesh(caixa, luz(19, 20, 21), fileiras * passos);
  const o = new Object3D();
  for (let f = 0; f < fileiras; f++)
    for (let p = 0; p < passos; p++) {
      const lado = p % 2 ? 1 : -1;
      o.position.set((p - (passos - 1) / 2) * 0.86, 4.15, (f - (fileiras - 1) / 2) * 1.2);
      o.rotation.y = lado * 0.52;
      o.scale.set(0.98, 0.05, 0.13);
      o.updateMatrix();
      tubos.setMatrixAt(f * passos + p, o.matrix);
    }
  cena.add(tubos);

  const gerador = new PMREMGenerator(gl);
  const alvo = gerador.fromScene(cena, 0, 0.1, 40, { size: 512 });
  gerador.dispose();
  caixa.dispose();
  tubos.dispose();
  return alvo;
}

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
        float d = caixa(p, vec2(1.86, .8), .35);
        float perto = 1. - smoothstep(-.34, .16, d);
        float longe = 1. - smoothstep(-.3, .95, d);
        gl_FragColor = vec4(.02, .06, .1, .62 * perto * perto + .3 * longe * longe);
      }`,
  });
