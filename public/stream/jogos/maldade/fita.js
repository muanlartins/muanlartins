// A run as a tape: what the runner pressed, step by step, and where they were as each piece began. The runner's page
// records it (criarGravador) and the live's screen plays the very same run with the same rules (criarLeitor), however
// late, out of order or with holes the pieces arrive. Pure.
//
// A piece ("lote"): { v: which life, i: its number in it (always growing, a page that
// comes back included), t: the run's time as it begins, s: the runner then,
// e: [what was held, for how many steps, …], r: seconds left, o?: the tomatoes in the air }
import { PASSO } from "./regras.js"

const aperta = (e) => (Math.sign(e.dx) + 1) | (e.pulo ? 4 : 0) | (e.pulou ? 8 : 0) | (e.arrancou ? 16 : 0)
const solta = (b) => ({ dx: (b & 3) - 1, pulo: Boolean(b & 4), pulou: Boolean(b & 8), arrancou: Boolean(b & 16) })

export function criarGravador(base = Math.floor(Date.now() / 50)) {
  let v = 0
  let i = base
  let lote = null
  return {
    vida(n) {
      v = n
      lote = null
    },
    /** Before each step: the runner as they are, what's held, the time, the seconds left and the tomatoes in the air. */
    passo(j, e, t, resta, tomates) {
      lote ??= { v, i: i++, t, s: structuredClone(j), e: [], r: Math.round(resta * 100) / 100, ...(tomates.length && { o: tomates.map(({ id, dono, x, y, t }) => ({ id, dono, x, y, t })) }) }
      const b = aperta(e)
      const l = lote.e
      if (l.at(-2) === b) l[l.length - 1]++
      else l.push(b, 1)
    },
    tirar() {
      const l = lote
      lote = null
      return l
    },
  }
}

const ESPERA = 0.6 // seconds for a piece that's late, before going on without it
export function criarLeitor() {
  const vidas = new Map() // life → Map of its pieces
  let v = 0
  let i = null // the next piece; null: whichever this life begins with
  let lendo = null // { lote, k, n }: the piece being played, and where in it
  let falta = 0
  const passos = (l) => l.e.reduce((s, x, k) => s + (k % 2 ? x : 0), 0)
  const dela = () => vidas.get(v) ?? new Map()
  return {
    receber(l) {
      if (!Number.isInteger(l?.v) || !Number.isInteger(l.i) || l.v < v || (l.v === v && i !== null && l.i < i)) return
      if (!vidas.has(l.v)) vidas.set(l.v, new Map())
      vidas.get(l.v).set(l.i, l)
    },
    vida(n) {
      v = n
      i = null
      lendo = null
      falta = 0
      for (const k of vidas.keys()) if (k < n) vidas.delete(k)
    },
    /** Seconds of life `n` already here. */
    tem: (n) => [...(vidas.get(n)?.values() ?? [])].reduce((s, l) => s + passos(l), 0) * PASSO + (n === v && lendo ? lendo.n * PASSO : 0),
    /** The first life after this one that something came of, or null. */
    depois: () => Math.min(...[...vidas.keys()].filter((n) => n > v && vidas.get(n).size)),
    /** The next step: { e, lote? } (`lote` on a piece's first: adopt its `s` and `t`), or null while nothing came. `dt`: since it was last asked. */
    proximo(dt = 0) {
      if (!lendo) {
        const l = dela()
        if (i === null && l.size) i = Math.min(...l.keys())
        if (!l.has(i)) {
          falta += dt
          if (!l.size || falta < ESPERA) return null
          i = Math.min(...l.keys())
        }
        falta = 0
        const lote = l.get(i)
        l.delete(i++)
        lendo = { lote, k: 0, usados: 0, n: passos(lote), novo: true }
        if (!lendo.n) return (lendo = null)
      }
      const { lote } = lendo
      const b = lote.e[lendo.k]
      const r = { e: solta(b), ...(lendo.novo && { lote }) }
      lendo.novo = false
      lendo.n--
      if (++lendo.usados >= lote.e[lendo.k + 1]) (lendo.k += 2), (lendo.usados = 0)
      if (lendo.n <= 0) lendo = null
      return r
    },
  }
}
