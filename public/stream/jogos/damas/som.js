// The draughts' sounds, made here: bottle caps on the concrete table, the clock's button, and a quiet choro of the
// channel's own (a guitar's bass and chords, a pandeiro and a flute) that leaves room for the talk.
export function sonsDaPraca(som) {
  const { tom, chiado, nota, agora, acaso, efeitos } = som
  const violao = (n, t, em, g = 0.1, dur = 0.5) => {
    tom(nota(n), t, dur, { tipo: "triangle", ganho: g, em, ataque: 0.003, eco: 0.2 })
    tom(nota(n) * 2, t, dur * 0.4, { ganho: g * 0.3, em, ataque: 0.002 })
  }
  const flauta = (n, t, dur, em, g = 0.05) => {
    tom(nota(n), t, dur, { ganho: g, vibra: 14, ataque: 0.04, em, eco: 0.6 })
    chiado(t, dur * 0.7, { freq: nota(n) * 2, tipo: "bandpass", q: 6, ganho: g * 0.25, ataque: 0.03, em })
  }
  // eight bars of 2/4 (sixteenths): G, E7, Am, D7, G, C, G/D D7, G
  const BAIXO = [[43, 47], [40, 44], [45, 48], [38, 42], [43, 47], [48, 40], [38, 42], [43, 38]]
  const ACORDE = [[59, 62, 67], [56, 62, 64], [60, 64, 69], [60, 66, 69], [59, 62, 67], [60, 64, 67], [60, 66, 69], [59, 62, 67]]
  const MEL = { 0: [74, 2], 3: [71, 1], 4: [74, 2], 6: [79, 2], 8: [76, 3], 11: [74, 1], 12: [71, 4], 16: [72, 2], 19: [69, 1], 20: [72, 2], 22: [76, 2], 24: [74, 6], 32: [74, 2], 35: [71, 1], 36: [74, 2], 38: [83, 2], 40: [81, 3], 43: [79, 1], 44: [76, 4], 48: [74, 2], 50: [72, 2], 52: [69, 2], 54: [66, 2], 56: [67, 7] }
  const choro = (p, t, s, em) => {
    const c = Math.floor(p / 8) % 8
    const b = p % 8
    if (b === 0 || b === 4) violao(BAIXO[c][b / 4], t, em, 0.16, 0.7)
    if (b === 2 || b === 3 || b === 6) for (const n of ACORDE[c]) violao(n, t + (n % 3) * 0.004, em, 0.045, 0.22)
    // the pandeiro: its skin on the beat, its jingles on all the others
    if (b === 0 || b === 5) tom(b ? 130 : 92, t, 0.14, { ganho: 0.14, ate: 60, em })
    chiado(t, 0.035, { freq: 7200, tipo: "highpass", ganho: b % 4 === 2 ? 0.045 : 0.02, em, ataque: 0.001 })
    // the tune rests every other time round
    const m = p % 128 < 64 ? MEL[p % 64] : null
    if (m) flauta(m[0], t, m[1] * s * 0.95, em)
  }
  const tampa = (t, g, f = acaso(0.92, 1.1)) => {
    chiado(t, 0.03, { freq: 3600 * f, tipo: "bandpass", q: 2.5, ganho: 0.55 * g, ataque: 0.001 })
    tom(1750 * f, t, 0.055, { tipo: "triangle", ganho: 0.16 * g, ataque: 0.001 })
    tom(4250 * f, t, 0.035, { ganho: 0.07 * g, ataque: 0.001 })
    tom(190 * f, t, 0.06, { ganho: 0.25 * g, ate: 110, ataque: 0.001 })
  }
  return {
    musica: (g = 0.3) => som.laco("choro", { bpm: 76, batida: choro, ganho: g, entra: 1.5 }),
    peca(tomou) {
      const t = agora()
      tampa(t, 1)
      if (tomou) tampa(t + 0.06, 0.6, 1.25)
    },
    relogio() {
      const t = agora()
      chiado(t, 0.03, { freq: 2600, tipo: "bandpass", q: 4, ganho: 0.25, ataque: 0.001 })
      tom(1300, t + 0.03, 0.04, { tipo: "square", ganho: 0.03, corte: 3000 })
    },
    coroa() {
      const t = agora()
      ;[79, 83, 86, 91].forEach((n, i) => tom(nota(n), t + i * 0.075, 0.55, { tipo: "triangle", ganho: 0.15, eco: 0.5, em: efeitos }))
    },
    tempo: () => som.tique(true),
  }
}
