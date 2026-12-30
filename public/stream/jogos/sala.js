// The live's end of the games' room (infra/sala): the screen connects with the stream's key, hears the game and asks for
// each step. The phones' end is lib/sala.ts.
//
// SALA is the room's address (infra/sala.yml, output SalaApiUrl); `?sala=` is another one.
export const SALA = "wss://nduy1wgjac.execute-api.us-east-1.amazonaws.com/live"

/** `aoMudar(estado)` at each piece of news: { ligada, recusada, gente, jogo } (jogo.fecha on performance.now()'s clock). */
export function ligar({ url, chave, aoMudar }) {
  const estado = { ligada: false, recusada: false, gente: [], jogo: null, conjuntos: [] }
  let s = null
  let tentou = 0
  const abrir = () => {
    s = new WebSocket(url)
    const ping = setInterval(() => s.readyState === 1 && s.send('{"t":"ping"}'), 4 * 60000)
    s.onopen = () => s.send(JSON.stringify({ t: "palco", chave }))
    s.onmessage = (e) => {
      const m = JSON.parse(e.data)
      if (m.t === "jogo") {
        tentou = 0
        estado.ligada = true
        estado.jogo = m.jogo && { ...m.jogo, fecha: m.jogo.falta === null ? null : performance.now() + m.jogo.falta }
      } else if (m.t === "presentes") estado.gente = m.gente
      else if (m.t === "conjuntos") estado.conjuntos = m.lista
      else if (m.t === "erro" && m.codigo === "chave") estado.recusada = true
      else if (m.t === "erro" && m.codigo === "fora") return s.close()
      else if (m.t === "erro") return console.warn("Jogos:", m.codigo)
      else return
      aoMudar(estado)
    }
    s.onclose = () => {
      clearInterval(ping)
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
    novo: (jogo, lutadores, mais = {}) => s.readyState === 1 && s.send(JSON.stringify({ t: "acao", acao: "abrir", id: crypto.randomUUID(), jogo, lutadores, ...mais })),
  }
}
