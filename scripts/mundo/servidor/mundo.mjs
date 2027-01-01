// The world's rules: who is where, who sees whom, what one may do. It knows nothing of sockets: each person comes with
// a connection that has texto([messages]), binario(buffer), fechar(code) and congestionada().
import { ANDANDO, ANDAR, BYTES_PESSOA, BYTES_TOPO, CORRENDO, CORRER, FRASES, GESTO, GESTOS, HZ, MOTIVOS, NO_TREM, PARADO, SENTADO, escreverCorrecao, escreverPessoa, escreverRetrato, lerMover } from "./protocolo.js"
import { PARADAS, Trens } from "./trens.js"
import { ASSENTOS, LUGARES, LUGARES_DO_TREM, PERTO_DA_ESTACAO, PERTO_DO_ASSENTO, SALAS } from "./lugares.js"
import { Balde } from "./guardas.mjs"
import { Casas, ENTRADA, REGRA, assentos, cabe, limpar } from "./casas.mjs"

const PERTO = 12, MEIO = 30 // metres: people up to PERTO in every snapshot, up to MEIO in every 3rd, the rest in every 10th
const FOLGA = 1.15 // over the speed limit, for clocks that disagree
const FOLEGO = 1.2 // seconds of walking one can have saved up, for moves that arrive late and together
const RECENTE = 5 * 60e3 // how long someone who left can still be blocked or reported
const r2 = (n) => Math.round(n * 100) / 100
const inteiro = (n, ate) => Number.isInteger(n) && n >= 0 && n < ate

export class Mundo {
  constructor({ registro, casas = new Casas(null), moradores = [], maxMembros = 100, maxFantasmas = 40, agora = () => performance.now() }) {
    Object.assign(this, { registro, casas, maxMembros, maxFantasmas, agora })
    this.salas = Object.fromEntries(Object.keys(SALAS).map((id) => [id, { id, regra: SALAS[id], membros: new Set(), fantasmas: new Set(), ditos: 0 }]))
    this.abertas = new Map() // account → the room of a house with somebody in it
    this.membros = new Map() // short id → person
    this.porConta = new Map()
    this.fantasmas = new Set()
    this.assentos = new Map() // seat → person; the train's come after the others'
    this.trens = new Trens()
    this.recentes = new Map() // short id → { conta, nome, sala, em }
    this.retorno = new Map() // account → bucket of entries
    this.moradores = moradores.map((d, m) => ({ ...d, m }))
    this.moradorDe = new Map(this.moradores.map((d) => [d.conta, d]))
    this.tique = 0; this.proximo = 1; this.conta = 0; this.lento = 1
  }

  // ---------------------------------------------------------------- coming and going

  /** `quem` from the identity function, or null for a ghost. Returns the person, or the code to close with. */
  entrar(con, quem, lugar) {
    const agora = this.agora()
    if (!Object.hasOwn(LUGARES, lugar)) lugar = "praca"
    const sala = this.salas[LUGARES[lugar].sala], limites = sala.regra
    if (!quem) {
      if (this.fantasmas.size >= this.maxFantasmas || sala.fantasmas.size >= limites.fantasmas) return 4010
    } else {
      if (this.registro.expulso(quem.conta)) return 4003
      let b = this.retorno.get(quem.conta)
      if (!b) this.retorno.set(quem.conta, (b = new Balde(8, 1 / 5, agora)))
      if (!b.tirar(agora)) return 4008
      const velha = this.porConta.get(quem.conta)
      if (this.membros.size - (velha ? 1 : 0) >= this.maxMembros || sala.membros.size - (velha?.sala === sala ? 1 : 0) >= limites.vagas) return 4010
      if (velha) { this.sair(velha); velha.con.fechar(4005) }
    }
    const p = {
      con, fantasma: !quem, conta: quem?.conta, nome: quem?.nome, visual: quem?.visual, sigma: quem?.sigma ?? null, morador: quem && this.moradorDe.get(quem.conta),
      i: quem ? this.novoId() : 0, n: this.conta++, // n only spreads the work over the ticks
      x: 0, z: 0, giro: 0, estado: PARADO, epoca: 0, versao: 0, fio: new Uint8Array(BYTES_PESSOA), folego: FOLEGO, movido: agora,
      conhecidos: new Map(), // short id → the version I was last sent
      fila: [], sala: null, assento: -1, gestoAte: 0,
      baldes: { mover: new Balde(20, 12, agora), fala: new Balde(3, 0.5, agora), gesto: new Balde(4, 1, agora), ir: new Balde(3, 1 / 3, agora), sentar: new Balde(4, 1, agora), decorar: new Balde(6, 0.5, agora), bloquear: new Balde(6, 0.2, agora), denunciar: new Balde(3, 1 / 60, agora), erros: new Balde(20, 0.2, agora) },
    }
    if (quem) { this.membros.set(p.i, p); this.porConta.set(p.conta, p) } else this.fantasmas.add(p)
    p.fila.push({ t: "bemvindo", i: p.i, nome: p.nome, visual: p.visual, fantasma: p.fantasma, hz: HZ / this.lento, bloqueados: quem ? this.registro.bloqueados(p.conta) : [] })
    this.chegarNaSala(p, sala, lugar)
    this.avisarMorador(p, true)
    return p
  }
  sair(p) {
    if (p.foi) return
    p.foi = true
    this.deixarSala(p)
    if (p.fantasma) { this.fantasmas.delete(p); return }
    this.membros.delete(p.i); this.porConta.delete(p.conta)
    this.recentes.set(p.i, { conta: p.conta, nome: p.nome, sala: p.salaDeAntes, em: this.agora() })
    this.avisarMorador(p, false)
  }
  /** Ids go round all 65,535 before one comes back, so an old one never points at somebody new. */
  novoId() {
    while (this.membros.has(this.proximo) || this.recentes.has(this.proximo)) this.proximo = (this.proximo % 65535) + 1
    const i = this.proximo
    this.proximo = (i % 65535) + 1
    return i
  }

  seVeem(a, b) { return a.fantasma || b.fantasma || !this.registro.separados(a.conta, b.conta) }
  ficha(p) { return { i: p.i, nome: p.nome, visual: p.visual, x: r2(p.x), z: r2(p.z), giro: r2(p.giro), estado: p.estado, ...(p.assento >= 0 && { a: p.assento }), ...(p.morador && { m: p.morador.m }) } }
  fichaMorador(d) { return { m: d.m, nome: d.nome, visual: d.visual, x: d.x, z: d.z, giro: d.giro, online: this.porConta.has(d.conta) } }
  conhecer(p, o) { p.conhecidos.set(o.i, o.versao) }
  *aoRedor(p) { for (const o of p.sala.membros) if (o !== p) yield o; for (const o of p.sala.fantasmas) if (o !== p) yield o }

  /** `ponto`: an exact spot, like one's own doorstep, in place of a place's name. */
  chegarNaSala(p, sala, lugar, ponto = null) {
    p.sala = sala
    this.por(p, ponto ?? this.perto(sala.casa ? ENTRADA : LUGARES[lugar], sala.regra.cabe))
    const vejo = [...sala.membros].filter((o) => this.seVeem(p, o))
    for (const o of vejo) this.conhecer(p, o)
    sala[p.fantasma ? "fantasmas" : "membros"].add(p)
    p.fila.push({
      t: "sala", sala: sala.id, lugar, ...(sala.id === "centro" && { trens: this.trens.lista(this.agora() / 1000) }), ...(sala.casa && { casa: this.fichaCasa(sala, p) }), ...this.posicao(p), pessoas: vejo.map((o) => this.ficha(o)), fantasmas: sala.fantasmas.size,
      moradores: this.moradores.filter((d) => d.sala === sala.id && d.conta !== p.conta && (p.fantasma || !this.registro.separados(p.conta, d.conta))).map((d) => this.fichaMorador(d)),
    })
    if (sala.id === "centro") for (const o of this.membros.values()) if (o !== p && this.estaEmCasa(o) && this.seVeem(p, o)) p.fila.push({ t: "emcasa", i: o.i, sim: true, nome: o.nome })
    if (p.fantasma) return
    const e = { t: "entrou", p: this.ficha(p) }
    for (const o of this.aoRedor(p)) if (this.seVeem(p, o)) { this.conhecer(o, p); o.fila.push(e) }
  }
  deixarSala(p) {
    this.soltarAssento(p)
    const { sala } = p
    sala.membros.delete(p); sala.fantasmas.delete(p); p.conhecidos.clear()
    if (!p.fantasma) for (const o of this.aoRedor(p)) this.esquecer(o, p)
    p.salaDeAntes = sala
    if (sala.casa && !sala.membros.size) this.abertas.delete(sala.casa)
    if (sala.casa && sala.casa === p.conta) this.avisarCasa(p, false)
  }
  esquecer(p, o) { if (p.conhecidos.delete(o.i)) p.fila.push({ t: "saiu", i: o.i }) }
  avisarMorador(p, online) {
    const d = p.morador
    if (d) for (const o of [...this.salas[d.sala].membros, ...this.salas[d.sala].fantasmas]) if (o !== p && this.seVeem(p, o)) o.fila.push({ t: "morador", m: d.m, online })
  }

  // ---------------------------------------------------------------- moving

  posicao(p) { return { x: r2(p.x), z: r2(p.z), giro: r2(p.giro), epoca: p.epoca } }
  /** A spot near a place, so people don't arrive inside each other. */
  perto({ x, z, giro }, cabe) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()), q = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, giro }
    return cabe(q.x, q.z) ? q : { x, z, giro }
  }
  mudou(p) { p.versao++; if (!p.fantasma) escreverPessoa(p.fio, 0, p) }
  /** The server puts someone somewhere: what they had sent before it no longer counts. */
  por(p, { x, z, giro }, estado = PARADO) { Object.assign(p, { x, z, giro, estado, epoca: (p.epoca + 1) & 255, movido: this.agora() }); this.mudou(p) }

  mover(p, dados) {
    const m = lerMover(dados), agora = this.agora()
    if (!m) return p.con.fechar(4007)
    if (!p.baldes.mover.tirar(agora) || m.epoca !== p.epoca || p.assento >= 0) return
    const longe = Math.hypot(m.x - p.x, m.z - p.z)
    p.folego = Math.min(FOLEGO, p.folego + (agora - p.movido) / 1000); p.movido = agora
    const custo = longe / ((m.estado === CORRENDO ? CORRER : ANDAR) * FOLGA)
    if (custo > p.folego || !p.sala.regra.cabe(m.x, m.z)) {
      if (!p.baldes.erros.tirar(agora)) return p.con.fechar(4006)
      this.por(p, p)
      return p.con.binario(escreverCorrecao(p))
    }
    p.folego -= custo
    if (p.estado >= GESTO && m.estado === PARADO && longe < 0.02) m.estado = p.estado // standing still doesn't end a gesture
    if (!longe && m.estado === p.estado && m.giro === p.giro) return
    Object.assign(p, { x: m.x, z: m.z, giro: m.giro, estado: m.estado })
    this.mudou(p)
  }
  soltarAssento(p) { if (p.assento < 0) return; this.assentos.delete(this.chaveDoAssento(p, p.assento)); p.assento = -1; if (p.estado === SENTADO || p.estado === NO_TREM) { p.estado = PARADO; this.mudou(p) } }

  // ---------------------------------------------------------------- houses

  chaveDoAssento(p, a) { return p.sala.casa ? `${p.sala.casa}/${a}` : a }
  fichaCasa(sala, p) { const c = this.casas.de(sala.casa), minha = sala.casa === p.conta; return { dono: sala.dono, minha, planta: c.planta, ...(minha && { aberta: c.aberta }) } }
  /** Into somebody's house. Returns why not, or nothing. */
  entrarEmCasa(p, conta, nome) {
    const minha = conta === p.conta
    if (p.sala.casa === conta) return "ja"
    if (!minha && this.registro.separados(p.conta, conta)) return "pessoa" // as if there were nobody by that name
    if (!minha && !this.casas.de(conta).aberta) return "trancada"
    let sala = this.abertas.get(conta)
    if (!minha && (sala?.membros.size ?? 0) >= REGRA.vagas) return "cheio"
    if (!sala) this.abertas.set(conta, (sala = { id: "casa", casa: conta, dono: nome, regra: REGRA, assentos: assentos(this.casas.de(conta).planta), membros: new Set(), fantasmas: new Set(), ditos: 0 }))
    if (p.sala.id === "centro") p.rua = { x: p.x, z: p.z, giro: p.giro }
    this.deixarSala(p); this.chegarNaSala(p, sala)
    if (minha) this.avisarCasa(p, true)
  }
  estaEmCasa(p) { return Boolean(p.sala?.casa) && p.sala.casa === p.conta && this.casas.de(p.conta).aberta }
  /** The street hears who is at home with the door open: it's how one is found to be visited. */
  avisarCasa(p, sim) { const c = this.salas.centro; for (const o of [...c.membros, ...c.fantasmas]) if (o !== p && this.seVeem(p, o)) o.fila.push({ t: "emcasa", i: p.i, sim: sim && this.estaEmCasa(p), nome: p.nome }) }
  /** Back to where they were on the street before they came in. */
  porNaRua(p) { this.deixarSala(p); this.chegarNaSala(p, this.salas.centro, p.rua ? undefined : "praca", p.rua ?? null) }
  esvaziar(conta) { for (const o of [...(this.abertas.get(conta)?.membros ?? [])]) if (o.conta !== conta) { this.porNaRua(o); o.fila.push({ t: "trancou" }) } }

  // ---------------------------------------------------------------- asking for things

  /** One JSON message. False when it isn't one of ours: the page is old or isn't the page. */
  pedir(p, msg) {
    const faz = typeof msg?.t === "string" && Object.hasOwn(PEDIDOS, msg.t) ? PEDIDOS[msg.t] : null
    if (!faz) return false
    const recusar = (motivo) => p.fila.push({ t: "recusado", de: msg.t, motivo })
    if (p.fantasma && !faz.fantasma) recusar("fantasma")
    else if (!p.baldes[faz.balde].tirar(this.agora())) recusar("calma")
    else { const motivo = faz.fazer(this, p, msg); if (motivo) recusar(motivo) }
    return true
  }
  /** To whoever is near enough to see it. */
  contar(p, evento, raio = MEIO) { for (const o of this.aoRedor(p)) if (o.conhecidos.has(p.i) && Math.hypot(o.x - p.x, o.z - p.z) < raio) o.fila.push(evento) }
  gesticular(p, g) { p.estado = GESTO + g; p.gestoAte = this.agora() + GESTOS[g].dura * 1000; this.mudou(p) }
  /** Only someone I can see, a neighbour on my list, or who was here a moment ago. */
  achar(p, { i, m }) {
    if (m !== undefined) return inteiro(m, this.moradores.length) && this.moradores[m].conta !== p.conta ? this.moradores[m] : null
    if (!inteiro(i, 65536)) return null
    const r = this.recentes.get(i)
    return p.conhecidos.has(i) ? this.membros.get(i) : r && r.sala === p.sala && r.conta !== p.conta && !this.registro.separados(p.conta, r.conta) ? r : null
  }
  /** After a block or its end: what each of the two sees of the other. */
  reverOsDois(a, contaB) {
    const b = this.porConta.get(contaB), juntos = this.registro.separados(a.conta, contaB) === false
    // neither stays in the other's house
    if (!juntos) for (const [p, dono] of [[a, contaB], [b, a.conta]]) if (p && p.sala.casa === dono) this.porNaRua(p)
    const figura = (p, conta) => { const d = this.moradorDe.get(conta); if (p && d && d.sala === p.sala.id) p.fila.push(juntos ? { t: "morador", ...this.fichaMorador(d) } : { t: "morador", m: d.m, fora: true }) }
    figura(a, contaB); figura(b, a.conta)
    for (const [p, o] of [[a, b], [b, a]]) if (p?.sala.id === "centro" && o && o.sala.casa === o.conta) p.fila.push({ t: "emcasa", i: o.i, sim: juntos && this.estaEmCasa(o), nome: o.nome })
    if (b?.sala !== a.sala) return
    for (const [p, o] of [[a, b], [b, a]]) {
      if (!juntos) this.esquecer(p, o)
      else if (!p.conhecidos.has(o.i)) { this.conhecer(p, o); p.fila.push({ t: "entrou", p: this.ficha(o) }) }
    }
  }
  expulsar(conta, horas) {
    this.registro.expulsar(conta, horas)
    const p = this.porConta.get(conta)
    if (p) { this.sair(p); p.con.fechar(4003) }
    return Boolean(p)
  }

  // ---------------------------------------------------------------- ten times a second

  /** To another spot of the same room, at once, whoever sees it told. */
  levar(p, l, lugar) {
    this.soltarAssento(p); this.por(p, l)
    p.fila.push({ t: "chegou", lugar, ...this.posicao(p) })
    if (!p.fantasma) for (const o of this.aoRedor(p)) if (o.conhecidos.has(p.i)) { this.conhecer(o, p); o.fila.push({ t: "viajou", i: p.i, x: r2(p.x), z: r2(p.z), giro: r2(p.giro) }) }
  }
  noTrem(t) { const r = []; for (let a = ASSENTOS.length + t * 8; a < ASSENTOS.length + t * 8 + 8; a++) { const p = this.assentos.get(a); if (p) r.push(p) } return r }
  avisarTrens() { const m = { t: "trens", lista: this.trens.lista(this.agora() / 1000) }; for (const q of ["membros", "fantasmas"]) for (const o of this.salas.centro[q]) o.fila.push(m) }
  passarTrens() {
    const mudou = this.trens.passo(this.agora() / 1000, (t) => this.noTrem(t).length > 0)
    for (const e of mudou) if (e.chegou !== undefined) for (const p of this.noTrem(e.chegou)) this.levar(p, this.perto(LUGARES[PARADAS[e.em]], this.salas.centro.regra.cabe), PARADAS[e.em])
    if (mudou.length) this.avisarTrens()
  }
  passo() {
    this.passarTrens()
    const t = ++this.tique, agora = this.agora()
    for (const p of this.membros.values()) {
      const fim = p.estado >= GESTO ? agora > p.gestoAte : (p.estado === ANDANDO || p.estado === CORRENDO) && agora - p.movido > 1000 // walking, but silent for a second: stopped
      if (fim) { p.estado = PARADO; this.mudou(p) }
    }
    if (t % 50 === 0) this.contarFantasmas()
    for (const p of this.membros.values()) this.mandar(p, t, this.lento)
    for (const p of this.fantasmas) this.mandar(p, t, this.lento * 2) // ghosts get half of what the members do
  }
  mandar(p, t, cada) {
    if (p.fila.length) { const f = p.fila; p.fila = []; p.con.texto(f) }
    if ((t + p.n) % cada || p.con.congestionada()) return
    const k = Math.floor((t + p.n) / cada), vao = []
    for (const o of p.sala.membros) {
      if (p.conhecidos.get(o.i) === o.versao || !p.conhecidos.has(o.i)) continue
      const d = Math.hypot(o.x - p.x, o.z - p.z), vez = d < PERTO ? 1 : d < MEIO ? 3 : 10
      if ((k + o.i) % vez) continue
      vao.push(o.fio); p.conhecidos.set(o.i, o.versao)
    }
    if (!vao.length) return
    const b = Buffer.allocUnsafe(BYTES_TOPO + vao.length * BYTES_PESSOA)
    b.set(escreverRetrato(t & 255, []))
    vao.forEach((fio, j) => b.set(fio, BYTES_TOPO + j * BYTES_PESSOA))
    p.con.binario(b)
  }
  contarFantasmas() {
    for (const s of Object.values(this.salas)) {
      if (s.fantasmas.size === s.ditos) continue
      s.ditos = s.fantasmas.size
      for (const p of [...s.membros, ...s.fantasmas]) p.fila.push({ t: "fantasmas", n: s.ditos })
    }
  }
  /** Every few seconds: forget what no longer matters. */
  faxina() {
    const agora = this.agora()
    for (const [i, r] of this.recentes) if (agora - r.em > RECENTE) this.recentes.delete(i)
    for (const [c, b] of this.retorno) if (b.cheio(agora)) this.retorno.delete(c)
  }
  /** 1 is the full rate, 2 is half. */
  desacelerar(lento) {
    if (lento === this.lento) return
    this.lento = lento
    for (const p of this.todos()) p.fila.push({ t: "ritmo", hz: HZ / lento })
  }
  *todos() { yield* this.membros.values(); yield* this.fantasmas }
}

/** What can be asked. `fazer` returns why not, or nothing. */
const PEDIDOS = {
  // to a place by its name, or to a spot of the same room: beside somebody, out of one's own house
  ir: { balde: "ir", fantasma: true, fazer(w, p, { lugar, x, z, giro = 0 }) {
    const ponto = lugar === undefined // asked for from inside a house, it's the doorstep to leave by
    if (ponto ? ![x, z, giro].every(Number.isFinite) || !(p.sala.casa ? w.salas.centro : p.sala).regra.cabe(x, z) : typeof lugar !== "string" || !Object.hasOwn(LUGARES, lugar)) return "lugar"
    const l = ponto ? { x, z, giro, sala: p.sala.casa ? "centro" : p.sala.id } : LUGARES[lugar], sala = w.salas[l.sala]
    if (sala === p.sala) {
      return w.levar(p, ponto ? l : w.perto(l, sala.regra.cabe), lugar)
    }
    if (sala[p.fantasma ? "fantasmas" : "membros"].size >= sala.regra[p.fantasma ? "fantasmas" : "vagas"]) return "cheio"
    w.deixarSala(p); w.chegarNaSala(p, sala, lugar, ponto ? { x, z, giro } : null)
  } },
  casa: { balde: "ir", fazer: (w, p) => w.entrarEmCasa(p, p.conta, p.nome) },
  /** The house of somebody who's at home, whom I can see, of a neighbour, or of who was here a moment ago. */
  visitar: { balde: "ir", fazer(w, p, msg) { const o = inteiro(msg.i, 65536) && w.membros.get(msg.i), d = o && o !== p && w.estaEmCasa(o) ? o : w.achar(p, msg); return d && !w.registro.separados(p.conta, d.conta) ? w.entrarEmCasa(p, d.conta, d.nome) : "pessoa" } },
  /** Locking it shows everybody else out. */
  porta: { balde: "sentar", fazer(w, p, { aberta }) {
    if (typeof aberta !== "boolean") return "porta"
    w.casas.mudar(p.conta, { aberta }); p.fila.push({ t: "porta", aberta })
    if (!aberta) w.esvaziar(p.conta)
    if (p.sala.casa === p.conta) w.avisarCasa(p, aberta)
  } },
  decorar: { balde: "decorar", fazer(w, p, { planta }) {
    const nova = limpar(planta), sala = w.abertas.get(p.conta)
    if (!nova) return "planta"
    if (!cabe(nova, p.sigma, w.casas.de(p.conta).planta)) return "sigma"
    w.casas.mudar(p.conta, { planta: nova })
    if (!sala) return
    for (const o of sala.membros) if (o.assento >= 0) { w.soltarAssento(o); w.por(o, o); o.fila.push({ t: "levantou", i: o.i, ...w.posicao(o) }); w.contar(o, { t: "levantou", i: o.i }, Infinity) } // the sofa may have moved
    sala.assentos = assentos(nova)
    for (const o of sala.membros) if (o !== p) o.fila.push({ t: "planta", planta: nova })
  } },
  frase: { balde: "fala", fazer(w, p, { f }) {
    if (!inteiro(f, FRASES.length)) return "frase"
    w.contar(p, { t: "frase", i: p.i, f })
    if (FRASES[f].gesto >= 0 && p.assento < 0) w.gesticular(p, FRASES[f].gesto)
  } },
  gesto: { balde: "gesto", fazer(w, p, { g }) {
    if (!inteiro(g, GESTOS.length)) return "gesto"
    if (p.assento >= 0) return "sentado"
    w.gesticular(p, g)
  } },
  sentar: { balde: "sentar", fazer(w, p, { a }) {
    const lista = p.sala.assentos ?? ASSENTOS
    if (!inteiro(a, lista.length) || (!p.sala.casa && ASSENTOS[a].sala !== p.sala.id)) return "assento"
    if (p.assento >= 0) return "sentado"
    if (w.assentos.has(w.chaveDoAssento(p, a))) return "ocupado"
    if (Math.hypot(lista[a].x - p.x, lista[a].z - p.z) > PERTO_DO_ASSENTO) return "longe"
    w.assentos.set(w.chaveDoAssento(p, a), p); p.assento = a
    w.por(p, lista[a], SENTADO)
    p.fila.push({ t: "sentou", i: p.i, a, ...w.posicao(p) })
    w.contar(p, { t: "sentou", i: p.i, a }, Infinity)
  } },
  /** A seat of the train that waits at one's station; for the others one is still at the station until it arrives. */
  embarcar: { balde: "sentar", fazer(w, p, { l }) {
    if (!inteiro(l, LUGARES_DO_TREM) || p.sala.id !== "centro") return "assento"
    if (p.assento >= 0) return "sentado"
    const a = ASSENTOS.length + l
    if (w.assentos.has(a)) return "ocupado"
    const e = LUGARES[PARADAS[w.trens.aberto(l >> 3)]]
    if (!e) return "foi"
    if (Math.hypot(e.x - p.x, e.z - p.z) >= PERTO_DA_ESTACAO) return "longe"
    w.assentos.set(a, p); p.assento = a
    w.por(p, p, NO_TREM)
    p.fila.push({ t: "sentou", i: p.i, a, ...w.posicao(p) })
    w.contar(p, { t: "sentou", i: p.i, a }, Infinity)
  } },
  /** Whoever is aboard picks where it goes. */
  partir: { balde: "sentar", fazer(w, p, { para }) {
    const t = (p.assento - ASSENTOS.length) >> 3
    if (p.sala.id !== "centro" || t < 0) return "em_pe"
    const nao = w.trens.partir(t, para, w.agora() / 1000); if (nao) return nao
    w.avisarTrens()
  } },
  levantar: { balde: "sentar", fazer(w, p) {
    if (p.assento < 0) return "em_pe"
    if (p.estado === NO_TREM && w.trens.aberto((p.assento - ASSENTOS.length) >> 3) === null) return "viagem"
    w.soltarAssento(p); w.por(p, p)
    p.fila.push({ t: "levantou", i: p.i, ...w.posicao(p) })
    w.contar(p, { t: "levantou", i: p.i }, Infinity)
  } },
  bloquear: { balde: "bloquear", fazer(w, p, msg) {
    const alvo = w.achar(p, msg)
    if (!alvo) return "pessoa"
    const item = w.registro.bloquear(p.conta, alvo.conta, alvo.nome)
    if (!item) return "cheio"
    p.fila.push({ t: "bloqueado", ...item })
    w.reverOsDois(p, alvo.conta)
  } },
  desbloquear: { balde: "bloquear", fazer(w, p, { b }) {
    const conta = w.registro.desbloquear(p.conta, b)
    if (!conta) return "pessoa"
    p.fila.push({ t: "desbloqueado", b })
    w.reverOsDois(p, conta)
  } },
  denunciar: { balde: "denunciar", fazer(w, p, msg) {
    const alvo = w.achar(p, msg)
    if (!alvo) return "pessoa"
    if (!inteiro(msg.motivo, MOTIVOS.length)) return "motivo"
    if (!w.registro.denunciar({ de: p.conta, alvo: alvo.conta, motivo: MOTIVOS[msg.motivo], sala: p.sala.id, x: r2(p.x), z: r2(p.z) })) return "cheio"
    p.fila.push({ t: "denunciado" })
  } },
}
