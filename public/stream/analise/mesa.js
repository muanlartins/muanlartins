// The tactics table: the replay's moment as a hologram over the glass, in RLR's own metres (Blue's goal at -z), turned
// so Blue's goal is on the left. The cars and the ball are drawn bigger than life (the pitch is 120 m long and the
// table 3); everything else is to scale. Trails, the X-ray's lines, the heat as relief, and pieces Luan moves to show
// where a car should have been, its real place left as a ghost.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { G_CENARIO, cruda } from "./cenario.js"
import { quadroEm } from "./dados.js"

const LADO = 40.96, FUNDO = 51.2, QUINA = 80.64, GOL = { m: 8.93, h: 6.43, p: 8.8 }
export const CORES = [cruda("#3f7bff"), cruda("#ff8a1f")]
const ESC_CARRO = 4.3, ESC_BOLA = 2.5
const CONTORNO = [[LADO, QUINA - LADO], [QUINA - FUNDO, FUNDO], [GOL.m, FUNDO], [GOL.m, FUNDO + GOL.p], [-GOL.m, FUNDO + GOL.p], [-GOL.m, FUNDO], [FUNDO - QUINA, FUNDO], [-LADO, QUINA - LADO]]
const VOLTA = [...CONTORNO, ...CONTORNO.map(([x, z]) => [-x, -z])]
const PADS = [[0, -42.4], [-17.92, -41.84], [17.92, -41.84], [-30.72, -40.96, 1], [30.72, -40.96, 1], [-9.4, -33.08], [9.4, -33.08], [0, -28.16], [-35.84, -24.84], [35.84, -24.84], [-17.88, -23], [17.88, -23], [-20.48, -10.36], [20.48, -10.36], [0, -10.24], [-35.84, 0, 1], [-10.24, 0]]
const TODOS_PADS = [...PADS, ...PADS.map(([x, z, g]) => [-x, -z, g])]

const VERT = `varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`

/** A ribbon of light through points, `largura` wide on screen whatever its distance (pixels at 1080p). */
export class Fita {
  constructor(n, { cor = new THREE.Color(1, 1, 1), largura = 4, tracejada = 0, some = false, frente = false } = {}) {
    this.n = n
    const g = new THREE.BufferGeometry()
    this.p = new Float32Array(n * 6)
    this.a = new Float32Array(n * 6)
    this.b = new Float32Array(n * 6)
    const l = new Float32Array(n * 2), u = new Float32Array(n * 2), idx = []
    for (let i = 0; i < n; i++) {
      l[i * 2] = -1
      l[i * 2 + 1] = 1
      u[i * 2] = u[i * 2 + 1] = i / (n - 1)
      if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    g.setIndex(idx)
    for (const [nome, v, k] of [["position", this.p, 3], ["antes", this.a, 3], ["depois", this.b, 3], ["lado", l, 1], ["u", u, 1]]) g.setAttribute(nome, new THREE.BufferAttribute(v, k))
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uCor: { value: cor.clone() }, uL: { value: largura }, uTr: { value: tracejada }, uSome: { value: some ? 1 : 0 }, uK: { value: 1 }, uT: { value: 0 } },
      transparent: true, depthWrite: false, depthTest: !frente, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 antes, depois; attribute float lado, u; uniform float uL; varying float vU, vL;
        void main(){ mat4 m = projectionMatrix * modelViewMatrix; vec4 p = m * vec4(position, 1.0), a = m * vec4(antes, 1.0), b = m * vec4(depois, 1.0);
          vec2 r = vec2(960.0, 540.0); vec2 d = (b.xy / b.w - a.xy / a.w) * r; d = length(d) < 0.001 ? vec2(1.0, 0.0) : normalize(d);
          p.xy += vec2(-d.y, d.x) * lado * uL * 0.5 / r * p.w; vU = u; vL = lado; gl_Position = p; }`,
      fragmentShader: `uniform vec3 uCor; uniform float uTr, uSome, uK, uT; varying float vU, vL;
        void main(){ float a = uK * smoothstep(1.0, 0.35, abs(vL)); a *= mix(1.0, vU * vU, uSome); if (uTr > 0.0) a *= smoothstep(0.35, 0.45, abs(fract(vU * uTr - uT) - 0.5) * 2.0); gl_FragColor = vec4(uCor * a * 1.5, a); }`,
    })
    this.obj = new THREE.Mesh(g, this.mat)
    this.obj.frustumCulled = false
    this.obj.renderOrder = 5
  }
  /** `pts`: up to n [x, y, z]; the rest stays on the last. */
  por(pts) {
    const c = pts.length
    if (!(this.obj.visible = c > 1)) return
    for (let i = 0; i < this.n; i++) {
      const q = pts[Math.min(i, c - 1)], a = pts[Math.max(0, Math.min(i, c - 1) - 1)], b = pts[Math.min(c - 1, i + 1)]
      for (let k = 0; k < 6; k++) {
        this.p[i * 6 + k] = q[k % 3]
        this.a[i * 6 + k] = a[k % 3]
        this.b[i * 6 + k] = b[k % 3]
      }
    }
    for (const n of ["position", "antes", "depois"]) this.obj.geometry.attributes[n].needsUpdate = true
  }
}

function pintarCampo() {
  const E = 18, W = 2 * (LADO + 1), H = 2 * (FUNDO + GOL.p + 1)
  const c = document.createElement("canvas")
  c.width = W * E
  c.height = H * E
  const g = c.getContext("2d")
  g.translate(c.width / 2, c.height / 2)
  g.scale(E, E)
  const traco = (pts, fecha) => {
    g.beginPath()
    pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)))
    if (fecha) g.closePath()
  }
  traco(VOLTA, true)
  g.save()
  g.clip()
  const f = g.createLinearGradient(0, -FUNDO - GOL.p, 0, FUNDO + GOL.p)
  for (const [p, k] of [[0, "#1c56ff"], [0.36, "#0d2a80"], [0.5, "#101d4c"], [0.64, "#5a2f12"], [1, "#e06a10"]]) f.addColorStop(p, k)
  g.fillStyle = f
  g.fillRect(-W, -H, 2 * W, 2 * H)
  // mown bands, faint
  for (let i = -6; i < 6; i++) if (i % 2) {
    g.fillStyle = "rgba(255,255,255,.035)"
    g.fillRect(-W, i * 10, 2 * W, 10)
  }
  g.strokeStyle = "rgba(200,216,255,.10)"
  g.lineWidth = 0.09
  for (let i = -60; i <= 60; i += 5) {
    traco([[-W, i], [W, i]])
    g.stroke()
    traco([[i, -H], [i, H]])
    g.stroke()
  }
  g.strokeStyle = "rgba(226,235,255,.85)"
  g.lineWidth = 0.42
  traco([[-LADO, 0], [LADO, 0]])
  g.stroke()
  g.beginPath()
  g.arc(0, 0, 9.4, 0, 7)
  g.stroke()
  for (const s of [-1, 1]) {
    traco([[-16.5, s * FUNDO], [-16.5, s * 39.5], [16.5, s * 39.5], [16.5, s * FUNDO]])
    g.stroke()
    traco([[-GOL.m, s * FUNDO], [GOL.m, s * FUNDO]])
    g.stroke()
  }
  g.restore()
  g.strokeStyle = "#dfe8ff"
  g.lineWidth = 0.6
  traco(VOLTA, true)
  g.stroke()
  for (const [x, z, grande] of TODOS_PADS) {
    g.beginPath()
    g.arc(x, z, grande ? 1.9 : 0.7, 0, 7)
    g.fillStyle = grande ? "#ffc14d" : "rgba(255,196,94,.8)"
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.NoColorSpace
  t.anisotropy = 8
  return { t, W, H }
}

const matCarro = (mapa, cor, fantasma) =>
  new THREE.ShaderMaterial({
    uniforms: { tM: { value: mapa }, uCor: { value: cor }, uAceso: { value: 0 }, uGas: { value: 1.1 }, uTem: { value: mapa ? 1 : 0 } },
    transparent: fantasma, depthWrite: !fantasma, blending: fantasma ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: VERT,
    fragmentShader: `uniform sampler2D tM; uniform vec3 uCor; uniform float uAceso, uTem, uGas; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n; float m = uTem > 0.5 ? dot(texture2D(tM, vUv).rgb, vec3(0.33)) : 0.5;
        float f = pow(max(1.0 - abs(dot(n, v)), 0.0), 2.0), l = 0.5 + 0.5 * n.y;
        ${fantasma ? "gl_FragColor = vec4(uCor * (f * uGas + uGas * 0.1), 1.0);" : "vec3 c = uCor * (0.22 + 1.05 * m) * (0.5 + 0.75 * l) + f * mix(uCor, vec3(1.0), 0.6) * 0.85; gl_FragColor = vec4(c * (1.0 + uAceso * 0.45), 1.0);"} }`,
  })

export async function montarMesa({ x, y, z, largura, fundo }, modelos) {
  const grupo = new THREE.Group()
  grupo.position.set(x, y, z)
  grupo.rotation.y = Math.PI / 2
  const escala = Math.min((largura - 0.12) / (2 * (FUNDO + GOL.p)), (fundo - 0.12) / (2 * LADO))
  grupo.scale.setScalar(escala)

  const { t, W, H } = pintarCampo()
  const campo = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({ uniforms: { t: { value: t }, uK: { value: 0 }, uT: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VERT,
      fragmentShader: `uniform sampler2D t; uniform float uK, uT; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vec2(vUv.x, vUv.y)); float d = abs(vUv.y - 0.5) * 2.0; float a = smoothstep(uK * 1.1, uK * 1.1 - 0.08, d); float onda = smoothstep(0.02, 0.0, abs(fract(uT * 0.13) * 1.3 - d)) * 0.25; gl_FragColor = vec4(c.rgb * c.a * a * (0.8 + onda), 1.0); }` }),
  )
  // the plane's texture runs v up toward -z
  campo.position.y = 0.2 // clear of the glass at the target's depth precision
  campo.renderOrder = 1
  grupo.add(campo)

  // the walls, a breath of light fading up; brighter at the goals
  const vs = [], us = [], ix = []
  VOLTA.concat([VOLTA[0]]).forEach(([px, pz], i) => {
    vs.push(px, 0, pz, px, 9, pz)
    us.push(pz, 0, pz, 1)
    if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
  })
  const gm = new THREE.BufferGeometry()
  gm.setAttribute("position", new THREE.Float32BufferAttribute(vs, 3))
  gm.setAttribute("uv", new THREE.Float32BufferAttribute(us, 2))
  gm.setIndex(ix)
  const muro = new THREE.Mesh(gm, new THREE.ShaderMaterial({ uniforms: { uK: campo.material.uniforms.uK }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uK; varying vec2 vUv; void main(){ vec3 c = mix(vec3(0.18, 0.42, 1.0), vec3(1.0, 0.45, 0.1), smoothstep(-22.0, 22.0, vUv.x)); float a = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 2.2) * 0.42 * smoothstep(0.6, 1.0, uK); gl_FragColor = vec4(c * a, a); }` }))
  muro.renderOrder = 2
  grupo.add(muro)
  for (const s of [-1, 1]) {
    const f = new Fita(4, { cor: CORES[s < 0 ? 0 : 1], largura: 5 })
    f.por([[-GOL.m, 0, s * FUNDO], [-GOL.m, GOL.h, s * FUNDO], [GOL.m, GOL.h, s * FUNDO], [GOL.m, 0, s * FUNDO]])
    grupo.add(f.obj)
  }

  // the pieces
  const carga = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const [octane, fennec] = await Promise.all(["octane", "fennec"].map((n) => carga.loadAsync(`${modelos}${n}.glb`).then((g) => g.scene)))
  const molde = { octane, fennec }
  const RIDE = 0.17
  function carro(corpo, cor, fantasma = false) {
    const c = molde[corpo].clone(true)
    c.updateMatrixWorld(true)
    const cx = new THREE.Box3().setFromObject(c), meio = cx.getCenter(new THREE.Vector3())
    const g = new THREE.Group()
    c.position.set(0.1388 - meio.x, -RIDE - cx.min.y, -meio.z)
    g.add(c)
    const mats = []
    c.traverse((o) => {
      if (!o.isMesh) return
      const vidro = /glass|window/i.test(o.material.name), pele = /body/i.test(o.material.name)
      const mapa = o.material.map
      if (mapa) mapa.colorSpace = THREE.NoColorSpace
      o.material = matCarro(mapa, pele ? cor : cruda(vidro ? "#101a3c" : "#8f9bc0"), fantasma)
      o.userData.cor = o.material
      if (!fantasma) o.userData.g = G_CENARIO
      mats.push(o.material)
    })
    g.scale.setScalar(ESC_CARRO)
    return { g, mats }
  }

  const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9125 * ESC_BOLA, 4), new THREE.ShaderMaterial({ vertexShader: `varying vec3 vN, vW, vP; void main(){ vP = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vN, vW, vP; void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); float f = pow(max(1.0 - max(dot(n, v), 0.0), 0.0), 2.0); vec3 a = abs(fract(vP * 1.9) - 0.5); float l = smoothstep(0.035, 0.015, min(a.x, min(a.y, a.z))); gl_FragColor = vec4(vec3(0.80, 0.85, 0.96) * (0.55 + 0.5 * n.y) * (1.0 - l * 0.55) + f * vec3(0.9, 0.95, 1.1), 1.0); }` }))
  bola.material.uniforms = {}
  bola.userData.cor = bola.material
  bola.userData.g = G_CENARIO
  grupo.add(bola)
  // a soft disc under each piece and a stem to the floor when it flies
  const disco = (cor, r) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uCor: { value: cor }, uK: { value: 1 }, uAnel: { value: 0 }, uB: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VERT,
      fragmentShader: `uniform vec3 uCor; uniform float uK, uAnel, uB; varying vec2 vUv; void main(){ vec2 q = vUv - 0.5; float r = length(q) * 2.0; float a = pow(max(1.0 - r, 0.0), 1.6) * 0.75; float an = atan(q.x, q.y) / 6.2832 + 0.5; float anel = smoothstep(0.07, 0.03, abs(r - 0.84)); a += anel * mix(0.12, 0.75, step(an, uB)) * uAnel; gl_FragColor = vec4(uCor * a * uK, a); }` }))
    m.renderOrder = 3
    grupo.add(m)
    return m
  }
  const sombraBola = disco(cruda("#ffffff"), 3)
  const hasteBola = new Fita(2, { largura: 2, tracejada: 6 })
  const rastroBola = new Fita(60, { cor: cruda("#ffffff"), largura: 5, some: true })
  grupo.add(hasteBola.obj, rastroBola.obj)

  // the heat, as relief
  const NX = 128, NZ = 104
  const gc = new THREE.PlaneGeometry(2 * FUNDO, 2 * LADO, NX - 1, NZ - 1).rotateX(-Math.PI / 2)
  const alt = new THREE.BufferAttribute(new Float32Array(NX * NZ), 1)
  gc.setAttribute("alt", alt)
  const relevo = new THREE.Mesh(gc, new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: true, side: THREE.DoubleSide,
    vertexShader: `attribute float alt; uniform float uK; varying float vA; varying vec2 vQ; void main(){ vA = alt; vQ = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, pow(alt, 1.25) * 15.0 * uK + 0.45, 0.0), 1.0); }`,
    fragmentShader: `uniform float uK; varying float vA; varying vec2 vQ; void main(){ if (abs(vQ.x) + abs(vQ.y) > ${QUINA.toFixed(2)}) discard; float a = vA;
      vec3 c = mix(vec3(0.05, 0.12, 0.45), vec3(0.10, 0.55, 0.95), smoothstep(0.03, 0.22, a)); c = mix(c, vec3(0.2, 0.9, 0.55), smoothstep(0.2, 0.42, a)); c = mix(c, vec3(1.0, 0.82, 0.2), smoothstep(0.4, 0.62, a)); c = mix(c, vec3(1.0, 0.26, 0.1), smoothstep(0.62, 0.92, a));
      float curva = smoothstep(0.10, 0.02, abs(fract(a * 9.0) - 0.5)) * 0.0 + (1.0 - smoothstep(0.0, fwidth(a * 9.0) * 1.4, abs(fract(a * 9.0) - 0.5))) * 0.35;
      gl_FragColor = vec4(c * (0.82 + 0.4 * a) + curva, smoothstep(0.02, 0.12, a) * 0.92 * uK); }` }))
  relevo.rotation.y = -Math.PI / 2 // its x is the pitch's length
  relevo.visible = false
  relevo.renderOrder = 4
  grupo.add(relevo)

  let r = null
  let pecas = []
  const v = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), mundo = new THREE.Vector3()
  const lerPos = (tr, i, k, out) => {
    const j = Math.min(i + 1, r.times.length - 1)
    const p = tr.pos
    out.set(p[i * 3] + (p[j * 3] - p[i * 3]) * k, p[i * 3 + 1] + (p[j * 3 + 1] - p[i * 3 + 1]) * k, p[i * 3 + 2] + (p[j * 3 + 2] - p[i * 3 + 2]) * k)
    return out
  }
  const estado = { liga: 0, alvoLiga: 1, calor: 0, alvoCalor: 0, rastros: 0, alvoRastros: 1, linhas: 0, alvoLinhas: 0, foco: -1 }

  function abrir(replay) {
    for (const p of pecas) grupo.remove(p.g, p.fantasma, p.disco, p.haste.obj, p.rastro.obj, p.linha.obj, p.seta.obj, p.ponta)
    r = replay
    pecas = r.cars.map((c) => {
      const cor = CORES[c.team]
      const { g, mats } = carro(c.body, cor)
      const f = carro(c.body, cor, true).g
      f.visible = false
      const p = { c, g, mats, fantasma: f, disco: disco(cor, 6.6), haste: new Fita(2, { cor, largura: 2, tracejada: 6 }), rastro: new Fita(50, { cor, largura: 7, some: true }), linha: new Fita(2, { cor: cor.clone().lerp(new THREE.Color(1, 1, 1), 0.35), largura: 3.5, tracejada: 16 }),
        seta: new Fita(24, { cor: cruda("#ffd23f"), largura: 8 }), ponta: new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.6, 20).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: cruda("#ffd23f") })), movida: null, real: new THREE.Vector3(), vivo: true }
      p.disco.material.uniforms.uAnel.value = 1
      p.ponta.visible = p.seta.obj.visible = false
      p.seta.obj.frustumCulled = false
      grupo.add(g, f, p.haste.obj, p.rastro.obj, p.linha.obj, p.seta.obj, p.ponta)
      return p
    })
  }

  /** The table at replay time `t`; `dt` since the last frame, `s` the page's clock. */
  function atualizar(t, dt, s) {
    const anda = (k, a, vel) => (estado[k] += (estado[a] - estado[k]) * Math.min(1, dt * vel))
    anda("liga", "alvoLiga", 2.2)
    anda("calor", "alvoCalor", 2.6)
    anda("rastros", "alvoRastros", 5)
    anda("linhas", "alvoLinhas", 5)
    campo.material.uniforms.uK.value = estado.liga
    campo.material.uniforms.uT.value = s
    relevo.visible = estado.calor > 0.01
    relevo.material.uniforms.uK.value = estado.calor
    if (!r) return
    const i = quadroEm(r.times, t), j = Math.min(i + 1, r.times.length - 1)
    const vao = r.times[j] - r.times[i], k = vao > 0 && vao < 0.5 ? Math.min(1, Math.max(0, (t - r.times[i]) / vao)) : 0
    const some = estado.liga > 0.7 && estado.calor < 0.5
    bola.visible = some && !!r.ball.present[i]
    lerPos(r.ball, i, k, bola.position)
    bola.position.y = Math.max(bola.position.y, 0.9125 * ESC_BOLA)
    bola.quaternion.fromArray(r.ball.quat, i * 4)
    sombraBola.visible = bola.visible
    sombraBola.position.set(bola.position.x, 0.4, bola.position.z)
    hasteBola.por(bola.visible && bola.position.y > 3 ? [[bola.position.x, 0.1, bola.position.z], bola.position.toArray()] : [])
    const passado = (tr, n, seg, alto) => {
      const pts = []
      for (let a = 0; a < n; a++) {
        const tt = t - seg * (1 - a / (n - 1))
        const h = quadroEm(r.times, tt)
        if (!tr.present[h] || t - r.times[h] > seg + 0.5) continue
        const g = Math.min(h + 1, r.times.length - 1), va = r.times[g] - r.times[h]
        if (va > 0.5) { pts.length = 0; continue }
        lerPos(tr, h, va ? Math.min(1, Math.max(0, (tt - r.times[h]) / va)) : 0, v)
        const u = pts.at(-1)
        if (u && Math.hypot(u[0] - v.x, u[2] - v.z) > 12) pts.length = 0 // put back for a kickoff
        pts.push([v.x, v.y + alto, v.z])
      }
      return pts
    }
    rastroBola.mat.uniforms.uK.value = estado.rastros
    rastroBola.por(bola.visible && estado.rastros > 0.02 ? passado(r.ball, 60, 2.2, 0.9) : [])
    pecas.forEach((p, n) => {
      const vivo = some && !!p.c.present[i]
      p.vivo = vivo
      p.g.visible = p.disco.visible = vivo
      lerPos(p.c, i, k, p.real)
      q0.fromArray(p.c.quat, i * 4)
      if (k) q0.slerp(q1.fromArray(p.c.quat, j * 4), k)
      const sobe = 0.17 * (ESC_CARRO - 1) + 0.1
      p.g.quaternion.copy(q0)
      p.g.position.copy(p.real)
      p.g.position.y += sobe
      p.fantasma.visible = vivo && !!p.movida
      if (p.movida) {
        p.fantasma.position.copy(p.g.position)
        p.fantasma.quaternion.copy(q0)
        p.g.position.set(p.movida.x, 0.17 + sobe, p.movida.z)
        // facing the ball, as someone in place would
        p.g.rotation.set(0, Math.atan2(-(bola.position.z - p.movida.z), bola.position.x - p.movida.x), 0)
        const a = p.fantasma.position, b = p.g.position, pts = []
        const L = Math.hypot(b.x - a.x, b.z - a.z)
        for (let e = 0; e < 24; e++) {
          const u = (e / 23) * Math.max(0, 1 - 4 / Math.max(L, 5))
          pts.push([a.x + (b.x - a.x) * u, 0.8 + Math.sin(u * Math.PI) * Math.min(7, L * 0.22), a.z + (b.z - a.z) * u])
        }
        p.seta.por(L > 6 ? pts : [])
        p.ponta.visible = L > 6
        if (L > 6) {
          p.ponta.position.fromArray(pts[23])
          p.ponta.lookAt(grupo.localToWorld(v.set(...pts[23]).add(mundo.set(...pts[23]).sub(new THREE.Vector3(...pts[22])))))
        }
      } else {
        p.seta.obj.visible = false
        p.ponta.visible = false
      }
      p.disco.position.set(p.g.position.x, 0.4, p.g.position.z)
      p.disco.material.uniforms.uB.value = p.c.boost[i] / 100
      const aceso = estado.foco < 0 ? 0 : n === estado.foco ? 1 : -0.5
      for (const m of p.mats) m.uniforms.uAceso.value = aceso
      p.haste.por(vivo && p.real.y > 1.5 && !p.movida ? [[p.real.x, 0.1, p.real.z], p.g.position.toArray()] : [])
      p.rastro.mat.uniforms.uK.value = estado.rastros * (estado.foco < 0 || n === estado.foco ? 1 : 0.4)
      p.rastro.por(vivo && estado.rastros > 0.02 ? passado(p.c, 50, 1.8, 0.5) : [])
      p.linha.mat.uniforms.uK.value = estado.linhas * (estado.foco < 0 || n === estado.foco ? 1 : 0.45)
      p.linha.mat.uniforms.uT.value = -s * 0.6
      p.linha.por(vivo && bola.visible && estado.linhas > 0.02 ? [[p.g.position.x, 0.9, p.g.position.z], [bola.position.x, Math.max(0.9, bola.position.y), bola.position.z]] : [])
    })
  }

  const raio = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  return {
    grupo, estado, abrir, atualizar, bola,
    get pecas() {
      return pecas
    },
    /** A player's heat (dados.js's calor), up as relief. */
    porCalor({ nx, nz, g }) {
      if (nx !== NX || nz !== NZ) return
      for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) alt.setX(z * nx + x, g[z * nx + x])
      alt.needsUpdate = true
    },
    /** A piece moved to (x, z) of the pitch, or put back (null). */
    mover(n, alvo) {
      if (pecas[n]) pecas[n].movida = alvo ? { x: THREE.MathUtils.clamp(alvo.x, -LADO + 2, LADO - 2), z: THREE.MathUtils.clamp(alvo.z, -FUNDO + 1, FUNDO - 1) } : null
    },
    /** The piece under the pointer ({ x, y } in clip space), or -1. */
    pegar(p, camera) {
      raio.setFromCamera(p, camera)
      let melhor = -1, perto = 0.13
      pecas.forEach((c, n) => {
        if (!c.vivo) return
        const d = raio.ray.distanceToPoint(c.g.getWorldPosition(v))
        if (d < perto) { perto = d; melhor = n }
      })
      return melhor
    },
    /** Where the pointer meets the pitch, in its metres. */
    noCampo(p, camera) {
      raio.setFromCamera(p, camera)
      plano.constant = -grupo.position.y
      return raio.ray.intersectPlane(plano, v) ? grupo.worldToLocal(v.clone()) : null
    },
    /** The ball on the pitch, [x, z] in metres, or null. */
    bola,
    ondeBola: () => (r && bola.visible ? [Math.round(bola.position.x * 10) / 10, Math.round(bola.position.z * 10) / 10] : null),
    raioX() {
      const { g, mats } = carro("octane", cruda("#bfe0ff"), true)
      for (const m of mats) { m.uniforms.uGas.value = 0.34; m.side = THREE.DoubleSide }
      return g
    },
  }
}
