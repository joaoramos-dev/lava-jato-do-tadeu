import {
  AdditiveBlending,
  type DataTexture,
  type Data3DTexture,
  DepthTexture,
  type DirectionalLight,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  NoBlending,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  type Scene,
  ShaderMaterial,
  type Texture,
  Vector2,
  Vector3,
  Vector4,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

/**
 * Da cena à tela. A loja é desenhada em luz de verdade (HDR), com sombras e com o piso
 * espelhado; daqui saem o ar iluminado, o brilho em volta das lâmpadas e a revelação da cor.
 *
 * O alfa da cena diz quanto de cada ponto passa pela revelação: a rua já é uma foto pronta
 * e fica de fora (alfa 0).
 */

/** O que muda na imagem a cada quadro. */
export type Clima = {
  tempo: number;
  /** quanta umidade há no ar: 0 é ar limpo */
  ar: number;
  /** quanto do piso espelha: 0 nem desenha o reflexo */
  espelho: number;
  /** de onde sai o facho que atravessa o ar */
  lampada: Vector3;
};

const TELA = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";

const passe = (
  fragmentShader: string,
  uniforms: Record<string, { value: unknown }>,
  soma = false,
) =>
  new FullScreenQuad(
    new ShaderMaterial({
      vertexShader: TELA,
      fragmentShader: `varying vec2 vUv;\n${fragmentShader}`,
      uniforms,
      blending: soma ? AdditiveBlending : NoBlending,
      premultipliedAlpha: soma,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );

/** Encolhe a imagem pela metade; na primeira vez separa só o que brilha de verdade. */
const DESCE = /* glsl */ `
uniform sampler2D tDe; uniform vec2 uPonto; uniform float uCorta;
vec3 le(vec2 d){
  vec3 c = min(texture2D(tDe, vUv + d * uPonto).rgb, 24.);
  if (uCorta <= 0.) return c;
  float l = max(c.r, max(c.g, c.b));
  // Um ponto aceso sozinho não pode piscar: quanto mais forte, menos pesa.
  return c * smoothstep(uCorta * .6, uCorta * 1.6, l) / (1. + l * .12);
}
void main(){
  vec3 c = le(vec2(0.)) * 4. + le(vec2(-1.)) + le(vec2(1.)) + le(vec2(1., -1.)) + le(vec2(-1., 1.));
  gl_FragColor = vec4(c / 8., 1.);
}`;

const SOBE = /* glsl */ `
uniform sampler2D tDe; uniform vec2 uPonto; uniform float uForca;
vec3 le(float x, float y){ return texture2D(tDe, vUv + vec2(x, y) * uPonto).rgb; }
void main(){
  vec3 c = le(-2., 0.) + le(2., 0.) + le(0., 2.) + le(0., -2.)
    + (le(-1., 1.) + le(1., 1.) + le(1., -1.) + le(-1., -1.)) * 2.;
  gl_FragColor = vec4(c / 12. * uForca, 1.);
}`;

/**
 * Luz volumétrica: de cada ponto da tela, anda pelo ar da loja até a primeira superfície e
 * soma a luz que a umidade espalha. A sombra do carro recorta o facho.
 */
const AR = /* glsl */ `
precision highp sampler3D;
precision highp sampler2DShadow;
uniform sampler2D tFundo; uniform sampler3D uRuido; uniform sampler2DShadow tSombra;
uniform mat4 uVolta, uSombra; uniform vec3 uOlho, uLuz, uRumo; uniform float uTempo, uAr, uForca;
void main(){
  vec4 h = uVolta * vec4(vec3(vUv, texture2D(tFundo, vUv).r) * 2. - 1., 1.);
  vec3 d = h.xyz / h.w - uOlho;
  float ate = length(d); d /= ate;
  vec3 a = (vec3(-6.4, 0., -3.3) - uOlho) / d, b = (vec3(6.2, 3.42, 3.3) - uOlho) / d;
  vec3 perto = min(a, b), longe = max(a, b);
  float de = max(max(perto.x, perto.y), max(perto.z, 0.));
  ate = min(ate, min(longe.x, min(longe.y, longe.z)));
  if (ate <= de) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
  // Cada ponto de um bloco de 4 por 4 começa num lugar diferente; a revelação junta o bloco.
  vec2 g = mod(gl_FragCoord.xy, 4.);
  float comeca = fract(dot(floor(g), vec2(5., 11.)) / 16. + .03);
  float passo = (ate - de) / float(PASSOS);
  // Contra a luz o ar brilha mais.
  float contra = dot(uRumo, -d), fase = .28 + .72 * pow(max(contra * .5 + .5, 0.), 6.) * 2.2;
  vec3 soma = vec3(0.);
  for (int i = 0; i < PASSOS; i++) {
    vec3 p = uOlho + d * (de + (float(i) + comeca) * passo);
    vec3 q = vec3(p.x + uTempo * .05, p.y - uTempo * .03, p.z);
    float nuvem = texture(uRuido, q * .05).r * .65 + texture(uRuido, q * .13 + .3).r * .35;
    float umido = smoothstep(.22, .78, nuvem) * mix(1.25, .6, clamp(p.y / 3.4, 0., 1.));
    // O teto de lâmpadas clareia o ar logo abaixo dele.
    vec3 luz = vec3(1., .98, .95) * exp(-(3.42 - p.y) * 1.6) * .10;
    vec3 v = p - uLuz; float r = length(v);
    float facho = smoothstep(.86, .97, dot(v / r, uRumo));
    if (facho > 0. && uForca > 0.) {
      vec4 s = uSombra * vec4(p, 1.);
      bool dentro = all(greaterThan(s.xyz, vec3(0.))) && all(lessThan(s.xyz, vec3(1.)));
      float clara = dentro ? texture(tSombra, vec3(s.xy, s.z - .002)) : 1.;
      luz += vec3(1., .95, .87) * facho * clara * fase * uForca * .26 * smoothstep(.2, 1.6, r) / (1. + r * r * .05);
    }
    soma += luz * umido;
  }
  gl_FragColor = vec4(soma * passo * uAr, 1.);
}`;

const REVELA = /* glsl */ `
#include <tonemapping_pars_fragment>
uniform sampler2D tCena, tBrilho, tAr; uniform vec2 uPontoAr; uniform float uBrilho, uTemAr;
void main(){
  vec4 cena = texture2D(tCena, vUv);
  vec3 c = cena.rgb + texture2D(tBrilho, vUv).rgb * uBrilho;
  if (uTemAr > 0.) c += (texture2D(tAr, vUv + uPontoAr * vec2(-1., -1.)).rgb + texture2D(tAr, vUv + uPontoAr * vec2(1., -1.)).rgb
    + texture2D(tAr, vUv + uPontoAr * vec2(-1., 1.)).rgb + texture2D(tAr, vUv + uPontoAr).rgb) * .25;
  c = mix(c, CustomToneMapping(c), clamp(cena.a, 0., 1.));
  gl_FragColor = sRGBTransferOETF(vec4(clamp(c, 0., 1.), 1.));
  // Um grão que ninguém vê, para o escuro não sair em faixas.
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
}`;

const ANDARES = 5;
/** altura do piso */
const CHAO = 0.004;

/** Onde o piso procura o próprio reflexo. Os materiais leem; quem escreve é a imagem. */
export const criarEspelho = () => ({
  uEspelhoMapa: { value: null as Texture | null },
  uEspelhoVer: { value: new Matrix4() },
  uEspelho: { value: 0 },
});
export type Espelho = ReturnType<typeof criarEspelho>;

type Pedido = {
  gl: WebGLRenderer;
  scene: Scene;
  luz: DirectionalLight;
  ruido: Data3DTexture | DataTexture;
  espelho: Espelho;
  /** some do reflexo: o próprio piso e o que ele não mostraria */
  foraDoEspelho: () => (Object3D | undefined)[];
  /** celular: mapas menores e menos passos no ar */
  leve: boolean;
};

export type Imagem = {
  desenhar(camera: PerspectiveCamera, clima: Clima): void;
  /** Prepara os materiais sem travar a página. */
  preparar(camera: PerspectiveCamera): Promise<unknown>;
  /** Tira um efeito caro. Devolve falso quando não há mais o que tirar. */
  aliviar(): boolean;
  soltar(): void;
};

export function criarImagem({
  gl,
  scene,
  luz,
  ruido,
  espelho,
  foraDoEspelho,
  leve,
}: Pedido): Imagem {
  const hdr = { type: HalfFloatType, depthBuffer: false } as const;
  const cena = new WebGLRenderTarget(4, 4, {
    type: HalfFloatType,
    samples: leve ? 2 : 4,
    depthTexture: new DepthTexture(4, 4),
  });
  const refletida = new WebGLRenderTarget(4, 4, {
    type: HalfFloatType,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  });
  const andares = Array.from({ length: ANDARES }, () => new WebGLRenderTarget(4, 4, hdr));
  const ar = new WebGLRenderTarget(4, 4, hdr);
  const alvos = [cena, refletida, ar, ...andares];

  const uDesce = {
    tDe: { value: null as Texture | null },
    uPonto: { value: new Vector2() },
    uCorta: { value: 0 },
  };
  const uSobe = {
    tDe: { value: null as Texture | null },
    uPonto: { value: new Vector2() },
    uForca: { value: 1 },
  };
  const uAr = {
    tFundo: { value: cena.depthTexture },
    uRuido: { value: ruido },
    tSombra: { value: null as Texture | null },
    uVolta: { value: new Matrix4() },
    uSombra: { value: luz.shadow.matrix },
    uOlho: { value: new Vector3() },
    uLuz: { value: new Vector3() },
    uRumo: { value: new Vector3() },
    uTempo: { value: 0 },
    uAr: { value: 0 },
    uForca: { value: 0 },
  };
  const uRevela = {
    tCena: { value: cena.texture },
    tBrilho: { value: andares[0]?.texture ?? null },
    tAr: { value: ar.texture },
    uPontoAr: { value: new Vector2() },
    uBrilho: { value: 0.11 },
    uTemAr: { value: 0 },
  };
  const desce = passe(DESCE, uDesce);
  const sobe = passe(SOBE, uSobe, true);
  const passeAr = passe(`#define PASSOS ${leve ? 10 : 18}\n${AR}`, uAr);
  const revela = passe(REVELA, uRevela);
  const passes = [desce, sobe, passeAr, revela];

  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFShadowMap;
  // Uma vez por quadro basta: o reflexo e a cena usam o mesmo mapa.
  gl.shadowMap.autoUpdate = false;

  const tamanho = new Vector2();
  let [temAr, temEspelho] = [true, true];
  let quadro = 0;
  function medir() {
    const { x, y } = gl.getDrawingBufferSize(tamanho);
    if (cena.width === x && cena.height === y) return;
    const cabe = (t: WebGLRenderTarget, k: number) =>
      t.setSize(Math.max(2, Math.round(x * k)), Math.max(2, Math.round(y * k)));
    cabe(cena, 1);
    cabe(refletida, leve ? 0.3 : 0.5);
    cabe(ar, 0.25);
    andares.forEach((a, i) => cabe(a, 0.5 ** (i + 1)));
  }

  const outra = new PerspectiveCamera();
  const [plano, corte, q] = [new Plane(), new Vector4(), new Vector4()];
  const CIMA = new Vector3(0, 1, 0);
  const noChao = new Vector3(0, CHAO, 0);
  const paraFrente = new Vector3();
  /** A mesma vista, de baixo do piso. O corte inclinado tira o que está sob ele. */
  function refletir(camera: PerspectiveCamera) {
    outra.position.copy(camera.position).setY(2 * CHAO - camera.position.y);
    camera.getWorldDirection(paraFrente);
    paraFrente.y *= -1;
    outra.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(CIMA);
    outra.lookAt(paraFrente.add(outra.position));
    outra.far = camera.far;
    outra.updateMatrixWorld();
    const m = outra.projectionMatrix.copy(camera.projectionMatrix);
    const e = m.elements;
    e[8] *= -1;
    e[12] *= -1;
    espelho.uEspelhoVer.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(m)
      .multiply(outra.matrixWorldInverse);
    plano.setFromNormalAndCoplanarPoint(CIMA, noChao).applyMatrix4(outra.matrixWorldInverse);
    corte.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant);
    q.set(
      (Math.sign(corte.x) + e[8]) / e[0],
      (Math.sign(corte.y) + e[9]) / e[5],
      -1,
      (1 + e[10]) / e[14],
    );
    corte.multiplyScalar(2 / corte.dot(q));
    [e[2], e[6], e[10], e[14]] = [corte.x, corte.y, corte.z + 1, corte.w];
    outra.projectionMatrixInverse.copy(m).invert();

    const some = foraDoEspelho().filter((o): o is Object3D => o?.visible === true);
    for (const o of some) o.visible = false;
    gl.setRenderTarget(refletida);
    gl.render(scene, outra);
    for (const o of some) o.visible = true;
  }

  function clarear() {
    const aqui = (quad: FullScreenQuad, alvo: WebGLRenderTarget) => {
      gl.setRenderTarget(alvo);
      quad.render(gl);
    };
    let de: WebGLRenderTarget = cena;
    uDesce.uCorta.value = 1.3;
    for (const a of andares) {
      uDesce.tDe.value = de.texture;
      uDesce.uPonto.value.set(0.5 / a.width, 0.5 / a.height);
      aqui(desce, a);
      uDesce.uCorta.value = 0;
      de = a;
    }
    // Somar sem apagar: cada andar guarda o seu brilho e recebe o dos maiores.
    const apaga = gl.autoClear;
    gl.autoClear = false;
    for (let i = ANDARES - 1; i > 0; i--) {
      const [grande, pequeno] = [andares[i - 1], andares[i]];
      if (!grande || !pequeno) continue;
      uSobe.tDe.value = pequeno.texture;
      uSobe.uPonto.value.set(0.5 / pequeno.width, 0.5 / pequeno.height);
      aqui(sobe, grande);
    }
    gl.autoClear = apaga;
  }

  function iluminarAr(camera: PerspectiveCamera, clima: Clima) {
    uAr.tSombra.value = luz.shadow.map?.depthTexture ?? null;
    uAr.uVolta.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    uAr.uOlho.value.copy(camera.position);
    uAr.uLuz.value.copy(clima.lampada);
    uAr.uRumo.value.setFromMatrixPosition(luz.target.matrixWorld).sub(clima.lampada).normalize();
    uAr.uTempo.value = clima.tempo;
    uAr.uAr.value = clima.ar;
    uAr.uForca.value = Math.min(luz.intensity, 1.3);
    gl.setRenderTarget(ar);
    passeAr.render(gl);
  }

  return {
    desenhar(camera, clima) {
      medir();
      // No celular a sombra anda um quadro sim, outro não: ninguém nota, e poupa um desenho.
      if (!leve || quadro++ % 2 === 0) gl.shadowMap.needsUpdate = true;
      const reflete = temEspelho ? clima.espelho : 0;
      // O piso não pode ler o reflexo enquanto ele é desenhado.
      espelho.uEspelho.value = 0;
      espelho.uEspelhoMapa.value = null;
      if (reflete > 0.01) {
        refletir(camera);
        espelho.uEspelho.value = reflete;
        espelho.uEspelhoMapa.value = refletida.texture;
      }
      gl.setRenderTarget(cena);
      gl.render(scene, camera);
      clarear();
      uRevela.uTemAr.value = temAr && clima.ar > 0.01 ? 1 : 0;
      if (uRevela.uTemAr.value) iluminarAr(camera, clima);
      uRevela.uPontoAr.value.set(1 / ar.width, 1 / ar.height);
      gl.setRenderTarget(null);
      revela.render(gl);
    },
    preparar(camera) {
      medir();
      // O mesmo material tem outra versão quando vai direto para a tela.
      gl.setRenderTarget(cena);
      const pronto = gl.compileAsync(scene, camera);
      gl.setRenderTarget(null);
      return pronto;
    },
    aliviar() {
      if (temEspelho) temEspelho = false;
      else if (temAr) temAr = false;
      else return false;
      return true;
    },
    soltar() {
      for (const a of alvos) {
        a.depthTexture?.dispose();
        a.dispose();
      }
      for (const p of passes) {
        (p.material as ShaderMaterial).dispose();
        p.dispose();
      }
    },
  };
}
