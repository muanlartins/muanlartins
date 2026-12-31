// The room where the live's games are played: who's connected, what each message does and who hears about it. It knows
// neither AWS nor sockets: index.mjs (Lambda) and local/servidor.mjs (a laptop) give it the same small set of tools:
//
// - loja: ler() → { jogo, versao } ; gravar(jogo, versaoLida) → false when someone wrote first;
//         conexoes() → [{ id, papel: "palco" | "jogador", login, quer? }] ; conectar(c) ; desconectar(id)
//         anonimos() → [{ aparelho, nome, login, tirado? }] ; salvarAnonimo(a)
//         conjuntos() → the quiz's sets ; salvarConjunto(c) ; apagarConjunto(id)
// - enviar(id, mensagem) → false when that connection is gone
// - usuario(token) → { login } or null ; chave(texto) → whether it's the stream's key
//
// Messages in: { t: "entrar", token } a phone · { t: "entrar", nome, aparelho } one without Twitch, `aparelho` a secret it made · { t: "palco", chave } the live's screen · { t: "resposta", jogo, rodada,
// valor | tempo | antes | pronto } a phone's · { t: "quero", sim, ha? } a phone asking to be called (`ha`: ms since it first asked, after a reconnection) · { t: "acao", acao: "abrir" | "comecar" | "sinal" | "fechar" | "mostrar" |
// "encerrar", id?, rodada?, … } the screen's · { t: "ping", eu? } (answered with the room's clock: public/stream/jogos/acerto.js). The owner's phone or desk also: { t: "conjuntos" } ·
// { t: "salvar", conjunto } · { t: "apagar", id }, the quiz's editor (/jogar/quiz).
// The screen's also: { t: "vincular", de, para } makes someone without Twitch play as the login `para` ("" undoes it), kept
// by their device; { t: "tirar", de } puts them out, and that device doesn't come back for a while.
// Messages out: { t: "voce", login } · { t: "jogo", jogo, aberta } · { t: "presentes", gente, querem, anonimos: [{ nome, login }] } to the screen · { t: "sala", gente, querem } to the phones (`querem`: who asked to play, the first to ask first) · { t: "vinculo", de, para, erro? } to the screen ·
// { t: "conjuntos", lista } whole to the owner, only their names to the screen · { t: "erro", codigo } · { t: "pong" }.

import * as Motor from "./motor.mjs"
import { limparConjunto } from "./quiz.mjs"

const TENTATIVAS = 40
const ANONIMOS_MAX = 80 // at once: a name costs nothing to make up
const FILA_MAX = 3 * 3600_000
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
  const mandar = async (c, m) => {
    if (!(await enviar(c.id, m))) await loja.desconectar(c.id)
  }
  const visto = (c, jogo, aberta) => ({ t: "jogo", aberta, jogo: c.papel === "palco" ? Motor.paraOPalco(jogo, agora()) : Motor.paraOJogador(jogo, c.login, agora()) })
  const deQuem = (cs) => cs.some((c) => c.papel === "palco")
  const contar = (cs, jogo, para = cs) => Promise.all(para.map((c) => mandar(c, visto(c, jogo, deQuem(cs)))))
  async function presentes(cs) {
    const gente = [...new Set(cs.filter((c) => c.papel === "jogador").map((c) => c.login))].sort()
    const anonimos = [...new Map(cs.filter((c) => c.aparelho).map((c) => [c.aparelho, { nome: c.nome, login: c.login }])).values()].sort((a, b) => a.nome.localeCompare(b.nome))
    const querem = [...new Set(cs.filter((c) => c.papel === "jogador" && c.quer).sort((a, b) => a.quer - b.quer).map((c) => c.login))]
    await Promise.all(cs.map((c) => mandar(c, c.papel === "palco" ? { t: "presentes", gente, querem, anonimos } : { t: "sala", gente, querem })))
  }

  async function entrar(id, c) {
    await loja.conectar({ id, ...c })
    const [cs, { jogo }] = await Promise.all([loja.conexoes(), loja.ler()])
    // the table's list may not have it yet
    const todos = cs.some((x) => x.id === id) ? cs : [...cs, { id, ...c }]
    if (c.papel === "jogador") await mandar({ id }, { t: "voce", login: c.login })
    // the screen's arrival opens the room for everyone
    await contar(todos, jogo, c.papel === "palco" ? todos : todos.filter((x) => x.id === id))
    await presentes(todos)
    if (c.papel === "palco") await nomesDosConjuntos([{ id }])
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
    return entrar(id, { papel: "jogador", login: quem.login, aparelho, nome })
  }

  async function vincular(m, cs) {
    const de = String(m.de ?? "")
    const quem = (await loja.anonimos()).find((a) => a.login === de && !a.tirado && cs.some((c) => c.aparelho === a.aparelho))
    const tirar = m.t === "tirar"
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
    const dele = cs.filter((c) => c.aparelho === quem.aparelho)
    await Promise.all(dele.map((c) => (tirar ? loja.desconectar(c.id) : loja.conectar({ ...c, login: para }))))
    const agoraSao = tirar ? cs.filter((c) => !dele.includes(c)) : cs.map((c) => (dele.includes(c) ? { ...c, login: para } : c))
    const { jogo } = await mudar((j) => Motor.trocarLogin(j, de, para))
    await Promise.all(dele.map((c) => enviar(c.id, tirar ? { t: "erro", codigo: "tirado" } : { t: "voce", login: para })))
    await presentes(agoraSao)
    await contar(agoraSao, jogo)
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
    comecar: (j) => Motor.comecar(j, agora()),
    sinal: (j) => Motor.sinal(j, agora()),
    fechar: (j) => Motor.fechar(j, agora(), sorte),
    mostrar: (j) => Motor.mostrar(j),
    encerrar: () => null,
  }

  async function mensagem(id, m) {
    if (m?.t === "ping") return enviar(id, { t: "pong", agora: agora(), ...(typeof m.eu === "number" && { eu: m.eu }) })
    if (m?.t === "entrar" && m.nome !== undefined) return entrarSemConta(id, m)
    if (m?.t === "entrar") {
      const quem = await usuario(String(m.token ?? ""))
      return quem ? entrar(id, { papel: "jogador", login: quem.login }) : enviar(id, { t: "erro", codigo: "token" })
    }
    if (m?.t === "palco") return chave(String(m.chave ?? "")) ? entrar(id, { papel: "palco" }) : enviar(id, { t: "erro", codigo: "chave" })

    const cs = await loja.conexoes()
    const eu = cs.find((c) => c.id === id)
    if (!eu) return enviar(id, { t: "erro", codigo: "fora" })
    if (m?.t === "resposta" && eu.papel === "jogador") {
      const { antes, jogo } = await mudar((j) => Motor.responder(j, eu.login, m, agora(), sorte))
      // the dance's notes, a batch every half second: the phone that sent them has them already
      if (jogo.fase === "tocando" && jogo.lutadores.includes(eu.login)) return contar(cs, jogo, cs.filter((c) => c.papel === "palco"))
      // an answer is only its owner's and a tick on the screen; one that closes the round is everyone's news
      return contar(cs, jogo, antes.fase !== jogo.fase ? cs : cs.filter((c) => c.papel === "palco" || c.login === eu.login))
    }
    if (m?.t === "quero" && eu.papel === "jogador") {
      const ha = Number.isFinite(m.ha) ? Math.min(FILA_MAX, Math.max(0, m.ha)) : 0
      return maos(cs, cs.filter((c) => c.login === eu.login), m.sim ? (eu.quer ?? agora() - ha) : undefined)
    }
    if (["conjuntos", "salvar", "apagar"].includes(m?.t) && eu.papel === "jogador" && eu.login === dono && !eu.aparelho) return editar(id, m, cs)
    if ((m?.t === "vincular" || m?.t === "tirar") && eu.papel === "palco") return vincular(m, cs)
    if (m?.t === "acao" && eu.papel === "palco" && Object.hasOwn(ACOES, m.acao)) {
      if (m.acao === "abrir" && m.jogo === "quiz") {
        const conjunto = (await loja.conjuntos()).find((c) => c.id === m.conjunto)
        if (!conjunto) throw new Motor.Recusa("conjunto")
        m = { ...m, conjunto }
      }
      const { jogo } = await mudar((j) => {
        // a step asked for a round that's already gone (two screens open, a late timer) changes nothing
        if (m.acao !== "abrir" && m.acao !== "encerrar" && (j?.id !== m.jogo || j?.rodada !== m.rodada)) throw new Motor.Recusa("rodada")
        return ACOES[m.acao](j, m)
      })
      await contar(cs, jogo)
      // called: their wait is over
      const chamados = m.acao === "abrir" ? cs.filter((c) => c.quer && jogo.lutadores.includes(c.login)) : []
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
      else await presentes(cs)
    },
  }
}

/** The room's table in memory, for the tests and the laptop. `lento`: ms each call takes, to make them overlap. */
export function lojaNaMemoria({ lento = 0, conjuntos = [], aoSalvar = () => {} } = {}) {
  let jogo = null
  let versao = 0
  const cs = new Map()
  const sets = new Map(conjuntos.map((c) => [c.id, c]))
  const anonimos = new Map()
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
    conexoes: async () => [...cs.values()],
    conectar: async (c) => void cs.set(c.id, c),
    desconectar: async (id) => void cs.delete(id),
    anonimos: async () => [...anonimos.values()],
    salvarAnonimo: async (a) => void anonimos.set(a.aparelho, a),
    conjuntos: async () => [...sets.values()],
    salvarConjunto: async (c) => (sets.set(c.id, c), aoSalvar([...sets.values()])),
    apagarConjunto: async (id) => (sets.delete(id), aoSalvar([...sets.values()])),
  }
}
