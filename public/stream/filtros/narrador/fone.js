// The narrator's headset (Luan, 2026-12-01: realistic, as in the narrator short of 2026-11-24): a broadcast headset
// built from code, black over-ear cups on metal forks and sliders, a padded band over his curls, a boom mic from his
// left cup to the corner of his mouth with a foam windscreen, and the cable down his chest. Placed each frame in his
// head's own frame (MediaPipe's canonical face, centimetres: x to his side, y up, z towards the camera), so it turns,
// tilts and nears with him. An invisible head (an ellipsoid writing only depth) hides what goes behind it: the far cup
// and the band's back when he turns.
//
// `P` holds the places, in the head's centimetres; ?fone=<key>:<value>,… changes any of them to fit (filtros.html?
// modo=narrador&fone=orelhaX:8.6,arcoTopo:12).

export const PADRAO = {
  orelhaX: 8.2, // where the cushion meets his head, to each side
  orelhaY: 0.2,
  orelhaZ: -4.2,
  arcoTopo: 13.4, // the band's top (over the curls)
  arcoZ: -4.3, // the band's plane, front to back
  inclina: -6, // the band leaning back (°)
  lado: 1, // the side of the boom (1 his left, -1 his right)
  micX: 2.9, // the mic's tip, by the corner of his mouth
  micY: -5.3,
  micZ: 7.6,
  cabeca: [7.3, 10, 9.4], // the invisible head's half-axes
  cabecaC: [0, 0.6, -4.6], // and its centre
}

export function criarFone(THREE, env, ajuste = {}) {
  const P = { ...PADRAO, ...ajuste }
  const scene = new THREE.Scene()
  scene.environment = env || null
  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1c24, 0.9))
  const key = new THREE.DirectionalLight(0xffffff, 2.2)
  key.position.set(0.3, 0.8, 1)
  scene.add(key)
  // A cool light from behind (the booth's blue strip and the stadium), for the rims on the plastic and the leather.
  const rim = new THREE.DirectionalLight(0x9fb4ff, 1.1)
  rim.position.set(-0.6, 0.5, -0.9)
  scene.add(rim)
  const rim2 = rim.clone()
  rim2.position.set(0.7, 0.3, -0.8)
  scene.add(rim2)

  // ---------- materials ----------
  const plastico = new THREE.MeshPhysicalMaterial({ color: 0x0d0e10, roughness: 0.55, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.5, envMapIntensity: 0.45 })
  const fosco = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0d, roughness: 0.8, metalness: 0, envMapIntensity: 0.4 })
  const couro = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, roughness: 0.5, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x2c2f36), envMapIntensity: 0.45 })
  const metal = new THREE.MeshStandardMaterial({ color: 0x6c717a, roughness: 0.32, metalness: 1, envMapIntensity: 0.7 })
  const borracha = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.62, metalness: 0 })
  const espuma = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 1, metalness: 0 })
  // The channel's Klein, a thin lit ring on each cup (the only colour on it).
  const anel = new THREE.MeshStandardMaterial({ color: 0x002fa7, emissive: 0x1f4dff, emissiveIntensity: 0.9, roughness: 0.4 })

  const root = new THREE.Group()
  root.matrixAutoUpdate = false
  scene.add(root)
  const fone = new THREE.Group() // the headset, in the head's frame (and its entrance's offset)
  root.add(fone)

  // ---------- the invisible head ----------
  const oclusor = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial({ colorWrite: false }))
  oclusor.scale.set(...P.cabeca)
  oclusor.position.set(...P.cabecaC)
  oclusor.renderOrder = -1
  root.add(oclusor)

  // A cheap smooth noise, for the foam's lumps (as the Santa hat's fur).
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
  function lumpy(geo, freq, amp) {
    const pos = geo.getAttribute("position")
    geo.computeVertexNormals()
    const nor = geo.getAttribute("normal")
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
      const d = (noise(x * freq, y * freq, z * freq) - 0.5) * 2 * amp
      pos.setXYZ(i, x + nor.getX(i) * d, y + nor.getY(i) * d, z + nor.getZ(i) * d)
    }
    geo.computeVertexNormals()
    return geo
  }
  // A lathe's profile (r, along the axis) turned round the x axis, so a cup faces sideways.
  const deLado = (geo) => geo.rotateZ(-Math.PI / 2)

  // ---------- a cup ----------
  // Along +x from the head: the cushion (a leather ring with a fabric middle), the shell (rounded, a lit ring near its
  // rim, a flat cap), then the fork round it and the slider up to the band.
  const OVAL = [1, 1.2, 0.96] // the cup's oval: taller than deep
  function concha(s) {
    const g = new THREE.Group()
    const ov = new THREE.Group()
    ov.scale.set(...OVAL)
    g.add(ov)
    // The cushion: a fat ring, its inside face against his head.
    const almofada = new THREE.Mesh(deLado(new THREE.LatheGeometry(
      [[2.15, 0], [2.0, 0.35], [2.05, 0.9], [2.5, 1.45], [3.3, 1.6], [4.05, 1.35], [4.4, 0.8], [4.3, 0.15], [4.1, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 48)), couro)
    ov.add(almofada)
    const tecido = new THREE.Mesh(deLado(new THREE.CircleGeometry(2.2, 32).rotateX(-Math.PI / 2)), fosco)
    tecido.position.x = 0.35
    ov.add(tecido)
    // The shell, from the cushion out, rounded at its outer edge.
    const casca = new THREE.Mesh(deLado(new THREE.LatheGeometry(
      [[0.01, 3.45], [2.6, 3.42], [3.6, 3.3], [4.15, 3.0], [4.45, 2.5], [4.55, 1.9], [4.45, 1.5], [0.01, 1.5]].map(([r, y]) => new THREE.Vector2(r, y)), 56)), plastico)
    ov.add(casca)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.75, 0.09, 8, 72).rotateY(Math.PI / 2), anel)
    ring.position.x = 3.24
    ov.add(ring)
    const tampa = new THREE.Mesh(deLado(new THREE.CylinderGeometry(2.4, 2.55, 0.25, 48)), fosco)
    tampa.position.x = 3.52
    ov.add(tampa)
    // The fork: an arc of metal round the cup, pinned at its front and back.
    const R = 4.55 * OVAL[2] + 0.45
    const RY = 4.55 * OVAL[1] + 0.5
    const arcoGarfo = new THREE.CatmullRomCurve3(
      Array.from({ length: 25 }, (_, i) => {
        const a = (Math.PI * i) / 24
        return new THREE.Vector3(2.2, 0.15 + RY * Math.sin(a), R * Math.cos(a))
      }),
    )
    g.add(new THREE.Mesh(new THREE.TubeGeometry(arcoGarfo, 60, 0.17, 10), metal))
    for (const z of [-R, R]) {
      const pino = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 20).rotateX(Math.PI / 2), plastico)
      pino.position.set(2.2, 0.15, z * 0.995)
      g.add(pino)
    }
    // The slider, up from the fork's top to where the band begins.
    const topo = 0.15 + RY
    const bloco = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 1.6), plastico)
    bloco.position.set(2.2, topo + 0.25, 0)
    g.add(bloco)
    const haste = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.4, 1.1), metal)
    haste.position.set(2.0, topo + 1.3, 0)
    g.add(haste)
    g.userData.topo = topo + 1.9
    g.scale.x = s
    return g
  }
  const cups = [1, -1].map((s) => {
    const c = concha(s)
    c.position.set(s * P.orelhaX, P.orelhaY, P.orelhaZ)
    fone.add(c)
    return c
  })

  // ---------- the band ----------
  // A squarish arch (flatter on top, nearly upright at the sides) from one slider's top to the other's, in a plane
  // leaning back a little: a black outer band with a padded leather strip under it.
  const xLado = P.orelhaX + 2.0
  const y0 = P.orelhaY + cups[0].userData.topo
  const curva = new THREE.Curve()
  curva.getPoint = (t, out = new THREE.Vector3()) => {
    const a = Math.PI * (1 - t) // from his left (+x) over the top to his right
    const c = Math.cos(a), s = Math.sin(a)
    const n = 2.8 // superellipse: squarer than a circle
    const x = xLado * Math.sign(c) * Math.abs(c) ** (2 / n)
    const y = y0 + (P.arcoTopo - y0) * Math.abs(s) ** (2 / n)
    return out.set(x, y, 0)
  }
  // Rounded rectangles in the extrusion's plane. Along a curve in one plane, three's frames put the shape's x across
  // that plane (the band's width, front to back) and its y in it, outwards from the arch: y0..y1 is the thickness.
  function retangulo(w, y0, y1, r) {
    const s = new THREE.Shape()
    s.moveTo(-w + r, y0)
    s.lineTo(w - r, y0)
    s.quadraticCurveTo(w, y0, w, y0 + r)
    s.lineTo(w, y1 - r)
    s.quadraticCurveTo(w, y1, w - r, y1)
    s.lineTo(-w + r, y1)
    s.quadraticCurveTo(-w, y1, -w, y1 - r)
    s.lineTo(-w, y0 + r)
    s.quadraticCurveTo(-w, y0, -w + r, y0)
    return s
  }
  const arco = new THREE.Group()
  arco.position.z = P.arcoZ
  arco.rotation.x = THREE.MathUtils.degToRad(P.inclina)
  const opts = (steps) => ({ steps, bevelEnabled: false, extrudePath: curva })
  arco.add(new THREE.Mesh(new THREE.ExtrudeGeometry(retangulo(1.75, -0.05, 0.75, 0.3), opts(120)), plastico))
  const pad = new THREE.Curve()
  pad.getPoint = (t, out) => curva.getPoint(0.12 + t * 0.76, out)
  arco.add(new THREE.Mesh(new THREE.ExtrudeGeometry(retangulo(1.45, -0.95, 0.0, 0.42), { steps: 90, bevelEnabled: false, extrudePath: pad }), couro))
  fone.add(arco)

  // ---------- the boom mic ----------
  // From a pivot on the cup's front, down and forwards along his cheek, to the corner of his mouth; a foam ball on its
  // tip, turned to his mouth.
  const L = P.lado
  const piv = new THREE.Vector3(L * (P.orelhaX + 3.0), P.orelhaY - 1.6, P.orelhaZ + 2.6)
  const tip = new THREE.Vector3(L * P.micX, P.micY, P.micZ)
  const haste = new THREE.CatmullRomCurve3([
    piv,
    new THREE.Vector3(L * (P.orelhaX + 2.4), P.orelhaY - 4.0, P.orelhaZ + 6.0),
    new THREE.Vector3(L * (P.micX + 3.2), P.micY - 0.4, P.micZ - 1.2),
    tip,
  ], false, "centripetal")
  fone.add(new THREE.Mesh(new THREE.TubeGeometry(haste, 80, 0.21, 10), borracha))
  const pivo = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.9, 28).rotateZ(Math.PI / 2), plastico)
  pivo.position.copy(piv).add(new THREE.Vector3(-L * 0.2, 0, 0))
  fone.add(pivo)
  const capsula = new THREE.Mesh(lumpy(new THREE.CapsuleGeometry(0.8, 1.5, 12, 24), 5.5, 0.05), espuma)
  const dir = haste.getTangent(1)
  capsula.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
  capsula.position.copy(tip).addScaledVector(dir, 0.9)
  fone.add(capsula)

  // ---------- the cable ----------
  // From under the boom's cup, hanging down in front of his shoulder and out of the box.
  const cabo = new THREE.CatmullRomCurve3([
    new THREE.Vector3(L * (P.orelhaX + 1.6), P.orelhaY - 5.4, P.orelhaZ - 0.6),
    new THREE.Vector3(L * (P.orelhaX + 1.2), P.orelhaY - 10, P.orelhaZ + 0.8),
    new THREE.Vector3(L * (P.orelhaX - 0.6), P.orelhaY - 18, P.orelhaZ + 4.5),
    new THREE.Vector3(L * (P.orelhaX - 2.0), P.orelhaY - 40, P.orelhaZ + 7),
  ])
  fone.add(new THREE.Mesh(new THREE.TubeGeometry(cabo, 60, 0.2, 8), borracha))

  fone.traverse((o) => {
    if (o.isMesh) o.renderOrder = 1
  })

  // ---------- placing it ----------
  // `cabeca`: the head's matrix (its place, turn and size) this frame. `entra` 0..1: dropping onto his head as it
  // comes on (from above, settling with a little bounce).
  const bounce = (t) => {
    const n = 7.5625, d = 2.75
    if (t < 1 / d) return n * t * t
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375
    return n * (t -= 2.625 / d) * t + 0.984375
  }
  function colocar(cabeca, entra = 1) {
    root.matrix.copy(cabeca)
    root.matrixWorldNeedsUpdate = true
    const e = Math.min(1, Math.max(0, entra))
    fone.position.y = 26 * (1 - bounce(e))
    fone.scale.setScalar(0.85 + 0.15 * Math.min(1, e * 2))
  }

  return { scene, colocar, P }
}
