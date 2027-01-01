// STOP on the live (Luan, 2027-01-01): a newspaper's newsroom at night (scripts/jogos/blender/redacao.py), everyone who
// signed up at a typewriter with an old eyeshade (stop/roupa.js). The letter turns up on the board, they type on their
// phones, whoever fills all five shouts STOP; then each category's answers go up as clippings for the room to vote and the
// stream to judge (the dock's list), and the winner is tomorrow's front page.
import { limitar, sorte, um } from "./cena3d.js"
import { criarEtiquetas, criarPlateia } from "./plateia.js"
import { criarPodio } from "./podio.js"
import { criarConvite, criarGrito, criarPlacar, el, mostrar } from "./tela.js"
import { vestirReporter } from "./stop/roupa.js"
import { sonsDaRedacao } from "./stop/som.js"

export const ESCALA = 1.65
const SOBE = 0.3 // on a box behind the desk: the typewriter would hide their face
const CHEGANDO = 450
const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
const CONVITE = [[-0.9, 3.1, 8.6], [-0.9, 2.15, -2], 38]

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
  const mesas = set.de("mesa").map((m) => ({ ...m, nota: Math.abs(m.x + 0.1) * 0.8 - m.z * 0.95 })).sort((a, b) => a.nota - b.nota)
  const balcao = set.de("plateia").map((m) => ({ ...m, giro: m.x < 0 ? 0.95 : -0.95 })).sort((a, b) => b.z - a.z)
  const plateia = criarPlateia({ c, som, lugares: balcao, max: 36, olhar, aoChegar: (a) => (c.semSombra(a), postos.has(a.login) && (sentar(a), true)) })
  // (more people than places on the balcony: whoever plays has a desk, so their own place may be shared)
  while (balcao.length < 36) balcao.push({ ...balcao[balcao.length % 16], z: balcao[balcao.length % 16].z - 0.45, x: balcao[balcao.length % 16].x * 1.07 })
  const etiquetas = criarEtiquetas({ c, hud })
  const gritar = criarGrito(hud)
  const convidar = criarConvite(hud)
  const placar = criarPlacar(hud)
  const postos = new Map() // login → their desk
  let jogo = null
  const ator = (l) => plateia.ator(l)
  const naMesa = (l) => {
    const a = ator(l)
    return a && postos.has(l) && a.onde === "mesa" ? a : null
  }
  const mE = V(0, 0, 0)
  const mD = V(0, 0, 0)
  /** Both hands on the keys, each finger down in its own time; harder the more they type. */
  function datilografar(a) {
    a.digita = 0
    a.fase = sorte(0, 9)
    a.antes = (dt, t) => {
      const quer = a.onde === "mesa" && a.digitando ? 1 : 0
      a.digita += (quer - a.digita) * (1 - Math.exp(-dt * 8))
      if (a.digita < 0.02) return a.boneco.alcancar({ peso: { L: 0, R: 0 } })
      const m = postos.get(a.login)
      if (!m) return
      const u = t * 1.0 + a.fase
      // a burst, a breath: nobody types evenly
      const vai = Math.sin(u * 0.9) + Math.sin(u * 2.3 + 1) > -0.7 ? 1 : 0
      const bate = (k) => vai * Math.max(0, Math.sin(u * 15 + k)) ** 3 * 0.055
      const passeia = (k) => Math.sin(u * 3.1 + k) * 0.035
      mE.set(m.x + 0.1 + passeia(0), m.tampo + 0.2 + bate(0), m.mz - 0.15)
      mD.set(m.x - 0.1 + passeia(2), m.tampo + 0.2 + bate(3.1), m.mz - 0.15)
      a.boneco.alcancar({ L: mE, R: mD, peso: { L: a.digita, R: a.digita } })
    }
  }
  async function sentar(a) {
    const m = postos.get(a.login)
    a.onde = "indo"
    if (!a.antes) datilografar(a)
    a.olha(olhar)
    if (!(await plateia.pular(a, V(m.x, m.y + SOBE, m.z), { giro: 0, alto: 1.3, atraso: sorte(0, 0.3), dur: 0.7 }))) return
    if (postos.get(a.login) !== m) return
    a.onde = "mesa"
    descansar(a)
    rotular()
  }
  const descansar = (a) => a.cara(um(["sorriso", "neutro", "confiante"])).tocar(um(["em_pe", "trocar_peso"]), { de: sorte(0, 2), vel: sorte(0.9, 1.1), transicao: 0.3 })
  function porMesas(j) {
    for (const l of [...postos.keys()])
      if (!j.mesa.includes(l)) {
        postos.delete(l)
        const a = ator(l)
        if (a) (a.digitando = false), etiquetas.por(a, null), plateia.casa(a)
      }
    for (const l of j.mesa) if (!postos.has(l)) postos.set(l, mesas.find((m) => ![...postos.values()].includes(m)))
    plateia.gente(sala.estado.gente, j.mesa)
    for (const l of j.mesa) {
      const a = ator(l)
      if (a?.onde === "casa") sentar(a)
    }
  }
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
      etiquetas.por(a, e, { classe: `mesa${jogo.parou === l && jogo.fase === "parou" ? " parou" : ""}${postos.size > 10 ? " miuda" : ""}` })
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
  /** The category's clippings; the same ones are kept as the votes come, so nothing jumps. */
  function porCartas(j) {
    const n = j.itens.length
    const col = n > 12 ? 3 : n > 1 ? 2 : 1
    const filas = Math.ceil(n / col)
    const alt = Math.min(128, Math.floor((812 - (filas - 1) * 12) / Math.max(1, filas)))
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
      e.replaceChildren(el("b", "", x.texto), el("small", "", `${x.donos.join(", ")}${!x.serve ? ` · não começa com ${j.letra}` : x.juiz === true ? " · o juiz aceitou" : x.juiz === false ? " · o juiz recusou" : ""}`), ...(x.serve && x.juiz === null ? [contras(x)] : []), ...(contado ? [el("em", "ganho", x.ganho ? `+${x.ganho}` : "0")] : []))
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
  /** Everyone at a desk, the board over them: no wider than who's there takes. */
  function geral(lado = 0) {
    const l = [...postos.values()]
    const meio = l.length ? Math.max(...l.map((m) => Math.abs(m.x))) + 1 : 3
    const d = limitar((meio * 1.15) / (Math.tan((34 * Math.PI) / 360) * 1.777) + 0.8, 7.4, 11.6)
    return [[lado, 2.5 + d * 0.15, d], [lado * 0.5, 2.35 + (d - 7.4) * 0.03, -2.2], 34]
  }
  /** People on the left of the picture, the clippings over the rest. */
  const COM_MURAL = [[1.9, 3.1, 7.9], [2.3, 1.9, -1.5], 40]
  function perto(a, d = 3.9) {
    return [[a.pos.x + 0.7, a.pos.y + a.altura * 0.95, a.pos.z + d], [a.pos.x + 0.05, a.pos.y + a.altura * 0.66, a.pos.z], 34]
  }

  const FASES = {
    chamada() {
      limpar()
      podio.recolher()
      for (const m of ["humor"]) plateia[m]("espera")
      redacao?.swing()
      escreverNoQuadro("STOP", "#ffd166")
      convidar("Vamos jogar STOP")
      c.desliza(...CONVITE, 1.1)
      for (const l of postos.keys()) ator(l) && (ator(l).digitando = false)
    },
    async letra(j) {
      limpar()
      podio.recolher()
      nas.clear()
      cartas.replaceChildren()
      plateia.humor("atenta")
      redacao?.swing()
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
        if (a) (a.digitando = true), a.olha(null), a.cara(um(["confiante", "neutro", "grito2"])).tocar("em_pe", { de: sorte(0, 2), transicao: 0.2 })
      }
      // the whole room, then a walk between the desks, and back
      c.desliza(...geral(), 0.8)
      for (let k = 0; ; k++) {
        await c.espera(5.5)
        const l = j.mesa.map(naMesa).filter(Boolean)
        if (l.length) {
          const a = um(l)
          const s = k % 2 ? 1 : -1
          const [o, al, f] = perto(a, 4.3)
          c.corte([o[0] - s * 0.9, o[1], o[2]], al, f)
          c.desliza([o[0] + s * 0.5, o[1], o[2] - 0.3], al, f, 3.6, "linear")
          await c.espera(3.4)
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
      if (!j.parou) {
        gritar("Acabou o tempo!", "fogo ganhou", 1300)
        som?.impacto()
        for (const l of j.mesa) ator(l) && (ator(l).digitando = false)
        return
      }
      redacao?.stop()
      som?.abaixa(2.5)
      c.treme(1.6)
      gritar("STOP!", "stop", 1500)
      const a = naMesa(j.parou)
      if (a) {
        a.digitando = false
        a.olha(olhar).cara("grito").tocar("vibrar", { transicao: 0.1 })
        c.corte(...perto(a, 3.5))
      }
      for (const l of j.mesa) l !== j.parou && naMesa(l)?.cara("grito2")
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
        a.digitando = false
        a.olha(V(5, 2, 3))
        if (a.clipe !== "em_pe" && a.clipe !== "trocar_peso") descansar(a)
      }
      rotular()
      const em = el("em", "", ` com ${j.letra}`)
      titulo.replaceChildren(j.categorias[j.cat], em)
      aviso.textContent = "Não vale? Vota contra em /jogar"
      barra2.style.transform = "none"
      porCartas(j)
      mostrar(mural, true)
      redacao?.papel()
      c.desliza(...COM_MURAL, 0.9)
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
          if (x.ganho === 10) a?.cara("riso").tocar(um(["vibrar", "alegria"]), { uma: true, transicao: 0.15, depois: () => descansar(a) })
          else if (!x.ganho) a?.cara("triste").tocar("inconformado", { uma: true, transicao: 0.15, depois: () => descansar(a) })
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
      c.desliza([1.4, 3.3, 8.8], [1.6, 2.1, -2], 36, 1.1)
      const lider = naMesa(j.ranking[0]?.login)
      lider?.cara("riso").tocar("vibrar", { transicao: 0.2 })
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
        if (a) (a.digitando = false), (a.antes = null), a.boneco.alcancar({ peso: { L: 0, R: 0 } })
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
        el("p", "cabeca", "GAZETA Σ"),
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
  let toque = 0
  c.aCada((dt, t) => {
    contar()
    const corre = jogo?.fecha && (jogo.fase === "escrevendo" || jogo.fase === "parou")
    const k = corre ? 1 - limitar((jogo.fecha - performance.now()) / (jogo.prazo || 1)) : 0
    minutos.rotation.z = corre ? -k * 6.283 : -t * 0.02
    segundo.rotation.z = corre ? -Math.floor((jogo.fecha - performance.now()) / -250) * 0.0262 : -Math.floor(t) * 0.1047
    if (corre && t > toque) {
      const n = [...postos.keys()].filter((l) => ator(l)?.digitando).length
      if (n) Math.random() < 0.02 ? redacao?.linha() : redacao?.tecla(sorte(0.25, 0.6))
      toque = t + sorte(0.03, 0.22) / Math.max(1, Math.sqrt(n))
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
          // all five in: they look up, pleased with themselves
          const a = naMesa(l)
          if (a?.digitando && j.fase === "escrevendo" && (j.feitas[l] ?? 0) >= j.categorias.length && !a.pronto) a.pronto = true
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
    lobby: [[0, 3.6, 9.4], [0, 2.9, -2], 38],
    vazio() {
      visto = ""
      jogo = null
      c.fase()
      clearTimeout(fecho)
      limpar()
      podio.recolher()
      for (const l of postos.keys()) {
        const a = ator(l)
        if (a) (a.digitando = false), etiquetas.por(a, null), plateia.casa(a)
      }
      postos.clear()
      plateia.humor("espera")
      escreverNoQuadro("STOP", "#ffd166")
      convidar("Entra pra jogar")
      c.corte(...CONVITE)
      redacao?.swing()
    },
    descartar() {
      clearTimeout(fecho)
      som?.pararLaco()
      hud.replaceChildren()
    },
  }
}
