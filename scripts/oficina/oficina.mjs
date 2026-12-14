// A oficina do Claudinho: o estúdio de criação ao vivo (Luan, 2026-12-14). Cada Claudinho é uma sessão de verdade do
// Claude Code (as que ele abre no terminal, ou em segundo plano), e a cena "Oficina" mostra cada um trabalhando na sua
// bancada e andando pelas estações da oficina conforme o que a sessão faz de fato.
//
// O que chega aqui é só a CATEGORIA do que cada sessão faz (hook.py, nos hooks do Claude Code: "lendo", "construindo",
// "testando"…), nunca um caminho, um comando, um arquivo ou uma fala. E a cena só vê as sessões que o Luan pôs numa
// bancada pelo painel (a aba Oficina do dock Sala), com o nome que ele escreveu pra ela; as outras (a do mestrado, por
// exemplo) ficam só no painel, que não vai pro ar.
//
//     node scripts/oficina/oficina.mjs [--porta 8807]
//
// Rotas (127.0.0.1 só):
//   POST /evento            o hook de cada sessão (hook.py)
//   GET  /cena              SSE: as bancadas, o que cada Claudinho faz, a cortina (oficina.html, vai pro ar)
//   GET  /painel            SSE: tudo isso e mais as sessões abertas com seus nomes (só o dock)
//   POST /painel            ações do dock: { acao: "bancada", chave, rotulo, cor } · { acao: "tirar", chave }
//                           · { acao: "cortina", fechada } · { acao: "ordem", chaves: [...] }
// O que o Luan escolhe (bancadas, cortina) fica em ~/.cache/muanlartins/oficina.json.
import http from "node:http"
import { execFile } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const args = process.argv.slice(2)
const PORTA = Number(args[args.indexOf("--porta") + 1]) || 8807
// --config <file> for a test server, so a try never touches Luan's benches
const ARQUIVO = args.includes("--config") ? path.resolve(args[args.indexOf("--config") + 1]) : path.join(os.homedir(), ".cache/muanlartins/oficina.json")
export const MAX_BANCADAS = 6

// What the scene may draw. The hook only ever sends one of these words.
export const ESTACOES = ["estante", "bancada", "maquina", "ilha", "prancheta", "telao", "expedicao"]
const EVENTOS = new Set(["inicio", "pensando", "ferramenta", "feito", "falhou", "esperando", "pronto", "ajudante+", "ajudante-", "fim"])
export const CORES = ["#d97757", "#85a7ff", "#ffd166", "#7bd389", "#f28fb1", "#b69cff"]

// ---------- state ----------
/** chave → { chave, pid, sessao, nome, estado, estacao, desde, visto, acoes, falhas, ajudantes: Map } */
const sessoes = new Map()
let config = { bancadas: [], cortina: false }
try {
  const c = JSON.parse(fs.readFileSync(ARQUIVO, "utf8"))
  config = { bancadas: Array.isArray(c.bancadas) ? c.bancadas.slice(0, MAX_BANCADAS) : [], cortina: !!c.cortina }
} catch {
  // first run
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
      sessoes.delete(s.chave)
      break
  }
  return true
}

/** Time moves a Claudinho along when nothing comes: done → resting, a long stretch without news → back to thinking. */
export function passarTempo(agora = Date.now()) {
  let mudou = false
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
/** The scene's view: the benches only, by the name Luan gave them; nothing else of the sessions. */
export function vistaDaCena(agora = Date.now()) {
  return {
    cortina: config.cortina,
    bancadas: config.bancadas.map((b, i) => {
      const s = sessoes.get(b.chave)
      return {
        i,
        rotulo: b.rotulo || `Claudinho ${i + 1}`,
        cor: CORES.includes(b.cor) ? b.cor : CORES[i % CORES.length],
        presente: !!s,
        estado: s?.estado ?? "ausente",
        estacao: s?.estacao ?? "bancada",
        ha: s ? Math.round((agora - s.desde) / 1000) : 0,
        acoes: s?.acoes ?? 0,
        falhou: s?.falhouEm ? Math.round((agora - s.falhouEm) / 1000) : null,
        ajudantes: s ? [...s.ajudantes.values()].map((a) => ({ estacao: a.estacao, acoes: a.acoes })).slice(0, 3) : [],
      }
    }),
  }
}
function vistaDoPainel(agora = Date.now()) {
  return {
    ...vistaDaCena(agora),
    configBancadas: config.bancadas,
    cores: CORES,
    sessoes: [...sessoes.values()]
      .filter((s) => agora - s.visto < 6 * 3600_000 || config.bancadas.some((b) => b.chave === s.chave))
      .sort((a, b) => b.visto - a.visto)
      .map((s) => ({ chave: s.chave, nome: s.nome || "sem nome", estado: s.estado, estacao: s.estacao, visto: Math.round((agora - s.visto) / 1000), bancada: config.bancadas.findIndex((b) => b.chave === s.chave) })),
  }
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
function avisar() {
  const agora = Date.now()
  const cena = `data: ${JSON.stringify(vistaDaCena(agora))}\n\n`
  const painel = `data: ${JSON.stringify(vistaDoPainel(agora))}\n\n`
  for (const r of ouvintes.cena) r.write(cena)
  for (const r of ouvintes.painel) r.write(painel)
}

function cabecalhos(res, extra = {}) {
  res.setHeader("Access-Control-Allow-Origin", "*")
  res.setHeader("Access-Control-Allow-Headers", "content-type")
  res.setHeader("Access-Control-Allow-Private-Network", "true")
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v)
}
function corpo(req) {
  return new Promise((ok) => {
    let b = ""
    req.on("data", (d) => {
      b += d
      if (b.length > 8192) req.destroy()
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

function acaoDoPainel(a) {
  if (!a || typeof a !== "object") return "ação inválida"
  const rotulo = typeof a.rotulo === "string" ? a.rotulo.trim().slice(0, 40) : undefined
  switch (a.acao) {
    case "bancada": {
      if (typeof a.chave !== "string" || !sessoes.has(a.chave) && !config.bancadas.some((b) => b.chave === a.chave)) return "sessão desconhecida"
      const b = config.bancadas.find((x) => x.chave === a.chave)
      const cor = CORES.includes(a.cor) ? a.cor : undefined
      if (b) Object.assign(b, rotulo !== undefined ? { rotulo } : {}, cor ? { cor } : {})
      else {
        if (config.bancadas.length >= MAX_BANCADAS) return `a oficina tem ${MAX_BANCADAS} bancadas`
        const livre = CORES.find((c) => !config.bancadas.some((x) => x.cor === c)) ?? CORES[0]
        config.bancadas.push({ chave: a.chave, rotulo: rotulo ?? "", cor: cor ?? livre })
      }
      break
    }
    case "tirar":
      config.bancadas = config.bancadas.filter((b) => b.chave !== a.chave)
      break
    case "ordem":
      if (Array.isArray(a.chaves)) config.bancadas = a.chaves.map((c) => config.bancadas.find((b) => b.chave === c)).filter(Boolean)
      break
    case "cortina":
      config.cortina = !!a.fechada
      break
    default:
      return "ação desconhecida"
  }
  salvar()
  return null
}

function servir() {
  const servidor = http.createServer(async (req, res) => {
    cabecalhos(res)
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
      req.on("close", () => ouvintes[qual].delete(res))
      return
    }
    if (req.method === "POST" && url.pathname === "/painel") {
      const erro = acaoDoPainel(await corpo(req))
      if (!erro) avisar()
      res.writeHead(erro ? 400 : 200, { "Content-Type": "application/json" })
      return res.end(JSON.stringify(erro ? { erro } : { ok: true }))
    }
    res.writeHead(404).end()
  })
  servidor.listen(PORTA, "127.0.0.1", () => console.log(`oficina em http://127.0.0.1:${PORTA}`))
  setInterval(() => passarTempo() && avisar(), 5000)
  // the "há N s" the scene shows moves on its own, and SSE needs a word now and then
  setInterval(avisar, 15000)
  lerAgentes()
  setInterval(lerAgentes, 20000)
}

if (import.meta.url === `file://${process.argv[1]}`) servir()
