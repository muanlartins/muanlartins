// The draughts' automatic camera, which knows nothing of the page (tested in Node: scripts/jogos-damas.test.mjs). The
// table with the two and their hands is where the game is seen from; it leaves for the board from above, the face of
// whoever is thinking and the whole square, never in the middle of a move and never to miss one that matters.
//
// olhar({ n, vez, tomou, coroou, ocupado, pouco }, agora) → null or { plano, seg }: cut or glide there.
const FICA = { mesa: 11e3, cima: 7e3, rosto: 6e3, praca: 6.5e3 }

export function criarDiretor() {
  let plano = "praca"
  let ate = 0
  let n = 0
  let jogou = 0
  let giro = 0
  const vai = (p, agora, fica = FICA[p], seg = 1.4) => {
    const mudou = p !== plano || p === "rosto"
    plano = p
    ate = agora + fica
    return mudou ? { plano: p, seg } : null
  }
  return {
    get plano() { return plano },
    /** A new game, or one picked up in the middle: the square, then down to the table. */
    abrir(e, agora) {
      n = e.n
      jogou = agora
      giro = 0
      plano = "praca"
      ate = agora + 4500
    },
    olhar(e, agora) {
      const novo = e.n !== n
      if (novo) {
        n = e.n
        jogou = agora
        // a big one or a crown is seen from the table, whatever was on
        if (e.tomou > 1 || e.coroou) return vai("mesa", agora, 6e3, plano === "rosto" ? 0 : 0.8)
        if (plano === "rosto") return vai("mesa", agora, FICA.mesa, 0)
      }
      // short of time, or moves one on top of the other: where nothing is missed
      if (e.pouco) return plano === "mesa" || plano === "cima" ? null : vai("mesa", agora, FICA.mesa, 0)
      if (agora < ate || e.ocupado) return null
      const pensa = agora - jogou
      if (plano !== "mesa") return vai("mesa", agora)
      if (pensa > 5e3) return vai(giro++ % 3 === 1 ? "cima" : "rosto", agora, undefined, giro % 3 === 2 ? 1.4 : 0)
      return vai(giro++ % 2 ? "praca" : "cima", agora)
    },
  }
}
