// The room's clock on this page's, for a phone and the screen to start a song at the same instant: a few pings, the
// quickest one trusted (its answer took the least to come, so it's off by the least). Shared by lib/sala.ts and sala.js.

const VALE = 5 * 60000

/** `enviar(texto)` sends on the socket. */
export function criarAcerto(enviar) {
  let melhor = null // { volta, d, em }: performance.now() = the room's clock + d
  const timers = new Set()
  const agora = () => performance.now()
  return {
    /** Asks again: when the socket opens and at each game. */
    pedir(vezes = 6) {
      for (let i = 0; i < vezes; i++) {
        const t = setTimeout(() => (timers.delete(t), enviar(JSON.stringify({ t: "ping", eu: agora() }))), i * 180)
        timers.add(t)
      }
    },
    pong(m) {
      if (typeof m.agora !== "number" || typeof m.eu !== "number") return
      const p = agora()
      const volta = p - m.eu
      if (!melhor || volta <= melhor.volta || p - melhor.em > VALE) melhor = { volta, d: (p + m.eu) / 2 - m.agora, em: p }
    },
    /**
     * When the phase closes, on this page's clock: `fechaEm` is the room's, `falta` what was left when it said so. Never
     * later than `falta` from now: a phone that slept has a clock that stood still, and would show time already gone.
     */
    fecha: ({ fechaEm, falta }) => (falta === null || falta === undefined ? null : Math.min(agora() + falta, melhor && fechaEm ? fechaEm + melhor.d : Infinity)),
    parar() {
      timers.forEach(clearTimeout)
      timers.clear()
    },
  }
}
