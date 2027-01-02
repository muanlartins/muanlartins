// The robot that proves a track can still be passed: it looks for a run through one room with the page's own rules,
// every danger a bit wider than it is (FOLGA), deciding only ten times a second, as a person would. A trap that leaves
// no way through is refused, and so the viewers can pile up as many as they like.
import { LARGO, PASSO, CICLO, nascer, passo } from "./regras.js"

const FOLGA = 0.07
const DECIDE = 12 // steps between one decision and the next: a tenth of a second
const MAX = 40000
const MEXE = []
for (const dx of [1, 0, -1]) for (const b of ["", "pula", "segura", "arranca"]) MEXE.push({ dx, b })

/** The way through room `sala` ([{ dx, b }], one each tenth of a second), or null. */
export function caminho(pista, sala, { inicio = 0, max = MAX } = {}) {
  const perto = { ...pista, armadilhas: pista.armadilhas.filter((a) => Math.abs(a.sala - sala) <= 1) }
  const meta = (sala + 1) * LARGO + (sala + 1 === pista.roteiro.length ? -1.6 : 0.3)
  const j0 = nascer(sala)
  const vistos = new Set()
  const filas = [] // by distance to go, a few at a time from the best
  const guardar = (n) => {
    const d = Math.max(0, Math.floor((meta - n.j.x) * 2 + n.q * 0.25))
    ;(filas[d] ??= []).push(n)
  }
  guardar({ j: j0, t: inicio, q: 0, de: null, m: null })
  for (let feitos = 0; feitos < max; ) {
    const f = filas.find((f) => f?.length)
    if (!f) return null
    const n = f.pop()
    for (const m of MEXE) {
      if (m.b === "segura" && !n.j.pulando) continue
      if (m.b === "pula" && !(n.j.chao || n.j.coiote > 0)) continue
      if (m.b === "arranca" && (!n.j.arrancos || !m.dx)) continue
      const j = { ...n.j }
      let t = n.t
      for (let i = 0; i < DECIDE && !j.morto; i++, t += PASSO) passo(perto, j, { dx: m.dx, pulo: m.b === "pula" || m.b === "segura", pulou: m.b === "pula" && !i, arrancou: m.b === "arranca" && !i }, t, FOLGA)
      feitos++
      if (j.morto || j.x < sala * LARGO - 1) continue
      const no = { j, t, q: n.q + 1, de: n, m }
      if (j.x > meta && j.chao) {
        const l = []
        for (let k = no; k.m; k = k.de) l.push(k.m)
        return l.reverse()
      }
      const ced = Object.keys(j.pisados).join()
      const chave = [Math.round(j.x * 5), Math.round(j.y * 5), Math.round(j.vx / 3), Math.round(j.vy / 3), j.arrancos, +j.chao, +j.pulando, Math.round((t % CICLO) * 10), Math.ceil(j.embalo * 5), ced].join("|")
      if (vistos.has(chave)) continue
      vistos.add(chave)
      guardar(no)
    }
  }
  return null
}
/** Whether the room of a trap just put there (and the next one, its hammer may reach) still has a way through. */
export const passa = (pista, sala) => [sala - 1, sala, sala + 1].every((s) => s < 0 || s >= pista.roteiro.length || caminho(pista, s))
