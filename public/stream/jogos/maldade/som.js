// The Pista da maldade's sound, made here over the games' desk (jogos/som.js): a tense walking bass for the run, and
// each trap's own noise, so he hears who's coming.
export function sonsDaPista(som) {
  const { tom, chiado, nota, bumbo, caixa, prato, agora } = som
  const BAIXO = [40, null, 40, 43, null, 40, null, 46, 45, null, 45, 43, null, 38, null, 39]
  const TEMA = { 0: 64, 3: 67, 6: 70, 8: 69, 12: 67, 16: 64, 19: 63, 22: 64, 32: 64, 35: 67, 38: 72, 40: 70, 44: 69, 48: 67, 50: 66, 52: 67, 56: 63 }
  const corrida = (cheia) => (p, t, s, em) => {
    const b = p % 16
    const n = BAIXO[b]
    if (n) tom(nota(n), t, s * 1.5, { tipo: "sawtooth", ganho: 0.2, corte: 620, em })
    if (b % 4 === 0) bumbo(t, em, 0.55)
    if (b % 8 === 4) caixa(t, em, 0.16)
    if (b % 2) prato(t, em, 0.045)
    const m = cheia && p % 128 >= 64 ? TEMA[p % 64] : null
    if (m) tom(nota(m + 12), t, s * 2.2, { tipo: "square", ganho: 0.045, corte: 2400, em, eco: 0.25, vibra: 9 })
  }
  return {
    correr: () => som.laco("pista", { bpm: 132, batida: corrida(true), ganho: 0.42 }),
    armar: () => som.laco("pista-armar", { bpm: 104, batida: corrida(false), ganho: 0.34 }),
    pulo: () => tom(300, agora(), 0.15, { tipo: "triangle", ganho: 0.2, ate: 640 }),
    pouso: () => chiado(agora(), 0.07, { freq: 420, ganho: 0.16 }),
    arranco: () => chiado(agora(), 0.22, { freq: 900, ate: 5200, tipo: "bandpass", q: 1.1, ganho: 0.3 }),
    mola() {
      const t = agora()
      tom(150, t, 0.42, { tipo: "triangle", ganho: 0.4, ate: 760, vibra: 90 })
    },
    joga: () => chiado(agora(), 0.3, { freq: 500, ate: 2200, tipo: "bandpass", q: 1.6, ganho: 0.2, ataque: 0.05 }),
    splat(g = 1) {
      const t = agora()
      chiado(t, 0.2, { freq: 1100, ate: 180, ganho: 0.5 * g })
      tom(190, t, 0.13, { ganho: 0.35 * g, ate: 70 })
    },
    tique: (forte) => tom(forte ? 1320 : 880, agora(), 0.07, { tipo: "square", ganho: forte ? 0.16 : 0.09, corte: 3600 }),
    cede() {
      const t = agora()
      for (let i = 0; i < 4; i++) chiado(t + i * 0.045, 0.05, { freq: 1500 + i * 400, tipo: "bandpass", q: 2, ganho: 0.28 })
    },
    espinho: (g) => tom(1900, agora(), 0.09, { tipo: "sawtooth", ganho: 0.12 * g, ate: 3200, corte: 6000 }),
    tiro(g) {
      const t = agora()
      tom(150, t, 0.25, { ganho: 0.5 * g, ate: 45 })
      chiado(t, 0.16, { freq: 1400, ate: 200, ganho: 0.35 * g })
    },
    vulto: (g) => chiado(agora(), 0.5, { freq: 260, ate: 900, tipo: "bandpass", q: 1.5, ganho: 0.2 * g, ataque: 0.2 }),
    pancada() {
      const t = agora()
      tom(210, t, 0.22, { tipo: "square", ganho: 0.28, ate: 50, corte: 1200 })
      chiado(t, 0.16, { freq: 3200, ate: 300, ganho: 0.5 })
    },
    armou: (i) => {
      const t = agora()
      tom(nota(55 + (i % 5) * 2), t, 0.12, { tipo: "square", ganho: 0.11, corte: 1500 })
      chiado(t, 0.05, { freq: 2400, tipo: "bandpass", q: 2, ganho: 0.2 })
    },
    sala: () => [67, 72, 76].forEach((n, i) => tom(nota(n), agora() + i * 0.06, 0.3, { tipo: "triangle", ganho: 0.16, eco: 0.4 })),
  }
}
