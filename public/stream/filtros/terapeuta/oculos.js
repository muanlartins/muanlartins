// Freud's glasses (Luan, 2026-12-01: the therapist, realistic like the narrator's headset): small round wire rims in
// gold, a keyhole bridge, nose pads on little arms, hinges and thin temples back over his ears and down behind them.
// The lenses only add the room's reflections (additive), so his eyes and his own glasses show through them. Placed
// each frame in his head's own frame (MediaPipe's canonical face, centimetres: x to his left, y up, z towards the
// camera), so they turn, tilt and near with him; an invisible head hides the far temple when he turns.
//
// `P` holds the places, in the head's centimetres; ?oculos=<key>:<value>,… changes any of them to fit
// (filtros.html?modo=terapeuta&oculos=raio:2.4,z:5.2).

export const PADRAO = {
  x: 3.15, // each lens's centre, to each side
  y: 2.6,
  z: 5.0, // the lenses' plane, in front of his eyes
  raio: 2.3, // the rims' radius
  fio: 0.075, // the wire's radius
  ponte: 0.55, // the bridge's rise over the lenses' centres
  inclina: 8, // the lenses tilted back at the bottom (°, pantoscopic)
  orelhaX: 7.9, // where the temples pass over his ears
  orelhaY: 2.5,
  orelhaZ: -2.8,
  cabeca: [7.3, 10, 8.6], // the invisible head's half-axes (its front kept behind his cheeks: the beard grows there)
  cabecaC: [0, 0.6, -4.6], // and its centre
}

export function criarOculos(THREE, env, ajuste = {}) {
  const P = { ...PADRAO, ...ajuste }
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const scene = new THREE.Scene()
  scene.environment = env || null
  scene.add(new THREE.HemisphereLight(0xfff2e0, 0x2a1d14, 0.8))
  const key = new THREE.DirectionalLight(0xfff0dc, 2.4)
  key.position.set(-0.4, 0.8, 1)
  scene.add(key)
  // The consultório's lamp, warm, from his left and behind: the rims' bright edge.
  const lamp = new THREE.DirectionalLight(0xffc27a, 1.6)
  lamp.position.set(0.9, 0.4, -0.5)
  scene.add(lamp)

  const ouro = new THREE.MeshStandardMaterial({ color: 0xd2aa62, roughness: 0.22, metalness: 1, envMapIntensity: 1.1 })
  const silicone = new THREE.MeshPhysicalMaterial({ color: 0xe8e2d4, roughness: 0.25, transmission: 0, transparent: true, opacity: 0.55, envMapIntensity: 0.6 })
  // The lenses: nothing of their own but what they reflect (the room, the lights), added over him.
  const lente = new THREE.MeshStandardMaterial({
    color: 0x000000, roughness: 0.04, metalness: 0, envMapIntensity: 1.6,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  })

  const root = new THREE.Group()
  root.matrixAutoUpdate = false
  scene.add(root)
  const oculos = new THREE.Group() // the glasses, in the head's frame (and their entrance's offset)
  root.add(oculos)

  const oclusor = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial({ colorWrite: false }))
  oclusor.scale.set(...P.cabeca)
  oclusor.position.set(...P.cabecaC)
  oclusor.renderOrder = -1
  root.add(oclusor)

  const tubo = (pts, r, n = 64) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), n, r, 8)
  const frente = new THREE.Group() // the rims, the bridge and the pads, tilted together
  frente.position.set(0, P.y, P.z)
  frente.rotation.x = THREE.MathUtils.degToRad(P.inclina)
  oculos.add(frente)
  const R = P.raio
  for (const s of [1, -1]) {
    const aro = new THREE.Mesh(new THREE.TorusGeometry(R, P.fio, 10, 96), ouro)
    aro.position.x = s * P.x
    frente.add(aro)
    const vidro = new THREE.Mesh(new THREE.CircleGeometry(R, 64), lente)
    // a lens is a little bowed: its middle nearer
    const pos = vidro.geometry.getAttribute("position")
    for (let i = 0; i < pos.count; i++) {
      const r2 = (pos.getX(i) ** 2 + pos.getY(i) ** 2) / (R * R)
      pos.setZ(i, 0.18 * (1 - r2))
    }
    vidro.geometry.computeVertexNormals()
    vidro.position.x = s * P.x
    vidro.renderOrder = 3
    frente.add(vidro)
    // The hinge: a small block on the rim's outer side, and the temple from it.
    const lado = s * (P.x + R)
    const dob = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 0.42), ouro)
    dob.position.set(lado + s * 0.12, 0.25, -0.12)
    frente.add(dob)
    // The nose pad: a soft oval on a little arm from the rim's inner side.
    const a0 = V(s * (P.x - R * 0.92), -0.55, 0)
    const pad = V(s * (P.x - R * 1.06), -0.95, -0.45)
    frente.add(new THREE.Mesh(tubo([a0, V(s * (P.x - R * 1.1), -0.7, -0.2), pad], P.fio * 0.7, 16), ouro))
    const almofada = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), silicone)
    almofada.scale.set(0.16, 0.42, 0.28)
    almofada.position.copy(pad).add(V(-s * 0.06, -0.15, 0))
    almofada.rotation.y = s * 0.6
    frente.add(almofada)
  }
  // The keyhole bridge: from one rim's inner top over the nose to the other's.
  const ix = P.x - R * Math.cos(Math.PI / 5)
  const iy = R * Math.sin(Math.PI / 5)
  frente.add(new THREE.Mesh(tubo([V(-ix, iy, 0), V(-ix * 0.55, iy + P.ponte * 0.6, 0.12), V(0, P.ponte + iy * 0.75, 0.25), V(ix * 0.55, iy + P.ponte * 0.6, 0.12), V(ix, iy, 0)], P.fio, 40), ouro))

  // The temples, in the head's frame: from the hinges straight back past his temples, over the ears, then curling
  // down behind them, ending in a little tip.
  frente.updateMatrix()
  for (const s of [1, -1]) {
    const h = V(s * (P.x + R + 0.25), 0.25, -0.3).applyMatrix4(frente.matrix)
    const pts = [
      h,
      V(s * (P.x + R + 0.55), h.y + 0.05, h.z - 1.2),
      V(s * (P.orelhaX - 0.5), P.orelhaY + 0.15, P.orelhaZ + 3.5),
      V(s * P.orelhaX, P.orelhaY, P.orelhaZ),
      V(s * (P.orelhaX - 0.1), P.orelhaY - 0.6, P.orelhaZ - 1.6),
      V(s * (P.orelhaX - 0.35), P.orelhaY - 2.2, P.orelhaZ - 2.4),
      V(s * (P.orelhaX - 0.6), P.orelhaY - 3.4, P.orelhaZ - 2.2),
    ]
    oculos.add(new THREE.Mesh(tubo(pts, P.fio * 1.05, 90), ouro))
    const ponta = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1.2, 6, 12), silicone)
    ponta.position.copy(pts[5]).lerp(pts[6], 0.5)
    ponta.quaternion.setFromUnitVectors(V(0, 1, 0), pts[6].clone().sub(pts[5]).normalize())
    oculos.add(ponta)
  }
  oculos.traverse((o) => {
    if (o.isMesh && o.renderOrder === 0) o.renderOrder = 1
  })

  // ---------- placing them ----------
  // `cabeca`: the head's matrix this frame. `entra` 0..1: lowered from his forehead onto his nose as they come on.
  function colocar(cabeca, entra = 1) {
    root.matrix.copy(cabeca)
    root.matrixWorldNeedsUpdate = true
    const e = Math.min(1, Math.max(0, entra))
    const k = 1 - (1 - e) ** 3
    oculos.position.set(0, 5.5 * (1 - k), 1.2 * Math.sin(Math.PI * k) * (1 - k))
    oculos.rotation.x = -0.5 * (1 - k)
    oculos.visible = e > 0
  }

  return { scene, root, oculos, colocar, P }
}
