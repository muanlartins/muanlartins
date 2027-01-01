// The reader's worker: takes the shared tab's frames, follows the board and tells the page (leitor.js) what it saw.
// In a worker because the page spends the live in the background, where its own timers slow down to one a second.
import { Chess } from "/lib/chess.js"
import { acharTabuleiro, alternancia, amostrar, aprender, custos, doLadoDasBrancas, pareceInicio, ultimoAMover } from "./visao.js"
import { Rastreio } from "./rastreio.js"
import { faixas, preparar } from "./letras.js"

const rastreio = new Rastreio(Chess)
let modelo = null // the pieces, from the last start position (or an earlier day's, from the page)
let embaixo = null // the side at the bottom in the game being followed: "w" | "b"
let tabuleiro = null
let procurouEm = 0
let ultimosCustos = null
let ultimasCasas = null
let quadro = null // the last picture, for the OCR cuts and the diagnosis
let escala = 1
let maiorLargura = 1
let area = null // the piece of the picture being read
const proporcao = () => (escala * tela.width) / maiorLargura
let inicioDesde = null
let fim = false
let partida = 0
let situacao = ""
let leituraDesde = {}
const relogios = {} // cima, baixo: { ms, em, mudou }
const nomes = {} // cima, baixo: the OCR's last { nome, rating }
let nomesDaPartida = {}
let maiorRelogio = 0
const tela = new OffscreenCanvas(8, 8)
const pincel = tela.getContext("2d", { willReadFrequently: true })

const dizer = (tipo, dados = {}) => postMessage({ tipo, ...dados })
function situar(nova) {
  if (nova === situacao) return
  situacao = nova
  dizer("situacao", { situacao })
}

onmessage = ({ data }) => {
  if (data.quadros) { escala = data.escala; consumir(data.quadros) }
  if (data.modelo && !modelo) modelo = data.modelo
  if (data.relogio) anotarRelogio(data.relogio, data.ms, data.visto)
  if (data.nome) { nomes[data.nome] = data.lido; }
  if (data.pedido === "nova") { fim = true; if (partida) comecar(true) }
  if (data.pedido === "fim" && data.partida === partida) fim = true
  if (data.pedido === "diagnostico") fotografar(data.motivo)
}

async function consumir(fluxo) {
  const leitor = fluxo.getReader()
  for (;;) {
    const { done, value } = await leitor.read()
    if (done) break
    const w = value.displayWidth, h = value.displayHeight
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; tabuleiro = null }
    // when the computer is busy the browser shrinks the picture: the writing by the board shrinks along
    maiorLargura = Math.max(maiorLargura, w)
    const comeco = performance.now()
    pincel.drawImage(value, 0, 0)
    value.close()
    try {
      olhar(w, h)
      medir(performance.now() - comeco)
    } catch (e) {
      dizer("erro", { erro: e.message })
    }
  }
  situar("desligado")
}
// a frame only comes when the tab's picture changes: what waits for time to pass is looked at again here
setInterval(() => { if (ultimosCustos) seguir(performance.now()) }, 40)
setInterval(pedirLetras, 240)

let medidas = []
function medir(ms) {
  medidas.push(ms)
  if (medidas.length < 50) return
  medidas.sort((a, b) => a - b)
  dizer("ritmo", { mediana: Math.round(medidas[25]), pior: Math.round(medidas[49]) })
  medidas = []
}

/** Only the board and the writing around it, once it's known where they are: a third of the picture. */
function cortar(w, h) {
  if (!area) return pincel.getImageData(0, 0, w, h)
  return pincel.getImageData(area.x, area.y, area.w, area.h)
}

function olhar(w, h) {
  const agora = performance.now()
  if (!tabuleiro) area = null
  let imagem = cortar(w, h)
  quadro = imagem
  if (tabuleiro && alternancia(imagem, tabuleiro) < 40) {
    tabuleiro = area = null
    quadro = imagem = cortar(w, h)
  }
  if (!tabuleiro) {
    if (agora - procurouEm < 400) return
    procurouEm = agora
    tabuleiro = acharTabuleiro(imagem)
    ultimasCasas = null
    if (!tabuleiro) { ultimosCustos = null; situar("sem-tabuleiro"); return }
    dizer("tabuleiro", { tabuleiro })
    const folga = Math.round(70 * proporcao())
    const x = Math.max(0, Math.floor(tabuleiro.x) - 4), y = Math.max(0, Math.floor(tabuleiro.y) - folga)
    area = { x, y, w: Math.min(w, Math.ceil(tabuleiro.x + tabuleiro.lado) + 4) - x, h: Math.min(h, Math.ceil(tabuleiro.y + tabuleiro.lado) + folga) - y }
    tabuleiro = { ...tabuleiro, x: tabuleiro.x - x, y: tabuleiro.y - y }
    quadro = imagem = cortar(w, h)
  }
  const casas = (ultimasCasas = amostrar(imagem, tabuleiro, ultimasCasas))
  if (casas.every((c, i) => c === inicioDesde?.casas[i])) {
    // still the same start position
  } else if (pareceInicio(casas)) {
    const novo = aprender(casas)
    if (novo) {
      modelo = novo
      inicioDesde ??= { em: agora, relogios: { ...relogios } }
      const lado = novo.brancasEmbaixo ? "w" : "b"
      // the board turned round before the first move: another game
      if (inicioDesde.lado && inicioDesde.lado !== lado) inicioDesde = { em: agora, relogios: {} }
      Object.assign(inicioDesde, { lado, casas })
    }
  } else if (inicioDesde && inicioDesde.comecou !== true && (!partida || fim)) {
    // the first move came before anything else told the new game apart
    if (partida && agora - inicioDesde.em > 250 && ehNova(true)) comecar()
    inicioDesde = null
  } else inicioDesde = null
  if (!modelo) { situar("esperando-inicio"); return }
  // without a game there's no telling which side is at the bottom but by the start position or the pieces' sides
  const lado = embaixo ?? (modelo.brancasEmbaixo ? "w" : "b")
  const crus = custos(casas, modelo)
  ultimosCustos = { crus, lado, moveu: crus === ultimosCustos?.crus ? ultimosCustos.moveu : ultimoAMover(casas, crus) }
  seguir(agora)
}

/** Is the start position on the screen a new game, or him looking back at this one? */
function ehNova(jogou = false) {
  if (!partida || inicioDesde.lado !== embaixo) return true
  for (const p of ["cima", "baixo"])
    if (nomes[p] && nomesDaPartida[p] && nomes[p].nome !== nomesDaPartida[p].nome) return true
  const { cima, baixo } = relogios
  if (!cima || !baixo) return jogou
  if (fim) return [cima, baixo].some((r) => r.mudou > inicioDesde.em + 300 && r.ms > maiorRelogio * 0.9)
  return Math.min(cima.ms, baixo.ms) >= maiorRelogio * 0.985 && cima.em > inicioDesde.em && baixo.em > inicioDesde.em
}

function comecar(aForca = false) {
  if (!inicioDesde && !aForca) return
  embaixo = inicioDesde?.lado ?? embaixo
  rastreio.comecar()
  partida = Date.now()
  fim = false
  nomesDaPartida = {}
  nomes.cima = nomes.baixo = undefined
  maiorRelogio = 0
  if (inicioDesde) inicioDesde.comecou = true
  if (modelo) dizer("modelo", { modelo })
  contar("nova")
}

function seguir(agora) {
  if (inicioDesde && !inicioDesde.comecou && agora - inicioDesde.em > 150 && (!partida || rastreio.lances.length || fim || inicioDesde.lado !== embaixo) && ehNova()) {
    comecar()
    ultimosCustos.lado = embaixo
  }
  const c = doLadoDasBrancas(ultimosCustos.crus, (embaixo ?? ultimosCustos.lado) === "w")
  if (!rastreio.jogo) return entrarNoMeio(agora)
  if (fim) return situar("fim")
  const r = rastreio.ver(c, agora)
  if (r.tipo === "igual") situar("lendo")
  else if (r.tipo === "lances" || r.tipo === "volta") { situar("lendo"); contar(r.tipo) }
  else if (r.tipo === "perdido") {
    situar("perdido")
    if (agora - (leituraDesde.perdido ?? -1e9) > 15000) { leituraDesde.perdido = agora; fotografar("perdido") }
    const vez = deQuemEh()
    if (vez && rastreio.adotar(c, vez)) contar("ressincronizado")
  }
}

/** The reader turned on with a game under way: the position as drawn, once a clock tells whose turn it is. */
function entrarNoMeio(agora) {
  situar("esperando-inicio")
  leituraDesde.meio ??= agora
  if (agora - leituraDesde.meio < 1500 || inicioDesde) return
  // whoever's king stands lower on the screen is at the bottom: right in all but a few endings
  const linha = (p) => { let m = 0; ultimosCustos.crus.forEach((c, i) => { if (c[p] < ultimosCustos.crus[m][p]) m = i }); return Math.floor(m / 8) }
  embaixo = linha(5) >= linha(11) ? "w" : "b"
  const vez = deQuemEh()
  if (!vez) return
  if (rastreio.adotar(doLadoDasBrancas(ultimosCustos.crus, embaixo === "w"), vez)) {
    partida = Date.now()
    contar("no-meio")
  }
}

const corDe = (posicao) => (posicao === "baixo" ? embaixo : embaixo === "w" ? "b" : "w")

/** Whose turn it is: the other side of the piece that just moved, or whose clock is running. */
const deQuemEh = () => (ultimosCustos.moveu ? (ultimosCustos.moveu === "w" ? "b" : "w") : quemCorre())

/** Whose clock went down in the last moments: "w" | "b" | null. */
function quemCorre() {
  const recente = ["cima", "baixo"].filter((p) => relogios[p]?.desceu > performance.now() - 2500)
  return recente.length === 1 ? corDe(recente[0]) : null
}

function contar(motivo) {
  const jogo = rastreio.jogo
  const acabou = jogo.isCheckmate() ? { vencedor: jogo.turn() === "w" ? "b" : "w", motivo: "mate" }
    : jogo.isStalemate() ? { vencedor: null, motivo: "afogado" } : null
  dizer("partida", {
    motivo, partida, minhaCor: embaixo, fen: jogo.fen(), inicioFen: rastreio.inicioFen, vez: jogo.turn(), resultado: acabou,
    xeque: jogo.inCheck(),
    lances: rastreio.lances.map((l) => ({ san: l.san, de: l.from, para: l.to, cor: l.color, peca: l.piece, captura: l.captured ?? null, promocao: l.promotion ?? null })),
  })
}

// ---- the clocks and the names ---------------------------------------------------------------------------------------

const vistos = {}
function pedirLetras() {
  if (!quadro || !tabuleiro) return
  const f = faixas(tabuleiro, proporcao(), quadro.height)
  const agora = performance.now()
  dizerNomes()
  conferirLetras(agora)
  for (const [nome, corte, relogio] of [["relogioCima", f.relogioCima, true], ["relogioBaixo", f.relogioBaixo, true], ["nomeCima", f.nomeCima], ["nomeBaixo", f.nomeBaixo]]) {
    if (!corte) continue
    const posicao = nome.endsWith("Cima") ? "cima" : "baixo"
    // a name is read until it's settled; a clock whenever its picture changes
    if (!relogio && nomes[posicao] && agora - (vistos[nome]?.em ?? 0) < 4000) continue
    let soma = 0
    for (let j = 0; j < corte.h; j += 2) for (let i = 0; i < corte.w; i += 2) soma = (soma * 31 + (quadro.data[((corte.y + j) * quadro.width + corte.x + i) * 4 + 1] >> 4)) | 0
    if (vistos[nome]?.soma === soma && (relogio || nomes[posicao])) continue
    vistos[nome] = { soma, em: agora }
    const letras = preparar(quadro, corte, relogio ? 2 : 3, relogio)
    if (letras) postMessage({ tipo: "letras", nome: posicao, relogio: !!relogio, letras, visto: Date.now() })
  }
}

function anotarRelogio(posicao, ms, visto) {
  const agora = performance.now()
  const antes = relogios[posicao]
  // a digit misread jumps; the clock only goes down, or up to a new game's time
  if (antes && ms > antes.ms + 3500 && antes.estranho !== ms && !(inicioDesde || !rastreio.lances.length)) { antes.estranho = ms; return }
  if (antes && ms < antes.ms - 8000 && antes.estranho !== ms) { antes.estranho = ms; return }
  relogios[posicao] = { ms, em: agora, mudou: antes?.ms === ms ? antes.mudou : agora, desceu: antes && ms < antes.ms ? agora : antes?.desceu }
  if (partida && !fim) maiorRelogio = Math.max(maiorRelogio, ms)
  if (embaixo) dizer("relogio", { cor: corDe(posicao), ms, visto })
  dizerNomes()
}

/** The names as soon as they're read, clocks or no clocks. */
function dizerNomes() {
  if (!partida || !embaixo) return
  for (const p of ["cima", "baixo"]) if (nomes[p] && !nomesDaPartida[p]) {
    nomesDaPartida[p] = nomes[p]
    dizer("jogador", { partida, cor: corDe(p), ...nomes[p] })
  }
}

/** A game going for 12 s with a clock or a name still unread: one picture of it is kept, to see where chess.com wrote them. */
let semLetras = { partida: null, desde: 0, feita: false }
function conferirLetras(agora) {
  if (semLetras.partida !== partida) semLetras = { partida, desde: agora, feita: false }
  if (!partida || fim || semLetras.feita || agora - semLetras.desde < 12000) return
  semLetras.feita = true
  const faltam = [["relogio-cima", relogios.cima], ["relogio-baixo", relogios.baixo], ["nome-cima", nomes.cima], ["nome-baixo", nomes.baixo]].filter(([, v]) => !v).map(([n]) => n)
  if (faltam.length) fotografar(`sem-${faltam.join("-")}`)
}

async function fotografar(motivo) {
  if (!quadro) return
  const blob = await tela.convertToBlob({ type: "image/png" })
  dizer("foto", { motivo, blob, tabuleiro, area, fen: rastreio.jogo?.fen() ?? null })
}
