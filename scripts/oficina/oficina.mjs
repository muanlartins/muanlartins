// The Oficina's server: the live's page where the channel's work being made shows (Luan, 2026-12-14), a mosaic since
// 2026-12-27 ("algo mais simples onde a gente só visualiza na tela o que está sendo feito… cada agente teria acesso à
// uma parte dessa página"; until then a 3D workshop with a talking host). Each bench is a real session of Claude Code
// or Codex.
//
// What comes in is only the KIND of thing each session does (hook.py, in their hooks: reading, building, testing…),
// never a path, a command, a file or a line. And the scene sees only the benches Luan put up in the Sala dock's Oficina
// tab: the roadmap item he picked for it (or the name he typed), its stage and the preview he approved. The other
// sessions stay in the dock, which never goes on the air.
//
//     node scripts/oficina/oficina.mjs [--porta 8807] [--config <file>] [--roadmap <file or URL>]
//
// Routes (127.0.0.1 only):
//   POST /evento            each session's hook (hook.py)
//   GET  /cena              SSE: what oficina.html draws, below
//   GET  /painel            SSE: that, the benches as set, the open sessions by name, the previews and the roadmap (dock only)
//   POST /painel            the dock's actions, acaoDoPainel()
//   POST /vitrine           { caminho | url, titulo, sessao }: a bench proposes a preview (vitrine.mjs)
//   GET  /vitrine/<id>[/capa]  a preview's file, or a video's still
//   POST /vitrine/posicao   the scene says where its sound is (the dock's player)
//   POST /janela            { id, x, y, w, h } or {}: the scene says where the highlighted video goes, for the dock to put
//                           OBS's media source under the page there (a video inside OBS's browser froze, 2026-12-15)
//
// The scene's view: { cortina, mosaico: { layout, destaque }, bancadas: [{ i, rotulo, cor, estado, estacao, ha, item:
// { titulo, frente } | null, previa: { id, tipo, src | url, capa? } | null }], saiu, proximos, video, controle }.
// `destaque` is a place in `bancadas`; `video` the id whose hole the page may open.
// What Luan picks stays in ~/.cache/muanlartins/oficina.json. The roadmap comes from the site (/canal/roadmap.json).
import http from "node:http"
import { execFile } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { criarVitrine } from "./vitrine.mjs"

const args = process.argv.slice(2)
const PORTA = Number(args[args.indexOf("--porta") + 1]) || 8807
// --config <file> for a test server, so a try never touches Luan's benches
const ARQUIVO = args.includes("--config") ? path.resolve(args[args.indexOf("--config") + 1]) : path.join(os.homedir(), ".cache/muanlartins/oficina.json")
export const MAX_BANCADAS = 6
// the vitrine's copies; a test server (--config) keeps its own beside its config
const VITRINE = args.includes("--config") ? `${ARQUIVO}.vitrine` : path.join(os.homedir(), ".cache/muanlartins/oficina-vitrine")
const CODEX = process.env.CODEX_HOME || path.join(os.homedir(), ".codex")
const ROADMAP = args.includes("--roadmap") ? args[args.indexOf("--roadmap") + 1] : "https://muanlartins.com.br/canal/roadmap.json"
const ROADMAP_GUARDADO = `${ARQUIVO.replace(/\.json$/, "")}-roadmap.json`
export const LAYOUTS = ["grade", "destaque", "cheia"]
// a freed bench goes back to one by one by itself: "por uma live"
const LIBERADA_POR = 8 * 3600_000

// What the scene may draw. The hook only ever sends one of these words.
export const ESTACOES = ["estante", "bancada", "maquina", "ilha", "prancheta", "telao", "expedicao"]
const EVENTOS = new Set(["inicio", "pensando", "ferramenta", "feito", "falhou", "esperando", "pronto", "ajudante+", "ajudante-", "fim"])
export const CORES = ["#d97757", "#85a7ff", "#ffd166", "#7bd389", "#f28fb1", "#b69cff"]

// ---------- state ----------
/** chave → { chave, pid, sessao, nome, estado, estacao, desde, visto, acoes, falhas, ajudantes: Map } */
const sessoes = new Map()
// a bench: { chave, sessao, rotulo, cor, cerebro?, item?: a roadmap entry's id, oculta?, liberada?: when it was freed }
let config = { bancadas: [], cortina: false, mosaico: { layout: "grade", destaque: null } }
try {
  const c = JSON.parse(fs.readFileSync(ARQUIVO, "utf8"))
  config = {
    bancadas: Array.isArray(c.bancadas) ? c.bancadas.slice(0, MAX_BANCADAS) : [],
    cortina: !!c.cortina,
    mosaico: { layout: LAYOUTS.includes(c.mosaico?.layout) ? c.mosaico.layout : "grade", destaque: typeof c.mosaico?.destaque === "string" ? c.mosaico.destaque : null },
  }
} catch {
  // first run
}
// Delivered (Luan, 2026-12-15: "quando uma sessão acabar… dar ela como entregue e tirar ela da bancada
// automaticamente"): a bench whose session really ended (SessionEnd, never a /clear) says "Entregue!" for ENTREGA ms, and then the bench is freed by itself. chave → { em }
const entregas = new Map()
const ENTREGA = 25_000
const vitrine = criarVitrine({ pasta: VITRINE, aoMudar: () => avisar() })
// The player of the sound or video on the air (Luan, 2026-12-15: "não consegue dar pause, voltar, mandar pra frente nem
// mexer no volume do som que a vitrine toca"): the one that plays is the scene's, in OBS, so the dock drives it from
// here. The dock's commands go to the scene, each once (seq); the scene says back where it is, for the dock's bar.
// { id, seq, comando: { seq, tipo: "tocar" | "pausar" | "pular", delta?, para? } | null, volume }
let controle = { id: null, seq: 0, comando: null, volume: 1 }
// { id, tempo, duracao, tocando, acabou, em } as the scene last said
let posicao = null
function controleDe(id) {
  if (controle.id !== id) {
    controle = { id, seq: controle.seq, comando: null, volume: 1 }
    posicao = null
  }
  return controle
}
/** The highlighted bench's preview, the only one that plays: a sound's player is the page's, a video's OBS's. */
function previaGrande() {
  const visiveis = config.bancadas.filter((b) => !b.oculta)
  if (!visiveis.length || (config.mosaico.layout === "grade" && visiveis.length > 1)) return null
  const b = visiveis.find((x) => x.chave === config.mosaico.destaque) ?? visiveis[0]
  return vitrine.daBancada(b.chave)
}
/** Where the scene put the highlighted video (POST /janela), and whether the dock has it playing there. */
let janela = null // { id, x, y, w, h, n, pronta }
let janelas = 0
const janelaAgora = () => (janela && !config.cortina && previaGrande()?.id === janela.id ? janela : null)
/** The dock's player command; returns null or the error. */
export function comandarVitrine({ comando, valor } = {}, noAr = previaGrande()) {
  if (!noAr || (noAr.tipo !== "som" && noAr.tipo !== "video")) return "nada tocando na vitrine"
  const c = controleDe(noAr.id)
  if (comando === "volume") {
    const v = Number(valor)
    if (!Number.isFinite(v)) return "volume inválido"
    c.volume = Math.min(1, Math.max(0, v))
    return null
  }
  let cmd
  if (comando === "tocar" || comando === "pausar") cmd = { tipo: comando }
  else if (comando === "pular" && Number.isFinite(Number(valor))) cmd = { tipo: "pular", delta: Math.max(-600, Math.min(600, Number(valor))) }
  else if (comando === "ir" && Number.isFinite(Number(valor))) cmd = { tipo: "pular", para: Math.max(0, Number(valor)) }
  else return "comando desconhecido"
  c.comando = { seq: ++c.seq, ...cmd }
  return null
}
function salvar() {
  fs.mkdirSync(path.dirname(ARQUIVO), { recursive: true })
  fs.writeFileSync(ARQUIVO, JSON.stringify(config, null, 2))
}

const chaveDe = (pid, sessao) => (pid ? `p${pid}` : `s${sessao}`)
function sessaoDe(e) {
  // a /clear keeps the process and changes the session's id: the process is who sits at the bench
  let s = (e.pid && sessoes.get(chaveDe(e.pid))) || [...sessoes.values()].find((x) => x.sessao === e.sessao)
  if (!s) {
    s = { chave: chaveDe(e.pid, e.sessao), pid: e.pid || null, sessao: e.sessao, nome: e.nome || "", estado: "parado", estacao: "bancada", desde: Date.now(), visto: Date.now(), acoes: 0, falhas: 0, ajudantes: new Map() }
    sessoes.set(s.chave, s)
  }
  if (e.cerebro === "codex") {
    s.cerebro = "codex"
    if (!s.nome) s.nome = nomesDoCodex().get(s.sessao) ?? ""
  }
  s.sessao = e.sessao || s.sessao
  if (e.nome) s.nome = e.nome
  s.visto = Date.now()
  return s
}

/** One reduced event from hook.py. */
export function aplicar(e, agora = Date.now()) {
  if (!e || !EVENTOS.has(e.evento)) return false
  if (e.estacao && !ESTACOES.includes(e.estacao)) e.estacao = null
  const s = sessaoDe(e)
  // back before its bench was freed (a resumed session on the same process): not delivered after all
  if (e.evento !== "fim") entregas.delete(s.chave)
  // the tool events run async (instalar.mjs): one that left before the turn ended may arrive after it
  const t = Number(e.t) * 1000 || agora
  if (["ferramenta", "feito", "falhou", "esperando"].includes(e.evento) && t < (s.fimDoTurno ?? 0)) return false
  const mudar = (estado, estacao = s.estacao) => {
    if (estado !== s.estado || estacao !== s.estacao) s.desde = agora
    s.estado = estado
    s.estacao = estacao
  }
  // a helper (a subagent) works on its own: it's a small Claudinho by the main one
  if (e.ajudante) {
    if (e.evento === "ajudante-" ) s.ajudantes.delete(e.ajudante)
    else if (e.evento === "ajudante+" || e.estacao) {
      const a = s.ajudantes.get(e.ajudante) ?? { estacao: "estante", desde: agora, acoes: 0 }
      if (e.estacao && e.estacao !== a.estacao) Object.assign(a, { estacao: e.estacao, desde: agora })
      if (e.evento === "ferramenta") a.acoes++
      s.ajudantes.set(e.ajudante, a)
    }
    return true
  }
  switch (e.evento) {
    case "inicio":
      s.ajudantes.clear()
      mudar("parado", "bancada")
      break
    case "pensando":
      s.fimDoTurno = 0
      mudar("pensando", "bancada")
      break
    case "ferramenta":
      s.acoes++
      mudar("trabalhando", e.estacao ?? s.estacao)
      break
    case "feito":
      if (s.estado === "esperando") mudar("trabalhando")
      break
    case "falhou":
      s.falhas++
      s.falhouEm = agora
      break
    case "esperando":
      mudar("esperando")
      break
    case "pronto":
      s.fimDoTurno = t
      s.ajudantes.clear()
      mudar("pronto", "bancada")
      break
    case "ajudante+":
    case "ajudante-":
      break
    case "fim":
      if (config.bancadas.some((b) => b.chave === s.chave && !ehCodex(b))) entregas.set(s.chave, { em: agora })
      sessoes.delete(s.chave)
      break
  }
  return true
}

/** Time moves a Claudinho along when nothing comes: done → resting, a long stretch without news → back to thinking. */
export function passarTempo(agora = Date.now()) {
  let mudou = false
  for (const [chave, ent] of entregas) {
    if (agora - ent.em < ENTREGA) continue
    entregas.delete(chave)
    const b = config.bancadas.find((x) => x.chave === chave)
    if (!b) continue
    config.bancadas = config.bancadas.filter((x) => x.chave !== chave)
    if (config.mosaico.destaque === chave) config.mosaico.destaque = null
    vitrine.bancadaSaiu(chave)
    salvar()
    mudou = true
  }
  for (const s of sessoes.values()) {
    if (s.estado === "pronto" && agora - s.desde > 90_000) {
      Object.assign(s, { estado: "parado", desde: agora })
      mudou = true
    }
    if (s.estado === "trabalhando" && agora - s.visto > 45_000) {
      Object.assign(s, { estado: "pensando", estacao: "bancada", desde: agora })
      mudou = true
    }
    for (const [id, a] of s.ajudantes)
      if (agora - a.desde > 10 * 60_000) {
        s.ajudantes.delete(id)
        mudou = true
      }
  }
  return mudou
}

// ---------- what goes out ----------
let roadmap = { frentes: {}, proximos: [], lancados: [], novidades: [] }
function usarRoadmap(r) {
  if (!r || typeof r !== "object" || !Array.isArray(r.proximos) || !Array.isArray(r.lancados)) return false
  roadmap = { frentes: r.frentes ?? {}, proximos: r.proximos, lancados: r.lancados, novidades: r.novidades ?? [] }
  return true
}
/** The roadmap as the site has it; the last one read stays for when there's no internet. */
async function lerRoadmap() {
  try {
    const texto = /^https?:/.test(ROADMAP) ? await fetch(ROADMAP, { signal: AbortSignal.timeout(10_000) }).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`)))) : fs.readFileSync(ROADMAP, "utf8")
    const antes = JSON.stringify(roadmap)
    if (!usarRoadmap(JSON.parse(texto)) || JSON.stringify(roadmap) === antes) return
    fs.writeFileSync(ROADMAP_GUARDADO, texto)
    avisar()
  } catch (erro) {
    console.error(`roadmap: ${erro.message}`)
  }
}
const itemDe = (id) => (id && [...roadmap.proximos, ...roadmap.lancados].find((x) => x.id === id)) || null
/** What came out today (Brasília's day) and what's next, by title: the page's left column. */
export function colunaDoRoadmap(r, naBancada, agora = Date.now()) {
  const hoje = new Date(agora).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" })
  return {
    saiu: [...new Set([...r.lancados, ...r.novidades].filter((x) => x.data === hoje).map((x) => x.titulo))].slice(0, 4),
    proximos: r.proximos.filter((x) => x.status === "proximo" && !naBancada.has(x.id)).map((x) => x.titulo).slice(0, 4),
  }
}

/** The scene's view: the benches Luan shows, by their roadmap item or the name he gave; nothing else of the sessions. */
export function vistaDaCena(agora = Date.now()) {
  const visiveis = config.bancadas.filter((b) => !b.oculta)
  const grande = previaGrande()
  return {
    cortina: config.cortina,
    mosaico: { layout: config.mosaico.layout, destaque: Math.max(0, visiveis.findIndex((b) => b.chave === config.mosaico.destaque)) },
    ...colunaDoRoadmap(roadmap, new Set(visiveis.map((b) => b.item).filter(Boolean)), agora),
    video: janelaAgora()?.pronta ? janela.id : null,
    // the dock's player for the highlighted sound: its latest command and its volume
    controle: grande?.tipo === "som" ? { id: grande.id, comando: controleDe(grande.id).comando, volume: controle.volume } : null,
    bancadas: visiveis.map((b, i) => {
      const s = sessoes.get(b.chave)
      const ent = entregas.get(b.chave)
      const x = itemDe(b.item)
      return {
        i,
        rotulo: b.rotulo || `Bancada ${i + 1}`,
        cor: CORES.includes(b.cor) ? b.cor : CORES[i % CORES.length],
        estado: ent ? "entregue" : s?.estado ?? "ausente",
        estacao: ent ? "expedicao" : s?.estacao ?? "bancada",
        ha: ent ? Math.round((agora - ent.em) / 1000) : s ? Math.round((agora - s.desde) / 1000) : 0,
        item: x ? { titulo: x.titulo, frente: roadmap.frentes[x.frente] ?? "" } : null,
        previa: vitrine.daBancada(b.chave),
      }
    }),
  }
}
function vistaDoPainel(agora = Date.now()) {
  return {
    ...vistaDaCena(agora),
    vitrine: { ...vitrine.vistaDoPainel(), tocador: tocadorDoPainel() },
    // the highlighted preview (the dock drives a video's in OBS) and where its video goes
    grande: previaGrande(),
    janela: janelaAgora(),
    configBancadas: config.bancadas.map((b) => ({ ...b, liberada: estaLiberada(b, agora), estado: entregas.has(b.chave) ? "entregue" : sessoes.get(b.chave)?.estado ?? "ausente" })),
    destacada: config.mosaico.destaque,
    cores: CORES,
    roadmap: { frentes: roadmap.frentes, proximos: roadmap.proximos, lancados: roadmap.lancados.slice(0, 60) },
    cenas: ouvintes.cena.size,
    sessoes: [...sessoes.values()]
      .filter((s) => agora - s.visto < (s.cerebro === "codex" ? 7 * 86400_000 : 6 * 3600_000) || config.bancadas.some((b) => b.chave === s.chave))
      .sort((a, b) => b.visto - a.visto)
      .map((s) => ({ chave: s.chave, nome: s.nome || (s.cerebro === "codex" ? "Codex sem nome" : "sem nome"), cerebro: s.cerebro ?? "claude", estado: s.estado, estacao: s.estacao, visto: Math.round((agora - s.visto) / 1000), bancada: config.bancadas.findIndex((b) => b.chave === s.chave) })),
  }
}
const estaLiberada = (b, agora = Date.now()) => !!b.liberada && agora - b.liberada < LIBERADA_POR

// ---------- Codex: its sessions' names ----------
const ehCodex = (b) => (sessoes.get(b.chave)?.cerebro ?? b.cerebro) === "codex"
let indiceDoCodex = { mtime: 0, nomes: new Map() }
/** Codex's thread names (its own index: the latest name of each), for the dock. */
function nomesDoCodex() {
  const f = path.join(CODEX, "session_index.jsonl")
  try {
    const m = fs.statSync(f).mtimeMs
    if (m === indiceDoCodex.mtime) return indiceDoCodex.nomes
    const nomes = new Map()
    for (const l of fs.readFileSync(f, "utf8").split("\n")) {
      try {
        const x = JSON.parse(l)
        if (x.id && x.thread_name) nomes.set(x.id, String(x.thread_name).slice(0, 80))
      } catch {
        // a line being written
      }
    }
    indiceDoCodex = { mtime: m, nomes }
  } catch {
    // no Codex here
  }
  return indiceDoCodex.nomes
}
/** The named Codex threads touched in the last week, for the dock to offer (even before its hook is trusted): Luan
 * keeps a thread per kind of work (his characters' one goes on for days). */
function lerCodex() {
  const raiz = path.join(CODEX, "sessions")
  const hoje = new Date()
  // by the day each thread began (its folder), up to a month back; then by when it last moved
  const dias = Array.from({ length: 31 }, (_, n) => n).map((n) => new Date(hoje - n * 86400_000)).map((d) => path.join(raiz, String(d.getFullYear()), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")))
  const nomes = nomesDoCodex()
  let mudou = false
  for (const dir of dias) {
    if (!fs.existsSync(dir)) continue
    for (const f of fs.readdirSync(dir)) {
      const id = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/.exec(f)?.[1]
      if (!id) continue
      const mtime = fs.statSync(path.join(dir, f)).mtimeMs
      if (Date.now() - mtime > 7 * 86400_000 || [...sessoes.values()].some((s) => s.sessao === id)) continue
      // only named threads (Luan's) show
      if (!nomes.get(id)) continue
      const s = sessaoDe({ sessao: id, cerebro: "codex", nome: nomes.get(id) })
      s.visto = mtime
      mudou = true
    }
  }
  for (const s of sessoes.values())
    if (s.cerebro === "codex" && nomes.get(s.sessao) && s.nome !== nomes.get(s.sessao)) {
      s.nome = nomes.get(s.sessao)
      mudou = true
    }
  return mudou
}
// ---------- the open sessions' names (claude agents --json) ----------
function lerAgentes() {
  execFile("claude", ["agents", "--json"], { timeout: 15000, maxBuffer: 1 << 20 }, (erro, saida) => {
    if (erro) return
    let lista
    try {
      lista = JSON.parse(saida)
    } catch {
      return
    }
    let mudou = false
    for (const a of lista) {
      if (a.kind === "background" && a.state !== "running" && a.status !== "busy" && a.status !== "idle") continue
      const e = { pid: a.pid || null, sessao: a.sessionId, nome: a.name || "" }
      const ja = (e.pid && sessoes.get(chaveDe(e.pid))) || [...sessoes.values()].find((x) => x.sessao === e.sessao)
      if (ja) {
        if (e.nome && ja.nome !== e.nome) {
          ja.nome = e.nome
          mudou = true
        }
      } else {
        const s = sessaoDe(e)
        s.estado = a.status === "busy" ? "pensando" : "parado"
        mudou = true
      }
    }
    if (mudou) avisar()
  })
}

// ---------- HTTP ----------
const ouvintes = { cena: new Set(), painel: new Set() }
/**
 * Keeps each bench on its session: by its process (a /clear changes the session's id, not the process) or, when the
 * process isn't known (the server restarted; a background session's process as `claude agents` lists it isn't the one
 * its hooks name), by the session's id.
 */
function religar() {
  let mudou = false
  for (const b of config.bancadas) {
    const s = sessoes.get(b.chave)
    if (s) {
      if (s.sessao && s.sessao !== b.sessao) {
        b.sessao = s.sessao
        mudou = true
      }
      continue
    }
    const outra = b.sessao && [...sessoes.values()].find((x) => x.sessao === b.sessao)
    if (outra && !config.bancadas.some((x) => x.chave === outra.chave)) {
      vitrine.trocarChave(b.chave, outra.chave)
      if (config.mosaico.destaque === b.chave) config.mosaico.destaque = outra.chave
      b.chave = outra.chave
      mudou = true
    }
  }
  if (mudou) salvar()
}
/** The dock's player: what's on the air and where the scene says it is (the time run on since it said it). */
function tocadorDoPainel(agora = Date.now()) {
  const noAr = previaGrande()
  if (noAr?.tipo !== "som") return null
  const p = posicao?.id === noAr.id ? posicao : null
  const tempo = p ? Math.min(p.duracao || Infinity, p.tempo + (p.tocando ? (agora - p.em) / 1000 : 0)) : 0
  return { id: noAr.id, tipo: noAr.tipo, volume: controleDe(noAr.id).volume, ouvindo: !!p, tempo, duracao: p?.duracao ?? 0, tocando: !!p?.tocando, acabou: !!p?.acabou }
}

/** Only the dock: the scene's own report of where it is needs no echo back to it. */
function avisarPainel() {
  const painel = `data: ${JSON.stringify(vistaDoPainel(Date.now()))}\n\n`
  for (const r of ouvintes.painel) r.write(painel)
}

function avisar() {
  religar()
  const agora = Date.now()
  const cena = `data: ${JSON.stringify(vistaDaCena(agora))}\n\n`
  const painel = `data: ${JSON.stringify(vistaDoPainel(agora))}\n\n`
  for (const r of ouvintes.cena) r.write(cena)
  for (const r of ouvintes.painel) r.write(painel)
}

// Only the channel's own pages may talk to it: the site (OBS loads the scene and the Sala dock from it) and pages
// served on this PC. A browser always says where a page came from (Origin) on what a page sends and on what it reads
// from another address, so any other site open in Luan's browser is refused here, before it could read the sessions'
// names or put anything on the air. Without an Origin it's no page: the hook, the
// vitrine's command, curl.
export function origemPermitida(origem) {
  if (!origem) return true
  if (origem === "https://muanlartins.com.br" || origem === "https://www.muanlartins.com.br") return true
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origem)
}
function cabecalhos(res, origem, extra = {}) {
  if (origem) res.setHeader("Access-Control-Allow-Origin", origem)
  res.setHeader("Vary", "Origin")
  res.setHeader("Access-Control-Allow-Headers", "content-type")
  res.setHeader("Access-Control-Allow-Private-Network", "true")
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v)
}
function corpo(req, limite = 8192) {
  return new Promise((ok) => {
    let b = ""
    req.on("data", (d) => {
      b += d
      if (b.length > limite) req.destroy()
    })
    req.on("end", () => {
      try {
        ok(JSON.parse(b))
      } catch {
        ok(null)
      }
    })
  })
}

/** A bench's preview for the vitrine: from a session on a bench only: in the dock for Luan, or straight to its tile when he freed the bench. */
function proporNaVitrine({ caminho, url, titulo, sessao }) {
  const viva = typeof sessao === "string" && [...sessoes.values()].find((s) => s.sessao === sessao)
  const b = config.bancadas.find((x) => (viva && x.chave === viva.chave) || (sessao && x.sessao === sessao))
  // a page is live (it can change after he looks), so it always waits for him
  const livre = b && estaLiberada(b) && !url
  return vitrine.propor({ caminho: typeof caminho === "string" ? caminho : undefined, url: typeof url === "string" ? url : undefined, titulo }, b, { aprovada: livre })
}
/** A preview's file, with ranges (a video seeks and loops on them). */
function servirPrevia(req, res, f) {
  if (!f || !fs.existsSync(f.caminho)) return res.writeHead(404).end()
  const tamanho = fs.statSync(f.caminho).size
  const m = String(req.headers.range ?? "").match(/^bytes=(\d*)-(\d*)$/)
  if (m && (m[1] || m[2])) {
    const ini = m[1] ? Number(m[1]) : Math.max(0, tamanho - Number(m[2]))
    const fim = m[1] && m[2] ? Math.min(Number(m[2]), tamanho - 1) : tamanho - 1
    if (ini > fim || ini >= tamanho) return res.writeHead(416, { "Content-Range": `bytes */${tamanho}` }).end()
    res.writeHead(206, { "Content-Type": f.tipo, "Content-Length": fim - ini + 1, "Content-Range": `bytes ${ini}-${fim}/${tamanho}`, "Accept-Ranges": "bytes" })
    return fs.createReadStream(f.caminho, { start: ini, end: fim }).pipe(res)
  }
  res.writeHead(200, { "Content-Type": f.tipo, "Content-Length": tamanho, "Accept-Ranges": "bytes" })
  fs.createReadStream(f.caminho).pipe(res)
}

function acaoDoPainel(a) {
  if (!a || typeof a !== "object") return "ação inválida"
  const rotulo = typeof a.rotulo === "string" ? a.rotulo.trim().slice(0, 40) : undefined
  switch (a.acao) {
    case "bancada": {
      if (typeof a.chave !== "string" || !sessoes.has(a.chave) && !config.bancadas.some((b) => b.chave === a.chave)) return "sessão desconhecida"
      const b = config.bancadas.find((x) => x.chave === a.chave)
      const cor = CORES.includes(a.cor) ? a.cor : undefined
      if (a.item != null && !itemDe(a.item)) return "esse item não está no roadmap"
      if (b) {
        Object.assign(b, rotulo !== undefined ? { rotulo } : {}, cor ? { cor } : {})
        if ("item" in a) b.item = a.item
        if ("oculta" in a) b.oculta = !!a.oculta
        if ("liberada" in a) b.liberada = a.liberada ? Date.now() : null
      } else {
        if (config.bancadas.length >= MAX_BANCADAS) return `a oficina tem ${MAX_BANCADAS} bancadas`
        const livre = CORES.find((c) => !config.bancadas.some((x) => x.cor === c)) ?? CORES[0]
        const nova = sessoes.get(a.chave)
        config.bancadas.push({ chave: a.chave, sessao: nova?.sessao ?? null, rotulo: rotulo ?? "", cor: cor ?? livre, item: a.item ?? null, ...(nova?.cerebro === "codex" ? { cerebro: "codex" } : {}) })
      }
      break
    }
    case "vitrine": {
      const erro = vitrine.acao({ acao: a.vitrine === "destacar" ? "mostrar" : a.vitrine, id: a.id })
      if (erro || a.vitrine !== "destacar") return erro
      const chave = vitrine.chaveDaPrevia(a.id)
      const b = config.bancadas.find((x) => x.chave === chave)
      if (!b) return "essa bancada não está mais na oficina"
      b.oculta = false
      config.mosaico = { layout: config.mosaico.layout === "cheia" ? "cheia" : "destaque", destaque: chave }
      break
    }
    case "tocador":
      return comandarVitrine(a)
    case "tirar":
      config.bancadas = config.bancadas.filter((b) => b.chave !== a.chave)
      if (config.mosaico.destaque === a.chave) config.mosaico.destaque = null
      vitrine.bancadaSaiu(a.chave)
      break
    case "ordem":
      if (Array.isArray(a.chaves)) {
        const pedidas = [...new Set(a.chaves)].map((c) => config.bancadas.find((b) => b.chave === c)).filter(Boolean)
        // one put up meanwhile isn't in his list: it stays, last
        config.bancadas = [...pedidas, ...config.bancadas.filter((b) => !pedidas.includes(b))]
      }
      break
    case "cortina":
      config.cortina = !!a.fechada
      break
    case "mosaico":
      if (a.layout !== undefined && !LAYOUTS.includes(a.layout)) return "modo desconhecido"
      if (a.destaque != null && !config.bancadas.some((b) => b.chave === a.destaque)) return "bancada desconhecida"
      config.mosaico = { layout: a.layout ?? config.mosaico.layout, destaque: a.destaque ?? config.mosaico.destaque }
      break
    // the dock has the highlighted video playing in OBS at the scene's window `n`: the page may open its hole
    case "janela":
      if (janela && janela.n === a.n) janela.pronta = true
      return null
    default:
      return "ação desconhecida"
  }
  salvar()
  return null
}

function servir() {
  const servidor = http.createServer(async (req, res) => {
    const origem = req.headers.origin
    // and only by this PC's own name for it: a site whose name points at 127.0.0.1 would be "the same page" otherwise
    const host = (req.headers.host ?? "").replace(/:\d+$/, "")
    if (!origemPermitida(origem) || !["127.0.0.1", "localhost"].includes(host)) return res.writeHead(403).end()
    cabecalhos(res, origem)
    const url = new URL(req.url, "http://x")
    if (req.method === "OPTIONS") return res.writeHead(204).end()
    if (req.method === "POST" && url.pathname === "/evento") {
      const e = await corpo(req)
      if (e && aplicar(e)) avisar()
      return res.writeHead(204).end()
    }
    if (req.method === "GET" && (url.pathname === "/cena" || url.pathname === "/painel")) {
      const qual = url.pathname.slice(1)
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" })
      res.write(`data: ${JSON.stringify(qual === "cena" ? vistaDaCena() : vistaDoPainel())}\n\n`)
      ouvintes[qual].add(res)
      req.on("close", () => {
        ouvintes[qual].delete(res)
        if (qual === "cena" && !ouvintes.cena.size) janela = null
        if (qual === "cena") avisar()
      })
      if (qual === "cena") avisar()
      return
    }
    if (req.method === "POST" && url.pathname === "/janela") {
      const p = await corpo(req)
      const n = [p?.x, p?.y, p?.w, p?.h].map(Number)
      const vale = typeof p?.id === "string" && n.every(Number.isFinite) && n[2] > 0 && n[3] > 0
      janela = vale ? { id: p.id, x: n[0], y: n[1], w: n[2], h: n[3], n: ++janelas, pronta: false } : null
      avisar()
      return res.writeHead(204).end()
    }
    // the scene, from OBS: where the highlighted sound is ({ id, tempo, duracao, tocando, acabou })
    if (req.method === "POST" && url.pathname === "/vitrine/posicao") {
      const p = await corpo(req)
      const noAr = previaGrande()
      if (p && noAr && p.id === noAr.id) {
        const n = (x) => (Number.isFinite(Number(x)) ? Math.max(0, Number(x)) : 0)
        posicao = { id: p.id, tempo: n(p.tempo), duracao: n(p.duracao), tocando: !!p.tocando, acabou: !!p.acabou, em: Date.now() }
        avisarPainel()
      }
      return res.writeHead(204).end()
    }
    if (req.method === "POST" && url.pathname === "/vitrine") {
      const p = await corpo(req)
      const r = p && typeof p === "object" ? proporNaVitrine(p) : { erro: "pedido inválido" }
      res.writeHead(r.erro ? 400 : 200, { "Content-Type": "application/json" })
      return res.end(JSON.stringify(r))
    }
    const previa = req.method === "GET" && url.pathname.match(/^\/vitrine\/([0-9a-f]+)(\/capa)?$/)
    if (previa) return servirPrevia(req, res, previa[2] ? vitrine.capa(previa[1]) : vitrine.arquivo(previa[1]))
    if (req.method === "POST" && url.pathname === "/painel") {
      const erro = acaoDoPainel(await corpo(req))
      if (!erro) avisar()
      res.writeHead(erro ? 400 : 200, { "Content-Type": "application/json" })
      return res.end(JSON.stringify(erro ? { erro } : { ok: true }))
    }
    res.writeHead(404).end()
  })
  servidor.listen(PORTA, "127.0.0.1", () => console.log(`oficina em http://127.0.0.1:${PORTA}`))
  setInterval(() => {
    if (passarTempo()) avisar()
  }, 5000)
  // the "há N s" the scene shows moves on its own, and SSE needs a word now and then
  setInterval(avisar, 15000)
  lerAgentes()
  setInterval(lerAgentes, 20000)
  lerCodex() && avisar()
  setInterval(() => lerCodex() && avisar(), 20000)
  try {
    usarRoadmap(JSON.parse(fs.readFileSync(ROADMAP_GUARDADO, "utf8")))
  } catch {
    // first run
  }
  lerRoadmap()
  setInterval(lerRoadmap, 5 * 60_000)
}

if (import.meta.url === `file://${process.argv[1]}`) servir()
