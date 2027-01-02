// The room where the live's games are played: who's connected, what each message does and who hears about it. It knows
// neither AWS nor sockets: index.mjs (Lambda) and local/servidor.mjs (a laptop) give it the same small set of tools:
//
// - loja: ler() → { jogo, versao } ; gravar(jogo, versaoLida) → false when someone wrote first;
//         lerLobby() ; gravarLobby(l): the vote for the next game (lobby.mjs), written only for the screen
//         conexoes() → [{ id, papel: "palco" | "jogador", login, celular?, quer?, voto? }] ; conectar(c) ; desconectar(id)
//         anonimos() → [{ aparelho, nome, login, tirado? }] ; salvarAnonimo(a)
//         tracos(jogo, rodada) → a drawing's batches in order ; salvarTraco(jogo, rodada, lote)
//         conjuntos() → the quiz's sets ; salvarConjunto(c) ; apagarConjunto(id)
// - enviar(id, mensagem) → false when that connection is gone
// - usuario(token) → { login } or null ; chave(texto) → whether it's the stream's key
//
// Messages in: { t: "entrar", token, celular? } a phone (`celular`: played by touch, which gets more time) · { t: "entrar", nome, aparelho } one without Twitch, `aparelho` a secret it made · { t: "palco", chave } the live's screen · { t: "resposta", jogo, rodada,
// valor | tempo | antes | pronto | caminho, n | desiste } a phone's · { t: "quero", sim, ha? } a phone asking to be called (`ha`: ms since it first asked, after a reconnection) · { t: "acao", acao: "abrir" | "comecar" | "sinal" | "fechar" | "mostrar" |
// "encerrar", id?, rodada?, … } the screen's · { t: "ping", eu? } (answered with the room's clock: public/stream/jogos/acerto.js). The owner's phone or desk also: { t: "conjuntos" } ·
// { t: "salvar", conjunto } · { t: "apagar", id }, the quiz's editor (/jogar/quiz).
// The screen's also: { t: "vincular", de, para } makes someone without Twitch play as the login `para` ("" undoes it), kept
// by their device; { t: "tirar", de } puts anyone out of the room, and that device (or that login) doesn't come back for a
// day unless { t: "perdoar", de }; { t: "jogador", jogo, faz: "por" | "tirar" | "vida" | "pular" | "trocar", login, para? }
// changes who is in the game on now (motor.mjs, `mexer`); { t: "baixar", login } lowers a raised hand.
// While a game's on, straight from one to everyone, never in the game's own state: { t: "digita", jogo, rodada, texto }
// what whoever holds the bomb has typed so far · { t: "traco", jogo, rodada, lote: { i, … } } a batch of the artist's strokes
// (public/stream/jogos/desenho/tracos.js has its shape), kept in the table for who arrives or comes back · { t: "passo", jogo,
// rodada, anda } a finger down or up in Último de Pé, only to the screen, which walks their character (on the biscuit, with
// `onde` along the shape the needle is and how much is cut, `corte`). { t: "assisto", sim } only watching, or here to play.
// { t: "voto", jogo, vez } a phone's vote for the next game · { t: "votacao", faz: "tira" | "poe" | "quiz" | "fechar" | "abrir" | "apurar", jogo?, conjunto? } the screen's, over it (lobby.mjs).
// In the Pista da maldade: { t: "corre", jogo, rodada, lote, onde? } what the runner pressed since the last one, for the screen
// to play the same run, and now and then where they are, for the phones · { t: "tomate", jogo, rodada, x } thrown by a viewer.
// The screen's in STOP: { t: "julgar", jogo, cat, chave, sim | esconder } (stop.mjs).
// Messages out: { t: "voce", login } · { t: "jogo", jogo, aberta } · { t: "presentes", gente, querem, anonimos: [{ nome, login }] } to the screen · { t: "sala", gente, querem } to the phones (`querem`: who asked to play, the first to ask first) · { t: "tirados", lista } who is out for the day, to the screen · { t: "vinculo", de, para, erro? } to the screen ·
// { t: "passo", login, anda } · { t: "corre", lote } to the screen · { t: "onde", onde } to the phones · { t: "tomate", login, x } to the runner ·
// { t: "lobby", vez, opcoes, falta, … } the vote: who voted what to the screen, the count to the phones ·
// { t: "digita", login, texto, erro? } (`erro`: the word didn't count) · { t: "traco", rodada, lote } ·
// { t: "tracos", rodada, lotes } the whole drawing, to who arrives · { t: "palpite", login, texto, perto? } a wrong guess
// (`perto`: one letter away; then without its text) · { t: "conjuntos", lista } whole to the owner, only their names to the screen · { t: "temas", lista } the drawing's themes, to the screen · { t: "erro", codigo } · { t: "pong" }.

import { artistaDe, julgar, PALPITE_MAX } from "./desenho.mjs"
import { TEMAS } from "./desenho-palavras.mjs"
import { filtrar } from "./filtro.mjs"
import * as Lobby from "./lobby.mjs"
import * as Motor from "./motor.mjs"
import { limparConjunto } from "./quiz.mjs"

const TENTATIVAS = 40
const ANONIMOS_MAX = 80 // at once: a name costs nothing to make up
const FILA_MAX = 3 * 3600_000
const TRACO_MAX = 6000 // of a batch, in characters
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

export function criarSala({ loja, enviar, usuario, chave, dono = "muanlartins", agora = Date.now, sorte = Math.random }) {
  /** Applies `muda` to the latest game, again if someone else wrote meanwhile (a crowd voting at once). */
  async function mudar(muda) {
    for (let i = 0; i < TENTATIVAS; i++) {
      const { jogo, versao } = await loja.ler()
      const novo = muda(jogo)
      if (await loja.gravar(novo, versao)) return { antes: jogo, jogo: novo }
      await esperar(Math.random() * Math.min(200, 10 * (i + 1)))
    }
    throw new Motor.Recusa("cheia")
  }
  /** On the page is enough to play, unless they said they'd only watch. */
  const joga = (c) => c.papel === "jogador" && !c.assiste
  const mandar = async (c, m) => {
    if (!(await enviar(c.id, m))) await loja.desconectar(c.id)
  }
  const visto = (c, jogo, aberta) => ({ t: "jogo", aberta, jogo: c.papel === "palco" ? Motor.paraOPalco(jogo, agora()) : Motor.paraOJogador(jogo, c.login, agora()) })
  const deQuem = (cs) => cs.some((c) => c.papel === "palco")
  const contar = (cs, jogo, para = cs) => Promise.all(para.map((c) => mandar(c, visto(c, jogo, deQuem(cs)))))
  const verLobby = async () => Lobby.lerLobby(await loja.lerLobby(), agora())
  async function contarLobby(cs, l, para = cs) {
    l ??= await verLobby()
    await Promise.all(para.map((c) => mandar(c, c.papel === "palco" ? Lobby.paraOPalco(l, cs, agora()) : Lobby.paraOJogador(l, cs, c.login, agora()))))
  }
  async function votacao(m, cs) {
    if ((await loja.ler()).jogo) throw new Motor.Recusa("fase")
    if (m.faz === "quiz" && m.conjunto && !(await loja.conjuntos()).some((c) => c.id === m.conjunto)) throw new Motor.Recusa("conjunto")
    const l = Lobby.mexer(await verLobby(), m, cs, agora(), sorte)
    await loja.gravarLobby(l)
    return contarLobby(cs, l)
  }
  async function presentes(cs) {
    const gente = [...new Set(cs.filter((c) => c.papel === "jogador").map((c) => c.login))].sort()
    const anonimos = [...new Map(cs.filter((c) => c.aparelho).map((c) => [c.aparelho, { nome: c.nome, login: c.login }])).values()].sort((a, b) => a.nome.localeCompare(b.nome))
    const querem = [...new Set(cs.filter((c) => c.papel === "jogador" && c.quer).sort((a, b) => a.quer - b.quer).map((c) => c.login))]
    await Promise.all(cs.map((c) => mandar(c, c.papel === "palco" ? { t: "presentes", gente, querem, anonimos } : { t: "sala", gente, querem })))
  }

  async function entrar(id, c) {
    await loja.conectar({ id, ...c })
    const [cs, { jogo: era }] = await Promise.all([loja.conexoes(), loja.ler()])
    // the table's list may not have it yet
    const todos = cs.some((x) => x.id === id) ? cs : [...cs, { id, ...c }]
    if (c.papel === "jogador") await mandar({ id }, { t: "voce", login: c.login })
    // a game being called takes whoever arrives
    const entra = c.papel === "jogador" && joga(c) && Motor.chegar(era, c.login, c.celular) !== era
    const jogo = entra ? (await mudar((j) => Motor.chegar(j, c.login, c.celular))).jogo : era
    // the screen's arrival opens the room for everyone
    await contar(todos, jogo, c.papel === "palco" || entra ? todos : todos.filter((x) => x.id === id))
    await presentes(todos)
    await contarLobby(todos, null, todos.filter((x) => x.id === id))
    if (jogo?.tipo === "desenho" && jogo.fase !== "chamada" && jogo.fase !== "palavra") await mandar({ id }, { t: "tracos", jogo: jogo.id, rodada: jogo.rodada, lotes: jogo.resultado?.anulada ? [] : await loja.tracos(jogo.id, jogo.rodada) })
    if (c.papel === "palco") await Promise.all([mandar({ id }, { t: "temas", lista: Object.keys(TEMAS) }), nomesDosConjuntos([{ id }]), tirados([{ id }])])
  }
  // whoever was put out, by device or by login, kept with the people without Twitch
  const DO_LOGIN = (login) => `login:${login}`
  async function tirados(palcos) {
    if (!palcos.length) return
    const lista = (await loja.anonimos()).filter((a) => a.tirado).map((a) => a.login).sort()
    await Promise.all(palcos.map((c) => mandar(c, { t: "tirados", lista })))
  }
  async function perdoar(m, cs) {
    for (const a of (await loja.anonimos()).filter((a) => a.tirado && a.login === m.de)) await loja.salvarAnonimo({ ...a, tirado: false })
    await tirados(cs.filter((c) => c.papel === "palco"))
  }
  /** Someone with only a name. Their device keeps being the same person, linked to a login or not. */
  async function entrarSemConta(id, m) {
    const nome = Motor.limparNome(m.nome)
    const aparelho = String(m.aparelho ?? "")
    if (!nome) throw new Motor.Recusa("nome")
    if (!/^[\w-]{16,64}$/.test(aparelho)) throw new Motor.Recusa("mensagem")
    const [cs, guardados] = await Promise.all([loja.conexoes(), loja.anonimos()])
    const era = guardados.find((a) => a.aparelho === aparelho)
    if (era?.tirado) throw new Motor.Recusa("tirado")
    const outros = cs.filter((c) => c.aparelho && c.aparelho !== aparelho)
    if (new Set(outros.map((c) => c.aparelho)).size >= ANONIMOS_MAX) throw new Motor.Recusa("lotada")
    let quem = era?.nome === nome ? era : null
    if (!quem) {
      const usados = new Set([...outros, ...guardados.filter((a) => a.aparelho !== aparelho)].flatMap((a) => [a.login, a.proprio]))
      let n = 1
      while (usados.has(Motor.anonimo(nome, n))) n++
      quem = { aparelho, nome, login: Motor.anonimo(nome, n), proprio: Motor.anonimo(nome, n) }
    }
    await loja.salvarAnonimo(quem)
    return entrar(id, { papel: "jogador", login: quem.login, aparelho, nome, celular: m.celular === true, assiste: m.assiste === true })
  }

  async function vincular(m, cs) {
    const de = String(m.de ?? "")
    const tirar = m.t === "tirar"
    const comConta = tirar && de !== dono && cs.some((c) => c.papel === "jogador" && c.login === de && !c.aparelho)
    const quem = comConta ? { aparelho: DO_LOGIN(de), nome: de, login: de, proprio: de } : (await loja.anonimos()).find((a) => a.login === de && !a.tirado && cs.some((c) => c.aparelho === a.aparelho))
    const pedido = String(m.para ?? "").trim().replace(/^@/, "").toLowerCase()
    const para = tirar ? null : pedido || quem?.proprio
    const responder = (erro) => Promise.all(cs.filter((c) => c.papel === "palco").map((c) => mandar(c, { t: "vinculo", de, para, ...(erro && { erro }) })))
    if (!quem) return responder("saiu")
    if (!tirar) {
      if (pedido && !Motor.LOGIN.test(pedido)) return responder("login")
      if (para === de) return responder()
      const { jogo } = await loja.ler()
      // two people can't be one, and a duel's two are on the screen under their names
      if (cs.some((c) => c.login === para) || Motor.estaNoJogo(jogo, para)) return responder("ocupado")
      if (jogo?.lutadores.includes(de)) return responder("jogando")
    }
    await loja.salvarAnonimo(tirar ? { ...quem, tirado: true } : { ...quem, login: para })
    const dele = cs.filter((c) => (comConta ? c.login === de && !c.aparelho : c.aparelho === quem.aparelho))
    await Promise.all(dele.map((c) => (tirar ? loja.desconectar(c.id) : loja.conectar({ ...c, login: para }))))
    const agoraSao = tirar ? cs.filter((c) => !dele.includes(c)) : cs.map((c) => (dele.includes(c) ? { ...c, login: para } : c))
    const { jogo } = await mudar((j) => (!tirar ? Motor.trocarLogin(j, de, para) : j && Motor.mexer(j, { faz: "tirar", login: de }, agora(), sorte)))
    await Promise.all(dele.map((c) => enviar(c.id, tirar ? { t: "erro", codigo: "tirado" } : { t: "voce", login: para })))
    await presentes(agoraSao)
    await contar(agoraSao, jogo)
    if (cs.some((c) => c.voto)) await contarLobby(agoraSao)
    if (tirar) await tirados(cs.filter((c) => c.papel === "palco"))
    return responder()
  }

  /** Raises the hands of these connections (`quer`: since when), or lowers them. */
  async function maos(cs, deles, quer) {
    await Promise.all(deles.map((c) => loja.conectar({ ...c, quer })))
    await presentes(cs.map((c) => (deles.includes(c) ? { ...c, quer } : c)))
  }

  async function nomesDosConjuntos(palcos) {
    if (!palcos.length) return
    const lista = (await loja.conjuntos()).map(({ id, titulo, perguntas }) => ({ id, titulo, perguntas: perguntas.length }))
    await Promise.all(palcos.map((c) => mandar(c, { t: "conjuntos", lista })))
  }

  /** The quiz's editor: the owner's own sets, answers and all. */
  async function editar(id, m, cs) {
    if (m.t === "salvar") {
      const c = limparConjunto(m.conjunto)
      if (c.erro) return enviar(id, { t: "erro", codigo: "conjunto", erro: c.erro, pergunta: c.pergunta })
      await loja.salvarConjunto(c)
    } else if (m.t === "apagar") await loja.apagarConjunto(String(m.id))
    await enviar(id, { t: "conjuntos", lista: await loja.conjuntos(), ...(m.t === "salvar" && { salvo: m.conjunto.id }) })
    if (m.t !== "conjuntos") await nomesDosConjuntos(cs.filter((c) => c.papel === "palco"))
  }

  const ACOES = {
    abrir: (_, m) => Motor.abrir(m, agora()),
    comecar: (j) => Motor.comecar(j, agora(), sorte),
    sinal: (j) => Motor.sinal(j, agora(), sorte),
    anular: (j) => Motor.anular(j, agora()),
    fechar: (j) => Motor.fechar(j, agora(), sorte),
    mostrar: (j) => Motor.mostrar(j, agora()),
    encerrar: () => null,
  }

  /** What goes straight through: letters, strokes and wrong guesses. True when it was one of those. */
  async function deCaminho(eu, m, cs) {
    const { jogo: j } = await loja.ler()
    if (!j || m.jogo !== j.id || m.rodada !== j.rodada) throw new Motor.Recusa("rodada")
    const outros = cs.filter((c) => c.id !== eu.id)
    const todos = (para, msg) => Promise.all(para.map((c) => mandar(c, { ...msg, jogo: j.id, rodada: j.rodada })))
    if (m.t === "digita") {
      if (j.tipo !== "bomba" || j.fase !== "vez" || j.roda[j.vez].login !== eu.login) return true
      const texto = String(m.texto ?? "").replace(/[^\p{L}-]/gu, "").slice(0, 24)
      await todos(outros, { t: "digita", login: eu.login, texto: filtrar(texto).texto })
      return true
    }
    if (m.t === "passo") {
      if (j.fase !== "anda" && j.fase !== "parada" && j.fase !== "recorta") return true
      if (!j.corrida?.some((p) => p.login === eu.login && p.fora === null)) return true
      await todos(cs.filter((c) => c.papel === "palco"), { t: "passo", login: eu.login, anda: m.anda === true, ...(j.fase === "recorta" && Object.fromEntries(["onde", "corte"].map((k) => [k, Math.min(1, Math.max(0, Number(m[k]) || 0))]))) })
      return true
    }
    if (m.t === "corre") {
      if (!Motor.corre(j, eu.login)) return true
      if (!m.lote || JSON.stringify(m.lote).length > TRACO_MAX) throw new Motor.Recusa("mensagem")
      const onde = Array.isArray(m.onde) && m.onde.length <= 3 && m.onde.every(Number.isFinite) ? m.onde : null
      await Promise.all([todos(cs.filter((c) => c.papel === "palco"), { t: "corre", jogo: j.id, lote: m.lote }), onde && todos(outros.filter((c) => c.papel === "jogador" && Motor.atira(j, c.login)), { t: "onde", onde })])
      return true
    }
    if (m.t === "tomate") {
      if (!Motor.atira(j, eu.login) || !Number.isFinite(m.x)) return true
      await todos(cs.filter((c) => c.login === j.corre), { t: "tomate", login: eu.login, x: m.x })
      return true
    }
    if (m.t === "traco") {
      if (j.tipo !== "desenho" || j.fase !== "desenho" || artistaDe(j) !== eu.login) throw new Motor.Recusa("fechou")
      if (!Number.isInteger(m.lote?.i) || m.lote.i < 0 || m.lote.i > 5000 || JSON.stringify(m.lote).length > TRACO_MAX) throw new Motor.Recusa("mensagem")
      await Promise.all([loja.salvarTraco(j.id, j.rodada, m.lote), todos(outros, { t: "traco", lote: m.lote })])
      return true
    }
    // a guess
    if (j.fase !== "desenho" || artistaDe(j) === eu.login || Object.hasOwn(j.respostas, eu.login)) return false
    const texto = String(m.valor ?? "").replace(/\s+/g, " ").trim().slice(0, PALPITE_MAX)
    if (!texto) return true
    const como = julgar(j.palavra.texto, texto)
    if (como === "certo") return false
    await todos(cs, { t: "palpite", login: eu.login, texto: filtrar(texto).texto, ...(como && { perto: true, texto: "" }) })
    return true
  }

  async function mensagem(id, m) {
    if (m?.t === "ping") return enviar(id, { t: "pong", agora: agora(), ...(typeof m.eu === "number" && { eu: m.eu }) })
    if (m?.t === "entrar" && m.nome !== undefined) return entrarSemConta(id, m)
    if (m?.t === "entrar") {
      const quem = await usuario(String(m.token ?? ""))
      if (!quem) return enviar(id, { t: "erro", codigo: "token" })
      if ((await loja.anonimos()).some((a) => a.tirado && a.aparelho === DO_LOGIN(quem.login))) throw new Motor.Recusa("tirado")
      return entrar(id, { papel: "jogador", login: quem.login, celular: m.celular === true, assiste: m.assiste === true })
    }
    if (m?.t === "palco") return chave(String(m.chave ?? "")) ? entrar(id, { papel: "palco" }) : enviar(id, { t: "erro", codigo: "chave" })

    const cs = await loja.conexoes()
    const eu = cs.find((c) => c.id === id)
    if (!eu) return enviar(id, { t: "erro", codigo: "fora" })
    if (["digita", "traco", "passo", "corre", "tomate"].includes(m?.t) && eu.papel === "jogador") return void (await deCaminho(eu, m, cs))
    if (m?.t === "resposta" && eu.papel === "jogador") {
      if (typeof m.valor === "string" && m.palpite && (await deCaminho(eu, m, cs))) return
      const { antes, jogo } = await mudar((j) => Motor.responder(j, eu.login, { ...m, celular: eu.celular === true }, agora(), sorte)).catch(async (e) => {
        // a word that didn't count is part of the show
        if (e instanceof Motor.Recusa && ["silaba", "usada", "palavra"].includes(e.message)) await Promise.all(cs.map((c) => mandar(c, { t: "digita", jogo: m.jogo, rodada: m.rodada, login: eu.login, texto: filtrar(String(m.valor ?? "").slice(0, 24)).texto, erro: e.message })))
        throw e
      })
      // what someone writes or walks is theirs and the screen's, until it changes the game for everyone
      const soDele = jogo.tipo === "stop" && Array.isArray(m.respostas) ? (l) => l === eu.login : Motor.soEntre(jogo, eu.login)
      if (soDele && antes.fase === jogo.fase) return contar(cs, jogo, cs.filter((c) => c.papel === "palco" || soDele(c.login)))
      if (Motor.aoVivo(jogo)) return contar(cs, jogo)
      // the dance's notes, a batch every half second: the phone that sent them has them already
      if (jogo.fase === "tocando" && jogo.lutadores.includes(eu.login)) return contar(cs, jogo, cs.filter((c) => c.papel === "palco"))
      // an answer is only its owner's and a tick on the screen; one that closes the round is everyone's news
      return contar(cs, jogo, antes.fase !== jogo.fase ? cs : cs.filter((c) => c.papel === "palco" || c.login === eu.login))
    }
    // only watching, or here to play: in the middle of a call, out of the game or into it at once
    if (m?.t === "assisto" && eu.papel === "jogador") {
      await Promise.all(cs.filter((c) => c.login === eu.login && c.papel === "jogador").map((c) => loja.conectar({ ...c, assiste: m.sim === true })))
      const { jogo: j } = await loja.ler()
      const entra = (x) => (m.sim === true ? (x?.fase === "chamada" && Motor.estaNoJogo(x, eu.login) && Motor.temInscricao(x.nome) ? Motor.responder(x, eu.login, { jogo: x.id, rodada: x.rodada, pronto: false }, agora(), sorte) : x) : Motor.chegar(x, eu.login, eu.celular))
      if (entra(j) === j) return
      return contar(cs, (await mudar(entra)).jogo)
    }
    if (m?.t === "voto" && eu.papel === "jogador") {
      const [l, { jogo }] = await Promise.all([verLobby(), loja.ler()])
      if (jogo) throw new Motor.Recusa("fechou")
      const voto = Lobby.votar(l, m, agora())
      // (another tab of theirs votes along: one person, one vote)
      await loja.conectar({ ...eu, voto })
      return contarLobby(cs.map((c) => (c.id === id ? { ...c, voto } : c)), l)
    }
    if (m?.t === "votacao" && eu.papel === "palco") return votacao(m, cs)
    if (m?.t === "quero" && eu.papel === "jogador") {
      const ha = Number.isFinite(m.ha) ? Math.min(FILA_MAX, Math.max(0, m.ha)) : 0
      return maos(cs, cs.filter((c) => c.login === eu.login), m.sim ? (eu.quer ?? agora() - ha) : undefined)
    }
    if (["conjuntos", "salvar", "apagar"].includes(m?.t) && eu.papel === "jogador" && eu.login === dono && !eu.aparelho) return editar(id, m, cs)
    if ((m?.t === "vincular" || m?.t === "tirar") && eu.papel === "palco") return vincular(m, cs)
    if (m?.t === "perdoar" && eu.papel === "palco") return perdoar(m, cs)
    if (m?.t === "julgar" && eu.papel === "palco") {
      const { jogo } = await mudar((j) => {
        if (j?.id !== m.jogo) throw new Motor.Recusa("rodada")
        return Motor.julgar(j, { cat: m.cat, chave: String(m.chave ?? ""), sim: m.sim, esconder: m.esconder === true })
      })
      return contar(cs, jogo)
    }
    if (m?.t === "baixar" && eu.papel === "palco") return maos(cs, cs.filter((c) => c.login === m.login), undefined)
    if (m?.t === "jogador" && eu.papel === "palco") {
      const entra = m.faz === "por" || m.faz === "corre" ? m.login : m.faz === "trocar" ? m.para : null
      // only someone who's here can be put in
      if (entra && !cs.some((c) => c.papel === "jogador" && c.login === entra)) throw new Motor.Recusa("saiu")
      const { jogo } = await mudar((j) => {
        if (j?.id !== m.jogo) throw new Motor.Recusa("rodada")
        return Motor.mexer(j, { faz: m.faz, login: String(m.login ?? ""), para: String(m.para ?? ""), celular: cs.some((c) => c.celular && c.login === entra) }, agora(), sorte)
      })
      await contar(cs, jogo)
      const chamados = cs.filter((c) => c.quer && c.login === entra)
      return chamados.length ? maos(cs, chamados, undefined) : undefined
    }
    if (m?.t === "acao" && eu.papel === "palco" && Object.hasOwn(ACOES, m.acao)) {
      if (m.acao === "abrir" && m.jogo === "quiz") {
        const conjunto = (await loja.conjuntos()).find((c) => c.id === m.conjunto)
        if (!conjunto) throw new Motor.Recusa("conjunto")
        m = { ...m, conjunto }
      }
      // the whole room is in from the start, those who had asked to play first
      if (m.acao === "abrir") m = { ...m, inscritos: Motor.temInscricao(m.jogo) ? [...new Set(cs.filter((c) => c.quer || joga(c)).sort((a, b) => (a.quer ?? Infinity) - (b.quer ?? Infinity) || 0).map((c) => c.login))] : [], celulares: cs.filter((c) => c.celular).map((c) => c.login) }
      const { jogo } = await mudar((j) => {
        // a step asked for a round that's already gone (two screens open, a late timer) changes nothing
        if (m.acao !== "abrir" && m.acao !== "encerrar" && (j?.id !== m.jogo || j?.rodada !== m.rodada)) throw new Motor.Recusa("rodada")
        return ACOES[m.acao](j, m)
      })
      await contar(cs, jogo)
      if (m.acao === "abrir") {
        const l = Lobby.jogou(await verLobby(), jogo.nome, agora())
        await loja.gravarLobby(l)
        await contarLobby(cs, l)
      }
      // called: their wait is over
      const chamados = m.acao === "abrir" ? cs.filter((c) => c.quer && (jogo.lutadores.includes(c.login) || jogo.corre === c.login || m.inscritos.includes(c.login))) : []
      return chamados.length ? maos(cs, chamados, undefined) : undefined
    }
    return enviar(id, { t: "erro", codigo: "mensagem" })
  }

  return {
    async receber(id, m) {
      try {
        await mensagem(id, m)
      } catch (e) {
        if (!(e instanceof Motor.Recusa)) throw e
        await enviar(id, { t: "erro", codigo: e.message })
      }
    },
    async sair(id) {
      const antes = await loja.conexoes()
      const era = antes.find((c) => c.id === id)
      await loja.desconectar(id)
      if (!era) return
      const cs = antes.filter((c) => c.id !== id)
      if (era.papel === "palco") await contar(cs, (await loja.ler()).jogo)
      else {
        await presentes(cs)
        if (era.voto) await contarLobby(cs)
      }
    },
  }
}

/** The room's table in memory, for the tests and the laptop. `lento`: ms each call takes, to make them overlap. */
export function lojaNaMemoria({ lento = 0, conjuntos = [], aoSalvar = () => {} } = {}) {
  let jogo = null
  let versao = 0
  let lobby = null
  const cs = new Map()
  const sets = new Map(conjuntos.map((c) => [c.id, c]))
  const anonimos = new Map()
  const desenhos = new Map()
  const demora = () => (lento ? esperar(Math.random() * lento) : null)
  return {
    async ler() {
      await demora()
      const visto = { jogo: structuredClone(jogo), versao }
      await demora()
      return visto
    },
    async gravar(novo, lida) {
      await demora()
      if (lida !== versao) return false
      jogo = structuredClone(novo)
      versao++
      return true
    },
    lerLobby: async () => structuredClone(lobby),
    gravarLobby: async (l) => void (lobby = structuredClone(l)),
    conexoes: async () => [...cs.values()],
    conectar: async (c) => void cs.set(c.id, c),
    desconectar: async (id) => void cs.delete(id),
    anonimos: async () => [...anonimos.values()],
    salvarAnonimo: async (a) => void anonimos.set(a.aparelho, a),
    tracos: async (jogo, rodada) => structuredClone([...(desenhos.get(`${jogo}#${rodada}`)?.values() ?? [])].sort((a, b) => a.i - b.i)),
    async salvarTraco(jogo, rodada, lote) {
      const k = `${jogo}#${rodada}`
      if (!desenhos.has(k)) desenhos.set(k, new Map())
      desenhos.get(k).set(lote.i, lote)
    },
    conjuntos: async () => [...sets.values()],
    salvarConjunto: async (c) => (sets.set(c.id, c), aoSalvar([...sets.values()])),
    apagarConjunto: async (id) => (sets.delete(id), aoSalvar([...sets.values()])),
  }
}
