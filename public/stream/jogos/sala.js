// The live's end of the games' room (infra/sala): the screen connects with the stream's key, hears the game and asks for
// each step. The phones' end is lib/sala.ts.
import { criarAcerto } from "./acerto.js"

// SALA is the room's address (infra/sala.yml, output SalaApiUrl); `?sala=` is another one.
export const SALA = "wss://nduy1wgjac.execute-api.us-east-1.amazonaws.com/live"

/**
 * `aoMudar(estado)` at each piece of news: { ligada, recusada, gente, jogo } (jogo.fecha on performance.now()'s clock).
 * `aoOuvir(m)`: what passes by without changing the game (letters typed, strokes, wrong guesses, the runner's tape); `estado.tracos` keeps
 * the drawing so far, for a scene that comes up in the middle of it.
 */
export function ligar({ url, chave, aoMudar, aoOuvir = () => {} }) {
  const estado = { ligada: false, recusada: false, gente: [], querem: [], anonimos: [], tirados: [], vinculo: null, jogo: null, lobby: null, conjuntos: [], temas: [], tracos: null }
  let s = null
  let tentou = 0
  const abrir = () => {
    s = new WebSocket(url)
    const ping = setInterval(() => s.readyState === 1 && s.send('{"t":"ping"}'), 4 * 60000)
    const acerto = criarAcerto((texto) => s.readyState === 1 && s.send(texto))
    s.onopen = () => {
      s.send(JSON.stringify({ t: "palco", chave }))
      acerto.pedir()
    }
    s.onmessage = (e) => {
      const m = JSON.parse(e.data)
      if (m.t === "jogo") {
        tentou = 0
        estado.ligada = true
        if (m.jogo && m.jogo.id !== estado.jogo?.id) acerto.pedir()
        estado.jogo = m.jogo && { ...m.jogo, fecha: acerto.fecha(m.jogo) }
      } else if (m.t === "lobby") estado.lobby = { ...m, fecha: acerto.fecha(m) }
      else if (m.t === "pong") return acerto.pong(m)
      else if (m.t === "traco" || m.t === "tracos") {
        const deste = estado.tracos?.jogo === m.jogo && estado.tracos.rodada === m.rodada
        if (m.t === "tracos" || !deste) estado.tracos = { jogo: m.jogo, rodada: m.rodada, lotes: m.t === "tracos" ? m.lotes : [m.lote] }
        else estado.tracos.lotes.push(m.lote)
        return aoOuvir(m)
      } else if (m.t === "digita" || m.t === "palpite" || m.t === "passo" || m.t === "corre") return aoOuvir(m)
      else if (m.t === "presentes") Object.assign(estado, { gente: m.gente, querem: m.querem ?? [], anonimos: m.anonimos ?? [] })
      else if (m.t === "tirados") estado.tirados = m.lista
      else if (m.t === "vinculo") estado.vinculo = { de: m.de, para: m.para, erro: m.erro, em: Date.now() }
      else if (m.t === "conjuntos") estado.conjuntos = m.lista
      else if (m.t === "temas") estado.temas = m.lista
      else if (m.t === "erro" && m.codigo === "chave") estado.recusada = true
      else if (m.t === "erro" && m.codigo === "fora") return s.close()
      else if (m.t === "erro") return console.warn("Jogos:", m.codigo)
      else return
      aoMudar(estado)
    }
    s.onclose = () => {
      clearInterval(ping)
      acerto.parar()
      estado.ligada = false
      aoMudar(estado)
      if (!estado.recusada) setTimeout(abrir, Math.min(8000, 500 * 2 ** tentou++))
    }
  }
  abrir()
  return {
    estado,
    /** A step of the game on now ("comecar", "sinal", "fechar", "mostrar", "encerrar"), or "abrir" with a new one. */
    acao(acao, dados = {}) {
      const j = estado.jogo
      if (s.readyState === 1) s.send(JSON.stringify({ t: "acao", acao, ...(j && { jogo: j.id, rodada: j.rodada }), ...dados }))
    },
    /** Who's in the game on now: "por", "tirar", "vida", "pular" (the bomb's turn) or "trocar" one of the two called for `para`. */
    jogador: (faz, login, para) => s.readyState === 1 && estado.jogo && s.send(JSON.stringify({ t: "jogador", jogo: estado.jogo.id, faz, login, para })),
    /** The vote for the next game: "fechar" (the countdown), "abrir" (calls it off), "apurar", "tira" | "poe" a `jogo`, "quiz" with its `conjunto`. */
    votacao: (faz, dados = {}) => s.readyState === 1 && s.send(JSON.stringify({ t: "votacao", faz, ...dados })),
    /** Lowers a raised hand; lets someone put out of the room come back. */
    baixar: (login) => s.readyState === 1 && s.send(JSON.stringify({ t: "baixar", login })),
    perdoar: (de) => s.readyState === 1 && s.send(JSON.stringify({ t: "perdoar", de })),
    /** Someone without Twitch plays as the login `para` ("" undoes it); anyone leaves the room. */
    vincular: (de, para) => s.readyState === 1 && s.send(JSON.stringify({ t: "vincular", de, para })),
    tirar: (de) => s.readyState === 1 && s.send(JSON.stringify({ t: "tirar", de })),
    /** The stream's word on a STOP answer: `como` { sim: true | false | null } or { esconder: true }. */
    julgar: (cat, chave, como) => s.readyState === 1 && estado.jogo && s.send(JSON.stringify({ t: "julgar", jogo: estado.jogo.id, cat, chave, ...como })),
    novo: (jogo, lutadores, mais = {}) => s.readyState === 1 && s.send(JSON.stringify({ t: "acao", acao: "abrir", id: crypto.randomUUID(), jogo, lutadores, ...mais })),
  }
}
