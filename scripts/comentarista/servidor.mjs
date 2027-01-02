// Galvão, the AI commentator: it watches the game, hears Luan and comments in Galvão's voice (Luan, 2026-12-30). A
// parody, and said to be one: the scenes show "voz de IA" whenever it speaks. Three ways of being there (`modo`): the
// viewers' matches ("campeonato"), beside Luan's narration; his own online ones ("partidas"), few lines, never with the
// ball rolling; and the talk with no match on ("papo", 2027-01-01), when the live is on the air. In all of them he
// answers Luan, goes on talking with him, and answers whoever calls him in the chat (chat.mjs). Since 2027-01-01 he only
// speaks when he's called, unless Luan lets him, and falls silent as soon as Luan talks (`voz`).
//
//     node scripts/comentarista/servidor.mjs
//
// Windows starts it at login ("Comentarista muanlartins.vbs"). Idle it costs nothing: the Claude session opens with a
// match and closes DESLIGA_MS after the last sign of one. What Luan sets (roteiro.mjs's AJUSTES, the Galvão tab of the
// "Controle das cenas" dock) is kept here, in ajustes.json.
//
// What reaches it, all on 127.0.0.1:8809:
//   POST /quadro    a JPEG a second of the match, base64 (the Partidas dock, through OBS)
//   POST /evento    the match, from the Campeonato scene (public/stream/comentarista.js) or, his own, the Partidas dock:
//                   { tipo: "jogo", modo, partida, times?, jogadores?, papeis?, contexto, comecando } |
//                   { tipo: "gol", nome, de?: "eu" | "nosso" | "deles", texto } | { tipo: "lance" | "nota", texto } |
//                   { tipo: "fim", texto, placar?, resumo? } |
//                   { tipo: "estado", modo, partida, agora, placar, bola, pode, acabou? }, once a second: the answer
//                   { conte: true } asks for that match's "jogo" |
//                   { tipo: "papo", cena }, once a second with the live on and no match: the scene on the air
//   POST /ajustes   what changed of AJUSTES
//   POST /comando   { acao: "calar" | "falar" | "outra" | "esquecer" (what Luan asked him to keep doing) |
//                   "esquecerPessoa", id }
//   GET  /falas     server-sent events to the pages: { id, modo, texto, tom, dura, volume } to play (`modo` says which page:
//                   the Campeonato scene's, or "partidas", Sons and the plate of Jogo and Conversa), { calar } to stop
//   GET  /audio/ID  a line's WAV
//   GET  /uso       what he spent, by day and by reason (uso.mjs)
//   GET  /          its state, its settings and its last lines, for the docks
// Luan's narration comes from the live captions' service (scripts/legenda.py), and the voice from the narrator
// (scripts/narrador.py). When he speaks is roteiro.mjs's.

import { execFile } from "node:child_process"
import fs from "node:fs"
import http from "node:http"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { filtrar } from "../../infra/sala/filtro.mjs"
import { Cerebro } from "./cerebro.mjs"
import { ouvirChat } from "./chat.mjs"
import { deixouLembrar, pediuParaEsquecer, Pessoas } from "./pessoas.mjs"
import * as R from "./roteiro.mjs"
import * as U from "./uso.mjs"

const PORTA = Number(process.env.COMENTARISTA_PORTA || 8809)
const NARRADOR = process.env.COMENTARISTA_NARRADOR || "http://127.0.0.1:8788"
const LEGENDA = process.env.COMENTARISTA_LEGENDA || "http://127.0.0.1:8790"
const PASTA = process.env.COMENTARISTA_PASTA || path.join(os.homedir(), ".cache/muanlartins/comentarista")
const MEMORIA = path.join(PASTA, "memoria.json")
const AJUSTES = path.join(PASTA, "ajustes.json")
const COMBINADOS = path.join(PASTA, "combinados.json")
const PESSOAS = path.join(PASTA, "pessoas.json")
const QUADROS = 12
const DESLIGA_MS = 10 * 60_000
const DESLIGA_PAPO_MS = 60_000 // the dock tells of the talk every second: this long without, the live is over
const DEPOIS_DO_FIM = 20_000 // a match just over still has its verdict to hear
/** The scenes where he can be heard with no match on, and the page that plays him there. */
const CENAS_DO_PAPO = { Jogo: "partidas", Conversa: "partidas", Campeonato: "campeonato" }
const ORIGENS = new Set(["https://muanlartins.com.br", "https://muanlartins.com", "http://localhost:3000", "http://localhost:8130"])

/** The last frames in one sheet, 3 across: one picture costs the plan less than twelve. */
export function montarFolha(quadros) {
  if (!quadros.length) return Promise.resolve(null)
  return new Promise((ok) => {
    const linhas = Math.ceil(quadros.length / 3)
    const p = execFile(
      "ffmpeg",
      ["-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-i", "-", "-vf", `scale=640:360,tile=3x${linhas}`, "-frames:v", "1", "-f", "image2pipe", "-c:v", "mjpeg", "-q:v", "4", "-"],
      { encoding: "buffer", maxBuffer: 1 << 24, timeout: 4000 },
      (erro, saida) => ok(erro || !saida.length ? null : saida),
    )
    p.stdin.on("error", () => {})
    p.stdin.end(Buffer.concat(quadros))
  })
}

/** A PCM WAV's length in seconds. */
export function duracao(wav) {
  const i = wav.indexOf("data", 12, "latin1")
  return i < 0 ? 0 : Math.min(wav.readUInt32LE(i + 4), wav.length - i - 8) / wav.readUInt32LE(28)
}

export class Comentarista {
  constructor({ cerebro, voz, emitir, folha = montarFolha, memoria = [], guardar = () => {}, ajustes = {}, guardarAjustes = () => {}, ouvir = () => () => {}, chat = () => () => {}, combinados = [], guardarCombinados = () => {}, gastoDeHoje = () => "", pessoas = new Pessoas(), sorte = Math.random, entreFrases = 700, anotar = () => {} }) {
    Object.assign(this, { cerebro, voz, emitir, folha, memoria, guardar, guardarAjustes, ouvir, chat, combinados, guardarCombinados, gastoDeHoje, pessoas, sorte, entreFrases, anotar })
    this.ajustes = R.ajustar(ajustes)
    this.modo = "campeonato"
    this.falas = []
    this.ditaEm = 0 // his last line's start
    this.vozDe = 0 // grows when what's being made is no longer wanted
    this.quadros = []
    this.partida = null
    this.jogo = null
    this.zerar()
    this.luanFalouEm = 0
    this.falando = 0 // when it was last told that Luan is talking, 0 when he isn't
    this.ouveVoz = false // whether the captions' service tells of his voice
    this.dizendo = null // what he's saying, to know what was cut
    this.falaAte = 0 // when what he's saying ends
    this.ultimoSinal = 0
    this.desdeSolta = 1
    this.uso = 0
    this.usoVolta = 0
    this.gritos = new Map()
    this.vezDoGrito = 0
    this.pode = true
    this.bola = false
    this.agora = ""
    this.parouDeOuvir = null
    this.parouDeLer = null
    this.seq = 0
    this.conversa = [] // what he and Luan said, across matches
    this.ditas = [] // his last lines, for what he's repeating
    this.mensagens = [] // the chat's last ones
    this.fila = [] // who in the chat called him and waits
    this.respondidos = new Map() // login → when
    this.chatEm = 0
    this.sossegoAte = 0
    this.encerradas = new Set()
    this.onde = "campeonato"
  }

  zerar() {
    this.disse = []
    this.pedidoDoLuan = null // what he says since he called, until it's answered
    this.atendendo = null // the request being thought of, { texto, em }, until the answer starts
    this.cortada = "" // the line he talked over
    this.respondeuEm = 0 // he may go on without the name
    this.seguidas = 0
    this.fimEm = 0
    this.eventos = []
    this.pendente = null
    this.pensando = null
    this.ultimaVez = Date.now()
    this.palpite = null
    this.contado = false
    this.historia = [] // the match's goals, for the sessions after the first
    this.conhecidos = new Set() // whom this session was already told of
    this.perdida = "" // a line thought of and never heard: he'd count on having said it
    this.acabou = false
    this.mudo = false // "Calar": until he's asked to speak, or the next match
  }

  get ligado() {
    return !!this.partida
  }

  /** How much he speaks in this kind of match: nao, pouco or solto. */
  get nivel() {
    return this.ajustes[this.modo]
  }

  get poupando() {
    return this.uso >= R.TETO_DO_PLANO && (!this.usoVolta || Date.now() < this.usoVolta)
  }

  estado() {
    return { ligado: this.ligado, modo: this.ligado ? this.modo : null, ajustes: this.ajustes, falas: this.falas, fase: !this.ligado ? "dormindo" : this.mudo ? "mudo" : this.poupando ? "poupando" : Date.now() < this.falaAte ? "falando" : this.pensando ? "pensando" : "ouvindo", uso: this.uso, quadros: this.quadros.length, ouvindo: this.luanFalouEm ? Math.round((Date.now() - this.luanFalouEm) / 1000) : null, gasto: this.cerebro.gasto, fila: this.fila.map((m) => m.nome), combinados: this.combinados.map((c) => c.texto), pessoas: this.pessoas.lista() }
  }

  quadro(jpg) {
    this.quadros.push(jpg)
    if (this.quadros.length > QUADROS) this.quadros.shift()
  }

  /**
   * Luan started or stopped talking, a third of a second ago: known from the microphone, before any word. `firme`, half a
   * second in: it's more than an "aham" or a cough, and he gives way.
   */
  ouviuVoz(fala, firme = false) {
    const agora = Date.now()
    this.ouveVoz = true
    if (fala) {
      this.falando = this.luanFalouEm = agora
      if (firme) this.interromper()
    } else {
      if (this.falando) this.luanFalouEm = agora - 400
      this.falando = 0
      if (this.pendente) this.andar()
    }
  }

  /** Told again every second while he talks: without it for three, it's the service that stopped. */
  get luanFalando() {
    return Date.now() - this.falando < 3000
  }

  /** Luan talks over him: he stops, and what Luan says next may be for him. */
  interromper() {
    const agora = Date.now()
    if (agora >= this.falaAte) return
    this.vozDe++
    this.falaAte = 0
    this.emitir({ calar: true })
    const d = this.dizendo
    this.dizendo = null
    if (!d) return
    this.anotar(`✋ o Luan falou, cortou "${d.texto}"`)
    this.cortada = d.texto
    if (d.longa) this.respondeuEm = agora
  }

  luan(texto, final) {
    // a line that ended did so a pause ago: whisper only tells after hearing the silence
    if (!this.ouveVoz) {
      this.luanFalouEm = Date.now() - (final ? 500 : 0)
      if (!final) this.interromper()
    }
    if (!final || !this.ligado) return
    if (R.reclamou(texto)) this.sossegoAte = Date.now() + R.SOSSEGO * 1000
    if (R.mandouCalar(texto)) {
      this.vozDe++
      this.pendente = this.pedidoDoLuan = this.atendendo = null
      this.respondeuEm = 0
      if (Date.now() < this.falaAte) this.emitir({ calar: true })
      this.falaAte = 0
      return this.anotar(`✋ mandou calar: ${texto}`)
    }
    const a = this.atendendo
    if (a && Date.now() - a.em < R.FIM_DO_PEDIDO.maximo) {
      // he wasn't done: the answer being made is dropped and thought of again with the rest
      this.vozDe++
      this.atendendo = null
      if (a.motivo === "chamado") this.pedidoDoLuan = [a.texto, texto]
      else this.disse = [a.texto, texto]
      this.pendente = { motivo: a.motivo, em: a.em }
      return
    }
    const chamou = R.chamou(texto)
    if (this.modo !== "campeonato" && R.prometeu(texto)) this.lembrar({ modo: "partidas", em: Date.now(), promessa: texto.slice(0, 160) })
    if (chamou && (this.modo !== "partidas" || this.ajustes.chamado)) {
      ;(this.pedidoDoLuan ??= []).push(texto)
      this.seguidas = 0
      return this.pedir("chamado")
    }
    // the request often comes after the name: "Ô Galvão!", a breath, and only then what he wants
    if (this.pedidoDoLuan) return void this.pedidoDoLuan.push(texto)
    this.disse.push(texto)
    while (this.disse.join(" ").length > 900) this.disse.shift()
    const logo = this.respondeuEm && Date.now() - Math.max(this.respondeuEm, this.falaAte) < R.CONTINUA.segundos * 1000
    if (logo && (!this.bola || this.cortada) && this.seguidas < R.CONTINUA.vezes) this.pedir("conversa")
  }

  /** A message of the chat, or one taken away from it (chat.mjs). */
  doChat(m) {
    if (m.tipo === "apaga") {
      const some = (x) => (m.id ? x.id === m.id : !m.login || x.login === m.login)
      this.mensagens = this.mensagens.filter((x) => !some(x))
      this.fila = this.fila.filter((x) => !some(x))
      // what he's thinking of may come from it
      if (this.lendo?.some(some)) this.vozDe++
      if (m.banido != null) {
        const id = m.banido || this.pessoas.achar(m.login)
        if (id) this.esquecerPessoa(id, { login: m.login })
      }
      return
    }
    if (!this.ligado || this.ajustes.chat === "nao") return
    const em = Date.now()
    const chamou = m.direto || m.dono ? R.chamou(m.texto) : R.falouCom(m.texto)
    // asked to forget someone, it's done at once and for good, whatever he answers
    if (chamou && m.quem && pediuParaEsquecer(m.texto)) {
      this.esquecerPessoa(m.quem, { login: m.login, pediu: true })
      m = { ...m, esquecido: true }
    } else if (chamou && m.quem && deixouLembrar(m.texto)) this.pessoas.lembrarDeNovo(m.quem)
    if (this.ajustes.lembrar && !m.dono) this.pessoas.viu(m, chamou, em)
    this.mensagens = [...this.mensagens, { ...m, em }].slice(-12)
    if (!chamou) return
    if (m.dono) {
      ;(this.pedidoDoLuan ??= []).push(`(escreveu no chat) ${m.texto}`)
      return this.pedir("chamado")
    }
    // the same person again before his turn: the last one is what counts
    this.fila = [...this.fila.filter((x) => x.login !== m.login), { ...m, em }].slice(-R.CHAT.fila)
    this.andar()
  }

  lembrar(l) {
    this.memoria.push(l)
    this.memoria.splice(0, this.memoria.length - 60)
    this.guardar(this.memoria)
  }

  ajustar(muda) {
    this.ajustes = R.ajustar(this.ajustes, muda)
    this.guardarAjustes(this.ajustes)
    if (this.ligado) this.lerChat()
    if (this.ligado && this.nivel !== "chamado") this.aquecer(this.jogo.jogadores ?? [])
    if (this.ligado && this.nivel === "nao") this.desligar()
  }

  /** The chat is only read while he's there and may use it. */
  lerChat() {
    if (this.ajustes.chat === "nao") {
      this.parouDeLer?.()
      this.parouDeLer = null
      this.mensagens = []
      this.fila = []
    } else this.parouDeLer ??= this.chat((m) => this.doChat(m))
  }

  /** Out of what's kept and of the talk at hand: his own lines may say what they told him, so those go whole. */
  esquecerPessoa(id, { login = this.pessoas.dados[id]?.login, pediu = false } = {}) {
    this.pessoas.esquecer(id, pediu)
    this.conversa = []
    this.ditas = []
    this.disse = []
    this.perdida = ""
    this.mensagens = this.mensagens.filter((x) => x.login !== login)
    this.fila = this.fila.filter((x) => x.login !== login)
    this.novaSessao()
  }

  /** The next turn starts from a fresh session: what's no longer his to remember is in this one. */
  novaSessao() {
    if (this.pensando) this.cerebro.turnos = R.RENOVA // after the answer being thought of
    else this.cerebro.parar()
    this.contado = false
  }

  comando(acao, id) {
    if (acao === "esquecerPessoa") {
      return this.esquecerPessoa(String(id))
    }
    if (acao === "esquecer") {
      this.combinados = []
      this.guardarCombinados(this.combinados)
      return this.novaSessao()
    }
    if (acao === "calar" || acao === "outra") {
      this.vozDe++
      this.falaAte = 0
      this.pendente = null
      this.emitir({ calar: true })
    }
    this.mudo = acao === "calar"
    if (acao !== "calar" && this.ligado) this.pedir(acao === "outra" ? "outra" : "pedido")
  }

  /** Returns { conte: true } when the match told is one it should hear about from the start. */
  evento(e) {
    if (e.tipo === "papo") return this.papo(e)
    const modo = e.modo === "partidas" ? "partidas" : "campeonato"
    if (e.tipo === "estado") {
      if (this.encerradas.has(e.partida) && e.partida !== this.partida) return null
      if (e.partida !== this.partida) return this.ajustes[modo] !== "nao" && !e.acabou ? { conte: true } : null
      if (!e.acabou) this.ultimoSinal = Date.now()
      this.agora = String(e.agora ?? "")
      this.placar = e.placar ?? this.placar
      this.acabou = !!e.acabou
      this.bola = !!e.bola
      this.pode = e.pode !== false
      return
    }
    if (e.tipo === "jogo") {
      if (e.partida === this.partida || this.ajustes[modo] === "nao") return
      this.abrir(modo, e)
      if (e.comecando && (modo === "campeonato" || this.ajustes.inicio)) this.pedir("inicio")
      if (this.nivel !== "chamado") this.aquecer(e.jogadores ?? [])
      return
    }
    if (!this.ligado || modo !== this.modo) return
    this.ultimoSinal = Date.now()
    if (e.texto) this.eventos.push({ em: Date.now(), texto: String(e.texto) })
    this.eventos = this.eventos.slice(-8)
    if (e.tipo === "gol") {
      if (e.texto) this.historia.push(String(e.texto))
      this.bola = false
      const meu = modo === "campeonato" || e.de === "eu"
      if (meu && this.nivel !== "chamado") this.gritar(e.nome)
      if (modo === "campeonato" || (meu && this.ajustes.meuGol)) this.pedir("gol")
      else if (!meu && this.ajustes[e.de === "nosso" ? "golNosso" : "golDeles"]) this.pedir("golDeOutro")
    } else if (e.tipo === "lance") {
      // in his own match a play waits for the ball to stop: told with the next goal, or at the end
      if (modo === "campeonato" || (this.ajustes.defesa && this.ajustes.bola)) this.pedir("lance")
    } else if (e.tipo === "fim") {
      this.placar = e.placar ?? this.placar
      this.resumo = e.resumo
      this.bola = false
      this.acabou = true
      this.fimEm = Date.now()
      this.encerradas.add(this.partida)
      if (modo === "campeonato" || this.ajustes.fim) this.pedir("fim")
    }
  }

  /** A match, or the talk, begins: a fresh session, with what was being said carried over. */
  abrir(modo, jogo) {
    // what he said on the way here still counts, and a question of his still gets its answer
    const antes = this.ligado ? { disse: this.disse, pedido: this.pedidoDoLuan, pendente: this.pendente?.motivo === "chamado" ? this.pendente : null } : null
    this.ultimoSinal = Date.now()
    this.partida = jogo.partida
    this.modo = modo
    this.onde = modo
    this.jogo = jogo
    this.vozDe++
    this.zerar()
    if (antes) Object.assign(this, { disse: antes.disse, pedidoDoLuan: antes.pedido, pendente: antes.pendente })
    this.quadros = []
    this.agora = ""
    this.bola = false
    this.pode = jogo.pode !== false
    this.cerebro.prompt = R.PROMPTS[modo]
    this.cerebro.parar() // a fresh one per match
    this.parouDeOuvir ??= this.ouvir((texto, final) => this.luan(texto, final), (fala, firme) => this.ouviuVoz(fala, firme))
    this.lerChat()
  }

  /** The live on the air with no match on. A match that just ended keeps the floor until its verdict is out. */
  papo({ cena }) {
    if (this.ajustes.papo === "nao") return this.modo === "papo" ? this.desligar() : null
    const agora = Date.now()
    if (this.modo !== "papo" || !this.ligado) {
      const ocupado = this.ligado && (this.pensando || this.pendente || agora < this.falaAte || agora - (this.fimEm || this.ultimoSinal) < DEPOIS_DO_FIM)
      if (ocupado) return null
      this.abrir("papo", { partida: "papo", contexto: "[Agora] Sem partida: a live está na conversa." })
    }
    this.ultimoSinal = agora
    this.pode = cena in CENAS_DO_PAPO
    this.onde = CENAS_DO_PAPO[cena] ?? this.onde
    return null
  }

  /** The goals' shouts, made before anyone scores: each player's two, one at a time so a line of his isn't kept waiting. */
  async aquecer(nomes) {
    const partida = this.partida
    for (const n of [0, 1])
      for (const nome of nomes) {
        const texto = R.gritosDeGol(nome)[n]
        if (this.gritos.has(texto)) continue
        while (this.pensando && this.partida === partida) await new Promise((r) => setTimeout(r, 300))
        if (this.partida !== partida) return
        const wav = await this.voz(texto, "gol").catch(() => null)
        if (wav) this.gritos.set(texto, wav)
      }
  }

  gritar(nome) {
    if (!this.pode || this.mudo || !this.ajustes.gritos || !nome || this.luanFalando) return
    const prontos = R.gritosDeGol(nome).filter((t) => this.gritos.has(t))
    if (!prontos.length) return
    const texto = prontos[this.vezDoGrito++ % prontos.length]
    this.dizendo = null
    this.tocar(texto, this.gritos.get(texto), "gol")
  }

  tocar(texto, wav, tom) {
    const dura = duracao(wav)
    const agora = Date.now()
    this.falaAte = Math.max(agora, this.falaAte) + dura * 1000 + 150
    this.ditaEm = agora
    this.falas = [...this.falas, { texto, em: agora }].slice(-5)
    this.emitir({ id: ++this.seq, modo: this.onde, texto, tom, dura, volume: this.ajustes.volume, wav })
  }

  /** In his own match nothing of his starts with the ball rolling, unless he's let or was asked. */
  segura(motivo) {
    return this.modo === "partidas" && this.bola && !this.ajustes.bola && !R.A_PEDIDO.has(motivo)
  }

  /** He has a reason to speak: it waits for its turn, the heaviest first. */
  pedir(motivo) {
    if (this.mudo || !R.podePedir(this.modo, this.nivel, motivo)) return
    const agora = Date.now()
    if (agora < this.sossegoAte && !R.A_PEDIDO.has(motivo) && motivo !== "conversa") return
    if (motivo === "lance" && agora - this.ditaEm < R.FOLGA_LANCE[this.nivel] * 1000) return
    if (motivo === "golDeOutro" && this.nivel === "pouco" && agora - this.ditaEm < R.FOLGA_LANCE.pouco * 1000) return
    if (this.pendente && R.MOTIVOS[this.pendente.motivo].peso > R.MOTIVOS[motivo].peso) return
    this.pendente = { motivo, em: agora }
    this.andar()
  }

  /** Twice a second, and when something happens. */
  andar() {
    const agora = Date.now()
    if (this.ligado && agora - this.ultimoSinal > (this.modo === "papo" ? DESLIGA_PAPO_MS : DESLIGA_MS)) return this.desligar()
    if (!this.ligado || this.pensando || this.poupando || this.mudo) return
    if (this.pendente && agora - this.pendente.em > R.MOTIVOS[this.pendente.motivo].validade * 1000) {
      if (this.pendente.motivo === "chamado") this.pedidoDoLuan = null
      this.pendente = null
    }
    if (!this.pendente) {
      if (!this.pode) return
      const motivo = this.chatEsperando(agora) ? "chat" : this.podePuxar(agora) ? "livre" : null
      if (!motivo || this.segura(motivo)) return
      this.pendente = { motivo, em: agora }
    }
    if (!this.pode || this.segura(this.pendente.motivo)) return
    if (this.pendente.motivo === "chamado" || this.pendente.motivo === "conversa") {
      // he may still be saying what he wants
      const dito = (this.pendente.motivo === "chamado" ? this.pedidoDoLuan ?? [] : this.disse).join(" ")
      const acaba = this.luanFalando ? agora + 200 : this.luanFalouEm + (R.pedidoCompleto(dito) ? 0 : R.FIM_DO_PEDIDO.quieto)
      const falta = Math.min(acaba, this.pendente.em + R.FIM_DO_PEDIDO.maximo) - agora
      if (falta > 0) {
        clearTimeout(this.volta)
        this.volta = setTimeout(() => this.andar(), falta + 20)
        return
      }
    }
    const { motivo, em } = this.pendente
    this.pendente = null
    this.pensando = this.vez(motivo, em).catch((e) => console.error("vez:", e.message)).finally(() => {
      this.pensando = null
      this.lendo = null
      this.atendendo = null
      this.ultimaVez = Date.now()
      // the next session opens now, so nobody waits for it
      if (this.ligado && this.cerebro.turnos >= R.RENOVA) {
        this.cerebro.renovar?.()
        this.contado = false
      }
      if (this.pendente) this.andar()
    })
  }

  /** Someone in the chat waits for an answer, and it's been a while since the last one. */
  chatEsperando(agora) {
    this.fila = this.fila.filter((m) => agora - m.em < R.CHAT.validade * 1000)
    return this.fila.some((m) => this.daVez(m, agora)) && agora - this.chatEm > R.CHAT.folga * 1000 && agora > this.falaAte
  }

  /** One of the same person's at a time: the next waits a little, it isn't thrown away. */
  daVez(m, agora) {
    return m.esquecido || agora - (this.respondidos.get(m.login) ?? 0) > R.CHAT.porPessoa * 1000
  }

  /**
   * On his own: in the viewers' matches with the ball rolling, in Luan's only if he's let, and in the talk when set
   * loose; always some time after the last chance and after his own voice, and never just told that he speaks too much.
   */
  podePuxar(agora) {
    if (agora < this.sossegoAte) return false
    const papo = this.modo === "papo"
    if (this.nivel !== "solto") return false
    if (papo ? false : !this.bola || (this.modo === "partidas" && !this.ajustes.bola)) return false
    return agora - this.ultimaVez >= (papo ? R.FOLGA_PAPO : R.FOLGA_LIVRE) * 1000 && agora - this.falaAte >= R.RESPIRO * 1000
  }

  async vez(motivo, em) {
    const partida = this.partida
    const m = R.MOTIVOS[motivo]
    const solta = R.deveSoltar(this.desdeSolta, this.sorte(), this.ajustes.tom)
    if (this.cerebro.turnos >= R.RENOVA) {
      this.cerebro.renovar?.()
      this.contado = false
    }
    if (!this.contado) this.conhecidos.clear()
    const agora = Date.now()
    const contexto = this.contado
      ? ""
      : [this.jogo.contexto, R.contarLembrancas(this.memoria, this.modo, agora, this.ajustes.palpite), R.contarCombinados(this.combinados, agora), R.contarPartida(this.historia, this.ditas), R.contarConversa(this.conversa, agora)].filter(Boolean).join("\n")
    const pedido = motivo === "chamado" ? (this.pedidoDoLuan ?? []).join(" ") : motivo === "conversa" ? this.disse.splice(0).join(" ") : ""
    if (motivo === "chamado") this.pedidoDoLuan = null
    if (pedido) this.atendendo = { motivo, texto: pedido, em }
    const perguntas = motivo === "chat" ? this.fila.filter((x) => this.daVez(x, agora)).slice(0, R.CHAT.porVez) : []
    this.fila = this.fila.filter((x) => !perguntas.includes(x))
    // the chat as it goes, when it matters: he's asked about it, or may pick something up by himself
    const puxa = this.ajustes.chat === "solto" && motivo === "livre"
    const chat = m.longa || puxa ? this.mensagens.filter((x) => !x.contada && !perguntas.some((p) => p.id === x.id)) : []
    for (const x of this.mensagens) if (chat.includes(x) || perguntas.some((p) => p.id === x.id)) x.contada = true
    this.lendo = [...chat, ...perguntas]
    // those he knows among who's talking or talked about, once a session each
    const ids = this.ajustes.lembrar ? [...perguntas.map((p) => p.quem), ...this.pessoas.citadas(`${pedido} ${(this.jogo.jogadores ?? []).join(" ")}`), ...chat.map((p) => p.quem)] : []
    const novos = [...new Set(ids)].filter((id) => id && !this.conhecidos.has(id) && this.pessoas.contar(id, agora)).slice(0, 6)
    for (const id of novos) this.conhecidos.add(id)
    const texto = R.turno({
      motivo, contexto, pedido, perguntas, conhece: novos.map((id) => this.pessoas.contar(id, agora)), chat, solta, perdida: this.perdida, cortada: this.cortada, palpite: this.ajustes.palpite,
      agora: `${this.agora}${m.longa && this.bola ? " A bola está rolando: seja curto, a não ser que o pedido precise de mais." : ""}`.trim(),
      disse: this.disse.join(" "),
      eventos: R.contarEventos(this.eventos, agora),
      gastas: R.cansou(this.ditas, [...(this.jogo.jogadores ?? []), ...(this.jogo.times ?? []), "Luan", ...perguntas.map((p) => p.nome)]),
      gasto: R.perguntouDoGasto(pedido || perguntas.map((p) => p.texto).join(" ")) ? this.gastoDeHoje() : "",
      sobre: motivo === "livre" || motivo === "lance" ? R.angulo(this.modo, puxa && chat.length > 0, this.sorte()) : "",
    })
    const contados = this.eventos
    const vozDe = this.vozDe
    const modo = this.modo
    this.contado = true
    this.perdida = ""
    this.cortada = ""
    this.disse = []
    this.eventos = []
    const t0 = Date.now()
    const dito = R.ler(await this.cerebro.pensar(texto, m.quadros && this.quadros.length ? await this.folha(this.quadros.slice(-m.quadros)) : null, motivo), solta, m.longa)
    const t1 = Date.now()
    // who in the chat was going to be answered and wasn't goes back to the line; silence by choice is an answer
    const devolver = () => (this.fila = [...perguntas.filter((p) => !this.fila.some((x) => x.login === p.login)), ...this.fila].slice(0, R.CHAT.fila))
    if (this.partida !== partida || this.vozDe !== vozDe) {
      // he went on talking: this session has an answer nobody heard
      if (this.partida === partida && dito && pedido && this.pendente) this.perdida = dito.texto
      return
    }
    if (motivo === "chat") this.chatEm = t1
    if (dito?.anota && A_ANOTAR.has(motivo)) {
      this.combinados = [...this.combinados, { em: t1, texto: dito.anota }].slice(-6)
      this.guardarCombinados(this.combinados)
    }
    if (this.ajustes.lembrar) for (const l of dito?.lembra ?? []) this.conhecer(l, motivo, perguntas)
    // off, a guess only comes out when Luan is the one who asked
    if (dito && !this.ajustes.palpite && !R.A_PEDIDO.has(motivo) && motivo !== "conversa") dito.texto = R.semPalpite(dito.texto)
    if (dito && (!dito.texto || filtrar(dito.texto).sujo)) return this.anotar(`· ${motivo}: barrado`)
    if (dito && this.jogo.papeis) dito.texto = R.semNicks(dito.texto, this.jogo.papeis)
    // Something bigger happened meanwhile (a goal, Luan calling): what he had to say is about the past now.
    const passou = () => this.pendente && R.MOTIVOS[this.pendente.motivo].peso > m.peso
    if (!dito) {
      if (motivo === "conversa") this.respondeuEm = 0 // it wasn't for him: he stops listening in
      return this.anotar(`· ${motivo} (${((t1 - t0) / 1000).toFixed(1)} s): quieto`)
    }
    if (!m.longa && R.repetiu(dito.texto, this.ditas)) return this.anotar(`· ${motivo}: repetida "${dito.texto}"`)
    this.perdida = dito.texto // until it plays
    const partes = R.partes(dito, motivo)
    // the narrator converts one at a time: each asked for a little after the last, so that the first is the first ready
    const fazer = (p) => (this.vozDe === vozDe ? this.voz(p.texto, p.tom) : null)
    const vozes = partes.map((p, i) => (i ? new Promise((ok) => setTimeout(ok, i * this.entreFrases)).then(() => fazer(p)) : fazer(p)).catch((e) => (console.error("voz:", e.message), null)))
    let tocou = false
    const contar = () => {
      this.perdida = ""
      this.atendendo = null
      this.desdeSolta = partes.some((p) => p.tom) ? 0 : this.desdeSolta + 1
      this.ditas = [...this.ditas, dito.texto].slice(-12)
      for (const p of perguntas) this.respondidos.set(p.login, Date.now())
      if (!m.longa) return
      if (motivo !== "chat") {
        this.respondeuEm = Date.now()
        this.seguidas = motivo === "conversa" ? this.seguidas + 1 : 0
      }
      const falou = pedido ? [{ em: t0, quem: "Luan", texto: pedido.slice(0, 300) }] : perguntas.map((p) => ({ em: t0, login: p.login, quem: `${p.nome}, no chat`, texto: p.texto }))
      this.conversa = [...this.conversa, ...falou, { em: Date.now(), quem: "Você", texto: dito.texto }].slice(-14)
    }
    const mudou = new Promise((ok) => {
      const t = setInterval(() => (this.vozDe !== vozDe ? ok(null) : passou() && ok("passou")), 50)
      Promise.all(vozes).then(() => clearInterval(t))
    })
    for (const [i, v] of vozes.entries()) {
      const wav = tocou ? await v : await Promise.race([v, mudou])
      if (wav === "passou") {
        devolver()
        return this.anotar(`· ${motivo}: passou "${dito.texto}"`)
      }
      if (this.vozDe !== vozDe) return
      if (!wav) continue
      const prontaEm = Date.now()
      while (!tocou) {
        const agora = Date.now()
        const r = agora < this.falaAte ? "espera" : R.podeTocar({ motivo, pedidoEm: em, prontaEm, luanFalouEm: this.luanFalando ? agora : this.luanFalouEm, agora })
        const velha = agora - em > (m.validade + m.espera) * 1000
        if (this.segura(motivo)) {
          // the ball is rolling again: not said, and what it was about waits for the next stop
          this.eventos = [...contados, ...this.eventos].slice(-8)
          return this.anotar(`· ${motivo}: a bola rolou, guardou "${dito.texto}"`)
        }
        if (r === "larga" || velha || passou() || !this.pode || this.partida !== partida || this.vozDe !== vozDe) {
          if (this.vozDe === vozDe) devolver()
          return this.anotar(`· ${motivo}: largou "${dito.texto}"`)
        }
        if (r === "toca") break
        await new Promise((ok) => setTimeout(ok, 50))
      }
      if (!tocou) this.anotar(`▶ ${motivo}${dito.tom ? ` [${dito.tom}]` : ""} pensou ${((t1 - t0) / 1000).toFixed(1)} s, saiu em ${((Date.now() - em) / 1000).toFixed(1)} s: ${dito.texto}`)
      this.dizendo = { texto: dito.texto, longa: m.longa }
      if (!tocou) contar() // before it ends: he may be cut
      tocou = true
      this.tocar(partes[i].texto, wav, partes[i].tom)
    }
    if (!tocou) return
    if (motivo === "inicio" && this.ajustes.palpite) this.palpite = dito.texto
    if (motivo === "fim") this.lembrar(R.lembranca({ modo, resumo: this.resumo, times: this.jogo.times, placar: this.placar, palpite: this.palpite, veredito: dito.texto, dia: new Date().toLocaleDateString("pt-BR"), em: Date.now() }))
  }

  /** Something to remember of someone: from the chat each one tells only of themselves; of others, only Luan. */
  conhecer({ nome, fato }, motivo, perguntas) {
    const id = this.pessoas.achar(nome)
    if (!id || !(motivo === "chat" ? perguntas.some((p) => p.quem === id) : A_ANOTAR.has(motivo))) return
    if (this.pessoas.anotar(id, fato)) this.anotar(`+ lembra de ${nome}: ${fato}`)
  }

  limite(uso, volta) {
    if (uso >= R.TETO_DO_PLANO && this.uso < R.TETO_DO_PLANO) this.anotar(`plano em ${Math.round(uso * 100)}%: só os gritos de gol`)
    this.uso = uso
    this.usoVolta = volta
  }

  desligar() {
    if (!this.ligado) return
    this.partida = null
    this.zerar()
    this.quadros = []
    this.cerebro.parar()
    this.parouDeOuvir?.()
    this.parouDeOuvir = null
    this.parouDeLer?.()
    this.parouDeLer = null
    this.mensagens = []
    this.fila = []
    clearTimeout(this.volta)
    this.falando = 0
    this.ouveVoz = false
    this.anotar("dormindo", JSON.stringify(this.cerebro.gasto))
  }
}

/** Only what Luan asked is kept for later: nobody in the chat gives him orders. */
const A_ANOTAR = new Set(["chamado", "conversa"])

/** Luan's narration, and when he starts and stops talking, from the captions' service, whatever languages the captions are in. Returns a way to stop. */
export function ouvirLegenda(aoFalar, aVoz = () => {}, url = `${LEGENDA}/legendas?ouvinte=1`) {
  let vivo = true
  let pedido = null
  const abrir = () => {
    if (!vivo) return
    pedido = http.get(url, (r) => {
      let resto = ""
      r.setEncoding("utf8")
      r.on("data", (d) => {
        resto += d
        let i
        while ((i = resto.indexOf("\n\n")) >= 0) {
          const bloco = resto.slice(0, i)
          resto = resto.slice(i + 2)
          if (!bloco.startsWith("data: ")) continue
          try {
            const { texto, final, voz, firme } = JSON.parse(bloco.slice(6))
            if (typeof voz === "boolean") aVoz(voz, firme)
            else if (texto) aoFalar(texto, final)
          } catch {}
        }
      })
      r.on("close", () => vivo && setTimeout(abrir, 3000))
    })
    pedido.on("error", () => vivo && setTimeout(abrir, 3000))
  }
  abrir()
  return () => {
    vivo = false
    pedido?.destroy()
  }
}

async function pedirVoz(texto, tom) {
  const r = await fetch(`${NARRADOR}/falar`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ texto, ja: true, ...(tom ? { tom } : {}) }), signal: AbortSignal.timeout(20_000) })
  if (!r.ok) throw new Error(`narrador ${r.status}`)
  return Buffer.from(await r.arrayBuffer())
}

function servir() {
  fs.mkdirSync(PASTA, { recursive: true })
  const ler = (arquivo, padrao) => {
    try {
      return JSON.parse(fs.readFileSync(arquivo, "utf8"))
    } catch {
      return padrao
    }
  }
  const gravar = (arquivo) => (dado) => {
    fs.writeFileSync(`${arquivo}.novo`, JSON.stringify(dado, null, 1))
    fs.renameSync(`${arquivo}.novo`, arquivo)
  }
  const telas = new Set()
  const audios = new Map()
  const mandar = (dado) => {
    for (const r of telas) r.write(`data: ${JSON.stringify(dado)}\n\n`)
  }
  const uso = ler(U.ARQUIVO, {})
  const gravarUso = gravar(U.ARQUIVO)
  const aoGastar = (motivo, g) => {
    U.somar(uso, motivo, g)
    gravarUso(uso)
  }
  const cerebro = new Cerebro({ modelo: R.MODELO, prompt: R.PROMPTS.campeonato, aoGastar, aoLimite: (uso, volta) => c.limite(uso, volta) })
  const c = new Comentarista({
    cerebro,
    voz: pedirVoz,
    ouvir: ouvirLegenda,
    chat: ouvirChat,
    combinados: ler(COMBINADOS, []),
    guardarCombinados: gravar(COMBINADOS),
    pessoas: new Pessoas(ler(PESSOAS, {}), gravar(PESSOAS)),
    gastoDeHoje: () => U.contarGasto(uso[U.diaDe()]),
    memoria: ler(MEMORIA, []),
    guardar: gravar(MEMORIA),
    ajustes: ler(AJUSTES, {}),
    guardarAjustes: gravar(AJUSTES),
    anotar: (...x) => console.log(new Date().toLocaleTimeString("pt-BR"), ...x),
    emitir: ({ wav, ...fala }) => {
      if (wav) audios.set(String(fala.id), wav)
      if (audios.size > 30) audios.delete(audios.keys().next().value)
      mandar(fala)
    },
  })
  let visto = ""
  setInterval(() => {
    c.andar()
    const fase = c.estado().fase
    if (fase !== visto) mandar({ estado: (visto = fase) })
  }, 500)
  setInterval(() => telas.forEach((r) => r.write(": aqui\n\n")), 15_000)

  const servidor = http.createServer((q, r) => {
    const origem = q.headers.origin
    // a page of anyone else's gets nothing in: it would put words in his mouth
    if (origem && !ORIGENS.has(origem)) return r.writeHead(403).end()
    if (origem) {
      r.setHeader("access-control-allow-origin", origem)
      r.setHeader("access-control-allow-headers", "content-type")
      r.setHeader("access-control-allow-private-network", "true")
    }
    const caminho = q.url.split("?")[0]
    if (q.method === "OPTIONS") return r.writeHead(204).end()
    if (q.method === "GET" && caminho === "/falas") {
      r.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" })
      r.write(`data: ${JSON.stringify({ estado: c.estado().fase })}\n\n`)
      telas.add(r)
      return q.on("close", () => telas.delete(r))
    }
    if (q.method === "GET" && caminho.startsWith("/audio/")) {
      const wav = audios.get(caminho.slice(7))
      return wav ? r.writeHead(200, { "content-type": "audio/wav" }).end(wav) : r.writeHead(404).end()
    }
    if (q.method === "GET" && caminho === "/uso") return r.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ hoje: U.diaDe(), dias: uso }))
    if (q.method === "GET") return r.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(c.estado()))
    const partes = []
    let tamanho = 0
    q.on("data", (d) => ((tamanho += d.length) > 2 << 20 ? q.destroy() : partes.push(d)))
    q.on("end", () => {
      try {
        const corpo = Buffer.concat(partes)
        if (caminho === "/quadro") c.quadro(Buffer.from(corpo.toString("latin1").replace(/^data:[^,]*,/, ""), "base64"))
        else if (caminho === "/evento") {
          const resposta = c.evento(JSON.parse(corpo))
          if (resposta) return r.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(resposta))
        } else if (caminho === "/ajustes" || caminho === "/comando") {
          const dado = JSON.parse(corpo)
          if (caminho === "/ajustes") c.ajustar(dado)
          else c.comando(dado.acao, dado.id)
          return r.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(c.estado()))
        } else return r.writeHead(404).end()
        r.writeHead(204).end()
      } catch (e) {
        r.writeHead(400).end(e.message)
      }
    })
  })
  servidor.on("error", (e) => (console.error(e.message), process.exit(1)))
  servidor.listen(PORTA, "127.0.0.1", () => console.log(`Comentarista em http://127.0.0.1:${PORTA} (${R.MODELO})`))
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => (cerebro.parar(), process.exit(0)))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) servir()
