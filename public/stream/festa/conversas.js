// The guests' conversations (festa.html; Luan, 2026-12-14: a dialogue scene per character, "padronizado e
// aleatório, não relacionado com as mensagens do chat"): now and then two guests near each other, both settled in their
// places, talk: one of textos.js's CONVERSAS, a line each in turns, in the same balloons as the chat's lines. Pairs the
// camera sees go first. A real line from the chat over one of them simply takes the balloon.
import { CONVERSAS } from "./textos.js"

const PERTO = 1.9 // m between the two
const ATE = 2 // conversations at once

export function criarConversas(gente, { cada = [10, 18] } = {}) {
  const ativas = []
  let proxima = 6
  let saco = []
  const tirar = () => {
    if (!saco.length) saco = CONVERSAS.map((_, i) => i).sort(() => Math.random() - 0.5)
    return CONVERSAS[saco.pop()]
  }
  const livre = (p) =>
    p.carregado && !p.saindo && p.estado === "no_lugar" && !p.lugar?.agua && p.lugar?.acao !== "pingpong" && !(p.fala && performance.now() / 1000 < p.fala.ate) && !ativas.some((c) => c.a === p || c.b === p)

  function par() {
    const todos = [...gente.pessoas.values()].filter(livre)
    const pares = []
    for (let i = 0; i < todos.length; i++)
      for (let j = i + 1; j < todos.length; j++) {
        const a = todos[i], b = todos[j]
        if (Math.hypot(a.x - b.x, a.z - b.z) < PERTO) pares.push([a, b, (a.nivel === 2 ? 0 : 20) + (b.nivel === 2 ? 0 : 20) + a.dist + b.dist])
      }
    if (!pares.length) return null
    pares.sort((x, y) => x[2] - y[2])
    // among the best few, at random
    return pares[Math.floor(Math.random() * Math.min(3, pares.length))]
  }

  function atualizar(t) {
    if (t > proxima && ativas.length < ATE) {
      proxima = t + cada[0] + Math.random() * (cada[1] - cada[0])
      const p = par()
      if (p) {
        const [a, b] = Math.random() < 0.5 ? [p[0], p[1]] : [p[1], p[0]]
        const falas = tirar()
        // they stay put until it's over
        for (const q of [a, b]) q.ate = Math.max(q.ate, t + falas.length * 3.8 + 3)
        ativas.push({ a, b, falas, i: 0, quando: t })
      }
    }
    for (const c of [...ativas]) {
      if (t < c.quando) continue
      const quem = c.i % 2 ? c.b : c.a
      const texto = c.falas[c.i]
      // someone left or got up: it's over
      if (!texto || quem.saindo || quem.estado !== "no_lugar" || !gente.pessoas.has(quem.login)) {
        ativas.splice(ativas.indexOf(c), 1)
        continue
      }
      gente.falou(quem.login, texto)
      c.i++
      c.quando = t + Math.min(4.2, 2.2 + texto.length / 22)
    }
  }
  return { atualizar, ativas }
}
