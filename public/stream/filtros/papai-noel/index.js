// Papai Noel (Luan, 2026-12-02: a Santa filter, cartoon, after the Santa hat on the camera): him as Santa.
//
// - A big white beard and moustache grown on his own face, so it opens with his mouth: Freud's (terapeuta/barba.js)
//   made white, fuller, longer and curlier, with no dark roots, like a drawing's (the dock's "Barba", on).
// - The Santa hat (gorro.js), on by itself while this filter is (the engine reads `gorro` below).
// - A red coat painted on his torso (the body mask without the chair, as Celeste's jacket), in flat cartoon tones with
//   dark lines, a white fur collar round his neck and a fur band down the front, both with fluffy edges (the dock's
//   "Casaco", on). His face and hands are drawn back over it.
// - Small round gold glasses down his nose (Freud's, smaller and lower; the dock's "Óculos", on), and rosy cheeks.
// - Ho ho ho: a hand on his belly (held a moment), or the dock's button, and a flurry of snow falls over him with
//   sleigh bells (made here with the page's audio, no recording). The dock's "Neve caindo" keeps a light snowfall on.

import { criarOculos } from "../terapeuta/oculos.js"
import { criarBarba } from "../terapeuta/barba.js"

export const filtros = [
  {
    id: "papai-noel",
    nome: "Papai Noel",
    jogo: "Efeitos",
    desenho: "noel",
    acoes: [["hoho", "", "Ho ho ho"]],
    teclas: { h: "hoho" },
    opcoes: [
      ["barba", "Barba", true],
      ["casaco", "Casaco", true],
      ["oculos", "Óculos", true],
      ["neve", "Neve caindo"],
    ],
    gestos: [["Ho ho ho", "mão na barriga um instante"]],
  },
]

// The beard: Freud's strands, Santa's colours and shape (?barba=<key>:<value>,… to tune, as Freud's).
const BARBA = {
  fios: 13000,
  largura: 0.32,
  comprimento: 1.05,
  queixo: 1.2,
  luzCam: 0.3,
  bigode: 1.35,
  onda: 1.9,
  voltas: 4,
  base: [[0.8, 0.81, 0.84], [0.97, 0.97, 0.98]],
  raiz: [0.8, 0.8, 0.83],
  ponta: [0.98, 0.98, 0.99],
  pimenta: [0.12, [0.84, 0.86, 0.9]],
  brancos: [0.3, [1, 1, 1]],
}
// The glasses: Freud's rims, small and down his nose (?oculos= as Freud's).
const OCULOS = { x: 2.85, y: 1.85, z: 5.6, raio: 1.7, ponte: 0.45 }
// The cheeks' points on the face tracker's mesh (under each eye, on the cheekbone).
const BOCHECHAS = [50, 280]
// The coat's colours: the red's three tones and its highlight, the fur's light and shadow, the lines.
const COR = {
  claro: "#e8323c",
  meio: "#c41a26",
  sombra: "#8e0f1c",
  brilho: "#ff8a8a",
  pelo: "#fbfbfd",
  peloSombra: "#bcc6dc",
  linha: "#3b0a12",
}

// ?<nome>=<key>:<value>,… as numbers (the pieces' fitting).
function ajusteDe(q, nome) {
  return Object.fromEntries(
    (q.get(nome) || "")
      .split(",")
      .map((kv) => kv.split(":"))
      .filter(([k, v]) => k && v !== undefined && Number.isFinite(Number(v)))
      .map(([k, v]) => [k, Number(v)]),
  )
}

export async function criar(m) {
  const { THREE, GLSL_COMMON, quad } = m
  const oculos = criarOculos(THREE, m.roomEnv(), { ...OCULOS, ...ajusteDe(m.q, "oculos") })
  let barba = null
  try {
    barba = await criarBarba(THREE, {
      url: new URL("../terapeuta/rosto.json", import.meta.url).href,
      uCam: m.uniforms.uCam,
      uCover: m.uniforms.uCover,
      ajuste: { ...BARBA, ...ajusteDe(m.q, "barba") },
    })
    oculos.scene.add(barba.grupo)
  } catch (e) {
    m.fail("papai-noel: barba", e?.message || e)
  }

  const st = {
    on: false,
    desde: 0,
    opts: { barba: true, casaco: true, oculos: true, neve: false },
    barba: 0,
    oculos: 0,
    casaco: 0,
    barriga: 0, // since when a hand is on his belly (0: none)
    trava: 0, // no ho ho ho before this
    hohoEm: -1e9,
  }

  // ---------- the coat ----------
  // His torso from the shoulders' line, as Celeste's jacket finds it (filtros/celeste/index.js, TRONCO_GLSL): in half
  // shoulder widths, x across, y up; its top runs round his neck (the collar) and down his shoulders, kept under his jaw.
  const GOLA = { ALTO: 0.62, ALTURA: 0.2, LARGO: 0.44, OMBRO: [0.06, 0.12] }
  const cU = {
    uChin: { value: new THREE.Vector2(0.5, 0.4) },
    uShL: { value: new THREE.Vector2(0.3, 0.1) },
    uShR: { value: new THREE.Vector2(0.7, 0.1) },
    uAmt: { value: 0 },
    ...Object.fromEntries(Object.entries(COR).map(([k, v]) => [`u_${k}`, { value: new THREE.Color(v) }])),
  }
  const casaco = quad(
    new THREE.ShaderMaterial({
      uniforms: { ...m.uniforms, ...cU },
      vertexShader: m.VERT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        ${GLSL_COMMON}
        uniform vec4 uFace;
        uniform vec2 uFaceUp, uChin, uShL, uShR;
        uniform sampler2D uTronco;
        uniform float uAmt;
        uniform vec3 u_claro, u_meio, u_sombra, u_brilho, u_pelo, u_peloSombra, u_linha;
        float mascaraTronco(vec2 uv, float lod) { vec2 v = camUv(uv); return textureLod(uTronco, vec2(v.x, 1.0 - v.y), lod).r; }
        vec2 tronco(vec2 uv) {
          vec2 asp = vec2(uAspect, 1.0);
          vec2 rt = vec2(uFaceUp.y, -uFaceUp.x);
          vec2 L = uShL * asp, R = uShR * asp, mid = (L + R) * 0.5;
          vec2 ax = normalize(R - L);
          if (dot(ax, rt) < 0.0) ax = -ax;
          vec2 ay = vec2(-ax.y, ax.x);
          if (dot(ay, uFaceUp) < 0.0) ay = -ay;
          mid += ax * dot(uChin * asp - mid, ax);
          float sw = clamp(length(R - L) * 0.5, 2.0 * uFace.z, 3.6 * uFace.z);
          return vec2(dot(uv * asp - mid, ax), dot(uv * asp - mid, ay)) / sw;
        }
        const float GOLA_ALTO = ${GOLA.ALTO.toFixed(3)}, GOLA_ALTURA = ${GOLA.ALTURA.toFixed(3)}, GOLA_LARGO = ${GOLA.LARGO.toFixed(3)};
        const float OMBRO_SOBE = ${GOLA.OMBRO[0].toFixed(3)}, OMBRO_CAI = ${GOLA.OMBRO[1].toFixed(3)};
        vec2 queixo(vec2 uv) {
          vec2 q = (uv - uChin) * vec2(uAspect, 1.0) / uFace.z;
          return vec2(dot(q, vec2(uFaceUp.y, -uFaceUp.x)), dot(q, uFaceUp));
        }
        float golaTopo(float x) { return GOLA_ALTO + 0.6 * x * x; }
        float sobCasaco(vec2 b, vec2 f) {
          float ax = abs(b.x);
          if (ax < GOLA_LARGO) return golaTopo(b.x) - b.y;
          float ombro = GOLA_ALTO - GOLA_ALTURA + OMBRO_SOBE - OMBRO_CAI * (ax - GOLA_LARGO) - b.y;
          float qx = (0.3 * min(f.x * f.x, 4.0) - 0.02 - f.y) / 2.6;
          return min(ombro, qx);
        }
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float ruido(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
        }
        const vec3 LUZ = vec3(-0.35, 0.6, 0.72);
        // Flat cartoon tones: shadow, middle, light, and a highlight.
        vec3 toon(vec3 n, vec3 sombra, vec3 meio, vec3 claro, vec3 brilho) {
          float l = dot(normalize(n), normalize(LUZ));
          vec3 c = mix(sombra, meio, smoothstep(0.28, 0.32, l));
          c = mix(c, claro, smoothstep(0.66, 0.7, l));
          return mix(c, brilho, smoothstep(0.92, 0.95, l) * 0.6);
        }
        // Fur: round tufts (a cell's puff, lit from above), white in the light, blue-grey in the shade.
        vec3 pelo(vec2 p, float lado) {
          // Cartoon fur: white with soft grey-blue blotches (two tones), lighter on the lit side.
          float n = ruido(p * 7.0) * 0.65 + ruido(p * 16.0) * 0.35 + 0.2 * lado;
          return mix(u_peloSombra, u_pelo, smoothstep(0.3, 0.5, n));
        }
        void main() {
          vec2 asp = vec2(uAspect, 1.0);
          float m2 = mascaraTronco(vUv, 2.2);
          float body = smoothstep(0.2, 0.34, m2);
          if (body <= 0.0) discard;
          vec2 rt = vec2(uFaceUp.y, -uFaceUp.x);
          vec2 d = (vUv - uFace.xy) * asp;
          d = vec2(dot(d, rt), dot(d, uFaceUp));
          float face = 1.0 - smoothstep(0.92, 1.0, length(d / vec2(uFace.z * 0.95, uFace.w * 1.04)));
          vec2 b = tronco(vUv);
          vec2 f = queixo(vUv);
          float sob = sobCasaco(b, f);
          // It comes on from his neck down.
          float desce = smoothstep(0.0, 0.25, uAmt * 3.2 - sob);
          float on = body * (1.0 - face) * smoothstep(-0.012, 0.012, sob) * desce * smoothstep(0.0, 0.3, uAmt);
          if (on <= 0.0) discard;
          // The red: a round torso, darker to his sides, a soft fold across under the collar.
          float nx = clamp(b.x / 1.25, -0.98, 0.98);
          float cz = sqrt(1.0 - nx * nx);
          vec3 c = toon(vec3(nx, 0.15 + 0.25 * sin(b.y * 2.2 + nx), cz), u_sombra, u_meio, u_claro, u_brilho);
          // The fur collar: a thick band along the coat's top, its lower edge in puffs.
          float puf = 0.04 * abs(sin(b.x * 9.0)) + 0.025 * (ruido(vec2(b.x * 7.0, 3.0)) - 0.5);
          float gola = smoothstep(0.34 + puf, 0.32 + puf, sob);
          // The band down the front, from the collar to the bottom, its edges in puffs too.
          float bw = 0.2 + 0.03 * abs(sin(b.y * 10.0)) + 0.015 * (ruido(vec2(b.y * 8.0, 9.0)) - 0.5);
          float faixa = smoothstep(bw + 0.012, bw - 0.008, abs(b.x)) * (1.0 - gola);
          float peloTudo = max(gola, faixa);
          vec3 pc = pelo(b * vec2(1.0, 1.0), -nx * 0.6);
          c = mix(c, pc, peloTudo);
          // The drawing's dark lines: his outline, the coat's top, the fur's edges.
          float line = smoothstep(0.48, 0.36, m2);
          line = max(line, smoothstep(0.024, 0.01, abs(sob)));
          line = max(line, smoothstep(0.022, 0.006, abs(sob - 0.33 - puf)) * (1.0 - faixa));
          line = max(line, smoothstep(0.02, 0.006, abs(abs(b.x) - bw)) * (1.0 - gola) * step(0.2, sob));
          c = mix(c, u_linha, clamp(line, 0.0, 1.0) * 0.9);
          gl_FragColor = vec4(c, on);
        }`,
    }),
  )
  function updateCasaco() {
    const fl = m.faceLm
    cU.uAmt.value = st.casaco
    if (!fl || st.casaco <= 0) return
    cU.uChin.value.set(...m.toScreen(fl[152].x, fl[152].y))
    if (m.pose.seen) {
      cU.uShL.value.copy(m.pose.left)
      cU.uShR.value.copy(m.pose.right)
    } else {
      // Without the shoulders, where they'd be under his face.
      const [lx, ly] = m.toScreen(fl[234].x, fl[234].y)
      const [rx, ry] = m.toScreen(fl[454].x, fl[454].y)
      const [cx, cy] = cU.uChin.value.toArray()
      const w = Math.hypot((rx - lx) * (m.W / m.H), ry - ly)
      cU.uShL.value.set(cx - (w * 1.3) / (m.W / m.H), cy - w * 0.7)
      cU.uShR.value.set(cx + (w * 1.3) / (m.W / m.H), cy - w * 0.7)
    }
  }

  // ---------- the cheeks ----------
  const bU = { uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uR: { value: 0.03 }, uAmt: { value: 0 } }
  const bochechas = quad(
    new THREE.ShaderMaterial({
      uniforms: { ...m.uniforms, ...bU },
      vertexShader: m.VERT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        ${GLSL_COMMON}
        uniform vec2 uA, uB;
        uniform float uR, uAmt;
        void main() {
          vec2 asp = vec2(uAspect, 1.0);
          float a = max(1.0 - smoothstep(0.0, 1.0, length((vUv - uA) * asp) / uR), 1.0 - smoothstep(0.0, 1.0, length((vUv - uB) * asp) / uR));
          if (a <= 0.0) discard;
          gl_FragColor = vec4(0.93, 0.28, 0.33, a * a * 0.42 * uAmt);
        }`,
    }),
  )
  function updateBochechas() {
    const fl = m.faceLm
    bU.uAmt.value = fl ? st.barba : 0
    if (!fl) return
    const [a, b] = BOCHECHAS.map((i) => m.toScreen(fl[i].x, fl[i].y))
    bU.uA.value.set(...a)
    bU.uB.value.set(...b)
    const [lx, ly] = m.toScreen(fl[234].x, fl[234].y)
    const [rx, ry] = m.toScreen(fl[454].x, fl[454].y)
    bU.uR.value = Math.hypot((rx - lx) * (m.W / m.H), ry - ly) * 0.17
  }

  // ---------- the snow ----------
  // Flakes in the box (x, y from -1 to 1), each with its size, fall speed, sway and phase; the light snowfall keeps
  // ~60, a ho ho ho throws 320 in from the top.
  const MAX = 420
  const flocos = []
  const nPos = new Float32Array(MAX * 3)
  const nTam = new Float32Array(MAX)
  const nAlfa = new Float32Array(MAX)
  const neveGeo = new THREE.BufferGeometry()
  neveGeo.setAttribute("position", new THREE.BufferAttribute(nPos, 3).setUsage(THREE.DynamicDrawUsage))
  neveGeo.setAttribute("aTam", new THREE.BufferAttribute(nTam, 1).setUsage(THREE.DynamicDrawUsage))
  neveGeo.setAttribute("aAlfa", new THREE.BufferAttribute(nAlfa, 1).setUsage(THREE.DynamicDrawUsage))
  const nU = { uPx: { value: 1 } }
  const neve = new THREE.Points(
    neveGeo,
    new THREE.ShaderMaterial({
      uniforms: nU,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aTam, aAlfa;
        uniform float uPx;
        varying float vAlfa;
        void main() {
          vAlfa = aAlfa;
          gl_Position = vec4(position.xy, 0.0, 1.0);
          gl_PointSize = aTam * uPx;
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlfa;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r = length(p);
          float a = (1.0 - smoothstep(0.35, 1.0, r)) * vAlfa;
          if (a <= 0.0) discard;
          gl_FragColor = vec4(vec3(1.0), a);
        }`,
    }),
  )
  neve.frustumCulled = false
  const neveScene = new THREE.Scene()
  neveScene.add(neve)
  const neveCam = new THREE.Camera()
  function floco(cima) {
    if (flocos.length >= MAX) return
    const perto = Math.random()
    flocos.push({
      x: Math.random() * 2.2 - 1.1,
      y: cima ? 1.05 + Math.random() * 0.6 : Math.random() * 2 - 1,
      tam: 3 + perto * perto * 9,
      vy: 0.12 + perto * 0.22,
      ondaA: 0.02 + Math.random() * 0.05,
      ondaF: 0.6 + Math.random() * 1.4,
      fase: Math.random() * 6.3,
      alfa: 0.55 + perto * 0.45,
    })
  }
  let garoa = 0
  function updateNeve(now, dt) {
    if (st.on && st.opts.neve) {
      garoa += dt * 14
      while (garoa >= 1) {
        garoa--
        if (flocos.length < 70) floco(true)
      }
    }
    const t = now / 1000
    let n = 0
    for (let i = flocos.length - 1; i >= 0; i--) {
      const f = flocos[i]
      f.y -= f.vy * dt
      if (f.y < -1.1) {
        flocos.splice(i, 1)
        continue
      }
    }
    for (const f of flocos) {
      nPos[n * 3] = f.x + Math.sin(t * f.ondaF + f.fase) * f.ondaA
      nPos[n * 3 + 1] = f.y
      nPos[n * 3 + 2] = 0
      nTam[n] = f.tam
      nAlfa[n] = f.alfa
      n++
    }
    neveGeo.setDrawRange(0, n)
    neveGeo.attributes.position.needsUpdate = true
    neveGeo.attributes.aTam.needsUpdate = true
    neveGeo.attributes.aAlfa.needsUpdate = true
  }

  // ---------- the sleigh bells ----------
  // Made with the page's audio: a shake every ~0.12 s for a couple of seconds, each a few small bells (inharmonic
  // partials of a little sphere's) and a high rattle, at random pitches.
  function sinos(segundos = 2.4) {
    const ctx = m.sfx.ctx
    if (!ctx || !m.sfx.on) return
    if (ctx.state === "suspended") ctx.resume()
    const out = ctx.createGain()
    out.gain.value = 0.55
    out.connect(m.sfx.saida)
    const t0 = ctx.currentTime + 0.02
    const ruido = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.08), ctx.sampleRate)
    const dados = ruido.getChannelData(0)
    for (let i = 0; i < dados.length; i++) dados[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.012))
    for (let t = 0; t < segundos; t += 0.1 + Math.random() * 0.05) {
      const forca = (t < 0.15 ? 0.7 : 1) * (1 - 0.6 * (t / segundos) ** 2)
      for (let k = 0; k < 3 + Math.floor(Math.random() * 3); k++) {
        const at = t0 + t + Math.random() * 0.03
        const f0 = 2300 + Math.random() * 1500
        for (const [mult, g, dur] of [[1, 1, 0.22], [2.76, 0.5, 0.14], [5.4, 0.25, 0.09], [8.93, 0.12, 0.06]]) {
          const o = ctx.createOscillator()
          o.type = "sine"
          o.frequency.value = f0 * mult
          const e = ctx.createGain()
          e.gain.setValueAtTime(0, at)
          e.gain.linearRampToValueAtTime(0.045 * g * forca, at + 0.003)
          e.gain.exponentialRampToValueAtTime(0.0001, at + dur)
          o.connect(e).connect(out)
          o.start(at)
          o.stop(at + dur + 0.02)
        }
      }
      const s = ctx.createBufferSource()
      s.buffer = ruido
      const hp = ctx.createBiquadFilter()
      hp.type = "highpass"
      hp.frequency.value = 6000
      const e = ctx.createGain()
      e.gain.value = 0.16 * forca
      s.connect(hp).connect(e).connect(out)
      s.start(t0 + t)
    }
  }

  function hoho(now) {
    st.hohoEm = now
    for (let i = 0; i < 320; i++) floco(true)
    sinos()
  }

  const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
  const vp = new THREE.Vector4()

  return {
    // The engine puts the Santa hat on while this filter is on, and draws his face and hands back over the coat.
    gorro: true,
    porCima: true,
    ligar() {
      if (st.on) return
      st.on = true
      st.desde = performance.now()
      st.barba = st.oculos = st.casaco = 0
    },
    desligar() {
      st.on = false
      flocos.length = 0
      cU.uAmt.value = 0
    },
    opcoes(o) {
      for (const k of Object.keys(st.opts)) if (o[k] !== undefined) st.opts[k] = !!o[k]
    },
    acao(id, now) {
      if (id === "hoho") hoho(now)
    },
    quer: () => ({ rosto: true, maos: true, ombros: "sempre", corpo: st.opts.casaco, tronco: st.opts.casaco }),
    // Ho ho ho: a hand low under his chin, near the middle (his belly), held 0.5 s; then not again for 5 s.
    maos(r, now) {
      const fl = m.faceLm
      const hands = r.landmarks || []
      if (!fl || !hands.length) {
        st.barriga = 0
        return ""
      }
      const chin = fl[152]
      const alto = Math.abs(fl[152].y - fl[10].y)
      const largo = Math.abs(fl[454].x - fl[234].x)
      const naBarriga = hands.some((h) => {
        const k = [0, 5, 9, 13, 17].reduce((a, i) => ({ x: a.x + h[i].x / 5, y: a.y + h[i].y / 5 }), { x: 0, y: 0 })
        return k.y - chin.y > 0.9 * alto && Math.abs(k.x - chin.x) < 1.3 * largo
      })
      if (!naBarriga) st.barriga = 0
      else if (!st.barriga) st.barriga = now
      else if (now - st.barriga > 500 && now > st.trava) {
        st.trava = now + 5000
        hoho(now)
      }
      return naBarriga ? " · mão na barriga" : ""
    },
    atualizar(now, dt) {
      const t = (now - st.desde) / 1000
      // The coat from his neck down (0.8 s), the glasses down onto his nose, the beard growing in a moment after.
      st.casaco = st.opts.casaco ? Math.min(1, Math.max(st.casaco, t / 0.8)) : aprox(st.casaco, 0, dt, 0.1)
      st.oculos = st.opts.oculos ? Math.min(1, Math.max(st.oculos, (t - 0.4) / 0.65)) : aprox(st.oculos, 0, dt, 0.08)
      st.barba = st.opts.barba ? Math.min(1, Math.max(st.barba, (t - 0.2) / 1.4)) : aprox(st.barba, 0, dt, 0.1)
      for (const k of ["casaco", "oculos", "barba"]) if (!st.opts[k] && st[k] < 0.01) st[k] = 0
      updateCasaco()
      updateBochechas()
      updateNeve(now, dt)
    },
    desenhar(fase, R) {
      if (fase === "atras") {
        if (cU.uAmt.value > 0 && m.faceLm) {
          R.renderer.render(casaco, R.ortho)
          R.maosPorCima()
        }
        if (bU.uAmt.value > 0) R.renderer.render(bochechas, R.ortho)
        return
      }
      if (fase === "segurado") {
        const cabeca = m.cabeca
        if (!cabeca) return
        oculos.colocar(cabeca, st.opts.oculos ? Math.max(0, st.oculos) : st.oculos > 0 ? 1 : 0)
        oculos.oculos.visible = st.oculos > 0
        if (barba) {
          const cresce = st.opts.barba ? 1 - (1 - Math.max(0, st.barba)) ** 2 : 1
          barba.colocar(cabeca, m.faceLm, m.toScreen, R.headCam, cresce)
          barba.U.uAlfa.value = st.opts.barba ? Math.min(1, st.barba * 3) : st.barba
          barba.grupo.visible = barba.grupo.visible && st.barba > 0
        }
        R.renderer.clearDepth()
        R.renderer.render(oculos.scene, R.headCam)
        return
      }
      if (fase === "frente" && flocos.length) {
        R.renderer.getCurrentViewport(vp)
        nU.uPx.value = vp.w / 720
        R.renderer.render(neveScene, neveCam)
      }
    },
    hud: () => `barba ${st.barba.toFixed(2)} · casaco ${st.casaco.toFixed(2)} · óculos ${st.oculos.toFixed(2)} · neve ${flocos.length}${barba ? "" : " (sem barba)"}`,
    get estado() {
      return { papaiNoel: { barba: st.barba, casaco: st.casaco, oculos: st.oculos, neve: flocos.length, hoho: st.hohoEm } }
    },
  }
}
