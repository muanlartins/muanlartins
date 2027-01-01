// A player without a browser, for the tests and the bots: real sockets and frames, with an address of its own.
// Every 127.x.y.z reaches this machine, so each bot can look like a different home.
import { randomBytes } from "node:crypto"
import { connect } from "node:net"
import { ANDANDO, PARADO, VERSAO, escreverMover, lerDoServidor } from "./protocolo.js"
import { BINARIO, FECHAR, Leitor, PING, PONG, TEXTO, quadro } from "./ws.mjs"

export const ORIGEM = "http://localhost:8190"

export class Cliente {
  constructor({ porta, ip = "127.0.0.1", origem = ORIGEM, cabecalhos = {}, caminho = "/mundo" }) {
    Object.assign(this, { eu: null, sala: null, pessoas: new Map(), mensagens: [], retratos: 0, atualizacoes: 0, correcoes: 0, fecho: null, recusa: null, aoReceber: null, aoRetrato: null })
    this.leitor = new Leitor({ max: 1 << 20, mascarado: false, aoReceber: (op, d) => this.receber(op, d), aoErrar: () => this.socket.destroy() })
    this.socket = connect({ port: porta, host: "127.0.0.1", localAddress: ip })
    this.socket.setNoDelay(true)
    this.socket.on("error", () => {})
    this.fechado = new Promise((ok) => this.socket.on("close", () => ok(this.fecho ?? this.recusa)))
    const extras = Object.entries({ ...(origem && { origin: origem }), ...cabecalhos }).map(([k, v]) => `${k}: ${v}\r\n`).join("")
    this.socket.write(`GET ${caminho} HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${randomBytes(16).toString("base64")}\r\n${extras}\r\n`)
    this.aberto = new Promise((ok) => {
      let topo = Buffer.alloc(0)
      const ler = (d) => {
        topo = Buffer.concat([topo, d])
        const fim = topo.indexOf("\r\n\r\n")
        if (fim < 0) return
        this.socket.off("data", ler)
        const codigo = Number(topo.subarray(9, 12).toString())
        if (codigo !== 101) { this.recusa = codigo; return ok(false) }
        this.socket.on("data", (b) => this.leitor.receber(b))
        ok(true)
        this.leitor.receber(topo.subarray(fim + 4))
      }
      this.socket.on("data", ler)
      this.socket.on("close", () => ok(false))
    })
  }
  receber(op, d) {
    if (op === PING) return this.cru(quadro(PONG, d, randomBytes(4)))
    if (op === FECHAR) { this.fecho = d.length >= 2 ? d.readUInt16BE(0) : 1005; return this.socket.end() }
    if (op === BINARIO) {
      const m = lerDoServidor(d)
      if (m.tipo === "correcao") { this.correcoes++; this.ficar(m); return }
      this.retratos++; this.atualizacoes += m.pessoas.length
      for (const p of m.pessoas) Object.assign(this.pessoas.get(p.i) ?? {}, p)
      return this.aoRetrato?.(m)
    }
    if (op !== TEXTO) return
    for (const m of JSON.parse(d)) {
      if (m.t === "bemvindo") this.eu = m
      if (m.t === "sala") { this.sala = m; this.pessoas = new Map(m.pessoas.map((p) => [p.i, p])) }
      if (m.epoca !== undefined) this.ficar(m)
      if (m.t === "entrou") this.pessoas.set(m.p.i, m.p)
      if (m.t === "saiu") this.pessoas.delete(m.i)
      this.mensagens.push(m); if (this.mensagens.length > 500) this.mensagens.shift()
      this.aoReceber?.(m)
    }
  }
  ficar({ x, z, giro, epoca }) { Object.assign(this, { x, z, giro, epoca }) }
  cru(b) { if (this.socket.writable) this.socket.write(b) }
  pedir(msg) { this.cru(quadro(TEXTO, Buffer.from(JSON.stringify(msg)), randomBytes(4))) }
  mover(x, z, giro = 0, estado = ANDANDO) { Object.assign(this, { x, z, giro }); this.cru(quadro(BINARIO, escreverMover({ epoca: this.epoca, x, z, giro, estado }), randomBytes(4))) }
  parar() { this.mover(this.x, this.z, this.giro, PARADO) }
  /** The next message that fits, or one that already came. */
  async esperar(serve, ms = 2000) {
    if (typeof serve === "string") { const t = serve; serve = (m) => m.t === t }
    const fim = performance.now() + ms
    for (;;) {
      const m = this.mensagens.find(serve)
      if (m) return m
      if (performance.now() > fim) throw new Error(`não chegou: ${serve}`)
      await new Promise((ok) => setTimeout(ok, 10))
    }
  }
  /** Opens and enters. `ficha` null is a ghost. */
  static async entrar({ ficha = null, lugar = "praca", ...opcoes }) {
    const c = new Cliente(opcoes)
    if (await c.aberto) { c.pedir({ t: "entrar", v: VERSAO, ficha, lugar }); await Promise.race([c.esperar("sala", 5000), c.fechado]) }
    return c
  }
  sair() { this.socket.destroy() }
}
