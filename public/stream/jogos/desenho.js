// The drawing on the live (Luan, 2026-12-31: "é o nosso gartic", everyone there "vestidos pra ocasião"): a studio
// (scripts/jogos/blender/atelie.py), the room in berets and aprons (desenho/roupa.js), the artist by a giant easel whose
// canvas is painted stroke by stroke as it's drawn on their phone, and the others on the crates, their guesses over
// their heads. At the end the drawings come down in gold frames for an exhibition. The word shows here only once the
// time is over, and the phones hear it `atraso` seconds later (infra/sala/desenho.mjs).
import { limitar, sorte, um } from "./cena3d.js"
import { criarEtiquetas, criarPlateia } from "./plateia.js"
import { criarConvite, criarGrito, criarPlacar, el, mostrar } from "./tela.js"
import { vestirPintor } from "./desenho/roupa.js"
import { sonsDoAtelie } from "./desenho/som.js"
import { ALTURA, LARGURA, criarTela } from "./desenho/tracos.js"

export const ESCALA = 1.7
const CABEM_PERTO = 12 // people the closer shot holds: the crates' first three columns
const PERTO = [[0.3, 2.3, 8.9], [0.3, 2.0, -0.7], 30]
const ABERTA = [[0.9, 2.45, 9.4], [0.9, 2.1, -0.7], 33]
const CONVITE = [[2.7, 2.4, 8.4], [2.9, 1.95, -0.7], 33]
const PLACAR = [[2.0, 2.4, 9.4], [2.0, 2.05, -0.7], 33]
const DICAS = [40000, 20000] // ms before the end, when each letter comes

export async function montar({ c, som, hud, sala, atraso, auto, foto }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  let artista = null // who holds the brush, by the room
  c.vestir((ref, login) => vestirPintor(ref, login, { artista: login === artista }))
  const set = await c.cenario("atelie")
  const oficio = som ? sonsDoAtelie(som) : null
  c.sombras({ w: 14, d: 7, z: 0.6, y: 0.03, forca: 0.32, luz: [-2.5, 7.5, 5], alcance: 7.5 })

  // ---------- the canvas on the easel ----------
  const mt = set.de("tela")[0]
  const papel = document.createElement("canvas")
  const tela = criarTela(papel)
  const tex = new THREE.CanvasTexture(papel)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const quadro = new THREE.Mesh(new THREE.PlaneGeometry(mt.w, mt.h), new THREE.MeshBasicMaterial({ map: tex }))
  quadro.position.set(mt.x, mt.y + mt.h / 2, mt.z + 0.004)
  c.cena.add(quadro)
  const noQuadro = ([x, y], em = V(0, 0, 0)) => em.set(mt.x + (x / LARGURA - 0.5) * mt.w, mt.y + (1 - y / ALTURA) * mt.h, mt.z + 0.01)
  // the brush that does it, following the last stroke
  const pincel = new THREE.Group()
  set.soltos.brocha.position.set(0, 0, 0)
  pincel.add(set.soltos.brocha)
  pincel.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.5, -0.42, 0.75).normalize())
  pincel.visible = false
  c.cena.add(pincel)
  const alvo = noQuadro([LARGURA * 0.3, ALTURA * 0.6])
  const mao = alvo.clone()
  let riscou = -9
  let sai = 0
  c.aCada((dt, t) => {
    const quanto = t - riscou
    sai += ((quanto < 1.4 ? 1 : 0) - sai) * (1 - Math.exp(-dt * 7))
    mao.lerp(alvo, 1 - Math.exp(-dt * 22))
    pincel.visible = sai > 0.03
    pincel.position.copy(mao)
    pincel.position.z += (1 - sai) * 1.2
    pincel.scale.setScalar(0.85 * Math.min(1, sai * 1.6))
    pincel.position.y += quanto < 0.25 ? Math.sin(t * 40) * 0.006 : 0.015
  })
  let tinta = null // the round whose strokes are on it
  function pintar(lote) {
    tela.por(lote)
    tex.needsUpdate = true
    if (lote.b) oficio?.balde()
    else if (lote.d || lote.l) return oficio?.apaga()
    else oficio?.risca(limitar((lote.e ?? 1) / 3))
    const p = lote.b ?? tela.ponta()
    if (p) noQuadro(p, alvo)
    riscou = c.relogio.t
  }
  function porTracos(j) {
    const de = sala.estado.tracos
    const chave = `${j.id}:${j.rodada}`
    if (tinta === chave) return
    tinta = chave
    if (de?.jogo === j.id && de.rodada === j.rodada && !j.resultado?.anulada) tela.tudo(de.lotes)
    else tela.limpar()
    tex.needsUpdate = true
  }

  // ---------- the people ----------
  const meio = V(mt.x, mt.y + mt.h * 0.55, mt.z + 3.6) // (short of the canvas: looking right at it they'd show their napes)
  // the rows in a chequer as the camera sees them, so every head shows between the two in front
  const lugares = set
    .de("plateia")
    .map((m) => ({ ...m, coluna: Math.round((m.x - 1.75) / 0.86) }))
    .map((m) => ({ ...m, x: PERTO[0][0] + (m.x + (m.fila % 2 ? 0.43 : 0) - PERTO[0][0]) * ((PERTO[0][2] - m.z) / (PERTO[0][2] - 0.75)), giro: -0.3, nota: (m.coluna < 3 ? 0 : 20 + m.coluna * 3) + m.fila * 1.05 + m.coluna * 0.9 }))
    .filter((m) => m.x < 5.6)
    .sort((a, b) => a.nota - b.nota)
  const etiquetas = criarEtiquetas({ c, hud })
  const plateia = criarPlateia({ c, som, lugares, max: 20, olhar: meio, aoChegar: (a) => (c.semSombra(a), nomear(a), false) })
  let jogo = null
  let pintor = null // the artist's actor
  const certo = (l) => Boolean(jogo?.acertaram?.includes(l)) && ["desenho", "revelada"].includes(jogo.fase)
  function nomear(a) {
    if (jogo?.fase === "fim") return // (the exhibition's in front of the crowd)
    const inscrito = jogo?.fase === "chamada" && jogo.artistas.includes(a.login)
    etiquetas.por(a, a.login, { classe: `miuda${certo(a.login) || inscrito ? " acertou" : ""}` })
  }
  /** What they say, on their own name tag: with a full house the balloons over the tags piled up far from their owners. */
  function falar(a, texto, classe, seg) {
    const e = document.createDocumentFragment()
    e.append(el("small", "", a.login), texto)
    etiquetas.por(a, e, { classe })
    const vez = (a.fala = (a.fala ?? 0) + 1)
    setTimeout(() => a.fala === vez && plateia.ator(a.login) === a && a !== pintor && jogo && nomear(a), seg * 1000)
  }
  const nomearTodos = () => plateia.atores().forEach(nomear)

  // ---------- the artist: the brush's arm goes where the stroke is ----------
  const ma = { ...set.de("artista")[0], x: -3.05, z: 0.5 }
  const palheta = V(0, 0, 0)
  const longe = V(0, 0, 0)
  const vista = V(0, 0, 0) // where they look: the stroke, as seen without turning the nape
  let turnoDoArtista = 0
  async function chamarArtista(login) {
    if (artista === login && pintor) return
    const vez = ++turnoDoArtista
    const antes = artista
    artista = login
    if (pintor) etiquetas.por(pintor, null)
    pintor = null
    if (antes && antes !== login) plateia.devolver(antes, sala.estado.gente.includes(antes))
    if (!login) return
    const a = await plateia.tomar(login)
    if (!a || vez !== turnoDoArtista) return
    pintor = a
    a.onde = "artista"
    a.giro = 0.95
    a.pinta = 0
    a.boneco.raiz.traverse((o) => o.userData.naMao && (o.visible = true)) // (vivo.js keeps what's in a hand put away)
    a.antes = (dt) => {
      a.pinta += ((c.relogio.t - riscou < 0.9 ? 1 : 0) - a.pinta) * (1 - Math.exp(-dt * 6))
      const g = a.giro
      const h = a.altura
      // the palette in front of the chest; the other arm resting low, or out to the stroke
      palheta.set(a.pos.x + Math.sin(g) * h * 0.2 + Math.cos(g) * h * 0.17, a.pos.y + h * 0.33, a.pos.z + Math.cos(g) * h * 0.2 - Math.sin(g) * h * 0.17)
      longe.copy(mao)
      longe.z += 0.3
      vista.set(mao.x + 0.6, mao.y, mao.z + 2.2)
      const w = a.segura ? 1 : 0
      a.boneco.alcancar({ L: palheta, R: longe, peso: { L: w, R: a.pinta * w } })
    }
    a.segura = true
    a.olha(jogo?.fase === "desenho" ? vista : V(1, 1, 8))
    a.raiz.visible = true
    a.pos.set(ma.x - 1.6, 0, ma.z + 0.2)
    a.solto = false
    const giro = a.giro
    a.giro = Math.PI / 2
    a.cara("sorriso").tocar("andar", { vel: 1.1 })
    etiquetas.por(a, login, { classe: "artista" })
    await c.anima(1.1, (k) => (a.pos.x = ma.x - 1.6 * (1 - k)), { suave: "sai", fica: true })
    if (vez !== turnoDoArtista) return
    c.anima(0.3, (k) => (a.giro = Math.PI / 2 + (giro - Math.PI / 2) * k), { fica: true })
    a.pos.z = ma.z
    a.tocar("em_pe", { transicao: 0.3, exp: "confiante" })
  }

  function todosPraCasa() {
    chamarArtista(null)
    plateia.devolverTodos(sala.estado.gente)
    for (const a of plateia.atores()) plateia.casa(a)
  }

  // ---------- the page's pieces ----------
  const topo = el("div", "e-topo cortado")
  const quem = el("p")
  const letras = el("div", "e-letras")
  const tempo = el("div", "q-tempo")
  const esq = el("div")
  esq.append(quem, letras)
  topo.append(esq, tempo)
  const obra = el("div", "e-obra cortado")
  hud.append(topo, obra)
  const gritar = criarGrito(hud)
  const convidar = criarConvite(hud)
  const placar = criarPlacar(hud)
  function limpar() {
    for (const e of [topo, obra, placar.e]) mostrar(e, false)
    convidar(null)
    gritar("")
  }
  let escrito = []
  function porPalavra(texto, certa = false) {
    const t = [...texto]
    letras.className = `e-letras${t.length > 15 ? " longa" : ""}${certa ? " certa" : ""}`
    letras.replaceChildren(...t.map((x, i) => {
      const vao = x === " " || x === "-"
      const s = el("span", vao ? "vao" : "", x === "_" || x === " " ? "" : x)
      if (!vao && x !== "_" && escrito[i] === "_") {
        s.classList.add("nova")
        s.style.animationDelay = certa ? `${i * 45}ms` : "0ms"
      }
      return s
    }))
    escrito = t
  }
  function porQuem(j, extra) {
    const b = el("b", "", j.artista)
    quem.replaceChildren(`${j.rodada} de ${j.total}. `, b, extra)
  }

  // ---------- the phases ----------
  let relogios = []
  const parar = () => (relogios.forEach(clearTimeout), (relogios = []))
  const daqui = (ms, fn) => relogios.push(setTimeout(fn, Math.max(0, ms)))
  let ultimoSeg = -1
  c.aCada(() => {
    if (jogo?.fase !== "desenho" && jogo?.fase !== "palavra") return
    const s = Math.max(0, Math.ceil(((jogo.fecha ?? performance.now()) - performance.now()) / 1000))
    if (s === ultimoSeg) return
    ultimoSeg = s
    tempo.textContent = s
    tempo.classList.toggle("fim", s <= 10 && jogo.fase === "desenho")
    if (s <= 10 && s > 0 && jogo.fase === "desenho") som?.tique(s <= 3)
  })
  const plano = () => (plateia.ocupado.size > CABEM_PERTO ? ABERTA : PERTO)
  let obras = [] // { artista, palavra, canvas }
  let molduras = []
  const recolher = () => {
    for (const m of molduras) m.removeFromParent(), m.userData.tex.dispose()
    molduras = []
  }
  function guardar(j) {
    if (j.resultado.anulada || tela.vazia || obras.some((o) => o.rodada === j.rodada)) return
    const cv = document.createElement("canvas")
    cv.width = 640
    cv.height = 480
    cv.getContext("2d").drawImage(papel, 0, 0, 640, 480)
    obras.push({ rodada: j.rodada, artista: j.artista, palavra: j.resultado.palavra, canvas: cv })
  }

  const FASES = {
    chamada() {
      limpar()
      recolher()
      obras = []
      tinta = null
      tela.limpar()
      tex.needsUpdate = true
      todosPraCasa()
      oficio?.swing()
      plateia.humor("espera")
      convidar("Quem quer desenhar?", jogo.escolhido && `Tema: ${jogo.escolhido}`)
      c.desliza(...CONVITE, 1.2)
    },
    async palavra(j) {
      limpar()
      oficio?.trabalho()
      plateia.humor("espera")
      nomearTodos()
      escrito = []
      letras.className = "e-letras"
      letras.replaceChildren()
      porQuem(j, " está escolhendo a palavra")
      mostrar(topo, true)
      c.desliza(...plano(), 1)
      chamarArtista(j.artista)
      if (!tela.vazia) oficio?.apaga()
      porTracos(j)
    },
    async desenho(j) {
      limpar()
      oficio?.trabalho()
      await chamarArtista(j.artista)
      if (jogo?.fase !== "desenho") return
      pintor?.olha(vista)
      pintor?.cara("confiante")
      plateia.humor("atenta")
      porQuem(j, ` está desenhando. Tema: ${j.tema}`)
      mostrar(topo, true)
      c.desliza(...plano(), 0.8)
      gritar("Valendo!", "ganhou", 900)
      som?.certo()
    },
    async revelada(j) {
      const { palavra, ganhos, anulada } = j.resultado
      gritar("")
      porTracos(j)
      mostrar(topo, true)
      tempo.textContent = ""
      if (anulada) {
        tela.limpar()
        tex.needsUpdate = true
        porQuem(j, ": desenho pulado")
        letras.replaceChildren()
        await c.espera(1.6)
        return sala.acao("mostrar")
      }
      guardar(j)
      const n = Object.keys(ganhos).length
      quem.replaceChildren("Era…")
      som?.rufo(0.9)
      await c.espera(0.95)
      porPalavra(palavra, true)
      som?.abaixa(3)
      oficio?.letra()
      if (n) {
        som?.fanfarra()
        som?.aplauso(5)
        c.confete({ x: mt.x + 1.5, y: 4.4, z: 1, w: 8, d: 2.5, n: 160 })
      } else som?.oh(0.7)
      const acertos = Math.max(0, n - 1)
      quem.replaceChildren(acertos ? (acertos === 1 ? "1 pessoa acertou" : `${acertos} pessoas acertaram`) : "Ninguém acertou", ". Desenho de ", el("b", "", j.artista))
      if (pintor) {
        pintor.segura = false
        pintor.olha(V(1, 1.4, 8))
        c.anima(0.35, (k) => (pintor.giro += (0.3 - pintor.giro) * k), { fica: true })
        pintor.cara(acertos ? "grito" : "riso2").tocar(acertos ? "vibrar" : "inconformado", { transicao: 0.2, uma: !acertos, depois: acertos ? null : "em_pe" })
        if (ganhos[j.artista]) etiquetas.por(pintor, `+${ganhos[j.artista]}`, { classe: "acertou", chave: "ganho", peso: 1, seg: 4.5 })
      }
      for (const a of plateia.atores()) {
        if (a.onde !== "casa") continue
        const g = ganhos[a.login]
        if (g) etiquetas.por(a, `+${g}`, { classe: "acertou", chave: "ganho", peso: 1, seg: 4.5 })
        a.cara(g ? "grito" : um(["riso2", "neutro", "sorriso"])).tocar(g ? um(["vibrar", "alegria", "pular_de_alegria"]) : um(["nao", "sim", "rir", "aplaudir"]), { transicao: 0.2, de: sorte(0, 0.4) })
        a.vida = c.relogio.t + 4
      }
      // the drawing itself, up close, while the phones catch up
      c.desliza([mt.x, mt.y + mt.h * 0.56, 6.4], [mt.x, mt.y + mt.h * 0.6, mt.z], 34, 1.4)
      await c.espera(Math.max(3.6, atraso))
      sala.acao("mostrar")
    },
    async placar(j) {
      limpar()
      plateia.humor("espera")
      nomearTodos()
      if (pintor) pintor.tocar("em_pe", { exp: "sorriso" })
      const tem = j.ranking.some((x) => x.pontos)
      if (tem) placar.por(j, { ganhos: j.resultado?.ganhos })
      mostrar(placar.e, tem)
      c.desliza(...PLACAR, 1.1)
      if (!auto()) return
      await c.espera(tem ? 4.5 : 1.5)
      if (auto()) sala.acao("comecar")
    },
    fim: exposicao,
  }

  // ---------- the exhibition ----------
  async function exposicao(j) {
    limpar()
    recolher()
    oficio?.swing()
    for (const a of plateia.atores()) etiquetas.por(a, null)
    chamarArtista(null)
    plateia.humor("espera")
    tela.limpar()
    tex.needsUpdate = true
    const n = obras.length
    const porFila = n <= 6 ? n : Math.ceil(n / 2)
    const Z = 2.3
    molduras = obras.map((o, i) => {
      const g = new THREE.Group()
      const m = set.soltos.moldura.clone()
      m.position.set(0, 0, 0)
      const t = new THREE.CanvasTexture(o.canvas)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.765), new THREE.MeshBasicMaterial({ map: t }))
      p.position.z = 0.012
      g.add(m, p)
      g.userData.tex = t
      const fila = Math.floor(i / porFila)
      const nesta = Math.min(porFila, n - fila * porFila)
      g.position.set(((i % porFila) - (nesta - 1) / 2) * 1.5, 8, Z)
      g.userData.y = n <= 6 ? 2.75 : fila ? 2.45 : 3.5
      c.cena.add(g)
      return g
    })
    if (n) {
      c.desliza([0, 2.6, 9.4], [0, 2.4, 0], 36, 1.2)
      gritar("A exposição", "ganhou", 1900)
      oficio?.pano()
      await Promise.all(molduras.map((g, i) => c.anima(1.1, (k) => (g.position.y = 8 + (g.userData.y - 8) * k), { suave: "mola", atraso: i * 0.12 }).then(() => oficio?.corda())))
      for (const [i, g] of molduras.entries()) {
        const { x, y } = { x: g.position.x, y: g.userData.y }
        obra.replaceChildren(el("b", "", obras[i].palavra), el("p", "", `Desenho de ${obras[i].artista}`))
        mostrar(obra, true)
        som?.passa(0.12)
        c.desliza([x, y - 0.1, Z + 2.5], [x, y - 0.12, Z], 32, 0.8)
        await c.espera(Math.max(1.9, 2.9 - n * 0.1))
      }
      mostrar(obra, false)
    }
    // the three with the most points, in front of it all
    const top = j.ranking.slice(0, 3)
    const donos = await Promise.all(top.map((x) => plateia.ator(x.login) ?? plateia.tomar(x.login)))
    if (jogo?.fase !== "fim") return
    donos.forEach((a, i) => {
      if (!a) return
      a.onde = "podio"
      a.raiz.visible = true
      a.pos.set([0, -1.35, 1.35][i], 0, [3.5, 3.2, 3.2][i])
      a.giro = [0, 0.18, -0.18][i]
      a.olha(V(0, 1.5, 9))
      a.cara("grito").tocar(["erguer_taca", "vibrar", "aplaudir"][i], { transicao: 0.1 })
      if (i === 0) a.tocar("pular_de_alegria", { transicao: 0.1 })
      const e = document.createDocumentFragment()
      e.append(`${top[i].lugar}º ${top[i].login}`)
      etiquetas.por(a, e, { classe: `lugar l${i + 1}` })
    })
    plateia.humor("festa")
    c.desliza([0, 2.05, 9.6], [0, n > 6 ? 1.9 : 1.75, 2.6], 35, 1.4)
    if (top.length) {
      som?.fanfarra()
      som?.delirio(8)
      gritar(`${top[0].login} venceu!`, "ganhou", 5000)
      for (let k = 0; k < 4; k++) {
        c.confete({ y: 4.6, z: 3, w: 8, n: 130 })
        await c.espera(1.6)
        if (k === 0) await foto?.({ gente: donos.map((a, i) => ({ a, login: top[i].login, lugar: top[i].lugar })) })
      }
    } else gritar("Ninguém pontuou", "ganhou", 4000)
  }

  function palpitar(m) {
    if (jogo?.fase !== "desenho") return
    const a = plateia.ator(m.login)
    if (!a) return
    falar(a, m.perto ? "Quase!" : m.texto, `palpite${m.perto ? " perto" : ""}`, 3)
    m.perto ? oficio?.perto() : oficio?.palpite()
    if (a.onde === "casa") {
      a.cara(m.perto ? "grito2" : um(["sorriso+fala", "neutro+fala"])).tocar(m.perto ? "chamar_da_grade" : "conversar", { transicao: 0.2 })
      a.vida = c.relogio.t + 1.8
    }
  }
  /** Those who have just got it: seen by all, the word not. */
  let vistos = new Set()
  function comemorar(j) {
    if (j.fase !== "desenho") return void (vistos = new Set(j.fase === "revelada" ? j.acertaram : []))
    j.acertaram.forEach((l, i) => {
      if (vistos.has(l)) return
      vistos.add(l)
      const a = plateia.ator(l)
      oficio?.acertou(i)
      if (!a) return
      falar(a, i === 0 ? "acertou primeiro!" : "acertou!", "acertou", 2.8)
      a.cara("grito").tocar("pular_de_alegria", { transicao: 0.12, uma: true, depois: "em_pe" })
      a.vida = c.relogio.t + 3
      c.estouro(V(a.pos.x, a.pos.y + a.altura, a.pos.z + 0.2), { n: 16, forca: 1.2, cima: 2.4, k: 0.9, peso: 4, cores: ["#ffd166", "#f4f5f7", "#85a7ff"] })
    })
  }

  /** What a hit took off the clock, dropping from it. */
  function cortou(ms) {
    const s = Math.round(ms / 1000)
    if (!s) return
    const e = el("div", "e-corte", `−${s} s`)
    hud.append(e) // (the card is cut at its corners: outside it nothing of its own shows)
    setTimeout(() => e.remove(), 2200)
  }

  let visto = ""
  let mascara = ""
  let acertos = 0
  return {
    mudou(j) {
      jogo = j
      const agora = `${j.id}:${j.rodada}:${j.fase}`
      const nova = agora !== visto
      visto = agora
      if (nova) c.fase()
      if (j.fase === "chamada") nomearTodos()
      comemorar(j)
      if (j.fase === "desenho" && !nova && j.acertaram.length > acertos) cortou(j.corte)
      acertos = j.acertaram.length
      parar()
      if (j.fase === "palavra" || j.fase === "desenho") daqui((j.fecha ?? performance.now()) - performance.now(), () => sala.acao("fechar"))
      if (j.fase === "desenho") {
        porTracos(j)
        if (j.mascara !== mascara || nova) {
          if (!nova) oficio?.letra()
          porPalavra(j.mascara)
        }
        mascara = j.mascara
        if (j.maisDicas) daqui(j.fecha - performance.now() - DICAS[j.dicas], () => sala.acao("sinal"))
        const outros = sala.estado.gente.filter((l) => l !== j.artista)
        if (outros.length && outros.every((l) => j.acertaram.includes(l))) daqui(700, () => sala.acao("fechar"))
      }
      if (nova) FASES[j.fase]?.(j)
    },
    recado(m) {
      if (m.t === "palpite") return palpitar(m)
      if (!jogo || m.jogo !== jogo.id || m.rodada !== jogo.rodada) return
      if (m.t === "traco") pintar(m.lote)
      else if (m.t === "tracos") tela.tudo(m.lotes), (tex.needsUpdate = true)
    },
    gente: (l) => plateia.gente(l.filter((x) => x !== artista)),
    lobby: CONVITE,
    vazio() {
      visto = ""
      jogo = null
      c.fase()
      parar()
      limpar()
      recolher()
      obras = []
      todosPraCasa()
      for (const a of plateia.atores()) etiquetas.por(a, null)
      plateia.humor("espera")
      convidar("Entra pra jogar")
      c.corte(...CONVITE)
      oficio?.swing()
    },
    descartar() {
      parar()
      recolher()
      oficio?.fechar()
      som?.pararLaco()
      hud.replaceChildren()
    },
  }
}
