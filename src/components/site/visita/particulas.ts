import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from "three";

/**
 * Partículas da visita. A conta de cada grão é feita inteira na placa de vídeo, a partir do
 * tempo e de quatro acasos: o processador só diz onde está o bico e para onde ele aponta.
 */

const sorteio = (n: number) => new Float32Array(n * 4).map(() => Math.random());

/** Água sob pressão, névoa ou vapor: sai do bico, bate na lataria, espirra e cai no piso. */
export function criarJato(graos: number) {
  const g = new InstancedBufferGeometry();
  g.instanceCount = graos;
  g.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("aAcaso", new InstancedBufferAttribute(sorteio(graos), 4));
  const jato = new Mesh(
    g,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: {
        uBico: { value: new Vector3() },
        uAlvo: { value: new Vector3(1, 0, 0) },
        uNormal: { value: new Vector3(0, 1, 0) },
        uTempo: { value: 0 },
        uForca: { value: 0 },
        /** meia tela, em pontos */
        uTela: { value: new Vector2(800, 400) },
        /** velocidade, abertura, tamanho do grão (m), opacidade */
        uTipo: { value: new Vector4() },
      },
      vertexShader: /* glsl */ `
      attribute vec4 aAcaso;
      uniform vec3 uBico, uAlvo, uNormal; uniform float uTempo, uForca; uniform vec2 uTela; uniform vec4 uTipo;
      varying float vA, vAgua; varying vec2 vU;
      const float IDA = .34;
      vec3 l, c, abre;
      /** Onde o grão está em cada momento da vida: primeiro o voo, depois o espirro. */
      vec3 onde(float vida){
        vec3 eixo = uAlvo - uBico;
        if (vida < IDA) return uBico + (eixo + abre) * (vida / IDA);
        float k = (vida - IDA) / (1. - IDA);
        // Quase tudo espirra rente à lata, para os lados; um pouco volta na direção do bico.
        vec3 fora = normalize(uNormal * (.25 + aAcaso.w) + l * (aAcaso.w - .5) * 2.6 + c * (fract(aAcaso.y * 7.3) - .5) * 2.6);
        vec3 p = uAlvo + abre + fora * (1. - (1. - k) * (1. - k)) * (.10 + .42 * aAcaso.w * aAcaso.w) * (uTipo.y * 4. + .2);
        p.y += mix(.16, -.85, vAgua) * k * k;
        return vec3(p.x, max(p.y, .012), p.z);
      }
      void main(){
        vAgua = step(.5, uTipo.w);
        vec3 d = normalize(uAlvo - uBico);
        l = normalize(cross(d, vec3(0., 1., 0.))); c = cross(l, d);
        vec2 r = (aAcaso.yz - .5) * 2.;
        // O leque é estreito de um lado e aberto do outro, como o bico de verdade.
        abre = (l * r.x * .22 + c * r.y) * uTipo.y;
        float vida = fract(aAcaso.x + uTempo * uTipo.x * (.8 + .4 * aAcaso.y));
        float k = max(0., (vida - IDA) / (1. - IDA));
        float a = vida < IDA ? .85 - .3 * vida / IDA : (1. - k) * (1. - k) * .8;
        float tam = uTipo.z * (.4 + aAcaso.w) * (vida < IDA ? mix(.5, 1., vida / IDA) : 1. + mix(2.2, .2, vAgua) * k);
        // A gota vira um risco do tamanho do caminho que fez enquanto o olho piscava.
        float antes = max(vida - .022 * vAgua, vida < IDA ? 0. : IDA);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(onde(vida), 1.);
        vec4 q = projectionMatrix * modelViewMatrix * vec4(onde(antes), 1.);
        vec2 risco = (p.xy / p.w - q.xy / q.w) * uTela;
        float comprido = length(risco), largo = clamp(tam * uTela.y * projectionMatrix[1][1] / p.w * mix(.5, .16, vAgua), .6, 90.);
        vec2 u = comprido > .5 ? risco / comprido : vec2(1., 0.);
        float meio = largo + min(comprido, 60.) * .5;
        vec2 canto = u * (position.x * meio - min(comprido, 60.) * .5) + vec2(-u.y, u.x) * position.y * largo;
        gl_Position = p + vec4(canto / uTela * p.w, 0., 0.);
        vU = position.xy;
        vA = a * uForca * uTipo.w;
      }`,
      fragmentShader: /* glsl */ `
      varying float vA, vAgua; varying vec2 vU;
      void main(){
        float a = smoothstep(1., mix(.0, .35, vAgua), length(vU)) * vA;
        if (a < .01) discard;
        gl_FragColor = vec4(mix(vec3(.62, .66, .70), vec3(1.25, 1.42, 1.55), vAgua), a);
      }`,
    }),
  );
  jato.frustumCulled = false;
  return jato;
}

/** Poeira fina que boia no ar e só aparece dentro do facho de luz. */
export function criarPo(graos: number) {
  const u = {
    uTempo: { value: 0 },
    uAltura: { value: 400 },
    uForca: { value: 0 },
    uLampada: { value: new Vector3() },
    uRumo: { value: new Vector3() },
  };
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(graos * 3), 3));
  g.setAttribute("aAcaso", new BufferAttribute(sorteio(graos), 4));
  const po = new Points(
    g,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: u,
      vertexShader: /* glsl */ `
      attribute vec4 aAcaso;
      uniform vec3 uLampada, uRumo; uniform float uTempo, uAltura, uForca;
      varying float vA;
      void main(){
        // Uma caixa de ar que acompanha a câmera: quem sai de um lado volta pelo outro.
        const vec3 CAIXA = vec3(2.6, 1.8, 2.6);
        vec3 anda = vec3(.021, .013, -.017) * uTempo * (.5 + aAcaso.w) + .03 * sin(uTempo * .6 + aAcaso.yzx * 40.);
        vec3 p = cameraPosition + (fract(aAcaso.xyz + anda - cameraPosition / CAIXA) - .5) * CAIXA;
        vec4 mv = viewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((.0011 + .0016 * aAcaso.w) * uAltura * projectionMatrix[1][1] / -mv.z, 1., 7.);
        float facho = smoothstep(.86, .97, dot(normalize(p - uLampada), uRumo));
        vA = (.05 + facho) * uForca * smoothstep(.12, .4, -mv.z) * smoothstep(1.6, .9, length(p - cameraPosition)) * step(0., p.y);
      }`,
      fragmentShader: /* glsl */ `
      varying float vA;
      void main(){
        gl_FragColor = vec4(vec3(1., .93, .82) * vA * smoothstep(1., .2, length(gl_PointCoord - .5) * 2.), 0.);
      }`,
    }),
  );
  po.frustumCulled = false;
  return { po, u };
}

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
        gl_FragColor = vec4(vec3(1.05, 1.2, 1.32), a);
      }`,
  });
