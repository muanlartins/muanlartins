// Mímico (Luan, 2026-12-01: "um filtro de mímico": white face, striped shirt, him completely silent, only faces;
// built 2026-12-03 with every extra he picked, each a switch on the dock):
//
// - White mime makeup painted on his own face (the face tracker's mesh, MediaPipe's canonical face from
//   ../terapeuta/rosto.json), so it moves, blinks and opens with him: a white base that keeps his face's light and
//   shade, black liner round his eyes (left open), a thin black spindle up and down through each eye, high arched
//   painted brows, dark red lips (the dock's "Maquiagem", on). It wipes on from his forehead down.
// - A Breton shirt painted on his torso (the body mask without the chair, as Papai Noel's coat): navy stripes on
//   white, round his chest, shaded by his own shirt's folds (the camera's light), a boat neck (the dock's "Camisa", on).
// - A black felt beret on his head, tilted (the dock's "Boina", on), dropped on as it comes on; the Santa hat comes
//   off while it's on (the engine reads `gorro` below).
// - Silence: the Filtros dock mutes OBS's Microfone while this is the filter on with "Silêncio" (on), and unmutes it
//   when it goes (filtros-painel.html, silencioDoMimico).
// - Sounds (2026-12-06, Luan: "só piano, elegante"; trilha.js, all made by the page, on the filters' sound output, so
//   the dock's "Sons dos filtros" switch and the Filtros source carry them): with "Cinema mudo", an upright piano plays
//   an original rag over the projector's clatter, dipping under each intertitle (the dock's "Piano de cinema mudo",
//   on); and the details (the dock's "Sons de entrada", on): the curtains drawn and the spotlight's clunk as the stage
//   comes up, a piano chord with each intertitle, a felt puff as the beret lands.
// - A dark stage behind him (the dock's "Palco", on): red velvet curtains at the sides and a valance on top, a black
//   backdrop, and a spotlight from above that follows him (outside it, he's in the dark too).
// - Silent film (the dock's "Cinema mudo", on): the whole box in black and white at 18 frames a second, with grain,
//   flicker, scratches, dust and a vignette, and an intertitle card when it comes on ("Placa" on the dock or I: the next
//   card).
// - The invisible wall (the dock's "Parede invisível", on): an open hand, fingers up, held a moment, and a pane of glass
//   shows between him and the viewer, fogged where his palm and fingertips press on it; it fades when he lets go.
//   "Parede" on the dock or V shows it a few seconds without hands.

import { acorde, boina as somBoina, cortina, criarTrilha, refletor } from "./trilha.js"

export const filtros = [
  {
    id: "mimico",
    nome: "Mímico",
    jogo: "Efeitos",
    desenho: "mimico",
    acoes: [
      ["placa", "", "Placa"],
      ["parede", "", "Parede"],
    ],
    teclas: { i: "placa", v: "parede" },
    opcoes: [
      ["maquiagem", "Maquiagem", true],
      ["camisa", "Camisa listrada", true],
      ["boina", "Boina", true],
      ["silencio", "Silêncio (muta o microfone)", true],
      ["palco", "Palco", true],
      ["cinema", "Cinema mudo", true],
      ["parede", "Parede invisível", true],
      ["piano", "Piano de cinema mudo", true],
      ["sons", "Sons de entrada", true],
    ],
    gestos: [["Parede invisível", "mão aberta, dedos para cima, um instante"]],
  },
]

// The intertitles, in turn (the first when it comes on).
export const PLACAS = ["O Mímico", "Silêncio.", "…", "Nem uma palavra.", "(ele não vai falar)", "Fim do áudio.", "Shhh."]

// The eyes' and the inner lips' outlines on the face mesh (left open by the paint), and the outer lips' (painted red).
const OLHO_E = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]
const OLHO_D = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]
const BOCA = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191]
const LABIOS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
// Where the white's light is measured (its average: his cheeks and forehead), so his face's shading carries.
const PELE = [50, 280, 151]
// The beret in his head's frame (cm; ?boina=<key>:<value>,… to fit): its opening's centre, its tilt back (front up,
// rad), its lean to his left (rad), its size, and how far its crown droops to the side.
const BOINA = { x: 0.8, y: 7.4, z: -4.2, tras: -0.16, lado: 0.2, k: 1, cai: 1.6 }
// The stripes: how many a half shoulder width, and the navy's share.
const LISTRAS = { n: 4.6, azul: 0.42 }
const FPS_FILME = 18

function ajusteDe(q, nome) {
  return Object.fromEntries(
    (q.get(nome) || "")
      .split(",")
      .map((kv) => kv.split(":"))
      .filter(([k, v]) => k && v !== undefined && Number.isFinite(Number(v)))
      .map(([k, v]) => [k, Number(v)]),
  )
}
function dentro(x, y, poly) {
  let d = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d
  }
  return d
}

export async function criar(m) {
  const { THREE, GLSL_COMMON, VERT, quad } = m
  const B = { ...BOINA, ...ajusteDe(m.q, "boina") }
  const fpsFilme = Number(m.q.get("filme-fps") ?? FPS_FILME)

  const OPTS = Object.fromEntries(filtros[0].opcoes.map(([k, , on]) => [k, !!on]))
  const st = {
    on: false,
    desde: 0,
    opts: { ...OPTS },
    maquiagem: 0,
    camisa: 0,
    boina: 0,
    palco: 0,
    cinema: 0,
    vidro: 0,
    placa: -1, // which card (index in PLACAS), shown since `placaEm`
    placaEm: -1e9,
    proxima: 0,
    aberta: 0, // since when an open hand is up (0: none)
    paredeAte: 0, // the dock's wall, until
    maoNaParede: false,
  }
  const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

  // ---------- the sounds ----------
  const somLigado = () => !!(m.sfx?.ctx && m.sfx.on)
  const detalhes = () => st.on && st.opts.sons && somLigado()
  let trilha = null
  let abafada = false
  let palcoSoou = false
  let boinaSoou = false
  function atualizarSom(now) {
    // The piano starts as the first card goes (or at once with none), and only while the film is on.
    const t0 = st.placaEm === st.desde ? (PLACA_S - 0.5) * 1000 : 0
    const tocar = st.on && st.opts.cinema && st.opts.piano && somLigado() && now - st.desde > t0
    if (tocar && !trilha?.tocando) (trilha ||= criarTrilha(m.sfx.ctx, m.sfx.saida)).ligar()
    else if (!tocar && trilha?.tocando) trilha.desligar(0.6)
    const sob = lU.uA.value > 0
    if (trilha?.tocando && sob !== abafada) trilha.abafar((abafada = sob))
    // The curtains and the spotlight as the stage comes up; once again only after it has gone.
    if (st.palco > 0.05 && !palcoSoou) {
      palcoSoou = true
      if (detalhes()) {
        cortina(m.sfx.ctx, m.sfx.saida)
        setTimeout(() => detalhes() && refletor(m.sfx.ctx, m.sfx.saida), 650)
      }
    } else if (st.palco < 0.01) palcoSoou = false
    // The beret as it lands.
    if (st.boina > 0.92 && !boinaSoou) {
      boinaSoou = true
      if (detalhes()) somBoina(m.sfx.ctx, m.sfx.saida)
    } else if (st.boina <= 0) boinaSoou = false
  }

  // ---------- the makeup ----------
  let rosto = null
  try {
    rosto = await fetch(new URL("../terapeuta/rosto.json", import.meta.url).href).then((r) => r.json())
  } catch (e) {
    m.fail("mímico: rosto", e?.message || e)
  }
  const pU = {
    uCam: m.uniforms.uCam,
    uCover: m.uniforms.uCover,
    uPele: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
    uEntra: { value: 0 },
    uAlfa: { value: 0 },
  }
  let pintura = null, pinturaCena = null, TRIS = null, pPos = null
  if (rosto) {
    const P = rosto.pontos
    const anel = (ids) => ({ set: new Set(ids), poly: ids.map((i) => [P[i][0], P[i][1]]) })
    const furos = [anel(OLHO_E), anel(OLHO_D), anel(BOCA)]
    const labios = LABIOS.map((i) => [P[i][0], P[i][1]])
    const oval = new Set(m.FACE_OVAL)
    const olhos = new Set([...OLHO_E, ...OLHO_D])
    const centro = (t) => [(P[t[0]][0] + P[t[1]][0] + P[t[2]][0]) / 3, (P[t[0]][1] + P[t[1]][1] + P[t[2]][1]) / 3]
    // The eyes' and the mouth's openings: triangles made only of their outline's points, inside it.
    TRIS = rosto.triangulos.filter((t) => !furos.some((f) => t.every((i) => f.set.has(i)) && dentro(...centro(t), f.poly)))
    const n = TRIS.length * 3
    pPos = new Float32Array(n * 3)
    const can = new Float32Array(n * 2), borda = new Float32Array(n), olho = new Float32Array(n), labio = new Float32Array(n)
    TRIS.forEach((t, k) => {
      const lab = dentro(...centro(t), labios) ? 1 : 0
      t.forEach((i, j) => {
        const v = k * 3 + j
        can[v * 2] = P[i][0]
        can[v * 2 + 1] = P[i][1]
        borda[v] = oval.has(i) ? 0 : 1
        olho[v] = olhos.has(i) ? 1 : 0
        labio[v] = lab
      })
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute("aCan", new THREE.BufferAttribute(can, 2))
    g.setAttribute("aBorda", new THREE.BufferAttribute(borda, 1))
    g.setAttribute("aOlho", new THREE.BufferAttribute(olho, 1))
    g.setAttribute("aLabio", new THREE.BufferAttribute(labio, 1))
    pintura = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: pU,
        transparent: true,
        depthTest: true,
        depthWrite: true,
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          attribute vec2 aCan;
          attribute float aBorda, aOlho, aLabio;
          varying vec2 vCan, vScr;
          varying float vBorda, vOlho, vLabio;
          void main() {
            vCan = aCan;
            vBorda = aBorda;
            vOlho = aOlho;
            vLabio = aLabio;
            vScr = position.xy;
            gl_Position = vec4(position.xy * 2.0 - 1.0, position.z, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uCam;
          uniform vec4 uCover;
          uniform vec2 uPele[3];
          uniform float uEntra, uAlfa;
          varying vec2 vCan, vScr;
          varying float vBorda, vOlho, vLabio;
          float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
          vec3 cam(vec2 scr, float lod) { return textureLod(uCam, scr * uCover.xy + uCover.zw, lod).rgb; }
          // A spindle along y from y0 to y1 at x = cx, w its half width at the middle: 1 inside (soft by a).
          float fuso(vec2 q, float cx, float y0, float y1, float w, float a) {
            float t = (q.y - y0) / (y1 - y0);
            if (t < 0.0 || t > 1.0) return 0.0;
            float hw = w * pow(sin(3.14159 * t), 0.8);
            return smoothstep(hw + a, hw - a, abs(q.x - cx));
          }
          void main() {
            vec2 q = vec2(abs(vCan.x), vCan.y);
            // His face's light: the white keeps its shading (blurred, so his own brows and stubble don't show).
            float ref = (lum(cam(uPele[0], 5.5)) + lum(cam(uPele[1], 5.5)) + lum(cam(uPele[2], 5.5))) / 3.0;
            // (Blurred a lot and kept off the darks: his moustache and brows showed through at less.)
            float sombra = clamp(lum(cam(vScr, 3.6)) / max(ref, 0.04), 0.62, 1.18);
            float relevo = mix(1.0, sombra, 0.7);
            vec3 c = vec3(0.965, 0.96, 0.95) * relevo;
            float aa = 0.06;
            // The liner round each eye.
            float preto = smoothstep(0.45, 0.8, vOlho);
            // A thin spindle up from each eye through the brow, and one down under it.
            preto = max(preto, fuso(q, 3.18, 3.0, 6.7, 0.2, aa));
            preto = max(preto, fuso(q, 3.18, 0.0, 2.25, 0.17, aa));
            // The painted brows, high and arched.
            float bx = q.x - 3.5;
            float by = 6.25 - 0.2 * bx * bx;
            float bw = 0.15 * max(0.0, 1.0 - pow(bx / 1.85, 2.0));
            preto = max(preto, smoothstep(bw + aa, bw - aa, abs(q.y - by)) * step(1.6, q.x) * step(q.x, 5.4));
            c = mix(c, vec3(0.04) * relevo, preto);
            // Dark red lips.
            c = mix(c, vec3(0.55, 0.035, 0.07) * mix(1.0, sombra, 0.6), vLabio);
            // It ends softly at his face's outline, and wipes on from his forehead down.
            float a = smoothstep(0.0, 0.75, vBorda) * smoothstep(-0.4, 0.4, vCan.y - (9.0 - uEntra * 19.5)) * uAlfa;
            if (a <= 0.003) discard;
            gl_FragColor = vec4(c, a);
          }`,
      }),
    )
    pintura.frustumCulled = false
    pinturaCena = new THREE.Scene()
    pinturaCena.add(pintura)
  }
  function atualizarPintura() {
    const fl = m.faceLm
    pU.uAlfa.value = fl ? Math.min(1, st.maquiagem * 4) : 0
    pU.uEntra.value = st.opts.maquiagem ? st.maquiagem : 1
    if (!pintura || !fl || st.maquiagem <= 0) return
    PELE.forEach((i, n) => pU.uPele.value[n].set(...m.toScreen(fl[i].x, fl[i].y)))
    const tela = new Float32Array(468 * 3)
    for (let i = 0; i < 468; i++) {
      const [x, y] = m.toScreen(fl[i].x, fl[i].y)
      tela[i * 3] = x
      tela[i * 3 + 1] = y
      // MediaPipe's z: smaller is nearer; the near side hides the far one as he turns.
      tela[i * 3 + 2] = Math.max(-0.95, Math.min(0.95, (fl[i].z || 0) * 3))
    }
    let v = 0
    for (const t of TRIS)
      for (const i of t) {
        pPos[v++] = tela[i * 3]
        pPos[v++] = tela[i * 3 + 1]
        pPos[v++] = tela[i * 3 + 2]
      }
    pintura.geometry.attributes.position.needsUpdate = true
  }

  // ---------- the shirt ----------
  // His torso from the shoulders' line, as Papai Noel's coat (and Celeste's jacket) finds it: in half shoulder
  // widths, x across, y up. A boat neck, wide and low, then down his shoulders, kept under his jaw.
  const GOLA = { ALTO: 0.5, LARGO: 0.62, OMBRO: [0.02, 0.12] }
  const cU = {
    uChin: { value: new THREE.Vector2(0.5, 0.4) },
    uShL: { value: new THREE.Vector2(0.3, 0.1) },
    uShR: { value: new THREE.Vector2(0.7, 0.1) },
    uPeito: { value: new THREE.Vector2(0.5, 0.15) },
    uAmt: { value: 0 },
  }
  const camisa = quad(
    new THREE.ShaderMaterial({
      uniforms: { ...m.uniforms, ...cU },
      vertexShader: VERT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        ${GLSL_COMMON}
        uniform vec4 uFace;
        uniform vec2 uFaceUp, uChin, uShL, uShR, uPeito;
        uniform sampler2D uTronco;
        uniform float uAmt;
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
        vec2 queixo(vec2 uv) {
          vec2 q = (uv - uChin) * vec2(uAspect, 1.0) / uFace.z;
          return vec2(dot(q, vec2(uFaceUp.y, -uFaceUp.x)), dot(q, uFaceUp));
        }
        const float GOLA_ALTO = ${GOLA.ALTO.toFixed(3)}, GOLA_LARGO = ${GOLA.LARGO.toFixed(3)};
        const float OMBRO_SOBE = ${GOLA.OMBRO[0].toFixed(3)}, OMBRO_CAI = ${GOLA.OMBRO[1].toFixed(3)};
        float sobCamisa(vec2 b, vec2 f) {
          float ax = abs(b.x);
          float gola = GOLA_ALTO + 0.18 * b.x * b.x - b.y;
          float ombro = GOLA_ALTO + 0.18 * GOLA_LARGO * GOLA_LARGO + OMBRO_SOBE - OMBRO_CAI * max(0.0, ax - GOLA_LARGO) - b.y;
          float qx = (0.3 * min(f.x * f.x, 4.0) - 0.02 - f.y) / 2.6;
          return min(ax < GOLA_LARGO ? gola : ombro, qx);
        }
        void main() {
          vec2 asp = vec2(uAspect, 1.0);
          float m2 = mascaraTronco(vUv, 2.2);
          float body = smoothstep(0.22, 0.36, m2);
          if (body <= 0.0) discard;
          vec2 rt = vec2(uFaceUp.y, -uFaceUp.x);
          vec2 d = (vUv - uFace.xy) * asp;
          d = vec2(dot(d, rt), dot(d, uFaceUp));
          float face = 1.0 - smoothstep(0.92, 1.0, length(d / vec2(uFace.z * 0.95, uFace.w * 1.04)));
          vec2 b = tronco(vUv);
          float sob = sobCamisa(b, queixo(vUv));
          // It comes on from his neck down.
          float desce = smoothstep(0.0, 0.25, uAmt * 3.2 - sob);
          float on = body * (1.0 - face) * smoothstep(-0.01, 0.01, sob) * desce * smoothstep(0.0, 0.3, uAmt);
          if (on <= 0.0) discard;
          // Round his chest: the stripes bend down to his sides, and the cloth darkens there.
          float nx = clamp(b.x / 1.3, -0.98, 0.98);
          float cz = sqrt(1.0 - nx * nx);
          float y = b.y + 0.09 * (1.0 - cz) + 0.012 * sin(b.x * 5.0 + b.y * 3.0);
          float f = fract(y * ${LISTRAS.n.toFixed(2)});
          float aw = fwidth(y * ${LISTRAS.n.toFixed(2)}) * 1.2;
          float azul = smoothstep(${LISTRAS.azul.toFixed(2)} + aw, ${LISTRAS.azul.toFixed(2)} - aw, f) * smoothstep(0.0, aw, f);
          vec3 c = mix(vec3(0.95, 0.94, 0.91), vec3(0.07, 0.11, 0.27), azul);
          // His own shirt's folds and light, from the camera, over a cylinder's shading.
          float ref = lum(textureLod(uCam, camUv(uPeito), 5.0).rgb);
          float dobra = clamp(lum(textureLod(uCam, camUv(vUv), 2.0).rgb) / max(ref, 0.04), 0.55, 1.25);
          c *= mix(1.0, dobra, 0.7) * (0.7 + 0.3 * cz);
          // The neck's ribbed edge, navy.
          c = mix(c, vec3(0.06, 0.09, 0.22) * (0.7 + 0.3 * cz), smoothstep(0.05, 0.035, sob) * step(abs(b.x), GOLA_LARGO + 0.05));
          gl_FragColor = vec4(c, on);
        }`,
    }),
  )
  function atualizarCamisa() {
    const fl = m.faceLm
    cU.uAmt.value = st.camisa
    if (!fl || st.camisa <= 0) return
    cU.uChin.value.set(...m.toScreen(fl[152].x, fl[152].y))
    const [lx, ly] = m.toScreen(fl[234].x, fl[234].y)
    const [rx, ry] = m.toScreen(fl[454].x, fl[454].y)
    const [cx, cy] = cU.uChin.value.toArray()
    const w = Math.hypot((rx - lx) * (m.W / m.H), ry - ly)
    if (m.pose.seen) {
      cU.uShL.value.copy(m.pose.left)
      cU.uShR.value.copy(m.pose.right)
    } else {
      cU.uShL.value.set(cx - (w * 1.3) / (m.W / m.H), cy - w * 0.7)
      cU.uShR.value.set(cx + (w * 1.3) / (m.W / m.H), cy - w * 0.7)
    }
    cU.uPeito.value.set(cx, Math.max(0.02, cy - w * 0.9))
  }

  // ---------- the beret ----------
  const boinaCena = new THREE.Scene()
  boinaCena.environment = m.roomEnv()
  boinaCena.add(new THREE.HemisphereLight(0xffffff, 0x222222, 0.9))
  const luz = new THREE.DirectionalLight(0xffffff, 2.2)
  luz.position.set(-0.3, 1, 0.8)
  boinaCena.add(luz)
  const raiz = new THREE.Group()
  raiz.matrixAutoUpdate = false
  boinaCena.add(raiz)
  // His head, depth only: the beret's inside and back stay hidden behind it.
  const oclusor = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial({ colorWrite: false }))
  oclusor.scale.set(7.3, 10, 8.6)
  oclusor.position.set(0, 0.6, -4.6)
  oclusor.renderOrder = -1
  raiz.add(oclusor)
  // The beret: a lathe from its band round his head out to the wide soft crown, a little stalk on top.
  const perfil = [[6.6, -0.2], [7.0, 0.2], [7.3, 0.7], [8.6, 1.2], [10.4, 1.9], [11.0, 2.6], [10.7, 3.3], [9.4, 3.9], [7.0, 4.35], [3.6, 4.6], [0.01, 4.7]].map(
    ([r, y]) => new THREE.Vector2(r, y),
  )
  const feltro = new THREE.MeshPhysicalMaterial({ color: 0x141416, roughness: 0.92, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x55555c), envMapIntensity: 0.5, transparent: true })
  const boinaGeo = new THREE.LatheGeometry(perfil, 64)
  // The crown's droop: its edge lower on one side (to his left), as a beret worn tilted.
  {
    const p = boinaGeo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i)
      if (y > 1.0) p.setY(i, y - B.cai * Math.max(0, x / 11) * Math.min(1, (y - 1.0) / 1.5))
    }
    boinaGeo.computeVertexNormals()
  }
  const boina = new THREE.Group() // the beret's place on his head, and its drop as it comes on
  const chapeu = new THREE.Mesh(boinaGeo, feltro)
  const cabinho = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.1, 10), feltro)
  cabinho.position.set(0, 5.1, 0)
  chapeu.add(cabinho)
  boina.add(chapeu)
  raiz.add(boina)
  function colocarBoina(cabeca) {
    raiz.matrix.copy(cabeca)
    raiz.matrixWorldNeedsUpdate = true
    const e = Math.min(1, Math.max(0, st.boina))
    // Dropped from above, with a little bounce.
    const k = e >= 1 ? 1 : m.easeOutBack(e)
    boina.position.set(B.x, B.y + 14 * (1 - k), B.z)
    boina.rotation.set(B.tras, 0, B.lado + 0.6 * (1 - k))
    boina.scale.setScalar(B.k * 1.05)
    feltro.opacity = st.opts.boina ? Math.min(1, e * 4) : e
  }

  // ---------- the stage ----------
  const sU = {
    uK: { value: 0 },
    uSpot: { value: new THREE.Vector3(0.5, 0.6, 0.2) },
  }
  const palco = quad(
    new THREE.ShaderMaterial({
      uniforms: { ...m.uniforms, ...sU },
      vertexShader: VERT,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      fragmentShader: /* glsl */ `
        ${GLSL_COMMON}
        uniform vec2 uMaskShift;
        uniform float uK;
        uniform vec3 uSpot;
        // Velvet: vertical folds, lit on their crests, deep red.
        vec3 veludo(float x, float y, float dobras) {
          float s = sin(x * dobras + 0.7 * sin(y * 2.0 + x * 3.0));
          float crista = 0.5 + 0.5 * s;
          vec3 c = mix(vec3(0.16, 0.0, 0.02), vec3(0.62, 0.05, 0.08), pow(crista, 1.6));
          return c + vec3(0.25, 0.05, 0.05) * pow(crista, 18.0);
        }
        void main() {
          vec3 cam = texture2D(uCam, camUv(vUv)).rgb;
          float m0 = max(maskAt(vUv, 0.0), maskAt(vUv - uMaskShift, 0.0));
          float body = smoothstep(0.42, 0.78, m0);
          vec2 p = vUv;
          // The backdrop: black, a little texture.
          vec3 bg = vec3(0.035, 0.032, 0.04) * (0.85 + 0.3 * noise(p * vec2(40.0, 6.0)));
          // The curtains at the sides, gathered (narrower near the top), and the valance's scallops on top.
          float lado = min(p.x, 1.0 - p.x);
          float larg = 0.13 + 0.05 * (1.0 - p.y);
          float cort = smoothstep(larg + 0.01, larg - 0.01, lado);
          bg = mix(bg, veludo(p.x * uAspect, p.y, 46.0) * (0.55 + 0.45 * smoothstep(0.0, larg, lado)), cort);
          float bando = 0.86 + 0.035 * abs(sin(p.x * 3.14159 * 7.0));
          float top = smoothstep(bando - 0.006, bando + 0.006, p.y);
          bg = mix(bg, veludo(p.x * uAspect * 0.4, p.y, 18.0) * 0.9, top);
          bg = mix(bg, vec3(0.85, 0.65, 0.25) * 0.55, smoothstep(0.012, 0.0, abs(p.y - bando - 0.008)) * 0.6);
          // The spotlight: a soft ellipse on the backdrop round him, from above, and him lit inside it.
          vec2 d = (p - uSpot.xy) * vec2(uAspect, 1.0);
          float r = length(d / vec2(1.0, 1.25)) / uSpot.z;
          float luz = 1.0 - smoothstep(0.75, 1.05, r);
          float feixe = smoothstep(0.35, 0.0, abs(d.x) / (uSpot.z * (0.7 + 0.6 * (p.y - uSpot.y + 0.3)))) * smoothstep(uSpot.y - 0.1, 1.0, p.y) * 0.08;
          bg = bg * (0.35 + 0.65 * (1.0 - luz)) + vec3(0.95, 0.9, 0.78) * (luz * 0.22 * (1.0 - cort * 0.6) + feixe);
          vec3 ele = cam * mix(0.28, 1.08, luz) + vec3(0.06, 0.05, 0.03) * luz;
          vec3 c = mix(bg, ele, body);
          gl_FragColor = vec4(mix(cam, c, uK), 1.0);
        }`,
    }),
  )
  const spot = new THREE.Vector3(0.5, 0.6, 0.35)
  function atualizarPalco(now, dt) {
    const fresca = m.mascaraEm > now - 600
    const alvo = st.opts.palco && fresca ? 1 : 0
    st.palco += (alvo - st.palco) * Math.min(1, dt * (alvo ? 2.5 : 6))
    sU.uK.value = st.palco
    const fb = m.faceBox()
    // The spotlight trails him a little, as if a person worked it.
    const k = 1 - Math.exp(-dt / 0.35)
    spot.x += (fb.c.x - spot.x) * k
    spot.y += (fb.c.y - 0.08 - spot.y) * k
    spot.z += (Math.max(0.3, fb.w * 2.6) - spot.z) * k
    sU.uSpot.value.copy(spot)
  }

  // ---------- the glass wall ----------
  const NP = 12 // palm prints: each a point (x, y), its size, its strength
  const vU = {
    uVidro: { value: 0 },
    uMarcas: { value: Array.from({ length: NP }, () => new THREE.Vector4()) },
  }
  const marcas = [] // {x, y, r, a, em}
  const vidro = quad(
    new THREE.ShaderMaterial({
      uniforms: { ...m.uniforms, ...vU },
      vertexShader: VERT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        ${GLSL_COMMON}
        uniform float uVidro;
        uniform vec4 uMarcas[${NP}];
        void main() {
          vec2 p = vUv;
          vec2 asp = vec2(uAspect, 1.0);
          // A faint haze, two diagonal sheens drifting, and the pane's bright edges.
          float a = 0.05;
          float diag = (p.x * uAspect + p.y) * 0.5;
          a += 0.16 * smoothstep(0.05, 0.0, abs(diag - 0.42 - 0.03 * sin(uTime * 0.4)));
          a += 0.09 * smoothstep(0.022, 0.0, abs(diag - 0.5 - 0.03 * sin(uTime * 0.4)));
          float borda = min(min(p.x, 1.0 - p.x) * uAspect, min(p.y, 1.0 - p.y));
          a += 0.35 * smoothstep(0.012, 0.0, borda) + 0.08 * smoothstep(0.06, 0.0, borda);
          // His hands' fog on it.
          float fog = 0.0;
          for (int i = 0; i < ${NP}; i++) {
            vec4 mk = uMarcas[i];
            if (mk.w <= 0.0) continue;
            float d = length((p - mk.xy) * asp) / mk.z;
            fog = max(fog, (1.0 - smoothstep(0.35, 1.0, d)) * mk.w * (0.75 + 0.25 * noise(p * 140.0)));
          }
          a = (a + fog * 0.42) * uVidro;
          if (a <= 0.003) discard;
          gl_FragColor = vec4(vec3(0.92, 0.96, 1.0), a);
        }`,
    }),
  )
  // The hands' points on the box: the palm's middle and the fingertips, and how big the hand is there.
  function palmas() {
    const out = []
    for (const h of m.lastHands || []) {
      if (!h || h.length < 21) continue
      const S = (i) => m.toScreen(h[i].x, h[i].y)
      const pulso = S(0), meio = S(9)
      const tam = Math.hypot((meio[0] - pulso[0]) * (m.W / m.H), meio[1] - pulso[1])
      const palma = [0, 5, 9, 13, 17].map(S).reduce((a, b) => [a[0] + b[0] / 5, a[1] + b[1] / 5], [0, 0])
      out.push({ palma, tam, dedos: [4, 8, 12, 16, 20].map(S) })
    }
    return out
  }
  function atualizarVidro(now, dt) {
    const quer = st.opts.parede && (st.maoNaParede || now < st.paredeAte)
    st.vidro = aprox(st.vidro, quer ? 1 : 0, dt, quer ? 0.12 : 0.45)
    if (st.vidro < 0.005 && !quer) st.vidro = 0
    vU.uVidro.value = st.vidro
    // While a hand is on the glass, its print stays fresh; when it leaves, the fog evaporates.
    if (st.maoNaParede)
      for (const p of palmas()) {
        marcas.push({ x: p.palma[0], y: p.palma[1], r: p.tam * 0.75, a: 0.9, em: now })
        for (const d of p.dedos) marcas.push({ x: d[0], y: d[1], r: p.tam * 0.2, a: 0.8, em: now })
      }
    for (const mk of marcas) mk.a = Math.max(0, mk.a - dt * 0.55)
    // Keep the freshest (a hand's six points, two hands).
    marcas.sort((a, b) => b.em - a.em || b.a - a.a)
    marcas.length = Math.min(marcas.length, NP)
    for (let i = 0; i < NP; i++) {
      const mk = marcas[i]
      vU.uMarcas.value[i].set(mk?.x || 0, mk?.y || 0, mk?.r || 1, mk && mk.a > 0 ? mk.a : 0)
    }
  }

  // ---------- the intertitle ----------
  const lousa = document.createElement("canvas")
  lousa.width = 1280
  lousa.height = 720
  const lousaTex = new THREE.CanvasTexture(lousa)
  lousaTex.colorSpace = THREE.SRGBColorSpace
  function desenharPlaca(texto) {
    const g = lousa.getContext("2d")
    const W = lousa.width, H = lousa.height
    g.fillStyle = "#0b0a09"
    g.fillRect(0, 0, W, H)
    g.strokeStyle = "#e9e4d6"
    g.lineWidth = 6
    g.strokeRect(70, 60, W - 140, H - 120)
    g.lineWidth = 2
    g.strokeRect(92, 82, W - 184, H - 164)
    // Art deco corners: a fan of three lines in each.
    for (const [cx, cy, sx, sy] of [[92, 82, 1, 1], [W - 92, 82, -1, 1], [92, H - 82, 1, -1], [W - 92, H - 82, -1, -1]]) {
      g.beginPath()
      for (const k of [40, 60, 80]) {
        g.moveTo(cx + sx * k, cy)
        g.quadraticCurveTo(cx + sx * k, cy + sy * k, cx, cy + sy * k)
      }
      g.stroke()
    }
    g.fillStyle = "#efeadc"
    g.textAlign = "center"
    g.textBaseline = "middle"
    const tam = texto.length > 14 ? 92 : 120
    g.font = `italic ${tam}px Georgia, "Times New Roman", serif`
    g.fillText(texto, W / 2, H / 2 + 6)
    // A rule under it, with a diamond in the middle.
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(W / 2 - 210, H / 2 + 100)
    g.lineTo(W / 2 - 18, H / 2 + 100)
    g.moveTo(W / 2 + 18, H / 2 + 100)
    g.lineTo(W / 2 + 210, H / 2 + 100)
    g.stroke()
    g.beginPath()
    g.moveTo(W / 2, H / 2 + 88)
    g.lineTo(W / 2 + 12, H / 2 + 100)
    g.lineTo(W / 2, H / 2 + 112)
    g.lineTo(W / 2 - 12, H / 2 + 100)
    g.closePath()
    g.fill()
    lousaTex.needsUpdate = true
  }
  const PLACA_S = 2.6
  const lU = { uLousa: { value: lousaTex }, uA: { value: 0 }, uAspect: m.uniforms.uAspect }
  const placa = quad(
    new THREE.ShaderMaterial({
      uniforms: lU,
      vertexShader: VERT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        uniform sampler2D uLousa;
        uniform float uA, uAspect;
        varying vec2 vUv;
        void main() {
          // The card's 16:9 covering the box.
          vec2 s = uAspect > 16.0 / 9.0 ? vec2(1.0, (16.0 / 9.0) / uAspect) : vec2(uAspect / (16.0 / 9.0), 1.0);
          vec3 c = texture2D(uLousa, (vUv - 0.5) * s + 0.5).rgb;
          gl_FragColor = vec4(c, uA);
        }`,
    }),
  )
  function mostrarPlaca(now) {
    st.placa = st.proxima
    st.proxima = (st.proxima + 1) % PLACAS.length
    st.placaEm = now
    desenharPlaca(PLACAS[st.placa])
    if (detalhes()) acorde(m.sfx.ctx, m.sfx.saida, st.placa)
  }
  function alfaPlaca(now) {
    const t = (now - st.placaEm) / 1000
    if (t < 0 || t > PLACA_S) return 0
    // A cut in, held, a quick fade out (as an iris would close).
    return t < PLACA_S - 0.35 ? 1 : (PLACA_S - t) / 0.35
  }

  // ---------- the silent film ----------
  // The finished box copied (18 a second: the rest of the frames show the last copy) and drawn back over itself in
  // black and white, with grain, flicker, scratches, dust and a vignette.
  const fU = {
    uQuadro: { value: null },
    uCaixa: { value: new THREE.Vector4(0, 0, 1, 1) },
    uK: { value: 0 },
    uSem: { value: 0 },
    uTremor: { value: new THREE.Vector2() },
  }
  const filme = { tex: null, caixa: new THREE.Vector4(), em: new THREE.Vector2(), ultimo: -1e9, n: 0 }
  const cinema = quad(
    new THREE.ShaderMaterial({
      uniforms: fU,
      vertexShader: VERT,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        uniform sampler2D uQuadro;
        uniform vec4 uCaixa;
        uniform float uK, uSem;
        uniform vec2 uTremor;
        varying vec2 vUv;
        float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main() {
          vec2 uv = (gl_FragCoord.xy - uCaixa.xy) / uCaixa.zw;
          vec2 st = clamp(uv + uTremor, 0.001, 0.999);
          vec3 cor = texture2D(uQuadro, st).rgb;
          float y = dot(cor, vec3(0.299, 0.587, 0.114));
          // Orthochromatic film's contrast, and the frame's flicker.
          y = smoothstep(0.03, 0.97, y);
          y = pow(y, 1.12);
          float s = uSem;
          y *= 0.9 + 0.12 * h1(s * 3.1);
          // Grain.
          y += (h2(uv * uCaixa.zw + s * 17.0) - 0.5) * 0.16;
          // Scratches: a thin bright or dark line here and there, moving each frame.
          for (int i = 0; i < 3; i++) {
            float fi = float(i);
            if (h1(s + fi * 7.3) > 0.45) continue;
            float x = h1(s * 1.7 + fi * 13.1);
            float w = (0.6 + h1(fi + s) * 1.4) / uCaixa.z;
            float linha = smoothstep(w, 0.0, abs(uv.x - x)) * (0.6 + 0.4 * sin(uv.y * 40.0 + s));
            y = mix(y, h1(fi * 3.0 + s) > 0.5 ? 0.92 : 0.08, linha * 0.55);
          }
          // Dust: a few black specks and hairs.
          for (int i = 0; i < 4; i++) {
            float fi = float(i);
            vec2 p = vec2(h1(s * 2.3 + fi), h1(s * 5.7 + fi * 9.0));
            float r = (1.5 + 4.0 * h1(s + fi * 4.0)) / uCaixa.w;
            float d = length((uv - p) * vec2(uCaixa.z / uCaixa.w, 1.0));
            y = mix(y, 0.05, smoothstep(r, r * 0.4, d) * step(0.4, h1(s * 0.3 + fi * 2.0)));
          }
          // The vignette, and a touch of warm silver.
          vec2 v = uv - 0.5;
          y *= 1.0 - smoothstep(0.38, 0.85, length(v * vec2(1.1, 1.25))) * 0.75;
          vec3 c = clamp(y, 0.0, 1.0) * vec3(1.0, 0.975, 0.93);
          gl_FragColor = vec4(mix(cor, c, uK), 1.0);
        }`,
    }),
  )
  function desenharCinema(R, now) {
    R.renderer.getScissor(filme.caixa)
    const w = filme.caixa.z, h = filme.caixa.w
    if (!filme.tex || filme.tex.image.width !== w || filme.tex.image.height !== h) {
      filme.tex?.dispose()
      filme.tex = new THREE.FramebufferTexture(w, h)
      filme.ultimo = -1e9
    }
    // A new frame of film 18 times a second (?filme-fps=0: every frame).
    if (!(fpsFilme > 0) || now - filme.ultimo >= 1000 / fpsFilme - 2) {
      filme.ultimo = now
      filme.n++
      R.renderer.copyFramebufferToTexture(filme.tex, filme.em.set(filme.caixa.x, filme.caixa.y))
      // The gate's weave, a pixel or two.
      fU.uTremor.value.set((Math.random() - 0.5) * 0.003, (Math.random() - 0.5) * 0.004)
    }
    fU.uQuadro.value = filme.tex
    fU.uCaixa.value.copy(filme.caixa)
    fU.uSem.value = (filme.n % 997) + 0.37
    R.renderer.render(cinema, R.ortho)
  }

  return {
    // His face and hands are drawn back over the shirt; the Santa hat comes off while the beret is on.
    porCima: true,
    get gorro() {
      return st.on && st.opts.boina ? false : undefined
    },
    ligar() {
      if (st.on) return
      st.on = true
      st.desde = performance.now()
      st.maquiagem = st.camisa = st.boina = 0
      st.proxima = 0
      if (st.opts.cinema) mostrarPlaca(st.desde)
    },
    desligar() {
      st.on = false
      trilha?.desligar(0.6)
      abafada = false
      st.vidro = st.palco = st.cinema = 0
      st.placaEm = -1e9
      marcas.length = 0
      pU.uAlfa.value = 0
      cU.uAmt.value = 0
      sU.uK.value = 0
      vU.uVidro.value = 0
    },
    opcoes(o) {
      for (const k of Object.keys(st.opts)) if (o[k] !== undefined) st.opts[k] = !!o[k]
    },
    acao(id, now) {
      if (id === "placa") mostrarPlaca(now)
      if (id === "parede") st.paredeAte = now + 4000
    },
    quer: () => ({
      rosto: true,
      maos: st.opts.parede,
      ombros: st.opts.camisa ? "sempre" : false,
      corpo: st.opts.camisa || st.opts.palco,
      tronco: st.opts.camisa,
    }),
    // The wall: an open hand, its fingers up (the middle finger's tip above the wrist), held 0.25 s; while it's
    // held the glass stays.
    maos(r, now) {
      const hands = (r.landmarks || []).slice(0, 2)
      const va = m.W / m.H
      const aberta = hands.some((h, i) => {
        const s = m.handShape(h, r.gestures?.[i]?.[0]?.categoryName, va)
        return s.open && h[12].y < h[0].y - 0.5 * Math.abs(h[9].y - h[0].y)
      })
      if (!aberta) {
        st.aberta = 0
        st.maoNaParede = false
      } else if (!st.aberta) st.aberta = now
      else if (now - st.aberta > 250) st.maoNaParede = true
      return st.maoNaParede ? " · na parede" : aberta ? " · mão aberta" : ""
    },
    atualizar(now, dt) {
      const t = (now - st.desde) / 1000
      // After the intertitle (when there is one): the makeup wipes on, the shirt from his neck down, the beret drops.
      const t0 = st.opts.cinema && st.placaEm === st.desde ? PLACA_S - 0.4 : 0
      const sobe = (k, a, d) => (st.opts[k] ? Math.min(1, Math.max(st[k], (t - t0 - a) / d)) : aprox(st[k], 0, dt, 0.1))
      st.maquiagem = sobe("maquiagem", 0, 1.1)
      st.camisa = sobe("camisa", 0.3, 0.8)
      st.boina = sobe("boina", 0.7, 0.55)
      for (const k of ["maquiagem", "camisa", "boina"]) if (!st.opts[k] && st[k] < 0.01) st[k] = 0
      st.cinema = st.opts.cinema ? 1 : 0
      atualizarPintura()
      atualizarCamisa()
      atualizarPalco(now, dt)
      atualizarVidro(now, dt)
      lU.uA.value = alfaPlaca(now)
      atualizarSom(now)
    },
    desenhar(fase, R) {
      if (fase === "atras") {
        if (sU.uK.value > 0.001) R.renderer.render(palco, R.ortho)
        if (pinturaCena && pU.uAlfa.value > 0) {
          R.renderer.clearDepth()
          R.renderer.render(pinturaCena, R.ortho)
        }
        if (cU.uAmt.value > 0 && m.faceLm) {
          R.renderer.render(camisa, R.ortho)
          R.maosPorCima()
        }
        return
      }
      if (fase === "segurado") {
        const cabeca = m.cabeca
        if (!cabeca || st.boina <= 0) return
        colocarBoina(cabeca)
        R.renderer.clearDepth()
        R.renderer.render(boinaCena, R.headCam)
        return
      }
      if (fase === "frente") {
        if (vU.uVidro.value > 0) R.renderer.render(vidro, R.ortho)
        return
      }
      if (fase === "depoisFx") {
        const now = performance.now()
        if (lU.uA.value > 0) R.renderer.render(placa, R.ortho)
        fU.uK.value = st.cinema
        if (st.cinema > 0) desenharCinema(R, now)
      }
    },
    hud: () =>
      `maquiagem ${st.maquiagem.toFixed(2)} · camisa ${st.camisa.toFixed(2)} · boina ${st.boina.toFixed(2)} · palco ${st.palco.toFixed(2)} · vidro ${st.vidro.toFixed(2)}${st.maoNaParede ? " (mão)" : ""} · filme ${filme.n}${trilha?.tocando ? " · piano" : ""}${pintura ? "" : " (sem maquiagem)"}`,
    get estado() {
      return { mimico: { maquiagem: st.maquiagem, camisa: st.camisa, boina: st.boina, palco: st.palco, vidro: st.vidro, placa: st.placa, filme: filme.n, piano: !!trilha?.tocando } }
    },
  }
}
