// The chess game for the live: between the page that reads the chess.com tab (leitor/) and the Xadrez scene
// (public/stream/xadrez.html). Luan, 2027-01-01: "a partida do chess.com aparece ali programaticamente na cena pra
// todo mundo ver".
//
// The game is read from the picture of the tab, shared by the browser's own "compartilhar aba", and never from
// chess.com's page: its fair play rules name browser extensions, and he plays strangers in the normal queue. For the
// same reason nothing here, or in the scene, says who's winning or what to play while a game is on.
//
// 127.0.0.1:8821:
//   GET /                the reader, for his browser (localhost, so the page may ask for the tab)
//   GET /eventos         server-sent events, "partida": the whole game at once and on every change (see juntar())
//   GET /estado          the same, as JSON
//   POST /partida        from the reader; /config { usuario, atraso }; /foto a picture of a reading that went wrong
// From chess.com's public API (api.chess.com/pub) come each player's real spelling and title, and, when a game ends,
// its result: it's asked every 10 s while a game is on, and answers from a cache of a few seconds.
//
//   cd scripts/xadrez && npm ci      (once)
//   node scripts/xadrez/ponte.mjs
import http from "node:http"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, extname, join, normalize } from "node:path"
import { fileURLToPath } from "node:url"
import { Chess } from "chess.js"
import { candidatos, desfecho, lancesDo, mesmaPartida } from "./chesscom.mjs"

const AQUI = dirname(fileURLToPath(import.meta.url))
const PORTA = Number(process.env.XADREZ_PORTA ?? 8821)
const API = process.env.XADREZ_API ?? "https://api.chess.com/pub"
const CACHE = process.env.XADREZ_CACHE ?? join(homedir(), ".cache", "muanlartins", "xadrez")
const ORIGENS = /^(https:\/\/muanlartins\.com\.br|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/
const CASA = new RegExp(`^http://(localhost|127\\.0\\.0\\.1):${PORTA}$`)
const PASTAS = {
  "/lib/chess.js": join(AQUI, "node_modules/chess.js/dist/esm/chess.js"),
  "/lib/tesseract/": join(AQUI, "node_modules/tesseract.js/dist/"),
  "/lib/core/": join(AQUI, "node_modules/tesseract.js-core/"),
  "/lib/lang/": join(AQUI, "node_modules/@tesseract.js-data/eng/4.0.0_best_int/"),
  "/stream/": join(AQUI, "../../public/stream/"),
  "/": join(AQUI, "leitor/"),
}
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".ttf": "font/ttf", ".wasm": "application/wasm" }

const log = (...a) => console.log(new Date().toISOString(), ...a)
mkdirSync(CACHE, { recursive: true })
const CONFIG = join(CACHE, "config.json")
let config = { usuario: "", atraso: 0 }
try { config = { ...config, ...JSON.parse(readFileSync(CONFIG, "utf8")) } } catch {}

// ---- the game -------------------------------------------------------------------------------------------------------

let lido = { partida: 0 } // what the reader said last
let conferidos = {} // by colour, the player as chess.com has them
let final = null // the finished game, from the API (or mate, from the board)
const ouvintes = new Set()

/**
 * What the scene gets: { partida (when it began, 0 for none), fase: "nenhuma" | "jogando" | "fim", minhaCor: "w" | "b",
 * fen, inicioFen, vez, xeque, lances: [{ san, de, para, cor, peca, captura, promocao }], jogadores: { w, b: { nome,
 * rating, titulo } }, relogio: { w, b: { ms, em } } (what each clock said, and when), resultado: { vencedor: "w" | "b" |
 * null, motivo } | null, leitura, em (when the reader saw the last move) }.
 */
function juntar() {
  const jogador = (c) => ({ ...lido.jogadores?.[c], ...conferidos[c], ...final?.jogadores?.[c] })
  const resultado = final?.resultado ?? lido.resultado ?? null
  return {
    partida: lido.partida, fase: !lido.partida ? "nenhuma" : resultado ? "fim" : "jogando", minhaCor: lido.minhaCor ?? "w",
    fen: lido.fen ?? null, inicioFen: lido.inicioFen ?? null, vez: lido.vez ?? "w", xeque: !!lido.xeque, lances: lido.lances ?? [],
    jogadores: { w: jogador("w"), b: jogador("b") }, relogio: lido.relogio ?? {}, resultado, leitura: lido.leitura ?? "desligado", em: lido.mudouEm ?? 0, ...final?.jogo,
  }
}
let noAr = juntar() // what the scene was last told, `atraso` seconds behind
function difundir() {
  const estado = juntar()
  const atraso = (config.atraso ?? 0) * 1000
  const sair = () => {
    for (const c of ["w", "b"]) if (estado.relogio[c]) estado.relogio[c] = { ...estado.relogio[c], em: estado.relogio[c].em + atraso }
    noAr = estado
    for (const res of ouvintes) res.write(`event: partida\ndata: ${JSON.stringify(estado)}\n\n`)
  }
  if (atraso) setTimeout(sair, atraso)
  else sair()
}

function receber(novo) {
  if (novo.partida !== lido.partida) {
    conferidos = {}
    final = null
    if (novo.partida) log("partida nova, de", novo.minhaCor === "b" ? "pretas" : "brancas")
  }
  const antes = lido
  lido = novo
  for (const c of ["w", "b"]) {
    const j = novo.jogadores?.[c]
    if (j && j.nome !== antes.jogadores?.[c]?.nome) conferir(c, j, novo.partida)
  }
  difundir()
}

// ---- chess.com's public API -----------------------------------------------------------------------------------------

async function pedir(caminho) {
  const r = await fetch(`${API}${caminho}`, { headers: { "user-agent": "xadrez-na-live/1.0" }, signal: AbortSignal.timeout(8000) })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`chess.com ${r.status}`)
  return r.json()
}

/** The OCR mixes up l, I and 1, 0 and O: of the spellings that exist, the one whose blitz rating is the one shown. */
async function conferir(cor, { nome, rating }, partida) {
  try {
    let melhor = null
    for (const c of candidatos(nome, config.usuario)) {
      const pessoa = await pedir(`/player/${c.toLowerCase()}`)
      if (!pessoa) continue
      const numeros = await pedir(`/player/${c.toLowerCase()}/stats`)
      const diferenca = Math.min(...["chess_blitz", "chess_rapid", "chess_bullet"].map((k) => Math.abs((numeros?.[k]?.last?.rating ?? 1e6) - rating)))
      if (!melhor || diferenca < melhor.diferenca) melhor = { diferenca, nome: c, titulo: pessoa.title ?? null }
      if (diferenca <= 30) break
    }
    if (partida !== lido.partida) return
    if (melhor && (melhor.diferenca <= 200 || melhor.nome === nome)) {
      conferidos[cor] = { nome: melhor.nome, rating, titulo: melhor.titulo }
      if (cor === lido.minhaCor && !config.usuario) guardar({ usuario: melhor.nome })
      difundir()
    } else log("nome não conferido:", nome, rating)
  } catch (e) {
    log("conferir:", e.message)
  }
}

async function procurarFim() {
  const { partida } = lido
  if (!partida || final || !config.usuario || (lido.lances?.length ?? 0) < 2) return
  // the archive's month is UTC's, by when the game ended
  const mes = new Date().toISOString().slice(0, 7).replace("-", "/")
  try {
    const jogos = (await pedir(`/player/${config.usuario.toLowerCase()}/games/${mes}`))?.games ?? []
    const jogo = jogos.slice(-5).reverse().find((j) => mesmaPartida(j, lido, config.usuario))
    if (!jogo || partida !== lido.partida) return
    // the record also puts right any move the reader took in another order
    final = { ...desfecho(jogo), jogo: lancesDo(jogo.pgn, Chess) }
    log("fim:", final.resultado.motivo, jogo.url)
    writeFileSync(join(CACHE, `${new Date(partida).toISOString().slice(0, 19).replaceAll(":", "-")}.json`), JSON.stringify({ lido, jogo }, null, 1))
    difundir()
  } catch (e) {
    log("fim:", e.message)
  }
}
setInterval(procurarFim, Number(process.env.XADREZ_ESPERA ?? 10000)).unref()

function guardar(mudanca) {
  config = { ...config, ...mudanca }
  writeFileSync(CONFIG, JSON.stringify(config, null, 1))
}

// ---- the server -----------------------------------------------------------------------------------------------------

async function corpo(req, limite) {
  const partes = []
  let n = 0
  for await (const p of req) {
    n += p.length
    if (n > limite) throw new Error("grande demais")
    partes.push(p)
  }
  return Buffer.concat(partes)
}

const servidor = http.createServer(async (req, res) => {
  const origem = req.headers.origin
  // another site's name pointed at this address would pass for it
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? "") || (origem && !ORIGENS.test(origem))) return res.writeHead(403).end()
  const cors = origem ? { "access-control-allow-origin": origem, "access-control-allow-private-network": "true", vary: "Origin" } : {}
  const json = (status, dados) => res.writeHead(status, { ...cors, "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(dados))
  const url = new URL(req.url, "http://x")
  const caminho = url.pathname
  try {
    if (req.method === "OPTIONS") return res.writeHead(204, { ...cors, "access-control-allow-methods": "GET", "access-control-allow-headers": "*" }).end()
    if (req.method === "POST") {
      if (!origem || !CASA.test(origem)) return json(403, { erro: "Só o leitor escreve aqui" })
      if (caminho === "/partida") {
        receber(JSON.parse(await corpo(req, 200000)))
        return json(200, { partida: lido.partida, fim: !!juntar().resultado })
      }
      if (caminho === "/config") {
        const { usuario, atraso } = JSON.parse(await corpo(req, 2000))
        if (usuario !== undefined && !/^[\w-]{0,25}$/.test(usuario)) return json(400, { erro: "Isso não é um usuário do chess.com" })
        guardar({ ...(usuario !== undefined && { usuario }), ...(atraso !== undefined && { atraso: Math.min(60, Math.max(0, Number(atraso) || 0)) }) })
        return json(200, config)
      }
      if (caminho === "/foto") {
        const pasta = join(CACHE, "fotos")
        mkdirSync(pasta, { recursive: true })
        const nome = `${new Date().toISOString().slice(0, 19).replaceAll(":", "-")}-${(url.searchParams.get("motivo") ?? "").replace(/[^a-z-]/g, "").slice(0, 60)}`
        writeFileSync(join(pasta, `${nome}.png`), await corpo(req, 30e6))
        writeFileSync(join(pasta, `${nome}.json`), url.searchParams.get("dados") ?? "{}")
        log("foto:", nome)
        return json(200, { ok: true })
      }
      return json(404, {})
    }
    if (req.method !== "GET") return json(405, {})
    if (caminho === "/estado") return json(200, noAr)
    if (caminho === "/config") return json(200, config)
    if (caminho === "/eventos") {
      res.writeHead(200, { ...cors, "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" })
      res.write(`retry: 2000\n\nevent: partida\ndata: ${JSON.stringify(noAr)}\n\n`)
      ouvintes.add(res)
      req.on("close", () => ouvintes.delete(res))
      return
    }
    const [prefixo, pasta] = Object.entries(PASTAS).find(([p]) => caminho.startsWith(p))
    const resto = normalize(decodeURIComponent(caminho.slice(prefixo.length)))
    if (resto.startsWith("..")) return json(403, {})
    const arquivo = prefixo.endsWith("/") ? join(pasta, caminho === "/" ? "index.html" : resto) : pasta
    if (!existsSync(arquivo) || arquivo.endsWith("/")) return json(404, {})
    res.writeHead(200, { ...cors, "content-type": TIPOS[extname(arquivo)] ?? "application/octet-stream", "cache-control": "no-cache" }).end(readFileSync(arquivo))
  } catch (e) {
    log(req.method, caminho, e.message)
    if (!res.headersSent) json(400, { erro: e.message })
  }
})
servidor.on("error", (e) => {
  if (e.code !== "EADDRINUSE") throw e
  log(`a porta ${PORTA} já está em uso: outra cópia rodando; saindo`)
  process.exit(0)
})
setInterval(() => { for (const res of ouvintes) res.write(": oi\n\n") }, 20000).unref()
servidor.listen(PORTA, "127.0.0.1", () => log(`xadrez em http://localhost:${PORTA}`))
