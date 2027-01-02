// The automatic camera: the flat board most of the time, since the game is what's being followed, and the square for
// what's worth seeing there: a big capture, a check, a long think, the start and the end. With little time on either
// clock it stays on the board, whatever happens. Knows nothing of the page, so it's tested in Node (scripts/xadrez/teste).
//
// olhar(estado, agora) → null, or { plano, seg, espera }: go to that shot, for that long (Infinity: until told
// otherwise), its last move's hand `espera` seconds late, so that it's seen from there.
const VALE = { p: 1, n: 3, b: 3, r: 5, q: 9 }
export const POUCO = 30e3

/** Time so short that nobody should miss a move: a clock under 30 s, or, with no clocks read, moves coming one on top of the other. */
export function corrido(estado, quando, agora) {
  if (estado.fase !== "jogando") return false
  const r = [estado.relogio?.w, estado.relogio?.b].filter((x) => x?.ms != null)
  if (r.length) return r.some((x) => x.ms < POUCO)
  const u = quando.slice(-7)
  return u.length === 7 && u[6] - u[0] < 11e3 && agora - u[6] < 6e3
}

export function criarDiretor() {
  let plano = "2d", ate = Infinity, livre = 0, segurou = false
  let partida = null, lances = 0, fase = null, quando = [], pensou = 0
  const vai = (p, seg, agora, espera = 0) => {
    plano = p
    segurou = false
    ate = agora + seg * 1000
    return { plano: p, seg, espera }
  }
  return {
    get plano() { return plano },
    /** Someone else moved the camera: it starts again from there. */
    assumir(p, agora) { plano = p; ate = agora + 4000 },
    olhar(e, agora) {
      const nova = e.partida !== partida
      const fresco = !nova && e.lances.length === lances + 1
      if (nova || e.lances.length < lances) { quando = []; pensou = 0; livre = 0 }
      if (e.lances.length !== lances) { quando.push(agora); pensou = 0 }
      const mudou = e.fase !== fase
      partida = e.partida
      lances = e.lances.length
      fase = e.fase
      if (e.fase === "nenhuma") return plano === "praca" ? null : vai("praca", Infinity, agora)
      if (e.fase === "fim") {
        if (mudou) return vai("mesa", 4.5, agora, fresco ? 0.5 : 0)
        if (agora > ate && plano === "mesa") return vai("praca", 14, agora)
        return agora > ate && plano !== "2d" ? vai("2d", Infinity, agora) : null
      }
      if (corrido(e, quando, agora)) return plano === "2d" ? null : vai("2d", Infinity, agora)
      if (nova && e.lances.length < 2) { livre = agora + 20e3; return vai("praca", 6, agora) }
      const l = e.lances.at(-1)
      if (fresco && agora > livre && ((VALE[l.captura] ?? 0) >= 5 || e.xeque || l.promocao)) {
        livre = agora + 22e3
        return vai("mesa", 5.5, agora, plano === "2d" ? 0.45 : 0)
      }
      // whoever was thinking has moved: their hand is seen, then back to the board (the first move, not each one after)
      if (fresco && plano !== "2d" && plano !== "mesa" && !segurou) { segurou = true; ate = Math.min(Math.max(ate, agora + 2600), agora + 3600); return null }
      if (agora > ate) return vai("2d", Infinity, agora)
      const parado = quando.length ? agora - quando.at(-1) : 0
      if (plano === "2d" && agora > livre && parado > 11e3 && parado - pensou > 11e3) {
        const n = pensou ? 1 : 0
        pensou = parado + 9e3
        livre = agora + 18e3
        return vai(n ? "praca" : "rosto", n ? 8 : 7, agora)
      }
      return null
    },
  }
}
