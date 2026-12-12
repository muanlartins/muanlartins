// The RLCS co-stream's hub (Luan, 2026-12-11: co-streaming the RLCS Club Kick-Off's playoffs, Dec 12–13 2026, with an
// analysis studio "na pegada do Podcast", a split stand, the chat's bolão and the official replays in RLR). It runs on
// the stream PC, like scripts/voz/voz.mjs, and every RLCS page reads it: the scene (public/stream/rlcs.html), the stand
// (torcida.html?rlcs=1) and the dock (public/stream/rlcs-painel.html).
//
// What it does:
// - The bracket and the scores from BLAST's public API (the official site's own data): every series of the event with
//   its teams, schedule, best-of and each game's score as BLAST adds it, polled every 20 s (every 2 min when nothing is
//   on). A game that ends is an event ("jogo"), which the stand cheers.
// - The chat's bolão, read from Twitch's chat anonymously (no bot, no reply in the chat: the scene shows each one):
//   "!palpite furia 4-2" (that team wins 4-2) for any series whose two teams are known and which hasn't started; a
//   palpite made after its series' first game started is void (BLAST's game start, when it comes, settles it). Scoring:
//   the exact score 3 points, only the winner 1. The weekend's leader gets 10 Σ, a tie splits it (Luan, 2026-12-11).
// - The split stand: "!torco furia" puts that viewer's fan in that team's colours, on its side of the stand.
// - The official replays: ballchasing.com's group of the event (uploaded by the "RLCS Referee" account), each game's
//   replay file downloaded and served to RLR (/replays/<id>.replay), and its stats (the Raio-X) served as JSON. Needs a
//   ballchasing API token in the config folder (ballchasing.txt); without one it does the rest.
//
// It serves on 127.0.0.1:8803 only to the site's pages and localhost's (Windows reaches it through WSL's port
// forwarding, as voz.mjs and the narrator):
//   GET /estado           the whole state as JSON (series, bolão ranking, stand's sides, replays, the scene's mode)
//   GET /eventos          server-sent events: "estado" (at once and on every change), "jogo" ({ serie, jogo, vencedor,
//                         placar }), "palpite" ({ login, nome, ok, texto }), "torcida" ({ login, nome, time }), "modo"
//   GET /replays/<id>.replay   a downloaded replay file
//   GET /raio-x?serie=<id>     the series' Raio-X (per game and summed per team), from the replays' stats
//   GET /apresentacao/numeros  the pre-show's numbers (scripts/rlcs/apresentacao.py, rerun after each batch of replays)
//   POST /comando         from the dock: { acao: "modo" | "fechar" | "abrir" | "cor" | "anular" | "pagar" | ... }
// The state is kept in ~/.cache/muanlartins/rlcs/estado.json (palpites, sides, closures), the replays and their stats
// beside it, and a log in ~/.cache/muanlartins/rlcs.log.
//
// Started by hand for the weekend (or by "RLCS muanlartins.vbs" if copied to Startup):
//   node scripts/rlcs/rlcs.mjs [--torneio <BLAST id>] [--canal muanlartins] [--grupo <ballchasing parent group ids, comma-separated>]
// A second copy finds the port taken and quits. --demo replays a finished day's series as if it were live (for tests).
import http from "node:http"
import { execFile } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync, createReadStream } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

const arg = (nome, padrao = null) => {
  const i = process.argv.indexOf(`--${nome}`)
  return i > 0 ? process.argv[i + 1] : padrao
}
const CONFIG = process.env.MUANLARTINS_CONFIG ?? "/mnt/c/Users/muanl/.config/muanlartins"
const PORTA = Number(process.env.RLCS_PORTA ?? 8803)
const TORNEIO = arg("torneio", "rlcs-club-championship-kick-off-2027")
const CANAL = arg("canal", "muanlartins")
// ballchasing's parent groups, comma-separated: each has one child group per series. The first holds days 1 and 2;
// the RLCS Referee files the later days under "RLCS 2027 Club › [1] Kick-off › Day N" (found 2026-12-12, when day 4's
// FUR vs M8 never came in: day 3's 21 games were missing too).
const GRUPOS = arg("grupo", "rlcs-club-championship-2027-kick-swq41sg2vs,day-3-gro9iiprch,day-4-0183k60iwu,day-5-8nh8cmu6cg").split(",").filter(Boolean)
const SIGMA_API = "https://p1rblei1o9.execute-api.us-east-1.amazonaws.com"
const PASTA = join(homedir(), ".cache", "muanlartins", "rlcs")
const REPLAYS = join(PASTA, "replays")
const ARQUIVO = join(PASTA, "estado.json")
const ORIGENS = /^(https:\/\/muanlartins\.com\.br|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/
const UA = "muanlartins-rlcs/1.0 (co-stream overlay)"
// The bolão counts from the weekend's first series (Luan: the weekend, Saturday and Sunday).
const BOLAO_DESDE = arg("desde", "2026-12-12T00:00:00Z")
const PREMIO = 10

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

// ---- the kept state ---------------------------------------------------------------------------------------------------

const salvo = (() => {
  try {
    return JSON.parse(readFileSync(ARQUIVO, "utf8"))
  } catch {
    return {}
  }
})()
const guardado = {
  palpites: salvo.palpites ?? {}, // serieId → login → { nome, id, vence: "a" | "b", a, b, em }
  torcida: salvo.torcida ?? {}, // login → { nome, id, time (team id), em }
  fechadas: salvo.fechadas ?? {}, // serieId → when Luan closed it by hand (ISO), or false when he reopened it
  cores: salvo.cores ?? {}, // team id → { cor, detalhe } set by Luan in the dock
  anulados: salvo.anulados ?? [], // logins left out of the bolão by Luan
  pago: salvo.pago ?? null, // { em, para: [{ login, sigma }] } once the prize went out
  modo: salvo.modo ?? { cena: "aovivo" },
}
let salvarAte = 0
function salvar() {
  clearTimeout(salvarAte)
  salvarAte = setTimeout(() => {
    writeFileSync(ARQUIVO + ".tmp", JSON.stringify(guardado, null, 1))
    renameSync(ARQUIVO + ".tmp", ARQUIVO)
  }, 300)
}

// ---- teams: names, the chat's words for them, colours ---------------------------------------------------------------

const norm = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
// Each team's colours (a draft from their brands, Luan changes them in the dock) and the words the chat may use.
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
  const cores = guardado.cores[t.id]
  return {
    id: t.id,
    nome: t.name,
    curto: e?.curto ?? t.name.slice(0, 4).toUpperCase(),
    pais: t.nationality ?? null,
    cor: cores?.cor ?? e?.cor ?? PALETA[i % PALETA.length],
    detalhe: cores?.detalhe ?? e?.detalhe ?? "#f4f5f7",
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
  const fechadaPorLuan = guardado.fechadas[m.id]
  const status = vencedor ? "encerrada" : comecou ? "aovivo" : "futura"
  const aberta = !!(a && b) && !vencedor && !comecou && !fechadaPorLuan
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
    aberta,
    inicio,
    noBolao: m.scheduledAt >= BOLAO_DESDE,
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
    // a game that ended since the last look: tell the pages (the stand cheers its winner's side)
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

// ---- the chat: !palpite and !torco --------------------------------------------------------------------------------------

function seriesAbertas() {
  return series.filter((s) => s.aberta && s.noBolao)
}
/** "furia 4-2", "4x2 furia", "furia 4 2", "4-2 pra furia" → { serie, vence, a, b } or { erro } */
export function lerPalpite(texto, abertas = seriesAbertas()) {
  const t = String(texto).toLowerCase()
  // the score: "4-2", "4x2", "4:2", "4 a 2", "4 2", never the digit of a name ("m8 4-1")
  const PLACAR = [/(?<![a-z0-9])(\d)\s*[-x×:]\s*(\d)(?!\d)/, /(?<![a-z0-9])(\d)\s+a\s+(\d)(?!\d)/, /(?<![a-z0-9])(\d)\s+(\d)(?!\d)/]
  const achado = PLACAR.map((r) => t.match(r)).find(Boolean)
  const numeros = achado
  if (!abertas.length) return { erro: "nenhuma série aberta pra palpite agora" }
  // which team: any word (or two words joined) that names a team of an open series
  const palavras = (achado ? t.slice(0, achado.index) + " " + t.slice(achado.index + achado[0].length) : t).split(/[^a-z0-9.]+/).filter(Boolean)
  const candidatos = []
  for (let i = 0; i < palavras.length; i++) {
    for (const w of [palavras[i], palavras[i] + (palavras[i + 1] ?? ""), palavras[i] + (palavras[i + 1] ?? "") + (palavras[i + 2] ?? "")]) {
      const e = equipeDe(w)
      for (const s of abertas) {
        for (const lado of ["a", "b"]) {
          const time = s[lado]
          if (!time) continue
          if ((e && (equipeDe(time.nome) === e)) || norm(time.nome) === norm(w) || norm(time.curto) === norm(w)) candidatos.push({ s, lado })
        }
      }
    }
  }
  const unicos = [...new Map(candidatos.map((c) => [c.s.id + c.lado, c])).values()]
  if (!unicos.length) return { erro: `qual time? ex.: !palpite ${abertas[0].a.curto.toLowerCase()} ${abertas[0].precisa}-1` }
  if (new Set(unicos.map((c) => c.s.id)).size > 1) {
    // two open series both named: take the next one to start
    unicos.sort((x, y) => String(x.s.quando).localeCompare(String(y.s.quando)))
  }
  const { s, lado } = unicos[0]
  if (!numeros) return { erro: `faltou o placar: ex.: !palpite ${s[lado].curto.toLowerCase()} ${s.precisa}-${Math.max(0, s.precisa - 2)}` }
  let x = Number(numeros[1])
  let y = Number(numeros[2])
  if (y > x) [x, y] = [y, x] // "furia 2-4" means furia wins 4-2: the named team is the winner
  if (x !== s.precisa || y >= s.precisa) return { erro: `${s.tipo === "BO7" ? "MD7" : s.tipo.replace("BO", "MD")}: o vencedor faz ${s.precisa} (ex.: ${s.precisa}-${Math.max(0, s.precisa - 2)})` }
  const outro = lado === "a" ? "b" : "a"
  return { serie: s, vence: lado, a: lado === "a" ? x : y, b: lado === "a" ? y : x, texto: `${s[lado].curto} ${x}-${y} ${s[outro].curto}` }
}

function palpitar(login, nome, id, texto) {
  const r = lerPalpite(texto)
  if (r.erro) {
    difundir("palpite", { login, nome, ok: false, texto: r.erro })
    return
  }
  const s = r.serie
  guardado.palpites[s.id] ??= {}
  const antes = guardado.palpites[s.id][login]
  guardado.palpites[s.id][login] = { nome, id, vence: r.vence, a: r.a, b: r.b, em: new Date().toISOString() }
  salvar()
  log("palpite", login, r.texto, antes ? "(trocou)" : "")
  difundir("palpite", { login, nome, ok: true, texto: r.texto, serie: s.id, trocou: !!antes })
  mudanca()
}

function torcer(login, nome, id, texto) {
  const t = String(texto).toLowerCase().trim()
  if (!t) return
  // any team of the event (from BLAST's list), by the chat's words
  const times = new Map()
  for (const s of series) for (const x of [s.a, s.b]) if (x) times.set(x.id, x)
  const e = equipeDe(t.replace(/\s+/g, "")) ?? t.split(/\s+/).map(equipeDe).find(Boolean)
  const time = [...times.values()].find((x) => (e && equipeDe(x.nome) === e) || norm(x.nome) === norm(t) || norm(x.curto) === norm(t))
  if (!time) {
    difundir("torcida", { login, nome, time: null, texto: "time? ex.: !torco furia" })
    return
  }
  guardado.torcida[login] = { nome, id, time: time.id, em: new Date().toISOString() }
  salvar()
  log("torcida", login, time.nome)
  difundir("torcida", { login, nome, time })
  mudanca()
}

function ouvirChat() {
  let ws
  let vivo = 0
  const conectar = () => {
    ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443")
    ws.onopen = () => {
      ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands")
      ws.send("PASS SCHMOOPIIE")
      ws.send(`NICK justinfan${10000 + Math.floor(Math.random() * 80000)}`)
      ws.send(`JOIN #${CANAL}`)
      log("chat: conectado em", CANAL)
    }
    ws.onmessage = ({ data }) => {
      vivo = Date.now()
      for (const linha of String(data).split("\r\n")) {
        if (!linha) continue
        if (linha.startsWith("PING")) {
          ws.send(linha.replace("PING", "PONG"))
          continue
        }
        const m = linha.match(/^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\w+ :(.*)$/)
        if (!m) continue
        const tags = Object.fromEntries((m[1] ?? "").split(";").map((kv) => kv.split("=")))
        const login = m[2].toLowerCase()
        const nome = (tags["display-name"] || login).replace(/\\s/g, " ")
        const id = tags["user-id"] || null
        const msg = m[3].trim()
        const cmd = msg.match(/^!(palpite|palpites|bolao|bolão|torco|torço|torcer|torcida)\b\s*(.*)$/i)
        if (!cmd) continue
        const c = norm(cmd[1])
        if (c === "palpite" || c === "palpites" || c === "bolao") {
          if (cmd[2]) palpitar(login, nome, id, cmd[2])
          else difundir("palpite", { login, nome, ok: false, texto: "ex.: !palpite furia 4-2" })
        } else torcer(login, nome, id, cmd[2])
      }
    }
    ws.onclose = () => {
      log("chat: caiu, reconectando")
      setTimeout(conectar, 3000)
    }
    ws.onerror = () => {}
  }
  conectar()
  // a silent socket for 6 minutes (Twitch pings every ~5): start over
  setInterval(() => {
    if (vivo && Date.now() - vivo > 6 * 60e3) {
      vivo = 0
      try {
        ws.close()
      } catch {}
    }
  }, 60e3)
}

// ---- the bolão: points and the ranking --------------------------------------------------------------------------------

/** Whether a palpite counts: made before its series' first game started (when BLAST tells it) and its maker not left out. */
function vale(serie, p, login) {
  if (guardado.anulados.includes(login)) return false
  if (serie.inicio && p.em > serie.inicio) return false
  const fechou = guardado.fechadas[serie.id]
  if (fechou && p.em > fechou) return false
  return true
}
function pontos(serie, p) {
  if (!serie.vencedor) return null
  if (p.vence !== serie.vencedor) return 0
  return p.a === serie.placarA && p.b === serie.placarB ? 3 : 1
}
function ranking() {
  const pessoas = new Map()
  for (const s of series) {
    if (!s.noBolao) continue
    for (const [login, p] of Object.entries(guardado.palpites[s.id] ?? {})) {
      if (!vale(s, p, login)) continue
      const x = pessoas.get(login) ?? { login, nome: p.nome, pontos: 0, exatos: 0, acertos: 0, palpites: 0, pendentes: 0 }
      x.nome = p.nome
      x.palpites++
      const pts = pontos(s, p)
      if (pts == null) x.pendentes++
      else {
        x.pontos += pts
        if (pts === 3) x.exatos++
        if (pts >= 1) x.acertos++
      }
      pessoas.set(login, x)
    }
  }
  return [...pessoas.values()].sort((a, b) => b.pontos - a.pontos || b.exatos - a.exatos || b.acertos - a.acertos || a.login.localeCompare(b.login))
}
function resumoPalpites(s) {
  const todos = Object.entries(guardado.palpites[s.id] ?? {}).filter(([login, p]) => vale(s, p, login))
  const placares = new Map()
  for (const [, p] of todos) {
    const k = `${p.a}-${p.b}`
    placares.set(k, (placares.get(k) ?? 0) + 1)
  }
  return {
    total: todos.length,
    a: todos.filter(([, p]) => p.vence === "a").length,
    b: todos.filter(([, p]) => p.vence === "b").length,
    placares: [...placares.entries()].sort((x, y) => y[1] - x[1]).map(([placar, n]) => ({ placar, n })),
    ultimos: todos
      .sort((x, y) => y[1].em.localeCompare(x[1].em))
      .slice(0, 12)
      .map(([login, p]) => ({ login, nome: p.nome, a: p.a, b: p.b, vence: p.vence, pontos: pontos(s, p) })),
  }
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
const RESERVA = 35
let cotaBallchasing = null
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
    // The files do (50 a day for a regular account, reset at 00:00 UTC): the last 12 hours' games always, newest
    // first; older ones only of the teams still playing, and only while RESERVA files are left for the day's games.
    const cota = (await bc("/")).quota?.replay_file_downloads ?? { max: 50, used: 0 }
    let restam = cota.max - cota.used
    const vivos = new Set(series.filter((x) => x.status !== "encerrada").flatMap((x) => [x.a?.nome, x.b?.nome]).filter(Boolean).map(norm))
    const doTimeVivo = (r) => [r.azul, r.laranja].some((n) => [...vivos].some((v) => v.includes(norm(n)) || norm(n).includes(v)))
    const recente = (r) => Date.now() - Date.parse(r.data) < 12 * 3600e3
    const semArquivo = [...replays.values()].filter((r) => !r.arquivo).sort((a, b) => String(b.data).localeCompare(String(a.data)))
    const fila = [...semArquivo.filter(recente), ...semArquivo.filter((r) => !recente(r) && doTimeVivo(r))]
    for (const r of fila.slice(0, 12)) {
      if (restam <= 0 || (!recente(r) && restam <= RESERVA)) break
      const buf = await bc(`/replays/${r.id}/file`, { arquivo: true })
      writeFileSync(join(REPLAYS, `${r.id}.replay`), buf)
      r.arquivo = true
      restam--
      log("replay baixado:", r.grupo, r.titulo ?? r.id, `(${restam} na cota de hoje)`)
    }
    cotaBallchasing = { restam, max: cota.max, zera: cota.resets_at ?? null }
    const faltam = semStats.length + semArquivo.length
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

// The Raio-X: each game's numbers per team, and the series' sums, from ballchasing's stats.
function numerosDoTime(t) {
  const st = t?.stats ?? {}
  const core = st.core ?? {}
  const boost = st.boost ?? {}
  const mov = st.movement ?? {}
  const pos = st.positioning ?? {}
  const demo = st.demo ?? {}
  return {
    gols: core.goals ?? 0,
    chutes: core.shots ?? 0,
    defesas: core.saves ?? 0,
    assistencias: core.assists ?? 0,
    pontuacao: core.score ?? 0,
    boostPorMinuto: boost.bpm ?? 0,
    boostMedio: boost.avg_amount ?? 0,
    semBoost: boost.time_zero_boost ?? 0,
    boostCheio: boost.time_full_boost ?? 0,
    roubados: boost.amount_stolen ?? 0,
    supersonico: mov.time_supersonic_speed ?? 0,
    noAr: (mov.time_low_air ?? 0) + (mov.time_high_air ?? 0),
    noChao: mov.time_ground ?? 0,
    defesaTerco: pos.time_defensive_third ?? 0,
    ataqueTerco: pos.time_offensive_third ?? 0,
    atrasDaBola: pos.time_behind_ball ?? 0,
    frenteDaBola: pos.time_infront_ball ?? 0,
    demos: demo.inflicted ?? 0,
    posse: st.ball?.possession_time ?? 0,
  }
}
function jogadores(t) {
  return (t?.players ?? []).map((p) => ({
    nome: p.name,
    gols: p.stats?.core?.goals ?? 0,
    assistencias: p.stats?.core?.assists ?? 0,
    defesas: p.stats?.core?.saves ?? 0,
    chutes: p.stats?.core?.shots ?? 0,
    pontuacao: p.stats?.core?.score ?? 0,
    mvp: !!p.stats?.core?.mvp,
    boostPorMinuto: p.stats?.boost?.bpm ?? 0,
    supersonico: p.stats?.movement?.time_supersonic_speed ?? 0,
    velocidade: p.stats?.movement?.avg_speed ?? 0,
    demos: p.stats?.demo?.inflicted ?? 0,
    ultimoHomem: p.stats?.positioning?.time_most_back ?? 0,
  }))
}
function raioX(serieId) {
  const s = series.find((x) => x.id === serieId)
  if (!s) return { erro: "série?" }
  const meus = [...replays.values()].filter((r) => r.serie === serieId && r.stats).sort((a, b) => String(a.data).localeCompare(String(b.data)))
  const jogos = []
  for (const r of meus) {
    let det
    try {
      det = JSON.parse(readFileSync(join(REPLAYS, `${r.id}.json`), "utf8"))
    } catch {
      continue
    }
    // which colour is which BLAST side
    const azulEhA = equipeDe(det.blue?.name) && equipeDe(det.blue?.name) === equipeDe(s.a?.nome) ? true : equipeDe(det.orange?.name) === equipeDe(s.a?.nome) ? false : norm(s.a?.nome).includes(norm(det.blue?.name)) || norm(det.blue?.name).includes(norm(s.a?.nome))
    const ta = azulEhA ? det.blue : det.orange
    const tb = azulEhA ? det.orange : det.blue
    jogos.push({ replay: r.id, arquivo: r.arquivo, mapa: det.map_name ?? r.mapa, duracao: det.duration, prorrogacao: !!det.overtime, a: numerosDoTime(ta), b: numerosDoTime(tb), jogadoresA: jogadores(ta), jogadoresB: jogadores(tb), azul: azulEhA ? "a" : "b", gols: golsDe(det, azulEhA) })
  }
  const soma = (lado) => {
    const t = {}
    for (const j of jogos) for (const [k, v] of Object.entries(j[lado])) t[k] = (t[k] ?? 0) + v
    return t
  }
  return { serie: s.id, a: s.a, b: s.b, jogos, totalA: soma("a"), totalB: soma("b") }
}
/** Each goal's time in the replay (seconds from the start, as RLR's clock) and scorer, for jumping to it. */
function golsDe(det, azulEhA) {
  const lista = det.goals ?? []
  return lista.map((g) => ({ tempo: g.time ?? null, lado: (g.team === "blue") === azulEhA ? "a" : "b", autor: g.player?.name ?? g.player ?? null }))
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
  const times = new Map()
  for (const s of series) for (const x of [s.a, s.b]) if (x) times.set(x.id, x)
  const contagem = {}
  for (const t of Object.values(guardado.torcida)) contagem[t.time] = (contagem[t.time] ?? 0) + 1
  return {
    torneio: TORNEIO,
    agora: new Date().toISOString(),
    blast: { ok: !erroBlast, erro: erroBlast, em: ultimaBusca ? new Date(ultimaBusca).toISOString() : null },
    ballchasing: { ok: !erroBallchasing, erro: erroBallchasing, em: ultimaBc ? new Date(ultimaBc).toISOString() : null, cota: cotaBallchasing },
    series: series.map((s) => ({ ...s, palpites: resumoPalpites(s) })),
    atual: serieAtual()?.id ?? null,
    bolao: { ranking: ranking(), premio: PREMIO, desde: BOLAO_DESDE, pago: guardado.pago, anulados: guardado.anulados },
    torcida: { quem: guardado.torcida, contagem, times: Object.fromEntries(times) },
    replays: [...replays.values()].sort((a, b) => String(a.data).localeCompare(String(b.data))),
    modo: guardado.modo,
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
  switch (c.acao) {
    case "modo":
      guardado.modo = { ...guardado.modo, ...c.modo, em: new Date().toISOString() }
      salvar()
      difundir("modo", guardado.modo)
      mudanca()
      return { ok: true }
    case "fechar":
      guardado.fechadas[c.serie] = new Date().toISOString()
      break
    case "abrir":
      guardado.fechadas[c.serie] = false
      break
    case "cor":
      guardado.cores[c.time] = { cor: c.cor, detalhe: c.detalhe }
      series = series.map((s) => ({ ...s, a: s.a?.id === c.time ? { ...s.a, cor: c.cor, detalhe: c.detalhe } : s.a, b: s.b?.id === c.time ? { ...s.b, cor: c.cor, detalhe: c.detalhe } : s.b }))
      break
    case "anular":
      if (!guardado.anulados.includes(c.login)) guardado.anulados.push(c.login)
      break
    case "desanular":
      guardado.anulados = guardado.anulados.filter((l) => l !== c.login)
      break
    case "tirarTorcida":
      delete guardado.torcida[c.login]
      break
    case "testarJogo": {
      // the dock's test: the stand cheers a side as if a game ended
      const s = series.find((x) => x.id === c.serie) ?? serieAtual()
      if (s) difundir("jogo", { serie: s.id, jogo: 0, vencedor: c.lado ?? "a", time: s[c.lado ?? "a"], placar: [s.placarA, s.placarB], teste: true })
      return { ok: true }
    }
    case "atualizar":
      await atualizarBlast()
      atualizarBallchasing()
      return { ok: true }
    case "pagar":
      return pagar()
    default:
      return { erro: "ação?" }
  }
  salvar()
  mudanca()
  return { ok: true }
}

// The prize: the weekend's leader(s) get 10 Σ (a tie splits it, rounded up), through the Σ API's prize route with the key.
async function pagar() {
  if (guardado.pago) return { erro: "já pago", pago: guardado.pago }
  if (series.some((s) => s.noBolao && s.status !== "encerrada" && s.a && s.b)) return { erro: "ainda tem série do bolão sem resultado" }
  const r = ranking()
  if (!r.length) return { erro: "ninguém no bolão" }
  const topo = r.filter((x) => x.pontos === r[0].pontos && x.exatos === r[0].exatos && x.acertos === r[0].acertos)
  const cada = Math.ceil(PREMIO / topo.length)
  const chave = lerConfig("sigma-chave.txt")
  const para = []
  for (const x of topo) {
    const resp = await fetch(`${SIGMA_API}/premio`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-chave": chave ?? "" },
      body: JSON.stringify({ login: x.login, sigma: cada, motivo: "bolão do RLCS Club Kick-Off" }),
    })
    para.push({ login: x.login, sigma: cada, ok: resp.ok, status: resp.status })
  }
  if (para.every((p) => p.ok)) {
    guardado.pago = { em: new Date().toISOString(), para }
    salvar()
    mudanca()
  }
  return { ok: para.every((p) => p.ok), para }
}

// The pre-show's numbers (rlcs-apresentacao.html): scripts/rlcs/apresentacao.py over the replays read, again after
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
  const rep = url.pathname.match(/^\/replays\/([\w-]+)\.replay$/)
  if (rep) {
    const f = join(REPLAYS, `${rep[1]}.replay`)
    if (!existsSync(f)) return res.writeHead(404).end()
    res.writeHead(200, { "content-type": "application/octet-stream", "content-length": statSync(f).size, "cache-control": "max-age=86400" })
    return createReadStream(f).pipe(res)
  }
  if (url.pathname === "/apresentacao/numeros") {
    if (!existsSync(NUMEROS)) return res.writeHead(404).end()
    res.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" })
    return createReadStream(NUMEROS).pipe(res)
  }
  if (url.pathname === "/raio-x") {
    res.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" })
    return res.end(JSON.stringify(raioX(url.searchParams.get("serie") ?? serieAtual()?.id)))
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
    log(`RLCS em http://127.0.0.1:${PORTA} (torneio ${TORNEIO}, chat #${CANAL})`)
    cicloBlast()
    ouvirChat()
    cicloBallchasing()
  })
}
export { montarSerie, ranking, guardado, series as _series }
