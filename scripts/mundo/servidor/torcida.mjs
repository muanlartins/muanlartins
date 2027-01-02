// The live's crowd in the world. Whoever is in the Twitch chat is in the place the live is showing, by themselves: a
// figure with nobody at the controls, that sits, talks when they talk in the chat and does what they ask there. Somebody
// is one person and one character: when they come into the world they take their figure over, and the figure is gone;
// when they leave, it's back while they're still in the chat. Who came in may also let go of the controls (`automatico`):
// their character goes where the live goes and obeys the chat, as the figures do, until they take it back.
//
// The live's page says who is there and what was said (POST /admin/torcida, bancada/televisao.js), named by Twitch's
// number when it's known. Nothing of a figure is kept: no account, no place, no record that they were here.
import { ASSENTOS, LUGARES } from "./lugares.js"
import { GESTO, GESTOS, NO_TREM, PARADO, SENTADO } from "./protocolo.js"
import { ACOES, ESPERAS, FRESCA, VALE, comandoDe } from "./torcida.js"

const LOGIN = /^[a-z0-9_]{1,25}$/, NUMERO = /^\d{1,20}$/, MAX = 300 // people, in one live
const MUDO = { texto() {}, binario() {}, fechar() {}, congestionada: () => true }
const CASTIGO = 24 * 3600e3
/** Mark for mark, so Twitch's emotes stay where it says they are. */
const limpo = (s, n) => Array.from(String(s ?? "").replace(/[\p{Cc}\u200b-\u200f\u202a-\u202e\u2066-\u2069]/gu, " ").trimEnd()).slice(0, n).join("")
const EMOTES = /^[A-Za-z0-9_:,/-]{1,400}$/

/** A place's seats in the order they fill: the row by the screen first, which the live's picture shows best, from its middle out. */
export function ordemDe(lugar) {
  const s = ASSENTOS.map((a, n) => ({ n, a })).filter(({ a }) => a.lugar === lugar)
  const frente = ({ a }) => Math.round((a.x * Math.sin(a.giro) + a.z * Math.cos(a.giro)) * 2), lado = ({ a }) => a.x * Math.cos(a.giro) - a.z * Math.sin(a.giro)
  const meio = s.length && (Math.min(...s.map(lado)) + Math.max(...s.map(lado))) / 2
  return s.sort((p, q) => frente(q) - frente(p) || Math.abs(lado(p) - meio) - Math.abs(lado(q) - meio) || p.n - q.n).map(({ n }) => n)
}

export class Torcida {
  /** `perfis(logins)` → Map login → { visual, sigma, frase }, now or as a promise; who isn't in it waits for the next time. */
  constructor(mundo, { perfis = (l) => new Map(l.map((n) => [n, { visual: `KP:${n}`, sigma: null }])) } = {}) {
    Object.assign(this, { mundo, perfis, lugar: null, ordem: [], em: 0, gente: new Map(), figuras: new Map(), fora: new Map(), vezes: new Map(), ola: -Infinity, vestindo: false })
  }
  get noAr() { return this.lugar !== null }
  contaDe(g) { return g.id ? `tw:${g.id}` : `chat:${g.login}` }
  /** Whoever came into the world as this person. */
  real({ id, login }) { const m = this.mundo, p = id && m.porConta.get(`tw:${id}`); if (p) return p; for (const o of m.porConta.values()) if (o.nome === login) return o }

  // ---------------------------------------------------------------- what the live says

  /** Everything the live's page tells. False when it isn't that. */
  ouvir(d) {
    if (!d || typeof d !== "object") return false
    if (d.lugar === null) { this.acabar(); return true }
    if (typeof d.lugar !== "string" || !Object.hasOwn(LUGARES, d.lugar) || !(d.ordem = ordemDe(d.lugar)).length) return false
    const mudou = d.lugar !== this.lugar
    this.em = this.mundo.agora()
    if (mudou) { this.lugar = d.lugar; this.ordem = d.ordem; this.mudarDeLugar(); this.avisarLugar() }
    if (Array.isArray(d.apagar)) for (const a of d.apagar.slice(0, 50)) this.apagar(a)
    if (Array.isArray(d.pessoas)) this.presentes(d.pessoas.slice(0, MAX))
    if (Array.isArray(d.falas)) for (const f of d.falas.slice(0, 50)) this.falou(f)
    this.arrumar(); this.vestir()
    return true
  }
  conhecer(d) {
    const login = String(d?.login ?? "").toLowerCase(), id = NUMERO.test(d?.id ?? "") ? String(d.id) : null
    if (!LOGIN.test(login) || (this.fora.get(login) ?? 0) > this.mundo.agora()) return null
    let g = this.gente.get(login)
    if (!g) { if (this.gente.size >= MAX) return null; this.gente.set(login, (g = { login, id, falou: -Infinity })) }
    if (id && g.id !== id) { g.id = id; this.recolher(login) } // now it's known who they are: whoever blocked them, or a ban, counts
    if (d.ha >= 0) g.falou = Math.max(g.falou, this.mundo.agora() - d.ha * 1000) // seconds since they last talked
    return g
  }
  presentes(lista) {
    const ficam = new Set(lista.map((d) => this.conhecer(d)?.login))
    for (const [login, g] of this.gente) if (!ficam.has(login) && this.mundo.agora() - g.falou > 30 * 60e3) { this.gente.delete(login); this.recolher(login) }
  }
  /** One line of the chat: a command, or something to say. */
  falou(f) {
    const g = this.conhecer(f), texto = limpo(f?.texto, 200)
    if (!g || !texto.trim()) return
    g.falou = this.mundo.agora()
    const pede = texto.trimStart().startsWith("!"), c = pede ? comandoDe(texto) : null
    if (c) g.quer = { ...c, em: g.falou }
    else if (!pede) g.diz = { texto, em: g.falou, m: limpo(f.m, 60), ...(EMOTES.test(f.emotes ?? "") && { e: f.emotes }) }
    this.cumprir(g)
  }
  /** What they said or asked for, once there is somebody to do it. */
  cumprir(g) {
    const p = this.quem(g), agora = this.mundo.agora()
    if (!p) return
    const { diz, quer } = g; g.diz = g.quer = null
    if (diz && agora - diz.em < FRESCA) this.contar(p, { t: "fala", i: p.i, x: diz.texto, m: diz.m, ...(diz.e && { e: diz.e }) })
    if (quer && agora - quer.em < FRESCA) this.fazer(g, p, quer)
  }
  /** A moderator took it back: a line, somebody's, or everybody's. Who was sent out of the chat leaves the place too. */
  apagar({ m, login, segundos, todos } = {}) {
    const avisar = (e) => { for (const o of [...this.mundo.membros.values(), ...this.mundo.fantasmas]) if (!o.auto) o.fila.push({ t: "calou", ...e }) }
    if (todos === true) { for (const g of this.gente.values()) g.diz = null; return avisar({}) }
    if (typeof m === "string" && m) { for (const g of this.gente.values()) if (g.diz?.m === m) g.diz = null; return avisar({ m }) }
    const n = String(login ?? "").toLowerCase(), g = this.gente.get(n), p = g ? this.quem(g) : null
    if (!LOGIN.test(n)) return
    if (p) avisar({ i: p.i })
    this.fora.set(n, this.mundo.agora() + (segundos > 0 ? Math.min(segundos * 1000, CASTIGO * 14) : CASTIGO)); this.gente.delete(n); this.recolher(n)
  }

  // ---------------------------------------------------------------- what they do

  quem(g) { return this.real(g) ?? this.figuras.get(g.login) }
  /** To whoever sees them, and to themselves. */
  contar(p, e) { this.mundo.contar(p, e); if (!p.auto) p.fila.push(e) }
  podeJa(g, grupo) {
    const agora = this.mundo.agora()
    if (grupo === "ola") { if (agora - this.ola < ESPERAS.ola) return false; this.ola = agora; return true }
    const k = `${g.login} ${grupo}`; if (agora - (this.vezes.get(k) ?? -Infinity) < ESPERAS[grupo]) return false
    this.vezes.set(k, agora); return true
  }
  fazer(g, p, { acao, resto }) {
    const a = ACOES[acao]; let alvo = p
    // a treat: "!pipoca @somebody", for whoever is here
    const para = a.lanche && /@([\w]{1,25})/.exec(resto)?.[1]?.toLowerCase()
    if (para) { const o = this.gente.get(para); alvo = o && this.quem(o); if (!alvo || this.mundo.registro.separados(p.conta, alvo.conta)) return }
    if ((a.grupo === "ola" && p.assento < 0) || (a.grupo === "grito" && !g.frase) || !this.podeJa(g, a.grupo)) return
    if (acao === "grito") return this.contar(p, { t: "fala", i: p.i, x: g.frase, m: "" })
    if (acao === "ola") return this.contar(p, { t: "ola", i: p.i })
    const c = a.clipes[Math.floor(Math.random() * a.clipes.length)]
    if (alvo.assento >= 0) return this.contar(alvo, { t: "faz", i: alvo.i, a: acao, c })
    const n = a.dePe ? GESTOS.findIndex((x) => x.clipe === c) : -1 // on their feet somewhere: a gesture as any other
    if (n >= 0 && !alvo.sala.casa) { this.mundo.gesticular(alvo, n); alvo.fila.push({ t: "faz", i: alvo.i, a: acao, c }) }
  }

  // ---------------------------------------------------------------- who sits where

  /** Their looks, their Σ and their shout, asked for in one go; who came without them waits for it unseen. */
  async vestir() {
    if (this.vestindo) return
    const agora = this.mundo.agora(), faltam = [...this.gente.values()].filter((g) => !(agora - g.vestido < 10 * 60e3)).slice(0, 100)
    if (!faltam.length) return
    this.vestindo = true
    try {
      const r = this.perfis(faltam.map((g) => g.login)), tem = r instanceof Map ? r : await r
      for (const g of faltam) {
        const d = tem.get(g.login); g.vestido = this.mundo.agora()
        if (!d) { g.vestido -= 9 * 60e3; continue } // it didn't answer: again in a minute
        const mudou = g.visual && g.visual !== d.visual
        Object.assign(g, { visual: d.visual, sigma: d.sigma, frase: limpo(d.frase, 60) }); if (mudou) this.recolher(g.login)
      }
    } catch (e) { for (const g of faltam) g.vestido = this.mundo.agora() - 9 * 60e3; this.mundo.aoErrar(e) } finally { this.vestindo = false }
    this.arrumar()
  }
  /** Everybody the live has, in the place it's showing: the seated stay, and the empty seats go to who talked last, then to the most Σ. */
  arrumar() {
    if (!this.noAr) return
    const m = this.mundo, esperam = []
    for (const login of [...this.figuras.keys()]) { const g = this.gente.get(login); if (!g || this.real(g) || m.registro.expulso(this.contaDe(g))) this.recolher(login) } // one person, one character
    for (const p of m.membros.values()) if (p.automatico && !this.noLugar(p)) esperam.push({ p, falou: Infinity, sigma: p.sigma ?? 0 })
    for (const g of this.gente.values()) if (g.visual && !this.figuras.has(g.login) && !this.real(g) && !m.registro.expulso(this.contaDe(g))) esperam.push({ g, falou: g.falou, sigma: g.sigma ?? 0 })
    esperam.sort((a, b) => b.falou - a.falou || b.sigma - a.sigma)
    for (const e of esperam) {
      const a = this.vago(e.falou)
      if (a === undefined) { if (e.p && !e.p.semLugar) { e.p.semLugar = true; m.levar(e.p, m.perto(LUGARES[this.lugar], m.salas.centro.regra.cabe), this.lugar) } continue }
      if (e.p) this.sentar(e.p, a); else this.nascer(e.g, a)
    }
    for (const g of this.gente.values()) if (g.diz || g.quer) this.cumprir(g)
  }
  noLugar(p) { return p.assento >= 0 && ASSENTOS[p.assento]?.lugar === this.lugar }
  /** A free seat, or the one of whoever has been quiet the longest, when somebody who talked after them has none. */
  vago(falou) {
    const livre = this.ordem.find((a) => !this.mundo.assentos.has(a)); if (livre !== undefined) return livre
    let g = null; for (const login of this.figuras.keys()) { const o = this.gente.get(login); if (o && (!g || o.falou < g.falou)) g = o }
    if (!g || !(falou > g.falou)) return undefined
    return this.recolher(g.login)
  }
  nascer(g, a) {
    const m = this.mundo, p = { ...m.pessoaNova(MUDO, { conta: this.contaDe(g), nome: g.login, visual: g.visual, sigma: g.sigma }), auto: true, sala: m.salas.centro, assento: a }
    this.figuras.set(g.login, p); m.membros.set(p.i, p); m.assentos.set(a, p); m.por(p, ASSENTOS[a], SENTADO); p.sala.membros.add(p)
    const e = { t: "entrou", p: m.ficha(p) }; for (const o of m.aoRedor(p)) if (m.seVeem(p, o)) { m.conhecer(o, p); o.fila.push(e) }
  }
  /** Their figure leaves. Returns the seat it had. */
  recolher(login) {
    const p = this.figuras.get(login); if (!p) return
    const a = p.assento, m = this.mundo; this.figuras.delete(login); p.foi = true
    m.deixarSala(p); m.membros.delete(p.i); m.recentes.set(p.i, { conta: p.conta, nome: p.nome, sala: p.salaDeAntes, em: m.agora() }) // they can still be blocked or reported for a while
    return a
  }
  sentar(p, a) {
    const m = this.mundo; p.semLugar = false
    m.levar(p, ASSENTOS[a], this.lugar); m.assentos.set(a, p); p.assento = a; m.por(p, ASSENTOS[a], SENTADO)
    p.fila.push({ t: "sentou", i: p.i, a, levado: true, ...m.posicao(p) }); m.contar(p, { t: "sentou", i: p.i, a }, Infinity)
  }
  /** Somebody gets on their feet to make room for whoever came to sit themselves. True when the seat is free now. */
  ceder(a) { const p = this.mundo.assentos.get(a); if (!p?.auto) return false; this.recolher(p.nome); return true }

  // ---------------------------------------------------------------- at the controls or not

  /** Let go of the controls. Returns why not, or nothing. */
  seguir(p) {
    if (!this.noAr) return "live"
    if (p.sala.casa) return "casa"
    if (p.estado === NO_TREM) return "viagem"
    if (p.automatico) return
    p.automatico = true; p.fila.push({ t: "automatico", sim: true }); this.arrumar()
  }
  assumir(p) { if (!p.automatico) return; p.automatico = false; p.semLugar = false; p.fila.push({ t: "automatico", sim: false }) }
  avisarLugar() { for (const o of [...this.mundo.membros.values(), ...this.mundo.fantasmas]) o.fila.push({ t: "live", lugar: this.lugar }) }
  mudarDeLugar() { for (const login of [...this.figuras.keys()]) this.recolher(login); for (const p of this.mundo.membros.values()) p.semLugar = false }
  acabar() {
    if (!this.noAr) return
    this.lugar = null; this.mudarDeLugar(); this.gente.clear(); this.vezes.clear()
    for (const p of this.mundo.membros.values()) this.assumir(p)
    this.avisarLugar()
  }
  faxina() {
    const agora = this.mundo.agora()
    if (this.noAr && agora - this.em > VALE) this.acabar()
    for (const [l, ate] of this.fora) if (ate <= agora) this.fora.delete(l)
    for (const [k, em] of this.vezes) if (agora - em > 60e3) this.vezes.delete(k)
    if (this.noAr) { this.vestir(); this.arrumar() }
  }
}
