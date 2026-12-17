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
//   POST /anfitriao         { texto, anexos, voz } o Luan escreveu (ou falou e confirmou) ao anfitrião · { acao: "reiniciar" }
//   GET  /anfitriao/pode    ?para=<sessão>: a guarda do anfitrião (guarda.py) pergunta se é de uma bancada
//   POST /voz               { acao: "ligar" | "comecar" | "parar" | "desligar" }: o aperte-pra-falar (voz.py); a fala
//                           transcrita volta como rascunho (voz.rascunho no /painel), que o painel manda ou descarta
//   GET  /voz/<id>.mp3      a fala do anfitrião
//   POST /vitrine           { caminho | url, titulo, sessao }: uma bancada propõe uma prévia (vitrine.mjs)
//   POST /anexo?nome=       o corpo é um arquivo que o Luan colou ou arrastou no painel → { id, nome, tipo }
//   GET  /anexo/<id>        esse arquivo (só o painel o mostra; a cena nunca)
//   GET  /vitrine/<id>      o arquivo de uma prévia (o painel a vê antes; a cena só a que está no ar)
//   POST /vitrine/posicao   a cena diz onde está o som ou vídeo da vitrine (pro tocador do painel)
// O que o Luan escolhe (bancadas, cortina) fica em ~/.cache/muanlartins/oficina.json.
//
// Sessões do Codex também (2026-12-15, Luan: "é por lá que eu gero os personagens 3D"): o mesmo hook nos hooks do Codex
// (cerebro "codex"), os nomes do índice dele (~/.codex/session_index.jsonl), e os recados do anfitrião a uma bancada do
// Codex entregues aqui mesmo, como um turno da sessão (`codex exec resume`, com o acesso que a sessão já usa), com a
// resposta final de volta ao anfitrião.
import http from "node:http"
import { execFile, spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { Anfitriao, NOME as NOME_DO_ANFITRIAO } from "./anfitriao.mjs"
import { criarVitrine } from "./vitrine.mjs"
import crypto from "node:crypto"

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
// what Luan pastes or drops in the dock, for the benches to open; a week
const ANEXOS = args.includes("--config") ? `${ARQUIVO}.anexos` : path.join(os.homedir(), ".cache/muanlartins/oficina-anexos")
const CODEX = process.env.CODEX_HOME || path.join(os.homedir(), ".codex")
const COMANDO_VITRINE = path.join(AQUI, "vitrine.mjs")

// What the scene may draw. The hook only ever sends one of these words.
export const ESTACOES = ["estante", "bancada", "maquina", "ilha", "prancheta", "telao", "expedicao"]
const EVENTOS = new Set(["inicio", "pensando", "ferramenta", "feito", "falhou", "esperando", "pronto", "ajudante+", "ajudante-", "fim"])
export const CORES = ["#d97757", "#85a7ff", "#ffd166", "#7bd389", "#f28fb1", "#b69cff"]

// ---------- state ----------
/** chave → { chave, pid, sessao, nome, estado, estacao, desde, visto, acoes, falhas, ajudantes: Map } */
const sessoes = new Map()
// plano: what the scene's camera shows, the studio's podcast ("estudio") or only the workshop ("oficina", Luan's "Só a
// oficina"), following one bench's Claudinho (seguir, its key) or the panorama (null)
let config = { bancadas: [], cortina: false, plano: { modo: "estudio", seguir: null } }
try {
  const c = JSON.parse(fs.readFileSync(ARQUIVO, "utf8"))
  config = {
    bancadas: Array.isArray(c.bancadas) ? c.bancadas.slice(0, MAX_BANCADAS) : [],
    cortina: !!c.cortina,
    plano: { modo: c.plano?.modo === "oficina" ? "oficina" : "estudio", seguir: typeof c.plano?.seguir === "string" ? c.plano.seguir : null },
  }
} catch {
  // first run
}
// Delivered (Luan, 2026-12-15: "quando uma sessão acabar… dar ela como entregue e tirar ela da bancada
// automaticamente"): a bench whose session really ended (SessionEnd, never a /clear) shows its Claudinho taking the
// work to the shipping hatch, "Entregue!", for ENTREGA ms, and then the bench is freed by itself. chave → { em }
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
/** The dock's player command; returns null or the error. */
export function comandarVitrine({ comando, valor } = {}, noAr = vitrine.vistaDaCena(config.bancadas)) {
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
    if (config.plano.seguir === chave) config.plano.seguir = null
    vitrine.bancadaSaiu(chave)
    salvar()
    anotar({ quem: "aviso", texto: `Bancada ${b.rotulo || "sem nome"} entregue: a sessão acabou e a bancada ficou livre.` })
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
/** The scene's view: the benches only, by the name Luan gave them; nothing else of the sessions. */
export function vistaDaCena(agora = Date.now()) {
  // the host's latest line, spoken by the scene (so OBS puts it on the air and in Luan's headphones)
  // (or one Luan asked again from the dock's ▶: said again on the air, as a new line, `vez` telling the two apart)
  const repetida = falaRepetida && conversa.find((l) => l.id === falaRepetida.id)
  const fala = repetida ? { ...repetida, em: falaRepetida.em, vez: falaRepetida.vez } : [...conversa].reverse().find((l) => l.quem === "anfitriao" && l.audio)
  const noAr = vitrine.vistaDaCena(config.bancadas)
  const seguir = config.plano.seguir ? config.bancadas.findIndex((b) => b.chave === config.plano.seguir) : -1
  return {
    cortina: config.cortina,
    // the camera: the bench followed by its place; semLuan while only the workshop is on screen (a preview on the
    // vitrine brings the studio back, Luan with it)
    plano: { modo: config.plano.modo, seguir, semLuan: config.plano.modo === "oficina" && !noAr },
    fase: faseDaConversa(),
    // the one preview on the air, which Luan approved in the dock (vitrine.mjs), or null; a sound or a video with
    // the dock's player: its latest command and its volume
    vitrine: noAr && (noAr.tipo === "som" || noAr.tipo === "video") ? { ...noAr, controle: { comando: controleDe(noAr.id).comando, volume: controle.volume } } : noAr,
    // the paper planes: each message to a bench and each answer back, by the bench's place, for a minute
    voos: conversa
      .filter((l) => agora - l.em < 60_000 && ((l.quem === "recado" && !l.recusado && l.chave) || (l.quem === "anfitriao" && l.de)))
      .map((l) => ({ id: l.id, volta: l.quem === "anfitriao", bancada: config.bancadas.findIndex((b) => b.chave === (l.chave ?? l.de)), idade: Math.round((agora - l.em) / 1000) }))
      .filter((v) => v.bancada >= 0),
    fala: fala && agora - fala.em < 90_000 ? { id: fala.id, vez: fala.vez ?? 0, texto: fala.texto, audio: fala.audio, idade: Math.round((agora - fala.em) / 1000) } : null,
    bancadas: config.bancadas.map((b, i) => {
      const s = sessoes.get(b.chave)
      const ent = entregas.get(b.chave)
      if (ent)
        return {
          i,
          rotulo: b.rotulo || `Claudinho ${i + 1}`,
          cor: CORES.includes(b.cor) ? b.cor : CORES[i % CORES.length],
          presente: true,
          cerebro: "claude",
          estado: "entregue",
          estacao: "expedicao",
          ha: Math.round((agora - ent.em) / 1000),
          acoes: 0,
          falhou: null,
          ajudantes: [],
        }
      return {
        i,
        rotulo: b.rotulo || `Claudinho ${i + 1}`,
        cor: CORES.includes(b.cor) ? b.cor : CORES[i % CORES.length],
        presente: !!s,
        // which program the bench runs on, for its card (Codex's benches are marked as such)
        cerebro: (s?.cerebro ?? b.cerebro) === "codex" ? "codex" : "claude",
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
    vitrine: { ...vitrine.vistaDoPainel(), tocador: tocadorDoPainel() },
    configBancadas: config.bancadas,
    cores: CORES,
    conversa,
    fase: faseDaConversa(),
    // only the scenes that can play the host's voice (OBS, or a browser tab after its click): until then the dock speaks
    cenas: [...ouvintes.cena].filter((r) => r.comSom).length,
    anfitriao: anfitriao?.estado ?? "parado",
    voz: { ...voz },
    sessoes: [...sessoes.values()]
      .filter((s) => !ehAnfitriao(s))
      .filter((s) => agora - s.visto < (s.cerebro === "codex" ? 7 * 86400_000 : 6 * 3600_000) || config.bancadas.some((b) => b.chave === s.chave))
      .sort((a, b) => b.visto - a.visto)
      .map((s) => ({ chave: s.chave, nome: s.nome || (s.cerebro === "codex" ? "Codex sem nome" : "sem nome"), cerebro: s.cerebro ?? "claude", estado: s.estado, estacao: s.estacao, visto: Math.round((agora - s.visto) / 1000), bancada: config.bancadas.findIndex((b) => b.chave === s.chave) })),
  }
}

// ---------- the host Claudinho and the voice ----------
/** { id, quem: "luan" | "anfitriao" | "recado" | "aviso", texto, para?, voz?, audio?, em } */
const conversa = []
let seq = 0
/** { id, em, vez }: a host's line Luan asked to hear again (POST /anfitriao { acao: "repetir", id }), until a new one */
let falaRepetida = null
function anotar(linha) {
  const l = { id: ++seq, em: Date.now(), ...linha }
  if (l.quem === "anfitriao") falaRepetida = null
  conversa.push(l)
  while (conversa.length > 80) conversa.shift()
  avisar()
  return l
}
const semRef = (nome) => String(nome ?? "").replace(/\s*\[[^\]]*\]\s*$/, "").trim()
const ehAnfitriao = (s) => (anfitriao?.pid && s.pid === anfitriao.pid) || semRef(s.nome) === NOME_DO_ANFITRIAO
/** The bench whose session goes by that name (as ListAgents writes it, with or without its [ref]). */
function bancadaDaSessao(nome) {
  // a Codex bench isn't in ListAgents: the host writes to it as "codex:<its label>"
  const codex = /^codex:\s*(.+)$/i.exec(String(nome ?? "").trim())
  if (codex) {
    const r = codex[1].trim().toLowerCase()
    return config.bancadas.find((b) => ehCodex(b) && (b.rotulo || "").trim().toLowerCase() === r) ?? null
  }
  const alvo = semRef(nome)
  return alvo ? config.bancadas.find((b) => semRef(sessoes.get(b.chave)?.nome) === alvo) ?? null : null
}
// The host moves the scene's camera by writing to "câmera" (the guard refuses it as delivered, as a Codex bench's):
// "oficina" or "panorama" for the workshop alone, "seguir <bench's label>" to follow one, "estúdio" back to the podcast.
const ehCamera = (para) => /^c[aâ]mera$/i.test(String(para ?? "").trim())
const semAcento = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
export function planoDoRecado(texto, bancadas) {
  const t = semAcento(texto)
  if (/\b(estudio|podcast|volta|voltar|normal)\b/.test(t)) return { modo: "estudio", seguir: null }
  // the longest label named, so "Placar" never wins over "Placar do Campeonato"
  const nomeada = bancadas
    .filter((b) => (b.rotulo || "").trim() && t.includes(semAcento(b.rotulo).trim()))
    .sort((a, b) => b.rotulo.length - a.rotulo.length)[0]
  if (nomeada && /\b(segu|acompanh|foc|mostr)/.test(t)) return { modo: "oficina", seguir: nomeada.chave }
  if (/\b(oficina|panorama|bancadas|todos|geral)\b/.test(t)) return { modo: "oficina", seguir: null }
  return null
}
function cameraDoAnfitriao(mensagem) {
  const plano = planoDoRecado(mensagem, config.bancadas)
  if (!plano) return anotar({ quem: "aviso", texto: "O anfitrião pediu à câmera algo que ela não entendeu." })
  config.plano = plano
  salvar()
  const b = plano.seguir && config.bancadas.find((x) => x.chave === plano.seguir)
  anotar({ quem: "aviso", texto: plano.modo === "estudio" ? "Câmera: de volta ao estúdio." : b ? `Câmera: seguindo ${b.rotulo || "a bancada"}.` : "Câmera: só a oficina." })
}
function textoDoPlano() {
  if (config.plano.modo !== "oficina") return "no estúdio (você e o Luan)"
  const b = config.plano.seguir && config.bancadas.find((x) => x.chave === config.plano.seguir)
  return b ? `só na oficina, seguindo "${b.rotulo}"` : "só na oficina, em panorama"
}
const FAZENDO = { estante: "lendo", bancada: "construindo", maquina: "testando", ilha: "editando vídeo", prancheta: "modelando em 3D", telao: "no navegador", expedicao: "publicando" }
function contexto() {
  const vista = vistaDaCena()
  const linhas = config.bancadas.map((b, i) => {
    const s = sessoes.get(b.chave)
    const v = vista.bancadas[i]
    if (ehCodex(b)) {
      const fila = recadosDoCodex.get(b.chave)
      const situacao = fila?.rodando ? "trabalhando num recado seu" : s && v.estado !== "parado" ? { pensando: "pensando", trabalhando: FAZENDO[v.estacao], esperando: "esperando o Luan", pronto: "acabou de terminar" }[v.estado] ?? "parada" : "parada"
      return `- "${v.rotulo}": sessão do Codex, ${situacao}. Recado: SendMessage com to "codex:${v.rotulo}"`
    }
    if (!s) return `- "${v.rotulo}": a sessão dela está fechada`
    const agora = v.estado === "trabalhando" ? FAZENDO[v.estacao] : { pensando: "pensando", esperando: "esperando o Luan", pronto: "acabou de terminar", parado: "parada" }[v.estado] ?? v.estado
    return `- "${v.rotulo}": sessão "${semRef(s.nome)}", ${agora}`
  })
  return `[Bancadas agora]\n${linhas.join("\n") || "- nenhuma (diga ao Luan que ele põe uma sessão numa bancada pelo painel)"}\n[Câmera agora] ${textoDoPlano()}`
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
        if (ehCamera(para)) return cameraDoAnfitriao(mensagem)
        const b = bancadaDaSessao(para)
        anotar({ quem: "recado", para: b ? b.rotulo || "sem nome" : semRef(para), chave: b?.chave, recusado: !b, texto: mensagem, ...(b && ehCodex(b) ? { codex: true } : {}) })
        if (b && ehCodex(b)) recadoAoCodex(b, mensagem)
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
function luanDisse(texto, porVoz = false, ids = []) {
  const anexos = [...new Set(ids)].map(anexo).filter(Boolean)
  anotar({ quem: "luan", texto, voz: porVoz, ...(anexos.length ? { anexos: anexos.map(({ id, nome, tipo }) => ({ id, nome, tipo })) } : {}) })
  const a = oAnfitriao()
  if (!a) return anotar({ quem: "aviso", texto: "O anfitrião está desligado neste servidor." })
  const lista = anexos.length
    ? `\n\n[Anexos do Luan: arquivos neste PC. Se forem pra uma bancada, passe o caminho de cada um no recado, pra ela abrir]\n${anexos.map((x) => `- ${x.nome} (${x.tipo}): ${x.caminho}`).join("\n")}`
    : ""
  a.dizer(`${contexto()}\n\n[O Luan disse${porVoz ? ", por voz (transcrito, pode ter erro)" : ""}]\n${texto || "(só os anexos)"}${lista}`)
}

// ---------- what Luan pastes or drops in the dock ----------
const MAX_ANEXO = 50 * 1024 * 1024
/** { id, nome, tipo, caminho } of an attachment, or null. */
function anexo(id) {
  if (typeof id !== "string" || !/^[0-9a-f]{12}$/.test(id) || !fs.existsSync(ANEXOS)) return null
  const f = fs.readdirSync(ANEXOS).find((x) => x.startsWith(`${id}-`))
  if (!f) return null
  const nome = f.slice(id.length + 1)
  const ext = path.extname(nome).slice(1).toLowerCase()
  const tipo = /^(png|jpe?g|webp|gif)$/.test(ext) ? "imagem" : /^(mp4|webm|mov)$/.test(ext) ? "vídeo" : /^(txt|md|json|csv)$/.test(ext) ? "texto" : ext || "arquivo"
  return { id, nome, tipo, caminho: path.join(ANEXOS, f) }
}
const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", txt: "text/plain; charset=utf-8", md: "text/plain; charset=utf-8", json: "application/json", pdf: "application/pdf" }
/** The pasted file's own name, safe for a file name (the clipboard's picture is "image.png"). */
export function nomeDoAnexo(nome) {
  const limpo = String(nome ?? "")
    .normalize("NFC")
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/^\.+/, "")
    .trim()
    .slice(-80)
  return limpo || "colado.bin"
}
function guardarAnexo(req, nome) {
  return new Promise((ok) => {
    fs.mkdirSync(ANEXOS, { recursive: true })
    for (const f of fs.readdirSync(ANEXOS)) {
      const c = path.join(ANEXOS, f)
      if (Date.now() - fs.statSync(c).mtimeMs > 7 * 24 * 3600_000) fs.rmSync(c, { force: true })
    }
    const id = crypto.randomBytes(6).toString("hex")
    const caminho = path.join(ANEXOS, `${id}-${nomeDoAnexo(nome)}`)
    const saida = fs.createWriteStream(caminho)
    let tamanho = 0
    let grande = false
    req.on("data", (d) => {
      tamanho += d.length
      if (tamanho > MAX_ANEXO && !grande) {
        grande = true
        saida.destroy()
        fs.rmSync(caminho, { force: true })
        ok({ erro: "arquivo grande demais (até 50 MB)" })
      } else if (!grande) saida.write(d)
    })
    req.on("end", () => {
      if (grande) return
      saida.end(() => {
        if (!tamanho) {
          fs.rmSync(caminho, { force: true })
          return ok({ erro: "arquivo vazio" })
        }
        const { nome: n, tipo } = anexo(id)
        ok({ id, nome: n, tipo })
      })
    })
  })
}

// ---------- Codex: its sessions' names, and the host's messages to a Codex bench ----------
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
/** A Codex thread's rollout file (its first line has the cwd; its turn_context lines the access it runs with). */
function rolloutDoCodex(id) {
  const raiz = path.join(CODEX, "sessions")
  if (!fs.existsSync(raiz)) return null
  const anos = fs.readdirSync(raiz).sort().reverse()
  for (const a of anos)
    for (const m of fs.readdirSync(path.join(raiz, a)).sort().reverse())
      for (const d of fs.readdirSync(path.join(raiz, a, m)).sort().reverse()) {
        const f = fs.readdirSync(path.join(raiz, a, m, d)).find((x) => x.endsWith(`${id}.jsonl`))
        if (f) return path.join(raiz, a, m, d, f)
      }
  return null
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
      // the Oficina's own throwaway tries and the host's runs have no name: only named threads (Luan's) show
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
/** How the thread runs now (its latest turn_context): the Oficina's turn runs the same way, never with more. */
export function acessoDoCodex(contexto) {
  const sandbox = contexto?.sandbox_policy?.type ?? contexto?.sandbox_policy ?? "workspace-write"
  if (sandbox === "danger-full-access" && contexto?.approval_policy === "never") return ["--dangerously-bypass-approvals-and-sandbox"]
  const modo = ["read-only", "workspace-write", "danger-full-access"].includes(sandbox) ? sandbox : "workspace-write"
  const rede = contexto?.sandbox_policy?.network_access ? ["-c", "sandbox_workspace_write.network_access=true"] : []
  return ["-c", `sandbox_mode="${modo}"`, "-c", 'approval_policy="never"', ...rede]
}
/** bench key → { fila: [mensagem], rodando } */
const recadosDoCodex = new Map()
function recadoAoCodex(b, mensagem) {
  const r = recadosDoCodex.get(b.chave) ?? { fila: [], rodando: false }
  recadosDoCodex.set(b.chave, r)
  r.fila.push(mensagem)
  andarCodex(b.chave)
}
const OCUPADO = new Set(["pensando", "trabalhando", "esperando"])
/** The next message of a Codex bench, when it isn't busy: Luan's own turn in VS Code or the terminal goes first. */
function andarCodex(chave) {
  try {
    entregarAoCodex(chave)
  } catch (erro) {
    // never silent again (a throw here went down with the host's output parsing, 2026-12-15)
    const r = recadosDoCodex.get(chave)
    if (r) r.rodando = false
    const b = config.bancadas.find((x) => x.chave === chave)
    console.error(`codex (${b?.rotulo}): ${erro.stack ?? erro}`)
    anotar({ quem: "aviso", texto: `O recado pra ${b?.rotulo || "bancada do Codex"} não saiu: ${String(erro.message ?? erro).slice(0, 160)}` })
  }
}
function entregarAoCodex(chave) {
  const r = recadosDoCodex.get(chave)
  const b = config.bancadas.find((x) => x.chave === chave)
  if (!r || r.rodando || !r.fila.length) return
  if (!b) return recadosDoCodex.delete(chave)
  const s = sessoes.get(chave)
  if (s && OCUPADO.has(s.estado) && Date.now() - s.visto < 3 * 60_000) {
    if (!r.avisado) anotar({ quem: "aviso", texto: `${b.rotulo || "A bancada"} está no meio de um trabalho: o recado entra assim que ela terminar.` })
    r.avisado = true
    return
  }
  r.avisado = false
  const mensagem = r.fila.shift()
  const id = s?.sessao ?? b.sessao
  const rollout = id && rolloutDoCodex(id)
  if (!rollout) return anotar({ quem: "aviso", texto: `Não achei a sessão do Codex da ${b.rotulo || "bancada"}.` })
  // a long thread's file runs to hundreds of MB (his characters' one: 870 MB, past what a string holds): only its
  // first line (the cwd) and its tail (the latest turn_context) are read
  const { cwd, turno } = lerRollout(rollout)
  const saida = path.join(os.tmpdir(), `oficina-codex-${crypto.randomBytes(4).toString("hex")}.txt`)
  const pedido = `${mensagem}\n\n(Isso veio do Luan pela Oficina, a cena da live onde as bancadas trabalham. Sua última mensagem vai ser resumida e falada na live: termine com uma ou duas frases do que fez, sem caminhos nem comandos. Pra ele ver algo na live (uma imagem, um vídeo, uma página local), mande pra vitrine: node ${COMANDO_VITRINE} <arquivo ou http://localhost…> --titulo "o que é". Só vai pro ar quando ele aprovar.)`
  r.rodando = true
  if (s) aplicar({ evento: "pensando", sessao: s.sessao, cerebro: "codex", t: Date.now() / 1000 })
  avisar()
  // Codex open on this PC (the terminal or VS Code, through its app server): the turn runs in there, so it shows where
  // Luan is looking, with the settings the thread has there; else a turn of its own, with the access the thread uses
  const remoto = fs.existsSync(SOCKET_DO_CODEX) ? ["--remote", `unix://${SOCKET_DO_CODEX}`] : null
  const args = ["exec", "resume", id, "-", "-o", saida, ...(remoto ?? ["--skip-git-repo-check", ...acessoDoCodex(turno)])]
  const p = spawn(CODEX_BIN, args, { cwd: fs.existsSync(cwd) ? cwd : os.homedir(), stdio: ["pipe", "ignore", "pipe"] })
  p.stdin.end(pedido)
  let erros = ""
  p.stderr.on("data", (d) => (erros = (erros + d).slice(-4000)))
  p.on("error", () => {})
  p.on("close", (codigo) => {
    r.rodando = false
    let resposta = ""
    try {
      resposta = fs.readFileSync(saida, "utf8").trim()
      fs.rmSync(saida, { force: true })
    } catch {
      // no answer written
    }
    const s2 = sessoes.get(chave)
    if (s2) aplicar({ evento: "pronto", sessao: s2.sessao, cerebro: "codex", t: Date.now() / 1000 })
    const rotulo = b.rotulo || "sem nome"
    if (codigo === 0 && resposta) oAnfitriao()?.resposta(`[Resposta da bancada "${rotulo}" (Codex)]\n${resposta.slice(0, 6000)}`)
    else {
      const motivo = erros.trim().split("\n").filter(Boolean).at(-1) ?? `saiu com ${codigo}`
      console.error(`codex (${rotulo}): ${motivo}`)
      oAnfitriao()?.resposta(`[A bancada "${rotulo}" (Codex) não conseguiu responder: ${motivo.slice(0, 300)}]`)
    }
    avisar()
    andarCodex(chave)
  })
}
const SOCKET_DO_CODEX = path.join(CODEX, "app-server-control/app-server-control.sock")
/** The cwd (the first line) and the latest turn_context (searched from the end) of a thread's file. */
export function lerRollout(arquivo) {
  let cwd = os.homedir()
  let turno = null
  const fd = fs.openSync(arquivo, "r")
  try {
    const tamanho = fs.fstatSync(fd).size
    const inicio = Buffer.alloc(Math.min(tamanho, 256 * 1024))
    fs.readSync(fd, inicio, 0, inicio.length, 0)
    try {
      cwd = JSON.parse(inicio.toString("utf8").split("\n")[0]).payload?.cwd || cwd
    } catch {
      // a first line longer than that: keep the home folder
    }
    for (let janela = 1 << 20; !turno && janela <= 64 << 20; janela *= 4) {
      const n = Math.min(tamanho, janela)
      const fim = Buffer.alloc(n)
      fs.readSync(fd, fim, 0, n, tamanho - n)
      const linhas = fim.toString("utf8").split("\n")
      for (let i = linhas.length - 1; i >= 0 && !turno; i--) {
        if (!linhas[i].includes('"turn_context"')) continue
        try {
          turno = JSON.parse(linhas[i]).payload
        } catch {
          // cut by the window, or being written
        }
      }
      if (n === tamanho) break
    }
  } finally {
    fs.closeSync(fd)
  }
  return { cwd, turno }
}
const CODEX_BIN = fs.existsSync(path.join(os.homedir(), ".local/bin/codex")) ? path.join(os.homedir(), ".local/bin/codex") : "codex"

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
        // a draft in the dock's box, never straight to the host (Luan, 2026-12-15: confirm with Enter or drop it with
        // Esc); the box sends it with whatever is attached
        if (r.texto) voz.rascunho = { id: (voz.rascunho?.id ?? 0) + 1, texto: r.texto }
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
/** The dock's player: what's on the air and where the scene says it is (the time run on since it said it). */
function tocadorDoPainel(agora = Date.now()) {
  const noAr = vitrine.vistaDaCena(config.bancadas)
  if (!noAr || (noAr.tipo !== "som" && noAr.tipo !== "video")) return null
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
        const nova = sessoes.get(a.chave)
        config.bancadas.push({ chave: a.chave, sessao: nova?.sessao ?? null, rotulo: rotulo ?? "", cor: cor ?? livre, ...(nova?.cerebro === "codex" ? { cerebro: "codex" } : {}) })
      }
      break
    }
    case "vitrine":
      return vitrine.acao({ acao: a.vitrine, id: a.id })
    case "tocador":
      return comandarVitrine(a)
    case "tirar":
      config.bancadas = config.bancadas.filter((b) => b.chave !== a.chave)
      if (config.plano.seguir === a.chave) config.plano.seguir = null
      vitrine.bancadaSaiu(a.chave)
      recadosDoCodex.delete(a.chave)
      break
    case "ordem":
      if (Array.isArray(a.chaves)) config.bancadas = a.chaves.map((c) => config.bancadas.find((b) => b.chave === c)).filter(Boolean)
      break
    case "cortina":
      config.cortina = !!a.fechada
      break
    case "plano":
      if (a.modo !== "oficina" && a.modo !== "estudio") return "plano desconhecido"
      if (a.seguir != null && !config.bancadas.some((b) => b.chave === a.seguir)) return "bancada desconhecida"
      config.plano = { modo: a.modo, seguir: a.modo === "oficina" ? a.seguir ?? null : null }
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
      res.comSom = url.searchParams.get("som") !== "0"
      ouvintes[qual].add(res)
      req.on("close", () => {
        ouvintes[qual].delete(res)
        if (qual === "cena") avisar()
      })
      if (qual === "cena") avisar()
      return
    }
    if (req.method === "GET" && url.pathname === "/anfitriao/pode") {
      res.writeHead(200, { "Content-Type": "application/json" })
      if (ehCamera(url.searchParams.get("para")))
        return res.end(JSON.stringify({ pode: false, motivo: "A câmera da Oficina recebeu o pedido (não mande de novo). Diga ao Luan numa frase curta o que ela mostra agora." }))
      const b = bancadaDaSessao(url.searchParams.get("para"))
      // a Codex bench's message is delivered by this server (aoRecado), not by SendMessage
      if (b && ehCodex(b))
        return res.end(JSON.stringify({ pode: false, motivo: `Recado entregue à bancada ${b.rotulo || ""} (Codex) pela Oficina. Não mande de novo: a resposta dela chega sozinha. Diga ao Luan que repassou.` }))
      return res.end(JSON.stringify(b ? { pode: true } : { pode: false, motivo: "Essa sessão não está numa bancada da Oficina: só as das bancadas recebem recados. Diga ao Luan." }))
    }
    if (req.method === "POST" && url.pathname === "/anfitriao") {
      const a = await corpo(req, 128 * 1024)
      let erro = null
      const ids = Array.isArray(a?.anexos) ? a.anexos.slice(0, 10) : []
      if (a?.acao === "repetir") {
        const l = conversa.find((x) => x.id === a.id && x.quem === "anfitriao" && x.audio)
        if (l) {
          falaRepetida = { id: l.id, em: Date.now(), vez: (falaRepetida?.vez ?? 0) + 1 }
          avisar()
        } else erro = "essa fala não está mais aqui"
      } else if (a?.acao === "reiniciar") {
        oAnfitriao()?.reiniciar()
        anotar({ quem: "aviso", texto: "Anfitrião reiniciado: a conversa começa do zero." })
      } else if ((typeof a?.texto === "string" && a.texto.trim()) || ids.some(anexo)) luanDisse(String(a.texto ?? "").trim().slice(0, 40000), !!a.voz, ids)
      else erro = "nada pra dizer"
      res.writeHead(erro ? 400 : 200, { "Content-Type": "application/json" })
      return res.end(JSON.stringify(erro ? { erro } : { ok: true }))
    }
    if (req.method === "POST" && url.pathname === "/voz") {
      const pedido = await corpo(req)
      const erro = acaoDeVoz(pedido?.acao)
      res.writeHead(erro ? 400 : 200, { "Content-Type": "application/json" })
      return res.end(JSON.stringify(erro ? { erro } : { ok: true }))
    }
    // the scene, from OBS: where the vitrine's sound or video is ({ id, tempo, duracao, tocando, acabou })
    if (req.method === "POST" && url.pathname === "/vitrine/posicao") {
      const p = await corpo(req)
      const noAr = vitrine.vistaDaCena(config.bancadas)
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
    if (req.method === "POST" && url.pathname === "/anexo") {
      const r = await guardarAnexo(req, url.searchParams.get("nome"))
      res.writeHead(r.erro ? 400 : 200, { "Content-Type": "application/json" })
      return res.end(JSON.stringify(r))
    }
    const pedidoDeAnexo = req.method === "GET" && url.pathname.match(/^\/anexo\/([0-9a-f]{12})$/)
    if (pedidoDeAnexo) {
      const x = anexo(pedidoDeAnexo[1])
      if (!x) return res.writeHead(404).end()
      const mime = MIME[path.extname(x.nome).slice(1).toLowerCase()] ?? "application/octet-stream"
      return servirPrevia(req, res, { caminho: x.caminho, tipo: mime })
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
  setInterval(() => {
    const mudou = passarTempo()
    for (const chave of recadosDoCodex.keys()) andarCodex(chave)
    if (mudou) avisar()
  }, 5000)
  // the "há N s" the scene shows moves on its own, and SSE needs a word now and then
  setInterval(avisar, 15000)
  lerAgentes()
  setInterval(lerAgentes, 20000)
  lerCodex() && avisar()
  setInterval(() => lerCodex() && avisar(), 20000)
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
