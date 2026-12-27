// Freud's cigar (Luan, 2026-12-04, with the collar and waistcoat, so the therapist reads as Freud and not a judge):
// held in the corner of his mouth (his left), out and a little down, the lit end glowing and a thin wisp of smoke
// rising from it. Hangs on the face point the beard places each frame (barba.js's `ponto`, his lips' corner), so it
// moves with his mouth as he talks; turned with his head. In centimetres of MediaPipe's canonical face (x to his left,
// y up, z towards the camera), as the glasses; the beard's invisible face hides the end inside his lips.

const CANTO = 291 // his lips' left corner
const MEIO = [13, 14] // their middle, inside
export const PADRAO = {
  comp: 11.5, // its length (cm)
  raio: 0.85,
  dentro: 1.1, // how much of it is in his mouth
  dir: [0.62, -0.3, 0.72], // its way out, in his head's frame
  fumaca: 1, // the smoke's amount ×
}

export function criarCharuto(THREE, ajuste = {}) {
  const P = { ...PADRAO, ...ajuste }
  const grupo = new THREE.Group()
  const corpo = new THREE.Group() // along +z, from the mouth's end
  grupo.add(corpo)

  // ---------- the cigar ----------
  // The wrapper leaf: brown, its veins slanting round it, a seam spiralling along.
  const cv = document.createElement("canvas")
  cv.width = 256
  cv.height = 512
  const g = cv.getContext("2d")
  g.fillStyle = "#6a4128"
  g.fillRect(0, 0, 256, 512)
  for (let i = 0; i < 4000; i++) {
    const v = Math.random()
    g.fillStyle = `rgba(${v < 0.5 ? "40,22,12" : "140,95,60"},${0.05 + Math.random() * 0.08})`
    g.fillRect(Math.random() * 256, Math.random() * 512, 2 + Math.random() * 6, 1 + Math.random() * 3)
  }
  g.strokeStyle = "rgba(35,20,10,0.35)"
  for (let i = 0; i < 26; i++) {
    g.lineWidth = 0.6 + Math.random()
    const y = Math.random() * 512
    g.beginPath()
    g.moveTo(0, y)
    g.bezierCurveTo(80, y + 20, 170, y - 10, 256, y + 30 + Math.random() * 20)
    g.stroke()
  }
  g.strokeStyle = "rgba(30,16,8,0.6)"
  g.lineWidth = 1.5
  for (let k = -2; k < 6; k++) {
    g.beginPath()
    g.moveTo(0, k * 110)
    g.lineTo(256, k * 110 + 110)
    g.stroke()
  }
  const folha = new THREE.CanvasTexture(cv)
  folha.colorSpace = THREE.SRGBColorSpace
  folha.wrapS = folha.wrapT = THREE.RepeatWrapping
  folha.repeat.set(1, 2)

  // Its profile along z: a rounded head in his mouth, a slight swell, the cut end where it burns.
  const L = P.comp, r = P.raio
  const cinzaL = 0.7 // the ash
  const pts = []
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2)
    pts.push(new THREE.Vector2(r * 0.92 * Math.sin(a), 0.7 * (1 - Math.cos(a))))
  }
  for (let i = 1; i <= 10; i++) {
    const t = i / 10
    pts.push(new THREE.Vector2(r * (0.92 + 0.08 * Math.sin(t * Math.PI * 0.8)), 0.7 + t * (L - cinzaL - 0.7)))
  }
  const torcer = (geo) => {
    // LatheGeometry turns round y; the cigar goes along z.
    geo.rotateX(Math.PI / 2)
    return geo
  }
  const tabaco = new THREE.MeshStandardMaterial({ map: folha, roughness: 0.62, metalness: 0, envMapIntensity: 0.5, side: THREE.DoubleSide })
  corpo.add(new THREE.Mesh(torcer(new THREE.LatheGeometry(pts, 28)), tabaco))
  // The band: red and gold, near the mouth.
  const anel = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 1.005, r * 1.005, 1.1, 28, 1, true).rotateX(Math.PI / 2).translate(0, 0, 2.9),
    new THREE.MeshStandardMaterial({ color: 0x8a1420, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }),
  )
  const friso = (z) =>
    new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.01, 0.05, 6, 28).translate(0, 0, z),
      new THREE.MeshStandardMaterial({ color: 0xd8b060, roughness: 0.25, metalness: 1 }),
    )
  corpo.add(anel, friso(2.37), friso(3.43))
  // The ash: grey, a little rough, a touch narrower; the ember a glowing ring round its end.
  const cinzaPts = []
  for (let i = 0; i <= 6; i++) {
    const t = i / 6
    cinzaPts.push(new THREE.Vector2(r * (0.96 - 0.06 * t) * (1 + 0.03 * Math.sin(i * 2.3)), L - cinzaL + t * cinzaL))
  }
  cinzaPts.push(new THREE.Vector2(0, L))
  const cinza = new THREE.Mesh(torcer(new THREE.LatheGeometry(cinzaPts, 20)), new THREE.MeshStandardMaterial({ color: 0x8d8984, roughness: 0.95, side: THREE.DoubleSide }))
  corpo.add(cinza)
  const brasaMat = new THREE.MeshBasicMaterial({ color: 0xff5a14, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
  const brasa = new THREE.Mesh(new THREE.TorusGeometry(r * 0.93, 0.13, 8, 28).translate(0, 0, L - cinzaL), brasaMat)
  corpo.add(brasa)
  for (const o of corpo.children) o.renderOrder = 0

  // ---------- the smoke ----------
  // Soft puffs from the lit end, rising, swelling and fading: a wisp. Points with their own size and age.
  const NP = 90
  const pos = new Float32Array(NP * 3)
  const par = new Float32Array(NP * 2) // age 0..1 (≥1: dead), seed
  const vida = new Float32Array(NP)
  const vel = Array.from({ length: NP }, () => new THREE.Vector3())
  for (let i = 0; i < NP; i++) par[i * 2] = 2
  const fGeo = new THREE.BufferGeometry()
  fGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3))
  fGeo.setAttribute("aPar", new THREE.BufferAttribute(par, 2))
  const fU = { uPx: { value: 500 }, uEscala: { value: 1 }, uAlfa: { value: 1 } }
  const fumaca = new THREE.Points(
    fGeo,
    new THREE.ShaderMaterial({
      uniforms: fU,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec2 aPar;
        uniform float uPx, uEscala;
        varying vec2 vPar;
        void main() {
          vPar = aPar;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float t = aPar.x;
          float cm = (0.5 + 3.2 * sqrt(t)) * uEscala;
          gl_PointSize = t >= 1.0 ? 0.0 : cm * uPx * projectionMatrix[1][1] / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uAlfa;
        varying vec2 vPar;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          float t = vPar.x;
          if (t >= 1.0) discard;
          vec2 q = gl_PointCoord - 0.5;
          float r = length(q) * 2.0;
          float nn = n(q * 5.0 + vPar.y * 17.0) * 0.6 + n(q * 11.0 - vPar.y * 9.0) * 0.4;
          float a = (1.0 - smoothstep(0.2, 1.0, r + 0.35 * (nn - 0.5))) * smoothstep(0.0, 0.08, t) * (1.0 - t) * (1.0 - t);
          a *= 0.22 * uAlfa;
          // Blue-grey where it's thin and fresh, warmer as it spreads into the lamp's light.
          vec3 c = mix(vec3(0.72, 0.76, 0.84), vec3(0.86, 0.82, 0.76), t);
          gl_FragColor = vec4(c, a);
        }`,
    }),
  )
  fumaca.frustumCulled = false
  fumaca.renderOrder = 3
  let fonte = 0 // the next puff's slot
  let falta = 0 // time till the next puff

  // ---------- placing it ----------
  const quat = new THREE.Quaternion(), posH = new THREE.Vector3(), esc = new THREE.Vector3()
  const canto = new THREE.Vector3(), meio = new THREE.Vector3(), b = new THREE.Vector3()
  const dir = new THREE.Vector3(...P.dir).normalize()
  const olhar = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir)
  const ponta = new THREE.Vector3()
  const cima = new THREE.Vector3(0, 1, 0)
  let brilho = 0
  /**
   * `ponto(i)` a face point in the 3D camera (barba.js's), `cabeca` the head's matrix, `amt` 0..1 as it comes on
   * (out of his mouth), `now` ms and `dt` s for the ember and the smoke, `pxAltura` the box's height in pixels.
   */
  function colocar(ponto, cabeca, amt, now, dt, pxAltura) {
    const ok = !!(ponto && cabeca && amt > 0)
    grupo.visible = ok
    fumaca.visible = ok || par.some((v, i) => i % 2 === 0 && v < 1)
    if (ok) {
      cabeca.decompose(posH, quat, esc)
      const s = (esc.x + esc.y + esc.z) / 3
      ponto(CANTO, canto)
      ponto(MEIO[0], meio).add(ponto(MEIO[1], b)).multiplyScalar(0.5)
      // Between the corner and the middle, a little in, and its own length back into his mouth.
      grupo.position.copy(canto).lerp(meio, 0.18)
      grupo.quaternion.copy(quat).multiply(olhar)
      grupo.scale.setScalar(s)
      corpo.position.set(0, 0, -P.dentro)
      corpo.scale.set(1, 1, Math.max(0.05, amt))
      grupo.updateMatrixWorld(true)
      ponta.set(0, 0, L * amt - P.dentro).applyMatrix4(grupo.matrixWorld)
      // The ember breathes: slow, uneven.
      const t = now / 1000
      brilho = 0.55 + 0.25 * Math.sin(t * 1.3) + 0.2 * Math.sin(t * 3.7 + 1) * Math.sin(t * 0.7)
      brasaMat.opacity = Math.min(1, brilho) * amt
      fU.uEscala.value = s
    }
    fU.uPx.value = pxAltura / 2
    fU.uAlfa.value = P.fumaca
    // The puffs: a new one every ~45 ms from the ember while it's lit; all of them rise and drift.
    if (ok && amt > 0.9) {
      falta -= dt
      while (falta <= 0) {
        falta += 0.045 * (0.7 + 0.6 * Math.random())
        const i = fonte
        fonte = (fonte + 1) % NP
        pos.set([ponta.x, ponta.y, ponta.z], i * 3)
        par[i * 2] = 0
        par[i * 2 + 1] = Math.random()
        vida[i] = 2.6 + Math.random() * 1.4
        const s = fU.uEscala.value
        vel[i].set((Math.random() - 0.5) * 0.6, 2.2 + Math.random() * 1.2, (Math.random() - 0.5) * 0.6).multiplyScalar(s)
      }
    }
    const t = now / 1000
    for (let i = 0; i < NP; i++) {
      if (par[i * 2] >= 1) continue
      par[i * 2] += dt / vida[i]
      const k = par[i * 2 + 1] * 6.28
      // A lazy curl: sideways swings that grow as it rises.
      b.set(Math.sin(t * 0.9 + k) * 1.4, 0, Math.cos(t * 0.7 + k * 1.3) * 0.8).multiplyScalar(par[i * 2] * fU.uEscala.value)
      vel[i].addScaledVector(b, dt).addScaledVector(cima, 0.4 * dt * fU.uEscala.value)
      vel[i].multiplyScalar(1 - 0.25 * dt)
      pos[i * 3] += vel[i].x * dt
      pos[i * 3 + 1] += vel[i].y * dt
      pos[i * 3 + 2] += vel[i].z * dt
    }
    fGeo.attributes.position.needsUpdate = true
    fGeo.attributes.aPar.needsUpdate = true
  }
  return { grupo, fumaca, colocar, P }
}
