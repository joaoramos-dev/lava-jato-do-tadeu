import {
  CanvasTexture,
  Color,
  Data3DTexture,
  DataTexture,
  DoubleSide,
  FrontSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  type Material,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoBlending,
  RedFormat,
  RepeatWrapping,
  ShaderChunk,
  ShaderMaterial,
  SRGBColorSpace,
  type Texture,
  Vector2,
  Vector3,
} from "three";
import { DOBRADICA } from "./carro";
import { criarEspelho } from "./imagem";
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

/**
 * Grão de couro, com 4 cm de lado e sem emenda: células fechadas por vincos, umas maiores que
 * as outras. Vermelho e verde inclinam a luz; azul é a altura, para sujar e abrir o brilho.
 */
function criarCouro() {
  const lado = 256;
  const casas = 30;
  let s = 11;
  const acaso = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  const semente = Array.from({ length: casas * casas }, () => [acaso(), acaso(), acaso()] as const);
  const alto = new Float32Array(lado * lado);
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++) {
      const [u, v] = [(x / lado) * casas, (y / lado) * casas];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      let [a, b] = [9, 9];
      for (let n = -1; n <= 1; n++)
        for (let m = -1; m <= 1; m++) {
          const [cx, cy] = [(i + m + casas) % casas, (j + n + casas) % casas];
          const [px, py, peso] = semente[cy * casas + cx] ?? [0, 0, 0];
          const d = Math.hypot(i + m + px - u, j + n + py - v) - peso * 0.22;
          if (d < a) [a, b] = [d, a];
          else if (d < b) b = d;
        }
      const beira = Math.min(1, (b - a) / 0.34);
      // Cada célula é uma almofadinha: sobe rápido na beira e fica quase plana no meio.
      alto[y * lado + x] = beira * (2 - beira) * (0.86 + 0.14 * Math.max(0, 1 - a));
    }
  const dados = new Uint8Array(lado * lado * 4);
  const h = (x: number, y: number) => alto[((y + lado) % lado) * lado + ((x + lado) % lado)] ?? 0;
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++) {
      const o = (y * lado + x) * 4;
      dados[o] = 127.5 + 127.5 * Math.tanh((h(x - 1, y) - h(x + 1, y)) * 1.2);
      dados[o + 1] = 127.5 + 127.5 * Math.tanh((h(x, y - 1) - h(x, y + 1)) * 1.2);
      dados[o + 2] = 255 * h(x, y);
      dados[o + 3] = 255;
    }
  const t = new DataTexture(dados, lado, lado);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Valores que todos os materiais leem. `atualizar` traduz o estado da visita para cá. */
export function criarControles() {
  const espelho = criarEspelho();
  const u = {
    ...espelho,
    uCouro: { value: criarCouro() },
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
    /** quanta água e quanta terra há no chão */
    uChao: { value: new Vector2() },
    /** a câmera está a um palmo da pintura */
    uMacro: { value: 0 },
  };
  return {
    u,
    espelho,
    atualizar(e: Estado, tempo: number) {
      u.uTempo.value = tempo;
      u.uPoeira.value = e.poeira;
      u.uEspuma.value.set(e.espuma.cobre, e.espuma.corte);
      u.uFerro.value.set(e.ferro.quanto, e.ferro.corte);
      u.uRiscos.value.set(e.riscos.quanto, e.riscos.corte);
      u.uCera.value.set(e.cera.quanto, e.cera.corte);
      u.uGotas.value.set(e.gotas.corte, e.gotas.sai);
      u.uGraxa.value = e.graxa;
      u.uBanco.value = e.banco;
      u.uMacro.value = e.macro;
      u.uChao.value.set(e.chao.agua, e.chao.terra);
      u.uDentro.value = e.dentro ? 1 : 0;
    },
    soltar() {
      u.uRuido.value.dispose();
      u.uRiscosMapa.value.dispose();
      u.uCouro.value.dispose();
    },
  };
}
export type Controles = ReturnType<typeof criarControles>;

const COMUM = /* glsl */ `
varying vec3 vP;
varying vec3 vMundo;
varying vec3 vN;
varying vec2 vDado;
uniform highp sampler3D uRuido;
uniform sampler2D uRiscosMapa, uCouro, uEspelhoMapa;
uniform mat4 uEspelhoVer;
uniform float uEspelho;
uniform vec2 uChao;
uniform float uPoeira, uMacro, uGraxa, uBanco, uDentro, uTempo;
uniform vec2 uEspuma, uFerro, uCera, uGotas, uRiscos;
uniform vec3 uCor;
float ru(vec3 p){ return texture(uRuido, p / 32.).r; }
/** Quatro acasos de uma vez para a mesma semente, sem seno. */
vec4 ac4(float n){
  vec4 p = fract(n * vec4(.1031, .1030, .0973, .1099));
  p += dot(p, p.wzxy + 33.33);
  return fract((p.xxyz + p.yzzw) * p.zywx);
}
/** Pingos espalhados: um por casa de uma grade, cada um com o seu tamanho. */
float pingos(vec3 p, float quantos){
  vec3 casa = floor(p);
  vec4 a = ac4(dot(casa, vec3(1., 57., 113.)) + 4096.);
  if (a.x < 1. - quantos) return 0.;
  float raio = .08 + .26 * a.y * a.y;
  return smoothstep(raio, raio * .45, length(fract(p) - .5 - (a.yzw - .5) * .34));
}
/** O grão do couro visto pelos três lados: inclinação em xyz e, em w, a altura. */
vec4 couro(vec3 p, vec3 lado, vec3 dx, vec3 dy){
  vec3 w = max(pow(abs(lado), vec3(4.)) - .1, 0.); w /= w.x + w.y + w.z;
  vec4 r = vec4(0.);
  if (w.x > .0) { vec3 t = textureGrad(uCouro, p.yz, dx.yz, dy.yz).rgb; r += w.x * vec4(0., t.xy * 2. - 1., t.z); }
  if (w.y > .0) { vec3 t = textureGrad(uCouro, p.xz, dx.xz, dy.xz).rgb; r += w.y * vec4(t.x * 2. - 1., 0., t.y * 2. - 1., t.z); }
  if (w.z > .0) { vec3 t = textureGrad(uCouro, p.xy, dx.xy, dy.xy).rgb; r += w.z * vec4(t.xy * 2. - 1., 0., t.z); }
  return r;
}
/** 1 antes da linha, 0 depois; o ruído que quebra a borda só é lido em cima dela. */
float ate(float d, float borda, float treme, vec3 p){
  float faixa = borda + treme * .5;
  if (abs(d) > faixa) return step(d, 0.);
  return 1. - smoothstep(-borda, borda, d + (ru(p) - .5) * treme);
}
/** Inclina a normal conforme a altura muda de um ponto da tela para o vizinho. */
vec3 relevo(vec3 n, float h){
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), a = cross(dy, n), b = cross(n, dx);
  float det = dot(dx, a);
  vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b);
  return normalize(abs(det) * n - g);
}
// Reflexo com a profundidade certa: o raio bate nas paredes da loja, não no infinito.
vec3 naLoja(vec3 r){
  const vec3 A = vec3(-6.4, -.02, -3.3), B = vec3(6.2, 3.46, 3.3);
  if (any(lessThan(vMundo, A - .05)) || any(greaterThan(vMundo, B + .05))) return r;
  vec3 s = mix(vec3(-1.), vec3(1.), step(0., r)) * max(abs(r), 1e-4);
  vec3 f = max((A - vMundo) / s, (B - vMundo) / s);
  return vMundo + s * min(f.x, min(f.y, f.z)) - vec3(0., 1.1, 0.);
}
// Lá dentro quem cerca é a cabine: a luz entra pelas janelas e o resto é forro e painel.
vec3 naCabine(vec3 r){
  const vec3 A = vec3(-1.55, .36, -.76), B = vec3(.95, 1.44, .76);
  vec3 p = clamp(vMundo, A + .02, B - .02);
  vec3 s = mix(vec3(-1.), vec3(1.), step(0., r)) * max(abs(r), 1e-4);
  vec3 f = max((A - p) / s, (B - p) / s);
  return p + s * min(f.x, min(f.y, f.z)) - vec3(-.2, 1.1, 0.);
}
`;
const reflexo = (caixa: "naLoja" | "naCabine") =>
  ShaderChunk.envmap_physical_pars_fragment.replaceAll(
    "envMapRotation * reflectVec",
    `${caixa}( reflectVec )`,
  );

/** O piso mostra a loja de cabeça para baixo; quanto mais áspero, mais borrada. */
const PISO_ESPELHO = /* glsl */ `radiance += iblRadiance;
if (uEspelho > 0.) {
  vec4 onde = uEspelhoVer * vec4(vMundo, 1.);
  vec2 torto = (normal - nonPerturbedNormal).xy * vec2(-.05, .16);
  vec2 v = onde.xy / onde.w + torto;
  // Borracha molhada borra a luz e a estica na direção de quem olha.
  float andar = clamp(material.roughness * 7.5 + .4, 1.8, 5.);
  vec2 abre = exp2(andar) / vec2(textureSize(uEspelhoMapa, 0));
  // Cada ponto começa de um lugar: as amostras viram granulado, não cópias da lâmpada.
  float sorte = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  vec3 e = vec3(0.);
  float peso = 0.;
  for (int i = 0; i < 6; i++) {
    float t = (float(i) + sorte) / 3. - 1., w = 1. - t * t * .9;
    e += w * textureLod(uEspelhoMapa, v + abre * vec2(1.3 * sin(float(i) * 2.4 + sorte * 6.28), t * 4.5), andar).rgb;
    peso += w;
  }
  e /= peso;
  float forte = dot(e, vec3(.2126, .7152, .0722));
  // Devolve menos cor do que um espelho de vidro, e quase nada visto de cima.
  float raso = 1. - saturate(dot(nonPerturbedNormal, normalize(vViewPosition)));
  e = mix(vec3(forte), e, .55) / (1. + .22 * forte) * mix(.15, 1., smoothstep(.3, .8, raso));
  radiance = mix(radiance, e, uEspelho);
}`;

/** A luz da loja já está gravada no piso: a sombra do mapa só tira a parte da lâmpada de apoio. */
const PISO_SOMBRA = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow ds = directionalLightShadows[0];
  float clara = getShadow(directionalShadowMap[0], ds.shadowMapSize, ds.shadowIntensity, ds.shadowBias, ds.shadowRadius, vDirectionalShadowCoord[0]);
  reflectedLight.indirectDiffuse *= mix(1., clara, clamp(directionalLights[0].color.g * .22, 0., .6));
#endif`;
const SEM_LUZ_DOBRADA = ShaderChunk.lights_fragment_maps.replace(
  "irradiance += getIBLIrradiance( geometryNormal );",
  "",
);

/** Cantos e encontros recebem menos luz do ambiente e refletem menos. */
const OCLUSAO = /* glsl */ `
float refleteOc = clamp(pow(clamp(dot(normal, normalize(vViewPosition)), 0., 1.) + oclusao, exp2(-16. * material.roughness - 1.)) - 1. + oclusao, 0., 1.);
reflectedLight.indirectDiffuse *= oclusao;
reflectedLight.indirectSpecular *= refleteOc;
reflectedLight.directDiffuse *= mix(.25, 1., oclusao);
reflectedLight.directSpecular *= oclusao;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect *= smoothstep(0., .75, oclusao);
clearcoatSpecularDirect *= oclusao;
#endif`;

type Vestir = {
  /** a malha traz, por vértice, quanto da luz do ambiente chega ali e de que matéria ela é */
  dado?: boolean;
  /** roda depois da cor: mexe em diffuseColor, fosco, aspereza e metal */
  cor?: string;
  normal?: string;
  brilho?: string;
  /** onde o ponto está no carro, antes de peças que se mexem */
  noCarro?: string;
  /** a luz já vem gravada: do ambiente só o reflexo */
  gravada?: boolean;
  /** reflete a cabine em volta, e não a loja */
  dentro?: boolean;
  /** espelha a cena e recebe a sombra do carro */
  piso?: boolean;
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
    dentro,
    piso,
    inicio = "",
    vertice = "",
    dado,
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
        `#include <common>
        varying vec3 vP;
        varying vec3 vMundo;
        varying vec3 vN;
        varying vec2 vDado;
        ${dado ? "attribute vec2 _dado;" : ""}
        ${inicio}`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vP = ${noCarro};
        vN = vec3(objectNormal.x, -objectNormal.z, objectNormal.y);
        vDado = ${dado ? "_dado" : "vec2(1., 0.)"};
        ${vertice}`,
      )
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
      .replace("#include <envmap_physical_pars_fragment>", reflexo(dentro ? "naCabine" : "naLoja"))
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float fosco = 0., aspero = -1., nevoa = 0., casca = 0., metal = -1., alto = 0., oclusao = vDado.x;
        vec3 torce = vec3(0.);
        vec3 q = vec3(vP.x, -vP.z, vP.y);
        float ponto = length(fwidth(q)), tipo = floor(vDado.y * 8. + .5);
        ${cor}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nif (aspero >= 0.) roughnessFactor = aspero;\nroughnessFactor = mix(roughnessFactor, .95, fosco);",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\nif (metal >= 0.) metalnessFactor = metal;\nmetalnessFactor *= 1. - fosco;",
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>\n${normal}\nif (alto != 0.) normal = relevo(normal, alto);
        if (torce != vec3(0.)) normal = normalize(normal + (viewMatrix * vec4(torce.x, torce.z, -torce.y, 0.)).xyz);`,
      )
      .replace("#include <aomap_fragment>", OCLUSAO)
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1. - fosco * .8;\n${brilho}`,
      );
    if (gravada)
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <lights_fragment_maps>",
          piso
            ? SEM_LUZ_DOBRADA.replace("radiance += iblRadiance;", PISO_ESPELHO)
            : SEM_LUZ_DOBRADA,
        )
        // A luz de apoio é só do carro; a da loja já está na textura.
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>\nreflectedLight.directDiffuse = reflectedLight.directSpecular = vec3(0.);${piso ? PISO_SOMBRA : ""}`,
        );
    if (verniz)
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <lights_physical_fragment>",
          "#include <lights_physical_fragment>\nmaterial.clearcoat *= 1. - fosco;\nmaterial.clearcoatRoughness = max(material.clearcoatRoughness, nevoa);",
        )
        // O verniz é outra camada: tem o próprio relevo, que não é o da tinta.
        .replace(
          "#include <clearcoat_normal_fragment_begin>",
          "vec3 clearcoatNormal = casca > 0. ? relevo(nonPerturbedNormal, casca * ru(q * 95.)) : nonPerturbedNormal;",
        );
  };
  return m;
}

/**
 * Barro de estrada, até a linha da água: uma película seca em tudo, crostas grossas
 * embaixo e atrás das rodas, respingos lançados por elas e escorridos de chuva.
 */
const POEIRA = /* glsl */ `
if (gl_FrontFacing && !(uDentro > .5 && abs(q.y) < .74 && q.x < 1.2) && uPoeira > -5.) {
  float sujo = ate(q.x - uPoeira, .03, .14, q * 14.);
  if (sujo > 0.) {
    float nuvem = ru(q * 2.1) * .6 + ru(q * 5.7 + 7.) * .4;
    float grumo = ru(q * 23.), grao = ru(q * 74.), po = ru(q * 210.);
    float escorre = ru(q * vec3(19., 19., 1.6) + 3.);
    vec2 daRoda = vec2(length(q.xz - vec2(1.27, .315)), length(q.xz - vec2(-1.27, .315)));
    // As rodas jogam barro para trás e para cima.
    float lanca = max(smoothstep(1.05, .38, daRoda.x) * smoothstep(1.62, 1., q.x), smoothstep(1., .38, daRoda.y) * smoothstep(-.9, -1.5, q.x));
    lanca *= smoothstep(1.05, .5, q.z) * step(.4, abs(q.y));
    float baixo = smoothstep(.98, .24, q.z);
    float crosta = smoothstep(.40, .66, nuvem * .62 + baixo * .5 + lanca * .42 + (grumo - .5) * .5 + (grao - .5) * .22 + (escorre - .5) * .22);
    float perto = max(lanca, baixo * .55);
    float salpico = max(pingos(q * 21., .25 + .7 * perto), pingos(q * 47. + 5., .2 + .75 * perto));
    float pelicula = clamp(.62 + (nuvem - .5) * .9 + (escorre - .5) * .7 + (grao - .5) * .35 + .25 * baixo, .24, .95);
    #ifdef LIMPADOR
    vec2 a = vec2(q.y - .56, (q.z - .93) * 1.75), b = vec2(q.y + .10, (q.z - .93) * 1.75);
    float varrido = q.x < .1 ? 0. : max(smoothstep(.672, .650, length(a)), smoothstep(.612, .590, length(b)));
    pelicula *= 1. - .82 * varrido; crosta *= 1. - varrido; salpico *= 1. - .6 * varrido;
    #endif
    float grosso = max(crosta, salpico * .92);
    float cobre = max(pelicula, grosso) * sujo;
    vec3 seco = mix(vec3(.235, .172, .112), vec3(.33, .255, .175), po * .5 + nuvem * .5);
    vec3 barro = mix(vec3(.072, .044, .024), vec3(.20, .135, .080), clamp(grumo * .7 + grao * .55 - .1, 0., 1.));
    // A crosta fica mais clara na beira, onde secou primeiro.
    barro = mix(barro, seco * .9, smoothstep(.95, .2, crosta) * .55);
    barro *= mix(.62, 1.12, smoothstep(.25, .7, ru(q * 11. + 4.) * .5 + grumo * .5));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(seco * .8, barro, grosso), cobre);
    fosco = max(fosco, min(1., cobre * 1.7));
    alto += sujo * (grosso * (.0035 + .0035 * grumo + .0016 * grao) + pelicula * .0003 * po);
    oclusao *= mix(1., .72 + .28 * smoothstep(.2, .6, grumo * .6 + grao * .4), grosso * sujo);
  }
}`;

/** Flocos de espuma que ainda escorrem logo atrás do jato. */
const RESTO = /* glsl */ `
if (uEspuma.x > 0. && uEspuma.y < 5. && uEspuma.y > -5.) {
  float faz = q.x - uEspuma.y;
  if (faz > -.05 && faz < .75) {
    float floco = ru(q * vec3(17., 17., 4.) + vec3(0., 0., uTempo * .5)) * .5 + ru(q * vec3(43., 43., 14.) + vec3(0., 0., uTempo)) * .3 + ru(q * 110.) * .2;
    float v = smoothstep(.0, .16, floco - mix(.40, .70, smoothstep(-.02, .6, faz)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .745, .77), v * .92);
    fosco = max(fosco, v);
    alto += v * .003;
  }
}`;

/** O removedor reage com o ferro grudado, fica roxo e escorre. Depois é enxaguado. */
const FERRO = /* glsl */ `
if (uFerro.x > 0.) {
  float resta = ate(q.x - uFerro.y, .02, .1, q * 11.);
  float roxo = 0.;
  if (resta > 0.) {
  float treme = ru(vec3(q.x * 3., 0., q.z * 9.)) - .5;
  for (float c = 0.; c < 2.; c++) {
    float lado = q.x * (24. + 21. * c) + treme * .5;
    float n = floor(lado), meio = fract(lado) - .5;
    vec4 a = ac4(n + c * 57. + 100.);
    float desce = .28 + 1.05 * a.x - q.z, corre = uFerro.x * (.1 + .5 * a.y);
    // Cada fio só existe entre o topo e a gota da ponta.
    if (a.w > .32 && desce > 0. && desce < corre + .06) {
      float larg = (.07 + .24 * a.z) * (1. - .45 * smoothstep(0., corre, desce)) * smoothstep(-.004, .10, desce);
      float fio = smoothstep(larg, larg * .5, abs(meio)) * step(desce, corre);
      float pingo = smoothstep(.05, .0, length(vec2(meio * .05, desce - corre)) - .006);
      roxo = max(roxo, max(fio, pingo));
    }
  }
  float mancha = smoothstep(.62, .74, ru(q * 52.) * .6 + ru(q * 110.) * .4);
  roxo = max(roxo, mancha * uFerro.x) * resta * smoothstep(0., .1, uFerro.x);
  }
  if (roxo > 0.) {
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.085, .004, .085), vec3(.19, .010, .17), ru(q * 60.)), roxo * .9);
  alto += roxo * .0012;
  aspero = mix(aspero < 0. ? .3 : aspero, .12, roxo);
  }
}`;

/** Película fosca de cristalizador, que o pano leva embora. */
const CERA = /* glsl */ `
if (uCera.x > 0. && uCera.y > -5.) {
  float resta = ate(q.x - uCera.y, .012, .05, q * vec3(6., 6., 18.));
  float pele = ru(q * vec3(9., 9., 26.)) * .5 + ru(q * vec3(31., 31., 60.)) * .3 + ru(q * 120.) * .2;
  // Aplicada em círculos: as passadas do aplicador ficam marcadas na película.
  float passada = texture2D(uRiscosMapa, vec2(q.x, q.z + q.y) * .42, 2.5).r;
  float v = resta * uCera.x * mix(.52, .93, smoothstep(.3, .72, pele)) * (.86 + .5 * passada);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .51, .53), v * .82);
  diffuseColor.a = mix(diffuseColor.a, 1., v);
  fosco = max(fosco, v);
}`;

const PINTURA = /* glsl */ `
if (!gl_FrontFacing) {
  // Avesso: forro da cabine, chapa por dentro e manta do capô.
  vec2 gomo = abs(fract(q.xy * vec2(7., 6.)) - .5);
  float manta = .13 * (.35 + 1.1 * smoothstep(.5, .3, max(gomo.x, gomo.y)));
  float forro = .30 * (.86 + .28 * ru(q * 160.)) * smoothstep(.98, 1.12, q.z) * mix(.55, 1., smoothstep(.72, .5, abs(q.y)));
  diffuseColor.rgb = q.x > .96 ? vec3(manta) : vec3(1., .985, .94) * forro + .01;
  fosco = 1.; oclusao = 1.;
} else {
  if (uRiscos.x > 0.) {
  float baco = uRiscos.x * ate(vP.z - uRiscos.y, .02, .07, q * 3.);
  float risco = texture2D(uRiscosMapa, q.xy * .92 + q.z * .35).r * baco;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .7 + vec3(.045, .05, .058), baco * .75);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .64, .7), risco * .6);
  nevoa = baco * .2;
  }
  nevoa = max(nevoa, uMacro * .075);
  // Casca de laranja: o verniz de fábrica ondula de leve, e o polimento aplaina.
  casca = 2.2e-5 * (1. - smoothstep(.0012, .004, ponto)) * mix(.2, 1., ate(vP.z - uRiscos.y, .02, .07, q * 3.));
  // Grão metálico da tinta, só onde a câmera chega perto para ver.
  float longe = smoothstep(.0006, .0022, ponto);
  if (longe < 1.) {
    float floco = ru(q * 900.);
    diffuseColor.rgb *= 1. + (floco * floco - .27) * .9 * (1. - longe);
  }
  // Perto do chão chega menos luz.
  diffuseColor.rgb *= mix(.3, 1., smoothstep(.05, .95, q.z));
  ${POEIRA}
  ${FERRO}
  ${CERA}
  ${RESTO}
}`;

const VIDRO = /* glsl */ `
#define LIMPADOR
if (uDentro > .5) {
  vec2 a = vec2(q.y - .56, (q.z - .93) * 1.75), b = vec2(q.y + .10, (q.z - .93) * 1.75);
  float limpo = max(smoothstep(.07, .09, length(a)) * smoothstep(.672, .648, length(a)),
                    smoothstep(.07, .09, length(b)) * smoothstep(.612, .588, length(b)));
  float p = ru(q * 9.) * .4 + ru(q * 23.) * .25 + ru(q * 130.) * .45;
  p = mix(.16, .80, smoothstep(.30, .70, p));
  // Barro empurrado pela palheta fica acumulado na beira do arco.
  float beira = max(smoothstep(.040, .0, abs(length(a) - .672)), smoothstep(.040, .0, abs(length(b) - .612))) * (1. - limpo);
  float pingo = max(pingos(q * 24., .55), pingos(q * 55. + 5., .6));
  float v = max(p * (1. - limpo * .95), max(pingo * mix(.93, .5, limpo), beira * smoothstep(.25, .6, ru(q * 40.)) * .9));
  diffuseColor = vec4(mix(vec3(.36, .29, .21), vec3(.13, .085, .05), max(pingo, beira) * .8), v * step(q.x, uPoeira) * step(-5., uPoeira));
  fosco = 1.;
} else {
  ${POEIRA}
  diffuseColor.a = mix(diffuseColor.a, 1., fosco);
  ${CERA}
  ${RESTO}
  diffuseColor.a = max(diffuseColor.a, fosco);
}`;

const GRAXA = /* glsl */ `
if (uGraxa > -5. && tipo != 7. && q.x > .9 && q.x < 1.74 && abs(q.y) < .69 && q.z > .42 && q.z < 1.) {
  float suja = ate(vP.z - uGraxa, .03, .12, q * 11.);
  if (suja > 0.) {
  float torrao = ru(q * 47.), grao = ru(q * 130.);
  // Junta mais nos cantos, onde ninguém alcança.
  float v = suja * mix(.55, 1., smoothstep(.3, .6, ru(q * 9.) * .4 + ru(q * 23.) * .35 + torrao * .25 + (1. - oclusao) * .3));
  float oleo = smoothstep(.56, .68, ru(q * 7. + 4.) * .6 + ru(q * 19.) * .4);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(mix(vec3(.05, .032, .018), vec3(.17, .12, .075), torrao * .6 + grao * .4), vec3(.012, .009, .007), oleo), v * .95);
  fosco = max(fosco, v * (1. - oleo));
  if (oleo * v > .5) aspero = .22;
  alto += v * (.0016 * torrao + .0009 * grao) * (1. - .7 * oleo);
  }
}`;

/** Mancha de uso nos bancos, até a linha do bico: café com beirada escura, encardido e poeira. */
const ENCARDIDO = /* glsl */ `
float encarde = 0.;
if (uBanco > -5.) {
  float suja = ate(vP.z - uBanco, .006, .01, q * 60.);
  if (suja > 0.) {
  float m = ru(q * 5. + 2.) * .5 + ru(q * 11.) * .3 + ru(q * 40.) * .2;
  float mancha = smoothstep(.40, .56, m), beirada = smoothstep(.045, .0, abs(m - .46));
  encarde = suja * clamp(.38 + .5 * mancha + .3 * beirada + (ru(q * 150.) - .5) * .3, 0., .97);
  }
}`;

const TECIDO = /* glsl */ `
float perto = 1. - smoothstep(.0004, .0011, ponto);
// Trama cruzada: fio por cima, fio por baixo.
vec2 fio = vec2(q.y, abs(vN.z) > .6 ? q.x : q.z) * 520.;
float par = mod(floor(fio.x) + floor(fio.y), 2.);
vec2 meio = fract(fio) - .5;
float trama = par > .5 ? cos(meio.x * 3.1416) * (1. - .5 * abs(meio.y)) : cos(meio.y * 3.1416) * (1. - .5 * abs(meio.x));
float felpa = ru(q * 260.) * .6 + ru(q * 90.) * .4;
diffuseColor.rgb *= (.80 + .40 * felpa) * mix(1., .62 + .55 * trama, perto);
alto += .00042 * trama * perto + .00035 * felpa;
${ENCARDIDO}
diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.085, .050, .026), vec3(.15, .10, .062), felpa) * mix(1., .7 + .4 * trama, perto), encarde);`;

/** O que muda de uma matéria para outra: grão, couro, feltro, metal, pneu, grade e lente. */
const MATERIA = /* glsl */ `
vec3 dx = dFdx(q), dy = dFdy(q);
aspero = vColor.a;
float miudo = 1. - smoothstep(.0005, .0022, ponto);
if (tipo == 1. && miudo <= 0.) {
  // De longe o grão some no pixel: não vale calcular.
} else if (tipo == 1.) {
  float g = ru(q * 760.);
  alto += .00012 * g * miudo;
  diffuseColor.rgb *= mix(1., .8 + .4 * g, miudo);
} else if (tipo == 2.) {
  // Grão e o brilho gasto de onde o corpo encosta; os vincos são da própria malha.
  vec4 pele = couro(q * 24., vN, dx * 24., dy * 24.);
  float macio = ru(q * 6.) * .6 + ru(q * 17.) * .4;
  torce = pele.xyz * mix(.34, .52, macio);
  float fundo = 1. - pele.w;
  diffuseColor.rgb *= (1.06 - .62 * fundo) * mix(.86, 1.16, macio);
  aspero = clamp(aspero + .26 * fundo - .13 * smoothstep(.45, .7, macio), .2, .95);
  oclusao *= 1. - .35 * fundo;
} else if (tipo == 3. && ponto < .006) {
  float f = ru(q * 380.) * .5 + ru(q * 760.) * .5;
  alto += .0006 * f * (1. - smoothstep(.001, .004, ponto));
  diffuseColor.rgb *= .78 + .44 * f;
} else if (tipo == 4.) metal = 1.;
else if (tipo == 5.) {
  vec2 r2 = q.xz - vec2(q.x > 0. ? 1.27 : -1.27, .315);
  float raio = length(r2), giro = atan(r2.y, r2.x);
  float largo = 1. - smoothstep(.0008, .004, ponto);
  if (raio > .304) {
    // Banda: lamelas em diagonal, espelhadas dos dois lados.
    float corte = abs(fract(giro * 11.5 + abs(abs(q.y) - .745) * 7.) - .5);
    float sulco = smoothstep(.40, .47, corte);
    alto -= .003 * sulco * largo; diffuseColor.rgb *= 1. - .75 * sulco * largo;
  } else {
    // Lateral: frisos finos e o relevo das letras da medida.
    float friso = .5 + .5 * sin(raio * 1900.);
    float letra = step(.2660, raio) * step(raio, .2800) * step(.42, fract(giro * 9.)) * step(.5, fract(giro * .3183 + .1)) * (largo > 0. ? step(.3, ru(vec3(giro * 40., raio * 260., 3.))) : 0.);
    alto += (.00035 * friso * step(raio, .262) + .0009 * letra) * largo;
    diffuseColor.rgb *= 1. + .5 * letra * largo;
  }
  diffuseColor.rgb *= .75 + .5 * ru(q * 60.);
} else if (tipo == 6. && q.x > 1.4) {
  // Colmeia da grade: hexágonos vazados, com a borda em relevo.
  vec2 h = q.yz * 34., lado = vec2(1., 1.732);
  vec2 a = mod(h, lado) - lado * .5, b = mod(h - lado * .5, lado) - lado * .5;
  vec2 g = abs(dot(a, a) < dot(b, b) ? a : b);
  float borda = max(g.x, dot(g, vec2(.5, .866)));
  float vazio = 1. - smoothstep(.36, .41, borda);
  diffuseColor.rgb = mix(vec3(.022), vec3(.0015), vazio);
  aspero = mix(.28, .95, vazio); alto += .004 * (1. - vazio); oclusao *= mix(1., .12, vazio);
} else if (tipo == 7.) {
  // Lente: por trás do vidro liso, gomos refletores que mudam com o ângulo de quem olha.
  vec3 olho = normalize(cameraPosition - vMundo);
  vec2 fundo = vec2(q.y, q.z) - olho.zy * vec2(-1., 1.) * .02;
  vec2 gomo = abs(fract(fundo * vec2(62., 96.)) - .5);
  float faceta = smoothstep(.5, .08, max(gomo.x, gomo.y));
  diffuseColor.rgb *= .7 + .9 * faceta;
}`;
/** Poeira parada na cabine até o bico passar: assenta em cima das coisas e no carpete. */
const POEIRINHA = /* glsl */ `
if (uBanco > -5.) {
  float suja = ate(vP.z - uBanco, .01, .012, q * 60.);
  if (suja > 0.) {
  float cai = smoothstep(.25, .9, vN.z) * .34 + smoothstep(.44, .36, q.z) * .5;
  float grao = ru(q * 17.) * .45 + ru(q * 120.) * .55;
  float v = suja * cai * smoothstep(.25, .75, grao);
  float farelo = vN.z > .6 && q.z < .75 ? pingos(q * 85., .16) * suja : 0.;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .135, .095), v);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.26, .17, .085), farelo * .85);
  aspero = mix(aspero, .95, max(v, farelo)); alto += farelo * .002;
  }
}`;

type Receita = {
  cor: [number, number, number];
  aspereza: number;
  efeito: string;
  /** cor, aspereza e matéria vêm da malha, vértice a vértice */
  mista?: boolean;
  duasFaces?: boolean;
  normal?: string;
};
const RECEITAS = {
  pintura: { cor: [0.022, 0.075, 0.235], aspereza: 0.38, efeito: PINTURA, duasFaces: true },
  capo: { cor: [0.022, 0.075, 0.235], aspereza: 0.38, efeito: PINTURA, duasFaces: true },
  vidro: { cor: [0.01, 0.013, 0.016], aspereza: 0.03, efeito: VIDRO, duasFaces: true },
  /** borrachas, frestas, grade, faróis, rodas, pneus, limpadores: tudo que é opaco por fora */
  fora: {
    cor: [1, 1, 1],
    aspereza: 0.5,
    efeito: `${MATERIA}\n${POEIRA}\n${FERRO}\nif (tipo < .5 && q.z > .96) {${CERA}}\n${GRAXA}\n${RESTO}`,
    mista: true,
    duasFaces: true,
  },
  cabine: {
    cor: [1, 1, 1],
    aspereza: 0.5,
    efeito: `${MATERIA}\n${POEIRINHA}`,
    mista: true,
    duasFaces: true,
  },
  estofado: { cor: [0.4, 0.39, 0.37], aspereza: 0.95, efeito: TECIDO, duasFaces: true },
  ferramenta: { cor: [1, 1, 1], aspereza: 0.5, efeito: MATERIA, mista: true },
} satisfies Record<string, Receita>;
export type Peca = keyof typeof RECEITAS;
export const ehPeca = (nome: string): nome is Peca => nome in RECEITAS;

/** O material de uma peça do carro ou de uma ferramenta, pelo nome que ela tem no arquivo. */
export function criarPeca(nome: Peca, c: Controles) {
  const r: Receita = RECEITAS[nome];
  const base = {
    color: new Color(...r.cor),
    roughness: r.aspereza,
    metalness: 0,
    vertexColors: r.mista ?? false,
    side: r.duasFaces ? DoubleSide : FrontSide,
  };
  const verniz = nome === "pintura" || nome === "capo";
  const m = verniz
    ? new MeshPhysicalMaterial({
        ...base,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        specularIntensity: 0.4,
      })
    : new MeshStandardMaterial(base);
  if (nome === "vidro") {
    m.transparent = true;
    m.opacity = 0.9;
  }
  return vestir(m, c, {
    cor: r.efeito,
    dado: nome !== "vidro",
    dentro: nome === "cabine" || nome === "estofado",
    // Lá dentro a luz chega rebatida pelo teto claro, e não direto das lâmpadas.
    brilho:
      nome === "cabine"
        ? "totalEmissiveRadiance += diffuseColor.rgb * oclusao * vec3(.16, .15, .135);"
        : "",
    chave: `peca-${nome}`,
    noCarro: nome === "capo" ? `position + vec3(${DOBRADICA.x}, ${DOBRADICA.y}, 0.)` : "position",
  });
}

/** LEDs dos faróis e das lanternas: cor por vértice que também é a luz. */
export const criarLuzes = (c: Controles) =>
  vestir(new MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }), c, {
    cor: POEIRA,
    brilho: "totalEmissiveRadiance += vColor.rgb * 5. * (1. - fosco * .8);",
    chave: "luzes",
  });

/** O logo da casa na capa de placa, recortado do letreiro. */
export const criarLogo = (placa: Texture, c: Controles) =>
  vestir(new MeshStandardMaterial({ map: placa, roughness: 0.35 }), c, {
    cor: POEIRA,
    chave: "logo",
  });

/** Telas do painel, desenhadas na hora: velocímetro, mapa e, embaixo, o que o retrovisor vê. */
export function criarTela(rua: Texture) {
  const tela = document.createElement("canvas");
  [tela.width, tela.height] = [1024, 512];
  const c = tela.getContext("2d");
  if (c) {
    desenharPainel(c);
    desenharRetrovisor(c, rua.image as CanvasImageSource);
  }
  const mapa = new CanvasTexture(tela);
  mapa.colorSpace = SRGBColorSpace;
  mapa.anisotropy = 8;
  return new MeshStandardMaterial({
    color: 0x050505,
    roughness: 0.08,
    emissive: 0xffffff,
    emissiveMap: mapa,
    emissiveIntensity: 0.9,
  });
}

/** O retrovisor mostra o vidro de trás com a rua, os encostos de cabeça e o forro. */
function desenharRetrovisor(c: CanvasRenderingContext2D, rua: CanvasImageSource) {
  c.save();
  c.translate(0, 256);
  c.beginPath();
  c.rect(0, 0, 1024, 256);
  c.clip();
  c.fillStyle = "#15120f";
  c.fillRect(0, 0, 1024, 256);
  c.fillStyle = "#4a453d";
  c.fillRect(0, 0, 1024, 40);
  c.save();
  c.beginPath();
  c.moveTo(250, 44);
  c.lineTo(774, 44);
  c.quadraticCurveTo(850, 120, 872, 176);
  c.lineTo(152, 176);
  c.quadraticCurveTo(174, 120, 250, 44);
  c.clip();
  // Espelho: a rua aparece invertida.
  c.translate(1024, 0);
  c.scale(-1, 1);
  c.drawImage(rua, 300, 150, 900, 400, 130, 30, 764, 160);
  c.fillStyle = "rgb(70 58 44 / .28)";
  c.fillRect(0, 0, 1024, 256);
  c.restore();
  c.fillStyle = "#0d0c0b";
  for (const [x, l, y] of [
    [300, 120, 128],
    [604, 120, 128],
    [462, 100, 146],
  ] as const) {
    c.beginPath();
    c.roundRect(x, y, l, 90, 26);
    c.fill();
  }
  c.beginPath();
  c.roundRect(110, 176, 804, 120, 30);
  c.fill();
  c.restore();
}

function desenharPainel(c: CanvasRenderingContext2D) {
  const letra = (px: number, peso = 500) => `${peso} ${px}px system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#05070a";
  c.fillRect(0, 0, 1024, 256);
  // As telas são mais baixas que o desenho: a metade esquerda sai achatada, então estica.
  c.save();
  c.scale(1, 1.45);
  for (const [x, marcas, valor] of [
    [104, 8, 0.02],
    [408, 6, 0.12],
  ] as const) {
    c.lineWidth = 3;
    c.strokeStyle = "#2b3440";
    c.beginPath();
    c.arc(x, 90, 74, 2.35, 7.07);
    c.stroke();
    for (let i = 0; i <= marcas * 4; i++) {
      const a = 2.35 + (4.72 * i) / (marcas * 4);
      const r = i % 4 ? 66 : 60;
      c.lineWidth = i % 4 ? 1.5 : 3;
      c.strokeStyle = i > marcas * 3.4 ? "#ff4a3d" : "#dfe6ec";
      c.beginPath();
      c.moveTo(x + Math.cos(a) * r, 90 + Math.sin(a) * r);
      c.lineTo(x + Math.cos(a) * 71, 90 + Math.sin(a) * 71);
      c.stroke();
    }
    const a = 2.35 + 4.72 * valor;
    c.strokeStyle = "#ff3b30";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, 90);
    c.lineTo(x + Math.cos(a) * 62, 90 + Math.sin(a) * 62);
    c.stroke();
    c.fillStyle = "#11161c";
    c.beginPath();
    c.arc(x, 90, 24, 0, 7);
    c.fill();
  }
  c.fillStyle = "#f2f5f7";
  c.font = letra(58, 600);
  c.fillText("0", 256, 78);
  c.font = letra(16);
  c.fillStyle = "#9fb0bf";
  c.fillText("km/h", 256, 116);
  c.restore();
  // Mapa: quarteirões, a rota em azul e o destino.
  c.save();
  c.beginPath();
  c.rect(512, 0, 512, 256);
  c.clip();
  c.translate(512, 0);
  c.scale(1, 0.84);
  c.fillStyle = "#1a2129";
  c.fillRect(0, 0, 512, 305);
  c.strokeStyle = "#323d49";
  c.lineWidth = 13;
  for (const p of [
    [-20, 250, 540, 170],
    [-20, 120, 540, 60],
    [90, -20, 130, 330],
    [250, -20, 300, 330],
    [410, -20, 470, 330],
  ] as const) {
    c.beginPath();
    c.moveTo(p[0], p[1]);
    c.lineTo(p[2], p[3]);
    c.stroke();
  }
  c.strokeStyle = "#4da3ff";
  c.lineWidth = 9;
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(121, 330);
  c.lineTo(114, 232);
  c.lineTo(285, 207);
  c.lineTo(268, 88);
  c.stroke();
  c.fillStyle = "#ff3b30";
  c.beginPath();
  c.arc(268, 84, 14, 0, 7);
  c.fill();
  c.fillStyle = "#fff";
  c.beginPath();
  c.arc(268, 84, 5, 0, 7);
  c.fill();
  c.fillStyle = "rgb(5 7 10 / .88)";
  c.fillRect(0, 236, 512, 70);
  c.fillStyle = "#f2f5f7";
  c.textAlign = "left";
  c.font = letra(27, 600);
  c.fillText("Você chegou", 22, 258);
  c.font = letra(20);
  c.fillStyle = "#b9c5cf";
  c.fillText("Lava Jato do Tadeu", 22, 287);
  c.restore();
}

/** Motor: cor por vértice, com a aspereza no canal alfa. */
export const criarMotor = (metal: boolean, c: Controles) =>
  vestir(new MeshStandardMaterial({ vertexColors: true, metalness: metal ? 1 : 0 }), c, {
    cor: `aspero = vColor.a;\n${GRAXA}`,
    dado: true,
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
    {
      // Parede pintada à mão: esmalte com ondas largas, escorridos perto do rodapé e poeira embaixo.
      cor: /* glsl */ `
        aspero = max(vColor.a, .12);
        float parede = step(.94, max(abs(vN.x), abs(vN.y))) * step(vColor.a, .25);
        if (parede > 0.) {
        float ao = q.x + q.y;
        alto += .0024 * sin(ao * 3.1 + 1.7 * sin(q.z * 2.3)) + .0013 * sin(q.z * 4.7 + ao * 2.3) + .0005 * sin(ao * 11. + q.z * 13.);
        float pe = smoothstep(.55, .0, q.z);
        if (pe > 0.) {
        float respingo = smoothstep(.52, .74, ru(q * vec3(24., 24., 5.)) * .55 + ru(q * 61.) * .45);
        aspero = mix(aspero, .55, pe * (.35 + .65 * respingo));
        diffuseColor.rgb += vec3(.012, .011, .010) * pe * (.5 + respingo);
        }
        aspero += .10 * smoothstep(.45, .7, ru(q * 3.1 + 5.));
        }`,
      gravada: true,
      chave: "loja",
    },
  );

/** Piso de placas caneladas, com o xadrez vermelho perto das paredes e poças d'água. */
export const criarPiso = (luz: Texture, c: Controles) =>
  vestir(new MeshStandardMaterial({ lightMap: luz, lightMapIntensity: 16 * Math.PI }), c, {
    gravada: true,
    piso: true,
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
      float uso = ru(q * 1.7) * .4 + ru(q * 7.) * .35 + ru(q * 29.) * .25;
      float beira = max(abs(q.x) - 2.05, abs(q.y) - 1.);
      // Na lavagem a água toma o chão em volta do carro; depois sobram poças.
      float molhado = uChao.x * smoothstep(1.5, .1, beira + (uso - .5) * 1.3);
      float poca = max(smoothstep(.46, .6, ru(q * .9) * .65 + ru(q * 2.7) * .35), molhado);
      aspero = mix(mix(.46, .34, nitido) + (uso - .5) * .22, .10, poca);
      // Pó claro no fundo dos canais e marcas de pneu no caminho das rodas.
      diffuseColor.rgb += vec3(.030, .027, .023) * smoothstep(.5, .75, uso) * (1. - poca) * (.5 + .5 * smoothstep(.2, -.8, onda) * nitido);
      float trilha = smoothstep(.13, .06, abs(abs(q.y) - .745)) * smoothstep(.35, .7, uso);
      diffuseColor.rgb *= (1. - .45 * trilha) * mix(1., .55, poca);
      // Espuma no chão: escorre do carro e o jato empurra para o ralo.
      if (uEspuma.x > 0. && uEspuma.y > -5.) {
        float some = 1. - smoothstep(-.4, .9, q.x - min(uEspuma.y, 2.4));
        float cama = smoothstep(.85, -.15, beira) * uEspuma.x * some;
        float flocos = ru(q * 3.4 + vec3(uTempo * .05, 0., 0.)) * .5 + ru(q * 11. + vec3(uTempo * .1, 0., 0.)) * .3 + ru(q * 43.) * .2;
        float v = smoothstep(.0, .14, flocos - mix(.86, .34, cama));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66, .685, .71) * (.75 + .5 * ru(q * 90.)), v);
        fosco = v; alto += v * (.010 * flocos + .003 * ru(q * 90.));
        poca *= 1. - v;
      }
      if (uChao.y > 0. && beira < .55) {
        // Terra que cai do carro sujo e vai embora com a água.
        float barro = smoothstep(.70, .84, ru(q * 43.) * .5 + ru(q * 110.) * .3 + ru(q * 9.) * .2 + .20 * smoothstep(.40, -.1, beira)) * smoothstep(.55, .0, beira) * uChao.y;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .115, .068), barro); fosco = max(fosco, barro); alto += barro * .004;
      }`,
    normal: /* glsl */ `
      vec3 inclina = (par > .5 ? vec3(1., 0., 0.) : vec3(0., 0., 1.)) * cos(canal * 6.2832) * .3 * nitido * (1. - .88 * poca);
      normal = normalize(normal + (viewMatrix * vec4(inclina, 0.)).xyz);`,
  });

/** A rua do outro lado do portão: uma foto pronta, que não passa pela revelação (alfa 0). */
export const criarRua = (rua: Texture) =>
  new MeshBasicMaterial({
    map: rua,
    toneMapped: false,
    blending: NoBlending,
    opacity: 0,
  });

export const criarTubos = () => new MeshBasicMaterial({ color: new Color(26, 25.4, 24.6) });

/**
 * Espuma: cai sobre o carro no caminho até a lavagem e some onde o jato já passou.
 * Branca porque espalha a luz por dentro: a sombra dela é clara e azulada, nunca cinza.
 */
export const criarEspuma = (c: Controles) =>
  vestir(new MeshStandardMaterial({ color: new Color(0.8, 0.815, 0.835), roughness: 0.75 }), c, {
    chave: "espuma",
    dado: true,
    vertice: /* glsl */ `
      // Assenta de fora para dentro e o que está no alto escorrega devagar.
      transformed -= objectNormal * .035 * (1. - uEspuma.x);`,
    inicio: "uniform vec2 uEspuma;",
    cor: /* glsl */ `
      vec3 b = q + vec3(0., 0., uTempo * .006 + (1. - uEspuma.x) * .12);
      float bolha = ru(b * 85.);
      float falta = q.x - uEspuma.y + (ru(q * 8.) - .5) * .26 + (ru(q * 31.) - .5) * .10 + (bolha - .5) * .05;
      float caiu = q.z - mix(1.75, -.1, uEspuma.x) + (ru(q * vec3(8., 8., 2.)) - .5) * .5;
      if (falta > 0. || caiu < 0. || uEspuma.x <= 0.) discard;
      float perto = 1. - smoothstep(.0008, .0035, ponto), miuda = .5, po = .5;
      if (perto > 0.) { miuda = ru(b * 210.); po = ru(b * 420.); }
      // Perto do corte a camada afina e deixa ver a borda molhada.
      float beira = smoothstep(-.10, .0, falta);
      float poros = smoothstep(.62, .80, bolha) * .6 + smoothstep(.62, .85, miuda) * .5 * perto;
      alto += .0042 * bolha + .0016 * miuda * mix(.4, 1., perto) + .0005 * po * perto - .0016 * poros;
      oclusao = mix(.16, 1., smoothstep(.25, 1., oclusao)) * (1. - .16 * poros) * (1. - .25 * beira);
      diffuseColor.rgb *= mix(vec3(.80, .86, .93), vec3(1.), oclusao);`,
    brilho: /* glsl */ `
      float cima = smoothstep(-.7, .9, (vec4(normal, 0.) * viewMatrix).y);
      totalEmissiveRadiance += vec3(.095, .105, .120) * mix(.15, 1., cima) * oclusao;`,
  });

/** Pano de microfibra: laçadas miúdas que clareiam na contraluz. */
export const criarPano = (c: Controles) =>
  vestir(new MeshStandardMaterial({ vertexColors: true, roughness: 1 }), c, {
    chave: "pano",
    dado: true,
    cor: /* glsl */ `
      float laco = ru(q * 420.) * .55 + ru(q * 760.) * .45, tufo = ru(q * 120.);
      diffuseColor.rgb *= .62 + .55 * laco + .22 * tufo;
      alto += .0011 * laco + .0014 * tufo;`,
    brilho: /* glsl */ `
      float contra = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.5);
      totalEmissiveRadiance += diffuseColor.rgb * contra * .55 * oclusao;`,
  });

/** O que o bico puxa do banco: água suja correndo para dentro do acrílico. */
export const criarCaldo = (c: Controles) =>
  vestir(new MeshStandardMaterial({ color: new Color(0.16, 0.1, 0.055), roughness: 0.15 }), c, {
    chave: "caldo",
    cor: /* glsl */ `
        float fio = ru(vec3(q.y * 190., q.z * 26. - uTempo * 9., 2.)) * .6 + ru(vec3(q.y * 420., q.z * 60. - uTempo * 17., 5.)) * .4;
        if (fio < .36) discard;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .23, .16), smoothstep(.5, .8, fio));
        alto += .002 * fio;`,
  });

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
    color: 0x9fb0b8,
    roughness: 0.04,
    envMapIntensity: 1.6,
    transparent: true,
    opacity: 0.22,
    side: DoubleSide,
    depthWrite: false,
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
        gl_FragColor = vec4(0., 0., 0., min(.8 * perto * perto + .5 * longe * longe, .96));
      }`,
  });

export const soltar = (m: Material | Material[]) =>
  (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
