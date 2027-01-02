// The Pista da maldade on the screen (stream/maldade.html): the track built from the baked pieces over the rules
// (maldade/regras.js), one of them running it (him, or whoever he names the martyr), the viewers free on the balcony
// (maldade/torcida.js), and each death shown as its author's, with the assist of whose spring or tomato sent him there.
// For now the viewers are robots who leave their traps and throw at random; the room's phones come later.
import { criarCena3d, limitar, sorte, um } from "./cena3d.js"
import { abrirSom } from "./som.js"
import { criarGrito, el, mostrar } from "./tela.js"
import { criarControle } from "./maldade/controle.js"
import { ALTO, CEDE, DE_CIMA, LARGO, PASSO, TIPOS, VOO, angulo, arco, bala, espinho, montar, nascer, passo, pisoEm, por, serra, serve, sortear } from "./maldade/regras.js"
import { caminho, passa } from "./maldade/robo.js"
import { criarLuzes } from "./maldade/luzes.js"
import { criarRetratos } from "./maldade/retratos.js"
import { sonsDaPista } from "./maldade/som.js"
import { TAMANHO, criarTorcida } from "./maldade/torcida.js"

const LOGINS = ["exp0nja", "leila_m_30", "o_jkxss", "mukkinhas", "neilahm", "duolinggoo", "hartzws", "lucca_3098", "lufe", "jpmartins_1", "camiscf", "tiago_dantty", "woody_fdp", "spike32001"]
const VIGA = 7.42 // the beam's underside
const CORACAO = '<svg viewBox="0 0 26 30"><path fill="#b53031" d="M4 2h6l3 4 3-4h6l4 5v8L13 29 0 15V7z"/></svg>'

export async function abrirPista({ canvas, hud, api, eu, quantos = 12, vidas: VIDAS = 10, rodadas = 4, tempo: TEMPO = 80, volume = 1, robo = null }) {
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
  let pista = montar(sortear())
  const SALAS = pista.roteiro.length
  // what's behind the run steps back into the dark, so nothing there reads as a trap; the balcony keeps its light
  for (const nome of ["modulo_fundo_a", "modulo_fundo_b"])
    for (const m of [set.soltos[nome].material].flat()) {
      if (m.userData.fundo) continue
      m.userData.fundo = true
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLugar;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLugar = (modelMatrix * vec4(position, 1.0)).xyz;")
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLugar;").replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          float longe = (1.0 - smoothstep(3.9, 4.5, vLugar.y)) * smoothstep(-3.5, -4.6, vLugar.z);
          float cinza = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, cinza * vec3(0.55, 0.7, 1.5), 0.55) * 0.5 + vec3(0.004, 0.01, 0.045), longe);`,
        )
      }
      m.needsUpdate = true
    }
  for (let i = -1; i <= SALAS; i++) c.cena.add(novo("modulo_piscina", i * LARGO + 8), novo(i % 2 ? "modulo_fundo_b" : "modulo_fundo_a", i * LARGO + 8))
  const lampadas = []
  for (let i = -1; i <= SALAS; i++) for (const m of set.de(i % 2 ? "lampada_b" : "lampada_a")) lampadas.push({ x: i * LARGO + 8 + m.x, y: m.y, z: m.z })
  const luzes = criarLuzes(c, { lampadas: lampadas.sort((a, b) => a.x - b.x), largo: pista.largo })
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
      tampo.rotation.z = -a.lado * 0.3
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
    g.traverse((o) => o.isMesh && (o.castShadow = true))
    c.cena.add(g)
    if (a.tipo === "falso") construir()
    if (ja) return
    c.anima(0.4, (k) => g.scale.setScalar(Math.max(0.01, k)), { suave: "mola", fica: true })
    sons?.armou(i)
    torcida.reagir("festa", { so: a.dono })
  }
  const ALTURA = { c: -0.5, a: 1.3, l: 1.0 }
  const ponto = V(0, 0, 0)
  // a spring is mostly a pass: its arc is drawn, and its label says whose trap it sends him to
  const bolinha = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffd166", transparent: true, opacity: 0.85 }), 400)
  bolinha.frustumCulled = false
  bolinha.count = 0
  c.cena.add(bolinha)
  const MAT = new THREE.Matrix4()
  function ligarMolas() {
    for (const p of postas.values()) {
      if (p.a.tipo !== "mola") continue
      p.arco = arco(pista, p.a)
      const com = p.arco.parceiros.find((b) => b.dono !== p.a.dono)
      p.passe = com ?? null
      p.e.replaceChildren(p.a.dono, ...(com ? [el("i", "", `joga em ${com.dono}`)] : []))
    }
  }
  function arcos() {
    let n = 0
    for (const p of postas.values()) {
      if (!p.arco || modo === "corte" || Math.abs(p.a.x - c.cam.alvo.x) > 9 || (estado === "correndo" && Math.abs(p.a.x - j.x) > 5.5)) continue
      const corre = (c.relogio.t * 9) % 3
      p.arco.pontos.forEach(([x, y], i) => {
        if (n >= 400 || i < 2) return
        const k = (i + 3 - corre) % 3 < 1 ? 1.25 : 0.75
        bolinha.setMatrixAt(n++, MAT.makeScale(k, k, k).setPosition(x, y, 0.1))
      })
    }
    bolinha.count = n
    bolinha.instanceMatrix.needsUpdate = true
  }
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

  // ---------- the viewers, free on their balcony ----------
  const todos = [eu, ...LOGINS.filter((l) => l !== eu)].slice(0, Math.min(quantos, 14) + 1)
  const retratos = criarRetratos(c, todos.length)
  const torcida = criarTorcida({ c, retratos, largo: pista.largo })
  const donos = () => [...torcida.todos.keys()]

  // ---------- him ----------
  let j = nascer()
  let t = 0
  let sobra = 0
  let estado = "abertura" // armando · correndo · morte · chegou · fim
  let modo = "segue" // the camera: segue · passeia · corte
  let rodada = 0
  let vidas = VIDAS
  let contas = new Map() // viewer → how many times they got him
  let passes = new Map() // viewer → their assists
  let resta = TEMPO
  let tomates = []
  const prontos = new Map((await Promise.all(todos.map((l) => c.pessoa(l)))).filter(Boolean).map((a) => [a.login, a]))
  const ordem = [...prontos.keys()]
  let ele = null
  let giraZ = 0
  let pose = ""
  const mola = { k: 1, v: 0 } // his body's give: he stretches as he jumps, squashes as he lands
  /** `login` runs; whoever did goes up with the rest. */
  function nomear(login) {
    if (ele?.login === login) return
    const vaga = torcida.tirar(login)?.i ?? ordem.length - 1
    if (ele) {
      ele.raiz.rotation.set(0, 0, 0)
      ele.raiz.rotation.order = "XYZ"
      ele.solto = false
      torcida.por(ele, vaga)
    }
    ele = prontos.get(login)
    ele.raiz.rotation.order = "ZYX"
    ele.raiz.scale.setScalar(1)
    ele.raiz.visible = true
    ele.cara("confiante")
    pose = ""
  }
  ordem.slice(1).forEach((l, i) => torcida.por(prontos.get(l), i))
  nomear(ordem[0])
  const posar = (nome, o) => pose !== nome && ((pose = nome), ele.tocar(nome, o))
  const pe = () => V(j.x, j.y + 0.05, 0.1)
  function vestirPose(dt) {
    ele.pos.set(j.x, j.y, 0)
    const quer = j.olha > 0 ? 1.3 : -1.3
    ele.giro += (quer - ele.giro) * (1 - Math.exp(-dt * 22))
    ele.solto = !j.chao
    const inclina = j.arranco > 0 ? -0.42 * j.olha : 0
    giraZ += (inclina - giraZ) * (1 - Math.exp(-dt * 24))
    ele.raiz.rotation.z = giraZ + (j.tonto > 0 ? Math.sin(c.relogio.t * 22) * 0.2 : 0)
    mola.v += ((1 - mola.k) * 420 - mola.v * 19) * Math.min(dt, 0.03)
    mola.k = limitar(mola.k + mola.v * Math.min(dt, 0.03), 0.7, 1.3)
    ele.raiz.scale.set(2 - mola.k, mola.k, 2 - mola.k)
    if (j.tonto > 0) posar("apanhar_cabeca", { transicao: 0.05 })
    else if (!j.chao || j.arranco > 0) posar("pulo_ar", { transicao: 0.08 })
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
  let escolhe = null // on the first card: left and right pick who runs
  let eixo = 0
  let quase = 0
  let maos = { dx: 0, pulo: false, pulou: false, arrancou: false }
  c.aCada((dt) => {
    const m = ler()
    if (escolhe && m.dx && m.dx !== eixo) escolhe(m.dx)
    else if (chamar && (escolhe ? m.pulou || m.clicou : m.algo || m.pulou)) chamar(), (chamar = null)
    eixo = m.dx
    if (estado === "correndo") maos = { ...m, pulou: m.pulou || maos.pulou, arrancou: m.arrancou || maos.arrancou }
    sobra = Math.min(sobra + dt, 0.1)
    while (sobra >= PASSO) {
      sobra -= PASSO
      if (estado === "correndo") {
        const e = robo ? maosDoRobo() : maos
        const ev = passo(pista, j, e, t, 0, tomates)
        resta -= PASSO
        maos = { ...maos, pulou: false, arrancou: false }
        for (const n of ev) ACONTECEU[n]?.()
        if (resta <= 0 && estado === "correndo") esgotar()
      }
      t += PASSO
    }
    for (const p of postas.values()) p.quadro(t, dt)
    if (estado === "correndo" || estado === "armando" || estado === "abertura") vestirPose(dt)
    torcida.quadro(dt, { x: modo === "passeia" ? c.cam.alvo.x : j.x, y: j.y, vx: estado === "correndo" ? j.vx : modo === "passeia" ? 8 : 0, armadilhas: estado === "correndo" ? pista.armadilhas : [] })
    luzes.quadro(dt)
    arcos()
    relogio()
    atirarSozinhos(dt)
    porUmTriz()
    desenharTomates(dt)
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
    pulo: () => (sons?.pulo(), po(6), (mola.v = 5)),
    pouso: () => (sons?.pouso(), po(5), (mola.v = -5)),
    arranco: () => (sons?.arranco(), po(14, { forca: 2.4, cima: 1.2 }), (mola.v = -3), rastro()),
    tomate() {
      sons?.splat()
      c.treme(1.2)
      ele.cara("grito2")
      torcida.reagir("festa", { so: j.empurrao.dono })
      torcida.reagir("festa", { menos: j.empurrao.dono, parte: 0.5 })
    },
    cede: () => sons?.cede(),
    mola() {
      sons?.mola()
      const p = postas.get(j.culpa?.lugar)
      if (p) p.saltou = c.relogio.t
      mola.v = 9
      ele.cara("grito2")
      torcida.reagir("festa", { so: j.culpa?.dono })
    },
    sala() {
      sons?.sala()
      torcida.reagir("pena", { parte: 0.35 })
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
  const qTempo = el("div", "m-caixa m-tempo cortado")
  const qViloes = el("div", "m-caixa m-viloes cortado")
  pe_.append(qVidas, qRodada, qTempo, qViloes)
  hud.append(pe_, topo, culpa, carta)
  /** [viewer, times they got him, assists], the best first. */
  const placar = () => [...new Set([...contas.keys(), ...passes.keys()])].map((n) => [n, contas.get(n) ?? 0, passes.get(n) ?? 0]).sort((a, b) => b[1] * 2 + b[2] - a[1] * 2 - a[2])
  const conta = (k, p) => [k && (k === 1 ? "1 morte" : `${k} mortes`), p && (p === 1 ? "1 assistência" : `${p} assistências`)].filter(Boolean).join(" e ")
  let segAntes = null
  function relogio() {
    const s = Math.max(0, Math.ceil(resta))
    if (s === segAntes) return
    segAntes = s
    qTempo.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
    const aperta = s <= 15 && estado === "correndo"
    qTempo.classList.toggle("aperta", s <= 15)
    luzes.alarme(s <= 15 && estado !== "fim" ? 1 : 0)
    if (aperta) sons?.tique(s <= 5), qTempo.animate([{ scale: 1.22 }, { scale: 1 }], { duration: 320, easing: "ease-out" })
  }
  function atualizarPe() {
    qVidas.innerHTML = CORACAO
    qVidas.append(el("b", "", String(vidas)), vidas === 1 ? "vida" : "vidas")
    qRodada.textContent = `Rodada ${Math.max(1, rodada)} de ${rodadas}`
    qViloes.replaceChildren(...placar().slice(0, 3).map(([n, k, p]) => {
      const s = el("span", "", n)
      if (k) s.append(el("b", "", String(k)))
      if (p) s.append(el("em", "", `+${p}`))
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
    if (m.ajuda) passes.set(m.ajuda.dono, (passes.get(m.ajuda.dono) ?? 0) + 1)
    luzes.animo(1)
    tomates = []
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
    const dono = m.dono && torcida.todos.has(m.dono)
    som?.[m.dono ? "rugido" : "oh"]?.(...(m.dono ? [2.6, 0.5] : [0.7]))
    await dormir(m.como === "queda" ? 0.35 : 0.6)
    torcida.reagir("festa")
    const tipo = m.como === "queda" ? m.por : m.como
    culpa.replaceChildren(el("p", "", tipo ? `${NOME(tipo)} de` : "Ninguém empurrou"), el("b", "", m.dono ?? "Caiu sozinho"), ...(m.ajuda ? [el("p", "m-ajuda", `Assistência de ${m.ajuda.dono}, com ${m.ajuda.tipo === "mola" ? "a mola" : "um tomate"}`)] : []))
    mostrar(culpa, true)
    if (dono) {
      modo = "corte"
      retratos.aoVivo(true)
      const p = torcida.posar(m.dono, m.ajuda?.dono)
      const dois = m.ajuda ? 0.35 : 0
      c.corte([p.x + 0.5, p.y + 1.5, p.z + 3.5 + dois], [p.x, p.y + 0.88, p.z], 33)
      c.desliza([p.x + 0.15, p.y + 1.4, p.z + 2.3 + dois], [p.x, p.y + 0.96, p.z], 33, 1.6, "sai")
      await ateApertar(m.ajuda ? 2.3 : 1.7)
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
    luzes.animo(0)
    torcida.juntar(j.x)
    proximo = t + sorte(3.5, 6)
    camX = centro(j.x + 1.5)
    camY = 0
    frente = 1.5
    maos = { dx: 0, pulo: false, pulou: false, arrancou: false }
    estado = "correndo"
    planejar()
  }
  let resolver = null
  /** The clock ran out: the crowd's. */
  async function esgotar() {
    estado = "morte"
    resta = 0
    tomates = []
    som?.errado()
    gritar("Acabou o tempo", "", 1700)
    ele.raiz.rotation.z = 0
    ele.raiz.scale.setScalar(1)
    ele.solto = false
    ele.cara("triste").tocar("inconformado")
    pose = ""
    torcida.reagir("festa")
    await dormir(2)
    encerrar(false, "O tempo acabou.")
  }

  // ---------- what comes from above ----------
  const NOME = (tipo) => TIPOS[tipo]?.nome ?? "Tomate"
  const noAr = new Map() // tomato → its mesh and mark
  const mancha = (() => {
    const q = document.createElement("canvas")
    q.width = q.height = 128
    const x = q.getContext("2d")
    x.fillStyle = "#fff"
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * 6.3
      const d = i < 6 ? Math.random() * 14 : 18 + Math.random() * 34
      x.beginPath()
      x.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, i < 6 ? 22 : 11 - d * 0.14, 0, 7)
      x.fill()
    }
    return new THREE.CanvasTexture(q)
  })()
  const mira = (() => {
    const q = document.createElement("canvas")
    q.width = q.height = 128
    const x = q.getContext("2d")
    x.strokeStyle = "#fff"
    x.lineWidth = 11
    x.beginPath()
    x.arc(64, 64, 52, 0, 7)
    x.stroke()
    x.beginPath()
    for (const [a, b] of [[0, 1], [1, 0]]) x.moveTo(64 - a * 26, 64 - b * 26), x.lineTo(64 + a * 26, 64 + b * 26)
    x.stroke()
    return new THREE.CanvasTexture(q)
  })()
  const luar = (() => {
    const q = document.createElement("canvas")
    q.width = q.height = 64
    const x = q.getContext("2d")
    const d = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    d.addColorStop(0, "#fff")
    d.addColorStop(0.35, "rgba(255,255,255,.55)")
    d.addColorStop(1, "rgba(255,255,255,0)")
    x.fillStyle = d
    x.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(q)
  })()
  const deitado = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const adesivo = (map, cor, k) => {
    const m = new THREE.Mesh(deitado, new THREE.MeshBasicMaterial({ map, color: cor, transparent: true, depthWrite: false }))
    m.scale.setScalar(k)
    m.renderOrder = 2
    c.cena.add(m)
    return m
  }
  const tirar = (m) => (m.removeFromParent(), m.material.dispose?.())
  let proximo = Infinity
  let ids = 0
  const cansados = new Map()
  /** `login` throws a tomato at the floor by `x`. The mark shows at once: he has the flight's time to leave it. */
  async function jogarTomate(login, x) {
    const y = pisoEm(pista, x, j.y + 1)
    if (y === null || x < 1 || x > pista.largo - 3) return false
    const de = await torcida.atirar(login, x)
    if (!de || estado !== "correndo") return false
    const o = { id: ids++, dono: login, x, y, t, de }
    tomates.push(o)
    sons?.joga()
    return true
  }
  /** The robots': now and then one of them, at where he seems to be going. */
  function atirarSozinhos() {
    if (estado !== "correndo" || t < proximo) return
    proximo = t + sorte(4.5, 8)
    const livres = donos().filter((l) => (cansados.get(l) ?? -99) < t - 15)
    const quem = um(livres.length ? livres : donos())
    if (!quem) return
    cansados.set(quem, t)
    jogarTomate(quem, j.x + j.vx * sorte(0.5, 1.5) + sorte(-0.4, 0.6))
  }
  const tomate = () => {
    const m = novo("tomate")
    m.material = [m.material].flat()[0].clone()
    m.material.color.setScalar(3.2) // baked in the shade: in the air it's in the spotlights
    m.scale.setScalar(1.5)
    return m
  }
  function desenharTomates(dt) {
    for (const o of tomates) {
      let v = noAr.get(o.id)
      if (!v) noAr.set(o.id, (v = { m: tomate(), alvo: adesivo(mira, "#ff3b2f", 1.1), o })), c.cena.add(v.m), (v.m.castShadow = true)
      const k = limitar((t - o.t) / VOO)
      v.m.position.set(o.de.x + (o.x - o.de.x) * k, o.de.y + (o.y + 0.1 - o.de.y) * k + Math.sin(k * Math.PI) * 1.5, o.de.z * (1 - k))
      v.m.rotation.set(k * 9, k * 4, 0)
      v.alvo.position.set(o.x, o.y + 0.03, 0)
      v.alvo.scale.setScalar(1.7 - 0.7 * k)
      v.alvo.material.opacity = 0.45 + 0.5 * k
      if (k >= 1) {
        o.fim = true
        c.estouro(V(o.x, o.y + 0.12, 0), { n: 26, forca: 2.4, cima: 2.6, peso: 11, vida: 0.7, k: 1.1, cores: ["#d8322a", "#b92c26", "#ff6a55", "#ffd08a"] })
        if (!j.tonto || j.empurrao?.dono !== o.dono) sons?.splat(0.5)
        const s = adesivo(mancha, "#c22b25", 1)
        s.position.set(o.x, o.y + 0.02, 0)
        s.rotation.y = sorte(0, 6)
        c.anima(6, (q) => ((s.material.opacity = Math.min(0.9, (1 - q) * 2)), q >= 1 && tirar(s)), { suave: "linear", fica: true })
      }
    }
    if (tomates.some((o) => o.fim)) tomates = tomates.filter((o) => !o.fim)
    for (const [id, v] of noAr) if (!tomates.includes(v.o)) v.m.removeFromParent(), tirar(v.alvo), noAr.delete(id)
  }
  /** A danger that went by him by a hair: whoever's it is can't believe it. */
  function porUmTriz() {
    if (estado !== "correndo" || t < quase) return
    const q = { ...j }
    passo(pista, q, { dx: 0, pulo: false, pulou: false, arrancou: false }, t, 0.2)
    if (!q.morto || q.morto.como === "queda") return
    const dele = j
    const quem = q.morto.dono
    quase = t + 2.2
    c.espera(0.3, { fica: true }).then(() => {
      if (j !== dele || estado !== "correndo") return
      som?.oh(0.45)
      torcida.reagir("susto", { parte: 0.4, menos: quem })
      torcida.reagir("pena", { so: quem })
    })
  }
  /** The dash leaves a streak of light behind him. */
  function rastro() {
    for (let i = 0; i < 8; i++)
      c.espera(i * 0.02, { fica: true }).then(() => {
        const s = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2), new THREE.MeshBasicMaterial({ map: luar, color: "#ffc766", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }))
        s.position.set(j.x, j.y + 0.5, -0.12)
        c.cena.add(s)
        c.anima(0.28, (k) => (s.scale.set(1 - k * 0.3, 1 - k, 1), (s.material.opacity = 0.55 * (1 - k)), k >= 1 && (tirar(s), s.geometry.dispose())), { suave: "linear", fica: true })
      })
  }
  async function chegar() {
    estado = "chegou"
    pose = ""
    ele.solto = false
    ele.giro = 0.2
    ele.raiz.rotation.z = 0
    ele.cara("grito").tocar("vibrar")
    som?.fanfarra()
    luzes.animo(0.5)
    tomates = []
    ele.raiz.scale.setScalar(1)
    c.confete({ x: j.x - 2, y: 5, z: 1, w: 12, n: 260 })
    torcida.reagir("pena")
    if (rodada >= rodadas) return await dormir(2.6), encerrar(true)
    vidas += 2
    atualizarPe()
    gritar("Passou!", "", 1500)
    await ateApertar(2.6, 1)
    resolver()
  }
  function encerrar(venceu, porque = null) {
    estado = "fim"
    tomates = []
    modo = "segue"
    retratos.aoVivo(false)
    sons?.armar()
    const l = el("ol")
    placar().slice(0, 5).forEach(([n, k, p]) => {
      const li = el("li", "", n)
      li.append(el("b", "", conta(k, p)))
      l.append(li)
    })
    carta.replaceChildren(el("h1", "", venceu ? `${ele.login} passou` : "A torcida venceu"), el("p", "", venceu ? (vidas === 1 ? "Sobrou 1 vida." : `Sobraram ${vidas} vidas.`) : `${porque ? `${porque} ` : ""}Parou na rodada ${rodada}, sala ${j.sala + 1} de ${SALAS}.`), ...(placar().length ? [el("p", "", "Quem mais pegou"), l] : []), el("p", "", "Aperte para continuar"))
    mostrar(carta, true)
    torcida.reagir(venceu ? "pena" : "festa")
    if (!venceu) som?.delirio(6, 0.6), luzes.animo(1)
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
    const fila = donos().sort(() => Math.random() - 0.5)
    const poe = (com, l) => {
      pista = com
      livres.splice(livres.indexOf(l), 1)
      const a = pista.armadilhas.at(-1)
      a.rodada = rodada
      novas.push(a)
    }
    /** A spring that passes him to somebody else's trap, if one of a few places has it. */
    const passe = (dono) => {
      for (const l of livres.filter((l) => serve(l, "mola")).sort(() => Math.random() - 0.5).slice(0, 14))
        for (const lado of [1, -1]) {
          const com = por(pista, { lugar: l.id, tipo: "mola", dono, fase: 0, lado })
          if (arco(com, com.armadilhas.at(-1)).parceiros.some((b) => b.dono !== dono) && passa(com, l.sala)) return poe(com, l), true
        }
      return false
    }
    for (const [vez, dono] of fila.entries()) {
      // the last ones to choose see what's there already: some of them play the assist
      if (vez >= fila.length / 2 && Math.random() < 0.4 && passe(dono)) continue
      // the emptiest stretches first
      const quantas = (s) => pista.armadilhas.filter((a) => a.sala === s).length
      livres.sort((a, b) => quantas(a.sala) - quantas(b.sala))
      for (let i = 0; i < livres.length; i++) {
        const l = livres[i]
        const tipos = Object.keys(TIPOS).filter((k) => k !== "mola" && serve(l, k))
        const com = por(pista, { lugar: l.id, tipo: um(tipos), dono, fase: Math.floor(Math.random() * 24) / 10 })
        if (!passa(com, l.sala)) continue
        poe(com, l)
        break
      }
    }
    novas.sort((a, b) => a.x - b.x)
    modo = "passeia"
    torcida.juntar(5)
    const de = centro(0)
    const ate = centro(pista.largo)
    let i = 0
    let pulou = false
    const seg = 7.5
    const passeio = c.anima(seg, (k) => {
      if (pulou) return
      const x = de + (ate - de) * k
      filmar(x)
      while (i < novas.length && novas[i].x < x + 3) mostrarArmadilha(novas[i], { i: i++ })
    }, { suave: "linear" })
    await dormir(0.5)
    await Promise.race([passeio, apertou()])
    chamar = null
    pulou = true
    while (i < novas.length) mostrarArmadilha(novas[i++], { ja: true })
    ligarMolas()
    mostrar(topo, false)
    resta = TEMPO
    renascer(0)
    sons?.correr()
    gritar("Vai!", "", 800)
  }
  /** A new track, nobody's traps, all the lives. */
  function zerar() {
    pista = montar(sortear())
    for (const p of postas.values()) p.g.removeFromParent(), p.e.remove()
    postas.clear()
    construir()
    contas = new Map()
    passes = new Map()
    vidas = VIDAS
    resta = TEMPO
    rodada = 1
    atualizarPe()
  }
  async function partida() {
    for (rodada = 1; rodada <= rodadas; rodada++) {
      const acabou = new Promise((ok) => (resolver = ok))
      atualizarPe()
      await armar()
      if (await acabou) return
    }
  }

  // ---------- who's who up there ----------
  const placas = new Map()
  c.depois(() => {
    const postos = []
    const some = modo !== "segue" || estado === "abertura" || estado === "fim"
    // those at the rail first: a name never covers another
    const lista = some ? [] : [...torcida.todos.values()].sort((a, b) => b.a.pos.z - a.a.pos.z)
    for (const p of placas.values()) p.posta = false
    for (const { a } of lista) {
      let p = placas.get(a.login)
      if (!p) {
        p = { e: el("div", "m-nome", a.login) }
        rotulos.append(p.e)
        p.w = p.e.offsetWidth
        placas.set(a.login, p)
      }
      const q = c.naTela(ponto.set(a.pos.x, a.pos.y + a.altura * TAMANHO + 0.08, a.pos.z))
      if (q.x < 20 || q.x > 1900 || postos.some((o) => Math.abs(o.x - q.x) < (o.w + p.w) / 2 + 6 && Math.abs(o.y - q.y) < 27)) continue
      p.posta = true
      postos.push({ x: q.x, y: q.y, w: p.w })
      p.e.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -100%)`
    }
    for (const p of placas.values()) p.e.style.opacity = p.posta ? 1 : 0
  })

  // everyone drawn once before the curtain goes up, near and far: the card's first time with each is a stall
  filmar(camX)
  for (const p of torcida.todos.values()) p.a.atualizar(0, 0)
  for (let i = 0; i < Math.ceil(todos.length / 3); i++) retratos.quadro(0)
  retratos.aoVivo(true)
  for (const k of [0, 1, 2]) {
    c.camera.position.set(6 + k, 7, 3)
    c.camera.lookAt(6 + k, 5.5, -4.5)
    c.render.render(c.cena, c.camera)
  }
  retratos.aoVivo(false)
  c.ligar()
  function cartaDeQuem() {
    const quem = el("div", "m-quem")
    quem.append(el("span", "", "◀"), el("b", "", ele.login), el("span", "", "▶"))
    carta.replaceChildren(el("h1", "", "Pista da maldade"), el("p", "", "Cada rodada, cada um da torcida deixa mais uma armadilha."), el("p", "m-rotulo", "Quem vai correr?"), quem, el("p", "", "Setas ou direcional para correr, espaço ou A para pular, X ou RT para arrancar."), el("p", "", "Clique na tela para começar"))
  }
  ;(async () => {
    for (;;) {
      estado = "abertura"
      modo = "segue"
      zerar()
      j = nascer()
      ele.raiz.visible = true
      torcida.juntar(4)
      cartaDeQuem()
      mostrar(carta, true)
      escolhe = (d) => {
        nomear(ordem[(ordem.indexOf(ele.login) + d + ordem.length) % ordem.length])
        cartaDeQuem()
        sons?.armou(2)
      }
      if (robo) await dormir(1.2)
      else await dormir(0.5), await apertou()
      escolhe = null
      mostrar(carta, false)
      await partida()
      if (!robo) await dormir(0.8), await apertou()
      else await dormir(2)
    }
  })()
  return {
    c, postas, torcida, nomear, jogarTomate,
    dentro: () => ({ j, pista }),
    ver: () => ({ estado, modo, rodada, vidas, resta, quem: ele.login, tomates: tomates.length, sala: j.sala, x: j.x, y: j.y, fps: c.medida.fps, armadilhas: pista.armadilhas.length, contas: placar() }),
  }
}
