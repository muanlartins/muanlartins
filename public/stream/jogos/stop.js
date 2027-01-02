// STOP on the live (Luan, 2027-01-01): a newspaper's newsroom at night (scripts/jogos/blender/redacao.py), everyone who
// plays sitting at a typewriter (stop/gente.js) with an old eyeshade (stop/roupa.js). The letter turns up on the board,
// they type on their phones, whoever fills all five shouts STOP; then each category's answers go up as clippings for the room to vote and the
// stream to judge (the dock's list), and the winner is tomorrow's front page.
import { limitar, sorte, um } from "./cena3d.js"
import { criarEtiquetas, criarPlateia } from "./plateia.js"
import { criarPodio } from "./podio.js"
import { criarConvite, criarGrito, criarPlacar, el, mostrar } from "./tela.js"
import { criarGente, TOPO } from "./stop/gente.js"
import { vestirReporter } from "./stop/roupa.js"
import { sonsDaRedacao } from "./stop/som.js"

export const ESCALA = 2.05
const CHEGANDO = 450
const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
// the desks in the order they fill: the middle ones of the nearest rows first, so the camera stays close on few
const ORDEM = [2, 7, 3, 1, 6, 8, 12, 13, 11, 4, 0, 5, 9, 17, 16, 18, 14, 10, 15, 19]
// what the page leaves free of the picture (0 to 1, from the top left) in each moment
const LIVRE = { convite: [0.25, 0.2, 0.63, 0.99], faixa: [0.02, 0.24, 0.98, 0.98], placar: [0.02, 0.27, 0.62, 0.97] }

export async function montar({ c, som, hud, sala, auto, foto }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  c.vestir(vestirReporter)
  const set = await c.cenario("redacao")
  const redacao = som ? sonsDaRedacao(som) : null
  c.sombras({ w: 15, d: 6, z: 4, y: 0.01, forca: 0.4, luz: [-3, 8, 7], alcance: 8 })
  c.cena.background = new THREE.Color("#150d0a")
  for (const m of set.mats.values()) m.side = THREE.DoubleSide

  // ---------- the board: a split-flap letter ----------
  const mq = set.de("letra")[0]
  const tela = document.createElement("canvas")
  tela.width = 420
  tela.height = 460
  const g = tela.getContext("2d")
  const mapa = new THREE.CanvasTexture(tela)
  mapa.colorSpace = THREE.SRGBColorSpace
  const quadro = new THREE.Mesh(new THREE.PlaneGeometry(mq.w - 0.08, mq.h - 0.08), new THREE.MeshBasicMaterial({ map: mapa }))
  quadro.position.set(mq.x, mq.y + mq.h / 2, mq.z + 0.012)
  c.cena.add(quadro)
  function escreverNoQuadro(texto, cor = "#f4f5f7") {
    g.fillStyle = "#0b1230"
    g.fillRect(0, 0, 420, 460)
    for (const [y, c2] of [[14, "#19245a"], [234, "#131c48"]]) g.fillStyle = c2, g.fillRect(14, y, 392, 212)
    g.fillStyle = cor
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.font = `700 ${texto.length > 1 ? 560 / texto.length : 400}px "Space Grotesk", sans-serif`
    g.fillText(texto, 210, 246)
    g.fillStyle = "#050919"
    g.fillRect(0, 226, 420, 8)
    mapa.needsUpdate = true
  }
  document.fonts.load('700 400px "Space Grotesk"').finally(() => escreverNoQuadro(jogo?.letra ?? "STOP"))

  // ---------- the clock on the wall: its hands are the round's time ----------
  const mr = set.de("relogio")[0]
  const ponteiro = (w, h, cor, z) => {
    const s = new THREE.Shape()
    s.moveTo(-w / 2, -h * 0.16)
    s.lineTo(w / 2, -h * 0.16)
    s.lineTo(w * 0.3, h * 0.9)
    s.lineTo(0, h)
    s.lineTo(-w * 0.3, h * 0.9)
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: cor }))
    m.position.set(mr.x, mr.y, mr.z + z)
    c.cena.add(m)
    return m
  }
  const horas = ponteiro(0.1, mr.r * 0.5, "#14172b", 0.01)
  const minutos = ponteiro(0.08, mr.r * 0.74, "#14172b", 0.035)
  const segundo = ponteiro(0.035, mr.r * 0.88, "#d8343c", 0.06)
  horas.rotation.z = 0.5

  // ---------- the people ----------
  const olhar = V(0, 2, 4)
  const mesas = set.de("mesa").sort((a, b) => ORDEM.indexOf(a.i) - ORDEM.indexOf(b.i))
  const balcao = set.de("plateia").map((m) => ({ ...m, giro: m.x < 0 ? 0.95 : -0.95 })).sort((a, b) => b.z - a.z)
  const plateia = criarPlateia({ c, som, lugares: balcao, max: 36, olhar, aoChegar: (a) => (c.semSombra(a), postos.has(a.login) && jogo?.fase !== "fim" && (sentar(a), true)) })
  // (more people than places on the balcony: whoever plays has a desk, so their own place may be shared)
  while (balcao.length < 36) balcao.push({ ...balcao[balcao.length % 16], z: balcao[balcao.length % 16].z - 0.45, x: balcao[balcao.length % 16].x * 1.07 })
  const etiquetas = criarEtiquetas({ c, hud })
  const gritar = criarGrito(hud)
  const convidar = criarConvite(hud)
  const placar = criarPlacar(hud)
  const postos = new Map() // login → their desk
  let jogo = null
  let foco = null // who the close-up is on
  const ator = (l) => plateia.ator(l)
  const naMesa = (l) => {
    const a = ator(l)
    return a && postos.has(l) && a.onde === "mesa" ? a : null
  }
  const gente = await criarGente({ c, set, mesas })
  async function sentar(a) {
    const m = postos.get(a.login)
    gente.soltar(a)
    const para = gente.dar(a, m)
    a.olha(olhar)
    if (!(await plateia.pular(a, para, { giro: 0, alto: 1.3, atraso: sorte(0, 0.3), dur: 0.7 }))) return
    if (postos.get(a.login) !== m || a.posto?.m !== m) return
    gente.sentou(a)
    descansar(a)
    if (jogo?.fase === "escrevendo") escrever(a)
    rotular()
  }
  const levantar = (a) => {
    gente.soltar(a)
    etiquetas.por(a, null)
    plateia.casa(a)
  }
  const descansar = (a) => {
    a.dePe = false
    a.cara(um(["sorriso", "neutro", "confiante"])).tocar(um(["sentado_quieto", "sentado_quieto", "sentado_falando"]), { de: sorte(0, 2), vel: sorte(0.9, 1.1), transicao: 0.35 })
  }
  /** Something the kit does standing, done from the chair. */
  const reagir = (a, clipe, cara) => a.cara(cara).tocar(clipe, { uma: true, transicao: 0.18, depois: () => naMesa(a.login) && descansar(a) })
  const escrever = (a) => {
    a.olha(null)
    a.cara(um(["confiante", "neutro", "neutro"])).tocar("sentado_quieto", { de: sorte(0, 2), transicao: 0.25 })
    gente.digitar(a)
  }
  /** All five in: back in the chair, arms folded, pleased with themselves. */
  const acabar = (a) => {
    gente.digitar(a, false)
    a.pronto = true
    a.olha(olhar).cara(um(["confiante", "sorriso", "riso"])).tocar("emburrado", { transicao: 0.45 })
  }
  const pararTodos = (j, menos = null) => {
    for (const l of j.mesa) {
      const a = naMesa(l)
      if (a && l !== menos) gente.digitar(a, false)
    }
  }
  function porMesas(j) {
    for (const l of [...postos.keys()])
      if (!j.mesa.includes(l)) {
        postos.delete(l)
        const a = ator(l)
        if (a) levantar(a)
      }
    for (const l of j.mesa) if (!postos.has(l)) postos.set(l, mesas.find((m) => ![...postos.values()].includes(m)))
    plateia.gente(sala.estado.gente, j.mesa)
    for (const l of j.mesa) {
      const a = ator(l)
      if (a?.onde === "casa" && j.fase !== "fim") sentar(a)
    }
  }
  /** Their name is the plate on their desk's front: over their head it would hide whoever sits behind. */
  const placa = (l) => ((m) => [m.x, m.y + 0.5, m.mz + 0.42])(postos.get(l))
  function rotular() {
    if (!jogo || jogo.fase === "fim") return
    for (const l of postos.keys()) {
      const a = naMesa(l)
      if (!a) continue
      const e = document.createDocumentFragment()
      e.append(el("span", "", l))
      if (["escrevendo", "parou"].includes(jogo.fase)) {
        const pips = el("span", "s-pips")
        for (let i = 0; i < jogo.categorias.length; i++) pips.append(el("i", i < (jogo.feitas[l] ?? 0) ? "tem" : ""))
        e.append(pips)
      }
      etiquetas.por(a, e, { classe: `mesa${jogo.parou === l && jogo.fase === "parou" ? " parou" : ""}${postos.size > 10 ? " miuda" : ""}`, em: placa(l) })
    }
  }

  // ---------- the page's pieces ----------
  const faixa = el("div", "s-faixa cortado")
  const letra = el("div", "s-letra")
  const lista = el("ol")
  const seg = el("div", "s-seg")
  const trilho = el("div", "s-trilho")
  const barra = el("span")
  trilho.append(barra)
  faixa.append(letra, lista, seg, trilho)
  const mural = el("div", "s-mural")
  const cabeca = el("header", "cortado")
  const titulo = el("h2")
  const aviso = el("p")
  const trilho2 = el("div", "s-trilho")
  const barra2 = el("span")
  trilho2.append(barra2)
  cabeca.append(titulo, aviso, trilho2)
  const cartas = el("ul")
  mural.append(cabeca, cartas)
  const jornal = el("div", "s-jornal")
  hud.append(faixa, mural, jornal)
  function limpar() {
    for (const e of [faixa, mural, placar.e, jornal]) mostrar(e, false)
    faixa.classList.remove("perigo")
    convidar(null)
    gritar("")
  }
  function porCategorias(j, todas) {
    lista.replaceChildren(...j.categorias.map((n) => el("li", todas ? "vai" : "", n)))
  }
  const contras = (x) => {
    const e = el("span", "s-contra")
    for (let i = 0; i < Math.min(8, x.precisa); i++) e.append(el("i", i < x.contra ? "tem" : ""))
    return e
  }
  const nas = new Map() // key → its card
  const colunasDe = (j) => (j.itens.length > 8 ? 3 : j.itens.length > 1 ? 2 : 1)
  const filasDe = (j) => Math.max(1, Math.ceil(j.itens.length / colunasDe(j)))
  const alturaDe = (j) => (filasDe(j) > 3 ? 102 : 118)
  /** The category's clippings; the same ones are kept as the votes come, so nothing jumps. */
  function porCartas(j) {
    const n = j.itens.length
    const col = colunasDe(j)
    const alt = alturaDe(j)
    cartas.style.setProperty("--col", col)
    cartas.style.setProperty("--alt", `${alt}px`)
    cartas.style.setProperty("--corpo", `${Math.min(col === 3 ? 36 : 50, Math.floor(alt * 0.44))}px`)
    if (!n) return cartas.replaceChildren(el("li", "s-nada cortado", "Ninguém escreveu nada aqui"))
    cartas.querySelector(".s-nada")?.remove()
    for (const [k, e] of nas) if (!j.itens.some((x) => x.chave === k)) e.remove(), nas.delete(k)
    j.itens.forEach((x, i) => {
      let e = nas.get(x.chave)
      if (!e) {
        e = el("li", "s-carta cortado")
        e.style.animationDelay = `${i * 60}ms`
        nas.set(x.chave, e)
        cartas.append(e)
      }
      const contado = j.fase === "pontuada" && e.carimbada
      const antes = e.contra ?? 0
      e.contra = x.contra
      if (x.contra > antes) redacao?.voto()
      e.className = `s-carta cortado${!x.vale ? " nao" : ""}${x.vale && x.contra && x.contra >= x.precisa - 1 && !contado && x.juiz === null ? " quase" : ""}${contado ? (x.ganho === 10 ? " unica" : x.ganho ? " vale" : " zero") : ""}`
      e.replaceChildren(el("b", "", x.texto), el("small", "", `${!x.serve ? `Não começa com ${j.letra} · ` : x.juiz === true ? "O juiz aceitou · " : x.juiz === false ? "O juiz recusou · " : ""}${x.donos.join(", ")}`), ...(x.serve && x.juiz === null ? [contras(x)] : []), ...(contado ? [el("em", "ganho", x.ganho ? `+${x.ganho}` : "0")] : []))
    })
  }
  /** The time left, on the strip, the category's bar and the wall. */
  let ultimo = -1
  function contar() {
    if (!jogo?.fecha) return
    const falta = Math.max(0, jogo.fecha - performance.now())
    const k = limitar(falta / (jogo.prazo || 1))
    if (jogo.fase === "correcao") return void (barra2.style.transform = `scaleX(${k})`)
    if (jogo.fase !== "escrevendo" && jogo.fase !== "parou") return
    barra.style.transform = `scaleX(${k})`
    const s = Math.ceil(falta / 1000)
    if (s === ultimo) return
    ultimo = s
    seg.textContent = s
    const aperto = jogo.fase === "parou" || s <= 10
    faixa.classList.toggle("perigo", aperto)
    som?.tique(aperto)
    if (aperto) seg.animate([{ scale: 1.35 }, { scale: 1 }], { duration: 280, easing: "ease-out" })
  }

  // ---------- the camera ----------
  const sonda = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 100)
  /**
   * The closest shot that holds these desks and whoever's at them inside a part of the picture (LIVRE's [x0, y0, x1, y1]):
   * the faces are what it's for. `lado` walks the camera sideways; `longe` gives it air.
   */
  function enquadrar(quais, [x0, y0, x1, y1], { lado = 0, fov = 30, longe = 1 } = {}) {
    const pontos = quais.flatMap((m) => [-1, 1].flatMap((s) => [V(m.x + s * 0.6, m.y + TOPO + 0.06, m.z), V(m.x + s * 0.72, m.y + 0.36, m.mz + 0.42)]))
    const meio = pontos.reduce((t, p) => t.add(p), V(0, 0, 0)).divideScalar(pontos.length)
    const alvo = meio.clone()
    const dir = V(lado * 0.13, 0.16, 1)
    const passo = V(0, 0, 0)
    let d = 9
    sonda.fov = fov
    sonda.updateProjectionMatrix()
    // near enough in a few turns: distance by the size it comes out with, then slide it to the middle of what's free
    for (let k = 0; k < 9; k++) {
      sonda.position.copy(alvo).addScaledVector(dir, d)
      sonda.lookAt(alvo)
      sonda.updateMatrixWorld()
      const na = pontos.map((p) => p.clone().project(sonda))
      const [a, b] = [Math.min(...na.map((p) => p.x)), Math.max(...na.map((p) => p.x))]
      const [e, f] = [Math.min(...na.map((p) => p.y)), Math.max(...na.map((p) => p.y))]
      const t = Math.tan((fov * Math.PI) / 360) * d
      passo.set((a + b) / 2 - (x0 + x1 - 1), (e + f) / 2 - (1 - y0 - y1), 0)
      alvo.x += passo.x * t * 1.777
      alvo.y += passo.y * t
      d = limitar(d * (0.35 + 0.65 * Math.max((b - a) / 2 / (x1 - x0), (f - e) / 2 / (y1 - y0)) * longe), 3.5, 15)
    }
    return [[alvo.x + dir.x * d, alvo.y + dir.y * d, alvo.z + d], [alvo.x, alvo.y, alvo.z], fov]
  }
  /** Who's at a desk; with few of them yet, at least the middle ones. */
  const ocupadas = (min = 3) => [...new Set([...postos.values(), ...mesas.slice(0, min)])]
  const geral = (lado = 0) => enquadrar(ocupadas(1), LIVRE.faixa, { lado })
  const convite = () => enquadrar(ocupadas(), LIVRE.convite)
  /** The clippings take the top, as many rows as they need; the people, what's left under them (or a few, beside them). */
  function comMural(j) {
    const fim = (166 + filasDe(j) * (alturaDe(j) + 12)) / 1080
    return fim < 0.7 ? enquadrar(ocupadas(), [0.02, fim + 0.01, 0.98, 1.0]) : enquadrar(mesas.slice(0, 2), [0.01, 0.26, 0.235, 0.98])
  }
  /** One of them, from afar with a long lens: near, whoever sits in front would come out the biggest. */
  function perto(a, lado = 0.5) {
    const y = gente.rosto(a) - 0.1
    return [[a.pos.x + lado * 1.6, y + 2, a.pos.z + 10.5], [a.pos.x, y, a.pos.z], 11]
  }
  /** Over the typewriter's corner: the hands, the carriage and the face. */
  function naMaquina(a, lado = 1) {
    const y = gente.rosto(a)
    return [[a.pos.x + lado * 1.75, y + 0.62, a.pos.z + 2.15], [a.pos.x + lado * 0.04, y - 0.07, a.pos.z + 0.2], 26]
  }

  const FASES = {
    chamada() {
      limpar()
      podio.recolher()
      for (const m of ["humor"]) plateia[m]("espera")
      redacao?.swing()
      escreverNoQuadro("STOP", "#ffd166")
      convidar("Vamos jogar STOP")
      c.desliza(...convite(), 1.1)
      for (const l of postos.keys()) naMesa(l) && gente.digitar(ator(l), false)
    },
    async letra(j) {
      limpar()
      podio.recolher()
      nas.clear()
      cartas.replaceChildren()
      plateia.humor("atenta")
      redacao?.swing()
      gente.folhas()
      for (const l of j.mesa) naMesa(l)?.olha(V(mq.x, mq.y, -40)) && descansar(ator(l))
      rotular()
      gritar(`Rodada ${j.rodada} de ${j.total}`, "ganhou", 1300)
      c.desliza([mq.x + 0.5, 3.3, 1.2], [mq.x + 0.35, mq.y + 1.05, mq.z], 36, 1.2)
      await c.espera(1.1)
      som?.abaixa(3, 0.4)
      // the flaps run, slower and slower, and stop on it
      let t = 0.045
      for (let i = 0; i < 30; i++) {
        escreverNoQuadro(LETRAS[(LETRAS.indexOf(j.letra) + 26 * 2 - 29 + i) % 26])
        redacao?.palheta()
        await c.espera(t)
        if (i > 16) t *= 1.13
      }
      escreverNoQuadro(j.letra, "#ffd166")
      redacao?.caiu()
      c.treme(1.2)
      await c.espera(0.9)
      letra.textContent = j.letra
      seg.textContent = ""
      barra.style.transform = "none"
      porCategorias(j, false)
      mostrar(faixa, true)
      c.desliza(...geral(), 1.4)
      for (const [i, e] of [...lista.children].entries()) {
        await c.espera(0.42)
        mostrar(e, true)
        redacao?.categoria(i)
      }
      await c.espera(0.5)
      gritar("Valendo!", "fogo", 900)
      sala.acao("sinal")
    },
    async escrevendo(j) {
      limpar()
      ultimo = -1
      escreverNoQuadro(j.letra, "#ffd166")
      letra.textContent = j.letra
      porCategorias(j, true)
      mostrar(faixa, true)
      redacao?.pressa()
      plateia.humor("atenta")
      for (const l of j.mesa) {
        const a = naMesa(l)
        if (a && (j.feitas[l] ?? 0) < j.categorias.length) escrever(a)
      }
      // the whole room, then a walk between the desks, and back
      c.desliza(...geral(), 0.8)
      for (let k = 0; ; k++) {
        await c.espera(5.5)
        const l = j.mesa.map(naMesa).filter((a) => a && (a.digitando || a.pronto) && a !== foco)
        if (l.length) {
          const a = (foco = um(l))
          const s = a.posto.m.i % 2 ? 1 : -1 // never over the lamp
          const plano = k % 3 === 1 ? perto : naMaquina
          c.corte(...plano(a, s))
          c.desliza(...plano(a, s * (plano === perto ? -0.4 : 0.72)), 4, "linear")
          await c.espera(3.8)
          foco = null
        }
        const [o, al, f] = geral(k % 2 ? 1.1 : -1.1)
        c.corte(o, al, f)
        c.desliza(...geral(k % 2 ? -0.6 : 0.6), 6, "linear")
      }
    },
    async parou(j) {
      ultimo = -1
      mostrar(faixa, true)
      letra.textContent = j.letra
      porCategorias(j, true)
      rotular()
      foco = null
      pararTodos(j)
      if (!j.parou) {
        gritar("Acabou o tempo!", "fogo ganhou", 1300)
        som?.impacto()
        for (const l of j.mesa) naMesa(l)?.olha(olhar).cara("grito2")
        return
      }
      redacao?.stop()
      som?.abaixa(2.5)
      c.treme(1.6)
      gritar("STOP!", "stop", 1500)
      const a = naMesa(j.parou)
      if (a) {
        // up from the chair, if standing they'd be any taller than in it
        a.pronto = false
        a.dePe = a.altura > a.corpo.topo + a.corpo.alto + 0.12
        a.olha(olhar).cara("grito").tocar("vibrar", { transicao: 0.16, de: 2.25 }) // from where both arms go up
        c.corte(...perto(a, 0.3))
      }
      for (const l of j.mesa) {
        const b = l !== j.parou && naMesa(l)
        if (b) (b.pronto = false), b.olha(a ? V(a.pos.x, 1, a.pos.z + 0.5) : olhar).cara("grito2").tocar("sentado_quieto", { transicao: 0.3 })
      }
      await c.espera(1.5)
      c.corte(...geral())
      c.desliza(...geral(0.5), 4, "linear")
    },
    correcao(j) {
      limpar()
      nas.clear()
      cartas.replaceChildren()
      if (j.cat === 0) redacao?.swing()
      escreverNoQuadro(j.letra, "#ffd166")
      for (const l of j.mesa) {
        const a = naMesa(l)
        if (!a) continue
        gente.digitar(a, false)
        a.pronto = false
        a.olha(V(1.5, 2, 7))
        if (a.dePe || !a.clipe.startsWith("sentado")) descansar(a)
      }
      rotular()
      const em = el("em", "", ` com ${j.letra}`)
      titulo.replaceChildren(j.categorias[j.cat], em)
      aviso.textContent = "Não vale? Vota contra em /jogar"
      barra2.style.transform = "none"
      porCartas(j)
      mostrar(mural, true)
      redacao?.papel()
      c.desliza(...comMural(j), 0.9)
    },
    async pontuada(j) {
      if (!mural.classList.contains("vai")) FASES.correcao({ ...j, fase: "correcao" })
      aviso.textContent = `Categoria ${j.cat + 1} de ${j.categorias.length}`
      barra2.style.transform = "scaleX(0)"
      porCartas(j)
      const passo = Math.min(0.2, 1.8 / Math.max(1, j.itens.length))
      for (const x of j.itens) {
        const e = nas.get(x.chave)
        if (!e) continue
        e.carimbada = true
        porCartas(j)
        e.animate([{ scale: 1.1 }, { scale: 1 }], { duration: 220, easing: "ease-out" })
        redacao?.carimbo(x.ganho > 0)
        for (const l of x.donos) {
          const a = naMesa(l)
          if (x.ganho === 10) a && reagir(a, um(["vibrar", "alegria"]), "riso")
          else if (!x.ganho) a && reagir(a, um(["inconformado", "nao"]), "triste")
        }
        await c.espera(passo)
      }
      await c.espera(2.1)
      mostrar(mural, false)
      await c.espera(0.3)
      sala.acao("comecar")
    },
    async placar(j) {
      limpar()
      plateia.humor("festa", 0.5)
      redacao?.swing()
      placar.por(j, { ganhos: j.ganhos })
      mostrar(placar.e, true)
      som?.passa()
      c.desliza(...enquadrar(ocupadas(), LIVRE.placar), 1.1)
      const lider = naMesa(j.ranking[0]?.login)
      for (const l of j.mesa) naMesa(l)?.olha(olhar)
      if (lider) reagir(lider, "vibrar", "riso")
      if (!auto()) return
      await c.espera(6)
      if (auto()) sala.acao("comecar")
    },
    async fim(j) {
      limpar()
      redacao?.swing()
      plateia.humor("festa", 0.3)
      for (const l of j.mesa) {
        const a = ator(l)
        if (a) gente.soltar(a)
      }
      const nomes = j.ranking.filter((x) => x.pontos > 0).map((x) => x.login)
      for (let t = 0; t < 40 && !nomes.slice(0, 3).every((l) => !j.mesa.includes(l) || ator(l)); t++) await c.espera(0.1)
      if (!nomes.length) return void gritar("Ninguém pontuou!", "ganhou", 4000)
      const tres = nomes.slice(0, 3)
      const outros = [...nomes.slice(3), ...j.mesa.filter((l) => !nomes.includes(l))]
      await podio.montar(tres, outros)
      await podio.subir(tres)
      som?.fanfarra()
      som?.delirio(7)
      const um1 = j.ranking[0]
      const empate = j.ranking[1]?.lugar === 1
      gritar(empate ? "Empate no topo!" : `${um1.login} venceu!`, "ganhou", 2600)
      for (let k = 0; k < 2; k++) {
        c.confete({ y: 4.6, z: 3.4, w: 7, d: 2.5, n: 110 })
        await c.espera(1.3)
      }
      // tomorrow's front page
      const unicas = j.unicas?.[um1.login] ?? 0
      const paradas = j.paradas?.[um1.login] ?? 0
      const data = el("p", "data")
      data.append(el("span", "", "Edição extra"), el("span", "", new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" })))
      jornal.replaceChildren(
        el("p", "cabeca", "Gazeta da Torcida"), // TODO(Luan): rascunho
        data,
        el("p", "manchete", `${um1.login} ${empate ? "divide o topo do STOP" : "vence o STOP"}`),
        el("p", "linha", `${um1.pontos} pontos, ${unicas} ${unicas === 1 ? "resposta" : "respostas"} que só ${um1.login} deu${paradas ? ` e ${paradas} ${paradas === 1 ? "STOP gritado" : "STOPs gritados"}` : ""}.`),
      )
      redacao?.prensa()
      mostrar(jornal, true)
      await c.espera(5.2)
      mostrar(jornal, false)
      redacao?.papel()
      await podio.retratar(tres, outros, foto)
      for (let k = 0; k < 6; k++) {
        await c.espera(sorte(1, 1.8))
        c.confete({ y: 4.6, z: 3.4, w: 7, d: 2.5, n: 40 })
      }
    },
  }
  const podio = criarPodio({
    c, som, plateia, etiquetas, gritar, ator,
    grupo: set.soltos.podio_redacao,
    degraus: set.de("degrau").sort((a, b) => a.lugar - b.lugar),
    z: 2.9,
    poeira: (p) => c.estouro(V(p.x, p.y + 0.05, p.z + 0.3), { n: 5, forca: 1, cima: 1.6, k: 1.5, vida: 1.1, peso: 2.5, ar: 2, cores: ["#fbf6e6", "#efe3c2"] }),
  })

  // ---------- each frame ----------
  let ouvir = 0
  c.aCada((dt, t) => {
    contar()
    const corre = jogo?.fecha && (jogo.fase === "escrevendo" || jogo.fase === "parou")
    const k = corre ? 1 - limitar((jogo.fecha - performance.now()) / (jogo.prazo || 1)) : 0
    minutos.rotation.z = corre ? -k * 6.283 : -t * 0.02
    segundo.rotation.z = corre ? -Math.floor((jogo.fecha - performance.now()) / -250) * 0.0262 : -Math.floor(t) * 0.1047
    if (redacao && t > ouvir) {
      ouvir = t + 0.1
      // the machine in the close-up, or the three nearest to us; the rest are the room
      const batem = [...postos.keys()].map(naMesa).filter((a) => a?.digitando).sort((a, b) => (b === foco) - (a === foco) || b.pos.z - a.pos.z || Math.abs(a.pos.x) - Math.abs(b.pos.x))
      redacao.maquinas(batem.slice(0, 3).map((a, i) => ({ quem: a.login, maquina: a.maquina, tau: a.tau(), ganho: foco ? (a === foco ? 0.95 : 0.09) : [0.42, 0.28, 0.2][i], lado: a === foco ? 0 : limitar(a.pos.x / 7, -0.6, 0.6), perto: a === foco })), batem.length)
    }
  })

  let fecho = 0
  let visto = ""
  return {
    mudou(j) {
      jogo = j
      porMesas(j)
      const agora = `${j.id}:${j.rodada}:${j.fase}:${j.cat}`
      if (agora === visto) {
        rotular()
        for (const l of j.mesa) {
          const a = naMesa(l)
          if (a?.digitando && j.fase === "escrevendo" && (j.feitas[l] ?? 0) >= j.categorias.length) acabar(a)
        }
        if (j.fase === "correcao") porCartas(j)
        return
      }
      visto = agora
      c.fase()
      clearTimeout(fecho)
      if (["escrevendo", "parou", "correcao"].includes(j.fase)) fecho = setTimeout(() => sala.acao("fechar"), Math.max(0, j.fecha - performance.now()) + CHEGANDO)
      FASES[j.fase]?.(j)
      if (j.fase !== "fim") rotular()
    },
    gente: (l) => plateia.gente(l, [...postos.keys()]),
    lobby: convite,
    vazio() {
      visto = ""
      jogo = null
      c.fase()
      clearTimeout(fecho)
      limpar()
      podio.recolher()
      for (const l of postos.keys()) {
        const a = ator(l)
        if (a) levantar(a)
      }
      postos.clear()
      plateia.humor("espera")
      escreverNoQuadro("STOP", "#ffd166")
      convidar("Entra pra jogar")
      c.corte(...convite())
      redacao?.swing()
    },
    descartar() {
      clearTimeout(fecho)
      som?.pararLaco()
      hud.replaceChildren()
    },
  }
}
