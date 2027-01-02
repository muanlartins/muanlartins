// The world's rules: who is where, who sees whom, what one may do. It knows nothing of sockets: each person comes with
// a connection that has texto([messages]), binario(buffer), fechar(code) and congestionada().
import { ANDANDO, ANDAR, BYTES_PESSOA, BYTES_TOPO, CORRENDO, CORRER, FRASES, GESTO, GESTOS, HZ, MEIO, MOTIVOS, NO_TREM, PARADO, RITMO, SENTADO, escreverCorrecao, escreverPessoa, escreverRetrato, lerMover } from "./protocolo.js"
import { PARADAS, Trens } from "./trens.js"
import { ASSENTOS, LUGARES, ILHAS, LUGARES_DO_TREM, PERTO_DA_ESTACAO, PERTO_DO_ASSENTO, SALAS, lugarEm } from "./lugares.js"
import { Balde } from "./guardas.mjs"
import { Casas, ENTRADA, REGRA, assentos, cabe, limpar } from "./casas.mjs"
import { Contas } from "./contas.mjs"
import { bichoVale } from "./bichos.js"
import { VALE, sessaoPublica } from "./cinema.js"
import { Torcida } from "./torcida.mjs"

const PERTO = 12 // metres: people up to PERTO in every snapshot, up to MEIO in every 2nd, the rest in every 5th
const CADA = HZ / RITMO // ticks between two snapshots
/** The most people in one snapshot. Past it the nearest and the longest waiting go first, so a crowd costs each one the same. */
export const TETO = 24
const VOLTA = 10 * 60e3 // gone for less than this, one comes back to where one was; for longer, one wakes up at home
export const DIAMANTE = 2000 // Σ: who may live on the high island
const FOLGA = 1.15 // over the speed limit, for clocks that disagree
const FOLEGO = 1.2 // seconds of walking one can have saved up, for moves that arrive late and together
const RECENTE = 5 * 60e3 // how long someone who left can still be blocked or reported
const r2 = (n) => Math.round(n * 100) / 100
const PRA_SEMPRE = 24 * 3650
const inteiro = (n, ate) => Number.isInteger(n) && n >= 0 && n < ate

export class Mundo {
  constructor({ registro, contas = new Contas(null), moradores = [], data = Date.now, aoDenunciar = () => {}, aoErrar = () => {}, perfis, dono = null, maxMembros = 100, maxFantasmas = 40, agora = () => performance.now() }) {
    Object.assign(this, { registro, contas, casas: new Casas(contas), maxMembros, maxFantasmas, agora, data, aoDenunciar, aoErrar })
    this.salas = Object.fromEntries(Object.keys(SALAS).map((id) => [id, { id, regra: SALAS[id], membros: new Set(), fantasmas: new Set(), ditos: 0 }]))
    this.abertas = new Map() // account → the room of a house with somebody in it
    this.membros = new Map() // short id → person
    this.porConta = new Map()
    this.contaDoDono = dono // the channel's: nobody can block whoever looks after the world
    this.denuncias = new Map() // account → bucket of reports: by account, or coming back would refill it
    this.fantasmas = new Set()
    this.assentos = new Map() // seat → person; the train's come after the others'
    this.trens = new Trens()
    this.recentes = new Map() // short id → { conta, nome, sala, em }
    this.retorno = new Map() // account → bucket of entries
    this.moradores = moradores.map((d, m) => ({ ...d, m }))
    this.moradorDe = new Map(this.moradores.map((d) => [d.conta, d]))
    this.torcida = new Torcida(this, { perfis }) // the live's crowd: people with nobody at the controls
    this.tique = 0; this.proximo = 1; this.conta = 0; this.lento = 1
  }

  // ---------------------------------------------------------------- coming and going

  /** `quem` from the identity function, or null for a ghost. Returns the person, or the code to close with. */
  entrar(con, quem, lugar, porque) {
    const agora = this.agora(), pediu = typeof lugar === "string" && Object.hasOwn(LUGARES, lugar)
    if (!pediu) lugar = "praca"
    let sala = this.salas[LUGARES[lugar].sala], limites = sala.regra
    if (!quem) {
      if (this.fantasmas.size >= this.maxFantasmas || sala.fantasmas.size >= limites.fantasmas) return 4010
    } else {
      if (this.registro.expulso(quem.conta)) return 4003
      let b = this.retorno.get(quem.conta)
      if (!b) this.retorno.set(quem.conta, (b = new Balde(8, 1 / 5, agora)))
      if (!b.tirar(agora)) return 4008
      const velha = this.porConta.get(quem.conta)
      if (this.quantos() - (velha ? 1 : 0) >= this.maxMembros || this.quantos(sala) - (velha?.sala === sala ? 1 : 0) >= limites.vagas) return 4010
      if (velha) { this.sair(velha); velha.con.fechar(4005) }
    }
    const conta = quem && this.contas.de(quem.conta), novo = Boolean(quem && !conta.primeira), onde = quem && !pediu && !novo ? this.ondeVolta(conta) : null
    if (quem) this.contas.mudar(quem.conta, { nome: quem.nome, primeira: conta.primeira ?? this.data(), ultima: this.data() })
    const p = this.pessoaNova(con, quem, conta)
    // the one the live had sitting there is theirs: the same body, in the same seat
    const corpo = quem ? this.torcida.recolher(quem.nome) : undefined
    if (p.dono) this.contaDoDono = p.conta
    if (quem) { this.membros.set(p.i, p); this.porConta.set(p.conta, p) } else this.fantasmas.add(p)
    p.fila.push({ t: "bemvindo", i: p.i, nome: p.nome, visual: p.visual, fantasma: p.fantasma, hz: RITMO / this.lento, bloqueados: quem ? this.registro.bloqueados(p.conta) : [], ...(this.torcida.noAr && { live: this.torcida.lugar }), ...(porque && { porque }), ...(quem && { sigma: p.sigma, bicho: p.bicho, mora: conta.mora ?? "vizinhanca", novo, dono: p.dono }) })
    try {
      if (onde?.casa) { p.rua = LUGARES.casa; this.chegarNaSala(p, this.abrirCasa(p.conta, p.nome), undefined, onde.cama ? null : onde, onde.cama); this.avisarCasa(p, true) }
      else if (corpo !== undefined && !pediu && !novo) this.chegarNaSala(p, this.salas.centro, undefined, null, false, corpo)
      else this.chegarNaSala(p, sala, lugar, onde)
    } catch (e) { this.arrancar(p); throw e } // nobody stays half in
    this.avisarMorador(p, true)
    return p
  }
  /** How many came in by themselves, in the world or in a room: the live's crowd takes nobody's place. */
  quantos(sala) { let n = 0; for (const p of sala ? sala.membros : this.membros.values()) if (!p.auto) n++; return n }
  pessoaNova(con, quem, conta = null) {
    const agora = this.agora()
    return {
      con, dono: quem?.dono === true, bicho: conta?.bicho ?? "", fantasma: !quem, conta: quem?.conta, nome: quem?.nome, visual: quem?.visual, sigma: quem?.sigma ?? null, morador: quem && conta && this.moradorDe.get(quem.conta),
      i: quem ? this.novoId() : 0, n: this.conta++, // n only spreads the work over the ticks
      x: 0, z: 0, giro: 0, estado: PARADO, epoca: 0, versao: 0, fio: new Uint8Array(BYTES_PESSOA), folego: FOLEGO, movido: agora,
      conhecidos: new Map(), // short id → { v: the version I was last sent, atraso: snapshots it was left out of }
      viu: new Map(), // short id → when they went out of my sight: they can still be reported
      fila: [], sala: null, assento: -1, gestoAte: 0,
      baldes: { mover: new Balde(20, 12, agora), fala: new Balde(3, 0.5, agora), gesto: new Balde(4, 1, agora), ir: new Balde(3, 1 / 3, agora), sentar: new Balde(4, 1, agora), decorar: new Balde(6, 0.5, agora), bloquear: new Balde(6, 0.2, agora), porta: new Balde(4, 0.1, agora), calma: new Balde(30, 0.5, agora), erros: new Balde(20, 0.2, agora) },
    }
  }
  /** Out of every list, whatever state they are in. */
  arrancar(p) {
    p.foi = true; this.membros.delete(p.i); this.fantasmas.delete(p); if (this.porConta.get(p.conta) === p) this.porConta.delete(p.conta)
    for (const [a, o] of this.assentos) if (o === p) this.assentos.delete(a)
    for (const s of [...Object.values(this.salas), ...this.abertas.values()]) if (s.membros.delete(p) || s.fantasmas.delete(p)) for (const o of [...s.membros, ...s.fantasmas]) this.esquecer(o, p)
  }
  /** Something for each of these people: one that fails goes out alone, and the others never notice. */
  cada(gente, faz) { for (const p of [...gente]) if (!p.foi) try { faz(p) } catch (e) { this.aoErrar(e); this.arrancar(p); p.con.fechar(1011) } }
  sair(p) {
    if (p.foi) return
    p.foi = true
    if (!p.fantasma && !p.apagada) { this.guardarOnde(p); this.contas.mudar(p.conta, { ultima: this.data() }) }
    this.deixarSala(p)
    if (p.fantasma) { this.fantasmas.delete(p); return }
    this.membros.delete(p.i); this.porConta.delete(p.conta)
    this.recentes.set(p.i, { conta: p.conta, nome: p.nome, dono: p.dono, sala: p.salaDeAntes, em: this.agora() })
    this.avisarMorador(p, false)
    this.torcida.arrumar() // still in the chat: their character goes on without them
  }
  /** Where someone who was here before comes in: the same spot if they just left, their own bed if it's been a while. */
  ondeVolta({ onde }) {
    if (!onde) return null
    const faz = this.data() - onde.em
    if (!(faz >= 0 && faz < VOLTA)) return { casa: true, cama: true }
    if (![onde.x, onde.z, onde.giro].every(Number.isFinite)) return null
    return (onde.casa ? REGRA : this.salas.centro.regra).cabe(onde.x, onde.z) ? onde : null // the islands may have changed since
  }
  guardarOnde(p) {
    const minha = p.sala.casa === p.conta, o = p.sala.casa && !minha ? (p.rua ?? LUGARES.casa) : p
    this.contas.mudar(p.conta, { onde: { ...(minha && { casa: true }), x: r2(o.x), z: r2(o.z), giro: r2(o.giro), em: this.data() } })
  }
  /** Everything there is to keep, on disk. */
  salvar() { this.cada(this.membros.values(), (p) => p.auto || this.guardarOnde(p)); this.contas.salvar() }
  /** Ids go round all 65,535 before one comes back, so an old one never points at somebody new. */
  novoId() {
    while (this.membros.has(this.proximo) || this.recentes.has(this.proximo)) this.proximo = (this.proximo % 65535) + 1
    const i = this.proximo
    this.proximo = (i % 65535) + 1
    return i
  }

  seVeem(a, b) { return a.fantasma || b.fantasma || !this.registro.separados(a.conta, b.conta) }
  ficha(p) { return { i: p.i, nome: p.nome, visual: p.visual, x: r2(p.x), z: r2(p.z), giro: r2(p.giro), estado: p.estado, s: p.sigma ?? 0, ...(p.bicho && { b: p.bicho }), ...(p.assento >= 0 && { a: p.assento }), ...(p.morador && { m: p.morador.m }) } }
  fichaMorador(d) { return { m: d.m, nome: d.nome, visual: d.visual, x: d.x, z: d.z, giro: d.giro, online: this.porConta.has(d.conta) } }
  conhecer(p, o) { p.conhecidos.set(o.i, { v: o.versao, atraso: 0 }) }
  *aoRedor(p) { for (const o of p.sala.membros) if (o !== p && !o.auto) yield o; for (const o of p.sala.fantasmas) if (o !== p) yield o }

  /** `ponto`: an exact spot, like one's own doorstep, in place of a place's name. */
  chegarNaSala(p, sala, lugar, ponto = null, cama = false, assento = -1) {
    p.sala = sala
    const a = cama ? sala.assentos.findIndex((b) => b.deita) : assento
    if (a >= 0 && !this.assentos.has(this.chaveDoAssento(p, a))) { this.assentos.set(this.chaveDoAssento(p, a), p); p.assento = a; this.por(p, (sala.assentos ?? ASSENTOS)[a], SENTADO) }
    else this.por(p, ponto ?? this.perto(sala.casa ? ENTRADA : LUGARES[lugar], sala.regra.cabe))
    const vejo = [...sala.membros].filter((o) => this.seVeem(p, o))
    for (const o of vejo) this.conhecer(p, o)
    sala[p.fantasma ? "fantasmas" : "membros"].add(p)
    p.fila.push({
      t: "sala", sala: sala.id, lugar, ...(sala.id === "centro" && { trens: this.trens.lista(this.agora() / 1000), ...(this.cinema && { cinema: this.cinema }) }), ...(sala.casa && { casa: this.fichaCasa(sala, p) }), ...this.posicao(p), ...(p.assento >= 0 && { a: p.assento }), pessoas: vejo.map((o) => this.ficha(o)), fantasmas: sala.fantasmas.size,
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
    sala.membros.delete(p); sala.fantasmas.delete(p); for (const i of p.conhecidos.keys()) p.viu.set(i, this.agora()); p.conhecidos.clear()
    if (!p.fantasma) for (const o of this.aoRedor(p)) this.esquecer(o, p)
    p.salaDeAntes = sala
    if (sala.casa && !sala.membros.size) this.abertas.delete(sala.casa)
    if (sala.casa && sala.casa === p.conta) this.avisarCasa(p, false)
  }
  esquecer(p, o) { if (p.conhecidos.delete(o.i)) { p.viu.set(o.i, this.agora()); p.fila.push({ t: "saiu", i: o.i }) } }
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
    this.torcida.assumir(p)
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
  abrirCasa(conta, nome) {
    let sala = this.abertas.get(conta)
    if (!sala) this.abertas.set(conta, (sala = { id: "casa", casa: conta, dono: nome, regra: REGRA, assentos: assentos(this.casas.de(conta).planta), membros: new Set(), fantasmas: new Set(), ditos: 0 }))
    return sala
  }
  /** Into somebody's house. Returns why not, or nothing. */
  entrarEmCasa(p, conta, nome) {
    const minha = conta === p.conta
    if (p.sala.casa === conta) return "ja"
    if (!minha && this.registro.separados(p.conta, conta)) return "pessoa" // as if there were nobody by that name
    if (!minha && !this.casas.de(conta).aberta) return "trancada"
    if (!minha && (this.abertas.get(conta)?.membros.size ?? 0) >= REGRA.vagas) return "cheio"
    const sala = this.abrirCasa(conta, nome)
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
    const recusar = (motivo) => { if (!p.baldes.calma.tirar(this.agora())) p.con.fechar(4008); else p.fila.push({ t: "recusado", de: msg.t, motivo }) } // our page never insists like this
    if (p.fantasma && !faz.fantasma) recusar("fantasma")
    else if (!p.baldes[faz.balde].tirar(this.agora())) recusar("calma")
    else { if (faz.assume) this.torcida.assumir(p); const motivo = faz.fazer(this, p, msg); if (motivo) recusar(motivo) }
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
  /** Whoever I can see or saw in the last minutes, blocks or not: blocking someone mustn't keep them from reporting it. */
  acharQuemVi(p, { i, m }) {
    const r = m === undefined && inteiro(i, 65536) && (this.membros.get(i) ?? this.recentes.get(i))
    return r && r !== p && r.conta !== p.conta && this.agora() - (p.viu.get(i) ?? -Infinity) < RECENTE ? r : this.achar(p, { i, m })
  }
  /** After a block or its end: what each of the two sees of the other. */
  reverOsDois(a, contaB) {
    const b = this.porConta.get(contaB) ?? [...this.torcida.figuras.values()].find((o) => o.conta === contaB), juntos = this.registro.separados(a.conta, contaB) === false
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
    for (const o of [...this.torcida.figuras.values()]) if (o.conta === conta) this.torcida.recolher(o.nome)
    try { this.registro.salvar() } catch (e) { this.aoErrar(e) } // they're out already, and the clock tries the disk again
    return Boolean(p)
  }

  // ---------------------------------------------------------------- ten times a second

  /** To another spot of the same room, at once, whoever sees it told. */
  levar(p, l, lugar) {
    this.soltarAssento(p); this.por(p, l)
    p.fila.push({ t: "chegou", lugar, ...this.posicao(p) })
    if (!p.fantasma) for (const o of this.aoRedor(p)) if (o.conhecidos.has(p.i)) { this.conhecer(o, p); o.fila.push({ t: "viajou", i: p.i, x: r2(p.x), z: r2(p.z), giro: r2(p.giro) }) }
  }
  /** What the live says is on at the cinema, told to everybody when it changes. False when it isn't a session. */
  passarNoCinema(d) {
    const s = d === null ? null : sessaoPublica(d)
    if (d !== null && !s) return false
    this.cinemaEm = this.agora()
    if (JSON.stringify(s) === JSON.stringify(this.cinema ?? null)) return true
    this.cinema = s
    for (const q of ["membros", "fantasmas"]) for (const o of this.salas.centro[q]) o.fila.push({ t: "cinema", sessao: s })
    return true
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
    this.cada(this.membros.values(), (p) => this.mandar(p, t, this.lento * CADA))
    this.cada(this.fantasmas, (p) => this.mandar(p, t, this.lento * CADA * 2)) // ghosts get half of what the members do
  }
  mandar(p, t, cada) {
    if (p.auto) { p.fila.length = 0; return }
    if (p.fila.length) { const f = p.fila; p.fila = []; p.con.texto(f) }
    if ((t + p.n) % cada || p.con.congestionada()) return
    // the far ones all go in the same snapshot: a packet's envelope weighs as much as nine people
    const k = Math.floor((t + p.n) / cada); let vao = []
    for (const o of p.sala.membros) {
      const c = p.conhecidos.get(o.i)
      if (!c || c.v === o.versao) continue
      const d = Math.hypot(o.x - p.x, o.z - p.z)
      if (!c.atraso && k % (d < PERTO ? 1 : d < MEIO ? 2 : 5)) continue
      vao.push({ fio: o.fio, c, versao: o.versao, peso: (c.atraso + 1) / (d + 3) })
    }
    if (!vao.length) return
    if (vao.length > TETO) { vao.sort((a, b) => b.peso - a.peso); for (const o of vao.slice(TETO)) o.c.atraso++; vao = vao.slice(0, TETO) }
    for (const o of vao) { o.c.v = o.versao; o.c.atraso = 0 }
    const b = Buffer.allocUnsafe(BYTES_TOPO + vao.length * BYTES_PESSOA)
    b.set(escreverRetrato(t & 255, []))
    vao.forEach((o, j) => b.set(o.fio, BYTES_TOPO + j * BYTES_PESSOA))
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
    if (this.cinema && agora - this.cinemaEm > VALE) this.passarNoCinema(null) // the live went quiet
    this.torcida.faxina()
    for (const [i, r] of this.recentes) if (agora - r.em > RECENTE) this.recentes.delete(i)
    for (const m of [this.retorno, this.denuncias]) for (const [c, b] of m) if (b.cheio(agora)) m.delete(c)
    for (const p of this.todos()) for (const [i, em] of p.viu) if (agora - em > RECENTE) p.viu.delete(i)
    this.contas.faxina((conta) => this.porConta.has(conta) || this.abertas.has(conta))
  }
  /** 1 is the full rate, 2 is half. */
  desacelerar(lento) {
    if (lento === this.lento) return
    this.lento = lento
    for (const p of this.todos()) p.fila.push({ t: "ritmo", hz: RITMO / lento })
  }
  *todos() { yield* this.membros.values(); yield* this.fantasmas }
}

/** What can be asked. `fazer` returns why not, or nothing. */
const PEDIDOS = {
  // to a place by its name, or to a spot of the same room: beside somebody, out of one's own house
  ir: { balde: "ir", fantasma: true, assume: true, fazer(w, p, { lugar, x, z, giro = 0 }) {
    const ponto = lugar === undefined // asked for from inside a house, it's the doorstep to leave by
    if (ponto ? ![x, z, giro].every(Number.isFinite) || !(p.sala.casa ? w.salas.centro : p.sala).regra.cabe(x, z) : typeof lugar !== "string" || !Object.hasOwn(LUGARES, lugar)) return "lugar"
    giro %= Math.PI * 2
    const l = ponto ? { x, z, giro, sala: p.sala.casa ? "centro" : p.sala.id } : LUGARES[lugar], sala = w.salas[l.sala]
    if (sala === p.sala) {
      return w.levar(p, ponto ? l : w.perto(l, sala.regra.cabe), lugar)
    }
    if ((p.fantasma ? sala.fantasmas.size : w.quantos(sala)) >= sala.regra[p.fantasma ? "fantasmas" : "vagas"]) return "cheio"
    w.deixarSala(p); w.chegarNaSala(p, sala, lugar, ponto ? { x, z, giro } : null)
  } },
  casa: { balde: "ir", assume: true, fazer: (w, p) => w.entrarEmCasa(p, p.conta, p.nome) },
  /** The house of somebody who's at home, whom I can see, of a neighbour, or of who was here a moment ago. */
  visitar: { balde: "ir", assume: true, fazer(w, p, msg) { const o = inteiro(msg.i, 65536) && w.membros.get(msg.i), d = o && o !== p && w.estaEmCasa(o) ? o : w.achar(p, msg); return d && !w.registro.separados(p.conta, d.conta) ? w.entrarEmCasa(p, d.conta, d.nome) : "pessoa" } },
  /** Locking it shows everybody else out. */
  porta: { balde: "porta", fazer(w, p, { aberta }) {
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
  sentar: { balde: "sentar", assume: true, fazer(w, p, { a }) {
    const lista = p.sala.assentos ?? ASSENTOS
    if (!inteiro(a, lista.length) || (!p.sala.casa && ASSENTOS[a].sala !== p.sala.id)) return "assento"
    if (p.assento >= 0) return "sentado"
    if (Math.hypot(lista[a].x - p.x, lista[a].z - p.z) > PERTO_DO_ASSENTO) return "longe"
    if (w.assentos.has(w.chaveDoAssento(p, a)) && (p.sala.casa || !w.torcida.ceder(a))) return "ocupado" // the live's crowd makes room
    w.assentos.set(w.chaveDoAssento(p, a), p); p.assento = a
    w.por(p, lista[a], SENTADO)
    p.fila.push({ t: "sentou", i: p.i, a, ...w.posicao(p) })
    w.contar(p, { t: "sentou", i: p.i, a }, Infinity)
  } },
  /** A seat of the train that waits at one's station; for the others one is still at the station until it arrives. */
  embarcar: { balde: "sentar", assume: true, fazer(w, p, { l }) {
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
  /** Let go of the controls and go where the live goes, or take them back. */
  automatico: { balde: "sentar", fazer(w, p, { sim }) { if (sim === true) return w.torcida.seguir(p); w.torcida.assumir(p) } },
  /** Whoever is aboard picks where it goes. */
  partir: { balde: "sentar", fazer(w, p, { para }) {
    const t = (p.assento - ASSENTOS.length) >> 3
    if (p.sala.id !== "centro" || t < 0) return "em_pe"
    const nao = w.trens.partir(t, para, w.agora() / 1000); if (nao) return nao
    w.avisarTrens()
  } },
  levantar: { balde: "sentar", assume: true, fazer(w, p) {
    if (p.assento < 0) return "em_pe"
    if (p.estado === NO_TREM && w.trens.aberto((p.assento - ASSENTOS.length) >> 3) === null) return "viagem"
    w.soltarAssento(p); w.por(p, p)
    p.fila.push({ t: "levantou", i: p.i, ...w.posicao(p) })
    w.contar(p, { t: "levantou", i: p.i }, Infinity)
  } },
  bloquear: { balde: "bloquear", fazer(w, p, msg) {
    const alvo = w.achar(p, msg)
    if (!alvo) return "pessoa"
    if (alvo.dono || alvo.conta === w.contaDoDono) return "dono"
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
  denunciar: { balde: "bloquear", fazer(w, p, msg) {
    const alvo = w.acharQuemVi(p, msg)
    if (!alvo) return "pessoa"
    if (!inteiro(msg.motivo, MOTIVOS.length)) return "motivo"
    const d = { de: p.conta, deNome: p.nome, alvo: alvo.conta, alvoNome: alvo.nome, motivo: MOTIVOS[msg.motivo], sala: p.sala.id, onde: p.sala.casa ? `Casa de ${p.sala.dono}` : ILHAS[lugarEm(p.x, p.z)]?.nome ?? "Nas ilhas", x: r2(p.x), z: r2(p.z) }
    if (!w.denuncias.has(p.conta)) w.denuncias.set(p.conta, new Balde(3, 1 / 60, w.agora()))
    if (!w.denuncias.get(p.conta).tirar(w.agora())) return "calma"
    if (!w.registro.denunciar(d)) return "repetida"
    p.fila.push({ t: "denunciado" })
    w.aoDenunciar({ ...d, vezes: w.registro.contra.get(alvo.conta) })
  } },
  /** The channel's owner, and nobody else, sends someone out. Without `horas`, for good. */
  expulsar: { balde: "sentar", fazer(w, p, msg) {
    if (!p.dono) return "dono"
    const alvo = w.acharQuemVi(p, msg), horas = msg.horas === undefined ? PRA_SEMPRE : msg.horas
    if (!alvo) return "pessoa"
    if (!(horas > 0 && horas <= PRA_SEMPRE)) return "horas"
    w.expulsar(alvo.conta, horas); p.fila.push({ t: "expulso", nome: alvo.nome })
  } },
  bicho: { balde: "sentar", fazer(w, p, { bicho }) {
    if (!bichoVale(bicho)) return "bicho"
    if (bicho === p.bicho) return
    p.bicho = bicho; w.contas.mudar(p.conta, { bicho }); w.contar(p, { t: "bicho", i: p.i, b: bicho }, Infinity)
  } },
  /** The island where one's house is. Who once got to the high one may always go back there. */
  morar: { balde: "sentar", fazer(w, p, { ilha }) {
    const c = w.contas.de(p.conta)
    if (ilha !== "vizinhanca" && ilha !== "mirante") return "ilha"
    if (ilha === "mirante" && !c.mirante && !((p.sigma ?? 0) >= DIAMANTE)) return "sigma"
    w.contas.mudar(p.conta, { mora: ilha, ...(ilha === "mirante" && { mirante: true }) }); p.fila.push({ t: "mora", ilha })
  } },
  /** Everything of theirs in the world, gone. They say their own name, so a stray click never does it. */
  apagar: { balde: "sentar", fazer(w, p, { nome }) {
    if (nome !== p.nome) return "nome"
    p.apagada = true; w.esvaziar(p.conta); w.registro.esquecer(p.conta); w.sair(p); w.contas.apagar(p.conta); p.con.fechar(4012)
  } },
}
