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
//   POST /anfitriao         { texto } o Luan escreveu ao anfitrião · { acao: "reiniciar" }
//   GET  /anfitriao/pode    ?para=<sessão>: a guarda do anfitrião (guarda.py) pergunta se é de uma bancada
//   POST /voz               { acao: "ligar" | "comecar" | "parar" | "desligar" }: o aperte-pra-falar (voz.py)
//   GET  /voz/<id>.mp3      a fala do anfitrião
//   POST /vitrine           { caminho | url, titulo, sessao }: uma bancada propõe uma prévia (vitrine.mjs)
//   GET  /vitrine/<id>      o arquivo de uma prévia (o painel a vê antes; a cena só a que está no ar)
// O que o Luan escolhe (bancadas, cortina) fica em ~/.cache/muanlartins/oficina.json.
import http from "node:http"
import { execFile, spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { Anfitriao, NOME as NOME_DO_ANFITRIAO } from "./anfitriao.mjs"
import { criarVitrine } from "./vitrine.mjs"

const args = process.argv.slice(2)
const PORTA = Number(args[args.indexOf("--porta") + 1]) || 8807
// --config <file> for a test server, so a try never touches Luan's benches
const ARQUIVO = args.includes("--config") ? path.resolve(args[args.indexOf("--config") + 1]) : path.join(os.homedir(), ".cache/muanlartins/oficina.json")
export const MAX_BANCADAS = 6
const AQUI = path.dirname(fileURLToPath(import.meta.url))
// the narrator's venv has edge-tts
const PYTHON_DA_VOZ = path.join(os.homedir(), ".local/share/applio/.venv/bin/python")
const AUDIOS = path.join(os.homedir(), ".cache/muanlartins/oficina-voz")
// the vitrine's copies; a test server (--config) keeps its own beside its config
const VITRINE = args.includes("--config") ? `${ARQUIVO}.vitrine` : path.join(os.homedir(), ".cache/muanlartins/oficina-vitrine")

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
const vitrine = criarVitrine({ pasta: VITRINE, aoMudar: () => avisar() })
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
  // the host's latest line, spoken by the scene (so OBS puts it on the air and in Luan's headphones)
  const fala = [...conversa].reverse().find((l) => l.quem === "anfitriao" && l.audio)
  return {
    cortina: config.cortina,
    fase: faseDaConversa(),
    // the one preview on the air, which Luan approved in the dock (vitrine.mjs), or null
    vitrine: vitrine.vistaDaCena(config.bancadas),
    // the paper planes: each message to a bench and each answer back, by the bench's place, for a minute
    voos: conversa
      .filter((l) => agora - l.em < 60_000 && ((l.quem === "recado" && !l.recusado && l.chave) || (l.quem === "anfitriao" && l.de)))
      .map((l) => ({ id: l.id, volta: l.quem === "anfitriao", bancada: config.bancadas.findIndex((b) => b.chave === (l.chave ?? l.de)), idade: Math.round((agora - l.em) / 1000) }))
      .filter((v) => v.bancada >= 0),
    fala: fala && agora - fala.em < 90_000 ? { id: fala.id, texto: fala.texto, audio: fala.audio, idade: Math.round((agora - fala.em) / 1000) } : null,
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
    vitrine: vitrine.vistaDoPainel(),
    configBancadas: config.bancadas,
    cores: CORES,
    conversa,
    fase: faseDaConversa(),
    cenas: ouvintes.cena.size,
    anfitriao: anfitriao?.estado ?? "parado",
    voz: { ...voz },
    sessoes: [...sessoes.values()]
      .filter((s) => !ehAnfitriao(s))
      .filter((s) => agora - s.visto < 6 * 3600_000 || config.bancadas.some((b) => b.chave === s.chave))
      .sort((a, b) => b.visto - a.visto)
      .map((s) => ({ chave: s.chave, nome: s.nome || "sem nome", estado: s.estado, estacao: s.estacao, visto: Math.round((agora - s.visto) / 1000), bancada: config.bancadas.findIndex((b) => b.chave === s.chave) })),
  }
}

// ---------- the host Claudinho and the voice ----------
/** { id, quem: "luan" | "anfitriao" | "recado" | "aviso", texto, para?, voz?, audio?, em } */
const conversa = []
let seq = 0
function anotar(linha) {
  const l = { id: ++seq, em: Date.now(), ...linha }
  conversa.push(l)
  while (conversa.length > 80) conversa.shift()
  avisar()
  return l
}
const semRef = (nome) => String(nome ?? "").replace(/\s*\[[^\]]*\]\s*$/, "").trim()
const ehAnfitriao = (s) => (anfitriao?.pid && s.pid === anfitriao.pid) || semRef(s.nome) === NOME_DO_ANFITRIAO
/** The bench whose session goes by that name (as ListAgents writes it, with or without its [ref]). */
function bancadaDaSessao(nome) {
  const alvo = semRef(nome)
  return alvo ? config.bancadas.find((b) => semRef(sessoes.get(b.chave)?.nome) === alvo) ?? null : null
}
const FAZENDO = { estante: "lendo", bancada: "construindo", maquina: "testando", ilha: "editando vídeo", prancheta: "modelando em 3D", telao: "no navegador", expedicao: "publicando" }
function contexto() {
  const vista = vistaDaCena()
  const linhas = config.bancadas.map((b, i) => {
    const s = sessoes.get(b.chave)
    const v = vista.bancadas[i]
    if (!s) return `- "${v.rotulo}": a sessão dela está fechada`
    const agora = v.estado === "trabalhando" ? FAZENDO[v.estacao] : { pensando: "pensando", esperando: "esperando o Luan", pronto: "acabou de terminar", parado: "parada" }[v.estado] ?? v.estado
    return `- "${v.rotulo}": sessão "${semRef(s.nome)}", ${agora}`
  })
  return `[Bancadas agora]\n${linhas.join("\n") || "- nenhuma (diga ao Luan que ele põe uma sessão numa bancada pelo painel)"}`
}

/**
 * What the host says goes on the air: a safety net under its prompt. Each session's name becomes its bench's label, or
 * "uma sessão particular" when it isn't on one; paths, e-mails, URLs and markdown go.
 * nomes: [{ nome, rotulo|null }]
 */
export function limparFala(texto, nomes) {
  // the benches' labels are what may be said: kept aside first, so a session's name inside one (or one inside a name)
  // isn't taken for the other
  const rotulos = [...new Set(nomes.map((n) => n.rotulo).filter(Boolean))].sort((a, b) => b.length - a.length)
  let t = String(texto)
  rotulos.forEach((r, i) => {
    t = t.split(r).join(`\u0000${i}\u0000`)
  })
  for (const { nome, rotulo } of [...nomes].sort((a, b) => b.nome.length - a.nome.length)) {
    if (!nome || nome.length < 3) continue
    const escapado = nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    t = t.replace(new RegExp(`(?:a |da |na |pra |para a |sessão |bancada )?["“«]?${escapado}["”»]?(?:\\s*\\[[^\\]]*\\])?["”»]?`, "gi"), (achado) => {
      const artigo = /^(a |da |na |pra |para a )/i.exec(achado)?.[0] ?? ""
      return rotulo ? `${artigo}${rotulo}` : `${artigo}uma sessão particular`
    })
  }
  return t
    .replace(/\u0000(\d+)\u0000/g, (_, i) => `\u0001${i}\u0001`)
    .replace(/\S+@\S+\.\w+/g, "um e-mail")
    .replace(/https?:\/\/\S+/g, "um link")
    .replace(/(?:~|\.{1,2})?\/(?:[\w.-]+\/)+[\w.-]*/g, "um arquivo")
    .replace(/[*_`#]+/g, "")
    .replace(/\s+/g, " ")
    .replace(/\u0001(\d+)\u0001/g, (_, i) => rotulos[i])
    .trim()
}
// every name a session ever had stays known to the filter, the closed ones too (the host may still name them)
const nomesVistos = new Map() // name → session key
function nomesDasSessoes() {
  for (const x of sessoes.values()) if (!ehAnfitriao(x) && semRef(x.nome)) nomesVistos.set(semRef(x.nome), x.chave)
  return [...nomesVistos].map(([nome, chave]) => ({ nome, rotulo: config.bancadas.find((b) => b.chave === chave)?.rotulo || null }))
}

let anfitriao = null
function oAnfitriao() {
  if (!anfitriao && !args.includes("--sem-anfitriao")) {
    const i = args.indexOf("--modelo")
    anfitriao = new Anfitriao({
      modelo: i >= 0 ? args[i + 1] : "haiku",
      guarda: `python3 -I ${JSON.stringify(path.join(AQUI, "guarda.py"))} ${PORTA}`,
      aoFalar: (texto, { resposta } = {}) => {
        const limpo = limparFala(texto, nomesDasSessoes())
        falar(anotar({ quem: "anfitriao", texto: limpo, ...(resposta ? { de: quemRespondeu(limpo) } : {}) }))
      },
      aoRecado: ({ para, mensagem }) => {
        const b = bancadaDaSessao(para)
        anotar({ quem: "recado", para: b ? b.rotulo || "sem nome" : semRef(para), chave: b?.chave, recusado: !b, texto: mensagem })
      },
      aoMudar: () => avisar(),
    })
    anfitriao.iniciar()
  }
  return anfitriao
}
/**
 * Which bench a reply the host passes on came from: the open message to a bench named in the line, else the oldest
 * still open (within 15 minutes). Its key, for the scene's paper plane back.
 */
function quemRespondeu(texto) {
  const abertos = conversa.filter((l) => l.quem === "recado" && !l.recusado && !l.respondido && l.chave && Date.now() - l.em < 15 * 60_000)
  const r = abertos.find((l) => l.para && texto.includes(l.para)) ?? abertos[0]
  if (!r) return undefined
  r.respondido = true
  return r.chave
}
function luanDisse(texto, porVoz = false) {
  anotar({ quem: "luan", texto, voz: porVoz })
  const a = oAnfitriao()
  if (!a) return anotar({ quem: "aviso", texto: "O anfitrião está desligado neste servidor." })
  a.dizer(`${contexto()}\n\n[O Luan disse${porVoz ? ", por voz (transcrito, pode ter erro)" : ""}]\n${texto}`)
}

/**
 * The host's line as speech, streamed: the line gets its audio as soon as the first bytes come (~1.5 s, where the
 * whole MP3 took 3–6 s), and GET /voz/<name> sends what came and then the rest as it comes. Kept as a file for an
 * hour afterwards, for a replay.
 */
const falando = new Map() // name → { partes: Buffer[], fim: boolean, ouvintes: Set<res> }
function falar(linha) {
  fs.mkdirSync(AUDIOS, { recursive: true })
  const nome = `${linha.id}-${Date.now()}.mp3`
  const fluxo = { partes: [], fim: false, ouvintes: new Set() }
  falando.set(nome, fluxo)
  const p = spawn(PYTHON_DA_VOZ, [path.join(AQUI, "voz.py"), "falar"], { stdio: ["pipe", "pipe", "pipe"] })
  p.stdin.end(linha.texto)
  p.stderr.on("data", (d) => process.stderr.write(d))
  p.stdout.on("data", (d) => {
    fluxo.partes.push(d)
    for (const res of fluxo.ouvintes) res.write(d)
    if (!linha.audio) {
      linha.audio = nome
      avisar()
    }
  })
  p.on("close", (codigo) => {
    fluxo.fim = true
    for (const res of fluxo.ouvintes) res.end()
    fluxo.ouvintes.clear()
    if (codigo === 0 && fluxo.partes.length) fs.writeFileSync(path.join(AUDIOS, nome), Buffer.concat(fluxo.partes))
    falando.delete(nome)
  })
  // an hour of speech is plenty
  for (const f of fs.readdirSync(AUDIOS)) {
    const c = path.join(AUDIOS, f)
    if (Date.now() - fs.statSync(c).mtimeMs > 3600_000) fs.rmSync(c, { force: true })
  }
}

// push-to-talk: voz.py servico keeps the mic open while the voice is on (ffmpeg takes seconds to open it)
const voz = { ligada: false, pronta: false, gravando: false, transcrevendo: false, erro: null }
/**
 * Where the conversation is, for the dock and the scene to show the wait: "ouvindo" (he holds the button),
 * "transcrevendo", "pensando" (the host's turn), "preparando" (a line of his still without its speech), or null.
 */
function faseDaConversa() {
  if (voz.gravando) return "ouvindo"
  if (voz.transcrevendo) return "transcrevendo"
  const ultima = conversa.at(-1)
  if (ultima?.quem === "anfitriao" && !ultima.audio && Date.now() - ultima.em < 15_000) return "preparando"
  if (anfitriao?.estado === "pensando") return "pensando"
  return null
}
let ouvido = null
function servicoDeVoz() {
  if (ouvido) return ouvido
  const p = spawn("python3", [path.join(AQUI, "voz.py"), "servico"], { stdio: ["pipe", "pipe", "pipe"] })
  ouvido = p
  let resto = ""
  p.stdout.on("data", (d) => {
    resto += d
    let i
    while ((i = resto.indexOf("\n")) >= 0) {
      const linha = resto.slice(0, i)
      resto = resto.slice(i + 1)
      let r
      try {
        r = JSON.parse(linha)
      } catch {
        continue
      }
      if (r.pronto) Object.assign(voz, { pronta: true, erro: null })
      if (r.erro) voz.erro = r.erro
      if ("texto" in r) {
        voz.transcrevendo = false
        if (r.texto) luanDisse(r.texto, true)
        else anotar({ quem: "aviso", texto: r.segundos < 0.6 ? "Foi curtinho demais: segure enquanto fala." : "Não entendi nada nessa fala." })
      }
      if (r.desligado) Object.assign(voz, { ligada: false, pronta: false })
      avisar()
    }
  })
  p.stderr.on("data", (d) => process.stderr.write(d))
  p.stdin.on("error", () => {})
  p.on("exit", () => {
    ouvido = null
    Object.assign(voz, { ligada: false, pronta: false, gravando: false })
    avisar()
  })
  return p
}
function acaoDeVoz(acao) {
  const mandar = (c) => servicoDeVoz().stdin.write(`${c}\n`)
  switch (acao) {
    case "ligar":
      voz.ligada = true
      mandar("ligar")
      break
    case "comecar":
      if (!voz.ligada) {
        voz.ligada = true
        mandar("ligar")
      }
      voz.gravando = true
      mandar("comecar")
      break
    case "parar":
      if (!voz.gravando) return null
      voz.gravando = false
      voz.transcrevendo = true
      mandar("parar")
      break
    case "desligar":
      if (ouvido) mandar("desligar")
      Object.assign(voz, { ligada: false, pronta: false, gravando: false })
      break
    default:
      return "ação desconhecida"
  }
  avisar()
  return null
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
      b.chave = outra.chave
      mudou = true
    }
  }
  if (mudou) salvar()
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
// names or reach the host, which passes messages on to the benches. Without an Origin it's no page: the hook, the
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

/** A bench's preview for the vitrine: from a session on a bench only, its title cleaned as the host's lines are. */
function proporNaVitrine({ caminho, url, titulo, sessao }) {
  const viva = typeof sessao === "string" && [...sessoes.values()].find((s) => s.sessao === sessao)
  const b = config.bancadas.find((x) => (viva && x.chave === viva.chave) || (sessao && x.sessao === sessao))
  const r = vitrine.propor({ caminho: typeof caminho === "string" ? caminho : undefined, url: typeof url === "string" ? url : undefined, titulo: limparFala(String(titulo ?? ""), nomesDasSessoes()) }, b)
  if (!r.erro) anotar({ quem: "aviso", texto: `${b.rotulo || "Uma bancada"} mandou uma prévia pra vitrine: veja e aprove aqui embaixo.` })
  return r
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
      if (b) Object.assign(b, rotulo !== undefined ? { rotulo } : {}, cor ? { cor } : {})
      else {
        if (config.bancadas.length >= MAX_BANCADAS) return `a oficina tem ${MAX_BANCADAS} bancadas`
        const livre = CORES.find((c) => !config.bancadas.some((x) => x.cor === c)) ?? CORES[0]
        config.bancadas.push({ chave: a.chave, sessao: sessoes.get(a.chave)?.sessao ?? null, rotulo: rotulo ?? "", cor: cor ?? livre })
      }
      break
    }
    case "vitrine":
      return vitrine.acao({ acao: a.vitrine, id: a.id })
    case "tirar":
      config.bancadas = config.bancadas.filter((b) => b.chave !== a.chave)
      vitrine.bancadaSaiu(a.chave)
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
      req.on("close", () => ouvintes[qual].delete(res))
      return
    }
    if (req.method === "GET" && url.pathname === "/anfitriao/pode") {
      const b = bancadaDaSessao(url.searchParams.get("para"))
      res.writeHead(200, { "Content-Type": "application/json" })
      return res.end(JSON.stringify(b ? { pode: true } : { pode: false, motivo: "Essa sessão não está numa bancada da Oficina: só as das bancadas recebem recados. Diga ao Luan." }))
    }
    if (req.method === "POST" && url.pathname === "/anfitriao") {
      const a = await corpo(req)
      let erro = null
      if (a?.acao === "reiniciar") {
        oAnfitriao()?.reiniciar()
        anotar({ quem: "aviso", texto: "Anfitrião reiniciado: a conversa começa do zero." })
      } else if (typeof a?.texto === "string" && a.texto.trim()) luanDisse(a.texto.trim().slice(0, 2000))
      else erro = "nada pra dizer"
      res.writeHead(erro ? 400 : 200, { "Content-Type": "application/json" })
      return res.end(JSON.stringify(erro ? { erro } : { ok: true }))
    }
    if (req.method === "POST" && url.pathname === "/voz") {
      const erro = acaoDeVoz((await corpo(req))?.acao)
      res.writeHead(erro ? 400 : 200, { "Content-Type": "application/json" })
      return res.end(JSON.stringify(erro ? { erro } : { ok: true }))
    }
    if (req.method === "POST" && url.pathname === "/vitrine") {
      const p = await corpo(req)
      const r = p && typeof p === "object" ? proporNaVitrine(p) : { erro: "pedido inválido" }
      res.writeHead(r.erro ? 400 : 200, { "Content-Type": "application/json" })
      return res.end(JSON.stringify(r))
    }
    const previa = req.method === "GET" && url.pathname.match(/^\/vitrine\/([0-9a-f]+)$/)
    if (previa) return servirPrevia(req, res, vitrine.arquivo(previa[1]))
    const audio = req.method === "GET" && url.pathname.match(/^\/voz\/([\w-]+\.mp3)$/)
    if (audio) {
      const fluxo = falando.get(audio[1])
      if (fluxo) {
        res.writeHead(200, { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" })
        for (const parte of fluxo.partes) res.write(parte)
        fluxo.ouvintes.add(res)
        req.on("close", () => fluxo.ouvintes.delete(res))
        return
      }
      const arquivo = path.join(AUDIOS, audio[1])
      if (!fs.existsSync(arquivo)) return res.writeHead(404).end()
      res.writeHead(200, { "Content-Type": "audio/mpeg", "Cache-Control": "max-age=3600" })
      return fs.createReadStream(arquivo).pipe(res)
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
  // the host starts with the server, so his first answer is quick
  oAnfitriao()
  const sair = () => {
    anfitriao?.desligar()
    ouvido?.kill()
    process.exit(0)
  }
  process.on("SIGTERM", sair)
  process.on("SIGINT", sair)
}

if (import.meta.url === `file://${process.argv[1]}`) servir()
