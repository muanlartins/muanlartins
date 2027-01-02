// The Pista da maldade on the screen (stream/maldade.html): the track built from the baked pieces over the rules
// (maldade/regras.js), him running it, the viewers up on the balcony, and each death shown as its author's. For now the
// viewers are robots who leave their traps at random; the room's phones come later.
import { criarCena3d, limitar, sorte, um } from "./cena3d.js"
import { abrirSom } from "./som.js"
import { criarGrito, el, mostrar } from "./tela.js"
import { criarControle } from "./maldade/controle.js"
import { ALTO, CEDE, LARGO, PASSO, TIPOS, angulo, bala, espinho, montar, nascer, passo, por, serra, serve } from "./maldade/regras.js"
import { caminho, passa } from "./maldade/robo.js"
import { criarRetratos } from "./maldade/retratos.js"
import { sonsDaPista } from "./maldade/som.js"

const LOGINS = ["exp0nja", "leila_m_30", "o_jkxss", "mukkinhas", "neilahm", "duolinggoo", "hartzws", "lucca_3098", "lufe", "jpmartins_1", "camiscf", "tiago_dantty", "woody_fdp", "spike32001"]
const VIGA = 7.42 // the beam's underside
const FESTA = [["vibrar", "grito"], ["alegria", "riso"], ["musculos", "confiante"], ["pular_de_alegria", "grito"], ["rir", "riso"]]
const CALMA = [["em_pe", "sorriso"], ["trocar_peso", "confiante"], ["conversar", "sorriso"], ["bater_palmas", "sorriso"], ["trocar_peso", "neutro"]]
const CORACAO = '<svg viewBox="0 0 26 30"><path fill="#b53031" d="M4 2h6l3 4 3-4h6l4 5v8L13 29 0 15V7z"/></svg>'

export async function abrirPista({ canvas, hud, api, eu, quantos = 12, vidas: VIDAS = 10, rodadas = 4, volume = 1, robo = null }) {
  const c = criarCena3d({ canvas, api })
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const set = await c.cenario("maldade")
  const ler = criarControle()
  const novo = (nome, x = 0, y = 0, z = 0) => {
    const m = set.soltos[nome].clone()
    m.position.set(x, y, z)
    return m
  }
  let pista = montar()
  const SALAS = pista.roteiro.length
  for (let i = -1; i <= SALAS; i++) c.cena.add(novo("modulo_piscina", i * LARGO + 8), novo("modulo_fundo", i * LARGO + 8))
  const portal = novo("portal", pista.largo - 1.3, 1)
  c.cena.add(portal)
  for (let s = 1; s < SALAS; s++) c.cena.add(novo("bandeira", s * LARGO + 0.5, 1, -0.55))

  // ---------- the sound: from the first touch on ----------
  let som = null
  let sons = null
  const acordar = async () => {
    if (som) return void som.ctx.resume()
    som = await abrirSom({ volume })
    sons = sonsDaPista(som)
    estado === "correndo" ? sons.correr() : sons.armar()
  }
  for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => acordar().catch((e) => console.warn("Pista: sem som", e)), { once: !robo })

  // ---------- the blocks ----------
  let blocos = null
  function construir() {
    blocos?.removeFromParent()
    blocos = new THREE.Group()
    const falso = new Set(pista.armadilhas.filter((a) => a.tipo === "falso").map((a) => (a.x - 0.5) * 64 + a.y - 1))
    const cheio = (x, y) => x < pista.largo && pista.solidos.has(x * 64 + y) && !falso.has(x * 64 + y)
    for (let y = 0; y < ALTO; y++)
      for (let x = 0; x < pista.largo; x++) {
        if (!cheio(x, y)) continue
        let n = 1
        while (n < 4 && cheio(x + n, y)) n++
        blocos.add(novo(`bloco${n}`, x, y + 1))
        const s = new THREE.Mesh(new THREE.PlaneGeometry(n, 1.46).rotateX(-Math.PI / 2), sombra)
        s.position.set(x + n / 2, y + 1.006, 0)
        s.receiveShadow = true
        blocos.add(s)
        if (!y) for (let i = 0; i < n; i++) blocos.add(novo("saia", x + i + 0.5))
        x += n - 1
      }
    c.cena.add(blocos)
  }
  const chao = c.sombras({ w: 1, d: 1, y: -9, forca: 0.42, luz: [1, 9, 3], alcance: 9 })
  const sombra = chao.material
  const sol = c.cena.userData.sol
  construir()

  // ---------- the traps ----------
  const rotulos = el("div")
  hud.append(rotulos)
  const postas = new Map() // place → { a, g, quadro(t), e }
  const perto = (x) => limitar(1 - Math.abs(x - j.x) / 9)
  const FAZ = {
    espinho(a, g) {
      const e = novo("espinhos")
      g.add(novo("espinho_base"), e)
      let antes = 0
      return (t) => {
        const k = espinho(a, t)
        e.position.y = 0.05 + (k - 1) * 0.42
        if (k > 0.5 && antes <= 0.5 && perto(a.x)) sons?.espinho(perto(a.x))
        antes = k
      }
    },
    falso(a, g) {
      const m = novo("falso")
      g.add(m)
      return (t) => {
        const q = j.pisados[a.lugar] === undefined ? -1 : t - j.pisados[a.lugar]
        const cai = Math.max(0, q - CEDE)
        m.position.set(q > 0 && !cai ? Math.sin(t * 90) * 0.025 : 0, -cai * cai * 15, 0)
        m.rotation.z = cai * 1.6
        m.visible = m.position.y > -6
      }
    },
    mola(a, g) {
      const esp = novo("mola", 0, 0.07)
      const tampo = novo("mola_tampo")
      g.add(novo("mola_base"), esp, tampo)
      return () => {
        const q = c.relogio.t - (postas.get(a.lugar)?.saltou ?? -9)
        const h = 0.14 + (q < 1 ? 0.75 * Math.exp(-q * 5) * Math.abs(Math.cos(q * 16)) : 0)
        esp.scale.y = h
        tampo.position.y = 0.07 + h
      }
    },
    martelo(a, g) {
      const m = novo("martelo", 0, 1)
      const h = novo("haste", 0, 1)
      h.scale.y = VIGA - a.y - 1
      g.add(m, h, novo("suporte", 0, 0.9))
      let antes = 0
      return (t) => {
        m.rotation.z = angulo(a, t)
        if (antes * m.rotation.z < 0 && perto(a.x)) sons?.vulto(perto(a.x))
        antes = m.rotation.z
      }
    },
    serra(a, g) {
      const m = novo("serra")
      const h = novo("haste", 0, 0.65, -0.13)
      h.scale.y = VIGA - a.y - 0.65
      g.add(novo("trilho", 0, -0.75), h, m)
      return (t) => {
        m.position.y = serra(a, t).y - a.y
        m.rotation.z = -t * 13
      }
    },
    canhao(a, g) {
      const m = novo("canhao", 0, 0, -0.35)
      if (a.lado < 0) m.rotation.y = Math.PI
      const b = novo("bala")
      g.add(m, b)
      let antes = null
      let coice = 0
      return (t, dt) => {
        const q = bala(a, t)
        b.visible = Boolean(q)
        if (q) {
          b.position.set(q.x - a.x, q.y - a.y, -0.35 * limitar(1.6 - Math.abs(q.x - a.x)))
          b.rotation.z = -a.lado * t * 9
          if (!antes) {
            coice = 1
            if (Math.abs(a.x - j.x) < 11) {
              sons?.tiro(Math.max(0.25, perto(a.x)))
              c.estouro(V(a.x + a.lado * 0.55, a.y + 0.42, -0.2), { n: 9, forca: 1.2, cima: 0.9, peso: -0.6, vida: 0.5, cores: ["#eef1fb", "#9fb0e6", "#ffc94d"], k: 1.5 })
            }
          }
        }
        antes = q
        coice *= Math.exp(-dt * 7)
        m.position.x = -a.lado * 0.2 * coice
      }
    },
  }
  function mostrarArmadilha(a, { ja = false, i = 0 } = {}) {
    const g = new THREE.Group()
    g.position.set(a.x, a.y, 0)
    const e = el("div", "m-dono nova", a.dono)
    rotulos.append(e)
    const p = { a, g, e, quadro: FAZ[a.tipo](a, g), saltou: -9 }
    postas.set(a.lugar, p)
    c.cena.add(g)
    if (a.tipo === "falso") construir()
    if (ja) return
    c.anima(0.4, (k) => g.scale.setScalar(Math.max(0.01, k)), { suave: "mola", fica: true })
    sons?.armou(i)
    festejar(gente.get(a.dono))
  }
  const ALTURA = { c: -0.5, a: 1.3, l: 1.0 }
  const ponto = V(0, 0, 0)
  c.depois(() => {
    for (const { a, e } of postas.values()) {
      const some = modo === "corte" || Math.abs(a.x - c.cam.alvo.x) > 8 || estado === "abertura" || estado === "fim"
      const op = some ? 0 : estado === "correndo" ? limitar(1.5 - Math.abs(a.x - j.x) / 5) : 1
      e.style.opacity = op
      if (!op) continue
      e.classList.toggle("nova", a.rodada === rodada)
      const q = c.naTela(ponto.set(a.x, a.y + ALTURA[TIPOS[a.tipo].lugar], 0.75))
      e.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -50%)`
    }
  })

  // ---------- the viewers, on their balcony: always at the stretch he's in ----------
  const lugares = set.de("lugar").sort((a, b) => a.fila - b.fila || Math.abs(a.x) - Math.abs(b.x))
  const gente = new Map()
  const foco = V(0, 1, 0)
  let salaDeles = 0
  let corridas = 0
  function animar(a, lista, seg = sorte(3.5, 8)) {
    const [clipe, exp] = um(lista)
    a.cara(exp).tocar(clipe, { de: sorte(0, 1.5), vel: sorte(0.9, 1.12), transicao: 0.35 })
    a.vida = c.relogio.t + seg
  }
  const festejar = (a) => a && !a.corre && animar(a, FESTA, sorte(1.6, 2.8))
  const nomes = LOGINS.filter((l) => l !== eu).slice(0, Math.min(quantos, lugares.length))
  const retratos = criarRetratos(c, nomes.length)
  const chegada = nomes.map(async (login, i) => {
    const a = await c.pessoa(login)
    if (!a) return
    const m = lugares[i]
    a.pos.set(LARGO / 2 + m.x, m.y, m.z)
    a.lugar = m
    a.luz = 0.92
    c.semSombra(a)
    a.olha(foco)
    gente.set(login, a)
    retratos.por(a, i)
    animar(a, CALMA)
  })
  /** They run along the balcony to stretch `s`, each in their own time. */
  function acompanhar(s, ja = false) {
    if (s === salaDeles && !ja) return
    salaDeles = s
    for (const a of gente.values()) {
      const de = a.pos.x
      const para = s * LARGO + LARGO / 2 + a.lugar.x
      const vez = (a.corre = ++corridas)
      if (ja || Math.abs(para - de) > 20) {
        a.pos.x = para
        a.corre = 0
        a.giro = 0
        a.olha(foco)
        animar(a, CALMA)
        continue
      }
      a.olha(null)
      c.anima(Math.abs(para - de) / sorte(6, 8), (k) => {
        if (vez !== a.corre) return
        if (a.clipe !== "correr") a.cara("grito").tocar("correr", { vel: sorte(1.1, 1.3) })
        a.pos.x = de + (para - de) * k
        a.giro = k < 1 ? (Math.sign(para - de) * Math.PI) / 2 : 0
        if (k >= 1) (a.corre = 0), a.olha(foco), animar(a, CALMA)
      }, { suave: "linear", atraso: sorte(0, 0.7), fica: true })
    }
  }

  // ---------- him ----------
  let j = nascer()
  let t = 0
  let sobra = 0
  let estado = "abertura" // armando · correndo · morte · chegou · fim
  let modo = "segue" // the camera: segue · passeia · corte
  let rodada = 0
  let vidas = VIDAS
  let contas = new Map() // viewer → how many times they got him
  const ele = (await c.pessoa(eu)) ?? (await c.pessoa("lufe"))
  ele.raiz.rotation.order = "ZYX"
  ele.raiz.visible = true
  ele.cara("confiante")
  let giraZ = 0
  let pose = ""
  const posar = (nome, o) => pose !== nome && ((pose = nome), ele.tocar(nome, o))
  const pe = () => V(j.x, j.y + 0.05, 0.1)
  function vestirPose(dt) {
    ele.pos.set(j.x, j.y, 0)
    const quer = j.olha > 0 ? 1.3 : -1.3
    ele.giro += (quer - ele.giro) * (1 - Math.exp(-dt * 22))
    ele.solto = !j.chao
    const inclina = j.arranco > 0 ? -0.42 * j.olha : 0
    giraZ += (inclina - giraZ) * (1 - Math.exp(-dt * 24))
    ele.raiz.rotation.z = giraZ
    if (!j.chao || j.arranco > 0) posar("pulo_ar", { transicao: 0.08 })
    else if (Math.abs(j.vx) > 0.6) posar("correr", { vel: 1.25, transicao: 0.1 })
    else posar("em_pe", { transicao: 0.16 })
  }

  // ---------- the robot's hands, to try the page alone ----------
  let plano = null
  let passosDoPlano = 0
  function planejar() {
    if (robo !== "certo") return
    plano = caminho(pista, j.sala, { inicio: t })
    passosDoPlano = 0
  }
  function maosDoRobo() {
    if (robo === "torto") return { dx: 1, pulo: true, pulou: Math.random() < 0.014, arrancou: Math.random() < 0.004 }
    const m = plano?.[Math.floor(passosDoPlano / 12)]
    const ja = passosDoPlano++ % 12 === 0
    if (!m) return { dx: 0, pulo: false, pulou: false, arrancou: false }
    return { dx: m.dx, pulo: m.b === "pula" || m.b === "segura", pulou: m.b === "pula" && ja, arrancou: m.b === "arranca" && ja }
  }

  // ---------- each frame ----------
  let chamar = null // who waits for a press
  const apertou = () => new Promise((ok) => (chamar = ok))
  let maos = { dx: 0, pulo: false, pulou: false, arrancou: false }
  c.aCada((dt) => {
    const m = ler()
    if (chamar && (m.algo || m.pulou)) chamar(), (chamar = null)
    if (estado === "correndo") maos = { ...m, pulou: m.pulou || maos.pulou, arrancou: m.arrancou || maos.arrancou }
    sobra = Math.min(sobra + dt, 0.1)
    while (sobra >= PASSO) {
      sobra -= PASSO
      if (estado === "correndo") {
        const e = robo ? maosDoRobo() : maos
        const ev = passo(pista, j, e, t)
        maos = { ...maos, pulou: false, arrancou: false }
        for (const n of ev) ACONTECEU[n]?.()
      }
      t += PASSO
    }
    for (const p of postas.values()) p.quadro(t, dt)
    if (estado === "correndo" || estado === "armando" || estado === "abertura") vestirPose(dt)
    foco.set(j.x, j.y + 0.6, 0)
    for (const a of gente.values()) if (!a.corre && c.relogio.t > a.vida) animar(a, CALMA)
    retratos.quadro(dt)
    sol.position.set(c.cam.alvo.x + 1, 11, 3)
    sol.target.position.set(c.cam.alvo.x, 1, 0)
  })
  const centro = (x) => limitar(x, 6.4, pista.largo - 6.4)
  let camX = centro(0)
  let camY = 0
  let frente = 1
  function filmar(x, y = 0) {
    c.cam.fov = 28
    c.cam.olho.set(x, 4.5 + y, 14.9)
    c.cam.alvo.set(x, 3.15 + y, 0)
  }
  c.segue((cam, dt) => {
    if (modo !== "segue") return
    frente += ((estado === "correndo" ? j.olha : 1) * 1.5 - frente) * (1 - Math.exp(-dt * 2.2))
    camX += (centro(j.x + frente) - camX) * (1 - Math.exp(-dt * 7))
    camY += (limitar(j.y - 3, 0, 1.2) * 0.6 - camY) * (1 - Math.exp(-dt * 3))
    filmar(camX, camY)
  })

  const po = (n, o = {}) => c.estouro(pe(), { n, forca: 1.3, cima: 0.8, peso: 2, vida: 0.4, cores: ["#eef1fb", "#c9d5fb"], k: 0.9, ...o })
  const espuma = (x) => c.estouro(V(x, -0.55, 0.3), { n: 46, forca: 2.6, cima: 5, peso: 12, vida: 1.2, k: 3, cores: ["#2f62f5", "#c9d5fb", "#6f93fb", "#ffcf5c"] })
  const ACONTECEU = {
    pulo: () => (sons?.pulo(), po(6)),
    pouso: () => (sons?.pouso(), po(5)),
    arranco: () => (sons?.arranco(), po(12, { forca: 2, cima: 1.2 })),
    cede: () => sons?.cede(),
    mola() {
      sons?.mola()
      const p = postas.get(j.culpa?.lugar)
      if (p) p.saltou = c.relogio.t
      ele.cara("grito2")
      festejar(gente.get(j.culpa?.dono))
    },
    sala() {
      sons?.sala()
      acompanhar(j.sala)
      if (robo === "certo") j = nascer(j.sala)
      planejar()
    },
    morte: () => void morrer(),
    fim: () => void chegar(),
  }

  // ---------- the page ----------
  const gritar = criarGrito(hud)
  const topo = el("div", "m-topo cortado")
  const culpa = el("div", "m-culpa cortado")
  const carta = el("div", "m-carta cortado")
  const pe_ = el("div", "m-pe")
  const qVidas = el("div", "m-caixa m-vidas cortado")
  const qRodada = el("div", "m-caixa cortado")
  const qViloes = el("div", "m-caixa m-viloes cortado")
  pe_.append(qVidas, qRodada, qViloes)
  hud.append(pe_, topo, culpa, carta)
  const placar = () => [...contas].sort((a, b) => b[1] - a[1])
  function atualizarPe() {
    qVidas.innerHTML = CORACAO
    qVidas.append(el("b", "", String(vidas)), vidas === 1 ? "vida" : "vidas")
    qRodada.textContent = `Rodada ${Math.max(1, rodada)} de ${rodadas}`
    qViloes.replaceChildren(...placar().slice(0, 3).map(([n, k]) => {
      const s = el("span", "", n)
      s.append(el("b", "", String(k)))
      return s
    }))
  }
  atualizarPe()

  const dormir = (s) => new Promise((ok) => setTimeout(ok, s * 1000))
  /** `s` seconds, or less if he presses (after `minimo`). */
  const ateApertar = async (s, minimo = 0.4) => {
    await dormir(minimo)
    await Promise.race([dormir(s - minimo), apertou()])
    chamar = null
  }
  async function morrer() {
    estado = "morte"
    const m = j.morto
    vidas--
    if (m.dono) contas.set(m.dono, (contas.get(m.dono) ?? 0) + 1)
    atualizarPe()
    qVidas.classList.remove("perdeu")
    void qVidas.offsetWidth
    qVidas.classList.add("perdeu")
    ele.solto = true
    if (m.como === "queda") {
      espuma(j.x)
      som?.espuma(0.6)
      ele.raiz.visible = false
    } else {
      // hit: a moment held, then he's thrown off the track, into the foam in front of it
      sons?.pancada()
      c.treme(3)
      c.estouro(V(j.x, j.y + 0.5, 0.3), { n: 26, forca: 3, cima: 3, peso: 7, vida: 0.7, k: 1.6, cores: ["#ffc94d", "#ffffff", "#ff5a4a"] })
      ele.cara("grito2").tocar("pulo_ar", { transicao: 0.05 })
      pose = ""
      c.relogio.ritmo = 0.12
      await dormir(0.13)
      c.relogio.ritmo = 1
      const de = ele.pos.clone()
      const lado = -j.olha
      c.anima(0.85, (_, k) => {
        const s = k * 0.85
        ele.pos.set(de.x + lado * 2.1 * s, de.y + 6.5 * s - 13 * s * s, 1.7 * Math.min(1, k * 1.5))
        ele.raiz.rotation.z = -lado * k * 9
      }, { suave: "linear" }).then(() => {
        if (!ele.raiz.visible || estado !== "morte") return
        ele.raiz.visible = false
        espuma(ele.pos.x)
        som?.espuma(0.5)
      })
    }
    const dono = m.dono && gente.get(m.dono)
    som?.[m.dono ? "rugido" : "oh"]?.(...(m.dono ? [2.6, 0.5] : [0.7]))
    await dormir(m.como === "queda" ? 0.35 : 0.6)
    for (const a of gente.values()) if (a !== dono) setTimeout(() => festejar(a), Math.random() * 500)
    const tipo = m.como === "queda" ? m.por : m.como
    culpa.replaceChildren(el("p", "", tipo ? `${TIPOS[tipo].nome} de` : "Ninguém te empurrou"), el("b", "", m.dono ?? "Caiu sozinho"))
    mostrar(culpa, true)
    if (dono) {
      dono.corre = 0
      dono.pos.x = salaDeles * LARGO + LARGO / 2 + dono.lugar.x
      dono.giro = 0
      festejar(dono)
      dono.vida = c.relogio.t + 3
      modo = "corte"
      retratos.aoVivo(true)
      const p = dono.pos
      dono.olha(V(p.x, p.y + 0.8, p.z + 3))
      c.corte([p.x + 0.4, p.y + 0.95, p.z + 2.6], [p.x, p.y + 0.4, p.z], 33)
      c.desliza([p.x + 0.12, p.y + 0.9, p.z + 2.05], [p.x, p.y + 0.42, p.z], 33, 1.6, "sai")
      await ateApertar(1.8)
    } else await ateApertar(1.0, 0.3)
    mostrar(culpa, false)
    if (vidas <= 0) return encerrar(false)
    renascer(j.sala)
  }
  function renascer(sala) {
    c.fase()
    j = nascer(sala)
    giraZ = 0
    ele.raiz.visible = true
    ele.cara("confiante")
    modo = "segue"
    retratos.aoVivo(false)
    for (const a of gente.values()) a.olha(foco)
    camX = centro(j.x + 1.5)
    camY = 0
    frente = 1.5
    acompanhar(sala)
    maos = { dx: 0, pulo: false, pulou: false, arrancou: false }
    estado = "correndo"
    planejar()
  }
  let resolver = null
  async function chegar() {
    estado = "chegou"
    pose = ""
    ele.solto = false
    ele.giro = 0.2
    ele.raiz.rotation.z = 0
    ele.cara("grito").tocar("vibrar")
    som?.fanfarra()
    c.confete({ x: j.x - 2, y: 5, z: 1, w: 12, n: 260 })
    for (const a of gente.values()) a.cara("triste").tocar(um(["inconformado", "emburrado", "reclamar"])), (a.vida = c.relogio.t + 3)
    if (rodada >= rodadas) return await dormir(2.6), encerrar(true)
    vidas += 2
    atualizarPe()
    gritar("Passou!", "", 1500)
    await ateApertar(2.6, 1)
    resolver()
  }
  function encerrar(venceu) {
    estado = "fim"
    modo = "segue"
    retratos.aoVivo(false)
    sons?.armar()
    const l = el("ol")
    placar().slice(0, 5).forEach(([n, k]) => {
      const li = el("li", "", n)
      li.append(el("b", "", k === 1 ? "1 vez" : `${k} vezes`))
      l.append(li)
    })
    carta.replaceChildren(el("h1", "", venceu ? "Ele passou" : "A torcida venceu"), el("p", "", venceu ? `Sobraram ${vidas} vidas.` : `Parou na rodada ${rodada}, sala ${j.sala + 1} de ${SALAS}.`), ...(contas.size ? [el("p", "", "Quem mais pegou"), l] : []), el("p", "", "Aperte para jogar de novo"))
    mostrar(carta, true)
    if (!venceu) som?.delirio(6, 0.6), gente.forEach(festejar)
    resolver(true)
  }

  // ---------- a round ----------
  async function armar() {
    estado = "armando"
    j = nascer()
    ele.raiz.visible = true
    ele.cara("neutro")
    sons?.armar()
    topo.textContent = `Rodada ${rodada}: cada um deixa a sua armadilha`
    mostrar(topo, true)
    // one each, spread over the track, refused wherever they'd close it
    const novas = []
    const livres = pista.lugares.filter((l) => !pista.armadilhas.some((a) => a.lugar === l.id)).sort(() => Math.random() - 0.5)
    for (const dono of [...gente.keys()].sort(() => Math.random() - 0.5)) {
      // the emptiest stretches first
      const quantas = (s) => pista.armadilhas.filter((a) => a.sala === s).length
      livres.sort((a, b) => quantas(a.sala) - quantas(b.sala))
      for (let i = 0; i < livres.length; i++) {
        const l = livres[i]
        const tipos = Object.keys(TIPOS).filter((k) => serve(l, k))
        const com = por(pista, { lugar: l.id, tipo: um(tipos), dono, fase: Math.floor(Math.random() * 24) / 10 })
        if (!passa(com, l.sala)) continue
        pista = com
        livres.splice(i, 1)
        const a = pista.armadilhas.at(-1)
        a.rodada = rodada
        novas.push(a)
        break
      }
    }
    novas.sort((a, b) => a.x - b.x)
    modo = "passeia"
    acompanhar(0, true)
    const de = centro(0)
    const ate = centro(pista.largo)
    let i = 0
    let pulou = false
    const seg = 7.5
    const passeio = c.anima(seg, (k) => {
      if (pulou) return
      const x = de + (ate - de) * k
      filmar(x)
      acompanhar(limitar(Math.floor(x / LARGO), 0, SALAS - 1))
      while (i < novas.length && novas[i].x < x + 3) mostrarArmadilha(novas[i], { i: i++ })
    }, { suave: "linear" })
    await dormir(0.5)
    await Promise.race([passeio, apertou()])
    chamar = null
    pulou = true
    while (i < novas.length) mostrarArmadilha(novas[i++], { ja: true })
    mostrar(topo, false)
    acompanhar(0, true)
    renascer(0)
    sons?.correr()
    gritar("Vai!", "", 800)
  }
  async function partida() {
    pista = montar()
    for (const p of postas.values()) p.g.removeFromParent(), p.e.remove()
    postas.clear()
    construir()
    contas = new Map()
    vidas = VIDAS
    for (rodada = 1; rodada <= rodadas; rodada++) {
      const acabou = new Promise((ok) => (resolver = ok))
      atualizarPe()
      await armar()
      if (await acabou) return
    }
  }

  filmar(camX)
  c.ligar()
  ;(async () => {
    carta.replaceChildren(el("h1", "", "Pista da maldade"), el("p", "", "Cada rodada, cada viewer deixa mais uma armadilha."), el("p", "", "Setas ou direcional para correr. Espaço ou A para pular. X ou RT para arrancar."), el("p", "", "Carregando a torcida…"))
    mostrar(carta, true)
    await Promise.all(chegada)
    carta.lastChild.textContent = "Clique na tela para começar"
    for (;;) {
      if (robo) await dormir(1.2)
      else await dormir(0.6), await apertou()
      mostrar(carta, false)
      await partida()
    }
  })()
  return {
    c, postas, gente,
    ver: () => ({ estado, modo, rodada, vidas, sala: j.sala, x: j.x, y: j.y, fps: c.medida.fps, armadilhas: pista.armadilhas.length, contas: placar() }),
  }
}
