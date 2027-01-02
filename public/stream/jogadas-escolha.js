// Which of the day's plays go where, in one place (2027-01-01): the end of the live (encerramento.html), Campeonato's
// post-game (campeonato.html) and the dock's Jogadas tab (jogadas-painel.js), which shows Luan what will play before it
// does. The plays are scripts/lances.py's, each with his say when he gave one: `fim` and `pos`, "sempre" or "nunca";
// without it, the automatic pick below. Pinned by scripts/jogadas-escolha.test.mjs.

/** How many the end of the live plays, and a match's or a series' post-game. */
export const NO_FIM = 5
export const NO_POS = { partida: 8, serie: 12 }

const emOrdem = (lista) => [...lista].sort((a, b) => a.em - b.em)
// a demolition's clip is the referee's VAR's (arbitro.html), never a play
const tocavel = (l) => !!l.url && l.tipo !== "demolicao"

/** The end of the live's, in the order they happened: the ones he pinned (any play, all of them), then, up to `top`,
 *  his own (the team's on a day he has none; never a viewers' match's nor the other side's): goals by speed, then epic
 *  saves, then the rest. */
export function doFim(lances, top = NO_FIM) {
  if (!Array.isArray(lances) || top <= 0) return []
  const todos = lances.filter((l) => tocavel(l) && l.fim !== "nunca")
  const presos = todos.filter((l) => l.fim === "sempre")
  const doTime = todos.filter((l) => l.fim !== "sempre" && !l.campeonato && !l.deles)
  const meus = doTime.filter((l) => l.meu)
  const peso = (l) => (l.tipo === "gol" ? 1000 + (l.kmh ?? 0) : l.epica ? 500 : 100) + (l.meu ? 50 : 0)
  // his pins count as his: with one in, the team's don't come just to fill the list
  const resto = (meus.length || presos.some((l) => l.meu) ? meus : doTime).sort((a, b) => peso(b) - peso(a))
  return emOrdem([...presos, ...resto.slice(0, Math.max(0, top - presos.length))])
}

/** A match's (or a series') post-game, from its own plays, oldest first: at most `max`, the saves going out first, then
 *  the oldest goals, and never one he pinned. */
export function doPosJogo(daPartida, max = NO_POS.partida) {
  const lista = emOrdem(daPartida.filter((l) => tocavel(l) && l.pos !== "nunca"))
  while (lista.length > max) {
    const solto = (l) => l.pos !== "sempre"
    let i = lista.findIndex((l) => solto(l) && l.tipo !== "gol")
    if (i < 0) i = lista.findIndex(solto)
    if (i < 0) break
    lista.splice(i, 1)
  }
  return lista
}

/** The day's plays by match, newest match first: { chave, campeonato (a viewers' match he narrated), privada, lances }.
 *  A viewers' match is its id; his own, the game's id too (`jogo`), or, for a mark without it, its number in the day
 *  and no more than five minutes between two plays. */
export function porPartida(lances) {
  const grupos = []
  for (const l of emOrdem(lances.filter(tocavel))) {
    const id = l.campeonato ?? l.jogo ?? null
    const ultimo = grupos.at(-1)
    const mesma = id
      ? grupos.find((g) => g.id === id)
      : ultimo && !ultimo.id && ultimo.partida === l.partida && ultimo.modo === l.modo && l.em - ultimo.lances.at(-1).em < 5 * 60000
        ? ultimo
        : null
    if (mesma) mesma.lances.push(l)
    else grupos.push({ chave: id ?? `${l.em}`, id, partida: l.partida, modo: l.modo, campeonato: !!l.campeonato, privada: l.modo === "Partida privada", lances: [l] })
  }
  return grupos.sort((a, b) => b.lances[0].em - a.lances[0].em)
}
