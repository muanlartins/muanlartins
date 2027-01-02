// The Pista da maldade: the track built from the baked pieces over the rules (maldade/regras.js), one of them running it
// (Luan, or whoever he names the martyr), the viewers free on the balcony (maldade/torcida.js), and each death shown as
// its author's, with the assist of whose spring or tomato sent them there. The same track has three parts (`papel`):
//
// - "solo" (stream/maldade.html): the page alone, its viewers robots who leave traps and throw at random;
// - "corre" (stream/maldade.html?corre, inside /jogar): the runner's own page, in one of the live's games. The run is
//   played here, with no network in between; what was pressed goes out as a tape (maldade/fita.js), and how it went;
// - "tela" (stream/jogos.html, by `montar`): the live. It plays the runner's tape with the same rules, moments later,
//   and is the game's clock, as every scene is.
import { criarCena3d, limitar, sorte, um } from "./cena3d.js"
import { abrirSom } from "./som.js"
import { criarConvite, criarGrito, el, mostrar } from "./tela.js"
import { criarControle } from "./maldade/controle.js"
import { criarGravador, criarLeitor } from "./maldade/fita.js"
import * as Regras from "./maldade/regras.js"
import { criarRobo } from "./maldade/robo.js"
import { criarLuzes } from "./maldade/luzes.js"
import { criarRetratos } from "./maldade/retratos.js"
import { sonsDaPista } from "./maldade/som.js"
import { TAMANHO, criarTorcida } from "./maldade/torcida.js"

const { ALTO, CEDE, LARGO, PASSO, TIPOS, VOO, angulo, arco, bala, espinho, montar: montarPista, nascer, passo, pisoEm, serra, sortear } = Regras
const { caminho, completar } = criarRobo(Regras)
const LOGINS = ["exp0nja", "leila_m_30", "o_jkxss", "mukkinhas", "neilahm", "duolinggoo", "hartzws", "lucca_3098", "lufe", "jpmartins_1", "camiscf", "tiago_dantty", "woody_fdp", "spike32001"]
const VIGA = 7.42 // the beam's underside
const CORACAO = '<svg viewBox="0 0 26 30"><path fill="#b53031" d="M4 2h6l3 4 3-4h6l4 5v8L13 29 0 15V7z"/></svg>'

const MAX = 20 // on the balcony
const DESCANSA = 9 // seconds from one's tomato to their next, by the runner's page (their phone says 10)
const LARGA = [[9.6, 4.3, 12.8], [9.6, 3.95, 0], 32] // the balcony and whoever is going to run
const PARADO = { dx: 0, pulo: false, pulou: false, arrancou: false }

async function criarPista({ c, hud, papel = "solo", eu = "muanlartins", quantos = 12, vidas: VIDAS = 10, rodadas = 4, tempo = 80, robo = null, ler = () => PARADO, mandar = () => {}, foto = null, atraso = 0, leve = false }) {
  const tela = papel === "tela"
  const corre = papel === "corre"
  const solo = papel === "solo"
  let TEMPO = tempo
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const set = await c.cenario("maldade")
  const novo = (nome, x = 0, y = 0, z = 0) => {
    const m = set.soltos[nome].clone()
    m.position.set(x, y, z)
    return m
  }
  let pista = montarPista(sortear())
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
  function comSom(s) {
    som = s
    sons = s && sonsDaPista(s)
    estado === "correndo" ? sons?.correr() : sons?.armar()
  }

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
  const retratos = criarRetratos(c, MAX, { porQuadro: leve ? 1 : 3 })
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
  // nobody yet: everything the run does to its runner has someone to do it to
  const ninguem = { login: "", raiz: new THREE.Object3D(), pos: V(0, 0, 0), giro: 0, altura: 1 }
  for (const f of ["cara", "tocar", "olha"]) ninguem[f] = () => ninguem
  let ele = ninguem
  let giraZ = 0
  let pose = ""
  const mola = { k: 1, v: 0 } // his body's give: he stretches as he jumps, squashes as he lands
  const vagas = new Set(Array.from({ length: MAX }, (_, i) => i))
  function subir(a) {
    const [i] = vagas
    if (i === undefined) return void (a.raiz.visible = false)
    vagas.delete(i)
    torcida.por(a, i)
  }
  function descer(login) {
    const p = torcida.tirar(login)
    if (p) vagas.add(p.i), (p.a.raiz.visible = false)
  }
  /** `a` runs (null: nobody); whoever did goes up with the rest. */
  function nomear(a) {
    a ??= ninguem
    if (ele === a) return
    descer(a.login)
    if (ele !== ninguem) {
      ele.raiz.rotation.set(0, 0, 0)
      ele.raiz.rotation.order = "XYZ"
      ele.solto = false
      subir(ele)
    }
    ele = a
    ele.raiz.rotation.order = "ZYX"
    ele.raiz.scale.setScalar(1)
    ele.raiz.visible = true
    ele.cara("confiante")
    pose = ""
  }
  let chamando = Promise.resolve()
  let pedida = ""
  /** These on the balcony and `quem` to run, one change at a time; whoever isn't here any more goes. */
  function gente(logins, quem) {
    const sobem = [...new Set(logins)].filter((l) => l !== quem).slice(0, MAX)
    const chave = [quem, ...sobem].join()
    if (chave === pedida) return chamando
    pedida = chave
    return (chamando = chamando.then(async () => {
      if (pedida !== chave) return // (they've changed again)
      const [corredor] = await Promise.all([quem ? c.pessoa(quem) : null, ...sobem.map((l) => c.pessoa(l))])
      if (acabou) return
      nomear(corredor)
      for (const l of [...torcida.todos.keys()]) if (!sobem.includes(l)) descer(l), c.sair(l)
      for (const l of sobem) {
        const a = await c.pessoa(l)
        if (a && a !== ele && !torcida.todos.has(l)) subir(a)
      }
    }))
  }
  let acabou = false // the scene is gone
  let fluxo = 0 // what goes on by itself stops when this moves: another game, or none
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
    sobra = Math.min(sobra + dt * ritmo(), 0.1)
    let atraso1 = dt
    while (sobra >= PASSO) {
      sobra -= PASSO
      if (estado === "correndo") {
        let e = robo ? maosDoRobo() : maos
        if (tela) {
          e = daFita(atraso1)
          atraso1 = 0
          if (!e) {
            sobra = 0
            break
          }
        }
        if (corre) gravador.passo(j, e, t, resta, tomates)
        const ev = passo(pista, j, e, t, 0, tomates)
        resta -= PASSO
        maos = { ...maos, pulou: false, arrancou: false }
        for (const n of ev) ACONTECEU[n]?.()
        if (resta <= 0 && estado === "correndo") esgotar()
      }
      t += PASSO
    }
    for (const p of postas.values()) p.quadro(t, dt)
    if (corre) gravar(dt)
    if (tela) ouvirFita()
    if (estado === "correndo" || estado === "armando" || estado === "abertura") vestirPose(dt)
    torcida.quadro(dt, { x: modo === "passeia" || (!solo && estado === "abertura") ? c.cam.alvo.x : j.x, y: j.y, vx: estado === "correndo" ? j.vx : modo === "passeia" ? 8 : 0, armadilhas: estado === "correndo" ? pista.armadilhas : [] })
    luzes.quadro(dt)
    arcos()
    relogio()
    if (solo) atirarSozinhos()
    porUmTriz()
    desenharTomates(dt)
    retratos.quadro(dt)
    sol.position.set(c.cam.alvo.x + 1, 11, 3)
    sol.target.position.set(c.cam.alvo.x, 1, 0)
  })
  // ---------- the tape: out of the runner's page, and into the live's ----------
  const gravador = criarGravador()
  let leitor = criarLeitor()
  let vida = 0 // which one this is, over the whole game
  let desdeLote = 0
  let lotes = 0
  const mandarLote = (fim) => {
    const lote = gravador.tirar()
    if (lote) mandar({ lote, ...((fim || lotes++ % 3 === 0) && { onde: [Math.round(j.x * 100) / 100, Math.round(j.y * 100) / 100, Math.ceil(resta)] }) })
  }
  function gravar(dt) {
    if (estado !== "correndo" || (desdeLote += dt) < 0.1) return
    desdeLote = 0
    mandarLote()
  }
  // how it went, said again until the room has heard it
  const contar = [] // { vida, … }
  const contarUm = () => contar[0] && mandar({ resposta: contar[0] })
  function dizer(o) {
    mandarLote(true)
    contar.push({ ...o, vida: vida++, resta: Math.max(0, Math.round(resta * 1000)), sala: j.sala })
    if (contar.length === 1) contarUm()
  }
  let semFita = 0
  let enchendo = true
  const ritmo = () => {
    if (!tela || estado !== "correndo") return 1
    const q = leitor.tem(vida)
    return q > 2 ? 1.7 : q > 0.7 ? 1.12 : 1
  }
  function daFita(dt) {
    if (enchendo && leitor.tem(vida) < 0.3 && semFita < 1.2) return (semFita += dt), null
    const q = leitor.proximo(dt)
    if (!q) return (semFita += dt), (enchendo = true), null
    enchendo = false
    semFita = 0
    if (q.lote) {
      Object.assign(j, structuredClone(q.lote.s))
      t = q.lote.t
      resta = q.lote.r
      for (const o of q.lote.o ?? []) {
        if (vistos.has(o.id)) continue
        vistos.add(o.id)
        tomates.push({ ...o, de: torcida.mao(o.dono, o.x) })
        torcida.atirar(o.dono, o.x)
        sons?.joga()
      }
    }
    return q.e
  }
  const vistos = new Set()
  let quandoChegar = null // { v, ok }: who waits for that life to begin
  const fitaDe = (v) => new Promise((ok) => (quandoChegar = { v, ok }))
  function ouvirFita() {
    if (quandoChegar && (leitor.tem(quandoChegar.v) > 0.25 || leitor.depois() > quandoChegar.v && leitor.depois() < Infinity)) quandoChegar.ok(), (quandoChegar = null)
    if (estado !== "correndo" || semFita < 1) return
    // a piece that never came: on to the next life, or to how the round ended
    const v = leitor.depois()
    if (v < Infinity) {
      semFita = 0
      vida = v
      leitor.vida(v)
      contasDaSala()
      renascer(j.sala)
    } else if (g && g.fase !== "correndo" && semFita > 2.5) {
      contasDaSala()
      g.fase === "passou" ? chegar() : encerrar(g.venceu)
    }
  }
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
  const convidar = tela ? criarConvite(hud) : () => {}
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
    await Promise.race([dormir(s - minimo), apertou(), ...(tela ? [fitaDe(vida)] : [])])
    chamar = null
  }
  async function morrer() {
    estado = "morte"
    const m = j.morto
    const meu = fluxo
    if (corre) dizer({ morte: { dono: m.dono ?? null, ajuda: m.ajuda?.dono ?? null } })
    else if (tela) leitor.vida(++vida)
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
    if (meu !== fluxo) return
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
    if (meu !== fluxo) return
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
    enchendo = true
    semFita = 0
    if (corre) gravador.vida(vida)
    planejar()
  }
  let resolver = null
  /** The clock ran out: the crowd's. */
  async function esgotar() {
    estado = "morte"
    const meu = fluxo
    if (corre) dizer({ tempo: true })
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
    if (meu === fluxo) encerrar(false, "O tempo acabou.")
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
    if (corre && (cansados.get(login) ?? -99) > c.relogio.t - DESCANSA) return false
    cansados.set(login, c.relogio.t)
    const de = (await torcida.atirar(login, x)) ?? (solo ? null : torcida.mao(login, x))
    if (!de || estado !== "correndo") return false
    const o = { id: `${vida}.${ids++}`, dono: login, x, y, t, de }
    tomates.push(o)
    sons?.joga()
    return true
  }
  /** The robots': now and then one of them, at where he seems to be going. */
  function atirarSozinhos() {
    if (estado !== "correndo" || t < proximo) return
    proximo = t + sorte(4.5, 8)
    const livres = donos().filter((l) => (cansados.get(l) ?? -99) < c.relogio.t - 15)
    const quem = um(livres.length ? livres : donos())
    if (!quem) return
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
    const meu = fluxo
    if (corre) dizer({ chegou: true })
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
    if (rodada >= rodadas) return await dormir(2.6), meu === fluxo && encerrar(true)
    vidas += 2
    atualizarPe()
    gritar("Passou!", "", 1500)
    if (!solo) return await dormir(3), meu === fluxo && mostrada()
    await ateApertar(2.6, 1)
    resolver()
  }
  function encerrar(venceu, porque = null) {
    estado = "fim"
    tomates = []
    sons?.armar()
    torcida.reagir(venceu ? "pena" : "festa")
    if (!venceu) som?.delirio(6, 0.6), luzes.animo(1)
    motivo = porque
    if (!solo) return void retratar(venceu)
    modo = "segue"
    retratos.aoVivo(false)
    resultado(venceu, placar(), "Aperte para continuar")
    resolver(true)
  }
  let motivo = null
  function resultado(venceu, l, embaixo) {
    carta.classList.toggle("lado", !solo)
    const lista = el("ol")
    l.slice(0, 5).forEach(([n, k, p]) => {
      const li = el("li", "", n)
      li.append(el("b", "", conta(k, p)))
      lista.append(li)
    })
    carta.replaceChildren(el("h1", "", venceu ? `${ele.login || g?.corre} passou` : "A torcida venceu"), el("p", "", venceu ? (vidas === 1 ? "Sobrou 1 vida." : `Sobraram ${vidas} vidas.`) : `${motivo ? `${motivo} ` : ""}Parou na rodada ${rodada}, sala ${j.sala + 1} de ${SALAS}.`), ...(l.length ? [el("p", "", "Quem mais pegou"), lista] : []), ...(embaixo ? [el("p", "", embaixo)] : []))
    mostrar(carta, true)
  }
  /** The end's picture: the runner who got through, or the two who got them most, at the rail. */
  async function retratar(venceu) {
    const meu = fluxo
    modo = "corte"
    if (venceu) {
      retratos.aoVivo(false)
      ele.giro = 0
      const { x, y } = ele.pos
      c.corte([x + 0.3, y + 1.6, 5.6], [x, y + 1.25, 0], 30)
      c.desliza([x, y + 1.3, 4.3], [x, y + 0.95, 0], 30, 2.2, "sai")
      posados = [{ a: ele, login: ele.login, lugar: 1 }]
    } else {
      const [um1, dois] = placar().map(([n]) => n).filter((n) => torcida.todos.has(n))
      const p = torcida.posar(um1 ?? donos()[0], dois ?? null)
      retratos.aoVivo(true)
      if (p) {
        c.corte([p.x + 0.6, p.y + 1.7, p.z + 5], [p.x, p.y + 0.9, p.z], 34)
        c.desliza([p.x, p.y + 1.5, p.z + 3.4], [p.x, p.y + 0.95, p.z], 34, 2.2, "sai")
      }
      posados = [...torcida.todos.values()].map(({ a }) => ({ a: { raiz: a.raiz, pos: a.pos, altura: a.altura * TAMANHO }, login: a.login }))
    }
    await dormir(3.2 + atraso)
    if (meu === fluxo) mostrada()
  }
  let posados = null

  // ---------- a round ----------
  async function armar() {
    estado = "armando"
    j = nascer()
    ele.raiz.visible = true
    ele.cara("neutro")
    sons?.armar()
    topo.textContent = `Rodada ${rodada}: cada um deixa a sua armadilha`
    mostrar(topo, true)
    pista = completar(pista, donos(), { rodada })
    await passear()
  }
  /** The camera goes by the round's new traps, each coming up with whose it is, and the run begins. */
  async function passear() {
    const meu = fluxo
    const novas = pista.armadilhas.filter((a) => !postas.has(a.lugar))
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
    await Promise.race([passeio, apertou(), ...(tela ? [fitaDe(vida)] : [])])
    chamar = null
    pulou = true
    if (meu !== fluxo) return
    while (i < novas.length) mostrarArmadilha(novas[i++], { ja: true })
    ligarMolas()
    mostrar(topo, false)
    // (a page that comes back in the middle of the round carries on from where the room has it)
    resta = solo ? TEMPO : g.resta / 1000
    renascer(solo ? 0 : g.sala)
    sons?.correr()
    gritar("Vai!", "", 800)
  }
  /** A new track, nobody's traps, all the lives. */
  function zerar(roteiro = sortear()) {
    pista = montarPista(roteiro)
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
    const some = modo !== "segue" && estado !== "abertura" ? true : estado === "fim" || (solo && estado === "abertura")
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

  // ---------- one of the live's games ----------
  let g = null // the room's word, the latest
  let visto = ""
  let prontaPraMostrar = false
  let fecho = null
  const sala_ = el("div", "m-sala cortado") // who still has a trap to leave, and the seconds
  if (!solo) hud.append(sala_)
  const mostrarPe = (sim) => (pe_.hidden = !sim)
  function contasDaSala() {
    contas = new Map(g.turma.filter((p) => p.mortes).map((p) => [p.login, p.mortes]))
    passes = new Map(g.turma.filter((p) => p.passes).map((p) => [p.login, p.passes]))
    vidas = g.vidas
    atualizarPe()
  }
  /** What was on the screen has ended: the live tells the room, and everyone goes on. */
  function mostrada() {
    prontaPraMostrar = true
    if (tela && g && ["passou", "acabou"].includes(g.fase)) mandar({ acao: "mostrar" })
  }
  /** The track as it was before this round. */
  function aprontar() {
    if (pista.roteiro.join() !== g.roteiro.join() || [...postas.keys()].some((l) => !g.armadilhas.some((a) => a.lugar === l))) zerar(g.roteiro)
    rodada = g.rodada
    TEMPO = g.tempo / 1000
    resta = TEMPO
    for (const a of g.armadilhas) if (a.rodada < rodada && !postas.has(a.lugar)) (pista = { ...pista, armadilhas: [...pista.armadilhas, a] }), mostrarArmadilha(a, { ja: true })
    construir()
    ligarMolas()
    contasDaSala()
    convidar(null)
    mostrar(carta, false)
    mostrar(culpa, false)
    mostrarPe(true)
    retratos.aoVivo(false)
    luzes.animo(0)
    posados = null
    motivo = null
    prontaPraMostrar = false
  }
  /** While they choose: up and down the track. */
  function esperarArmadilhas() {
    aprontar()
    estado = "armando"
    j = nascer()
    ele.raiz.visible = true
    ele.raiz.rotation.z = 0
    ele.cara("neutro")
    sons?.armar()
    modo = "passeia"
    topo.textContent = tela ? `Rodada ${rodada}: deixem as armadilhas no celular` : "A torcida está escolhendo as armadilhas"
    mostrar(topo, true)
    torcida.juntar(5)
    const de = centro(0)
    const ate = centro(pista.largo)
    filmar(de)
    c.anima(44, (_, k) => filmar(de + (ate - de) * (0.5 - 0.5 * Math.cos(k * Math.PI * 2))), { suave: "linear" })
  }
  function porFaltam() {
    const faltam = Object.keys(g.faltam)
    const s = g.fecha ? Math.max(0, Math.ceil((g.fecha - performance.now()) / 1000)) : null
    sala_.replaceChildren(el("b", "", s === null ? "" : String(s)), el("span", "", faltam.length ? `Faltam ${faltam.slice(0, 6).join(", ")}${faltam.length > 6 ? ` e mais ${faltam.length - 6}` : ""}` : "Todo mundo deixou a sua"))
  }
  const relogioDaSala = setInterval(() => g?.fase === "armando" && estado === "armando" && porFaltam(), 250)
  async function correrRodada() {
    const meu = fluxo
    aprontar()
    estado = "armando"
    j = nascer(g.sala)
    ele.raiz.visible = true
    c.fase()
    vida = Math.max(g.vida, contar.length ? vida : 0)
    leitor.vida(vida)
    pista = { ...montarPista(g.roteiro), armadilhas: g.armadilhas }
    topo.textContent = `Rodada ${rodada}: olha o que deixaram`
    mostrar(topo, true)
    await chamando
    if (meu === fluxo) await passear()
  }
  function daSala(jogo) {
    const outro = jogo?.id !== g?.id
    g = jogo
    if (outro) {
      fluxo++
      visto = ""
      vida = 0
      leitor = criarLeitor()
      vistos.clear()
      contar.length = 0
    }
    if (!jogo) return
    while (contar.length && contar[0].vida < jogo.vida) contar.shift()
    gente(jogo.turma.map((p) => p.login), jogo.corre)
    const agora = `${jogo.rodada}:${jogo.fase}`
    const mudou = agora !== visto
    visto = agora
    clearTimeout(fecho)
    if (tela && jogo.fase === "armando") fecho = setTimeout(() => mandar({ acao: "fechar" }), Math.max(0, jogo.fecha - performance.now()) + 500)
    mostrar(sala_, jogo.fase === "armando")
    if (jogo.fase === "chamada") {
      if (mudou) recepcao()
      if (tela) convidar("Pista da maldade", jogo.corre ? `${jogo.corre} contra todo mundo` : "Falta escolher quem corre")
      else cartaDoCorredor()
      return
    }
    if (jogo.fase === "armando") {
      if (mudou) fluxo++, esperarArmadilhas()
      porFaltam()
    } else if (jogo.fase === "correndo") {
      if (mudou) fluxo++, correrRodada()
      else if (contar.length) contarUm()
    } else if (jogo.fase === "fim") {
      if (mudou) acabar()
    } else if (prontaPraMostrar) mostrada()
    else if (mudou && !["correndo", "morte", "chegou", "fim", "armando"].includes(estado)) setTimeout(() => g === jogo && mostrada(), 2500) // (the page came up after it)
  }
  const repetir = setInterval(contarUm, 2500)
  function recepcao() {
    zerar()
    estado = "abertura"
    modo = "corte"
    j = { ...nascer(), x: 10.5, olha: 1 }
    c.corte(...LARGA)
    retratos.aoVivo(false)
    for (const e of [carta, topo, culpa]) mostrar(e, false)
    mostrarPe(false)
    sons?.armar()
  }
  let pronto = false
  async function cartaDoCorredor() {
    carta.classList.remove("lado")
    carta.replaceChildren(el("h1", "", "Você vai correr"), el("p", "", "Cada rodada, cada um da torcida deixa mais uma armadilha. São quatro rodadas."), el("p", "", leve ? "Setas pra correr, e os botões da direita pra pular e arrancar." : "Setas ou direcional para correr, espaço ou A para pular, X ou RT para arrancar."), el("p", "m-rotulo", g.pronto ? "Pronto! Já vai começar" : leve ? "Toca aqui quando estiver pronto" : "Clica aqui quando estiver pronto"))
    mostrar(carta, true)
    if (g.pronto || pronto) return
    pronto = true
    await apertou()
    pronto = false
    if (g?.fase === "chamada") mandar({ resposta: { pronto: true } })
  }
  async function acabar() {
    const meu = fluxo
    vidas = g.vidas
    rodada = g.rodada
    if (posados && foto) {
      const lugar = new Map(g.podio.map((p) => [p.login, p.lugar]))
      await foto({ gente: posados.map((p) => ({ ...p, lugar: lugar.get(p.login) <= 3 && (g.venceu || contas.has(p.login)) ? lugar.get(p.login) : null })).sort((a, b) => (a.lugar ?? 9) - (b.lugar ?? 9)), pose: false })
      await dormir(0.8)
      if (meu !== fluxo) return
    }
    j.sala = g.sala
    resultado(g.venceu, g.podio.filter((p) => p.mortes || p.passes).map((p) => [p.login, p.mortes, p.passes]))
  }

  const pista_ = {
    c, postas, torcida, comSom, daSala, jogarTomate,
    /** A piece of the run (the live). */
    fita: (l) => leitor.receber(l),
    /** No game: whoever is in the room, up there. */
    vazio(logins) {
      if (g || visto !== "vazio") daSala(null), (visto = "vazio"), clearTimeout(fecho), mostrar(sala_, false), recepcao(), convidar("Entra pra jogar")
      gente(logins, null)
    },
    descartar() {
      acabou = true
      fluxo++
      clearTimeout(fecho)
      clearInterval(repetir)
      clearInterval(relogioDaSala)
      som?.pararLaco()
      hud.replaceChildren()
    },
    nomear: (login) => c.pessoa(login).then(nomear),
    dentro: () => ({ j, pista }),
    ver: () => ({ estado, modo, rodada, vidas, vida, resta, quem: ele.login, tomates: tomates.length, sala: j.sala, x: j.x, y: j.y, fps: c.medida.fps, armadilhas: pista.armadilhas.length, postas: postas.size, contas: placar(), fita: leitor.tem(vida) }),
  }
  // everyone drawn once before the curtain goes up, near and far: the card's first time with each is a stall
  async function aquecer() {
    await chamando
    filmar(camX)
    for (const p of torcida.todos.values()) p.a.atualizar(0, 0)
    for (let i = 0; i < Math.ceil(MAX / (leve ? 1 : 3)); i++) retratos.quadro(0)
    retratos.aoVivo(true)
    for (const k of [0, 1, 2]) {
      c.camera.position.set(6 + k, 7, 3)
      c.camera.lookAt(6 + k, 5.5, -4.5)
      c.render.render(c.cena, c.camera)
    }
    retratos.aoVivo(false)
  }
  if (!solo) return Object.assign(pista_, { aquecer })

  // ---------- the page alone ----------
  const ordem = [eu, ...LOGINS.filter((l) => l !== eu)].slice(0, Math.min(quantos, LOGINS.length) + 1)
  await gente(ordem, eu)
  await aquecer()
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
        nomear(c.atores().find((a) => a.login === ordem[(ordem.indexOf(ele.login) + d + ordem.length) % ordem.length]) ?? ele)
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
  return pista_
}

/** The track on a page of its own: alone, or as the runner's ("corre"). */
export async function abrirPista({ canvas, hud, api, volume = 1, leve = false, ...o }) {
  const c = criarCena3d({ canvas, api })
  if (leve) c.render.setPixelRatio(0.6)
  const ler = criarControle()
  const p = await criarPista({ c, hud, ler, leve, ...o })
  let som = null
  const acordar = async () => {
    if (som) return void (await som).ctx.resume()
    som = abrirSom({ volume })
    p.comSom(await som)
  }
  for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => acordar().catch((e) => console.warn("Pista: sem som", e)))
  if (o.papel === "corre") c.ligar()
  return Object.assign(p, { ler })
}

// ---------- the live's scene (jogos.html) ----------
export async function montar({ c, foto, som, hud, sala, atraso }) {
  const p = await criarPista({ c, hud, papel: "tela", atraso, foto, mandar: (m) => m.acao && sala.acao(m.acao) })
  p.comSom(som)
  let jogo = null
  p.vazio(sala.estado.gente)
  await p.aquecer()
  return {
    soConta: true,
    lobby: () => LARGA,
    mudou: (j) => ((jogo = j), p.daSala(j)),
    vazio: () => ((jogo = null), p.vazio(sala.estado.gente)),
    gente: (l) => jogo || p.vazio(l),
    recado: (m) => m.t === "corre" && m.jogo === jogo?.id && p.fita(m.lote),
    descartar: p.descartar,
    pista: p,
  }
}
