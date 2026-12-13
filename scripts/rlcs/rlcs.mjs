// The RLCS hub (2026-12-11, the RLCS Club Kick-Off's playoffs on the stream; since 2026-12-12 only data: Luan dropped the
// analysis studio, the split stand and the bolão, and watches the final in the Cinema scene). It runs on the stream
// PC, like scripts/voz/voz.mjs, and the Cinema's RLCS session (public/stream/cinema/painel-rlcs.js) and the RLCS tape
// (public/stream/fitas/rlcs.html) read it.
//
// What it does:
// - The bracket and the scores from BLAST's public API (the official site's own data): every series of the event with
//   its teams, schedule, best-of and each game's score as BLAST adds it, polled every 20 s (every 2 min when nothing is
//   on). A game that ends is an event ("jogo"), which the Cinema's audience cheers.
// - The official replays' numbers: ballchasing.com's groups of the event (uploaded by the "RLCS Referee" account), each
//   game's stats (no replay files), read by scripts/rlcs/apresentacao.py into the players' and teams' numbers in the
//   event. Needs a ballchasing API token in the config folder (ballchasing.txt); without one it does the rest.
//
// It serves on 127.0.0.1:8803 only to the site's pages and localhost's (Windows reaches it through WSL's port
// forwarding, as voz.mjs and the narrator):
//   GET /estado                the whole state as JSON (series, the one on now)
//   GET /eventos               server-sent events: "estado" (at once and on every change), "jogo" ({ serie, jogo,
//                              vencedor, placar })
//   GET /apresentacao/numeros  the event's numbers (scripts/rlcs/apresentacao.py, rerun after each batch of replays)
//   POST /comando              { acao: "atualizar" }: ask BLAST and ballchasing now
// The replays' stats are kept in ~/.cache/muanlartins/rlcs/replays/, and a log in ~/.cache/muanlartins/rlcs.log.
//
// Started by "RLCS muanlartins.vbs" (copy it to Startup for an event's days) or by hand:
//   node scripts/rlcs/rlcs.mjs [--torneio <BLAST id>] [--grupo <ballchasing parent group ids, comma-separated>]
// A second copy finds the port taken and quits.
import http from "node:http"
import { execFile } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync, createReadStream } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

const arg = (nome, padrao = null) => {
  const i = process.argv.indexOf(`--${nome}`)
  return i > 0 ? process.argv[i + 1] : padrao
}
const CONFIG = process.env.MUANLARTINS_CONFIG ?? "/mnt/c/Users/muanl/.config/muanlartins"
const PORTA = Number(process.env.RLCS_PORTA ?? 8803)
const TORNEIO = arg("torneio", "rlcs-club-championship-kick-off-2027")
// ballchasing's parent groups, comma-separated: each has one child group per series. The first holds days 1 and 2;
// the RLCS Referee files the later days under "RLCS 2027 Club › [1] Kick-off › Day N" (found 2026-12-12, when day 4's
// FUR vs M8 never came in: day 3's 21 games were missing too).
const GRUPOS = arg("grupo", "rlcs-club-championship-2027-kick-swq41sg2vs,day-3-gro9iiprch,day-4-0183k60iwu,day-5-8nh8cmu6cg").split(",").filter(Boolean)
const PASTA = join(homedir(), ".cache", "muanlartins", "rlcs")
const REPLAYS = join(PASTA, "replays")
const ORIGENS = /^(https:\/\/muanlartins\.com\.br|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/
const UA = "muanlartins-rlcs/1.0 (co-stream overlay)"

mkdirSync(REPLAYS, { recursive: true })
const log = (...a) => {
  const linha = `${new Date().toISOString()} ${a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ")}`
  console.log(linha)
}
const lerConfig = (arquivo) => {
  try {
    return readFileSync(join(CONFIG, arquivo), "utf8").trim()
  } catch {
    return null
  }
}

// ---- teams: names and colours ---------------------------------------------------------------

const norm = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
// Each team's colours (a draft from their brands) and the other names BLAST and the replays give them.
const EQUIPES = [
  { chave: "furia", nomes: ["furia", "fur"], cor: "#1b1b1f", detalhe: "#f4f5f7", curto: "FURIA" },
  { chave: "gentlemates", nomes: ["gentlemates", "gentle", "mates", "m8", "gm"], cor: "#3d2bd6", detalhe: "#ff4f9a", curto: "M8" },
  { chave: "teamfalcons", nomes: ["teamfalcons", "falcons", "falcon", "flc"], cor: "#0f9d58", detalhe: "#f4f5f7", curto: "FLCN" },
  { chave: "gengmobil1racing", nomes: ["gengmobil1racing", "geng", "gen", "gg", "mobil1"], cor: "#b8902b", detalhe: "#111111", curto: "GEN.G" },
  { chave: "vitality", nomes: ["vitality", "vita", "vit", "teamvitality"], cor: "#ffe500", detalhe: "#111111", curto: "VIT" },
  { chave: "shopifyrebellion", nomes: ["shopifyrebellion", "shopify", "rebellion", "sr"], cor: "#5e8e3e", detalhe: "#f2c94c", curto: "SR" },
  { chave: "ninjasinpyjamas", nomes: ["ninjasinpyjamas", "nip", "ninjas"], cor: "#141414", detalhe: "#f2d000", curto: "NIP" },
  { chave: "futesports", nomes: ["futesports", "fut"], cor: "#d7261e", detalhe: "#f4f5f7", curto: "FUT" },
  { chave: "twistedminds", nomes: ["twistedminds", "twisted", "tm", "minds"], cor: "#7b2fbe", detalhe: "#f4f5f7", curto: "TM" },
  { chave: "teamvision", nomes: ["teamvision", "vision"], cor: "#e8562a", detalhe: "#1b1b1f", curto: "VSN" },
  { chave: "teamheretics", nomes: ["teamheretics", "heretics", "th", "here"], cor: "#d4a017", detalhe: "#111111", curto: "TH" },
  { chave: "nrg", nomes: ["nrg"], cor: "#f15a24", detalhe: "#111111", curto: "NRG" },
  { chave: "karminecorp", nomes: ["karminecorp", "karmine", "kc", "kcorp"], cor: "#0ea5e9", detalhe: "#0b1640", curto: "KC" },
  { chave: "spacestation", nomes: ["spacestation", "ssg", "space"], cor: "#f7b500", detalhe: "#1b1b1f", curto: "SSG" },
  { chave: "m80", nomes: ["m80"], cor: "#e11d48", detalhe: "#111111", curto: "M80" },
]
const equipeDe = (nome) => {
  const n = norm(nome)
  return EQUIPES.find((e) => e.chave === n || e.nomes.includes(n)) ?? null
}
const PALETA = ["#2f6fe4", "#e8742a", "#2bb673", "#c2410c", "#7c3aed", "#0891b2"]

// ---- BLAST: the series --------------------------------------------------------------------------------------------------

let series = [] // as the pages get them (paraPagina)
let ultimaBusca = 0
let erroBlast = null
const jogosVistos = new Map() // serieId → number of ended games already told

async function buscarBlast() {
  const r = await fetch(`https://api.blast.tv/v2/games/rl/tournaments/${TORNEIO}/matches`, { headers: { "user-agent": UA } })
  if (!r.ok) throw new Error(`BLAST ${r.status}`)
  return r.json()
}
const vitorias = (tipo) => Math.ceil(Number(String(tipo).replace(/\D/g, "") || 7) / 2)
function timeDe(t, i) {
  if (!t) return null
  const e = equipeDe(t.name) ?? equipeDe(t.shortName)
  return {
    id: t.id,
    nome: t.name,
    curto: e?.curto ?? t.name.slice(0, 4).toUpperCase(),
    pais: t.nationality ?? null,
    cor: e?.cor ?? PALETA[i % PALETA.length],
    detalhe: e?.detalhe ?? "#f4f5f7",
  }
}
function montarSerie(m, i) {
  const a = timeDe(m.teamA, i * 2)
  const b = timeDe(m.teamB, i * 2 + 1)
  const precisa = vitorias(m.type)
  const jogos = (m.maps ?? [])
    .filter((g) => g.startedAt || g.endedAt)
    .sort((x, y) => String(x.startedAt).localeCompare(String(y.startedAt)))
    .map((g, k) => ({ n: k + 1, mapa: g.name, inicio: g.startedAt, fim: g.endedAt, a: g.teamAScore ?? 0, b: g.teamBScore ?? 0 }))
  const placarA = m.teamAScore ?? 0
  const placarB = m.teamBScore ?? 0
  const vencedor = placarA >= precisa ? "a" : placarB >= precisa ? "b" : null
  const comecou = placarA + placarB > 0 || jogos.length > 0
  const inicio = jogos[0]?.inicio ?? null
  const status = vencedor ? "encerrada" : comecou ? "aovivo" : "futura"
  return {
    id: m.id,
    nome: m.name,
    fase: faseDe(m.name),
    tipo: m.type,
    precisa,
    quando: m.scheduledAt,
    a,
    b,
    placarA,
    placarB,
    jogos,
    vencedor,
    status,
    inicio,
    transmissao: m.metadata?.externalStreamUrl ?? null,
  }
}
// "UB Semi Final 2" → "Semifinal da chave superior" (the pages' words)
function faseDe(nome) {
  const n = String(nome)
  const chave = /^UB/i.test(n) ? "chave superior" : /^LB/i.test(n) ? "chave inferior" : ""
  if (/grand/i.test(n)) return "Grande Final"
  if (/semi/i.test(n)) return `Semifinal da ${chave}`.trim()
  if (/quarter/i.test(n)) return `Quartas da ${chave}`.trim()
  if (/final/i.test(n)) return `Final da ${chave}`.trim()
  const r = n.match(/Round (\d+)/i)
  if (r) return `Rodada ${r[1]} da ${chave}`.trim()
  return n
}

async function atualizarBlast() {
  try {
    const lista = await buscarBlast()
    erroBlast = null
    ultimaBusca = Date.now()
    const novas = lista
      .sort((x, y) => String(x.scheduledAt).localeCompare(String(y.scheduledAt)) || x.index - y.index)
      .map(montarSerie)
    // a game that ended since the last look: tell the pages (the Cinema's audience cheers)
    for (const s of novas) {
      const fins = s.jogos.filter((g) => g.fim).length
      const antes = jogosVistos.get(s.id)
      if (antes != null && fins > antes) {
        for (const g of s.jogos.filter((x) => x.fim).slice(antes)) {
          const vencedor = g.a > g.b ? "a" : "b"
          log("jogo", s.nome, `${s.a?.curto} ${g.a}x${g.b} ${s.b?.curto}`)
          difundir("jogo", { serie: s.id, jogo: g.n, vencedor, time: s[vencedor], placar: [s.placarA, s.placarB], fimDaSerie: !!s.vencedor && g === s.jogos.at(-1) })
        }
      } else if (antes != null && s.vencedor && !series.find((x) => x.id === s.id)?.vencedor) {
        // BLAST sometimes adds the series' score before its games
        difundir("jogo", { serie: s.id, jogo: s.placarA + s.placarB, vencedor: s.vencedor, time: s[s.vencedor], placar: [s.placarA, s.placarB], fimDaSerie: true })
      }
      jogosVistos.set(s.id, fins)
    }
    const mudou = JSON.stringify(novas) !== JSON.stringify(series)
    series = novas
    if (mudou) mudanca()
  } catch (e) {
    erroBlast = String(e.message ?? e)
    log("BLAST falhou:", erroBlast)
  }
}
// a series on, about to start, or ended in the last 20 minutes (its last game's replay comes in after it ends: on
// 2026-12-12 FUR vs M8's game 4 waited for the 5-minute cycle)
const acabouHaPouco = (s) => s.status === "encerrada" && s.jogos?.length && Date.now() - Date.parse(s.jogos.at(-1).fim ?? 0) < 20 * 60e3
const algoAoVivo = () => series.some((s) => s.status === "aovivo" || acabouHaPouco(s)) || series.some((s) => s.status === "futura" && Math.abs(Date.parse(s.quando) - Date.now()) < 30 * 60e3)
async function cicloBlast() {
  await atualizarBlast()
  setTimeout(cicloBlast, algoAoVivo() ? 20e3 : 120e3)
}

// ---- ballchasing: the official replays and their stats --------------------------------------------------------------

const BC_TOKEN = () => lerConfig("ballchasing.txt")
const replays = new Map() // ballchasing replay id → { id, serie (BLAST id) | null, grupo, titulo, data, azul, laranja, golsAzul, golsLaranja, arquivo: bool, stats: bool, duracao }
const RINDEX = join(PASTA, "replays.json")
try {
  for (const r of JSON.parse(readFileSync(RINDEX, "utf8"))) replays.set(r.id, r)
} catch {}
const salvarReplays = () => writeFileSync(RINDEX, JSON.stringify([...replays.values()], null, 1))
let erroBallchasing = null
/** Files kept for the last 12 hours' games: a weekend day's series are up to ~35 games. */
/** ballchasing group id → when its replays were last listed, kept across restarts. */
const GINDEX = join(PASTA, "grupos.json")
const gruposLidos = new Map()
try {
  for (const [id, quando] of Object.entries(JSON.parse(readFileSync(GINDEX, "utf8")))) gruposLidos.set(id, quando)
} catch {}
/** A series' group younger than this (ms) is listed every cycle: its games may still be arriving. */
const RECHECK = 3 * 3600e3
/** After a 429, ballchasing is left alone until then. */
let bcPausa = 0
let ultimaBc = 0
let ultimaChamada = 0
async function bc(caminho, { arquivo = false } = {}) {
  const token = BC_TOKEN()
  if (!token) throw new Error("sem token do ballchasing (ballchasing.txt)")
  // at most 2 calls a second (ballchasing's limit for regular accounts)
  const espera = ultimaChamada + 600 - Date.now()
  if (espera > 0) await new Promise((r) => setTimeout(r, espera))
  ultimaChamada = Date.now()
  const r = await fetch(`https://ballchasing.com/api${caminho}`, { headers: { Authorization: token, "user-agent": UA } })
  if (r.status === 429) throw new Error("ballchasing: limite de chamadas (429)")
  if (!r.ok) throw new Error(`ballchasing ${r.status} em ${caminho}`)
  return arquivo ? Buffer.from(await r.arrayBuffer()) : r.json()
}
/** The BLAST series a ballchasing series group (or replay) is: both teams' names match. */
function serieDoReplay(azul, laranja, data) {
  const e1 = equipeDe(azul)
  const e2 = equipeDe(laranja)
  const igual = (time, e, nome) => time && ((e && equipeDe(time.nome) === e) || norm(time.nome) === norm(nome) || norm(time.nome).includes(norm(nome)) || norm(nome).includes(norm(time.nome)))
  const achadas = series.filter((s) => (igual(s.a, e1, azul) && igual(s.b, e2, laranja)) || (igual(s.a, e2, laranja) && igual(s.b, e1, azul)))
  if (achadas.length <= 1) return achadas[0] ?? null
  // the same two teams met twice (upper and lower bracket): the one whose games span the replay's date
  const t = Date.parse(data)
  return achadas.sort((x, y) => Math.abs(Date.parse(x.inicio ?? x.quando) - t) - Math.abs(Date.parse(y.inicio ?? y.quando) - t))[0]
}
async function atualizarBallchasing() {
  if (!BC_TOKEN()) {
    erroBallchasing = "sem token do ballchasing"
    return
  }
  try {
    // the event's group has one child group per series, each with its games' replays
    const filhos = []
    for (const pai of GRUPOS) filhos.push(...((await bc(`/groups?group=${pai}&count=200`)).list ?? []))
    let novos = 0
    for (const g of filhos) {
      // A series' group fills in once, within the hour after it ends: a group older than RECHECK that was already read
      // isn't asked again (ballchasing's hourly limit is a few hundred calls; every group every cycle passed it).
      const lido = gruposLidos.get(g.id)
      if (lido && Date.now() - Date.parse(g.created) > RECHECK && Date.now() - lido < 6 * 3600e3) continue
      const lista = await bc(`/replays?group=${g.id}&count=50`)
      gruposLidos.set(g.id, Date.now())
      writeFileSync(GINDEX, JSON.stringify(Object.fromEntries(gruposLidos)))
      for (const r of lista.list ?? []) {
        if (replays.has(r.id)) continue
        const azul = r.blue?.name ?? ""
        const laranja = r.orange?.name ?? ""
        const s = serieDoReplay(azul, laranja, r.date)
        const x = replays.get(r.id) ?? {
          id: r.id,
          grupo: g.name,
          titulo: r.replay_title,
          data: r.date,
          duracao: r.duration,
          azul,
          laranja,
          golsAzul: r.blue?.goals ?? 0,
          golsLaranja: r.orange?.goals ?? 0,
          mapa: r.map_name ?? r.map_code,
          prorrogacao: !!r.overtime,
          arquivo: false,
          stats: false,
          visto: new Date().toISOString(),
        }
        x.serie = s?.id ?? x.serie ?? null
        replays.set(r.id, x)
        novos++
      }
    }
    // The numbers (the Raio-X) don't count against ballchasing's quota: every game's, a few dozen a cycle.
    const semStats = [...replays.values()].filter((r) => !r.stats).sort((a, b) => String(b.data).localeCompare(String(a.data)))
    for (const r of semStats.slice(0, 15)) {
      const det = await bc(`/replays/${r.id}`)
      writeFileSync(join(REPLAYS, `${r.id}.json`), JSON.stringify(det))
      r.stats = true
      r.golsAzul = det.blue?.stats?.core?.goals ?? r.golsAzul
      r.golsLaranja = det.orange?.stats?.core?.goals ?? r.golsLaranja
    }
    const faltam = semStats.length
    salvarReplays()
    erroBallchasing = null
    ultimaBc = Date.now()
    if (novos || faltam.length) mudanca()
    if (novos || !existsSync(NUMEROS)) atualizarNumeros()
  } catch (e) {
    erroBallchasing = String(e.message ?? e)
    if (/429/.test(erroBallchasing)) bcPausa = Date.now() + 15 * 60e3
    log("ballchasing:", erroBallchasing)
  }
}
async function cicloBallchasing() {
  if (Date.now() >= bcPausa) await atualizarBallchasing()
  setTimeout(cicloBallchasing, algoAoVivo() ? 90e3 : 300e3)
}

// ---- the pages' side ------------------------------------------------------------------------------------------------------

const ouvintes = new Set()
function enviar(res, evento, dados) {
  res.write(`event: ${evento}\ndata: ${JSON.stringify(dados)}\n\n`)
}
function difundir(evento, dados) {
  for (const res of ouvintes) enviar(res, evento, dados)
}
function estado() {
  return {
    torneio: TORNEIO,
    agora: new Date().toISOString(),
    blast: { ok: !erroBlast, erro: erroBlast, em: ultimaBusca ? new Date(ultimaBusca).toISOString() : null },
    ballchasing: { ok: !erroBallchasing, erro: erroBallchasing, em: ultimaBc ? new Date(ultimaBc).toISOString() : null },
    series,
    atual: serieAtual()?.id ?? null,
  }
}
/** The series on now; else the next to start; else the last that ended. */
function serieAtual() {
  return series.find((s) => s.status === "aovivo") ?? series.find((s) => s.status === "futura" && s.a && s.b) ?? series.filter((s) => s.status === "encerrada").at(-1) ?? null
}
let mudancaAte = 0
function mudanca() {
  clearTimeout(mudancaAte)
  mudancaAte = setTimeout(() => difundir("estado", estado()), 150)
}

async function comando(c) {
  if (c.acao !== "atualizar") return { erro: "ação?" }
  await atualizarBlast()
  atualizarBallchasing()
  return { ok: true }
}

// The event's numbers (the RLCS tape and the Cinema's panel): scripts/rlcs/apresentacao.py over the replays read, again after
// each new batch, served at /apresentacao/numeros, so the page has the night's games without a release.
const NUMEROS = join(PASTA, "numeros.json")
let numerosRodando = false
function atualizarNumeros() {
  if (numerosRodando) return
  numerosRodando = true
  const script = new URL("./apresentacao.py", import.meta.url).pathname
  execFile("python3", [script, "--saida", NUMEROS], { timeout: 120e3 }, (erro, saida) => {
    numerosRodando = false
    log(erro ? `números do pré-jogo: ${erro.message}` : `números do pré-jogo: ${String(saida).trim().split("\n").pop()}`)
  })
}

const servidor = http.createServer(async (req, res) => {
  const origem = req.headers.origin
  if (origem && ORIGENS.test(origem)) {
    res.setHeader("Access-Control-Allow-Origin", origem)
    res.setHeader("Access-Control-Allow-Headers", "content-type")
    res.setHeader("Access-Control-Allow-Private-Network", "true")
  } else if (origem) {
    res.writeHead(403).end()
    return
  }
  const url = new URL(req.url, "http://x")
  if (req.method === "OPTIONS") return res.writeHead(204).end()
  if (url.pathname === "/estado") {
    res.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" })
    return res.end(JSON.stringify(estado()))
  }
  if (url.pathname === "/eventos") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" })
    res.write("retry: 3000\n\n")
    enviar(res, "estado", estado())
    ouvintes.add(res)
    const batida = setInterval(() => res.write(": .\n\n"), 25e3)
    req.on("close", () => {
      clearInterval(batida)
      ouvintes.delete(res)
    })
    return
  }
  if (url.pathname === "/apresentacao/numeros") {
    if (!existsSync(NUMEROS)) return res.writeHead(404).end()
    res.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" })
    return createReadStream(NUMEROS).pipe(res)
  }
  if (url.pathname === "/comando" && req.method === "POST") {
    let corpo = ""
    for await (const pedaco of req) corpo += pedaco
    let r
    try {
      r = await comando(JSON.parse(corpo || "{}"))
    } catch (e) {
      r = { erro: String(e.message ?? e) }
    }
    res.writeHead(r.erro ? 400 : 200, { "content-type": "application/json; charset=utf-8" })
    return res.end(JSON.stringify(r))
  }
  res.writeHead(404).end()
})
servidor.on("error", (e) => {
  if (e.code === "EADDRINUSE") {
    log(`a porta ${PORTA} já está em uso: outra cópia já roda`)
    process.exit(0)
  }
  throw e
})

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  servidor.listen(PORTA, "127.0.0.1", () => {
    log(`RLCS em http://127.0.0.1:${PORTA} (torneio ${TORNEIO})`)
    cicloBlast()
    cicloBallchasing()
  })
}
export { montarSerie, series as _series }
