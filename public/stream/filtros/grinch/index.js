// Grinch (leila_m_30's idea, 2026-12-03; Luan: "pode mandar ver"): him as a green, furry Christmas grump who stole
// the lights. An original character, not any film's: the portrait (retrato.webp, its face's 478 points in
// retrato.json, mascaras.png beside it, all made by scripts/grinch_retrato.py) was made from a text prompt alone, his
// fur round his face and a string of stolen Christmas lights round his neck.
//
// Luan's live face goes onto it as on John Rocket League's (filtros/john/, the same mesh): his face's points carried to
// the frame, two rings round it and a frame past the box's edges, triangulated once on the portrait's. His face keeps
// its own features (only its outline leans to the portrait's jaw), lit as the art is (the art's light blurred, times
// his face's detail), so it goes green; his irises turn yellow. Round it, the fur, the lights and the night.
//
// It comes on from the Filtros dock and stays: his face slides onto the Grinch's in place, the picture opens out to
// the whole portrait, and then the lights round his neck come on one by one, as the stand's go out (the stand and the
// camera frames hear the dock's choice too: arquibancada-natal.js, stream.js), since he took them. They twinkle slowly,
// each on its own; the lights out of focus behind him breathe; snow falls over it all (the dock's "Neve", on; opcoes.neveGrinch, apart from Papai Noel's "neve").
// "Pisca-pisca" (L) runs a chase through the string for a few seconds, slow enough never to strobe.
//
// The Santa hat stays off while it's on (`gorro: false`): his head isn't where the portrait's is.

export const filtros = [
  {
    id: "grinch",
    nome: "Grinch",
    jogo: "Efeitos",
    rosto: "filtros/grinch/rosto.webp",
    acoes: [["pisca", "", "Pisca-pisca"]],
    teclas: { l: "pisca" },
    opcoes: [["neveGrinch", "Neve", true]],
  },
]

export async function criar(m) {
  const { THREE, GLSL_COMMON, GLSL_APAGAR, toScreen, W, H, FACE_OVAL } = m
  const V = THREE.Vector2
  const A = W / H
  const clamp = THREE.MathUtils.clamp
  const suave = (x) => {
    const t = clamp(x, 0, 1)
    return t * t * (3 - 2 * t)
  }
  // How it comes in (s): the face turning, the picture opening, then the lights, one by one.
  const CHEGA = 1.4
  const LIGA = [1.5, 3.3]
  // The Pisca-pisca's length (s).
  const PISCA_S = 5
  // The portrait at its fullest: its eyes this high in the box (0 the bottom), unless that would show its edge.
  const OLHOS_EM = 0.58
  const FOLGA = 1.08
  // His face's rings, as the oval scaled from its middle; the frame round it all, this far past the box.
  const ANEIS = [1.4, 2.1]
  const BORDA = 0.3
  // How far his face's outline leans to the portrait's (0 his, 1 the Grinch's), how much of his roll it keeps.
  const CONTORNO = 0.55
  const MIOLO = 0.12
  const ROLA = 0.5

  const u = m.uniforms
  const U = {
    uCam: u.uCam, uMask: u.uMask, uCover: u.uCover, uTime: u.uTime, uAspect: u.uAspect,
    uErase: u.uErase, uFace: u.uFace, uFaceUp: u.uFaceUp, uPlate: u.uPlate, uPlateFix: u.uPlateFix, uPlateOk: u.uPlateOk,
    uMaskShift: u.uMaskShift, uEraseLow: u.uEraseLow, uMem: u.uMem, uKeep: u.uKeep,
    uRet: { value: null },
    uMasc: { value: null },
    uAp: { value: 1.5 },
    // The green on the camera, the portrait's share, his face on it.
    uAmt: { value: 0 },
    uW: { value: 0 },
    uRosto: { value: 0 },
    // The lights: how far through the string they've come on (0..1.05), the Pisca-pisca (0..1), the snow.
    uLiga: { value: 0 },
    uFesta: { value: 0 },
    uNeve: { value: 0 },
    // His irises on the box (0..1, y up), their radius (box heights), how yellow.
    uIrisE: { value: new V(0.45, 0.6) },
    uIrisD: { value: new V(0.55, 0.6) },
    uIrisR: { value: 0.01 },
    uIris: { value: 0 },
    // His face's blur on the camera, in box heights (for its detail).
    uBorrao: { value: 0.03 },
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec2 aLive;
      attribute vec2 aPort;
      attribute float aMix;
      varying vec2 vLive, vPort, vPos, vUv;
      varying float vMix;
      void main() {
        vLive = aLive;
        vPort = aPort;
        vMix = aMix;
        vPos = position.xy * 0.5 + 0.5;
        vUv = vPos;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_APAGAR}
      uniform sampler2D uRet, uMasc;
      uniform vec2 uIrisE, uIrisD;
      uniform float uAp, uAmt, uW, uRosto, uLiga, uFesta, uNeve, uIrisR, uIris, uBorrao;
      varying vec2 vLive, vPort, vPos;
      varying float vMix;
      vec3 cam(vec2 p) { return apagarCabelo(texture2D(uCam, camUv(p)).rgb, p).rgb; }
      // The camera in the art's light: its brightness, green, a little of his own colour kept.
      vec3 verde(vec3 c) {
        float y = smoothstep(0.03, 0.95, lum(c));
        return mix(c, vec3(0.62, 0.78, 0.3) * y * 1.05 + vec3(0.01, 0.02, 0.0), 0.7);
      }
      // Snowflakes: one in some cells of a grid falling down the picture, swaying.
      float flocos(vec2 q, float t, float esc, float vel, float tam) {
        vec2 g = q * esc + vec2(sin(t * 0.7 + q.y * 4.0) * 0.25, t * vel);
        vec2 id = floor(g);
        vec2 f = fract(g) - 0.5;
        vec2 o = vec2(hash2(id + 3.1), hash2(id + 5.7)) - 0.5;
        return step(0.62, hash2(id)) * smoothstep(tam, tam * 0.2, length(f - o * 0.6));
      }
      void main() {
        vec3 vivo = cam(vLive);
        vec3 col = verde(vivo);
        float t = uTime;
        if (uW > 0.001) {
          vec3 r = texture2D(uRet, vPort).rgb;
          vec3 mk = texture2D(uMasc, vPort).rgb;
          // The stolen lights: each bulb comes on when the string reaches its number, then twinkles on its own,
          // slowly; the Pisca-pisca runs a chase along the string, about once a second per bulb.
          float n = mk.g;
          float acesa = smoothstep(n - 0.04, n, uLiga);
          float pisca = 0.68 + 0.32 * cos(6.2832 * (t / 2.7 + n * 3.0));
          float onda = pow(0.5 + 0.5 * cos(6.2832 * (t * 0.9 - vPort.x * 2.2 - n * 0.5)), 2.0);
          float luz = acesa * mix(pisca, 0.25 + 1.05 * onda, uFesta);
          // Out, a bulb keeps a little of its glass's colour and its fur loses the glow; full on, a little bloom.
          r *= mix(1.0, 0.2 + 0.8 * luz, mk.r);
          r += r * mk.r * max(luz - 0.8, 0.0) * 0.9;
          // The lights behind him breathe.
          r *= 1.0 + mk.b * 0.45 * sin(t * 1.1 + vPort.x * 23.0 + vPort.y * 7.0);
          // Its edges fade into the green camera, so no straight line shows while it's smaller than the box.
          vec2 d = smoothstep(vec2(0.0), vec2(0.04), vPort) * smoothstep(vec2(1.0), vec2(0.96), vPort);
          r = mix(col, r, d.x * d.y);
          // His face, lit as the art: the art's light blurred, times his picture over its own blur.
          float k = vMix * uRosto;
          if (k > 0.001) {
            float lb = lum(vivo) * 0.2;
            for (int i = 0; i < 8; i++) {
              float a = float(i) * 0.7854;
              vec2 o = vec2(cos(a) / uAspect, sin(a)) * uBorrao;
              lb += lum(cam(vLive + o)) * 0.07 + lum(cam(vLive + o * 0.5)) * 0.03;
            }
            vec3 luzArte = textureLod(uRet, vPort, 4.5).rgb;
            vec3 rosto = luzArte * clamp(pow(lum(vivo) / max(lb, 0.02), 1.25), 0.2, 2.4);
            rosto = mix(rosto, verde(vivo), 0.12);
            r = mix(r, rosto, k);
          }
          col = mix(col, r, uW);
        }
        // His irises, yellow: the dark of each eye inside the iris's circle, the pupil left dark.
        if (uIris > 0.001) {
          for (int i = 0; i < 2; i++) {
            vec2 dv = (vPos - (i == 0 ? uIrisE : uIrisD)) * vec2(uAspect, 1.0);
            float dd = length(dv) / uIrisR;
            float k = (1.0 - smoothstep(0.85, 1.1, dd)) * smoothstep(0.3, 0.5, dd) * (1.0 - smoothstep(0.15, 0.45, lum(col)));
            col = mix(col, vec3(0.8, 0.84, 0.12) * (0.3 + 1.1 * lum(col)), k * 0.7 * uIris);
          }
        }
        // Snow over everything: three layers, the near ones bigger and faster.
        if (uNeve > 0.001) {
          vec2 q = vPos * vec2(uAspect, 1.0);
          float s = flocos(q, t, 14.0, 0.45, 0.1) * 0.4 + flocos(q + 3.7, t, 9.0, 0.6, 0.09) * 0.6 + flocos(q + 7.1, t, 6.0, 0.85, 0.07) * 0.8;
          col = mix(col, vec3(0.96, 0.98, 1.0), clamp(s, 0.0, 1.0) * 0.75 * uNeve);
        }
        gl_FragColor = vec4(mix(cam(vPos), col, uAmt), 1.0);
      }`,
  })
  const geometria = (pos, live, port, mix, indice) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute("aLive", new THREE.BufferAttribute(live, 2).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute("aPort", new THREE.BufferAttribute(port, 2).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute("aMix", new THREE.BufferAttribute(mix, 1))
    g.setIndex(indice)
    return g
  }
  const cena = (g) => {
    const s = new THREE.Scene()
    const malha = new THREE.Mesh(g, mat)
    malha.frustumCulled = false
    s.add(malha)
    return s
  }
  // The camera alone, green, straight over the box.
  const uv4 = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1])
  const plano = cena(geometria(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), uv4, uv4.slice(), new Float32Array(4), [0, 1, 2, 0, 2, 3]))

  // The portrait: in its own space x across (0..its aspect) and y up (0..1), like the box's (0..A, 0..1).
  let ret = null
  try {
    const carrega = (nome) => new THREE.TextureLoader().loadAsync(new URL(nome, import.meta.url).href)
    const [dados, tex, masc, { default: Delaunator }] = await Promise.all([
      fetch(new URL("./retrato.json", import.meta.url)).then((r) => r.json()),
      carrega("./retrato.webp"),
      carrega("./mascaras.png"),
      import("https://cdn.jsdelivr.net/npm/delaunator@5.0.1/+esm"),
    ])
    for (const t of [tex, masc]) {
      t.colorSpace = THREE.NoColorSpace
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.generateMipmaps = true
    }
    tex.anisotropy = 4
    U.uRet.value = tex
    U.uMasc.value = masc
    const Ap = dados.w / dados.h
    U.uAp.value = Ap
    const pts = dados.pontos.map(([x, y]) => new V(x * Ap, 1 - y))
    const N = pts.length
    const pl = pts[33].clone().add(pts[133]).multiplyScalar(0.5)
    const pr = pts[362].clone().add(pts[263]).multiplyScalar(0.5)
    const pe = pl.clone().add(pr).multiplyScalar(0.5)
    const dP = pr.clone().sub(pl)
    // Its fullest framing: a little wider than the box (or taller), so its faded edges stay outside, eyes at
    // OLHOS_EM, never past its edges.
    const s1 = Math.max(A / Ap, 1) * FOLGA
    const c1 = new V(A / 2 + s1 * (pe.x - Ap / 2), clamp(OLHOS_EM, 1 - s1 * (1 - pe.y), s1 * pe.y))
    const moldura = []
    const [x0, x1, y0, y1] = [-BORDA, A + BORDA, -BORDA, 1 + BORDA]
    for (let i = 0; i < 8; i++) {
      const t = i / 8
      moldura.push(new V(x0 + (x1 - x0) * t, y0), new V(x1, y0 + (y1 - y0) * t), new V(x1 - (x1 - x0) * t, y1), new V(x0, y1 - (y1 - y0) * t))
    }
    const NA = ANEIS.length * FACE_OVAL.length
    const NT = N + NA + moldura.length
    const porto = Array.from({ length: NT }, () => new V())
    pts.forEach((p, i) => porto[i].copy(p))
    aneis(porto, N)
    moldura.forEach((f, k) => porto[N + NA + k].copy(f).sub(c1).multiplyScalar(1 / s1).add(pe))
    const tri = new Delaunator(porto.flatMap((p) => [p.x, p.y])).triangles
    const port = new Float32Array(NT * 2)
    porto.forEach((p, i) => port.set([p.x / Ap, p.y], i * 2))
    // Each face point: how far out it is (0 the oval's middle, 1 on it), which sets how much of him shows there
    // and how far it leans to the portrait's outline.
    const meio = new V()
    for (const i of FACE_OVAL) meio.add(pts[i])
    meio.multiplyScalar(1 / FACE_OVAL.length)
    const ovalR = FACE_OVAL.reduce((s, i) => s + pts[i].distanceTo(meio), 0) / FACE_OVAL.length
    const fora = pts.map((p) => p.distanceTo(meio) / ovalR)
    const mix = new Float32Array(NT)
    const molde = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      mix[i] = 1 - suave((fora[i] - 0.72) / 0.28)
      molde[i] = MIOLO + (CONTORNO - MIOLO) * suave((fora[i] - 0.55) / 0.45)
    }
    for (const i of FACE_OVAL) mix[i] = 0
    const g = geometria(new Float32Array(NT * 3), new Float32Array(NT * 2), port, mix, Array.from(tri))
    ret = { Ap, N, NA, NT, pe, dP, s1, c1, moldura, porto, molde, g, cena: cena(g), ele: Array.from({ length: NT }, () => new V()), nele: Array.from({ length: N }, () => new V()) }
  } catch (e) {
    m.fail?.("grinch", e)
  }
  function aneis(p, k) {
    const meio = new V()
    for (const i of FACE_OVAL) meio.add(p[i])
    meio.multiplyScalar(1 / FACE_OVAL.length)
    for (const f of ANEIS) for (const i of FACE_OVAL) p[k++].copy(p[i]).sub(meio).multiplyScalar(f).add(meio)
  }

  // t: s since it came on (0 off); liga: how far the lights have come on; pisca: the Pisca-pisca's start (ms) or null.
  const st = { t: 0, amt: 0, vira: 0, zoom: 0, rosto: 0, liga: 0, pisca: null, neve: true }
  const sobre = { s: 0.075 / Math.max(ret?.dP.length() ?? 1, 1e-6), a: 0, c: new V(0.5 * A, 0.58) }

  const q = new V()
  const r = new V()
  function atualizar(now, dt) {
    // On a visit it isn't the dock's choice: it plays nothing (it has no moment of its own).
    const quer = !m.deVisita
    st.t = quer ? st.t + dt : 0
    const t = st.t
    const amt = t > 0 ? 1 : 0
    const vira = suave(t / (CHEGA * 0.45))
    const zoom = suave((t - CHEGA * 0.35) / (CHEGA * 0.65))
    st.liga = clamp((t - LIGA[0]) / (LIGA[1] - LIGA[0]), 0, 1) * 1.05
    let festa = 0
    if (st.pisca != null) {
      const p = (now - st.pisca) / 1000
      if (p > PISCA_S) st.pisca = null
      else festa = suave(p / 0.4) * (1 - suave((p - PISCA_S + 0.6) / 0.6))
    }
    st.amt = amt
    st.vira = vira
    st.zoom = zoom
    U.uAmt.value = amt
    U.uW.value = suave((vira - 0.1) / 0.6)
    U.uLiga.value = st.liga
    U.uFesta.value = festa
    U.uNeve.value += ((st.neve && amt ? suave((t - 0.8) / 1.5) : 0) - U.uNeve.value) * Math.min(1, dt * 3)
    const lm = m.faceLm
    const visto = !!(m.headSeen && lm && lm.length >= 478)
    U.uIris.value = visto ? suave((t - 0.3) / 0.8) : 0
    // His irises' radius: from the iris's middle to its edge, on the box.
    const iris = () => {
      const pos = ret?.g.attributes.position.array
      const em = (i, out) => (vira > 0.001 && pos ? out.set((pos[i * 3] + 1) / 2, (pos[i * 3 + 1] + 1) / 2) : out.set(...toScreen(lm[i].x, lm[i].y)))
      em(468, U.uIrisE.value)
      em(473, U.uIrisD.value)
      const b = em(469, new V())
      const c = em(474, new V())
      U.uIrisR.value = Math.max(0.002, (Math.hypot((b.x - U.uIrisE.value.x) * A, b.y - U.uIrisE.value.y) + Math.hypot((c.x - U.uIrisD.value.x) * A, c.y - U.uIrisD.value.y)) / 2)
    }
    if (amt <= 0.003 || !ret || vira <= 0.001) {
      U.uRosto.value = 0
      if (visto) iris()
      return
    }
    // Where his points are on the box (A wide, 1 high), or, lost, where the portrait's would be on his face.
    st.rosto = visto ? Math.min(1, st.rosto + dt / 0.2) : Math.max(0, st.rosto - dt / 0.3)
    U.uRosto.value = st.rosto
    const P = (i, out) => {
      const [x, y] = toScreen(lm[i].x, lm[i].y)
      return out.set(x * A, y)
    }
    let dL = null
    if (visto) {
      const el = P(33, new V()).add(P(133, q)).multiplyScalar(0.5)
      const er = P(362, new V()).add(P(263, q)).multiplyScalar(0.5)
      dL = er.clone().sub(el)
      const a = Math.atan2(dL.y, dL.x) - Math.atan2(ret.dP.y, ret.dP.x)
      sobre.s = dL.length() / ret.dP.length()
      sobre.a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.6, 0.6)
      sobre.c.copy(el).add(er).multiplyScalar(0.5)
    }
    // The portrait's place now: from on his face to its fullest.
    const s = Math.exp(THREE.MathUtils.lerp(Math.log(sobre.s), Math.log(ret.s1), zoom))
    const ang = THREE.MathUtils.lerp(sobre.a, 0, zoom)
    const c = sobre.c.clone().lerp(ret.c1, zoom)
    const [co, si] = [Math.cos(ang), Math.sin(ang)]
    const Tp = (p, out) => {
      const x = p.x - ret.pe.x
      const y = p.y - ret.pe.y
      return out.set(c.x + s * (co * x - si * y), c.y + s * (si * x + co * y))
    }
    const Tinv = (p, out) => {
      const x = (p.x - c.x) / s
      const y = (p.y - c.y) / s
      return out.set(ret.pe.x + co * x + si * y, ret.pe.y - si * x + co * y)
    }
    const { N, NA, NT, ele, nele, porto, moldura, molde, g } = ret
    const n = visto ? Math.min(lm.length, N) : 0
    // His face in the portrait's space: his eyes on the Grinch's, keeping ROLA of his roll.
    if (visto) {
      const s0 = sobre.s
      const a0 = sobre.a * (1 - ROLA)
      const [c0, s0n] = [Math.cos(a0), Math.sin(a0)]
      for (let i = 0; i < n; i++) {
        P(i, q).sub(sobre.c)
        nele[i].set(ret.pe.x + (c0 * q.x + s0n * q.y) / s0, ret.pe.y + (-s0n * q.x + c0 * q.y) / s0)
      }
    }
    for (let i = 0; i < N; i++) {
      if (i < n) P(i, ele[i])
      else Tp(porto[i], ele[i])
    }
    if (visto) aneis(ele, N)
    else for (let j = N; j < N + NA; j++) Tp(porto[j], ele[j])
    const pos = g.attributes.position.array
    const live = g.attributes.aLive.array
    const port = g.attributes.aPort.array
    for (let i = 0; i < NT; i++) {
      if (i < N + NA) {
        // On the Grinch: his features where they are on his face, the outline leaning to the portrait's jaw.
        if (i < n) r.copy(nele[i]).lerp(porto[i], molde[i])
        else r.copy(porto[i])
        Tp(r, q).lerp(ele[i], 1 - vira)
        live[i * 2] = ele[i].x / A
        live[i * 2 + 1] = ele[i].y
      } else {
        const f = moldura[i - N - NA]
        q.copy(f)
        live[i * 2] = f.x / A
        live[i * 2 + 1] = f.y
        Tinv(f, r)
        port[i * 2] = r.x / ret.Ap
        port[i * 2 + 1] = r.y
      }
      pos[i * 3] = (q.x / A) * 2 - 1
      pos[i * 3 + 1] = q.y * 2 - 1
    }
    g.attributes.position.needsUpdate = true
    g.attributes.aLive.needsUpdate = true
    g.attributes.aPort.needsUpdate = true
    if (visto) iris()
    // His face's blur on the camera: about a fifth of the distance between his eyes.
    U.uBorrao.value = dL ? Math.max(0.006, dL.length() * 0.19) : U.uBorrao.value
  }

  return {
    // The Santa hat stays off: his head isn't where the portrait's is.
    gorro: false,
    ligar() {},
    desligar() {
      Object.assign(st, { t: 0, amt: 0, vira: 0, zoom: 0, rosto: 0, liga: 0, pisca: null })
      for (const k of ["uAmt", "uW", "uRosto", "uLiga", "uFesta", "uNeve", "uIris"]) U[k].value = 0
    },
    acao(id, now) {
      if (id === "pisca" && st.pisca == null && st.liga >= 1) st.pisca = now
    },
    opcoes(o) {
      if (o.neveGrinch !== undefined) st.neve = !!o.neveGrinch
    },
    quer: () => ({ rosto: true }),
    atualizar,
    desenhar(fase, R) {
      if (fase !== "atras" || st.amt <= 0.003) return
      const w = U.uW.value
      U.uW.value = 0
      R.renderer.render(plano, R.ortho)
      U.uW.value = w
      if (ret && st.vira > 0.001) R.renderer.render(ret.cena, R.ortho)
    },
    ocupado: () => st.pisca != null,
    pronto: () => !!ret,
    hud: () => `grinch ${st.amt.toFixed(2)} · retrato ${ret ? "ok" : "não"} · vira ${st.vira.toFixed(2)} · zoom ${st.zoom.toFixed(2)} · rosto ${st.rosto.toFixed(2)} · luzes ${st.liga.toFixed(2)}${st.pisca != null ? " · pisca-pisca" : ""}`,
    estado: { grinch: st },
  }
}
