// The Professor's half-moon reading glasses (2026-12-06): gold wire rims in the shape of a lens's lower half, low
// on his nose, under his own round glasses, so he can look over them at the class. Built like Freud's
// (../terapeuta/oculos.js): placed each frame in his head's own frame (MediaPipe's canonical face, centimetres: x to
// his left, y up, z towards the camera), an invisible head hiding the far temple when he turns; the lenses only add
// reflections, so his face shows through them.
//
// `P` holds the places, in the head's centimetres; ?oculos=<key>:<value>,… changes any of them to fit
// (filtros.html?modo=professor&oculos=y:-0.2,z:7).

export const PADRAO = {
  x: 2.75, // each lens's centre, to each side
  y: 0.8, // the lenses' flat top, just below his own glasses
  z: 6.2, // the lenses' plane, out on his nose
  largo: 1.95, // a lens's half width
  fundo: 1.2, // how far its curve goes down
  fio: 0.075, // the wire's radius
  inclina: 14, // tilted back at the bottom (°)
  orelhaX: 7.9, // where the temples pass over his ears
  orelhaY: 2.5,
  orelhaZ: -2.8,
  cabeca: [7.3, 10, 8.6], // the invisible head's half-axes
  cabecaC: [0, 0.6, -4.6],
}

export function criarOculos(THREE, env, ajuste = {}) {
  const P = { ...PADRAO, ...ajuste }
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const scene = new THREE.Scene()
  scene.environment = env || null
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x2a2018, 0.9))
  const key = new THREE.DirectionalLight(0xffffff, 2.4)
  key.position.set(-0.4, 0.8, 1)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xdfe8ff, 1.2)
  fill.position.set(0.9, 0.3, -0.4)
  scene.add(fill)

  const ouro = new THREE.MeshStandardMaterial({ color: 0xc9a25a, roughness: 0.25, metalness: 1, envMapIntensity: 1.1 })
  const silicone = new THREE.MeshPhysicalMaterial({ color: 0xe8e2d4, roughness: 0.25, transparent: true, opacity: 0.55, envMapIntensity: 0.6 })
  const lente = new THREE.MeshStandardMaterial({
    color: 0x000000, roughness: 0.04, metalness: 0, envMapIntensity: 1.6,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  })

  const root = new THREE.Group()
  root.matrixAutoUpdate = false
  scene.add(root)
  const oculos = new THREE.Group()
  root.add(oculos)

  const oclusor = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial({ colorWrite: false }))
  oclusor.scale.set(...P.cabeca)
  oclusor.position.set(...P.cabecaC)
  oclusor.renderOrder = -1
  root.add(oclusor)

  const tubo = (pts, r, n = 64, fechado = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, fechado, "centripetal"), n, r, 8, fechado)
  const frente = new THREE.Group()
  frente.position.set(0, P.y, P.z)
  frente.rotation.x = THREE.MathUtils.degToRad(P.inclina)
  oculos.add(frente)

  // A half-moon: a gently curved top edge and a deep half ellipse under it, x from -largo to largo.
  function contorno(n = 48) {
    const pts = []
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (Math.PI * i) / n // the bottom curve, left to right
      pts.push([Math.cos(a) * P.largo, Math.sin(a) * P.fundo])
    }
    for (let i = n / 2 - 1; i > 0; i--) {
      const x = -P.largo + (2 * P.largo * i) / (n / 2)
      pts.push([x, 0.12 * (1 - (x / P.largo) ** 2)]) // the top, rising a hair in the middle
    }
    return pts
  }
  const C = contorno()
  for (const s of [1, -1]) {
    const cx = s * P.x
    const aro = new THREE.Mesh(tubo(C.map(([x, y]) => V(cx + x, y, 0)), P.fio, 120, true), ouro)
    frente.add(aro)
    const forma = new THREE.Shape(C.map(([x, y]) => new THREE.Vector2(x, y)))
    const vidro = new THREE.Mesh(new THREE.ShapeGeometry(forma, 24), lente)
    const pos = vidro.geometry.getAttribute("position")
    for (let i = 0; i < pos.count; i++) {
      const r2 = (pos.getX(i) / P.largo) ** 2 + (pos.getY(i) / P.fundo) ** 2
      pos.setZ(i, 0.15 * (1 - Math.min(1, r2)))
    }
    vidro.geometry.computeVertexNormals()
    vidro.position.x = cx
    vidro.renderOrder = 3
    frente.add(vidro)
    // The hinge on the top outer corner.
    const lado = s * (P.x + P.largo)
    const dob = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.4), ouro)
    dob.position.set(lado + s * 0.1, 0.02, -0.12)
    frente.add(dob)
    // The nose pad on a little arm from the inner top corner, resting on the nose's side.
    const a0 = V(s * (P.x - P.largo * 0.96), -0.1, 0)
    const pad = V(s * (P.x - P.largo * 1.08), -0.6, -0.5)
    frente.add(new THREE.Mesh(tubo([a0, V(s * (P.x - P.largo * 1.12), -0.3, -0.25), pad], P.fio * 0.7, 16), ouro))
    const almofada = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), silicone)
    almofada.scale.set(0.15, 0.38, 0.26)
    almofada.position.copy(pad).add(V(-s * 0.05, -0.12, 0))
    almofada.rotation.y = s * 0.6
    frente.add(almofada)
  }
  // The bridge: a low arch between the lenses' inner top corners, over the nose.
  const ix = P.x - P.largo
  frente.add(new THREE.Mesh(tubo([V(-ix, 0.05, 0), V(-ix * 0.45, 0.45, 0.12), V(0, 0.6, 0.2), V(ix * 0.45, 0.45, 0.12), V(ix, 0.05, 0)], P.fio, 32), ouro))

  // The temples: from the hinges back and up past his temples to his ears (over his own glasses' arms), then down
  // behind them.
  frente.updateMatrix()
  for (const s of [1, -1]) {
    const h = V(s * (P.x + P.largo + 0.22), 0.02, -0.3).applyMatrix4(frente.matrix)
    const pts = [
      h,
      V(s * (P.x + P.largo + 0.55), h.y + 0.15, h.z - 2.4),
      V(s * (P.orelhaX - 0.4), P.orelhaY - 0.5, P.orelhaZ + 3.2),
      V(s * P.orelhaX, P.orelhaY, P.orelhaZ),
      V(s * (P.orelhaX - 0.1), P.orelhaY - 0.6, P.orelhaZ - 1.6),
      V(s * (P.orelhaX - 0.35), P.orelhaY - 2.2, P.orelhaZ - 2.4),
      V(s * (P.orelhaX - 0.6), P.orelhaY - 3.4, P.orelhaZ - 2.2),
    ]
    oculos.add(new THREE.Mesh(tubo(pts, P.fio * 0.85, 90), ouro))
    const ponta = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1.2, 6, 12), silicone)
    ponta.position.copy(pts[5]).lerp(pts[6], 0.5)
    ponta.quaternion.setFromUnitVectors(V(0, 1, 0), pts[6].clone().sub(pts[5]).normalize())
    oculos.add(ponta)
  }
  oculos.traverse((o) => {
    if (o.isMesh && o.renderOrder === 0) o.renderOrder = 1
  })

  // `cabeca`: the head's matrix this frame. `entra` 0..1: lowered from his forehead onto his nose as they come on.
  // `escorrega` 0..1: slid down the nose (the dock's "Ajeitar os óculos" lets them slip, then pushes them back).
  function colocar(cabeca, entra = 1, escorrega = 0) {
    root.matrix.copy(cabeca)
    root.matrixWorldNeedsUpdate = true
    const e = Math.min(1, Math.max(0, entra))
    const k = 1 - (1 - e) ** 3
    oculos.position.set(0, 7.5 * (1 - k) - 0.7 * escorrega, 1.2 * Math.sin(Math.PI * k) * (1 - k) + 0.35 * escorrega)
    oculos.rotation.x = -0.5 * (1 - k) + 0.08 * escorrega
    oculos.visible = e > 0
  }

  return { scene, root, oculos, colocar, P }
}
