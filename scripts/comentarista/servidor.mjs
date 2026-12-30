// The commentator of the viewers' matches: an AI that watches the game, hears Luan narrating and comments beside him in
// Galvão's voice (Luan, 2026-12-30). A parody, and said to be one: the scene shows "voz de IA" whenever it speaks.
//
//     node scripts/comentarista/servidor.mjs
//
// Windows starts it at login ("Comentarista muanlartins.vbs"). Idle it costs nothing: the Claude session opens with a
// private match (the Partidas dock's "Galvão comentarista" on) and closes DESLIGA_MS after the last sign of one.
//
// What reaches it, all on 127.0.0.1:8809:
//   POST /quadro    a JPEG a second of the Campeonato scene, base64 (the Partidas dock, through OBS)
//   POST /evento    the match, from the scene (public/stream/comentarista.js), which knows who is who:
//                   { tipo: "jogo", partida, times, jogadores, contexto } | { tipo: "gol", nome, texto } |
//                   { tipo: "lance", texto } | { tipo: "nota", texto } | { tipo: "fim", texto, placar } |
//                   { tipo: "estado", agora, placar, bola, pode } | { tipo: "desligar" }
//   GET  /falas     server-sent events to the scene: { id, texto, tom, dura } to play, { estado } when it changes
//   GET  /audio/ID  a line's WAV
//   GET  /          its state, for the dock
// Luan's narration comes from the live captions' service (scripts/legenda.py), and the voice from the narrator
// (scripts/narrador.py). When he speaks is roteiro.mjs's.

import { execFile } from "node:child_process"
import fs from "node:fs"
import http from "node:http"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { Cerebro } from "./cerebro.mjs"
import * as R from "./roteiro.mjs"

const PORTA = Number(process.env.COMENTARISTA_PORTA || 8809)
const NARRADOR = process.env.COMENTARISTA_NARRADOR || "http://127.0.0.1:8788"
const LEGENDA = process.env.COMENTARISTA_LEGENDA || "http://127.0.0.1:8790"
const PASTA = process.env.COMENTARISTA_PASTA || path.join(os.homedir(), ".cache/muanlartins/comentarista")
const MEMORIA = path.join(PASTA, "memoria.json")
const LEMBRANCAS = 12
const QUADROS = 12
const DESLIGA_MS = 10 * 60_000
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
  constructor({ cerebro, voz, emitir, folha = montarFolha, memoria = [], guardar = () => {}, ouvir = () => () => {}, sorte = Math.random, anotar = () => {} }) {
    Object.assign(this, { cerebro, voz, emitir, folha, memoria, guardar, ouvir, sorte, anotar })
    this.quadros = []
    this.partida = null
    this.jogo = null
    this.zerar()
    this.luanFalouEm = 0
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
    this.seq = 0
  }

  zerar() {
    this.disse = []
    this.eventos = []
    this.pendente = null
    this.pensando = null
    this.ultimaVez = Date.now()
    this.palpite = null
    this.contado = false
  }

  get ligado() {
    return !!this.partida
  }

  get poupando() {
    return this.uso >= R.TETO_DO_PLANO && (!this.usoVolta || Date.now() < this.usoVolta)
  }

  estado() {
    return { ligado: this.ligado, fase: !this.ligado ? "dormindo" : this.poupando ? "poupando" : Date.now() < this.falaAte ? "falando" : this.pensando ? "pensando" : "ouvindo", uso: this.uso, quadros: this.quadros.length, ouvindo: this.luanFalouEm ? Math.round((Date.now() - this.luanFalouEm) / 1000) : null, gasto: this.cerebro.gasto }
  }

  quadro(jpg) {
    this.quadros.push(jpg)
    if (this.quadros.length > QUADROS) this.quadros.shift()
  }

  luan(texto, final) {
    // a line that ended did so a pause ago: whisper only tells after hearing the silence
    this.luanFalouEm = Date.now() - (final ? 500 : 0)
    if (!final || !this.ligado) return
    this.disse.push(texto)
    while (this.disse.join(" ").length > 900) this.disse.shift()
    if (R.chamou(texto)) this.pedir("chamado")
  }

  evento(e) {
    this.ultimoSinal = Date.now()
    if (e.tipo === "desligar") return this.desligar()
    if (e.tipo === "estado") {
      this.agora = String(e.agora ?? "")
      this.placar = e.placar
      this.bola = !!e.bola
      this.pode = e.pode !== false
      return
    }
    if (e.tipo === "jogo") {
      if (e.partida === this.partida) return
      this.partida = e.partida
      this.jogo = e
      this.zerar()
      this.quadros = []
      this.cerebro.parar() // a fresh one per match
      this.parouDeOuvir ??= this.ouvir((texto, final) => this.luan(texto, final))
      if (e.comecando) this.pedir("inicio")
      this.aquecer(e.jogadores ?? [])
      return
    }
    if (!this.ligado) return
    if (e.texto) this.eventos.push(String(e.texto))
    this.eventos = this.eventos.slice(-8)
    if (e.tipo === "gol") {
      this.gritar(e.nome)
      this.pedir("gol")
    } else if (e.tipo === "lance") this.pedir("lance")
    else if (e.tipo === "fim") {
      this.placar = e.placar ?? this.placar
      this.pedir("fim")
    }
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
    if (!this.pode || !nome) return
    const prontos = R.gritosDeGol(nome).filter((t) => this.gritos.has(t))
    if (!prontos.length) return
    const texto = prontos[this.vezDoGrito++ % prontos.length]
    this.tocar(texto, this.gritos.get(texto), "gol")
  }

  tocar(texto, wav, tom) {
    const dura = duracao(wav)
    const agora = Date.now()
    this.falaAte = Math.max(agora, this.falaAte) + dura * 1000 + 150
    this.emitir({ id: ++this.seq, texto, tom, dura, wav })
  }

  /** He has a reason to speak: it waits for its turn, the heaviest first. */
  pedir(motivo) {
    if (this.pendente && R.MOTIVOS[this.pendente.motivo].peso > R.MOTIVOS[motivo].peso) return
    this.pendente = { motivo, em: Date.now() }
    this.andar()
  }

  /** Twice a second, and when something happens. */
  andar() {
    const agora = Date.now()
    if (this.ligado && agora - this.ultimoSinal > DESLIGA_MS) return this.desligar()
    if (!this.ligado || this.pensando || this.poupando) return
    if (this.pendente && agora - this.pendente.em > R.MOTIVOS[this.pendente.motivo].validade * 1000) this.pendente = null
    if (!this.pendente) {
      // on his own: with the ball rolling, some time after the last chance and after his own voice
      if (!this.bola || !this.pode || agora - this.ultimaVez < R.FOLGA_LIVRE * 1000 || agora - this.falaAte < R.RESPIRO * 1000) return
      this.pendente = { motivo: "livre", em: agora }
    }
    if (!this.pode) return
    const { motivo, em } = this.pendente
    this.pendente = null
    this.pensando = this.vez(motivo, em).catch((e) => console.error("vez:", e.message)).finally(() => {
      this.pensando = null
      this.ultimaVez = Date.now()
      if (this.pendente) this.andar()
    })
  }

  async vez(motivo, em) {
    const partida = this.partida
    const m = R.MOTIVOS[motivo]
    const solta = R.deveSoltar(this.desdeSolta, this.sorte())
    const contexto = this.contado ? "" : [this.jogo.contexto, R.contarLembrancas(this.memoria.slice(-LEMBRANCAS))].filter(Boolean).join("\n")
    const texto = R.turno({ motivo, contexto, disse: this.disse.join(" "), eventos: this.eventos, agora: this.agora, solta })
    this.contado = true
    this.disse = []
    this.eventos = []
    const t0 = Date.now()
    const dito = R.ler(await this.cerebro.pensar(texto, m.folha ? await this.folha([...this.quadros]) : null), solta)
    const t1 = Date.now()
    if (this.partida !== partida) return
    // Something bigger happened meanwhile (a goal, Luan calling): what he had to say is about the past now.
    const passou = () => this.pendente && R.MOTIVOS[this.pendente.motivo].peso > m.peso
    if (!dito) return this.anotar(`· ${motivo} (${((t1 - t0) / 1000).toFixed(1)} s): quieto`)
    // Performed, the line is one take; read, each phrase is its own, and the first plays while the others are made.
    const partes = dito.tom ? [dito.texto] : R.frases(dito.texto)
    const vozes = partes.map((p) => this.voz(p, dito.tom).catch((e) => (console.error("voz:", e.message), null)))
    let tocou = false
    const mudou = new Promise((ok) => {
      const t = setInterval(() => passou() && ok("passou"), 100)
      Promise.all(vozes).then(() => clearInterval(t))
    })
    for (const [i, v] of vozes.entries()) {
      const wav = tocou ? await v : await Promise.race([v, mudou])
      if (wav === "passou") return this.anotar(`· ${motivo}: passou "${dito.texto}"`)
      if (!wav) continue
      const prontaEm = Date.now()
      while (!tocou) {
        const agora = Date.now()
        const r = agora < this.falaAte ? "espera" : R.podeTocar({ motivo, pedidoEm: em, prontaEm, luanFalouEm: this.luanFalouEm, agora })
        const velha = agora - em > (m.validade + m.espera) * 1000
        if (r === "larga" || velha || passou() || !this.pode || this.partida !== partida) return this.anotar(`· ${motivo}: largou "${dito.texto}"`)
        if (r === "toca") break
        await new Promise((ok) => setTimeout(ok, 100))
      }
      if (!tocou) this.anotar(`▶ ${motivo}${dito.tom ? ` [${dito.tom}]` : ""} pensou ${((t1 - t0) / 1000).toFixed(1)} s, saiu em ${((Date.now() - em) / 1000).toFixed(1)} s: ${dito.texto}`)
      tocou = true
      this.tocar(partes[i], wav, dito.tom)
    }
    if (!tocou) return
    this.desdeSolta = dito.tom ? 0 : this.desdeSolta + 1
    if (motivo === "inicio") this.palpite = dito.texto
    if (motivo === "fim") {
      this.memoria.push(R.lembranca({ times: this.jogo.times, placar: this.placar, palpite: this.palpite, veredito: dito.texto, dia: new Date().toLocaleDateString("pt-BR") }))
      this.memoria.splice(0, this.memoria.length - 40)
      this.guardar(this.memoria)
    }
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
    this.anotar("dormindo", JSON.stringify(this.cerebro.gasto))
  }
}

/** Luan's narration, from the captions' service, whatever languages the captions are in. Returns a way to stop. */
export function ouvirLegenda(aoFalar, url = `${LEGENDA}/legendas?ouvinte=1`) {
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
            const { texto, final } = JSON.parse(bloco.slice(6))
            if (texto) aoFalar(texto, final)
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
  let memoria = []
  try {
    memoria = JSON.parse(fs.readFileSync(MEMORIA, "utf8"))
  } catch {}
  const telas = new Set()
  const audios = new Map()
  const mandar = (dado) => {
    for (const r of telas) r.write(`data: ${JSON.stringify(dado)}\n\n`)
  }
  const cerebro = new Cerebro({ modelo: R.MODELO, prompt: R.PROMPT, aoLimite: (uso, volta) => c.limite(uso, volta) })
  const c = new Comentarista({
    cerebro,
    voz: pedirVoz,
    ouvir: ouvirLegenda,
    memoria,
    anotar: (...x) => console.log(new Date().toLocaleTimeString("pt-BR"), ...x),
    guardar: (m) => {
      fs.writeFileSync(`${MEMORIA}.novo`, JSON.stringify(m, null, 1))
      fs.renameSync(`${MEMORIA}.novo`, MEMORIA)
    },
    emitir: ({ wav, ...fala }) => {
      audios.set(String(fala.id), wav)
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
    if (q.method === "GET") return r.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(c.estado()))
    const partes = []
    let tamanho = 0
    q.on("data", (d) => ((tamanho += d.length) > 2 << 20 ? q.destroy() : partes.push(d)))
    q.on("end", () => {
      try {
        const corpo = Buffer.concat(partes)
        if (caminho === "/quadro") c.quadro(Buffer.from(corpo.toString("latin1").replace(/^data:[^,]*,/, ""), "base64"))
        else if (caminho === "/evento") c.evento(JSON.parse(corpo))
        else return r.writeHead(404).end()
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
