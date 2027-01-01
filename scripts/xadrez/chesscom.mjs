// What chess.com's public API says about a game, told the scene's way. Pure functions.

/** The spellings an OCR'd username may really have, likeliest first; `meu` wins when it's one of them. */
export function candidatos(nome, meu = "") {
  const grupos = ["lI1i", "O0o"]
  let lista = [""]
  for (const c of nome) {
    const g = grupos.find((g) => g.includes(c))
    // chess.com's names ignore case, so "I" and "i" are one
    const opcoes = g ? [...new Set([c.toLowerCase(), ...g.toLowerCase()])].map((o) => (o === c.toLowerCase() ? c : o)) : [c]
    lista = lista.flatMap((p) => opcoes.map((o) => p + o)).slice(0, 200)
  }
  const trocas = (v) => [...v].filter((c, i) => c !== nome[i]).length
  lista = [...new Set(lista)].sort((a, b) => trocas(a) - trocas(b)).slice(0, 10)
  const eu = lista.find((v) => v.toLowerCase() === meu.toLowerCase())
  return eu ? [meu] : lista
}

const MOTIVOS = {
  checkmated: "mate", resigned: "desistência", timeout: "tempo", abandoned: "abandono", stalemate: "afogado",
  agreed: "acordo", repetition: "repetição", insufficient: "material insuficiente", timevsinsufficient: "tempo contra material insuficiente",
  "50move": "50 lances",
}

/** The game's moves as chess.com recorded them, in the scene's shape. `Chess` is chess.js's class. */
export function lancesDo(pgn, Chess) {
  const jogo = new Chess()
  jogo.loadPgn(pgn)
  return {
    fen: jogo.fen(), vez: jogo.turn(), xeque: jogo.inCheck(), inicioFen: new Chess().fen(),
    lances: jogo.history({ verbose: true }).map((l) => ({ san: l.san, de: l.from, para: l.to, cor: l.color, peca: l.piece, captura: l.captured ?? null, promocao: l.promotion ?? null })),
  }
}

/** A finished game's result and players. */
export function desfecho(jogo) {
  const { white, black } = jogo
  const vencedor = white.result === "win" ? "w" : black.result === "win" ? "b" : null
  const motivo = MOTIVOS[vencedor === "w" ? black.result : white.result] ?? "fim"
  const jogador = (j) => ({ nome: j.username, rating: j.rating })
  return { resultado: { vencedor, motivo }, jogadores: { w: jogador(white), b: jogador(black) }, url: jogo.url }
}

/** Is this finished game the one being read? Same side for him, ended after it began, and the same moves. */
export function mesmaPartida(jogo, lido, usuario) {
  const lado = lido.minhaCor === "b" ? jogo.black : jogo.white
  if (lado.username.toLowerCase() !== usuario.toLowerCase() || jogo.end_time * 1000 < lido.partida) return false
  const sans = jogo.pgn.split("\n\n").pop().replace(/\{[^}]*\}/g, "").split(/\s+/).filter((t) => t && !/^\d+\.|^(1-0|0-1|1\/2-1\/2|\*)$/.test(t))
  const meus = lido.lances.map((l) => l.san)
  // joined halfway, the reader doesn't have the first ones; and the last may have been missed under the result's window
  if (!lido.inicioFen?.startsWith("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w")) return true
  return meus.length >= sans.length - 4 && meus.slice(0, sans.length - 4).every((s, i) => s === sans[i])
}
