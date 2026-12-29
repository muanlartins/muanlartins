import { universo } from "./universo.js"
import { criarRuido } from "./ruido.js"
import { W } from "./gesto.js"

export function criarUniformes(THREE) {
  return {
    ruido: { value: criarRuido(THREE) },
    a: { value: new THREE.Vector4() }, b: { value: new THREE.Vector4() },
    centro: { value: new THREE.Vector3() }, tempo: { value: 0 },
    queda: { value: -1 }, volta: { value: -1 }, jogo: { value: false },
    sentido: { value: 1 }, pontos: { value: 0 },
    limites: { value: new THREE.Vector4() },
    faixas: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
    rastro: { value: Array.from({ length: 48 }, () => new THREE.Vector2()) },
  }
}

export function traco(u, pontos, sentido) {
  const n = Math.min(pontos.length, 48)
  u.pontos.value = n
  u.sentido.value = sentido
  if (!n) return
  // Eight segments per box. The shared endpoint must be in both boxes.
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  let l, r, t, b
  for (let i = 0; i < n; i++) {
    const { x, y } = pontos[Math.round(i * (pontos.length - 1) / Math.max(n - 1, 1))]
    u.rastro.value[i].set(x, y)
    if (i) {
      l = Math.min(l, x)
      r = Math.max(r, x)
      t = Math.min(t, y)
      b = Math.max(b, y)
      if (i % 8 === 0 || i === n - 1)
        u.faixas.value[Math.floor((i-1)/8)].set(l-.07, t-.07, r+.07, b+.07)
    }
    if (i % 8 === 0) {
      l = r = x
      t = b = y
    }
    x0 = Math.min(x0, x)
    x1 = Math.max(x1, x)
    y0 = Math.min(y0, y)
    y1 = Math.max(y1, y)
  }
  // Includes the sparks around the fingertip even for a single point.
  u.limites.value.set(x0-.14, y0-.14, x1+.14, y1+.14)
}

export const camera = /* glsl */ `
uniform sampler2D uPlate;
uniform vec3 uPlateFix;
uniform float uPlateOk;
uniform vec2 mao[21];
uniform vec2 cotovelo, normal;
uniform bool atravessa, inverter, mascara;

vec2 tela(vec2 p) { return vec2(p.x/1.77777778,1.-p.y); }
vec3 cena(vec2 uv) { return textureLod(uCam,camUv(vec2(uv.x,1.-uv.y)),0.).rgb; }
` + universo + /* glsl */ `
float recorte(vec2 p) {
  if (min(p.x,p.y)<0. || p.x>tamanho.x || p.y>1.) return 0.;
  float s = max(length(mao[5]-mao[17]),length(mao[9]-mao[0])*.77);
  if (distance(p,mao[0])>max(3.2*s,distance(cotovelo,mao[0])+s)) return 0.;
  float d = segmento(p,mao[0],cotovelo)-s*.49;
  d = min(d,segmento(p,mao[0],mao[9])-s*.51);
  d = min(d,segmento(p,mao[5],mao[17])-s*.28);
  for (int j=0; j<5; j++) {
    int i = j*4+1;
    d = min(d,segmento(p,mao[i],mao[i+1])-s*.18);
    d = min(d,segmento(p,mao[i+1],mao[i+2])-s*.154);
    d = min(d,segmento(p,mao[i+2],mao[i+3])-s*.138);
  }
  float m = 1.-smoothstep(-.003,.005,d);
  if (m<.001) return 0.;
  vec2 uv = tela(p);
  vec3 c = cena(p/tamanho);
  // The blue wall often shows between two fingers even on the same mask pixel.
  float azul = smoothstep(.07,.29,c.b-max(c.r,c.g));
  float corpo = mascara ? smoothstep(.06,.51,maskAt(uv,0.)) : 1.;
  return m*corpo*(1.-azul);
}
void main() {
  vec2 uv = vec2(vUv.x,1.-vUv.y);
  vec2 p = uv*tamanho;
  vec3 base = cena(uv);
  if (queda>=0.) {
    vec4 c = colapso(p);
    gl_FragColor = vec4(mix(base,c.rgb,c.a),1.);
    return;
  }
  vec3 c = janela(janela(base,p,a),p,b);
  if (atravessa) {
    vec4 entrada = inverter ? b : a, saida = inverter ? a : b;
    vec2 rel = p-entrada.xy;
    float corte = smoothstep(-.004,.004,dot(rel,normal));
    float m = recorte(p);
    // In front of the entrance until it crosses the plane. Past its far
    // rim replace what would stick out with the calibrated background.
    if (m>0.) {
      vec3 fundo = texture2D(uPlate,camUv(vUv)).rgb+uPlateFix;
      if (uPlateOk<.5) fundo = cena(clamp(uv+vec2(-normal.y,normal.x)*.14,0.,1.));
      float fora = smoothstep(.96,1.02,length(rel)/entrada.z);
      c = mix(c,fundo,fora*m*corte);
      c = mix(c,base,m*(1.-corte));
    }
    vec2 origem = (p-saida.xy)*(entrada.z/saida.z);
    float emerge = smoothstep(-.004,.004,dot(origem,normal));
    if (emerge>0.) {
      vec2 q = origem+entrada.xy;
      c = mix(c,cena(q/tamanho),recorte(q)*emerge);
    }
  }
  gl_FragColor = vec4(c+riscar(p),1.);
}
`

export function criarDesenho(motor) {
  const { THREE, uniforms, quad, VERT, GLSL_COMMON } = motor
  const u = {
    ...uniforms, ...criarUniformes(THREE),
    mao: { value: Array.from({ length: 21 }, () => new THREE.Vector2()) },
    normal: { value: new THREE.Vector2() }, cotovelo: { value: new THREE.Vector2() },
    atravessa: { value: false }, inverter: { value: false }, mascara: { value: false },
  }
  const cena = quad(new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: GLSL_COMMON + camera, uniforms: u, depthTest: false, depthWrite: false,
  }))
  function desenhar(r, estado, now) {
    const { portais, passagem, pontos, sentido, queda, volta, centro } = estado
    u.tempo.value = now / 1000
    u.queda.value = queda
    u.volta.value = volta
    u.centro.value.set(centro.x, centro.y, centro.r)
    traco(u, pontos, sentido)
    for (const [i, v] of [u.a, u.b].entries()) {
      const p = portais[i]
      if (!p) v.value.set(0, 0, 0, 0)
      else v.value.set(p.x, p.y, p.r, 1 - Math.pow(1 - Math.min(1, (now - p.t) / 340), 3))
    }
    u.atravessa.value = !!passagem
    if (passagem) {
      const { h, n, i } = passagem
      u.inverter.value = i === 1
      u.normal.value.set(n.x, n.y)
      u.mascara.value = now - motor.mascaraEm < 350
      h.forEach((p, j) => u.mao.value[j].set(p.x, p.y))
      const punho = u.mao.value[0]
      const alvo = u.cotovelo.value.copy(punho).addScaledVector(u.normal.value, -.36)
      if (motor.pose.seen) {
        const cotovelos = motor.pose.elbows.filter(Boolean).map(p => new THREE.Vector2(p.x * W, 1 - p.y))
        cotovelos.sort((l, r) => l.distanceTo(alvo) - r.distanceTo(alvo))
        if (cotovelos[0]?.distanceTo(alvo) < .32) alvo.copy(cotovelos[0])
      }
    }
    r.renderer.render(cena, r.ortho)
  }
  return desenhar
}
