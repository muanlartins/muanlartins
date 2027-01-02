// The world's door: HTTP, the WebSocket handshake, every limit before someone is let in, and the clock.
import { randomBytes } from "node:crypto"
import { createServer } from "node:http"
import { join } from "node:path"
import { Registro } from "./disco.mjs"
import { Balde, Orcamento, chaveDoIp, igual, ipDe } from "./guardas.mjs"
import { Mundo } from "./mundo.mjs"
import { HZ, RITMO, VERSAO } from "./protocolo.js"
import { Contas } from "./contas.mjs"
import { BINARIO, FECHAR, Leitor, PING, PONG, TEXTO, aceite, chaveValida, quadro, quadroDeFecho } from "./ws.mjs"

export const PADRAO = {
  origens: ["http://localhost:8190", "http://127.0.0.1:8190", "http://localhost:3000"],
  proxy: null, // { segredo, cabecalho, cabecalhoIp }
  chaveAdmin: null,
  pasta: null, // null: nothing touches the disk
  limiteMes: 1e12, // bytes, both ways
  tls: true, // count what TLS adds, as it will be there for real
  moradores: [],
  maxMembros: 100, maxFantasmas: 40, maxEsperando: 50,
  porIp: 8, fantasmasPorIp: 3, esperandoPorIp: 4,
  maxMensagem: 3072, // bytes: a furnished house; anything else is at most PEQUENA
  prazoEntrada: 5000, prazoFicha: 8000,
  pingCada: 15e3, pongAte: 15e3,
  ociosoMembro: 30 * 60e3, ociosoFantasma: 10 * 60e3, // someone seated may be watching something: four times this
  filaCheia: 16 * 1024, filaMorta: 256 * 1024, filaCheiaPor: 10e3,
  varredura: 1000,
  dono: null, // the channel's account
  perfis: undefined, // what the site knows of whoever is in the live's chat (perfis.mjs)
  avisos: null, // { denuncia, aviso }: where Luan hears about it (avisos.mjs)
  banidos: null, // async (accounts) => Set of the ones banned from the channel
  banidosCada: 2 * 60e3, reverCada: 50 * 60e3, // Twitch asks for every token to be checked each hour
}
/** What the live's own page tells the world, with the key. */
const DA_LIVE = new Set(["/admin/cinema", "/admin/torcida"])
const PEQUENA = 512 // bytes: every message but a house, and the most a stranger can send

export function criarServidor(opcoes = {}) {
  const cfg = { ...PADRAO, ...opcoes }, { identificar } = cfg
  const agora = () => performance.now()
  const registro = new Registro(cfg.pasta), contas = new Contas(cfg.pasta)
  const mundo = new Mundo({ registro, contas, aoDenunciar: (d) => cfg.avisos?.denuncia(d), aoErrar: (e) => (cfg.avisar ?? (() => {}))(`Erro com uma pessoa: ${e.stack}`), perfis: cfg.perfis, dono: cfg.dono, moradores: cfg.moradores, maxMembros: cfg.maxMembros, maxFantasmas: cfg.maxFantasmas, agora })
  const orcamento = new Orcamento({ limite: cfg.limiteMes, arquivo: cfg.pasta && join(cfg.pasta, "bytes.json"), tls: cfg.tls, aoMudar: mudarModo })
  const avisar = cfg.avisar ?? (() => {})
  const ips = new Map(), conexoes = new Set(), soquetes = new Map() // socket → bytes already counted
  const numeros = { recusas: {}, fechos: {} }
  const mais = (o, k) => { o[k] = (o[k] ?? 0) + 1 }

  // ---------------------------------------------------------------- addresses

  function doIp(chave) {
    let r = ips.get(chave)
    if (!r) ips.set(chave, (r = { total: 0, tcp: 0, esperando: 0, fantasmas: 0, portas: new Balde(20, 0.5, agora()), http: new Balde(30, 2, agora()) }))
    return r
  }

  // ---------------------------------------------------------------- one connection

  class Conexao {
    constructor(socket, ip) {
      Object.assign(this, { socket, ip, fase: "espera", pessoa: null, prazo: agora() + cfg.prazoEntrada, atividade: agora(), pingEm: 0, ping: null, ultimoPing: agora(), cheiaDesde: 0, balde: new Balde(120, 25, agora()) })
      ip.total++; ip.esperando++; conexoes.add(this)
      this.leitor = new Leitor({ max: Math.min(PEQUENA, cfg.maxMensagem), mascarado: true, aoReceber: (op, d) => this.receber(op, d), aoErrar: (c) => this.fechar(c), aoQuadro: () => this.gastar(1) })
      socket.on("data", (d) => { orcamento.leitura(); this.gastar(0.5); this.leitor.receber(d) })
      socket.on("close", () => this.largar())
      socket.on("end", () => { this.largar(); socket.destroy() }) // HTTP's sockets stay half open otherwise, and the person with them
    }
    gastar(n) { if (!this.balde.tirar(agora(), n)) this.fechar(4008) }
    escrever(b) { if (this.socket.writable) { orcamento.escrita(b.length); this.socket.write(b) } }
    texto(lista) { if (this.fase !== "fora") this.escrever(quadro(TEXTO, Buffer.from(JSON.stringify(lista)))) }
    binario(b) { if (this.fase !== "fora") this.escrever(quadro(BINARIO, b)) }
    receber(op, dados) {
      this.gastar(dados.length / 256); if (this.fase === "fora") return // weight counts too, not only how many
      if (op === PONG) { if (this.ping?.equals(dados)) this.pingEm = 0; return }
      if (op === PING) return this.escrever(quadro(PONG, dados))
      if (op === FECHAR) return this.fechar(1000)
      this.atividade = agora()
      try {
        if (op === BINARIO) return this.pessoa ? mundo.mover(this.pessoa, dados) : this.fechar(4007)
        let msg
        try { msg = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(dados)) } catch { return this.fechar(1007) }
        if (dados.length > PEQUENA && msg?.t !== "decorar") return this.fechar(1009)
        if (this.pessoa) { if (!mundo.pedir(this.pessoa, msg)) this.fechar(4007) } else this.entrar(msg).catch((e) => { avisar(`Erro numa entrada: ${e.stack}`); this.fechar(1011) })
      } catch (e) { avisar(`Erro numa mensagem: ${e.stack}`); this.fechar(1011) }
    }
    async entrar(msg) {
      if (this.fase !== "espera" || msg?.t !== "entrar" || msg.v !== VERSAO) return this.fechar(4007)
      this.fase = "ficha"; this.prazo = agora() + cfg.prazoFicha
      let quem = null, porque
      if (msg.ficha !== undefined && msg.ficha !== null) {
        if (typeof msg.ficha !== "string" || !identificar) return this.fechar(4001)
        try { quem = await identificar(msg.ficha) } catch { return this.fechar(4002) }
        if (this.fase === "fora") return
        if (!quem) return this.fechar(4001)
        if (quem.calma) return this.fechar(4008)
        if (quem.banido) return this.fechar(4003)
        if (quem.visita) { porque = quem.visita; quem = null } // really them, but not somebody who lives here yet
      }
      if (!quem && this.ip.fantasmas >= cfg.fantasmasPorIp) return this.fechar(4010)
      this.rever = quem?.rever; this.revisto = agora()
      const p = mundo.entrar(this, quem, msg.lugar, porque)
      if (typeof p === "number") return this.fechar(p)
      this.pessoa = p; this.fase = "dentro"; this.leitor.max = cfg.maxMensagem; this.ip.esperando--
      if (p.fantasma) this.ip.fantasmas++
    }
    /** Too much waiting to go out? Snapshots are skipped; what was missed comes, newer, in the next one. */
    congestionada() {
      const n = this.socket.writableLength
      if (n <= cfg.filaCheia) { this.cheiaDesde = 0; return false }
      this.cheiaDesde ||= agora()
      if (n > cfg.filaMorta || agora() - this.cheiaDesde > cfg.filaCheiaPor) this.matar("lenta")
      return true
    }
    /** Leaves the world at once; the socket goes when the other side answers, or in a second. */
    fechar(codigo) {
      if (this.fase === "fora") return
      mais(numeros.fechos, codigo)
      this.escrever(quadroDeFecho(codigo))
      this.largar()
      this.socket.end()
      setTimeout(() => this.socket.destroy(), 1000).unref()
    }
    matar(motivo) { if (this.fase !== "fora") mais(numeros.fechos, motivo); this.largar(); this.socket.destroy() }
    largar() {
      if (this.fase === "fora") return
      if (this.fase !== "dentro") this.ip.esperando--
      if (this.pessoa) { if (this.pessoa.fantasma) this.ip.fantasmas--; mundo.sair(this.pessoa) }
      this.fase = "fora"; this.ip.total--; this.leitor.parar(); conexoes.delete(this)
    }
    vigiar(t) {
      if (this.fase !== "dentro") { if (t > this.prazo) this.fechar(this.fase === "ficha" ? 4002 : 4011); return }
      // only the pong to this very ping counts: who sends but doesn't read is as gone as who went silent
      if (this.pingEm && t - this.pingEm > cfg.pongAte) return this.matar("sem_pong")
      if (!this.pingEm && t - this.ultimoPing > cfg.pingCada) { this.ping = randomBytes(4); this.pingEm = this.ultimoPing = t; this.escrever(quadro(PING, this.ping)) }
      const limite = this.pessoa.fantasma ? cfg.ociosoFantasma : cfg.ociosoMembro * (this.pessoa.automatico ? Infinity : this.pessoa.assento >= 0 ? 4 : 1)
      if (t - this.atividade > limite) return this.fechar(4004)
      if (this.rever && t - this.revisto > cfg.reverCada) { this.revisto = t; this.rever().then((vale) => { if (!vale) this.fechar(4001) }, () => { this.revisto = t - cfg.reverCada + 60e3 }) } // Twitch is down: in a minute
    }
  }

  // ---------------------------------------------------------------- HTTP

  const http = createServer({ maxHeaderSize: 8192, headersTimeout: 5000, requestTimeout: 5000, connectionsCheckingInterval: 1000 }, (req, res) => responder(req, res).catch(() => req.destroy()))
  http.maxConnections = cfg.maxMembros + cfg.maxFantasmas + cfg.maxEsperando + 100
  http.on("connection", (socket) => {
    soquetes.set(socket, [0, 0]); orcamento.conexao()
    socket.setNoDelay(true)
    socket.on("error", () => {}) // the close that follows does the work
    socket.on("close", () => { contarBytes(socket); soquetes.delete(socket) })
    if (cfg.proxy?.segredo) return // everyone comes from the proxy's addresses
    const r = doIp(chaveDoIp(socket.remoteAddress ?? "?"))
    r.tcp++; socket.on("close", () => r.tcp--)
    if (r.tcp > cfg.porIp + 8) { mais(numeros.recusas, "tcp_por_ip"); socket.destroy() }
  })
  http.on("clientError", (_, socket) => { mais(numeros.recusas, "http_torto"); socket.destroy() })

  http.on("upgrade", (req, socket, sobra) => {
    const nao = (codigo, porque) => {
      mais(numeros.recusas, porque)
      socket.end(`HTTP/1.1 ${codigo} .\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
      setTimeout(() => socket.destroy(), 1000).unref()
    }
    const endereco = ipDe(req, cfg.proxy)
    if (!endereco) return nao(403, "proxy")
    const ip = doIp(chaveDoIp(endereco))
    if (!ip.portas.tirar(agora())) return nao(429, "ip_rapido_demais")
    if (orcamento.modo === "visita") return nao(503, "visita")
    if (req.url !== "/mundo") return nao(404, "caminho")
    if (!cfg.origens.includes(req.headers.origin)) return nao(403, "origem")
    if (ip.total >= cfg.porIp || ip.esperando >= cfg.esperandoPorIp) return nao(429, "ip_cheio")
    if (req.method !== "GET" || req.headers.upgrade?.toLowerCase() !== "websocket" || req.headers["sec-websocket-version"] !== "13" || !chaveValida(req.headers["sec-websocket-key"])) return nao(400, "aperto_de_mao")
    // who is real says who they are right away, so when the waiting room is full the one waiting longest makes room
    const esperando = [...conexoes].filter((c) => c.fase !== "dentro")
    if (esperando.length >= cfg.maxEsperando) (esperando.find((c) => c.fase === "espera") ?? esperando[0]).matar("espera_cheia")
    socket.setTimeout(0)
    const c = new Conexao(socket, ip)
    c.escrever(Buffer.from(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${aceite(req.headers["sec-websocket-key"])}\r\n\r\n`))
    if (sobra.length) c.leitor.receber(sobra)
  })

  async function responder(req, res) {
    const { origin } = req.headers, { pathname } = new URL(req.url, "http://x")
    const dizer = (codigo, corpo, tipo = "application/json") => res.writeHead(codigo, { "content-type": tipo, "cache-control": "no-store", connection: "close", vary: "origin", ...(cfg.origens.includes(origin) && { "access-control-allow-origin": origin }) }).end(typeof corpo === "string" ? corpo : JSON.stringify(corpo))
    const endereco = ipDe(req, cfg.proxy)
    if (!endereco) return dizer(403, {})
    if (!doIp(chaveDoIp(endereco)).http.tirar(agora())) return dizer(429, {})
    if (req.method === "GET" && pathname === "/estado") return dizer(200, { v: VERSAO, modo: orcamento.modo, hz: RITMO / mundo.lento, pessoas: mundo.quantos(), fantasmas: mundo.fantasmas.size, vagas: cfg.maxMembros - mundo.quantos(), torcida: mundo.torcida.figuras.size })
    // the live's page asks first whether it may send the key (the browser's own rule); only our pages hear yes, and only for this
    if (req.method === "OPTIONS" && DA_LIVE.has(pathname) && cfg.chaveAdmin && cfg.origens.includes(origin)) return res.writeHead(204, { "access-control-allow-origin": origin, "access-control-allow-headers": "x-mundo-admin, content-type", "access-control-allow-methods": "POST", "access-control-max-age": "600", vary: "origin", connection: "close" }).end()
    if (pathname.startsWith("/admin/") && cfg.chaveAdmin && igual(req.headers["x-mundo-admin"], cfg.chaveAdmin)) return administrar(req, pathname, dizer)
    dizer(404, {})
  }
  async function administrar(req, pathname, dizer) {
    if (req.method === "GET" && pathname === "/admin/estado") {
      contarTudo()
      return dizer(200, { modo: orcamento.modo, mes: orcamento.mes, entrada: orcamento.entrada, saida: orcamento.saida, extra: Math.round(orcamento.extra), limite: orcamento.limite, conexoes: conexoes.size, ...numeros })
    }
    if (req.method === "GET" && pathname === "/admin/pessoas") return dizer(200, [...mundo.membros.values()].map((p) => ({ i: p.i, conta: p.conta, nome: p.nome, sala: p.sala.id })))
    if (req.method !== "POST" || pathname !== "/admin/expulsar" && !DA_LIVE.has(pathname)) return dizer(404, {})
    let corpo = ""
    try { for await (const d of req) if ((corpo += d).length > (pathname === "/admin/torcida" ? 64e3 : 1000)) return req.destroy(); corpo = JSON.parse(corpo) } catch { return dizer(400, { erro: "JSON inválido" }) }
    if (pathname === "/admin/cinema") return mundo.passarNoCinema(corpo) ? dizer(200, { sessao: mundo.cinema }) : dizer(400, { erro: "Não é uma sessão." })
    if (pathname === "/admin/torcida") return mundo.torcida.ouvir(corpo) ? dizer(200, { lugar: mundo.torcida.lugar, sentados: mundo.torcida.figuras.size }) : dizer(400, { erro: "Não é a torcida." })
    const conta = corpo?.conta ?? mundo.membros.get(corpo?.i)?.conta, horas = corpo?.horas ?? 24
    if (typeof conta !== "string" || !(horas > 0 && horas <= 24 * 3650)) return dizer(400, { erro: "Manda conta ou i, e horas." })
    dizer(200, { conta, horas, estava: mundo.expulsar(conta, horas) })
  }

  // ---------------------------------------------------------------- the month's bytes

  function contarBytes(socket) {
    const antes = soquetes.get(socket)
    if (!antes) return
    const { bytesRead: e, bytesWritten: s } = socket
    orcamento.somar(e - antes[0], s - antes[1]); antes[0] = e; antes[1] = s
  }
  function contarTudo() { for (const s of soquetes.keys()) contarBytes(s) }
  function mudarModo(modo) {
    avisar(`Bytes do mês: ${(orcamento.total / 1e9).toFixed(2)} GB de ${(orcamento.limite / 1e9).toFixed(0)} GB. Modo: ${modo}.`)
    mundo.desacelerar(modo === "normal" ? 1 : 2)
    cfg.avisos?.aviso(`O mundo já usou ${Math.round((orcamento.total / orcamento.limite) * 100)}% dos dados do mês. ${{ normal: "Está no ritmo normal.", calmo: "Ele ficou mais lento pra economizar.", visita: "O multijogador parou até o mês virar." }[modo]}`)
    if (modo !== "visita") return
    for (const c of [...conexoes]) { c.texto([{ t: "visita" }]); c.fechar(4009) }
  }

  // ---------------------------------------------------------------- the clock

  if (orcamento.modo !== "normal") mundo.desacelerar(2)
  let parado = false, relogio, proximo = 0
  function bater() {
    if (parado) return
    try { mundo.passo() } catch (e) { avisar(`Erro no passo do mundo: ${e.stack}`) }
    const t = agora()
    proximo = Math.max(proximo + 1000 / HZ, t - 500) // catches up after a hiccup, but not for long
    relogio = setTimeout(bater, Math.max(0, proximo - t))
  }
  let voltas = 0
  const vigia = setInterval(() => {
    const t = agora()
    try { contarTudo(); orcamento.conferir() } catch (e) { avisar(`A conta do mês falhou: ${e.message}`) }
    for (const c of [...conexoes]) c.vigiar(t)
    if (++voltas % 10) return
    for (const o of [orcamento, registro, mundo]) try { o.salvar() } catch (e) { avisar(`Não deu pra salvar: ${e.message}`) }
    if (voltas % 600 === 10) contas.copiar().then((f) => f && avisar(`Cópia do dia: ${f}`), (e) => { avisar(`A cópia do dia falhou: ${e.message}`); cfg.avisos?.aviso("A cópia do dia das contas do mundo falhou.") })
    mundo.faxina()
    for (const [k, r] of ips) if (!r.total && !r.tcp && r.portas.cheio(t) && r.http.cheio(t)) ips.delete(k)
  }, cfg.varredura)

  let vendo = false
  const ronda = cfg.banidos && setInterval(async () => {
    if (vendo || !mundo.membros.size) return
    vendo = true
    try { for (const conta of await cfg.banidos([...mundo.porConta.keys()])) { registro.banir(conta, true); const p = mundo.porConta.get(conta); if (p) p.con.fechar(4003) } } catch (e) { avisar(`Não deu pra conferir os banidos: ${e.message}`) } finally { vendo = false }
  }, cfg.banidosCada)

  return {
    mundo, contas, orcamento, registro, numeros, conexoes, http,
    ouvir: (porta = 8191) => new Promise((ok, ruim) => { http.once("error", ruim); http.listen(porta, "127.0.0.1", () => { proximo = agora() + 1000 / HZ; bater(); ok(http.address().port) }) }),
    async fechar() {
      parado = true; clearTimeout(relogio); clearInterval(vigia); clearInterval(ronda)
      for (const c of [...conexoes]) c.fechar(1001)
      const fim = new Promise((ok) => http.close(ok))
      await Promise.race([fim, new Promise((ok) => setTimeout(ok, 1200))])
      http.closeAllConnections()
      contarTudo(); orcamento.salvar(); registro.salvar(); contas.fechar()
    },
  }
}
