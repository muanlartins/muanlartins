// The Supreme Judge's wig (2026-12-18): a full-bottomed powdered wig, built here from plain geometry and placed each
// frame in his head's own frame (MediaPipe's canonical face, centimetres: x to his left, y up, z towards the camera),
// as the Professor's glasses are (../professor/oculos.js).
//
// - The crown: a shell over his own curls and headphones, its front cut round his face along a hairline arched over
//   his forehead, covered in rings of small rolled curls round the top (bumps in the shell, their grooves shaded).
// - The rolled edge along that hairline.
// - The cascade: on each side, tiers of tight sausage curls rolled front to back, their ends spiralling towards the
//   camera beside his face, wrapping round the back of his head up high, widening round his jaw (a second, outer
//   column) and falling in lappets over his shoulders onto his chest.
// - An invisible head inside it, so what's behind his head hides when he turns.
// - Powder: puffs of white dust when it lands on him and when the dock shakes it ("Sacudir o pó").
//
// `P` holds the measures, in the head's centimetres; ?peruca=<key>:<value>,… changes any of them to fit
// (filtros.html?modo=juiz&peruca=y:1,largo:10).

export const PADRAO = {
  y: 0, // the whole wig up (+) or down
  z: 0, // forwards (+) or back
  escala: 1,
  // The crown: an ellipsoid's centre and half-axes.
  // His own curls stand ~10 cm over his forehead and ~13 cm to each side of his nose: it covers all of them.
  cy: 3,
  cz: -4,
  ax: 13.2,
  ay: 16,
  az: 12.5,
  testa: 7.1, // the hairline over the middle of his forehead
  janela: 8.3, // the face's opening, half its width
  // The cascade.
  raio: 1.35, // a curl's radius
  topo: 4.5, // the first tier
  fundo: -21, // the lappets' end
  largo: 9.7, // the inner column's axis, to each side: close to his face, so nothing of the chair shows between
  bojo: 2.6, // how far out the outer columns stand round the jaw
  frente: 2.8, // the curls' front ends
  cabeca: [7.3, 10, 8.6], // the invisible head's half-axes
  cabecaC: [0, 0.6, -4.6],
}

export function criarPeruca(THREE, env, ajuste = {}) {
  const P = { ...PADRAO, ...ajuste }
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const scene = new THREE.Scene()
  scene.environment = env || null
  // Lit softer than the glasses: the page writes linear colour, and white hair clipped flat at the glasses' light.
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x2e2820, 0.42))
  const key = new THREE.DirectionalLight(0xfff4e6, 0.95)
  key.position.set(-0.5, 0.8, 0.9)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xdfe6ff, 0.3)
  fill.position.set(0.9, 0.1, 0.5)
  scene.add(fill)

  // Powdered hair: off-white, matte, its grooves darker by vertex colour.
  const po = new THREE.MeshStandardMaterial({ color: 0xd8d0c1, roughness: 0.95, metalness: 0, vertexColors: true, envMapIntensity: 0.35 })

  const root = new THREE.Group()
  root.matrixAutoUpdate = false
  scene.add(root)
  const peruca = new THREE.Group()
  root.add(peruca)
  const corpo = new THREE.Group() // what lands and hops (all of it but the occluder)
  corpo.position.set(0, P.y, P.z)
  corpo.scale.setScalar(P.escala)
  peruca.add(corpo)

  const oclusor = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial({ colorWrite: false }))
  oclusor.scale.set(...P.cabeca)
  oclusor.position.set(...P.cabecaC)
  oclusor.renderOrder = -1
  root.add(oclusor)

  // A smooth noise, for the curls' unevenness.
  const hash = (x, y, z) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
    return s - Math.floor(s)
  }
  const sm = (t) => t * t * (3 - 2 * t)
  function noise(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
    const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi)
    const l = (a, b, t) => a + (b - a) * t
    const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz)
    return l(l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf), l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf), zf)
  }
  const tom = (k) => [0.34 + 0.66 * k, 0.32 + 0.68 * k, 0.29 + 0.71 * k] // shade to colour (warmer in the grooves)

  // ---------- the crown ----------
  const topoDaTesta = (x) => P.testa + 1.3 * (x / P.janela) ** 2
  const naJanela = (x, y, z) => z > P.cz + 2 && Math.abs(x) < P.janela && y < topoDaTesta(x)
  {
    const geo = new THREE.SphereGeometry(1, 180, 120)
    const pos = geo.getAttribute("position")
    const cor = new Float32Array(pos.count * 3)
    const manter = new Uint8Array(pos.count)
    const coroa = V(0, P.cy + P.ay, P.cz - 1)
    const n = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      n.fromBufferAttribute(pos, i)
      const x = n.x * P.ax, y = P.cy + n.y * P.ay, z = P.cz + n.z * P.az
      // Rings round the crown, one roll each; along a ring, each roll twists, like a curl seen from the side.
      const dCoroa = Math.hypot(x - coroa.x, y - coroa.y, z - coroa.z)
      const ang = Math.atan2(z - coroa.z, x)
      const fase = dCoroa / 2.0 + 0.25 * noise(x * 0.3, y * 0.3, z * 0.3)
      const anel = 0.5 - 0.5 * Math.cos(fase * Math.PI * 2)
      const torce = 0.5 - 0.5 * Math.cos((ang * 9 + fase * 3) * 2)
      const k = Math.pow(anel, 0.6) * (0.75 + 0.25 * torce)
      const r = 1 + (0.55 * k + 0.12 * noise(x * 1.3, y * 1.3, z * 1.3)) / 11
      pos.setXYZ(i, x * r, P.cy + (y - P.cy) * r, P.cz + (z - P.cz) * r)
      cor.set(tom(0.35 + 0.65 * k), i * 3)
      // Down to his ears all round; beside his face, down to his jaw, so turning his head shows the wig's inside, not
      // his own hair between his cheek and the curls.
      manter[i] = (y > -1.2 || (Math.abs(x) > P.janela && z > P.cz && y > -9)) && !naJanela(x, y, z) ? 1 : 0
    }
    geo.setAttribute("color", new THREE.BufferAttribute(cor, 3))
    const idx = geo.getIndex().array
    const fica = []
    for (let t = 0; t < idx.length; t += 3) if (manter[idx[t]] && manter[idx[t + 1]] && manter[idx[t + 2]]) fica.push(idx[t], idx[t + 1], idx[t + 2])
    geo.setIndex(fica)
    geo.computeVertexNormals()
    corpo.add(new THREE.Mesh(geo, po))
  }
  // Where the crown's surface is at (x, y), on its front.
  const zNaCoroa = (x, y) => P.cz + P.az * Math.sqrt(Math.max(0.02, 1 - (x / P.ax) ** 2 - ((y - P.cy) / P.ay) ** 2)) + 0.25

  // ---------- a rolled curl along a path ----------
  // A tube whose radius dips in a spiral groove, closed at both ends in a dome the spiral runs into.
  function cacho(pts, raio, { voltas = 2.1, n = 90, m = 22, semente = 0 } = {}) {
    const curva = new THREE.CatmullRomCurve3(pts, false, "centripetal")
    const L = curva.getLength()
    const fr = curva.computeFrenetFrames(n, false)
    const pos = [], cor = [], ind = []
    for (let i = 0; i <= n; i++) {
      const u = i / n
      const c = curva.getPointAt(u)
      const d = u * L
      // Rounded ends: the radius closing over the last radius of length.
      const borda = Math.min(d, L - d)
      const fecha = borda >= raio ? 1 : Math.sqrt(Math.max(0, 1 - (1 - borda / raio) ** 2))
      for (let j = 0; j <= m; j++) {
        const v = j / m
        const a = v * Math.PI * 2
        const fase = d / voltas - v
        const sulco = Math.pow(Math.abs(Math.sin(fase * Math.PI)), 0.7)
        const r = raio * fecha * (0.8 + 0.2 * sulco) * (0.95 + 0.1 * noise(c.x * 0.7 + semente, c.y * 0.7, c.z * 0.7))
        const nx = fr.normals[i], bx = fr.binormals[i]
        pos.push(c.x + r * (Math.cos(a) * nx.x + Math.sin(a) * bx.x), c.y + r * (Math.cos(a) * nx.y + Math.sin(a) * bx.y), c.z + r * (Math.cos(a) * nx.z + Math.sin(a) * bx.z))
        cor.push(...tom(0.3 + 0.7 * sulco * (0.55 + 0.45 * fecha)))
      }
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a = i * (m + 1) + j, b = a + m + 1
        ind.push(a, b, a + 1, b, b + 1, a + 1)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3))
    g.setIndex(ind)
    g.computeVertexNormals()
    return new THREE.Mesh(g, po)
  }

  // The rolled edge along the hairline: up his temple, over the forehead, down the other side.
  {
    const pts = []
    const J = P.janela + 0.2
    for (let y = -0.5; y < topoDaTesta(J); y += 1.5) pts.push(V(-J, y, zNaCoroa(-J * 0.97, y) - 0.6))
    for (let i = 0; i <= 16; i++) {
      const x = -J + (2 * J * i) / 16
      const y = topoDaTesta(x) + 0.3
      pts.push(V(x, y, zNaCoroa(x * 0.97, y) - 0.4))
    }
    for (let y = topoDaTesta(J) - 1.5; y >= -0.5; y -= 1.5) pts.push(V(J, y, zNaCoroa(J * 0.97, y) - 0.6))
    corpo.add(cacho(pts, 0.95, { voltas: 1.6, n: 260, semente: 3 }))
  }

  // ---------- the cascade ----------
  // Each tier, top to bottom: the inner column hugs his face (a little in at the jaw), the lappets a little wider;
  // the outer columns make the bulk round the jaw.
  const passo = P.raio * 1.85
  const nivel = []
  for (let y = P.topo; y >= P.fundo; y -= passo) nivel.push(y)
  const jawEm = (y) => Math.exp(-(((y + 5) / 6.5) ** 2))
  const larguraEm = (y) => P.largo - 0.5 * jawEm(y) + 0.06 * Math.max(0, -y - 10)
  nivel.forEach((y, k) => {
    const X = larguraEm(y) + (k % 2) * 0.35
    const alto = y > -5 // up here the tier wraps round the back of the head
    const zf = P.frente + 0.6 * Math.max(0, -y - 9) / 10 + (k % 2 ? -0.35 : 0)
    for (const s of [1, -1]) {
      const pts = [V(s * X, y, zf), V(s * X, y, zf - 3)]
      if (alto) {
        // On round the back to the middle.
        const rz = P.cabeca[2] + P.raio + 0.6
        const cz = P.cabecaC[2]
        for (let i = 1; i <= 6; i++) {
          const a = (i / 6) * (Math.PI / 2)
          pts.push(V(s * X * Math.cos(a), y, cz - 1 - (rz - 1) * Math.sin(a)))
        }
      } else pts.push(V(s * X, y, zf - 6.5), V(s * (X - 0.4), y, zf - 9))
      corpo.add(cacho(pts, P.raio, { semente: k * 7 + (s > 0 ? 0 : 3), n: alto ? 120 : 60 }))
      // The outer columns round the jaw, a little back, staggered half a tier.
      const jaw = jawEm(y)
      if (jaw > 0.12) {
        const yo = y - passo / 2
        const Xo = X + P.raio * 1.7 + P.bojo * 0.4 * jaw
        corpo.add(cacho([V(s * Xo, yo, zf - 1), V(s * Xo, yo, zf - 5), V(s * (Xo - 0.6), yo, zf - 9.5)], P.raio * 1.05, { semente: k * 11 + 5 }))
        if (jaw > 0.45) {
          const Xe = Xo + P.raio * 1.6 + P.bojo * 0.3 * jaw
          corpo.add(cacho([V(s * Xe, y, zf - 2.2), V(s * Xe, y, zf - 6), V(s * (Xe - 0.8), y, zf - 10)], P.raio, { semente: k * 13 + 9 }))
        }
      }
    }
  })
  corpo.traverse((o) => {
    if (o.isMesh) o.renderOrder = 1
  })

  // ---------- the powder ----------
  const N = 260
  const ppos = new Float32Array(N * 3)
  const pvel = new Float32Array(N * 3)
  const pvida = new Float32Array(N).fill(-1)
  const palfa = new Float32Array(N)
  const ptam = new Float32Array(N)
  const pgeo = new THREE.BufferGeometry()
  pgeo.setAttribute("position", new THREE.BufferAttribute(ppos, 3))
  pgeo.setAttribute("alfa", new THREE.BufferAttribute(palfa, 1))
  pgeo.setAttribute("tam", new THREE.BufferAttribute(ptam, 1))
  const pmat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uEscala: { value: 400 } },
    vertexShader: /* glsl */ `
      attribute float alfa;
      attribute float tam;
      varying float vA;
      uniform float uEscala;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = tam * uEscala / max(1.0, -mv.z);
        vA = alfa;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.2, 1.0, d)) * vA;
        if (a <= 0.003) discard;
        gl_FragColor = vec4(vec3(0.97, 0.95, 0.91) * a, a);
      }`,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  })
  const nuvem = new THREE.Points(pgeo, pmat)
  nuvem.frustumCulled = false
  nuvem.renderOrder = 5
  peruca.add(nuvem)
  let proxima = 0
  /** A puff of powder off the wig: `forca` 0..1. */
  function soprar(forca = 1) {
    const n = Math.round(N * 0.6 * forca)
    for (let k = 0; k < n; k++) {
      const i = proxima
      proxima = (proxima + 1) % N
      // From the crown's top and the cascade's sides.
      const lado = Math.random() < 0.55
      const s = Math.random() < 0.5 ? -1 : 1
      const x = lado ? s * (P.largo + 1 + Math.random() * 2.5) : (Math.random() - 0.5) * P.ax * 1.6
      const y = lado ? P.topo - Math.random() * 18 : P.cy + P.ay * (0.55 + 0.45 * Math.random())
      const z = P.cz + (Math.random() - 0.2) * P.az
      ppos.set([x, y + P.y, z + P.z], i * 3)
      const out = lado ? V(s, 0.3, 0.2) : V(x * 0.06, 1, 0.3)
      out.normalize().multiplyScalar(6 + 12 * Math.random() * forca)
      pvel.set([out.x + (Math.random() - 0.5) * 4, out.y + Math.random() * 4, out.z + (Math.random() - 0.5) * 4], i * 3)
      pvida[i] = 0
      ptam[i] = 1.2 + Math.random() * 2.4
    }
  }
  function moverPo(dt) {
    let algum = false
    for (let i = 0; i < N; i++) {
      if (pvida[i] < 0) continue
      pvida[i] += dt
      const t = pvida[i] / 1.6
      if (t >= 1) {
        pvida[i] = -1
        palfa[i] = 0
        continue
      }
      algum = true
      const amort = Math.exp(-dt * 2.2)
      pvel[i * 3] *= amort
      pvel[i * 3 + 1] = pvel[i * 3 + 1] * amort - 2.5 * dt
      pvel[i * 3 + 2] *= amort
      for (let c = 0; c < 3; c++) ppos[i * 3 + c] += pvel[i * 3 + c] * dt
      ptam[i] += dt * 2.2
      palfa[i] = 0.55 * Math.min(1, t * 8) * (1 - t) ** 1.5
    }
    pgeo.getAttribute("position").needsUpdate = true
    pgeo.getAttribute("alfa").needsUpdate = true
    pgeo.getAttribute("tam").needsUpdate = true
    nuvem.visible = algum
    return algum
  }

  // `cabeca`: the head's matrix this frame. `entra` 0..1: dropped from above onto his head as it comes on, a little
  // bounce as it lands. `pulo` 0..1: a hop off his head and back (the dock's shake). `alturaTela`: the viewport's
  // height in pixels, for the powder's size.
  function colocar(cabeca, entra = 1, pulo = 0, alturaTela = 720) {
    root.matrix.copy(cabeca)
    root.matrixWorldNeedsUpdate = true
    const e = Math.min(1, Math.max(0, entra))
    // Falls over the first 70%, then a small bounce.
    const queda = e < 0.7 ? 1 - (e / 0.7) ** 2 : 0
    const quique = e >= 0.7 ? Math.sin(((e - 0.7) / 0.3) * Math.PI) * 0.06 : 0
    const hop = Math.sin(Math.PI * Math.min(1, Math.max(0, pulo)))
    corpo.position.set(0, P.y + 28 * queda + 3 * quique + 2.2 * hop, P.z)
    corpo.rotation.z = 0.12 * queda + 0.05 * hop * Math.sin(pulo * 9)
    corpo.visible = e > 0
    pmat.uniforms.uEscala.value = alturaTela * 1.4
  }

  return { scene, root, peruca, colocar, soprar, moverPo, P }
}
