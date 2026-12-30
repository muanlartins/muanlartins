// The mime's clowning (Luan, 2026-12-29: his eyes read as two black holes; "olhos esbugalhados e outras coisas cômicas
// dignas de mímicos estilo palhaço"). Everything here is drawn by the page, nothing from recordings or models:
//
// - Painted eyes over his own ("Olhos definidos"): white, a brown iris, a catchlight and a heavy liner, half again as
//   big as the real ones. They look where he looks (the iris points), blink when he blinks and open with him.
// - One-offs: the eyes popping out ("esbugalhar"), the jaw on the floor with the tongue rolled out ("queixo"), jets of
//   tears that flood the picture ("chorar"), spirals and stars round his head ("tonto"), hearts ("apaixonado"), a pie
//   in the face ("torta") and the red nose's horn ("buzina").
// - With "Reage à minha cara": eyebrows held up pop his eyes, a wide open mouth drops his jaw, and a fingertip on the
//   nose honks it.
// In a scene that cuts him out (Terapia, Aula) what leaves his body is cut with the background, like any filter's.

import * as sons from "./palhacadas-sons.js"

// How long each lasts (s).
export const DURA = { esbugalhar: 2.6, queixo: 3, chorar: 6.5, tonto: 5.5, apaixonado: 5, torta: 8.5, buzina: 0.7 }
const OLHO_CM = [3.18, 2.63] // the eyes' middles on the canonical face (cm)
const AUMENTO = 1.42 // the painted eye against the real one
const N_GOTAS = 1100

const RUIDO = /* glsl */ `
  // (Rounded to whole cells: floor() a hair off its integer gave a cell two values, and square seams.)
  float h21(vec2 p) { p = floor(p + 0.5); vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }`

/** A spring from `x` towards a target: overshoots and wobbles (`k` stiffness, `c` damping). */
function mola(k, c) {
  let x = 0, v = 0
  return {
    get x() { return x },
    passo(alvo, dt) {
      // Small steps, so a slow frame can't blow it up.
      for (let r = Math.min(dt, 0.1); r > 0; r -= 1 / 240) {
        const h = Math.min(r, 1 / 240)
        v += (k * (alvo - x) - c * v) * h
        x += v * h
      }
      return x
    },
    zera() { x = v = 0 },
  }
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export function criarPalhacadas(m, st) {
  const { THREE } = m
  const va = () => m.W / m.H
  const desde = {} // when each one-off began (performance.now())
  let agora = 0
  let preparado = false
  /** Seconds into a one-off, or -1. */
  const em = (id) => {
    const t = desde[id] === undefined ? -1 : (agora - desde[id]) / 1000
    return t >= 0 && t < DURA[id] ? t : -1
  }
  // Each cue's gain, so all sit about 5 dB over the film's piano at their loudest (measured offline).
  const GANHO = { queixo: 0.5, splat: 0.6, apaixonado: 0.8, buzina: 1.5, esbugalhar: 1.3, tonto: 1.5, chorar: 1.9, arremesso: 4 }
  const saidas = {}
  function som(nome, ...a) {
    if (!st.on || !st.opts.graca || !m.sfx?.ctx || !m.sfx.on) return
    if (!saidas[nome]) {
      saidas[nome] = m.sfx.ctx.createGain()
      saidas[nome].gain.value = GANHO[nome]
      saidas[nome].connect(m.sfx.saida)
    }
    sons[nome](m.sfx.ctx, saidas[nome], ...a)
  }

  // ---------- flat pieces, placed on the box by a centre and two half axes ----------
  const VERT_CHAPA = /* glsl */ `
    uniform vec2 uC, uX, uY;
    varying vec2 p;
    void main() { p = position.xy; gl_Position = vec4((uC + uX * p.x + uY * p.y) * 2.0 - 1.0, 0.0, 1.0); }`
  function chapa(uniforms, fragmentShader) {
    const u = { uC: { value: new THREE.Vector2() }, uX: { value: new THREE.Vector2() }, uY: { value: new THREE.Vector2() }, ...uniforms }
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT_CHAPA, fragmentShader, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)
    mesh.frustumCulled = false
    const cena = new THREE.Scene()
    cena.add(mesh)
    return { u, cena }
  }

  // ---------- the painted eyes ----------
  // In half eye widths (the painted one's): x across, y up. `uAb` how open, `uIris` where it looks, `uTipo` 0 an eye,
  // 1 a spiral, 2 a heart, 3 the empty socket (the eyeball is out),
  // 4 squeezed shut, crying (> <).
  const FRAG_OLHO = /* glsl */ `
    uniform float uAb, uTipo, uT, uAlfa, uPx, uLado;
    uniform vec2 uIris;
    varying vec2 p;
    ${RUIDO}
    float coracao(vec2 k) {
      float f = pow(dot(k, k) - 0.62, 3.0) - k.x * k.x * k.y * k.y * k.y * 1.35;
      // (The curve's own slope, not fwidth: far from it the cube grows too fast for a pixel's difference.)
      vec2 g = vec2(6.0 * k.x * pow(dot(k, k) - 0.62, 2.0) - 2.7 * k.x * k.y * k.y * k.y, 6.0 * k.y * pow(dot(k, k) - 0.62, 2.0) - 4.05 * k.x * k.x * k.y * k.y);
      return smoothstep(uPx, -uPx, f / max(length(g), 0.02));
    }
    void main() {
      vec2 q = p * 1.7;
      float aa = uPx;
      vec3 c = vec3(0.0);
      float a = 0.0;
      if (uTipo > 3.5) {
        // Two thick strokes meeting towards the nose.
        vec2 k = vec2(q.x * uLado, abs(q.y - 0.04 * sin(uT * 21.0)));
        vec2 A = vec2(-0.62, 0.0), B = vec2(0.72, 0.6);
        float t = clamp(dot(k - A, B - A) / dot(B - A, B - A), 0.0, 1.0);
        float d = length(k - A - (B - A) * t) - mix(0.17, 0.09, t);
        a = smoothstep(aa, -aa, d);
        c = vec3(0.012);
      } else if (uTipo > 2.5) {
        float d = length(q / vec2(0.92, 0.72));
        c = mix(vec3(0.01), vec3(0.16, 0.04, 0.04), smoothstep(0.55, 1.0, d));
        a = smoothstep(1.0 + aa, 1.0 - aa, d);
      } else if (uTipo > 1.5) {
        // A heart, beating.
        float bate = 1.0 + 0.16 * pow(abs(sin(uT * 5.2)), 6.0);
        vec2 k = q / (0.86 * bate);
        k.y += 0.04;
        a = coracao(k);
        c = vec3(1.0, 0.1, 0.34) * (0.86 + 0.14 * smoothstep(-0.8, 0.7, q.y));
        c = mix(c, vec3(1.0), smoothstep(0.17, 0.1, length((q - vec2(-0.36, 0.36)) / vec2(1.0, 0.7))));
        // A black outline round it.
        c = mix(vec3(0.02), c, a);
        a = max(a, coracao(k * 0.87));
      } else if (uTipo > 0.5) {
        float r = length(q);
        float g = atan(q.y, q.x * uLado);
        float s = fract(r * 2.5 - g / 6.28318 - uT * 1.5);
        float w = max(fwidth(r) * 2.5, 0.02);
        float l = smoothstep(0.0, w, s) * smoothstep(0.46 + w, 0.46, s);
        c = mix(vec3(0.97), vec3(0.03), l);
        c = mix(c, vec3(0.03), smoothstep(0.93 - aa, 0.93 + aa, r));
        a = smoothstep(1.06 + aa, 1.06 - aa, r);
      } else {
        float ax = min(abs(q.x), 1.0);
        float cima = mix(-0.2, 0.74, uAb) * (1.0 - pow(ax, 2.3));
        float baixo = -mix(0.26, 0.56, uAb) * (1.0 - pow(ax, 2.6));
        cima = max(cima, baixo);
        // The white, rounder at its sides, in the upper lid's shadow.
        c = vec3(0.99, 0.985, 0.97) * (1.0 - 0.16 * q.x * q.x);
        // The iris: a dark ring, brown fibres lighter below, the pupil, two catchlights that stay put.
        vec2 d = q - uIris;
        float r = length(d);
        float R = 0.44;
        float fib = 0.75 + 0.5 * vn(vec2(atan(d.y, d.x) * 7.0, r * 5.0));
        vec3 iris = mix(vec3(0.2, 0.095, 0.035), vec3(0.62, 0.34, 0.13), smoothstep(0.3, -0.42, d.y)) * fib;
        iris = mix(iris, vec3(0.03, 0.015, 0.01), smoothstep(0.66, 0.98, r / R));
        c = mix(c, iris, smoothstep(R + aa, R - aa, r));
        c = mix(c, vec3(0.008), smoothstep(0.22 + aa, 0.22 - aa, r));
        c *= 1.0 - 0.45 * smoothstep(0.3, 0.0, cima - q.y);
        c = mix(c, vec3(1.0), smoothstep(0.125 + aa, 0.125 - aa, length(d - vec2(-0.15, 0.17))));
        c = mix(c, vec3(0.9), 0.7 * smoothstep(0.06 + aa, 0.06 - aa, length(d - vec2(0.16, -0.17))));
        float dentro = smoothstep(-aa, aa, cima - q.y) * smoothstep(-aa, aa, q.y - baixo) * step(abs(q.x), 1.0);
        // The liner: heavy above, thin below, flicked out at the outer corner.
        float canto = max(0.0, q.x * uLado);
        float gc = 0.13 + 0.07 * canto, gb = 0.06;
        float ex = abs(q.x) - 1.0;
        float traco = smoothstep(gc + aa, gc - aa, abs(q.y - cima - gc * 0.5)) + smoothstep(gb + aa, gb - aa, abs(q.y - baixo));
        traco = min(traco, 1.0) * smoothstep(0.04, -0.02, ex);
        vec2 f = vec2(q.x * uLado - 0.93, q.y - 0.02);
        float fl = 0.13 * (1.0 - clamp(f.x / 0.48, 0.0, 1.0));
        traco = max(traco, smoothstep(fl + aa, fl - aa, abs(f.y - f.x * 0.42)) * step(0.0, f.x) * step(f.x, 0.48));
        c = mix(c, vec3(0.012), traco);
        a = max(dentro, traco);
      }
      a *= uAlfa;
      if (a < 0.004) discard;
      gl_FragColor = vec4(c, a);
    }`
  // [the outer corner, the inner one, the lids' middles, the iris, the blendshape's side, its side on the box's face]
  const OLHOS = [
    { fora: 33, dentro: 133, cima: 159, baixo: 145, lado: "Right", s: -1 },
    { fora: 263, dentro: 362, cima: 386, baixo: 374, lado: "Left", s: 1 },
  ].map((o) => ({
    ...o,
    ab: 1,
    gx: 0,
    gy: 0,
    c: new THREE.Vector2(0.5, 0.5),
    ...chapa({ uAb: { value: 1 }, uTipo: { value: 0 }, uT: { value: 0 }, uAlfa: { value: 0 }, uPx: { value: 0.03 }, uLado: { value: o.s }, uIris: { value: new THREE.Vector2() } }, FRAG_OLHO),
  }))

  // ---------- his face, read ----------
  const expr = () => (m.q.has("debug") && window.__expressoes ? { ...m.expressoes, ...window.__expressoes } : m.expressoes) || {}
  const cara = { base: null, susto: 0, boca: 0, soltouSusto: true, soltouBoca: true }
  function lerCara(dt) {
    const e = expr()
    const v = (k) => e[k] || 0
    const sobe = 0.5 * ((v("eyeWideLeft") + v("eyeWideRight")) / 2) + 0.5 * Math.max(v("browInnerUp"), (v("browOuterUpLeft") + v("browOuterUpRight")) / 2)
    if (!m.headSeen || e.jawOpen === undefined) {
      cara.susto = cara.boca = 0
      return
    }
    // Against his own resting face, learnt slowly (everyone's brows rest somewhere else, and glasses move them).
    if (cara.base === null) cara.base = sobe
    if (sobe - cara.base < 0.12) cara.base += (sobe - cara.base) * (1 - Math.exp(-dt / (sobe < cara.base ? 0.6 : 6)))
    const reage = st.opts.reage ? 1 : 0
    cara.susto = reage * sm(0.16, 0.42, sobe - cara.base)
    cara.boca = reage * sm(0.42, 0.78, v("jawOpen"))
  }

  // ---------- the eyeballs ----------
  const cena3 = new THREE.Scene()
  const raiz = new THREE.Group()
  raiz.matrixAutoUpdate = false
  cena3.add(raiz)
  // His head, depth only: what goes round behind it hides.
  const cabecaOculta = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial({ colorWrite: false }))
  cabecaOculta.scale.set(7.3, 10, 8.6)
  cabecaOculta.position.set(0, 0.6, -4.9)
  cabecaOculta.renderOrder = -1
  raiz.add(cabecaOculta)
  const VERT_3D = /* glsl */ `
    varying vec3 vP, vN, vV;
    void main() {
      vP = position;
      vN = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vV = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }`
  const LUZ = /* glsl */ `
    const vec3 L = vec3(-0.42, 0.72, 0.55);
    float brilho(vec3 n, vec3 v, float e) { return pow(max(0.0, dot(n, normalize(normalize(L) + v))), e); }`
  const globoMat = new THREE.ShaderMaterial({
    vertexShader: VERT_3D,
    fragmentShader: /* glsl */ `
      varying vec3 vP, vN, vV;
      ${RUIDO}
      ${LUZ}
      void main() {
        vec3 o = normalize(vP), n = normalize(vN), v = normalize(vV);
        float g = acos(clamp(o.z, -1.0, 1.0));
        float az = atan(o.y, o.x);
        vec3 c = vec3(0.985, 0.975, 0.95);
        // Veins: thin wandering lines from the back, fading before the iris.
        float vz = az * 2.4 + 0.9 * vn(vec2(az * 3.0, g * 7.0));
        float veia = smoothstep(0.1, 0.0, abs(fract(vz) - 0.5)) * smoothstep(0.62, 1.15, g) * step(0.35, h21(vec2(floor(vz), 3.0)));
        c = mix(c, vec3(0.78, 0.12, 0.1), veia * 0.75);
        c = mix(c, vec3(0.9, 0.5, 0.45), smoothstep(1.2, 1.9, g) * 0.6);
        // A small iris: the more white round it, the more startled.
        float aa = fwidth(g) * 1.2;
        float fib = 0.75 + 0.5 * vn(vec2(az * 9.0, g * 6.0));
        vec3 iris = mix(vec3(0.6, 0.33, 0.12), vec3(0.22, 0.1, 0.04), smoothstep(-0.2, 0.3, o.y)) * fib;
        iris = mix(iris, vec3(0.02), smoothstep(0.3, 0.4, g));
        c = mix(c, iris, smoothstep(0.4 + aa, 0.4 - aa, g));
        c = mix(c, vec3(0.005), smoothstep(0.17 + aa, 0.17 - aa, g));
        float dif = 0.62 + 0.42 * max(0.0, dot(n, normalize(L)));
        c *= dif * (0.62 + 0.38 * smoothstep(0.0, 0.5, dot(n, v)));
        c += vec3(1.0) * smoothstep(0.35, 0.6, brilho(n, v, 70.0));
        // An ink line at its outline, so it stands off the white face.
        c = mix(vec3(0.02), c, smoothstep(0.16, 0.3, dot(n, v)));
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
  const nervoMat = new THREE.ShaderMaterial({
    vertexShader: VERT_3D,
    fragmentShader: /* glsl */ `
      varying vec3 vP, vN, vV;
      ${LUZ}
      void main() {
        vec3 n = normalize(vN), v = normalize(vV);
        vec3 c = mix(vec3(0.5, 0.1, 0.1), vec3(0.85, 0.36, 0.33), 0.5 + 0.5 * sin(vP.y * 22.0 + vP.x * 3.0));
        c *= 0.55 + 0.5 * max(0.0, dot(n, normalize(L)));
        c += 0.4 * brilho(n, v, 30.0);
        c = mix(vec3(0.03, 0.0, 0.0), c, smoothstep(0.12, 0.35, dot(n, v)));
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
  const esfera = new THREE.SphereGeometry(1, 48, 32)
  const tubo = new THREE.CylinderGeometry(0.45, 0.8, 1, 20, 12, true)
  tubo.translate(0, 0.5, 0)
  const globos = [-1, 1].map((s) => {
    const globo = new THREE.Mesh(esfera, globoMat)
    const nervo = new THREE.Mesh(tubo, nervoMat)
    raiz.add(globo, nervo)
    // Each on its own spring, so they never wobble alike.
    return { s, globo, nervo, m: s < 0 ? mola(260, 9) : mola(200, 7.5) }
  })
  const EIXO_Y = new THREE.Vector3(0, 1, 0)
  function moverGlobos(dt) {
    const t = em("esbugalhar")
    // On the button: out at once, held shaking, and sucked back in. By his brows: as far as they go up.
    const alvo = t >= 0 && t < DURA.esbugalhar - 0.55 ? 1 : em("tonto") >= 0 || em("apaixonado") >= 0 || em("torta") >= 0 ? 0 : cara.susto * 0.62
    for (const [i, g] of globos.entries()) {
      const x = Math.max(0, g.m.passo(alvo, dt))
      g.x = x
      const on = x > 0.05
      g.globo.visible = g.nervo.visible = on
      if (!on) continue
      const treme = t >= 0 ? 0.12 * Math.sin(agora * 0.055 + i * 2) * Math.min(1, x) : 0
      const o = new THREE.Vector3(g.s * OLHO_CM[0], OLHO_CM[1], 2.6)
      // Out towards the viewer, apart, one higher than the other.
      const p = o.clone().add(new THREE.Vector3(g.s * (2.6 * x + treme), (g.s > 0 ? 1.5 : 0.5) * x + treme, 1.3 + 11 * x))
      g.globo.position.copy(p)
      const r = 1.45 + (g.s > 0 ? 1.05 : 0.8) * Math.min(1.3, x)
      // Stretched along its way while it moves fast.
      g.globo.scale.set(r, r, r * (1 + 0.12 * Math.min(1, x)))
      g.globo.rotation.set(-OLHOS[i].gy * 0.5, OLHOS[i].gx * 0.6, 0)
      g.nervo.position.copy(o)
      const d = p.clone().sub(o)
      g.nervo.quaternion.setFromUnitVectors(EIXO_Y, d.clone().normalize())
      g.nervo.scale.set(1, d.length(), 1)
    }
  }

  // ---------- the red nose ----------
  const nU = { uAperta: { value: 0 } }
  const nariz = new THREE.Mesh(
    esfera,
    new THREE.ShaderMaterial({
      uniforms: nU,
      vertexShader: VERT_3D,
      fragmentShader: /* glsl */ `
        uniform float uAperta;
        varying vec3 vP, vN, vV;
        ${RUIDO}
        ${LUZ}
        void main() {
          vec3 n = normalize(vN), v = normalize(vV);
          // Foam's pores. (More blue than green in it: that's what the silent film's shader knows this red by.)
          float poro = vn(vP.xy * 26.0 + vP.z * 13.0);
          float dif = 0.42 + 0.72 * max(0.0, dot(n, normalize(L)));
          vec3 c = vec3(0.93, 0.03, 0.22) * dif * (0.86 + 0.2 * poro);
          c *= 0.55 + 0.45 * smoothstep(0.0, 0.55, dot(n, v));
          c += vec3(1.0, 0.86, 0.9) * (0.75 * smoothstep(0.3, 0.8, brilho(n, v, 38.0)) + 0.1 * brilho(n, v, 6.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  )
  raiz.add(nariz)
  const apertao = mola(420, 11)
  let narizK = 0
  let tocando = false
  let tocouEm = -1e9
  function moverNariz(dt, now) {
    narizK += ((st.opts.nariz && st.maquiagem > 0.6 ? 1 : 0) - narizK) * (1 - Math.exp(-dt / 0.09))
    const t = em("buzina")
    const x = apertao.passo(t >= 0 && (t < 0.16 || (t > 0.26 && t < 0.42)) ? 1 : 0, dt)
    nariz.visible = narizK > 0.02
    const r = 1.42 * narizK * (1 + 0.02 * Math.sin(now * 0.003))
    nariz.scale.set(r * (1 + 0.3 * x), r * (1 - 0.34 * x), r * (1 - 0.05 * x))
    nariz.position.set(0, -0.95, 7.7)
    // A fingertip on it honks it, once for each touch.
    const fl = m.faceLm
    if (!st.opts.nariz || !st.opts.reage || !fl) return void (tocando = false)
    const cm = escala().cm
    const [nx, ny] = m.toScreen(fl[4].x, fl[4].y)
    const perto = (m.lastHands || []).some((h) => h?.length >= 21 && [4, 8, 12].some((i) => {
      const [x, y] = m.toScreen(h[i].x, h[i].y)
      return Math.hypot((x - nx) * va(), y - ny) < cm * (tocando ? 3.2 : 2.1)
    }))
    if (perto && !tocando && now - tocouEm > 500) {
      tocouEm = now
      fazer("buzina", now)
    }
    tocando = perto
  }
  /** His face's axes on the box: a centimetre in box heights, right and up (aspect corrected). */
  function escala() {
    const fl = m.faceLm
    const a = va()
    const S = (i) => m.toScreen(fl[i].x, fl[i].y)
    const [tx, ty] = S(10), [bx, by] = S(152), [lx, ly] = S(234), [rx, ry] = S(454)
    const up = [(tx - bx) * a, ty - by]
    const alto = Math.hypot(...up) || 1e-3
    const rt = [(rx - lx) * a, ry - ly]
    const larg = Math.hypot(...rt) || 1e-3
    return { cm: Math.max(alto / 17.7, larg / 15.3), up: up.map((v) => v / alto), rt: rt.map((v) => v / larg), alto, larg, meio: [(tx + bx) / 2, (ty + by) / 2] }
  }

  // ---------- the stars round his head ----------
  const estrelas = []
  {
    const f = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.46 : 1
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      f[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r)
    }
    f.closePath()
    const g = new THREE.ExtrudeGeometry(f, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.12, bevelSegments: 3 })
    g.center()
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT_3D,
      fragmentShader: /* glsl */ `
        varying vec3 vP, vN, vV;
        ${LUZ}
        void main() {
          vec3 n = normalize(vN), v = normalize(vV);
          vec3 c = mix(vec3(0.95, 0.6, 0.08), vec3(1.0, 0.86, 0.3), 0.5 + 0.5 * n.y) * (0.6 + 0.5 * max(0.0, dot(n, normalize(L))));
          c += 0.7 * brilho(n, v, 24.0);
          c = mix(vec3(0.15, 0.06, 0.0), c, smoothstep(0.05, 0.25, dot(n, v)));
          gl_FragColor = vec4(c, 1.0);
        }`,
    })
    for (let i = 0; i < 6; i++) {
      const e = new THREE.Mesh(g, mat)
      e.visible = false
      raiz.add(e)
      estrelas.push(e)
    }
  }
  function moverEstrelas() {
    const t = em("tonto")
    const k = t < 0 ? 0 : sm(0, 0.35, t) * (1 - sm(DURA.tonto - 0.5, DURA.tonto, t))
    estrelas.forEach((e, i) => {
      e.visible = k > 0.01
      if (!e.visible) return
      const a = t * 3.4 + (i / estrelas.length) * Math.PI * 2
      e.position.set(Math.cos(a) * 12.5, 7.6 + Math.sin(a * 2 + t * 2) * 1.1 + Math.cos(a) * 1.6, -3.5 + Math.sin(a) * 12.5)
      e.rotation.set(0.2 * Math.sin(t * 5 + i), t * 4 + i, 0.4 * Math.sin(t * 3 + i * 2))
      e.scale.setScalar((i % 2 ? 1.15 : 1.55) * k)
    })
  }

  // ---------- the pie ----------
  // Seen from behind as it flies at him: the fluted tin, the crust's crimped edge past its rim.
  const torta = new THREE.Group()
  {
    const N = 96
    const gomos = (geo, forca, y0) => {
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = p.getY(i)
        const r = Math.hypot(x, z)
        if (r < 0.1) continue
        const a = Math.atan2(z, x)
        const k = 1 + forca * Math.sin(a * 26) * sm(y0[0], y0[1], y)
        p.setXYZ(i, x * k, y, z * k)
      }
      geo.computeVertexNormals()
      return geo
    }
    const V = (l) => l.map(([r, y]) => new THREE.Vector2(r, y))
    const lata = gomos(new THREE.LatheGeometry(V([[0.01, 0], [2, 0], [2.1, 0.12], [4.2, 0.12], [4.3, 0], [6.6, 0], [6.9, 0.15], [8.3, 2.1], [8.5, 2.35], [9, 2.4], [9.05, 2.55]]), N), 0.018, [0.1, 1])
    const massa = gomos(new THREE.LatheGeometry(V([[8.4, 2.3], [9.2, 2.35], [9.9, 2.75], [9.9, 3.4], [9.2, 3.8], [8.2, 3.5]]), N), 0.045, [2, 2.6])
    const env = m.roomEnv()
    torta.add(
      new THREE.Mesh(lata, new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: 0.95, roughness: 0.32, envMap: env, side: THREE.DoubleSide })),
      new THREE.Mesh(massa, new THREE.MeshStandardMaterial({ color: 0x9c4a14, roughness: 0.85, envMapIntensity: 0.35, envMap: env, side: THREE.DoubleSide })),
    )
    torta.visible = false
    cena3.add(torta)
    const sol = new THREE.DirectionalLight(0xffffff, 1.5)
    sol.position.set(-0.4, 1, 0.8)
    cena3.add(sol, new THREE.HemisphereLight(0xffffff, 0x333333, 0.6))
  }
  const VOO = 0.42
  const tP = new THREE.Vector3(), tQ = new THREE.Quaternion(), tS = new THREE.Vector3()
  const VIRA = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
  let bateu = true
  function moverTorta(dt, now) {
    const t = em("torta")
    torta.visible = t >= 0 && t < 2.1 && !!m.cabeca
    if (!torta.visible) return
    m.cabeca.decompose(tP, tQ, tS)
    const alvo = new THREE.Vector3(0, -0.6, 11.5).applyMatrix4(m.cabeca)
    if (t < VOO) {
      // From beside the camera, low on the right, in an arc.
      const k = t / VOO
      const de = new THREE.Vector3(9, -9, -14)
      torta.position.lerpVectors(de, alvo, k)
      torta.position.y += Math.sin(k * Math.PI) * 5
      torta.quaternion.copy(tQ).multiply(VIRA).multiply(new THREE.Quaternion().setFromAxisAngle(EIXO_Y, k * 5))
      torta.scale.setScalar(1)
      return
    }
    // Stuck a moment, then it peels off and drops.
    const f = Math.max(0, t - 0.95)
    torta.position.copy(alvo).add(new THREE.Vector3(1.2 * f, -5 * f - 60 * f * f, 6 * f))
    torta.quaternion.copy(tQ).multiply(VIRA).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 1.6 * f)).multiply(new THREE.Quaternion().setFromAxisAngle(EIXO_Y, 5))
    const am = t - VOO < 0.12 ? 1 + 0.12 * Math.sin(((t - VOO) / 0.12) * Math.PI) : 1
    torta.scale.set(am, 1, am)
  }
  const creme = chapa(
    { uK: { value: 0 }, uEsc: { value: 0 }, uSai: { value: 0 }, uS: { value: 0 } },
    /* glsl */ `
      uniform float uK, uEsc, uSai, uS;
      varying vec2 p;
      ${RUIDO}
      float fbm(vec2 x) { return 0.55 * vn(x) + 0.28 * vn(x * 2.1 + 7.0) + 0.17 * vn(x * 4.3 + 3.0); }
      // How thick the cream is: a splat's lobes, its swirls, and the drips running down from its lower edge.
      float grosso(vec2 q) {
        float g = atan(q.y, q.x), r = length(q * vec2(1.0, 0.75));
        float borda = 0.92 + 0.3 * (vn(vec2(cos(g), sin(g)) * 2.4 + uS) - 0.4) + 0.12 * sin(g * 9.0 + uS * 3.0) * vn(vec2(cos(g), sin(g)) * 1.7 + 5.0);
        float d = borda * uK - r;
        float col = vn(vec2(q.x * 5.0 + uS, 4.0));
        float ponta = -0.95 - uEsc * (0.25 + 1.1 * col * col);
        float fio = min(smoothstep(0.42, 0.62, col) * 0.2 - 0.02, (q.y - ponta) * 0.9);
        fio = min(fio, (0.86 - abs(q.x)) * 0.8);
        if (q.y > -0.6) fio = -1.0;
        d = max(d, fio);
        vec2 w = q + vec2(0.0, uEsc * 0.35) + 0.25 * vec2(fbm(q * 2.0 + uS), fbm(q * 2.0 + 9.0));
        // Whipped: soft ridges folded over each other.
        float n = 0.65 * (1.0 - abs(2.0 * vn(w * 3.1) - 1.0)) + 0.35 * vn(w * 6.3 + 4.0);
        return smoothstep(0.0, 0.26, d) * (0.5 + 0.75 * n) - uSai * (1.35 - 0.5 * smoothstep(0.6, -1.0, q.y));
      }
      void main() {
        vec2 q = p * vec2(1.7, 2.4) + vec2(0.0, -0.2);
        float h = grosso(q);
        float a = smoothstep(0.03, 0.1, h);
        // A soft shadow under its edge, so white cream shows on a white face.
        float s = smoothstep(-0.0, 0.14, grosso(q + vec2(-0.03, 0.055))) * 0.5 * (1.0 - uSai);
        if (max(a, s) < 0.004) discard;
        float e = 0.018;
        vec3 n = normalize(vec3(h - grosso(q + vec2(e, 0.0)), h - grosso(q + vec2(0.0, e)), e * 3.6));
        float dif = max(0.0, dot(n, normalize(vec3(-0.5, 0.75, 0.6))));
        vec3 c = mix(vec3(0.5, 0.45, 0.42), vec3(1.0, 0.985, 0.94), smoothstep(0.0, 0.85, dif));
        c += 0.3 * pow(max(0.0, dot(n, normalize(vec3(-0.3, 0.55, 0.9)))), 30.0);
        // The filling in streaks, and crumbs of crust.
        float rec = smoothstep(0.62, 0.68, fbm(q * 2.6 + 21.0 + uS));
        c = mix(c, vec3(0.42, 0.03, 0.05) * (0.5 + 0.8 * dif), rec * 0.9);
        vec2 gr = floor(q * 13.0);
        vec2 jt = vec2(h21(gr + 3.0), h21(gr + 11.0)) * 0.5 - 0.25;
        float mg = step(0.965, h21(gr + floor(uS))) * smoothstep(0.3, 0.2, length(fract(q * 13.0) - 0.5 - jt));
        c = mix(c, vec3(0.6, 0.34, 0.13) * (0.5 + 0.7 * dif), mg);
        gl_FragColor = vec4(mix(vec3(0.03), c, a), max(a, s));
      }`,
  )
  function moverCreme(now) {
    const t = em("torta")
    const on = t >= VOO && !!m.faceLm
    creme.on = on
    if (t >= 0 && t < VOO) bateu = false
    if (!on) return
    const e = escala()
    creme.u.uC.value.set(...e.meio)
    const w = Math.max(e.larg * 0.5, 6.4 * e.cm)
    creme.u.uX.value.set((e.rt[0] * w * 1.7) / va(), e.rt[1] * w * 1.7)
    creme.u.uY.value.set((e.up[0] * w * 2.4) / va(), e.up[1] * w * 2.4)
    const f = t - VOO
    creme.u.uK.value = 1.12 * (1 - Math.exp(-f / 0.045))
    creme.u.uEsc.value = Math.max(0, f - 0.7) * 0.16
    creme.u.uSai.value = sm(DURA.torta - VOO - 2, DURA.torta - VOO, f)
    if (!bateu) {
      bateu = true
      creme.u.uS.value = Math.floor(Math.random() * 40)
      som("splat")
      m.sacudir?.(380, 16, now)
      for (let i = 0; i < 90; i++) {
        const a = Math.random() * Math.PI * 2, v = (0.35 + Math.random() * 1.1) * (e.larg / 0.3)
        gota(e.meio[0] * va() + Math.cos(a) * w * 0.8, e.meio[1] + Math.sin(a) * w * 0.8, Math.cos(a) * v, Math.sin(a) * v + 0.25, e.cm * (0.14 + Math.random() ** 3 * 0.75), 1)
      }
    }
  }

  // ---------- drops: tears, cream and hearts ----------
  // In box heights (x times the aspect), so they fall true on any box. `tipo` 0 water, 1 cream, 2 a heart (rises).
  const gotas = Array.from({ length: N_GOTAS }, () => ({ v: 0 }))
  let proxima = 0
  function gota(x, y, vx, vy, r, tipo, t = 0) {
    const g = gotas[proxima++ % N_GOTAS]
    Object.assign(g, { v: 1, x, y, vx, vy, r, tipo, t, g: Math.random() })
    return g
  }
  const gGeo = new THREE.InstancedBufferGeometry()
  gGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
  gGeo.setIndex([0, 1, 2, 0, 2, 3])
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(N_GOTAS * 4), 4).setUsage(THREE.DynamicDrawUsage)
  const aB = new THREE.InstancedBufferAttribute(new Float32Array(N_GOTAS * 4), 4).setUsage(THREE.DynamicDrawUsage)
  gGeo.setAttribute("aA", aA) // x, y, the direction (cos, sin)
  gGeo.setAttribute("aB", aB) // half width, stretch, kind, alpha
  const gMesh = new THREE.Mesh(
    gGeo,
    new THREE.ShaderMaterial({
      uniforms: { uAspecto: { value: 1 } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec4 aA, aB;
        uniform float uAspecto;
        varying vec2 p;
        varying vec2 vK;
        void main() {
          p = position.xy;
          vK = aB.zw;
          vec2 o = vec2(p.x * aB.y, p.y) * aB.x;
          vec2 q = aA.xy + vec2(o.x * aA.z - o.y * aA.w, o.x * aA.w + o.y * aA.z);
          gl_Position = vec4(vec2(q.x / uAspecto, q.y) * 2.0 - 1.0, 0.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 p;
        varying vec2 vK;
        void main() {
          float a; vec3 c;
          if (vK.x > 1.5) {
            vec2 k = p * 1.2;
            float f = pow(dot(k, k) - 0.62, 3.0) - k.x * k.x * k.y * k.y * k.y * 1.35;
            a = smoothstep(1.0, -1.0, f / max(fwidth(f), 1e-5)) * step(length(p), 0.98);
            c = mix(vec3(1.0, 0.1, 0.34), vec3(1.0), 0.8 * smoothstep(0.24, 0.1, length(p - vec2(-0.32, 0.34))));
          } else {
            float r = length(p);
            float w = fwidth(r);
            a = smoothstep(1.0, 1.0 - 2.0 * w, r);
            if (vK.x > 0.5) c = mix(vec3(1.0, 0.98, 0.94), vec3(0.55, 0.5, 0.48), smoothstep(0.1, 1.0, r * 0.7 - p.y * 0.4));
            else {
              // Water: clear inside, a bright rim and a glint.
              c = mix(vec3(0.42, 0.72, 0.98), vec3(0.93, 0.98, 1.0), smoothstep(0.35, 0.95, r));
              c = mix(c, vec3(1.0), smoothstep(0.45, 0.2, length(p - vec2(0.3, 0.3))));
              a *= 0.88;
            }
          }
          a *= vK.y;
          if (a < 0.004) discard;
          gl_FragColor = vec4(c, a);
        }`,
    }),
  )
  gMesh.frustumCulled = false
  const gCena = new THREE.Scene()
  gCena.add(gMesh)
  let vivas = 0
  let coracoes = 0
  function moverGotas(dt) {
    vivas = coracoes = 0
    for (const g of gotas) {
      if (!g.v) continue
      g.t += dt
      if (g.tipo === 2) {
        g.vy += 0.12 * dt
        g.x += (g.vx + 0.09 * Math.sin(g.t * 4 + g.g * 9)) * dt
      } else {
        g.vy -= 1.9 * dt
        g.x += g.vx * dt
      }
      g.y += g.vy * dt
      if (g.y < -0.08 || g.t > (g.tipo === 2 ? 1.9 : 3) || g.y < nivel.y - 0.02) {
        g.v = 0
        continue
      }
      const v = Math.hypot(g.vx, g.vy) || 1
      const i = vivas++ * 4
      const heart = g.tipo === 2
      if (heart) coracoes++
      const giro = heart ? 0.35 * Math.sin(g.t * 3 + g.g * 9) : 0
      aA.array[i] = g.x
      aA.array[i + 1] = g.y
      aA.array[i + 2] = heart ? Math.cos(giro) : g.vx / v
      aA.array[i + 3] = heart ? Math.sin(giro) : g.vy / v
      aB.array[i] = g.r * (heart ? sm(0, 0.25, g.t) : 1)
      aB.array[i + 1] = heart ? 1 : 1 + Math.min(3.2, v * (g.tipo ? 0.35 : 2.4))
      aB.array[i + 2] = g.tipo
      aB.array[i + 3] = heart ? 1 - sm(1.3, 1.9, g.t) : 1
    }
    gGeo.instanceCount = vivas
    aA.needsUpdate = aB.needsUpdate = true
    gMesh.material.uniforms.uAspecto.value = va()
  }
  // The jets of tears: a fan out of each eye, pumping, and the water they leave rising up the picture.
  const nivel = { y: 0 }
  let devendo = 0
  function chorar(dt) {
    const t = em("chorar")
    const forte = t < 0 ? 0 : sm(0, 0.3, t) * (1 - sm(4.4, 4.9, t))
    const alvo = t < 0 ? 0 : 0.2 * sm(0.9, 4.6, t) * (1 - sm(5, 6.4, t))
    nivel.y = alvo
    if (forte <= 0 || !m.faceLm) return
    const e = escala()
    const T = e.larg / 0.3
    devendo += 230 * dt * forte
    const n = Math.floor(devendo)
    devendo -= n
    for (let k = 0; k < n; k++)
      for (const o of OLHOS) {
        const bomba = 0.8 + 0.25 * Math.sin(agora * 0.011)
        const vx = o.s * (0.3 + Math.random() * 0.1) * bomba * T ** 0.6, vy = (0.72 + Math.random() * 0.12) * bomba * T ** 0.4
        const antes = Math.random() * dt // spread along the frame, or they come in clumps
        const g = gota(o.c.x * va() + o.s * e.cm * 1.1 + vx * antes, o.c.y + vy * antes, vx, vy, e.cm * (0.2 + Math.random() ** 2 * 0.42), 0)
        g.t = antes
      }
  }
  const agua = chapa(
    { uN: { value: 0 }, uT: { value: 0 }, uA: { value: 1 } },
    /* glsl */ `
      uniform float uN, uT, uA;
      varying vec2 p;
      ${RUIDO}
      void main() {
        vec2 q = vec2((p.x * 0.5 + 0.5) * uA, p.y * 0.5 + 0.5);
        float on = 0.011 * sin(q.x * 17.0 + uT * 3.1) + 0.007 * sin(q.x * 31.0 - uT * 4.3);
        float d = uN + on - q.y;
        float w = fwidth(d) + 1e-5;
        float a = smoothstep(-w, w, d);
        if (a <= 0.0) discard;
        float caust = pow(1.0 - abs(sin(q.x * 9.0 + 1.7 * sin(q.y * 14.0 + uT) + uT * 0.6) * sin(q.y * 21.0 + 1.9 * sin(q.x * 8.0 - uT * 0.8))), 7.0);
        vec3 c = mix(vec3(0.4, 0.74, 0.98), vec3(0.06, 0.25, 0.55), smoothstep(0.0, 0.22, d)) + 0.14 * caust;
        float linha = smoothstep(0.011, 0.004, d);
        gl_FragColor = vec4(mix(c, vec3(0.97, 1.0, 1.0), linha), a * mix(0.62, 0.95, linha));
      }`,
  )
  agua.u.uC.value.set(0.5, 0.5)
  agua.u.uX.value.set(0.5, 0)
  agua.u.uY.value.set(0, 0.5)

  // ---------- the jaw ----------
  // How far the makeup's mesh hangs its chin (cm: index.js moves the points), and the tongue rolled out over it.
  const queixada = mola(150, 11)
  const lingua = mola(120, 9)
  const linguaP = chapa(
    { uR: { value: 0.3 }, uE: { value: 0 } },
    /* glsl */ `
      uniform float uR, uE;
      varying vec2 p;
      void main() {
        // A strip with a round tip: y 1 at its root, -1 at the tip; uR its half width over its half length.
        vec2 q = vec2(p.x * 1.15 * uR, p.y);
        float w = uR * (0.82 + 0.18 * smoothstep(0.6, -0.8, p.y));
        float d = length(vec2(q.x, min(0.0, q.y - (-1.0 + w)))) - w;
        float aa = fwidth(d);
        float a = smoothstep(aa, -aa, d) * uE;
        if (a < 0.004) discard;
        float x = q.x / w;
        vec3 c = vec3(0.86, 0.24, 0.27) * (0.72 + 0.28 * sqrt(max(0.0, 1.0 - x * x)));
        c *= 1.0 - 0.38 * smoothstep(0.13, 0.0, abs(x)) * smoothstep(-0.85, -0.5, p.y);
        c *= mix(0.45, 1.0, smoothstep(1.0, 0.7, p.y));
        c += 0.22 * smoothstep(0.2, 0.0, length((vec2(x, p.y) - vec2(-0.45, -0.45)) / vec2(1.0, 1.8)));
        c = mix(c, vec3(0.05, 0.0, 0.0), smoothstep(-3.5 * aa, -1.5 * aa, d));
        gl_FragColor = vec4(c, a);
      }`,
  )
  function moverQueixo(dt) {
    const t = em("queixo")
    const cai = t >= 0 && t < DURA.queixo - 0.5
    const x = queixada.passo(cai ? 6.4 : em("esbugalhar") >= 0 ? 1.6 : cara.boca * 3.6, dt)
    const l = lingua.passo(cai && t > 0.28 ? 1 : cara.boca > 0.85 ? 0.75 : 0, dt)
    st.queda = Math.max(0, x)
    const fl = m.faceLm
    linguaP.u.uE.value = l > 0.06 && fl ? 1 : 0
    if (!linguaP.u.uE.value) return
    const e = escala()
    const cm = e.alto / 17.7
    const [bx, by] = m.toScreen(fl[14].x, fl[14].y)
    // From the lower lip's inner edge, down over the chin.
    const desce = (st.queda - 0.9) * cm, L = 6.6 * l * cm, W = 1.5 * cm
    linguaP.u.uC.value.set(bx - (e.up[0] * (desce + L / 2)) / va(), by - e.up[1] * (desce + L / 2))
    linguaP.u.uY.value.set((e.up[0] * L) / 2 / va(), (e.up[1] * L) / 2)
    linguaP.u.uX.value.set((e.rt[0] * W) / va(), e.rt[1] * W)
    linguaP.u.uR.value = W / (L / 2)
  }

  // ---------- the eyes, each frame ----------
  // Where he looks: the irises against their eyes' corners, both eyes together (alone, each reads turned outwards by
  // the same amount) and against where they rest looking straight (0.18 of a half eye up: the corners sit low), made
  // larger, as a painted eye must be to read.
  function ondeOlha(fl) {
    if (fl.length < 478) return [0, 0]
    let x = 0, y = 0
    for (const [i, o] of OLHOS.entries()) {
      const S = (k) => m.toScreen(fl[k].x, fl[k].y)
      const [fx, fy] = S(o.fora), [dx, dy] = S(o.dentro), [ix, iy] = S(i === 0 ? 468 : 473)
      const e = [((fx - dx) * va() * o.s) / 2, ((fy - dy) * o.s) / 2]
      const w2 = e[0] * e[0] + e[1] * e[1] || 1e-6
      const p = [(ix - (fx + dx) / 2) * va(), iy - (fy + dy) / 2]
      x += (p[0] * e[0] + p[1] * e[1]) / w2 / 2
      y += (p[1] * e[0] - p[0] * e[1]) / w2 / 2
    }
    return [Math.max(-0.5, Math.min(0.5, x * 2)), Math.max(-0.24, Math.min(0.26, (y - 0.18) * 1.8))]
  }
  function moverOlhos(now, dt) {
    const fl = m.faceLm
    const e = expr()
    const tT = em("torta"), tC = em("chorar")
    const tipo = em("tonto") >= 0 ? 1 : em("apaixonado") >= 0 ? 2 : tC >= 0 && tC < 4.8 ? 4 : 0
    const maqui = st.opts.maquiagem && st.opts.olhos ? sm(0.35, 0.6, st.maquiagem) : 0
    const olhar = fl ? ondeOlha(fl) : [0, 0]
    for (const [i, o] of OLHOS.entries()) {
      const fora3 = globos[i].x > 0.05
      const u = o.u
      u.uAlfa.value = !fl ? 0 : tipo || fora3 || tT >= VOO ? 1 : maqui
      if (!fl) continue
      const S = (k) => m.toScreen(fl[k].x, fl[k].y)
      const a = va()
      const [fx, fy] = S(o.fora), [dx, dy] = S(o.dentro)
      // x to the box's right for both eyes.
      let ex = [(fx - dx) * a * o.s, (fy - dy) * o.s]
      const w = Math.hypot(...ex) / 2 || 1e-3
      ex = ex.map((v) => v / (2 * w))
      const ey = [-ex[1], ex[0]]
      o.c.set((fx + dx) / 2, (fy + dy) / 2)
      const kg = 1 - Math.exp(-dt / 0.045)
      o.gx += (olhar[0] - o.gx) * kg
      o.gy += (olhar[1] - o.gy) * kg
      // Open: the tracker's blink; shut under the pie.
      let ab = 1 - sm(0.36, 0.62, e["eyeBlink" + o.lado] || 0)
      if (tT >= 0) {
        const f = tT - VOO
        if (f > -0.12 && f < 1.3) ab = 0
        else if ((f > 1.55 && f < 1.68) || (f > 1.85 && f < 1.98)) ab = 0
      }
      o.ab += (ab - o.ab) * (1 - Math.exp(-dt / 0.03))
      const g = AUMENTO * (tipo ? 1.12 : 1) * (1 + 0.16 * cara.susto) * (maqui < 1 && !tipo && tT < 0 && !fora3 ? 0.6 + 0.4 * maqui : 1)
      const W = w * g * 1.7
      u.uC.value.copy(o.c)
      u.uX.value.set((ex[0] * W) / a, ex[1] * W)
      u.uY.value.set((ey[0] * W) / a, ey[1] * W)
      u.uPx.value = Math.min(0.12, 1.1 / Math.max(1, w * g * m.H))
      u.uAb.value = o.ab
      u.uTipo.value = fora3 ? 3 : tT >= 0 && tipo === 4 ? 0 : tipo
      u.uT.value = (now / 1000) % 1000
      u.uIris.value.set(o.gx, o.gy + 0.04)
    }
  }

  // ---------- the hearts, floating off ----------
  let coracaoEm = 0
  function apaixonar(now) {
    if (em("apaixonado") < 0 || em("apaixonado") > DURA.apaixonado - 0.8 || !m.faceLm || now < coracaoEm) return
    coracaoEm = now + 130
    const e = escala()
    const o = OLHOS[Math.random() < 0.5 ? 0 : 1]
    gota(o.c.x * va() + (Math.random() - 0.5) * e.cm * 10 + o.s * e.cm * 6, o.c.y + (Math.random() - 0.2) * e.cm * 7, o.s * 0.05 * Math.random(), 0.12 + Math.random() * 0.12, e.cm * (0.7 + Math.random() * 1.1), 2)
  }

  function fazer(id, now) {
    if (!(id in DURA)) return false
    // One pair of eyes: these replace each other. The jaw, the tears and the horn go with any of them.
    const dosOlhos = ["esbugalhar", "tonto", "apaixonado", "torta"]
    if (dosOlhos.includes(id)) for (const k of dosOlhos) if (k !== id) delete desde[k]
    desde[id] = now
    if (id === "torta") som("arremesso", VOO)
    else som(id)
    return true
  }

  return {
    fazer,
    /** Compiles every piece's shader as the filter comes on (under the first intertitle), not at the first pie. */
    preparar() {
      if (preparado) return
      preparado = true
      const escondidos = []
      cena3.traverse((o) => o.visible || (escondidos.push(o), (o.visible = true)))
      for (const c of [creme.cena, linguaP.cena, agua.cena, gCena, ...OLHOS.map((o) => o.cena)]) m.renderer.compile(c, m.ortho)
      m.renderer.compile(cena3, m.headCam)
      for (const o of escondidos) o.visible = false
    },
    ocupado: () => Object.keys(DURA).some((id) => em(id) >= 0),
    /** Where the silent film keeps red: a circle on the box (x, y, radius in box heights) round the nose, or all of it
     * with the hearts out. (Everywhere, it also caught the edge of a red shirt against the blue background.) */
    vermelho(alvo) {
      if (em("apaixonado") >= 0 || coracoes) return alvo.set(0.5, 0.5, 9)
      if (narizK < 0.02 || !m.faceLm) return alvo.set(0, 0, 0)
      return alvo.set(...m.toScreen(m.faceLm[4].x, m.faceLm[4].y), escala().cm * 3)
    },
    get nariz() { return narizK },
    parar() {
      for (const k of Object.keys(desde)) delete desde[k]
      for (const g of gotas) g.v = 0
      for (const g of globos) g.m.zera()
      queixada.zera()
      lingua.zera()
      apertao.zera()
      cara.base = null
      cara.susto = cara.boca = narizK = nivel.y = st.queda = 0
      vivas = coracoes = 0
    },
    atualizar(now, dt) {
      agora = now
      lerCara(dt)
      // His own faces make their sound too, once each time.
      if (cara.susto > 0.5 && cara.soltouSusto) ((cara.soltouSusto = false), em("esbugalhar") < 0 && som("esbugalhar", 0.6))
      else if (cara.susto < 0.1) cara.soltouSusto = true
      if (cara.boca > 0.5 && cara.soltouBoca) ((cara.soltouBoca = false), em("queixo") < 0 && som("queixo", 0.6))
      else if (cara.boca < 0.1) cara.soltouBoca = true
      moverGlobos(dt)
      moverOlhos(now, dt)
      if (m.faceLm) moverNariz(dt, now)
      moverEstrelas()
      moverQueixo(dt)
      moverTorta(dt, now)
      moverCreme(now)
      chorar(dt)
      apaixonar(now)
      moverGotas(dt)
      const t = em("tonto")
      if (t >= 0) m.deslocar?.(9 * Math.sin(t * 2.6) * (1 - sm(DURA.tonto - 1, DURA.tonto, t)), 5 * Math.sin(t * 3.7))
    },
    /** Over the makeup, under his hands: the tongue. */
    naBoca(R) {
      if (linguaP.u.uE.value) R.renderer.render(linguaP.cena, R.ortho)
    },
    /** Over the beret: the cream, the eyes, then what stands off his face. */
    noRosto(R) {
      if (creme.on) R.renderer.render(creme.cena, R.ortho)
      const t = em("torta")
      if (!(t >= VOO && t < VOO + 0.5)) for (const o of OLHOS) if (o.u.uAlfa.value > 0.003) R.renderer.render(o.cena, R.ortho)
      if (!m.cabeca) return
      const algo = nariz.visible || torta.visible || globos.some((g) => g.globo.visible) || estrelas[0].visible
      if (!algo) return
      raiz.matrix.copy(m.cabeca)
      raiz.matrixWorldNeedsUpdate = true
      R.renderer.clearDepth()
      R.renderer.render(cena3, R.headCam)
    },
    naFrente(R, now) {
      if (vivas) R.renderer.render(gCena, R.ortho)
      if (nivel.y > 0.002) {
        agua.u.uN.value = nivel.y
        agua.u.uT.value = (now / 1000) % 1000
        agua.u.uA.value = va()
        R.renderer.render(agua.cena, R.ortho)
      }
    },
    hud: () => `olhos ${OLHOS.map((o) => o.ab.toFixed(1)).join("/")} · susto ${cara.susto.toFixed(2)} · boca ${cara.boca.toFixed(2)} · queixo ${(st.queda || 0).toFixed(1)}${vivas ? ` · ${vivas} gotas` : ""}`,
    get estado() {
      return { fazendo: Object.keys(DURA).filter((id) => em(id) >= 0), susto: cara.susto, boca: cara.boca, queda: st.queda || 0, gotas: vivas, nariz: narizK, olhar: OLHOS.map((o) => [o.gx, o.gy, o.ab]) }
    },
  }
}
