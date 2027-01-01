// The western duel on the live (Luan, 2026-12-30: "melhorar as animações, trazer roupas de faroeste e ambiente de
// faroeste"): the street at sunset (scripts/jogos/blender/faroeste.py), the two in hats, boots and holsters
// (faroeste/roupa.js) and the chat on the saloon's balcony. Back to back, the paces, the hand by the holster, the
// eyes, a long silence with things that go bump in it, the bell; then the draw again in slow motion against the clock,
// each at the time their own phone measured. Nobody bleeds: a hat flies and somebody lands on their back.
import { limitar, sorte, um } from "./cena3d.js"
import { criarConvite, criarGrito, criarPlacas, el, mostrar } from "./tela.js"
import { vestirVaqueiro } from "./faroeste/roupa.js"
import { sonsDoOeste } from "./faroeste/som.js"
import { emPe } from "../torcedor3d/vivo.js"
import { juntarMovimentos } from "../torcedor3d/kit.js"

export const ESCALA = 1.7
const MAX_PLATEIA = 22
const X = 1.8 // where each one stands to shoot
const Z = 0.9
const CHAO = 0.02
const ABERTO = 0.4 // how much of the face each one gives us, off a clean profile
const LADO = ["#ff6fae", "#6f9bff"]
const segundos = (ms) => (ms / 1000).toFixed(3).replace(".", ",")

export async function montar({ c, som, hud, sala, atraso, foto }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  let nomes = []
  c.vestir((ref, login) => vestirVaqueiro(ref, login, { duelo: nomes.includes(login), lenco: LADO[nomes.indexOf(login)] ?? "" }))
  const [set] = await Promise.all([
    c.cenario("faroeste"),
    juntarMovimentos(new URL("./faroeste/movimentos.glb", import.meta.url).href).then(() => emPe(["arma_parada", "arma_mira", "arma_tiro", "arma_recarrega", "susto"])),
  ])
  const oeste = som ? sonsDoOeste(som) : null
  c.sombras({ w: 15, d: 4.6, z: 0.9, y: CHAO + 0.012, forca: 0.5, luz: [7.5, 5.2, 4.2], alcance: 6.5 })

  // ---------- the sky, the haze and the dust ----------
  c.cena.fog = new THREE.Fog("#e79a78", 26, 120)
  const ceu = new THREE.Mesh(
    new THREE.SphereGeometry(110, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { t: { value: 0 } },
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `varying vec3 d; uniform float t;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          vec3 v = normalize(d); float y = max(v.y, 0.);
          vec3 c = mix(vec3(1.,.63,.36), vec3(.93,.42,.42), smoothstep(0.,.17,y));
          c = mix(c, vec3(.48,.27,.55), smoothstep(.13,.4,y));
          c = mix(c, vec3(.13,.13,.42), smoothstep(.35,.85,y));
          float s = distance(v, normalize(vec3(1.,.115,.16)));
          c += vec3(1.,.55,.2) * exp(-s*3.2) * .55;
          c = mix(c, vec3(1.,.93,.66), smoothstep(.082,.078,s));
          float a = atan(v.z, v.x);
          for (int i=0;i<3;i++){ float k=float(i);
            float b = n(vec2(a*(5.+k*2.)+t*.004*(k+1.)+k*9., y*(30.+k*8.)));
            float f = smoothstep(.58,.66,b) * smoothstep(.03,.09,y) * smoothstep(.62,.3,y);
            c = mix(c, mix(vec3(1.,.74,.5), vec3(.75,.36,.5), clamp(y*3.4+k*.12,0.,1.)), f*.75); }
          gl_FragColor = vec4(c,1.);
        }`,
    }),
  )
  ceu.renderOrder = -10
  c.cena.add(ceu)
  const mancha = (() => {
    const t = document.createElement("canvas")
    t.width = t.height = 64
    const g = t.getContext("2d")
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 32)
    r.addColorStop(0, "rgba(255,255,255,1)")
    r.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(t)
  })()
  /** Soft puffs (dust, gun smoke): they grow, drift and fade. */
  const nuvens = Array.from({ length: 48 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mancha, transparent: true, depthWrite: false, opacity: 0 }))
    s.visible = false
    c.cena.add(s)
    return { s, t: 9, vida: 1, v: V(0, 0, 0), k: [0.1, 0.5], o: 0.5 }
  })
  function nuvem(p, { v = [0, 0.2, 0], vida = 1.4, k = [0.15, 0.7], o = 0.5, cor = "#e8b98c" } = {}) {
    const n = nuvens.reduce((a, b) => (b.t / b.vida > a.t / a.vida ? b : a))
    Object.assign(n, { t: 0, vida, k, o })
    n.v.set(...v)
    n.s.position.copy(p)
    n.s.material.color.set(cor)
    n.s.visible = true
  }
  const poeira = (x, z, n = 6, f = 1) => {
    for (let i = 0; i < n; i++) nuvem(V(x + sorte(-0.2, 0.2), CHAO + 0.08, z + sorte(-0.15, 0.15)), { v: [sorte(-0.7, 0.7) * f, sorte(0.1, 0.5) * f, sorte(-0.2, 0.5) * f], vida: sorte(0.8, 1.7), k: [0.18, sorte(0.5, 0.95) * f], o: 0.42 })
  }
  let vento = 0
  c.aCada((dt, t) => {
    ceu.material.uniforms.t.value = t
    for (const n of nuvens) {
      if (!n.s.visible) continue
      n.t += dt
      const q = n.t / n.vida
      if (q >= 1) {
        n.s.visible = false
        continue
      }
      n.v.multiplyScalar(Math.exp(-dt * 1.6))
      n.s.position.addScaledVector(n.v, dt)
      n.s.scale.setScalar(n.k[0] + (n.k[1] - n.k[0]) * (1 - (1 - q) ** 2))
      n.s.material.opacity = n.o * Math.min(1, q * 12) * (1 - q)
    }
    // the wind's own dust along the street
    vento -= dt
    if (vento < 0) {
      vento = sorte(0.25, 0.7)
      nuvem(V(sorte(-7, 6), sorte(0.05, 0.3), sorte(-0.8, 3)), { v: [sorte(1.2, 2.4), 0.05, 0], vida: sorte(2, 3.5), k: [0.5, sorte(1.2, 2.2)], o: 0.16 })
    }
  })

  // ---------- what's loose: the bell, the tumbleweed, the crow, the bottle ----------
  const S = set.soltos
  const solto = (nome) => {
    const o = S[nome]
    o.visible = false
    c.cena.add(o)
    return o
  }
  const sino = new THREE.Group()
  const mSino = set.de("sino")[0]
  sino.position.set(mSino.x, mSino.y, mSino.z)
  S.sinao.position.set(0, 0, 0)
  sino.add(S.sinao)
  c.cena.add(sino)
  let badala = 0
  c.aCada((dt, t) => {
    badala *= Math.exp(-dt * 0.55)
    sino.rotation.x = Math.sin(t * 5.2) * badala
  })
  const rolo = solto("rolinho")
  let rolando = null
  function rolar({ de = -8, ate = 8, z = 1.8, vel = 2.3 } = {}) {
    rolando = { x: de, ate, z, vel, t: 0 }
  }
  let proxRolo = 4
  let quieto = false
  c.aCada((dt) => {
    if (!rolando) {
      proxRolo -= dt
      if (proxRolo < 0 && !quieto) {
        proxRolo = sorte(9, 18)
        rolar({ z: um([1.9, 2.1, -0.35]), vel: sorte(1.7, 2.6) })
      }
      rolo.visible = false
      return
    }
    const r = rolando
    r.t += dt
    r.x += r.vel * dt * Math.sign(r.ate - r.x || 1)
    const pulo = Math.abs(Math.sin(r.t * 3.1)) * 0.2 * Math.abs(Math.sin(r.t * 0.9))
    rolo.visible = true
    rolo.position.set(r.x, 0.27 + pulo, r.z + Math.sin(r.t) * 0.12)
    rolo.rotation.z = -r.x / 0.27
    rolo.rotation.x = Math.sin(r.t * 1.7) * 0.5
    if (Math.abs(r.ate - r.x) < 0.1) rolando = null
  })
  const corvo = new THREE.Group()
  for (const n of ["ave", "asa_e", "asa_d"]) {
    S[n].position.set(S[n] === S.ave ? 0 : n === "asa_e" ? -0.07 : 0.07, n === "ave" ? 0 : 0.03, 0)
    corvo.add(S[n])
  }
  corvo.scale.setScalar(1.5)
  corvo.visible = false
  c.cena.add(corvo)
  async function voar() {
    oeste?.corvo()
    corvo.visible = true
    const a = V(-5.4, 2.7, 0.2)
    const b = V(5.6, 3.3, 1.6)
    const d = b.clone().sub(a)
    corvo.rotation.y = Math.atan2(d.x, d.z)
    await c.anima(1.9, (_, k) => {
      corvo.position.lerpVectors(a, b, k)
      corvo.position.y -= Math.sin(k * Math.PI) * 0.75
      const w = Math.sin(k * 60) * 0.85
      S.asa_e.rotation.z = -w
      S.asa_d.rotation.z = w
    }, { suave: "linear", fica: true })
    corvo.visible = false
  }
  const garrafa = solto("garrafinha")
  function porGarrafa() {
    garrafa.visible = true
    garrafa.position.set(3.75, 0.62, -1.3)
    garrafa.rotation.set(0, 0.5, 0)
  }
  porGarrafa()
  async function cairGarrafa(tiro = false) {
    if (tiro) {
      quebrar(garrafa.position.clone().setY(0.75))
      return
    }
    await c.anima(0.55, (_, k) => {
      garrafa.position.set(3.75 - 0.28 * k, 0.62 + 0.12 * Math.sin(k * Math.PI) - 0.62 * k * k, -1.3 + 0.36 * k)
      garrafa.rotation.x = k * 2.2
    }, { suave: "linear", fica: true })
    quebrar(garrafa.position.clone())
  }
  function quebrar(p) {
    garrafa.visible = false
    oeste?.vidro()
    c.estouro(p, { n: 26, forca: 1.8, cima: 2, cores: ["#2f7d5a", "#6cc49a", "#d7f5e6"], k: 0.55 })
  }

  // ---------- the crowd ----------
  const lugares = [...set.de("sacada").sort((a, b) => (a.fila ?? 0) - (b.fila ?? 0) || Math.abs(a.x) - Math.abs(b.x)), ...set.de("varanda").sort((a, b) => Math.abs(a.x) - Math.abs(b.x))]
  // the porch fills along with the balcony, not only once it's full
  const ordem = lugares.map((l, i) => [l, l.nome === "varanda" ? 3 + (i - 17) * 1.8 : i]).sort((a, b) => a[1] - b[1]).map(([l]) => l)
  const ocupado = new Map()
  let animo = "espera" // espera, tensao, festa
  const meio = V(0, 1, Z)
  function animar(a) {
    if (animo === "tensao") a.tocar(um(["em_pe", "trocar_peso"]), { vel: 0.7, transicao: 0.5, exp: um(["neutro", "confiante", "grito2"]) })
    else if (animo === "festa") a.tocar(um(["vibrar", "alegria", "acenar_alto", "pular_de_alegria"]), { vel: sorte(0.9, 1.15), transicao: 0.25, exp: um(["grito", "riso", "sorriso"]) })
    else a.tocar(um(["em_pe", "trocar_peso", "conversar", "em_pe"]), { vel: sorte(0.85, 1.1), transicao: 0.4, exp: um(["sorriso", "neutro"]) })
    a.vida = c.relogio.t + sorte(3, 8)
  }
  const todos = (humor, ja = 0.5) => {
    animo = humor
    for (const l of ocupado.keys()) {
      const a = c.gente.get(l)?.ator
      if (a?.lugar) a.vida = c.relogio.t + sorte(0, ja)
    }
  }
  c.aCada((dt, t) => {
    for (const l of ocupado.keys()) {
      const a = c.gente.get(l)?.ator
      if (a?.lugar && t > a.vida) animar(a)
    }
  })
  async function chegar(login) {
    const livre = ordem.find((l) => ![...ocupado.values()].includes(l))
    if (!livre || ocupado.size >= MAX_PLATEIA) return
    ocupado.set(login, livre)
    const a = await c.pessoa(login)
    if (!a || !ocupado.has(login)) return void ocupado.delete(login)
    a.lugar = livre
    a.pos.set(livre.x, livre.y, livre.z)
    a.giro = Math.atan2(-livre.x * 0.6, Z - livre.z)
    a.olha(meio)
    a.vida = 0
    c.semSombra(a)
    a.raiz.visible = true
    c.anima(0.5, (k) => (a.pos.y = livre.y + (1 - k) * 0.7), { suave: "quica", fica: true })
    som?.pop(ocupado.size)
  }
  function gente(lista) {
    const quer = new Set(lista.filter((l) => !nomes.includes(l)))
    for (const l of [...ocupado.keys()])
      if (!quer.has(l)) {
        ocupado.delete(l)
        if (!nomes.includes(l)) c.sair(l)
      }
    for (const l of quer) if (!ocupado.has(l) && !c.gente.has(l)) chegar(l)
  }

  // ---------- the two ----------
  const dupla = [null, null]
  const alvo = V(0, 0, 0)
  const braco = V(0, 0, 0)
  /** The outfit's movable parts: the hat, the gun in the hand and the one in the holster. */
  function vestuario(a) {
    a.chapeu = []
    a.naMao = []
    a.noColdre = []
    a.raiz.traverse((o) => {
      const r = o.isMesh && o.userData.recor
      if (!r) return
      if (r.slot === "chapeu" || r.slot === "orelhas") a.chapeu.push(o)
      if (r.slot === "mao2") a.naMao.push(o)
      if (r.slot === "cintura" && r.nome.startsWith("T3")) a.noColdre.push(o)
    })
    // a head that is a prop itself keeps the hat's slot, the hat up on the ears' (roupa.js)
    if (a.chapeu.some((o) => o.userData.recor.slot === "orelhas")) a.chapeu = a.chapeu.filter((o) => o.userData.recor.slot === "orelhas")
    // their outlines come and go with them (and no more with the distance)
    for (const l of [a.chapeu, a.naMao, a.noColdre]) {
      const minhas = a.cascas.filter((q) => l.some((o) => o.geometry === q.geometry))
      a.cascas = a.cascas.filter((q) => !minhas.includes(q))
      l.push(...minhas)
    }
    const cx = new THREE.Box3()
    for (const o of a.noColdre) {
      o.geometry.computeBoundingBox()
      cx.union(o.geometry.boundingBox)
    }
    a.punho = cx.getCenter(V(0, 0, 0))
    a.saque = 0 // 0 the hand by the holster … 1 the gun aimed
    a.mao = 0 // how much the hands are held there at all
    a.antes = () => {
      const p = a.mao * (1 - a.saque)
      const o = a.noColdre[0]
      if (p < 0.01 || !o) return a.boneco.alcancar({ peso: { L: 0, R: 0 } })
      const h = a.altura
      const g = a.giro
      const lado = a.dedos ?? 0
      alvo.copy(a.punho)
      o.localToWorld(alvo)
      // beside the grip, fingers drumming; the left one hangs open by the other hip
      alvo.add(braco.set(-Math.cos(g), 0, Math.sin(g)).multiplyScalar(h * (0.045 + 0.012 * lado)))
      alvo.y += h * (0.05 + 0.012 * lado)
      const esq = a.pos.clone().add(braco.set(Math.cos(g), 0, -Math.sin(g)).multiplyScalar(h * 0.22))
      esq.y += h * 0.33
      a.boneco.alcancar({ R: alvo, L: esq, peso: { R: p, L: p }, poloR: [1, 0.1, -0.7], poloL: [1, 0.1, -0.5] })
    }
    armado(a, false)
  }
  // the fingers by the grip, now drumming, now still
  c.aCada((dt, t) => dupla.forEach((a, k) => a && (a.dedos = Math.max(0, Math.sin(t * 7 + k * 2)) * (Math.sin(t * 1.3 + k) > 0 ? 1 : 0.15))))
  // facing the other a little open to us, square on as the gun comes up
  c.aCada(() => dupla.forEach((a, k) => a?.duelo && (a.giro = -s_(k) * (Math.PI / 2 - ABERTO * (1 - a.saque)))))
  const ver = (l, sim) => l.forEach((o) => (o.visible = sim))
  function armado(a, sim) {
    if (a.armada === sim) return
    a.armada = sim
    ver(a.naMao, sim)
    ver(a.noColdre, !sim)
  }
  async function escalar(quem) {
    if (nomes.join() === quem.join()) return
    const antes = nomes
    nomes = [...quem]
    // whoever goes in or out changes clothes: they're built again
    for (const l of new Set([...antes, ...quem]))
      if (antes.includes(l) !== quem.includes(l)) {
        ocupado.delete(l)
        c.sair(l)
      }
    antes.forEach((l, k) => dupla[k]?.login !== quem[k] && (dupla[k] = null))
    gente(sala.estado.gente)
    await Promise.all(
      quem.map(async (l, k) => {
        const a = await c.pessoa(l)
        if (!a || nomes[k] !== l) return
        dupla[k] = a
        a.lugar = null
        a.rente = true
        vestuario(a)
        aoCentro(a, k)
        a.raiz.visible = true
        c.anima(0.6, (q) => (a.pos.y = CHAO + (1 - q) * 1.5), { suave: "quica", fica: true }).then(() => poeira(a.pos.x, Z, 5))
        proximo?.()
      }),
    )
  }
  let proximo = null
  const s_ = (k) => (k ? 1 : -1)
  /** Back to back in the middle, everything on again. */
  function aoCentro(a, k) {
    a.pos.set(s_(k) * 0.34, CHAO, Z)
    a.duelo = false
    a.giro = s_(k) * (Math.PI / 2 - 0.55)
    a.raiz.rotation.set(0, a.giro, 0)
    a.saque = a.mao = 0
    a.olha(V(s_(k) * 2.2, 1, 6))
    armado(a, false)
    ver(a.chapeu, true)
    a.tocar("em_pe", { transicao: 0.3, exp: "confiante" })
  }
  function voa(a, dir) {
    if (!a.chapeu[0]?.visible) return
    // the hat itself, off the head: its meshes under a pivot in the middle of the brim
    const g = new THREE.Group()
    const cx = new THREE.Box3()
    a.raiz.updateMatrixWorld(true)
    for (const o of a.chapeu) {
      cx.union(new THREE.Box3().setFromObject(o))
      const m = new THREE.Mesh(o.geometry, o.material)
      m.renderOrder = o.renderOrder
      m.castShadow = o.castShadow
      m.matrixAutoUpdate = false
      m.matrix.copy(o.matrixWorld)
      g.add(m)
    }
    const meioC = cx.getCenter(V(0, 0, 0))
    for (const m of g.children) m.matrix.premultiply(new THREE.Matrix4().makeTranslation(-meioC.x, -meioC.y, -meioC.z))
    g.position.copy(meioC)
    c.cena.add(g)
    ver(a.chapeu, false)
    const v = V(dir * 2.1, 4.6, 0.75)
    const gira = [sorte(3, 5), sorte(5, 8), sorte(-6, -4)]
    let quieta = false
    const chao = (cx.max.y - cx.min.y) * 0.45
    const fim = c.aCada((dt) => {
      if (quieta) return
      v.y -= 8.6 * dt
      g.position.addScaledVector(v, dt)
      g.rotation.x += gira[0] * dt
      g.rotation.y += gira[1] * dt
      g.rotation.z += gira[2] * dt
      if (g.position.y < chao && v.y < 0) {
        g.position.y = chao
        quieta = true
        g.rotation.set(0, g.rotation.y, 0)
        poeira(g.position.x, g.position.z, 3, 0.6)
      }
    })
    voados.push(() => (fim(), g.removeFromParent()))
  }
  let voados = []
  function recolher() {
    voados.forEach((f) => f())
    voados = []
  }
  // the shot: a flash, a line, smoke
  const clarao = new THREE.Sprite(new THREE.SpriteMaterial({ map: mancha, color: "#fff0b0", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false }))
  const risco = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#fff3c4", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
  clarao.visible = risco.visible = false
  c.cena.add(clarao, risco)
  function disparar(a, k, { cima = false } = {}) {
    a.saque = 1
    armado(a, true)
    a.tocar("arma_tiro", { uma: true, vel: 1.2, transicao: 0.03, depois: () => a.tocar("arma_parada", { transicao: 0.2 }), exp: "grito" })
    const p = a.boneco.pegada("R", V(0, 0, 0))
    const d = -s_(k)
    p.x += d * a.altura * 0.2
    p.y += a.altura * 0.035
    clarao.position.copy(p)
    clarao.visible = true
    c.anima(0.16, (_, q) => clarao.scale.setScalar(0.12 + 0.55 * Math.sin(Math.PI * Math.min(1, q * 1.2 + 0.25))), { fica: true }).then(() => (clarao.visible = false))
    if (!cima) {
      const o = dupla[1 - k]
      const y = o ? o.pos.y + o.altura * 0.86 : p.y
      const longe = V(d * 7, y + 0.35, Z)
      risco.visible = true
      risco.position.lerpVectors(p, longe, 0.5)
      risco.scale.x = p.distanceTo(longe)
      risco.rotation.z = Math.atan2((longe.y - p.y) * d, Math.abs(longe.x - p.x))
      c.anima(0.22, (_, q) => (risco.material.opacity = 1 - q), { fica: true }).then(() => (risco.visible = false))
    }
    for (let i = 0; i < 7; i++) nuvem(p, { v: [d * sorte(0.3, 1.5), sorte(0.1, 0.5), sorte(-0.2, 0.3)], vida: sorte(0.8, 1.8), k: [0.08, sorte(0.3, 0.6)], o: 0.6, cor: "#f3ece4" })
    c.treme(1.3)
    oeste?.tiro()
  }
  function cair(k) {
    const a = dupla[k]
    if (!a) return
    a.duelo = false
    a.olha(null)
    a.saque = a.mao = 0
    armado(a, false)
    a.tocar("nocaute", { uma: true, vel: 0.95, transicao: 0.08, exp: "grito2" })
    c.anima(1.0, (q) => (a.pos.x = s_(k) * (X + 0.35 * q)), { suave: "sai" })
    c.espera(0.85, { fica: true }).then(() => {
      poeira(a.pos.x + s_(k) * 0.4, Z, 12, 1.3)
      oeste?.baque()
      c.treme(0.6)
      a.cara("triste")
    })
  }

  // ---------- the page ----------
  const tarjas = ["cima", "baixo"].map((l) => el("div", `f-tarja ${l}`))
  const racha = el("div", "f-racha")
  const flash = el("div", "f-clarao")
  hud.append(...tarjas, racha, flash)
  const placas = criarPlacas(hud)
  const relogio = el("div", "f-relogio cortado")
  const ms = el("b", "", "0,000")
  relogio.append(ms)
  const tempos = [0, 1].map((k) => el("div", `f-tempo cortado lado${k}`))
  hud.append(relogio, ...tempos)
  const convidar = criarConvite(hud)
  const gritar = criarGrito(hud)
  const cinema = (sim) => tarjas.forEach((t) => mostrar(t, sim))
  let baloes = []
  function limpar() {
    cinema(false)
    olhos(false)
    convidar(null)
    gritar("")
    mostrar(relogio, false)
    relogio.classList.remove("parou")
    tempos.forEach((t) => mostrar(t, false))
    placas.mostrar(false)
    placas.frente(-1)
    baloes.forEach((b) => b.remove())
    baloes = []
    c.relogio.ritmo = 1
    c.segue(null)
  }
  function balao(a, texto, dura = 1500) {
    const b = el("div", "f-balao cortado", texto)
    hud.append(b)
    baloes.push(b)
    const p = V(0, 0, 0)
    const fim = c.aCada(() => {
      const q = c.naTela(p.copy(a.pos).setY(a.pos.y + a.altura * 1.08))
      b.style.transform = `translate(${q.x}px, ${q.y}px) translate(-50%, -100%)`
    })
    b.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: dura, fill: "both" }).onfinish = () => (fim(), b.remove())
  }

  // ---------- the eyes: the picture split in two, a face in each half ----------
  const camOlhos = [0, 1].map(() => new THREE.PerspectiveCamera(17, 1920 / 540, 0.05, 160))
  let comOlhos = 0
  const olho = V(0, 0, 0)
  const escala = V(1, 1, 1)
  const OLHOS = V(0, 0.12, 0.09)
  c.depois(() => {
    if (!comOlhos) return
    const { render } = c
    const t = c.relogio.t - comOlhos
    render.setScissorTest(true)
    for (const [k, cam] of camOlhos.entries()) {
      const a = dupla[k]
      if (!a?.cranio) continue
      // the kit's face: its eyes over the head bone, on the skull's front
      a.cranio.localToWorld(olho.copy(OLHOS))
      const d = -s_(k)
      // slowly closer, a little to the front of where they look
      const longe = a.cranio.getWorldScale(escala).y * (1.12 - 0.1 * t)
      cam.position.set(olho.x + d * longe * 0.83, olho.y + longe * 0.03, olho.z + longe * 0.56)
      cam.lookAt(olho.x, olho.y, olho.z)
      cam.updateMatrixWorld()
      render.setViewport(0, k ? 0 : 540, 1920, 540)
      render.setScissor(0, k ? 0 : 540, 1920, 540)
      render.render(c.cena, cam)
    }
    render.setScissorTest(false)
    render.setViewport(0, 0, 1920, 1080)
  })
  function olhos(sim) {
    comOlhos = sim ? c.relogio.t : 0
    mostrar(racha, sim)
  }

  // ---------- the shots ----------
  const LARGA = [[0, 1.35, 6.5], [0, 1.02, 0], 34]
  const CONVITE = [[-1.05, 1.5, 6.6], [-1.05, 1.42, 0], 33]
  const RUA = [[0, 0.8, 5.5], [0, 1.08, 0], 36]
  // each holster is on the right hip: the second one's is seen from the saloon, with the desert behind
  const coldre = (k) => (k ? [[X - 0.75, 0.72, Z - 1.35], [X + 0.02, 0.66, Z], 28] : [[-X + 0.45, 0.72, Z + 1.5], [-X - 0.02, 0.64, Z], 26])
  const ombro = (k) => [[s_(k) * (X + 1.75), 1.5, Z + 0.75], [-s_(k) * 1.5, 0.98, Z - 0.15], 32]

  // ---------- the phases ----------
  const vivo = (j) => jogo?.id === j.id && jogo.rodada === j.rodada
  let jogo = null
  let fecho = 0
  const SUSTOS = [
    async () => {
      c.corte([-1.6, 1.0, 5.4], [0.2, 1.9, 0], 40)
      await voar()
    },
    async () => {
      c.corte([2.75, 0.9, 0.35], [3.6, 0.6, -1.3], 36)
      await c.espera(0.35)
      await cairGarrafa()
      await c.espera(0.7)
    },
    async () => {
      const gente_ = [...ocupado.keys()].map((l) => c.gente.get(l)?.ator).filter((a) => a?.lugar?.nome === "sacada" && !a.lugar.fila)
      const a = um(gente_)
      if (!a) return voar()
      c.corte([a.pos.x * 0.8, 3.0, 2.7], [a.pos.x, 3.35, -2], 30)
      a.vida = c.relogio.t + 2
      a.tocar("susto", { uma: true, vel: 1.1, exp: "grito2" })
      await c.espera(0.3)
      oeste?.espirro()
      balao(a, "Atchim!", 1300)
      await c.espera(1.35)
    },
  ]
  let sustoPassado = -1
  const FASES = {
    chamada(j) {
      limpar()
      recolher()
      porGarrafa()
      quieto = false
      todos("espera")
      escalar(j.lutadores)
      dupla.forEach((a, k) => a && aoCentro(a, k))
      convidar("Duelo de faroeste! Entra pra atirar")
      placas.por(j.lutadores, j.pontos, j.ate)
      placas.chamar(j.prontos)
      placas.mostrar(true)
      c.corte([-3.2, 2.7, 9.5], [-1.0, 2.4, 0], 33)
      c.desliza(...CONVITE, 4)
      oeste?.tema(0.5)
    },
    async espera(j) {
      limpar()
      recolher()
      porGarrafa()
      quieto = true
      todos("tensao")
      escalar(j.lutadores)
      placas.por(j.lutadores, j.pontos, j.ate)
      while (vivo(j) && !(dupla[0] && dupla[1])) await c.espera(0.2)
      dupla.forEach((a, k) => a && aoCentro(a, k))
      cinema(true)
      oeste?.tensao()
      // back to back, then the paces
      c.corte([0, 0.55, 4.6], [0, 1.15, Z], 34)
      await c.espera(0.7)
      const passo = 0.62
      const n = 4
      c.desliza([0, 1.0, 6.2], [0, 1.15, 0], 34, n * passo + 0.4)
      for (const [k, a] of dupla.entries()) {
        a.giro = (s_(k) * Math.PI) / 2
        a.olha(V(s_(k) * 5, 1, 5))
        a.tocar("andar", { vel: 0, transicao: 0.2, exp: "confiante" })
        const ritmo = a.boneco.passada("andar") * a.raiz.scale.x // the feet as fast as the ground they cover
        c.anima(n * passo, (_, q) => {
          a.pos.x = s_(k) * (0.34 + (X - 0.34) * q)
          a.t = ritmo ? ((X - 0.34) * q) / ritmo : 0
        }, { suave: "linear" })
      }
      for (let i = 1; i <= n; i++) {
        c.espera(passo * (i - 0.5)).then(() => {
          oeste?.passo()
          dupla.forEach((a) => poeira(a.pos.x, Z, 2, 0.5))
          gritar(String(i), "passo", 560)
        })
      }
      await c.espera(n * passo)
      for (const [k, a] of dupla.entries()) {
        a.tocar("arma_parada", { vel: 0.5, transicao: 0.35, exp: "confiante" })
        const de = a.giro
        c.anima(0.42, (q) => (a.giro = de - s_(k) * (Math.PI - ABERTO) * q)).then(() => (a.duelo = true))
        c.anima(0.5, (q) => (a.mao = q), { atraso: 0.12 })
        a.olha(V(-s_(k) * X, 1, Z))
      }
      oeste?.virada()
      await c.espera(0.6)
      for (const k of [0, 1]) {
        c.corte(...coldre(k))
        const [o, al, f] = coldre(k)
        c.desliza([o[0] + s_(k) * 0.08, o[1] + 0.05, o[2] + (k ? 0.2 : -0.2)], al, f - 2, 1.1, "linear")
        oeste?.coldre(k)
        await c.espera(1.05)
      }
      olhos(true)
      oeste?.olhar()
      await c.espera(1.9)
      olhos(false)
      oeste?.silencio()
      // the long part: over a shoulder, the street, and what goes bump in it
      const falta = sorte(1.2, 6.2)
      const fim = c.relogio.t + falta
      let k = Math.floor(sorte(0, 2))
      c.corte(...ombro(k))
      c.desliza([ombro(k)[0][0] - s_(k) * 0.3, 1.46, ombro(k)[0][2]], ombro(k)[1], 33, 6, "linear")
      await c.espera(Math.min(falta, sorte(0.8, 1.6)))
      if (fim - c.relogio.t > 1.3) {
        let i = Math.floor(sorte(0, SUSTOS.length))
        if (i === sustoPassado) i = (i + 1) % SUSTOS.length
        sustoPassado = i
        await SUSTOS[i]()
      }
      c.corte(...RUA)
      c.desliza([0, 0.75, 5.9], RUA[1], 36, 6, "linear")
      await c.espera(Math.max(0.35, fim - c.relogio.t))
      sala.acao("sinal")
      await c.espera(30)
    },
    sinal(j) {
      olhos(false)
      cinema(false)
      escalar(j.lutadores)
      todos("tensao")
      c.corte(...RUA)
      badala = 0.75
      oeste?.sino()
      flash.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 600, easing: "ease-out" })
      gritar("Fogo!", "fogo", 1500)
      clearTimeout(fecho)
      // the phones' last shots are on their way
      fecho = setTimeout(() => sala.acao("fechar"), Math.max(0, j.fecha - performance.now() + 700))
    },
    async revelada(j) {
      clearTimeout(fecho)
      limpar()
      oeste?.silencio(true)
      escalar(j.lutadores)
      placas.por(j.lutadores, j.pontos.map((p, k) => p - (j.resultado.vencedor === k ? 1 : 0)), j.ate)
      while (vivo(j) && !(dupla[0] && dupla[1])) await c.espera(0.2)
      const { tempos: t, vencedor: v } = j.resultado
      const queimou = t.indexOf("queimou")
      for (const [k, a] of dupla.entries()) {
        a.pos.set(s_(k) * X, CHAO, Z)
        a.duelo = true
        a.olha(V(-s_(k) * X, 1, Z))
        a.mao = 1
        a.saque = 0
        armado(a, false)
        a.tocar("arma_parada", { vel: 0.4, transicao: 0.1, exp: "confiante" })
      }
      if (queimou >= 0) await cedo(j, queimou)
      else if (t[0] === null && t[1] === null) await ninguem()
      else await lenta(t, v)
      placas.por(j.lutadores, j.pontos, j.ate)
      placas.frente(v ?? -1)
      placas.mostrar(true)
      j.lutadores.forEach((_, k) => {
        const e = tempos[k]
        const x = t[k]
        e.textContent = x === "queimou" ? "Atirou antes" : x === null ? (queimou >= 0 ? "Esperou" : "Não atirou") : segundos(x)
        e.classList.toggle("texto", typeof x !== "number")
        e.classList.toggle("ganhou", v === k)
        mostrar(e, true)
      })
      await c.espera(2.6 + atraso)
      sala.acao("mostrar")
    },
    async placar() {
      await c.espera(1.2)
      sala.acao("comecar")
    },
    async fim(j) {
      limpar()
      quieto = false
      escalar(j.lutadores)
      placas.por(j.lutadores, j.pontos, j.ate)
      while (vivo(j) && !(dupla[0] && dupla[1])) await c.espera(0.2)
      const v = j.pontos[0] > j.pontos[1] ? 0 : 1
      const a = dupla[v]
      const o = dupla[1 - v]
      placas.frente(v)
      placas.mostrar(true)
      a.saque = a.mao = 0
      a.duelo = false
      a.pos.set(s_(v) * 0.9, CHAO, Z + 0.5)
      a.giro = s_(v) * 0.15
      a.olha(null)
      ver(a.chapeu, true)
      armado(a, true)
      rolando = null
      c.corte([s_(v) * 0.5, 0.75, 4.6], [s_(v) * 0.55, 1.1, 0], 36)
      c.desliza([s_(v) * 0.1, 1.3, 6.3], [s_(v) * 0.1, 1.2, 0], 36, 3.5)
      gritar(`${j.lutadores[v]} ganhou!`, "letreiro", 5000)
      oeste?.vitoria()
      som?.delirio(8, 0.55)
      todos("festa", 0.4)
      c.espera(4.2).then(() => foto?.({ gente: [{ a, login: j.lutadores[v], lugar: 1 }, { a: o, login: j.lutadores[1 - v], lugar: 2 }] }))
      a.tocar("arma_recarrega", { uma: true, vel: 1.1, exp: "confiante", depois: () => {
        armado(a, false)
        a.tocar("pular_de_alegria", { uma: true, exp: "grito", depois: () => a.tocar("vibrar", { exp: "riso" }) })
      } })
      if (o) {
        o.duelo = false
        o.saque = o.mao = 0
        o.olha(null)
        armado(o, false)
        o.pos.set(-s_(v) * 1.35, CHAO, Z - 0.1)
        o.giro = -s_(v) * 0.5
        o.tocar("levantar_do_chao", { uma: true, exp: "triste", transicao: 0, depois: () => o.tocar("reverencia", { uma: true, exp: "sorriso", depois: () => o.tocar("trocar_peso", { exp: "sorriso" }) }) })
      }
      for (let i = 0; i < 3; i++) c.espera(0.4 + i * 1.3).then(() => c.confete({ x: 0, y: 4.4, z: Z, w: 6, d: 2, n: 110, cores: ["#ffc94d", "#f3e4c4", LADO[v], "#ff8a5a"] }))
      clearTimeout(fecho)
      fecho = setTimeout(() => sala.acao("encerrar"), 14000)
    },
  }

  /** The draw again, slowed so the winner's time takes about two seconds and a half, each hand at its own time. */
  async function lenta(t, v) {
    const acaba = Math.min(...t.map((x) => x ?? Infinity))
    cinema(true)
    c.corte([0, 0.85, 5.9], [0, 1.1, 0], 36)
    c.desliza([0, 0.95, 5.35], [0, 1.1, 0], 35.5, 3.6, "linear")
    ms.textContent = "0,000"
    mostrar(relogio, true)
    await c.espera(0.45)
    const seg = limitar(acaba / 160, 1.7, 3.2)
    oeste?.lenta(seg)
    let bateu = 0
    await c.anima(seg, (_, q) => {
      const agora = acaba * q
      ms.textContent = segundos(agora)
      if (Math.floor(q * 8) > bateu) {
        bateu++
        oeste?.tique()
      }
      for (const [k, a] of dupla.entries()) {
        // the last quarter of a second before each one's shot is the arm coming up
        const meu = t[k] ?? Infinity
        const p = limitar((agora - (meu - Math.min(260, meu * 0.75))) / Math.min(260, meu * 0.75))
        a.saque = p * p * (3 - 2 * p)
        armado(a, p > 0.1)
        if (p > 0.05 && !a.sacou) {
          a.sacou = true
          a.cara("grito2")
        }
      }
    }, { suave: "linear" })
    dupla.forEach((a) => (a.sacou = false))
    relogio.classList.add("parou")
    c.relogio.ritmo = 0.35
    const juntos = v === null
    if (juntos) gritar("Empate!", "letreiro", 2600)
    for (const k of [0, 1]) if (juntos || k === v) disparar(dupla[k], k)
    flash.animate([{ opacity: 0.55, background: "#fff" }, { opacity: 0, background: "#fff" }], { duration: 260 })
    for (const k of [0, 1]) if (juntos || k !== v) voa(dupla[k], s_(k))
    await c.espera(0.1)
    if (!juntos) c.corte([s_(1 - v) * (X - 0.5), 0.9, 5.2], [s_(1 - v) * (X + 0.35), 1.25, 0], 38)
    for (const k of [0, 1]) if (juntos || k !== v) cair(k)
    await c.espera(0.42)
    c.relogio.ritmo = 1
    todos("festa", 0.3)
    som?.oh(0.7)
    som?.rugido(3.5, 0.45)
    await c.espera(0.9)
    mostrar(relogio, false)
    cinema(false)
    c.desliza(...LARGA, 1.4)
    if (!juntos) {
      const a = dupla[v]
      a.saque = a.mao = 0
      a.tocar("arma_recarrega", { uma: true, transicao: 0.2, exp: "confiante", depois: () => (armado(a, false), a.tocar("em_pe", { exp: "sorriso" })) })
    }
    await c.espera(0.8)
  }
  /** Somebody shot before the bell: at the sky, and the other takes their time. */
  async function cedo(j, k) {
    const a = dupla[k]
    const o = dupla[1 - k]
    c.corte([s_(k) * 1.6, 0.9, 4.6], [s_(k) * 1.9, 1.35, 0], 36)
    await c.anima(0.14, (q) => (a.saque = q))
    disparar(a, k, { cima: true })
    cairGarrafa(true)
    corvo.visible = false
    c.estouro(V(a.pos.x - s_(k) * 0.6, 3.6, Z), { n: 22, forca: 0.7, cima: 0.6, cores: ["#1b1f3a", "#33396a"], peso: 1.1, vida: 2.6, ar: 1.8, k: 1.1 })
    oeste?.corvo()
    som?.susto(0.8)
    todos("tensao", 0.1)
    gritar("Antes do amarelo!", "letreiro", 1900)
    await c.espera(0.35)
    a.cara("grito2")
    await c.espera(1.0)
    c.desliza([0, 1.0, 5.6], [0, 1.15, 0], 36, 0.8)
    await c.espera(0.5)
    await c.anima(0.5, (q) => {
      o.saque = q
      armado(o, q > 0.15)
    })
    await c.espera(0.35)
    disparar(o, 1 - k)
    voa(a, s_(k))
    await c.espera(0.12)
    cair(k)
    todos("festa", 0.4)
    som?.oh(0.7)
    await c.espera(1.5)
    o.saque = o.mao = 0
    armado(o, false)
    o.tocar("em_pe", { exp: "riso", transicao: 0.3 })
    c.desliza(...LARGA, 1.2)
    await c.espera(0.8)
  }
  async function ninguem() {
    c.corte(...RUA)
    rolar({ de: -3.4, ate: 4, z: Z + 0.7, vel: 1.9 })
    oeste?.grilo()
    gritar("Ninguém atirou", "letreiro", 3000)
    await c.espera(3)
    dupla.forEach((a) => {
      a.saque = a.mao = 0
      a.tocar("inconformado", { uma: true, exp: "neutro", depois: () => a.tocar("em_pe", { exp: "sorriso" }) })
    })
    todos("espera")
    await c.espera(0.8)
  }

  let visto = ""
  return {
    mudou(j) {
      jogo = j
      const agora = `${j.id}:${j.rodada}:${j.fase}`
      if (agora === visto) return void (j.fase === "chamada" && placas.chamar(j.prontos))
      visto = agora
      c.fase()
      FASES[j.fase]?.(j)
    },
    gente,
    lobby: [[0, 2.2, 9.6], [0, 2.35, 0], 33], // the balcony and the porch, heads and all
    /** The room open with no game: the street waiting. */
    vazio() {
      visto = ""
      jogo = null
      c.fase()
      clearTimeout(fecho)
      limpar()
      recolher()
      porGarrafa()
      quieto = false
      todos("espera")
      escalar([])
      convidar("Entra pra jogar")
      c.corte(...CONVITE)
      oeste?.tema(0.4)
    },
    apresentador: () => null,
    descartar() {
      clearTimeout(fecho)
      oeste?.fechar()
      som?.pararLaco()
      hud.replaceChildren()
    },
  }
}
