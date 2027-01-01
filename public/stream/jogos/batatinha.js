// "Batatinha frita 1, 2, 3" on the live (Luan, 2027-01-01: "como no Round 6?"): a walled playground with a painted sky
// (scripts/jogos/blender/campo.py), whoever signed up at the start line in numbered tracksuits (batatinha/roupa.js) and a
// doll as tall as a house, ours, who sings with her back turned and looks on "três". People walk as their phones say, as
// it happens; whoever moves under her eyes is painted pink, falls, and goes to watch from the bleacher.
//
// The phones decide (infra/sala/batatinha.mjs): this page only turns her at the room's time, shows who was caught, and
// asks for the next song. The shots follow the show's grammar: the faces while she sings, from behind them as she turns.
import { limitar, sorte, um } from "./cena3d.js"
import { criarEtiquetas, criarPlateia } from "./plateia.js"
import { criarPodio } from "./podio.js"
import { criarConvite, criarGrito, el, mostrar } from "./tela.js"
import { vestirAgasalho } from "./batatinha/roupa.js"
import { sonsDoCampo } from "./batatinha/som.js"

export const ESCALA = 1.65
const LARGADA = -9
const CHEGADA = 2.3
const MEIO = -0.7 // the lanes' middle
const LARGO = 6.4
const MURO = -11.3
const CHEGANDO = 550 // what a phone said on the last instant is still on its way
const BX = 4 // clear of the tree, from behind the runners
const BZ = 1.7
// (what the card on the left and the list on the right leave free: lobby.js)
const CONVITE = [[-0.7, 2.0, -1.6], [-0.7, 1.2, -9.5], 40]
// TODO(Luan): rascunho
const SILABAS = ["Ba", "ta", "ti", "nha", "fri", "ta", "um,", "dois,", "três!"]
const PALAVRA = [4, 6, 7, 8] // where a word begins
const ROSA = [1.25, 0.34, 0.72]
const num = (n) => String(n).padStart(3, "0")

export async function montar({ c, som, hud, sala, foto }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  c.vestir(vestirAgasalho)
  const [set, campo] = await Promise.all([c.cenario("campo"), som ? sonsDoCampo(som) : null])
  for (const z of [-5.5, 2.5]) c.sombras({ w: 17, d: 8, x: -0.5, z, y: 0.02, forca: 0.34, luz: [-5, 9, 5], alcance: 11 })
  c.cena.userData.sol.target.position.set(0, 0, -2.5)
  for (const m of set.mats.values()) m.side = THREE.DoubleSide

  // ---------- the sky over the walls ----------
  const ceu = new THREE.Mesh(
    new THREE.SphereGeometry(100, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: "varying vec3 d; void main(){ float y = max(normalize(d).y, 0.); gl_FragColor = vec4(mix(vec3(.80,.91,.98), vec3(.30,.56,.90), smoothstep(0.,.6,y)), 1.); }",
    }),
  )
  ceu.renderOrder = -10
  c.cena.add(ceu)

  // ---------- the doll ----------
  const boneca = new THREE.Group()
  const corpo = set.soltos.boneca_corpo
  const cabeca = new THREE.Group()
  corpo.position.set(0, 0, 0)
  set.soltos.boneca_cabeca.position.set(0, 0, 0)
  cabeca.add(set.soltos.boneca_cabeca)
  cabeca.position.y = 3.05
  boneca.add(corpo, cabeca)
  boneca.position.set(BX, 0, BZ)
  c.cena.add(boneca)
  c.sombras({ w: 2.4, d: 2.4, x: BX, z: BZ, y: 0.02, forca: 0 })
  corpo.castShadow = set.soltos.boneca_cabeca.castShadow = true
  const mancha = (cores) => {
    const t = document.createElement("canvas")
    t.width = t.height = 128
    const g = t.getContext("2d")
    const r = g.createRadialGradient(64, 64, 2, 64, 64, 64)
    cores.forEach(([k, cor]) => r.addColorStop(k, cor))
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(t)
  }
  const IRIS = new THREE.Color("#5b2fb0")
  const BRASA = new THREE.Color("#ff2419")
  const iris = new THREE.MeshBasicMaterial({ color: IRIS.clone() })
  const pupila = new THREE.MeshBasicMaterial({ color: "#140a26" })
  const branco = new THREE.MeshBasicMaterial({ color: "#ffffff" })
  const halo = new THREE.SpriteMaterial({ map: mancha([[0, "rgba(255,120,90,1)"], [0.3, "rgba(255,40,25,.6)"], [1, "rgba(255,0,0,0)"]]), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })
  const feixe = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { f: { value: 0 } },
    vertexShader: "varying float k; void main(){ k = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "varying float k; uniform float f; void main(){ gl_FragColor = vec4(1., .1, .06, f * .24 * k * k); }",
  })
  const bola = new THREE.SphereGeometry(1, 28, 18)
  for (const s of [-1, 1]) {
    const olho = new THREE.Group()
    olho.position.set(s * 0.325, 0.82, 0.772)
    olho.rotation.y = s * 0.1
    for (const [m, r, z, x, y] of [[iris, 0.135, 0, 0, 0], [pupila, 0.072, 0.014, 0, 0], [branco, 0.032, 0.024, 0.045, 0.055]]) {
      const b = new THREE.Mesh(bola, m)
      b.scale.set(r, r * 1.08, r * 0.3)
      b.position.set(x, y, z)
      olho.add(b)
    }
    const h = new THREE.Sprite(halo)
    h.scale.setScalar(0.95)
    h.position.z = 0.12
    const raio = new THREE.Mesh(new THREE.ConeGeometry(1.5, 15, 28, 1, true).translate(0, -7.5, 0).rotateX(-Math.PI / 2), feixe)
    raio.rotation.x = 0.3
    olho.add(h, raio)
    cabeca.add(olho)
  }
  // she sings facing the camera, her back to them; her head alone goes round to look
  const CANTANDO = -0.42
  const OLHANDO = -2.5
  let giroDela = CANTANDO
  let olha = 0 // 0…1: her eyes lit
  let pulo = 0
  boneca.rotation.y = CANTANDO
  const cabecaPara = (mundo) => (cabeca.rotation.y = mundo - boneca.rotation.y)

  // ---------- paint and aim ----------
  const tinta = (() => {
    const t = document.createElement("canvas")
    t.width = t.height = 256
    const g = t.getContext("2d")
    g.fillStyle = "#ff5fa8"
    g.beginPath()
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * 6.283
      const r = 62 + 16 * Math.sin(a * 5) + 13 * Math.sin(a * 9 + 1) + 7 * Math.sin(a * 14)
      g[i ? "lineTo" : "moveTo"](128 + r * Math.cos(a), 128 + r * Math.sin(a))
    }
    g.fill()
    for (const [a, r, k] of [[0.4, 108, 11], [1.7, 102, 8], [2.9, 112, 9], [4.1, 104, 12], [5.3, 110, 7]]) g.beginPath(), g.arc(128 + r * Math.cos(a), 128 + r * Math.sin(a), k, 0, 7), g.fill()
    return new THREE.CanvasTexture(t)
  })()
  tinta.colorSpace = THREE.SRGBColorSpace
  const pocas = []
  function poca(p) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tinta, transparent: true, depthWrite: false }))
    m.position.set(p.x, 0.034 + pocas.length * 0.001, p.z - 0.1)
    m.rotation.y = sorte(0, 6)
    c.cena.add(m)
    pocas.push(m)
    c.anima(0.25, (k) => m.scale.setScalar(k), { suave: "sai", fica: true })
  }
  const limparPocas = () => pocas.splice(0).forEach((m) => (m.removeFromParent(), m.geometry.dispose(), m.material.dispose()))
  const alvo = (() => {
    const t = document.createElement("canvas")
    t.width = t.height = 128
    const g = t.getContext("2d")
    g.strokeStyle = g.fillStyle = "#ff2b2b"
    g.lineWidth = 8
    g.beginPath(), g.arc(64, 64, 42, 0, 7), g.stroke()
    g.beginPath(), g.arc(64, 64, 9, 0, 7), g.fill()
    for (const [x, y, w, h] of [[60, 2, 8, 26], [60, 100, 8, 26], [2, 60, 26, 8], [100, 60, 26, 8]]) g.fillRect(x, y, w, h)
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(t), transparent: true, depthTest: false, depthWrite: false }))
    s.renderOrder = 20
    s.visible = false
    c.cena.add(s)
    return s
  })()
  const areia = (p, n = 9) => c.estouro(V(p.x, 0.06, p.z), { n, forca: 1.1, cima: 1, k: 0.6, vida: 0.6, peso: 4, cores: ["#e9cf9c", "#d9b97e", "#f6e6c2"] })
  /** Covered in paint, or back to their own colours. */
  function pintar(a, sim) {
    a.pintado = sim
    for (const [u, de] of a.fatores) {
      u.value.copy(de)
      // (times their own colour, a green jacket would only go dark)
      if (sim) u.value.fromArray(ROSA).multiplyScalar(Math.max(1, ...de.toArray()))
    }
  }

  // ---------- the number on the chest and the back ----------
  const placas = new Map()
  function placa(n) {
    if (!placas.has(n)) {
      const t = document.createElement("canvas")
      t.width = 256
      t.height = 160
      const g = t.getContext("2d")
      g.fillStyle = "#f8f6ee"
      g.fillRect(0, 0, 256, 160)
      g.fillStyle = "#14172b"
      g.font = '700 128px "Space Grotesk", sans-serif'
      g.textAlign = "center"
      g.textBaseline = "middle"
      g.fillText(num(n), 128, 88)
      const x = new THREE.CanvasTexture(t)
      x.colorSpace = THREE.SRGBColorSpace
      x.anisotropy = 4
      placas.set(n, new THREE.MeshBasicMaterial({ map: x, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    }
    return placas.get(n)
  }
  const raio = new THREE.Raycaster()
  function numerar(a, n) {
    if (a.numero === n) return
    a.numero = n
    if (a.numeros) return a.numeros.forEach((m) => (m.material = placa(n)))
    const peito = a.raiz.getObjectByName("J_Bip_C_UpperChest")
    if (!peito) return
    a.numeros = []
    a.raiz.updateMatrixWorld(true)
    const malhas = []
    a.raiz.traverse((o) => o.isMesh && o.visible && !a.cascas.includes(o) && o.geometry.attributes.position && malhas.push(o))
    const g = a.raiz.rotation.y
    const centro = peito.getWorldPosition(V(0, 0, 0))
    const direita = V(Math.cos(g), 0, -Math.sin(g))
    for (const s of [1, -1]) {
      const frente = V(Math.sin(g) * s, 0, Math.cos(g) * s)
      // laid on the jacket: each of its columns sits on the cloth in front of it, so it bends with the chest
      const w = 0.25
      const h = 0.156
      const geo = new THREE.PlaneGeometry(w, h, 6, 4)
      const p = geo.attributes.position
      const alto = centro.y - 0.05
      const fundo = []
      for (let i = 0; i < p.count; i++) {
        raio.set(centro.clone().addScaledVector(direita, s * p.getX(i)).addScaledVector(frente, 1.5).setY(alto + p.getY(i)), frente.clone().negate())
        raio.far = 1.5
        fundo.push(raio.intersectObjects(malhas, false)[0]?.distance ?? null)
      }
      const perto = Math.min(...fundo.filter((d) => d !== null), 1.4)
      for (let i = 0; i < p.count; i++) p.setZ(i, -limitar((fundo[i] ?? perto + 0.05) - perto, 0, 0.16))
      geo.computeVertexNormals()
      const m = new THREE.Mesh(geo, placa(n))
      m.position.copy(centro).addScaledVector(frente, 1.5 - perto + 0.014)
      m.position.y = alto
      m.rotation.y = g + (s < 0 ? Math.PI : 0)
      c.cena.add(m)
      m.updateMatrixWorld(true)
      peito.attach(m)
      a.numeros.push(m)
    }
  }

  // ---------- the people ----------
  const olhar = V(0, 1, -2)
  const marcas = set.de("plateia").map((m) => ({ ...m, giro: 0.72, nota: Math.abs(m.z + 2.2) * 0.5 + m.fila * 1.1 })).sort((a, b) => a.nota - b.nota)
  const plateia = criarPlateia({ c, som, lugares: marcas, max: 24, olhar, aoChegar: (a) => (c.semSombra(a), corrida.has(a.login) && (entrar(corrida.get(a.login), a), true)) })
  const etiquetas = criarEtiquetas({ c, hud })
  const gritar = criarGrito(hud)
  const convidar = criarConvite(hud)
  /** login → { p (the room's), i, x, z0, v (walked, ms, as shown), anda, onde: "pista" | "chegou" | "fora" } */
  const corrida = new Map()
  let jogo = null
  const ator = (l) => plateia.ator(l)
  const pista = () => jogo?.pista ?? 19000
  const zDe = (r) => r.z0 + (CHEGADA + 0.35 - r.z0) * limitar(r.v / pista())
  const naPista = () => [...corrida.values()].filter((r) => r.onde === "pista")
  function raias(quem = [...corrida.values()], ja = true) {
    const n = quem.length
    const filas = n > 6 ? 2 : 1
    const cols = Math.ceil(n / filas)
    const vao = Math.min(0.92, LARGO / Math.max(1, cols - 1 + (filas > 1 ? 0.5 : 0)))
    quem.sort((a, b) => a.i - b.i).forEach((r, i) => {
      const f = i % filas
      r.quer = MEIO + (Math.floor(i / filas) - (cols - 1) / 2 + (f ? 0.5 : 0) - (filas > 1 ? 0.25 : 0)) * vao
      if (!ja) return
      r.x = r.quer
      r.z0 = LARGADA - 0.25 - f * 0.95
    })
  }
  async function entrar(r, a) {
    a.onde = "pista"
    numerar(a, r.p.numero)
    pintar(a, false)
    a.olha(null)
    if (r.p.fora !== null) return cair(r, a, true)
    if (r.p.chegou !== null) return chegar(r, a, true)
    r.onde = "pista"
    const z = zDe(r)
    if (Math.hypot(a.pos.x - r.x, a.pos.z - z) > 0.05 || a.pos.y > 0.05) {
      r.pulando = true
      const ok = await plateia.pular(a, V(r.x, 0, z), { giro: 0, alto: 1.2, atraso: (r.i % 6) * 0.05, dur: 0.6 })
      r.pulando = false
      if (!ok) return
      areia(a.pos)
    }
    r.modo = ""
  }
  /** Out: to the bleacher, still pink. */
  function cair(r, a, direto) {
    r.onde = "fora"
    etiquetas.por(a, null)
    if (direto) pintar(a, true)
    a.onde = "fora"
    plateia.casa(a, { alto: 1.8, dur: 0.9, cara: "triste" })
  }
  let passaram = 0
  /** Across: to the corner past the line, at the doll's feet. */
  async function chegar(r, a, direto) {
    r.onde = "chegou"
    a.onde = "chegou"
    const k = passaram++
    if (!direto) {
      campo?.passou()
      som?.aplauso(2, 0.6)
      c.confete({ x: a.pos.x, y: 3, z: a.pos.z, w: 1.4, d: 1, n: 36 })
    }
    etiquetas.por(a, `${r.p.login} passou!`, { classe: "atravessou" })
    const p = V(1.9 + (k % 6) * 0.84 + (Math.floor(k / 6) % 2) * 0.4, 0, 3.55 - Math.floor(k / 6) * 0.8)
    if (await plateia.pular(a, p, { giro: -0.25, alto: 1.3, dur: 0.8 })) a.cara("grito").tocar(um(["vibrar", "alegria", "pular_de_alegria"]), { de: sorte(0, 1) })
  }
  function porCorrida(j) {
    const quer = new Map(j.corrida.map((p, i) => [p.login, { p, i }]))
    const mudou = quer.size !== corrida.size || [...quer].some(([l, q]) => corrida.get(l)?.i !== q.i)
    for (const l of [...corrida.keys()])
      if (!quer.has(l)) {
        corrida.delete(l)
        const a = ator(l)
        if (a) etiquetas.por(a, null), pintar(a, false), plateia.casa(a)
      }
    for (const [l, { p, i }] of quer) {
      const r = corrida.get(l)
      if (r) Object.assign(r, { p, i })
      else corrida.set(l, { p, i, x: 0, z0: LARGADA, v: p.andou + p.agora, anda: false, modo: "", onde: "pista" })
    }
    if (mudou) raias()
    plateia.gente(sala.estado.gente, [...corrida.keys()])
    for (const r of corrida.values()) {
      const a = ator(r.p.login)
      if (!a || j.fase === "fim") continue
      numerar(a, r.p.numero)
      if (a.onde === "casa" && r.onde === "pista") entrar(r, a)
      else if (r.onde === "fora" && r.p.fora === null) (r.onde = "pista"), (r.v = r.p.andou), entrar(r, a) // the stream put them back on their feet
      else if (mudou && r.onde === "pista" && j.fase === "chamada") entrar(r, a)
      if (r.onde === "pista" && r.p.chegou !== null) chegar(r, a)
      if (r.onde === "pista") etiquetas.por(a, j.fase === "chamada" ? `${num(r.p.numero)} ${l1(r.p.login)}` : l1(r.p.login), { classe: corrida.size > 10 ? "miuda" : "" })
    }
  }
  const l1 = (t) => (t.length > 16 ? `${t.slice(0, 15)}…` : t)

  // ---------- each frame: who walks, walks; who stops under her eyes stays as they were ----------
  const perna = new Map()
  c.aCada((dt, t) => {
    const fora = Math.max(0, MURO - c.cam.olho.z)
    const corta = fora ? fora + 0.7 : 0.1
    if (Math.abs(c.camera.near - corta) > 0.01) (c.camera.near = corta), c.camera.updateProjectionMatrix()
    if (set.fixos.frente) set.fixos.frente.visible = c.cam.olho.z < 8.7
    const canta = jogo?.fase === "anda"
    const olhando = jogo?.fase === "parada" || jogo?.fase === "tiros"
    for (const r of corrida.values()) {
      const a = ator(r.p.login)
      if (!a || r.onde !== "pista" || r.pulando || a.onde !== "pista" || r.caindo) continue
      const v0 = r.v
      const certo = r.p.andou + r.p.agora
      if (r.anda && (canta || olhando)) r.v += dt * 1000
      else if (certo > r.v) r.v += Math.min(certo - r.v, dt * 2200)
      const z = zDe(r)
      const passo = (z - a.pos.z) / Math.max(dt, 1e-3)
      const anda = r.v > v0 + 0.01
      if (anda) r.x += limitar(r.quer - r.x, -dt * 0.35, dt * 0.35)
      a.pos.set(r.x, 0, z)
      const modo = anda ? "anda" : olhando ? "estatua" : canta ? "parado" : "espera"
      if (!perna.has(a)) perna.set(a, (a.boneco.passada("andar") || 1) * 1)
      if (anda) a.vel = limitar(passo / perna.get(a), 0.55, 2)
      if (modo === r.modo) continue
      const era = r.modo
      r.modo = modo
      if (modo === "anda") a.cara(um(["confiante", "sorriso", "neutro"])).tocar("andar", { transicao: 0.16, de: sorte(0, 1), vel: a.vel })
      else if (modo === "estatua") {
        // mid-step, if that's where it caught them
        a.cara(um(["grito2", "gole", "neutro", "confiante"]))
        if (era !== "anda" && era !== "parado") a.tocar("em_pe", { transicao: 0.1, de: sorte(0, 2) })
        a.vel = 0
      } else if (modo === "parado") era === "anda" ? (a.vel = 0) : a.cara("neutro").tocar("em_pe", { transicao: 0.3, de: sorte(0, 2) })
      else a.cara(um(["sorriso", "neutro", "confiante"])).tocar(um(["em_pe", "trocar_peso"]), { transicao: 0.35, de: sorte(0, 2), vel: sorte(0.9, 1.1) })
    }
    // the doll: a bounce on each syllable, and her look from side to side
    pulo *= Math.exp(-dt * 9)
    cabeca.position.y = 3.05 + pulo * 0.13
    cabeca.rotation.z = canta ? Math.sin(t * 2.2) * 0.05 : cabeca.rotation.z * Math.exp(-dt * 10)
    cabecaPara(giroDela + (olha > 0.5 ? Math.sin((t - viradaEm) * 1.5) * 0.36 * limitar((t - viradaEm) * 2 - 0.6) : 0))
    iris.color.lerpColors(IRIS, BRASA, olha)
    halo.opacity = olha * (0.8 + 0.2 * Math.sin(t * 17))
    feixe.uniforms.f.value = olha
    cantarNaTela()
    if (alvo.visible && alvo.a) {
      alvo.position.set(alvo.a.pos.x, alvo.a.pos.y + alvo.a.altura * 0.42, alvo.a.pos.z + 0.3)
      alvo.scale.setScalar(0.62 * (1 + 0.9 * Math.max(0, 1 - (t - alvo.em) * 5)))
    }
  })
  let viradaEm = 0
  const virar = () => {
    viradaEm = c.relogio.t
    campo?.vira()
    c.treme(0.7)
    olha = 1
    return c.anima(0.26, (k) => (giroDela = CANTANDO + (OLHANDO - CANTANDO) * k), { suave: "mola", fica: true })
  }
  const desvirar = () => {
    if (olha === 0 && Math.abs(giroDela - CANTANDO) < 0.01) return
    campo?.desvira()
    olha = 0
    const de = giroDela
    c.anima(0.45, (k) => (giroDela = de + (CANTANDO - de) * k), { fica: true })
  }

  // ---------- the page's pieces ----------
  const olhos = el("div", "t-olhos")
  const letra = el("div", "t-canto cortado")
  const spans = SILABAS.map((s, i) => el("span", PALAVRA.includes(i) ? "meio" : "", s))
  letra.append(...spans)
  const estado = el("div", "t-estado")
  hud.prepend(olhos)
  hud.append(letra, estado)
  let cantou = -1
  let inicio = 0
  /** The words as she sings them, by the room's clock. */
  function cantarNaTela() {
    if (jogo?.fase !== "anda") return
    const ms = performance.now() - inicio
    const i = jogo.canto.tempos.findLastIndex((x) => x <= ms)
    if (i === cantou) return
    cantou = i
    pulo = 1
    spans.forEach((s, k) => {
      s.classList.toggle("foi", k <= i)
      s.classList.toggle("agora", k === i)
    })
  }
  function porEstado(j) {
    const conta = (f) => j.corrida.filter(f).length
    const linha = (classe, texto, n) => {
      const p = el("p", `cortado ${classe}`, texto)
      p.append(el("b", "", n))
      return p
    }
    estado.replaceChildren(
      linha("", "Rodada", `${j.rodada}/${j.total}`),
      linha("", "Na pista", String(conta((p) => p.fora === null && p.chegou === null))),
      linha("passou", "Passaram", String(conta((p) => p.chegou !== null))),
      linha("fora", "Fora", String(conta((p) => p.fora !== null))),
    )
  }
  function limpar() {
    for (const e of [letra, estado, olhos]) mostrar(e, false)
    letra.classList.remove("virou")
    convidar(null)
    gritar("")
    alvo.visible = false
  }

  // ---------- the shots ----------
  const meioDaPista = () => {
    const l = naPista()
    const zs = (l.length ? l : [...corrida.values()]).map(zDe)
    const xs = (l.length ? l : [...corrida.values()]).map((r) => r.x)
    if (!zs.length) return { frente: LARGADA, tras: LARGADA, x: MEIO, largo: 3 }
    return { frente: Math.max(...zs), tras: Math.min(...zs), x: (Math.min(...xs) + Math.max(...xs)) / 2, largo: Math.max(...xs) - Math.min(...xs) }
  }
  /** Their faces, as near as holds them all. */
  function rostos(mais = 0) {
    const m = meioDaPista()
    const fov = 32
    const d = Math.max(4.4, (m.largo + 1.5) / 2 / (Math.tan((fov * Math.PI) / 360) * 1.777)) + mais
    return [[m.x * 0.8 - 0.4, 1.55 + d * 0.1, m.frente + d], [m.x - 0.4, 0.8, m.frente - 1.2], fov]
  }
  const acompanhar = () => c.segue((cam, dt) => {
    const [o, a] = rostos()
    const k = 1 - Math.exp(-dt * 2.5)
    cam.olho.lerp(V(...o), k)
    cam.alvo.lerp(V(...a), k)
  })
  /** From behind them, low, and her over everybody. */
  function porTras() {
    const m = meioDaPista()
    // (at the start that's outside the gate: what's nearer than the yard isn't drawn, `atravessar`)
    return [[limitar(m.x + 1.9, -2, 2.4), 2.75, m.tras - 4.7], [limitar(m.x + 1.9, -2, 2.4) * 0.45 + 0.9, 1.75, BZ], 38]
  }
  const GERAL = [[-2.2, 2.9, 9.6], [1.15, 2.05, -2], 36]
  const ROSTO_DELA = [[1.2, 3.1, 8.6], [3.1, 3.3, 1.7], 30]

  const FASES = {
    chamada() {
      limpar()
      c.segue(null)
      podio.recolher()
      limparPocas()
      passaram = 0
      boneca.position.set(BX, 0, BZ)
      desvirar()
      campo?.valsa()
      plateia.humor("espera")
      convidar("Batatinha frita 1, 2, 3")
      c.desliza(...CONVITE, 1.1)
    },
    async anda(j) {
      limpar()
      podio.recolher()
      som?.pararLaco(0.3)
      desvirar()
      plateia.humor("atenta")
      inicio = j.fecha - j.canto.dura
      cantou = -1
      spans.forEach((s) => (s.className = s.className.replace(/foi|agora/g, "")))
      campo?.cantar(inicio, j.canto.tempos)
      mostrar(letra, true)
      porEstado(j)
      mostrar(estado, true)
      const total = j.canto.dura / 1000
      const passou = Math.max(0, (performance.now() - inicio) / 1000)
      // her, singing; then them; then from behind as the last word comes
      c.segue(null)
      if (passou < total * 0.3) {
        j.rodada % 2 ? c.corte(...GERAL) : c.corte(...ROSTO_DELA)
        const [o, a, f] = j.rodada % 2 ? GERAL : ROSTO_DELA
        c.desliza([o[0] + 0.5, o[1] - 0.2, o[2] - 0.9], a, f, total * 0.5, "linear")
        await c.espera(total * 0.36 - passou)
      }
      c.corte(...rostos(0.5))
      acompanhar()
      await c.espera(Math.max(0, total - 0.42 - (performance.now() - inicio) / 1000))
      c.segue(null)
      const [o, a, f] = porTras()
      c.corte(o, a, f)
      c.desliza([o[0] + 0.25, o[1] - 0.1, o[2] + 0.35], a, f - 3, 2.2, "linear")
    },
    async parada(j) {
      limpar()
      mostrar(estado, true)
      porEstado(j)
      spans.forEach((s, i) => (s.classList.add("foi"), s.classList.toggle("agora", i === 8)))
      letra.classList.add("virou")
      mostrar(letra, true)
      mostrar(olhos, true)
      plateia.humor("tensa", 0.2)
      virar()
      campo?.varre()
      const dura = Math.max(0.5, ((j.fecha ?? performance.now()) - performance.now()) / 1000)
      await c.espera(0.55)
      mostrar(letra, false)
      await c.espera(Math.min(0.9, dura * 0.3))
      // along their faces, nobody breathing
      const [o, a, f] = rostos(-0.4)
      c.corte([o[0] - 0.7, o[1] - 0.25, o[2]], [a[0] - 0.5, a[1], a[2]], f)
      c.desliza([o[0] + 0.7, o[1] - 0.25, o[2]], [a[0] + 0.5, a[1], a[2]], f, dura, "linear")
    },
    async tiros(j) {
      mostrar(letra, false)
      mostrar(estado, true)
      const r = j.resultado
      const pegos = r.fora.map((l) => corrida.get(l)).filter((x) => x && x.onde === "pista")
      const tarde = r.tarde.map((l) => corrida.get(l)).filter((x) => x && x.onde === "pista")
      if (pegos.length) {
        // one at a time while there's time for it; a crowd goes faster
        const ritmo = limitar(3.4 / pegos.length, 0.26, 1)
        for (const x of pegos) x.caindo = true
        for (const x of pegos) await eliminar(x, ritmo, pegos.length)
        som?.oh(0.7)
      } else if (!tarde.length) {
        olha = 0.4
        gritar(um(["Ninguém se mexeu!", "Todo mundo virou estátua!"]), "ganhou", 1500)
        som?.aplauso(2, 0.5)
        await c.espera(0.7)
      }
      if (tarde.length) {
        await c.espera(0.5)
        gritar("Acabou o tempo!", "virou", 1700)
        campo?.alarme()
        c.desliza(...rostos(0.8), 0.5)
        for (const x of tarde) x.caindo = true
        await c.espera(1.2)
        for (const x of tarde) acertar(x), await c.espera(0.09)
        som?.oh(0.9)
      }
      porEstado(j)
      await c.espera(pegos.length || tarde.length ? 1 : 0.5)
      mostrar(olhos, false)
      desvirar()
      // up, and off to watch
      for (const x of [...pegos, ...tarde]) {
        const a = ator(x.p.login)
        x.caindo = false
        if (!a) continue
        a.tocar("levantar_do_chao", { uma: true, vel: 1.9, depois: () => cair(x, a) })
      }
      await c.espera(pegos.length || tarde.length ? 1.5 : 0.3)
      sala.acao(j.acabou ? "mostrar" : "comecar")
    },
    async fim(j) {
      limpar()
      c.segue(null)
      campo?.calar()
      desvirar()
      campo?.valsa()
      plateia.humor("festa", 0.3)
      for (let t = 0; t < 40 && ![...j.podio, ...j.resto].slice(0, 3).every(ator); t++) await c.espera(0.1)
      for (const a of plateia.atores()) a.solto = false
      // she comes to stand behind whoever is left
      boneca.position.set(MEIO + 0.1, 0, -3.1)
      boneca.rotation.y = 0
      giroDela = 0
      const outros = [...j.podio.slice(3), ...j.resto].slice(0, 18)
      if (!j.podio.length) return ninguem(j)
      const tres = j.podio.slice(0, 3)
      for (const l of outros) ator(l) && pintar(ator(l), j.resto.includes(l))
      await podio.montar(tres, outros)
      await podio.subir(tres)
      som?.fanfarra()
      som?.delirio(8)
      gritar(j.podio.length > 1 ? `${j.podio.length} sobreviveram!` : `${j.podio[0]} sobreviveu!`, "ganhou", 4200)
      for (let k = 0; k < 3; k++) {
        c.confete({ x: MEIO, y: 4.6, z: 0.8, w: 7, d: 2.5, n: 110 })
        await c.espera(1.1)
      }
      await podio.retratar(tres, outros, foto)
      for (let k = 0; k < 6; k++) {
        await c.espera(sorte(1, 1.8))
        c.confete({ x: MEIO, y: 4.6, z: 0.8, w: 7, d: 2.5, n: 40 })
      }
    },
  }
  /** Nobody made it: her, pleased, and those who fell at her feet; who got furthest is said. */
  async function ninguem(j) {
    olha = 1
    viradaEm = c.relogio.t + 1e6
    c.corte([MEIO, 3.3, 3.4], [MEIO, 3.5, -3], 34)
    c.desliza([MEIO, 3.3, 2.2], [MEIO, 3.6, -3], 34, 2.6, "linear")
    campo?.vira()
    gritar("Ninguém sobreviveu", "virou", 2600)
    som?.susto(0.8)
    const longe = j.resto.slice(0, 15)
    const de = new Map(j.corrida.map((p) => [p.login, p]))
    longe.forEach((l, i) => {
      const a = ator(l)
      if (!a) return
      pintar(a, true)
      a.onde = "podio"
      // rows of five, each one's people in the gaps of the row before
      const fila = Math.floor(i / 5)
      const n = Math.min(5, longe.length - fila * 5)
      const dx = ((i % 5) - (n - 1) / 2) * 0.86 + (fila % 2 && n === 5 ? 0.43 : 0)
      plateia.pular(a, V(MEIO + dx, 0, 1.2 - fila * 0.9), { giro: -dx * 0.07, atraso: i * 0.05, cara: "triste" }).then((ok) => ok && a.tocar(um(["inconformado", "emburrado", "reclamar"]), { exp: "triste", de: sorte(0, 1) }))
      etiquetas.por(a, l, { classe: "caiu miuda" })
    })
    await c.espera(2.7)
    const quadro = [[MEIO, 2.3, 9.6], [MEIO, 1.55, 0], 24]
    c.desliza(...quadro, 1.2)
    const p = de.get(longe[0])
    if (p) gritar(`${p.login} foi mais longe: ${Math.min(99, Math.floor((p.andou / j.pista) * 100))}%`, "ganhou", 3600)
    await c.espera(3.7)
    gritar("Olha a foto!", "ganhou", 1500)
    await c.espera(1.4)
    await foto?.({ gente: longe.map((login, i) => ({ a: ator(login), login, lugar: null, embaixo: i < 7 })).filter((x) => x.a), pose: false })
  }
  function acertar(x) {
    const a = ator(x.p.login)
    campo?.tiro()
    if (!a) return
    const p = V(a.pos.x, a.altura * 0.45, a.pos.z + 0.25)
    c.estouro(p, { n: 42, forca: 2.6, cima: 3, k: 0.9, vida: 0.9, peso: 8, cores: ["#ff5fa8", "#ff8fc4", "#e0408a", "#ffb7d9"] })
    poca(a.pos)
    pintar(a, true)
    etiquetas.por(a, `${num(x.p.numero)} eliminado`, { classe: "caiu", seg: 2.2 })
    a.cara("gole").tocar("desmaiado", { uma: true, vel: 1.25, transicao: 0.08 })
  }
  async function eliminar(x, ritmo, quantos) {
    const a = ator(x.p.login)
    if (!a) return
    if (quantos < 5) c.desliza([a.pos.x * 0.85 + 0.4, 1.7, a.pos.z + 4.6], [a.pos.x, 0.85, a.pos.z], 32, Math.min(0.35, ritmo * 0.5), "sai")
    alvo.a = a
    alvo.em = c.relogio.t
    alvo.visible = true
    campo?.mira()
    a.cara("grito2")
    await c.espera(0.5 * ritmo)
    alvo.visible = false
    acertar(x)
    c.treme(0.8)
    await c.espera(0.55 * ritmo)
  }

  const degraus = set.de("degrau").sort((a, b) => a.lugar - b.lugar)
  const podio = criarPodio({ c, som, plateia, etiquetas, gritar, ator, grupo: set.soltos.podio_campo, degraus, x: MEIO, z: -0.1, poeira: (p) => areia(p, 5) })

  // the heart, while she looks; and the room's clock
  let bateu = 0
  c.aCada((dt, t) => {
    if (jogo?.fase === "parada" && t - bateu > 0.62) {
      bateu = t
      campo?.coracao()
    }
  })
  let fecho = 0
  let visto = ""
  return {
    mudou(j) {
      const nova = jogo?.id !== j.id
      jogo = j
      if (nova) corrida.clear(), (passaram = 0)
      const agora = `${j.id}:${j.rodada}:${j.fase}`
      const outra = agora !== visto
      if (outra) {
        visto = agora
        c.fase()
        clearTimeout(fecho)
        if (j.fase === "anda") for (const r of corrida.values()) (r.anda = false), (r.caindo = false)
        if (j.fase === "anda") raias(naPista(), false)
        // at the turn by the clock; then what the last finger said has time to come
        if (j.fase === "anda" || j.fase === "parada") fecho = setTimeout(() => sala.acao("fechar"), Math.max(0, j.fecha - performance.now()) + (j.fase === "parada" ? CHEGANDO : 0))
      }
      porCorrida(j)
      if (outra) FASES[j.fase]?.(j)
      else if (j.fase === "anda" || j.fase === "parada") porEstado(j)
    },
    recado(m) {
      if (m.t !== "passo") return
      const r = corrida.get(m.login)
      if (r) r.anda = Boolean(m.anda)
    },
    gente: (l) => plateia.gente(l, [...corrida.keys()]),
    lobby: CONVITE,
    vazio() {
      visto = ""
      jogo = null
      c.fase()
      c.segue(null)
      clearTimeout(fecho)
      campo?.calar()
      limpar()
      limparPocas()
      podio.recolher()
      boneca.position.set(BX, 0, BZ)
      boneca.rotation.y = CANTANDO
      desvirar()
      for (const l of corrida.keys()) {
        const a = ator(l)
        if (a) etiquetas.por(a, null), pintar(a, false), plateia.casa(a)
      }
      corrida.clear()
      passaram = 0
      plateia.humor("espera")
      convidar("Entra pra jogar")
      c.corte(...this.lobby)
      campo?.valsa()
    },
    descartar() {
      clearTimeout(fecho)
      campo?.fechar()
      som?.pararLaco()
      for (const m of placas.values()) m.map.dispose(), m.dispose()
      hud.replaceChildren()
    },
  }
}
