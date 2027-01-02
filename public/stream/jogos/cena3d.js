// What every 3D scene of the live's games stands on (jogos.html): one renderer, the baked set, people who walk, jump
// and fall by the kit's own clips, a camera with an operator, tweens that die with their phase, confetti and puffs.
//
//   const c = criarCena3d({ canvas, api })
//   await c.cenario("quiz")            { fixos, soltos: { nome: Mesh }, marcas } (scripts/jogos/blender/)
//   const p = await c.pessoa(login)    an actor (Ator, below), standing at 0,0,0 with em_pe
//   c.corte(olho, alvo, fov) · c.desliza(olho, alvo, fov, seg) · c.treme(forca)
//   c.anima(seg, fn(k), { suave, atraso }) → Promise · c.espera(seg) · c.fase() ends every one of the phase before
//   c.aCada((dt, t) => …)
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { criarVivo } from "../torcedor3d/vivo.js"
import { quemE } from "../destaque/quem.js"

export const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const sorte = (a, b) => a + Math.random() * (b - a)
export const um = (l) => l[Math.floor(Math.random() * l.length)]
export const CURVA = {
  linear: (k) => k,
  suave: (k) => k * k * (3 - 2 * k),
  sai: (k) => 1 - (1 - k) ** 3,
  entra: (k) => k ** 3,
  mola: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
  quica: (k) => {
    const n = 7.5625
    if (k < 1 / 2.75) return n * k * k
    if (k < 2 / 2.75) return n * (k -= 1.5 / 2.75) * k + 0.75
    if (k < 2.5 / 2.75) return n * (k -= 2.25 / 2.75) * k + 0.9375
    return n * (k -= 2.625 / 2.75) * k + 0.984375
  },
}
const angulo = (d) => Math.atan2(Math.sin(d), Math.cos(d))

/** Somebody on the set. `pos` is where their feet are; the clips' own hips are put over it. */
class Ator {
  constructor(login, boneco) {
    Object.assign(this, { login, boneco, pos: new THREE.Vector3(), giro: 0, quadril: 0.45, altura: 1, t: 0, vel: 1, clipe: "em_pe", uma: false, depois: null, chao: 0, solto: false, cabeca: 0, alvo: null, luz: 1, luzVista: -1, estado: "" })
    this.raiz = boneco.raiz
  }
  medir() {
    const b = this.boneco
    b.acao("em_pe", { transicao: 0 })
    b.atualizar(0)
    b.raiz.updateMatrixWorld(true)
    const cx = new THREE.Box3().setFromObject(b.raiz, true)
    this.quadril = b.raiz.getWorldPosition(new THREE.Vector3()).y - cx.min.y
    this.altura = cx.max.y - cx.min.y
    this.fatores = []
    this.cascas = []
    const vistos = new Set()
    b.raiz.traverse((o) => {
      if (o.isBone && /^J_Bip_[LR]_Hand$/.test(o.name)) this[o.name === "J_Bip_L_Hand" ? "maoE" : "maoD"] = o
      if (o.isBone && o.name === "J_Bip_C_Head") this.cranio = o
      if (!o.isMesh) return
      if (o.material.side === THREE.BackSide && o.renderOrder === -1) this.cascas.push(o)
      for (const m of [o.material].flat())
        if (m?.uniforms?.uFator && !vistos.has(m)) {
          vistos.add(m)
          this.fatores.push([m.uniforms.uFator, m.uniforms.uFator.value.clone()])
        }
    })
  }
  /** A big head standing on the floor (a headstand, a fall) would go through it: the body rises by what's under. */
  subir() {
    const p = this.cranio.getWorldPosition(new THREE.Vector3())
    const meio = this.cranio.localToWorld(new THREE.Vector3(0, 1, 0)).sub(p).normalize().multiplyScalar(this.raioCabeca).add(p)
    const falta = this.pos.y + this.raioCabeca - meio.y
    if (falta > 0) this.raiz.position.y += falta
  }
  /** The clip `nome`; `uma`: once, then `depois` (a clip, a function, or nothing: it holds its last pose). */
  tocar(nome, { vel = 1, uma = false, depois = null, transicao = 0.25, de = 0, exp = null } = {}) {
    if (!this.boneco.tem(nome)) nome = "em_pe"
    this.boneco.acao(nome, { transicao, denovo: uma })
    Object.assign(this, { clipe: nome, vel, uma, depois, t: de })
    if (exp) this.boneco.emocao(exp)
    return this.boneco.duracao(nome) / vel
  }
  /** From the bone (the neck's top) to the skull's middle, which is about its radius too. */
  get raioCabeca() {
    return this.altura * 0.17
  }
  cara(exp) {
    this.boneco.emocao(exp)
    return this
  }
  /** What the head follows (a Vector3 or null). */
  olha(v) {
    this.alvo = v
    return this
  }
  atualizar(dt, t) {
    const b = this.boneco
    this.t += dt * this.vel
    const dur = b.duracao(this.clipe) || 1
    let quando = this.t
    if (this.uma && this.t >= dur - 0.02) {
      quando = dur - 0.02
      const d = this.depois
      this.depois = null
      if (typeof d === "string") return this.tocar(d), this.atualizar(0, t)
      d?.()
    } else if (!this.uma) quando = this.t % dur
    this.chao += ((this.solto ? 0 : b.chao(this.clipe)) - this.chao) * (dt ? 1 - Math.exp(-dt * 10) : 1)
    this.raiz.position.set(this.pos.x, this.pos.y + this.quadril - this.chao, this.pos.z)
    this.raiz.rotation.y = this.giro
    let quer = 0
    if (this.alvo) quer = limitar(angulo(Math.atan2(this.alvo.x - this.pos.x, this.alvo.z - this.pos.z) - this.giro), -1.1, 1.1)
    this.cabeca += (quer - this.cabeca) * (1 - Math.exp(-dt * 5))
    b.olhar(this.cabeca, 0)
    this.antes?.(dt, t)
    b.atualizar(quando)
    this.ossos?.(dt, t)
    if (this.rente && this.cranio) {
      this.raiz.updateMatrixWorld(true)
      this.subir()
    }
    if (Math.abs(this.luz - this.luzVista) > 0.01) {
      this.luzVista = this.luz
      for (const [u, de] of this.fatores) u.value.copy(de).multiplyScalar(this.luz)
    }
  }
}

export function criarCena3d({ canvas, api, escala = 1, chapeu = null, contorno = 0.0065, w = 1920, h = 1080 }) {
  const render = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: "high-performance" })
  render.setPixelRatio(1)
  render.setSize(w, h, false)
  render.shadowMap.enabled = true
  render.shadowMap.type = THREE.PCFSoftShadowMap
  const cena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, w / h, 0.05, 120)
  const relogio = { t: 0, ritmo: 1 }
  const gente = new Map()
  const passos = new Set()

  // ---------- the set ----------
  let set = null
  async function cenario(nome) {
    const base = new URL(`./cenas/${nome}/`, import.meta.url).href
    const [glb, marcas] = await Promise.all([new GLTFLoader().loadAsync(`${base}cena.glb`), fetch(`${base}marcas.json`).then((r) => r.json())])
    const grupo = new THREE.Group()
    const aniso = Math.min(8, render.capabilities.getMaxAnisotropy())
    const mats = new Map()
    const soltos = {}
    const fixos = {}
    glb.scene.updateMatrixWorld(true)
    const malhas = []
    glb.scene.traverse((o) => o.isMesh && malhas.push(o))
    for (const o of malhas) {
      const m = o.material
      if (!mats.has(m.name)) {
        if (m.map) m.map.anisotropy = aniso
        mats.set(m.name, new THREE.MeshBasicMaterial({ name: m.name, map: m.map ?? null, vertexColors: !m.map }))
      }
      o.material = mats.get(m.name)
      if (o.userData.solto) {
        soltos[o.name] = o
        o.position.set(o.userData.px, o.userData.py, o.userData.pz)
        o.removeFromParent()
      } else {
        fixos[o.name] = o
        grupo.add(o)
        o.matrixAutoUpdate = false
        o.updateMatrix()
      }
    }
    cena.add(grupo)
    // the bake holds the set's light; this one only lets people's shadows fall on it
    set = { grupo, soltos, fixos, mats, marcas, de: (n) => marcas.filter((m) => m.nome === n) }
    return set
  }
  /** A floor that shows only the shadows of who's on it. */
  function sombras({ w: lw, d, x = 0, y = 0, z = 0, forca = 0.35, luz = [1.5, 7, 4], alcance = 7 }) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(lw, d).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: "#020a30", opacity: forca }))
    p.position.set(x, y + 0.006, z)
    p.receiveShadow = true
    cena.add(p)
    if (!cena.userData.sol) {
      const s = new THREE.DirectionalLight("#ffffff", 1)
      s.castShadow = true
      s.shadow.mapSize.set(2048, 2048)
      Object.assign(s.shadow.camera, { left: -alcance, right: alcance, top: alcance, bottom: -alcance, near: 0.5, far: 30 })
      s.shadow.bias = -0.0006
      s.shadow.radius = 5
      s.position.set(...luz)
      cena.add(s, s.target)
      cena.userData.sol = s
    }
    return p
  }

  // ---------- the people ----------
  const looks = new Map()
  let figurino = null
  /** What everyone built from here on wears over their own look: async (character's ref) → another ref. */
  const vestir = (fn) => (figurino = fn)
  function pessoa(login) {
    if (gente.has(login)) return gente.get(login)
    const promessa = (async () => {
      if (!looks.has(login)) looks.set(login, await quemE(login, api ? { api } : {}))
      const q = looks.get(login)
      const b = criarVivo(figurino ? await figurino(q.personagem, login) : q.personagem, { escala, cor: q.cor, chapeu: q.chapeu ?? chapeu, contorno: contorno * escala })
      if (!(await b.pronto)) return null
      const a = new Ator(login, b)
      a.medir()
      a.t = sorte(0, 3)
      if (gente.get(login) !== promessa) return b.descartar(), null // sent away (and maybe called back) while it was built
      a.raiz.visible = false
      cena.add(a.raiz)
      a.entrou = true
      promessa.ator = a
      return a
    })().catch((e) => (console.warn("Jogos: sem personagem de", login, e), null))
    gente.set(login, promessa)
    return promessa
  }
  const atores = () => [...gente.values()].map((p) => p.ator).filter(Boolean)
  function sair(login) {
    const a = gente.get(login)?.ator
    gente.delete(login)
    a?.boneco.descartar()
  }

  // ---------- time ----------
  let turno = 0
  const vivos = new Set()
  /** A new phase: the tweens and waits of the last one stop where they are (those with `fica` go on). */
  function fase() {
    turno++
    for (const v of vivos) if (!v.fica) vivos.delete(v)
  }
  function anima(dur, fn, { suave = "suave", atraso = 0, fica = false } = {}) {
    return new Promise((ok) => vivos.add({ t: -atraso, dur: Math.max(dur, 1e-4), fn, curva: typeof suave === "function" ? suave : CURVA[suave], ok, fica, comecou: false }))
  }
  const espera = (seg, o) => anima(seg, () => {}, o)

  // ---------- the camera ----------
  const cam = { olho: new THREE.Vector3(0, 2, 8), alvo: new THREE.Vector3(0, 1, 0), fov: 30, treme: 0, mao: 1 }
  let mov = null
  const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p))
  function corte(olho, alvo, fov = cam.fov) {
    mov = null
    cam.olho.copy(V(olho))
    cam.alvo.copy(V(alvo))
    cam.fov = fov
  }
  function desliza(olho, alvo, fov = cam.fov, dur = 1.5, suave = "suave") {
    mov = { de: [cam.olho.clone(), cam.alvo.clone(), cam.fov], para: [V(olho), V(alvo), fov], t: 0, dur, curva: CURVA[suave] }
  }
  /** The camera's operator: `fn(cam, dt)` moves it each frame until the next cut or glide (null: nobody). */
  let operador = null
  const segue = (fn) => (operador = fn)

  // ---------- confetti and puffs ----------
  const N = 900
  const geo = new THREE.PlaneGeometry(0.055, 0.085)
  const conf = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N)
  conf.frustumCulled = false
  conf.count = 0
  cena.add(conf)
  const graos = []
  const M = new THREE.Matrix4()
  const Q = new THREE.Quaternion()
  const E = new THREE.Euler()
  const S = new THREE.Vector3()
  function solta(g) {
    if (graos.length >= N) graos.shift()
    graos.push({ gira: [sorte(-9, 9), sorte(-9, 9), sorte(-9, 9)], r: [sorte(0, 6), sorte(0, 6), sorte(0, 6)], t: 0, k: 1, ...g, cor: new THREE.Color(g.cor) })
  }
  function confete({ x = 0, y = 4, z = 0, w: lw = 6, d = 2, n = 200, cores = ["#ffd166", "#f4f5f7", "#85a7ff", "#ff7a6b", "#4fd1a5"] } = {}) {
    for (let i = 0; i < n; i++) solta({ p: [x + sorte(-lw, lw) / 2, y + sorte(0, 2.5), z + sorte(-d, d) / 2], v: [sorte(-0.4, 0.4), sorte(-0.6, 0), sorte(-0.3, 0.3)], g: 1.1, ar: 1.6, vida: sorte(4, 7), cor: um(cores) })
  }
  /** A burst of bits from a point (foam, dust, sparks): `peso` their gravity. */
  function estouro(p, { n = 24, forca = 2.4, cima = 2.2, cores = ["#f4f5f7"], k = 1, peso = 7, vida = 0.9, ar = 1 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = sorte(0, Math.PI * 2)
      const f = forca * sorte(0.3, 1)
      solta({ p: [p.x, p.y, p.z], v: [Math.cos(a) * f, cima * sorte(0.4, 1.2), Math.sin(a) * f], g: peso, ar, vida: vida * sorte(0.6, 1.3), cor: um(cores), k: k * sorte(0.6, 1.4) })
    }
  }
  function poeira(dt) {
    let n = 0
    for (let i = graos.length - 1; i >= 0; i--) if ((graos[i].t += dt) > graos[i].vida) graos.splice(i, 1)
    for (const g of graos) {
      g.v[1] -= g.g * dt
      const f = Math.exp(-g.ar * dt)
      for (let j = 0; j < 3; j++) {
        g.v[j] *= f
        g.p[j] += g.v[j] * dt
        g.r[j] += g.gira[j] * dt
      }
      M.compose(S.set(...g.p).clone(), Q.setFromEuler(E.set(...g.r)), new THREE.Vector3().setScalar(g.k * limitar((g.vida - g.t) * 4)))
      conf.setMatrixAt(n, M)
      conf.setColorAt(n++, g.cor)
    }
    conf.count = n
    if (n) {
      conf.instanceMatrix.needsUpdate = true
      conf.instanceColor.needsUpdate = true
    }
  }

  // ---------- each frame ----------
  let ultimo = 0
  let parado = true
  let quadros = 0
  let desde = 0
  const medida = { fps: 0 }
  function passo(dt) {
    dt *= relogio.ritmo
    relogio.t += dt
    for (const v of [...vivos]) {
      v.t += dt
      if (v.t < 0) continue
      const k = Math.min(1, v.t / v.dur)
      v.fn(v.curva(k), k)
      if (k >= 1) {
        vivos.delete(v)
        v.ok()
      }
    }
    for (const f of passos) f(dt, relogio.t)
    if (mov) {
      mov.t += dt
      const k = mov.curva(Math.min(1, mov.t / mov.dur))
      cam.olho.lerpVectors(mov.de[0], mov.para[0], k)
      cam.alvo.lerpVectors(mov.de[1], mov.para[1], k)
      cam.fov = mov.de[2] + (mov.para[2] - mov.de[2]) * k
      if (mov.t >= mov.dur) mov = null
    }
    operador?.(cam, dt)
    for (const a of atores()) if (a.raiz.visible) a.atualizar(dt, relogio.t)
    poeira(dt)
    // a hand on the camera, barely there; and the blows
    const t = relogio.t
    cam.treme *= Math.exp(-dt * 6)
    const m = 0.006 * cam.mao
    const tr = cam.treme * 0.06
    camera.position.set(cam.olho.x + Math.sin(t * 0.7) * m * 2 + Math.sin(t * 61) * tr, cam.olho.y + Math.sin(t * 0.9 + 1) * m + Math.sin(t * 73) * tr, cam.olho.z)
    camera.up.set(0, 1, 0)
    camera.lookAt(cam.alvo)
    if (camera.fov !== cam.fov) {
      camera.fov = cam.fov
      camera.updateProjectionMatrix()
    }
    // who is small on the screen goes without the outline: half the draws of a full room
    const escala = h / (2 * Math.tan((cam.fov * Math.PI) / 360))
    for (const a of atores()) {
      if (!a.raiz.visible) continue
      const px = escala / Math.max(0.1, a.pos.distanceTo(camera.position))
      const traco = px > (a.traco ? 120 : 135)
      if (traco !== a.traco) {
        a.traco = traco
        for (const c of a.cascas) c.visible = traco
      }
    }
  }
  // who is out of the picture isn't sent to the card at all (a skinned mesh has no bounds of its own to be culled by); the
  // sphere is wide enough for a fall, and for a shadow that reaches into the picture
  const visao = new THREE.Frustum()
  const projecao = new THREE.Matrix4()
  const volume = new THREE.Sphere()
  const fora = []
  function esconderFora() {
    camera.updateMatrixWorld()
    visao.setFromProjectionMatrix(projecao.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const a of atores()) {
      if (!a.raiz.visible) continue
      volume.center.set(a.pos.x, a.pos.y + 0.8, a.pos.z)
      volume.radius = a.semSombra ? 1.5 : 2.4
      if (!visao.intersectsSphere(volume)) fora.push(a), (a.raiz.visible = false)
    }
  }
  /** Someone whose shadow would fall where nobody sees it (a balcony's): half their draws. */
  function semSombra(a) {
    if (a.semSombra) return
    a.semSombra = true
    a.raiz.traverse((o) => (o.castShadow = false))
  }
  const desenhos = new Set()
  /** How a frame is drawn: a scene with a light and a grade of its own (the draughts' square) puts its own here. */
  let pintar = () => render.render(cena, camera)
  function quadro(agora) {
    if (parado) return
    requestAnimationFrame(quadro)
    const dt = limitar((agora - ultimo) / 1000, 0, 0.1) // (the first frame's time may be from before `ligar`)
    ultimo = agora
    passo(dt)
    esconderFora()
    pintar(relogio.t)
    for (const a of fora.splice(0)) a.raiz.visible = true
    for (const f of desenhos) f()
    quadros++
    if (agora - desde > 1000) {
      medida.fps = Math.round((quadros * 1000) / (agora - desde))
      quadros = 0
      desde = agora
    }
  }
  return {
    THREE, render, cena, camera, cam, relogio, medida, gente,
    cenario, sombras, semSombra, vestir, pessoa, atores, sair, looks,
    fase, anima, espera, corte, desliza, segue, confete, estouro, solta,
    pintar: (f) => (pintar = f),
    treme: (f = 1) => (cam.treme = Math.max(cam.treme, f)),
    aCada: (f) => (passos.add(f), () => passos.delete(f)),
    depois: (f) => (desenhos.add(f), () => desenhos.delete(f)),
    ligar() {
      if (!parado) return
      parado = false
      ultimo = desde = performance.now()
      requestAnimationFrame(quadro)
    },
    parar: () => void (parado = true),
    /** Where a point is on the page, in the stage's pixels. */
    naTela(v) {
      const p = V(v).project(camera)
      return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h, frente: p.z < 1 }
    },
    descartar() {
      parado = true
      for (const l of [...gente.keys()]) sair(l)
      cena.traverse((o) => {
        o.geometry?.dispose?.()
        for (const m of [o.material].flat()) m?.map?.dispose?.(), m?.dispose?.()
      })
      render.dispose()
      render.forceContextLoss()
    },
  }
}
