// The reader's page: asks for the chess.com tab, keeps the OCR, and hands the game to the bridge (ponte.mjs).
import Tesseract from "/lib/tesseract/tesseract.esm.min.js"

const $ = (s) => document.querySelector(s)
const olho = new Worker("olho.js", { type: "module" })
const SITUACOES = {
  desligado: "Desligado",
  "sem-tabuleiro": "Não achei o tabuleiro nessa aba",
  "esperando-inicio": "Achei o tabuleiro. Esperando a próxima partida começar",
  lendo: "Lendo a partida",
  perdido: "Me perdi. Tentando de novo",
  fim: "Partida encerrada. Esperando a próxima",
}
let estado = { partida: 0 }
let fotos = 0

async function enviar(caminho, corpo, tipo = "application/json") {
  try {
    const r = await fetch(caminho, { method: "POST", headers: { "content-type": tipo }, body: tipo === "application/json" ? JSON.stringify(corpo) : corpo })
    $("#ponte").hidden = r.ok
    return r.ok ? await r.json() : null
  } catch {
    $("#ponte").hidden = false
    return null
  }
}

// one post at a time, always with the latest: a slow answer never lets an old position win
let enviando = false, pendente = false
async function mandar() {
  if (enviando) { pendente = true; return }
  enviando = true
  do {
    pendente = false
    const r = await enviar("/partida", estado)
    if (r?.fim && r.partida === estado.partida) olho.postMessage({ pedido: "fim", partida: r.partida })
  } while (pendente)
  enviando = false
}

// ---- the OCR: one worker for the clocks' digits, one for the names ---------------------------------------------------

const OPCOES = { workerPath: "/lib/tesseract/worker.min.js", corePath: "/lib/core", langPath: "/lib/lang", workerBlobURL: false }
const leitores = {}
async function ligarLetras() {
  if (leitores.relogio) return
  const [relogio, nome] = await Promise.all([Tesseract.createWorker("eng", 1, OPCOES), Tesseract.createWorker("eng", 1, OPCOES)])
  await relogio.setParameters({ tessedit_char_whitelist: "0123456789:.", tessedit_pageseg_mode: "7" })
  await nome.setParameters({ tessedit_pageseg_mode: "7" })
  Object.assign(leitores, { relogio, nome })
}
const { lerNome, lerRelogio } = await import("./letras.js")
const naFila = {} // the newest cut of each place; an older one still waiting is dropped
const ocupado = {}
async function lerLetras(tipo) {
  if (ocupado[tipo] || !leitores[tipo]) return
  ocupado[tipo] = true
  for (;;) {
    const chave = Object.keys(naFila).find((k) => k.startsWith(tipo))
    if (!chave) break
    const { nome, letras, visto } = naFila[chave]
    delete naFila[chave]
    const tela = new OffscreenCanvas(letras.width, letras.height)
    tela.getContext("2d").putImageData(new ImageData(letras.data, letras.width, letras.height), 0, 0)
    const { data } = await leitores[tipo].recognize(await tela.convertToBlob())
    const texto = data.text.trim()
    $(`#${tipo}-${nome}`).textContent = texto || "…"
    if (tipo === "relogio") {
      const ms = lerRelogio(texto)
      if (ms !== null) olho.postMessage({ relogio: nome, ms, visto })
    } else {
      const lido = lerNome(texto)
      if (lido) olho.postMessage({ nome, lido })
    }
  }
  ocupado[tipo] = false
}

// ---- what the worker says -------------------------------------------------------------------------------------------

olho.onmessage = ({ data }) => {
  const { tipo, ...d } = data
  if (tipo === "situacao") {
    $("#situacao").textContent = SITUACOES[d.situacao] ?? d.situacao
    estado.leitura = d.situacao
    mandar()
  } else if (tipo === "modelo") localStorage.setItem("xadrez:pecas", JSON.stringify(d.modelo))
  else if (tipo === "partida") {
    if (d.partida !== estado.partida) estado = { leitura: estado.leitura, jogadores: {}, relogio: {} }
    Object.assign(estado, d, { mudouEm: Date.now() })
    $("#lances").textContent = d.lances.slice(-8).map((l) => l.san).join("  ") || "posição inicial"
    mandar()
  } else if (tipo === "relogio") {
    estado.relogio = { ...estado.relogio, [d.cor]: { ms: d.ms, em: d.visto } }
    mandar()
  } else if (tipo === "jogador") {
    estado.jogadores = { ...estado.jogadores, [d.cor]: { nome: d.nome, rating: d.rating } }
    mandar()
  } else if (tipo === "letras") {
    const qual = d.relogio ? "relogio" : "nome"
    naFila[`${qual}-${d.nome}`] = d
    lerLetras(qual)
  } else if (tipo === "foto" && fotos++ < 60) {
    enviar(`/foto?motivo=${encodeURIComponent(d.motivo)}&dados=${encodeURIComponent(JSON.stringify({ tabuleiro: d.tabuleiro, area: d.area, fen: d.fen, escala: devicePixelRatio }))}`, d.blob, "image/png")
      .then((r) => { if (r && d.motivo === "pedida") $("#aviso").textContent = "Foto guardada." })
  } else if (tipo === "ritmo") $("#ritmo").textContent = `${d.mediana} ms por imagem, no pior caso ${d.pior} ms`
  else if (tipo === "erro") $("#aviso").textContent = `Erro na leitura: ${d.erro}`
}

$("#ligar").onclick = async () => {
  let fluxo
  try {
    fluxo = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 20 }, audio: false, preferCurrentTab: false, selfBrowserSurface: "exclude", surfaceSwitching: "include" })
  } catch {
    $("#aviso").textContent = "O navegador não deixou ler a aba. Tenta de novo."
    return
  }
  const trilha = fluxo.getVideoTracks()[0]
  trilha.contentHint = "detail"
  trilha.addEventListener("ended", () => { $("#ligar").hidden = false })
  $("#ligar").hidden = true
  $("#aviso").textContent = ""
  const { readable } = new MediaStreamTrackProcessor({ track: trilha, maxBufferSize: 1 })
  const modelo = JSON.parse(localStorage.getItem("xadrez:pecas") ?? "null")
  olho.postMessage({ quadros: readable, escala: devicePixelRatio, modelo }, [readable])
  await ligarLetras()
}
$("#nova").onclick = () => olho.postMessage({ pedido: "nova" })
$("#foto").onclick = () => olho.postMessage({ pedido: "diagnostico", motivo: "pedida" })

const config = await (await fetch("/config")).json()
$("#usuario").value = config.usuario ?? ""
$("#atraso").value = String(config.atraso ?? 0)
for (const campo of ["usuario", "atraso"]) $(`#${campo}`).onchange = async ({ target }) => {
  const r = await enviar("/config", { [campo]: campo === "atraso" ? +target.value : target.value.trim() })
  $("#aviso").textContent = r ? "Salvo." : "Não deu pra salvar. Tenta de novo."
}
