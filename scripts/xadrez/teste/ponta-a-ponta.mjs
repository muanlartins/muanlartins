// The whole road, tested: real games played on a stand-in of chess.com's page, its tab shared with the reader for real,
// and what the bridge tells the scene compared with what was played.
//   node scripts/xadrez/teste/ponta-a-ponta.mjs <partidas.json> [--pecas <folder of wp.png…>] [--n 4] [--ritmo 350] [--lado 760] [--relogio-real]: the clocks run in real time, to judge how they're read
// partidas.json is a list of games as api.chess.com/pub gives them. Needs Playwright's full Chromium.
import { spawn } from "node:child_process"
import http from "node:http"
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { Chess } from "chess.js"

const AQUI = dirname(fileURLToPath(import.meta.url))
const arg = (n, padrao) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : padrao }
const PORTA = +arg("porta", 8931)
const partidas = JSON.parse(readFileSync(process.argv[2], "utf8")).slice(0, +arg("n", 4))
const { chromium } = await import(join(AQUI, "../../../node_modules/playwright-core/index.mjs")).catch(() => import(join(homedir(), "repos/muanlartins/node_modules/playwright-core/index.mjs")))
const navegadores = join(homedir(), ".cache/ms-playwright")
const pasta = readdirSync(navegadores).filter((d) => /^chromium-\d+$/.test(d)).sort().pop()
const executavel = ["chrome-linux64/chrome", "chrome-linux/chrome"].map((c) => join(navegadores, pasta, c)).find(existsSync)
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))

// chess.com's API, with only the games already played
const acabadas = []
const gente = new Map()
for (const p of partidas) for (const c of ["white", "black"]) gente.set(p[c].username.toLowerCase(), p[c])
const api = http.createServer((req, res) => {
  const [, , nome, que] = req.url.split("/")
  const j = gente.get(nome)
  const dados = que === "games" ? { games: acabadas } : !j ? null : que === "stats" ? { chess_blitz: { last: { rating: j.rating } } } : { username: nome }
  res.writeHead(dados ? 200 : 404, { "content-type": "application/json" }).end(JSON.stringify(dados ?? {}))
}).listen(PORTA + 1)
const falso = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x")
  const f = u.pathname === "/" ? join(AQUI, "tabuleiro-falso.html") : u.pathname === "/lib/chess.js" ? join(AQUI, "../node_modules/chess.js/dist/esm/chess.js") : u.pathname.startsWith("/pecas/") && arg("pecas") ? join(arg("pecas"), u.pathname.slice(7)) : null
  if (!f || !existsSync(f)) return res.writeHead(404).end()
  res.writeHead(200, { "content-type": f.endsWith("js") ? "text/javascript" : f.endsWith("png") ? "image/png" : "text/html" }).end(readFileSync(f))
}).listen(PORTA + 2)
const cache = mkdtempSync(join(tmpdir(), "xadrez-"))
const ponte = spawn("node", [join(AQUI, "../ponte.mjs")], { env: { ...process.env, XADREZ_PORTA: PORTA, XADREZ_API: `http://127.0.0.1:${PORTA + 1}`, XADREZ_CACHE: cache, XADREZ_ESPERA: 1000 }, stdio: "inherit" })
// never hangs: past --limite seconds (default 55) everything it started is closed and it says where it was
let passo = "abrindo o navegador"
let nav
process.on("exit", () => ponte.kill())
setTimeout(async () => {
  console.log(`ERRO: passou do limite de tempo em "${passo}"`)
  await Promise.race([nav?.close(), dormir(3000)])
  process.exit(1)
}, +arg("limite", 55) * 1000)
await dormir(600)

nav = await chromium.launch({ timeout: 20000, executablePath: executavel, headless: true, args: ["--no-sandbox", "--window-size=1420,1080", "--auto-select-tab-capture-source-by-title=Tabuleiro falso", "--auto-accept-this-tab-capture", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] })
const ctx = await nav.newContext({ viewport: null })
const jogo = await ctx.newPage()
jogo.on("pageerror", (e) => console.log("falso:", e.message))
passo = "página falsa"
await jogo.goto(`http://localhost:${PORTA + 2}/?lado=${arg("lado", 760)}${arg("pecas") ? "&pecas=/pecas/" : ""}${arg("cores") ? `&cores=${arg("cores")}` : ""}`)
await jogo.waitForFunction("window.pronto")
// --sem-relogio: no clocks where the reader looks, as on the real site on 2027-01-01: the names still come, and a picture is kept
const semRelogio = process.argv.includes("--sem-relogio")
if (semRelogio) await jogo.addStyleTag({ content: ".relogio { visibility: hidden }" })
passo = "leitor"
const leitor = await ctx.newPage()
leitor.on("pageerror", (e) => console.log("leitor:", e.message))
leitor.on("console", (m) => m.type() === "error" && console.log("leitor:", m.text()))
await leitor.goto(`http://localhost:${PORTA}/`)
passo = "compartilhar a aba"
await leitor.click("#ligar")
await dormir(2500)
// --quadro: only keeps a picture of what the reader sees (in the cache's fotos/) and stops
if (process.argv.includes("--quadro")) {
  await leitor.evaluate(() => document.querySelector("#foto").click())
  await dormir(1500)
  console.log(await leitor.textContent("#situacao"), cache)
  process.exit(0)
}

// what the scene hears, with the time each move arrived
let ouvido = null
const chegada = []
const vistoEm = []
http.get(`http://127.0.0.1:${PORTA}/eventos`, (r) => {
  let resto = ""
  r.on("data", (d) => {
    resto += d
    for (;;) {
      const i = resto.indexOf("\n\n")
      if (i < 0) break
      const linha = resto.slice(0, i).split("\n").find((l) => l.startsWith("data: "))
      resto = resto.slice(i + 2)
      if (!linha) continue
      const novo = JSON.parse(linha.slice(6))
      if (novo.partida !== ouvido?.partida) chegada.length = vistoEm.length = 0
      while (chegada.length < novo.lances.length) { chegada.push(Date.now()); vistoEm.push(novo.em) }
      ouvido = novo
    }
  })
})

let falhas = 0
const eu = arg("eu", partidas[0].white.username)
for (const [i, p] of partidas.entries()) {
  passo = `partida ${i + 1}`
  const c = new Chess()
  c.loadPgn(p.pgn)
  const tempos = [...p.pgn.matchAll(/%clk (\d+):(\d+):([\d.]+)/g)].map((m) => Math.round((+m[1] * 3600 + +m[2] * 60 + +m[3]) * 1000))
  const lances = c.history().map((san, k) => ({ san, relogio: process.argv.includes("--relogio-real") ? undefined : tempos[k] })).slice(0, +arg("max", 999))
  const cor = p.black.username === eu ? "b" : "w"
  const nomes = { w: [p.white.username, p.white.rating], b: [p.black.username, p.black.rating] }
  const jogando = jogo.evaluate((x) => window.jogar(x), { cor, nomes, lances, ritmo: +arg("ritmo", 350) })
  let acertos = 0, olhadas = 0
  const conta = setInterval(async () => {
    const v = await jogo.evaluate("window.verdade").catch(() => null)
    if (!v || !ouvido) return
    for (const k of ["w", "b"]) { olhadas++; if (ouvido.relogio[k] && Math.abs(ouvido.relogio[k].ms - v.relogio[k]) < (process.argv.includes("--relogio-real") ? 2100 : 9000)) acertos++ }
  }, 1000)
  await jogando
  clearInterval(conta)
  const v = await jogo.evaluate("window.verdade")
  for (let k = 0; k < 25 && ouvido.lances.length < v.lances.length; k++) await dormir(100)
  const lidos = ouvido.lances.map((l) => l.san)
  const igual = lidos.join(" ") === v.lances.join(" ")
  const demora = v.quando.map((t, k) => (chegada[k] ?? Infinity) - t).sort((a, b) => a - b)
  p.end_time = Math.round(Date.now() / 1000) + 1
  if (+arg("max", 999) === 999) acabadas.push(p)
  await dormir(1800)
  const jogadores = ["w", "b"].map((k) => `${ouvido.jogadores[k].nome} (${ouvido.jogadores[k].rating})`).join(" x ")
  const fotos = existsSync(join(cache, "fotos")) ? readdirSync(join(cache, "fotos")).filter((n) => n.endsWith(".png")) : []
  const letras = !semRelogio || (["w", "b"].every((k) => ouvido.jogadores[k].nome) && fotos.some((n) => n.includes("sem-relogio")))
  if (semRelogio) console.log("  sem relógio: nomes", ["w", "b"].map((k) => ouvido.jogadores[k].nome).join(" x "), "· fotos", fotos.join(", "))
  const certo = igual && ouvido.minhaCor === cor && letras
  if (!certo) falhas++
  console.log(`${certo ? "OK  " : "ERRO"} partida ${i + 1}: ${lidos.length}/${v.lances.length} lances, de ${cor}; atraso mediano ${demora[demora.length >> 1]} ms, 95% ${demora[Math.floor(demora.length * 0.95)]} ms; relógio certo ${acertos}/${olhadas}; ${jogadores}; fim: ${JSON.stringify(ouvido.resultado)}`)
  const ver = v.quando.map((t, k) => (vistoEm[k] ?? Infinity) - t).sort((a, b) => a - b)
  console.log("  do tabuleiro ao leitor:", ver[ver.length >> 1], "ms · leitura:", await leitor.textContent("#ritmo"))
  if (!igual) { const k = v.lances.findIndex((s, n) => s !== lidos[n]); console.log("  divergiu no lance", k, v.lances.slice(k, k + 4), lidos.slice(k, k + 4), await leitor.textContent("#situacao")) }
}
if (arg("foto")) await jogo.screenshot({ path: arg("foto"), timeout: 5000 }).catch((e) => console.log("foto:", e.message))
await nav.close()
ponte.kill()
api.close(); falso.close()
console.log(falhas ? `${falhas} partida(s) com erro` : "Tudo certo", "· cache", cache)
process.exit(falhas ? 1 : 0)
