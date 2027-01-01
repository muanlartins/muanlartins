// What keeps abuse out: token buckets, the client's address and the month's bytes.
import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto"
import { isIP } from "node:net"
import { gravar, ler } from "./disco.mjs"

/** Holds up to `cabe`, fills `porSegundo`. */
export class Balde {
  constructor(cabe, porSegundo, agora) { Object.assign(this, { cabe, porSegundo, tem: cabe, em: agora }) }
  encher(agora) { this.tem = Math.min(this.cabe, this.tem + ((agora - this.em) / 1000) * this.porSegundo); this.em = agora }
  tirar(agora, n = 1) { this.encher(agora); if (this.tem < n) return false; this.tem -= n; return true }
  cheio(agora) { this.encher(agora); return this.tem >= this.cabe }
}

/** Compares secrets without telling, by the time it takes, how much was right. */
export const igual = (a, b) => typeof a === "string" && typeof b === "string" && timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest())

const SAL = randomBytes(16)
/** An address as a key for this run only: it can't be read back, logged by mistake or compared after a restart. */
export function chaveDoIp(ip) {
  if (ip.startsWith("::ffff:") && isIP(ip.slice(7)) === 4) ip = ip.slice(7)
  if (isIP(ip) === 6) { // one home gets a whole /64, so that's what counts as one address
    const [a, b = ""] = new URL(`http://[${ip}]/`).hostname.slice(1, -1).split("::"), antes = a ? a.split(":") : [], depois = b ? b.split(":") : []
    ip = [...antes, ...Array(Math.max(0, 8 - antes.length - depois.length)).fill("0"), ...depois].slice(0, 4).join(":")
  }
  return createHmac("sha256", SAL).update(ip).digest("base64url").slice(0, 16)
}

/** The client's address, or null to refuse. With a proxy, only who knows its secret gets in, and only then is its header believed. */
export function ipDe(req, proxy) {
  if (!proxy?.segredo) return req.socket.remoteAddress ?? null
  if (!igual(req.headers[proxy.cabecalho], proxy.segredo)) return null
  let ip = String(req.headers[proxy.cabecalhoIp] ?? "")
  if (proxy.cabecalhoIp === "cloudfront-viewer-address") ip = ip.replace(/:\d+$/, "").replace(/^\[|\]$/g, "") // it comes with the port
  else ip = ip.split(",").at(-1).trim() // the last one is the proxy's word; the ones before are the visitor's
  return isIP(ip) ? ip : null
}

// What isn't in the sockets' own count. Per packet: IP and TCP headers with timestamps, and TLS's record.
const PACOTE = 52, TLS = 22, CHEIO = 1400

/** The month's bytes, both ways, kept on disk. In UTC, as the host's month is. */
export class Orcamento {
  constructor({ limite, arquivo, tls = true, agora = Date.now, aoMudar = () => {} }) {
    Object.assign(this, { limite, arquivo, tls: tls ? TLS : 0, agora, aoMudar, sujo: false })
    const d = arquivo && ler(arquivo)
    if (d && !(/^\d{4}-\d\d$/.test(d.mes) && [d.entrada, d.saida, d.extra].every((n) => Number.isFinite(n) && n >= 0))) throw new Error(`A conta de bytes do mês está estragada: ${arquivo}. Confere no painel do servidor quanto já foi gasto e conserta o arquivo antes de ligar.`)
    Object.assign(this, { mes: this.mesDeHoje(), entrada: 0, saida: 0, extra: 0, antes: {} }, d)
    this.modo = this.modoDeAgora()
  }
  mesDeHoje() { return new Date(this.agora()).toISOString().slice(0, 7) }
  get total() { return this.entrada + this.saida + this.extra }
  modoDeAgora() { const k = this.total / this.limite; return k >= 0.9 ? "visita" : k >= 0.7 ? "calmo" : "normal" }
  somar(entrada, saida) { if (entrada || saida) { this.entrada += entrada; this.saida += saida; this.sujo = true } }
  /** One write of n bytes: its packets out and the acknowledgements back. */
  escrita(n) { const k = Math.ceil(n / CHEIO); this.extra += k * PACOTE + this.tls + Math.ceil(k / 2) * PACOTE }
  leitura() { this.extra += PACOTE * 2 + this.tls }
  conexao() { this.extra += PACOTE * 7 + (this.tls && 5500) } // opening and closing, and TLS's certificates
  conferir() {
    const mes = this.mesDeHoje()
    if (mes !== this.mes) { this.antes = Object.fromEntries([...Object.entries(this.antes), [this.mes, Math.round(this.total)]].slice(-12)); Object.assign(this, { mes, entrada: 0, saida: 0, extra: 0, sujo: true }) }
    const modo = this.modoDeAgora()
    if (modo !== this.modo) { this.modo = modo; this.aoMudar(modo); this.salvar() } // told first: a full disk mustn't keep the world from slowing down
  }
  salvar() {
    if (!this.sujo || !this.arquivo) return
    gravar(this.arquivo, { mes: this.mes, entrada: this.entrada, saida: this.saida, extra: this.extra, antes: this.antes })
    this.sujo = false
  }
}
