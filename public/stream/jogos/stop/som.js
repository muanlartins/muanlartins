// The newsroom's sound, all made here: typewriters, the split-flap board, the bell, the press; a brushed swing underneath.
export function sonsDaRedacao(som) {
  const { tom, chiado, nota, agora, acaso, efeitos } = som
  const baixo = [38, 41, 43, 44, 45, 43, 41, 40, 43, 47, 50, 52, 53, 50, 47, 45]
  const acordes = [[60, 65, 69, 72], [59, 65, 69, 74]]
  const swing = (cheio) => (p, t, s, em) => {
    const b = p % 16
    const atraso = b % 4 === 2 ? s * 0.66 : 0
    if (b % 4 === 0) tom(nota(baixo[(p / 4) % 16]), t, 0.34, { tipo: "triangle", ganho: 0.24, em, ataque: 0.01 })
    if (b % 8 === 4) chiado(t, 0.16, { freq: 2600, tipo: "bandpass", q: 0.6, ganho: 0.06, em, ataque: 0.04 })
    if (b % 4 === 0 || b % 8 === 6) chiado(t + (b % 8 === 6 ? s * 0.66 : 0), 0.05, { freq: 7600, tipo: "highpass", ganho: 0.035, em })
    if (cheio && (b === 6 || b === 12) && Math.floor(p / 16) % 2 === (b === 6 ? 0 : 1)) acordes[Math.floor(p / 64) % 2].forEach((n) => tom(nota(n), t + atraso, 0.3, { tipo: "sine", ganho: 0.07, em, eco: 0.3, vibra: 6 }))
  }
  const batida = (g = 1, t = agora()) => {
    chiado(t, 0.022, { freq: acaso(2400, 4300), tipo: "bandpass", q: 1.6, ganho: 0.3 * g })
    tom(acaso(190, 300), t, 0.03, { tipo: "square", ganho: 0.05 * g, corte: 1400 })
  }
  return {
    swing: () => som.laco("redacao", { bpm: 132, batida: swing(true), ganho: 0.5 }),
    /** While they write: the bass and the brushes alone, faster. */
    pressa: () => som.laco("redacao-pressa", { bpm: 152, batida: swing(false), ganho: 0.42 }),
    tecla: batida,
    linha() {
      // the end of a line: the bell and the carriage
      const t = agora()
      tom(2093, t, 0.7, { ganho: 0.08, eco: 0.4, ataque: 0.001 })
      for (let i = 0; i < 9; i++) chiado(t + 0.2 + i * 0.022, 0.014, { freq: 3100, tipo: "bandpass", q: 3, ganho: 0.1 })
    },
    palheta: () => chiado(agora(), 0.035, { freq: acaso(1100, 1700), tipo: "bandpass", q: 1.3, ganho: 0.3 }),
    caiu() {
      const t = agora()
      chiado(t, 0.09, { freq: 900, ganho: 0.6 })
      tom(120, t, 0.4, { tipo: "triangle", ganho: 0.55, ate: 48 })
      tom(1568, t + 0.02, 1, { ganho: 0.12, eco: 0.5, ataque: 0.001 })
    },
    categoria: (i) => (batida(1.2), tom(nota(67 + [0, 3, 5, 7, 10][i % 5]), agora(), 0.35, { tipo: "triangle", ganho: 0.14, eco: 0.3 })),
    /** STOP!: the night editor's bell, held. */
    stop() {
      const t = agora()
      som.impacto()
      for (let i = 0; i < 22; i++) for (const [f, g] of [[1760, 0.1], [2637, 0.06], [4120, 0.03]]) tom(f, t + i * 0.055, 0.1, { ganho: g, ataque: 0.001, eco: 0.2 })
    },
    carimbo(bom) {
      const t = agora()
      chiado(t, 0.06, { freq: bom ? 1500 : 700, ganho: 0.5 })
      tom(bom ? 150 : 95, t, 0.16, { tipo: "triangle", ganho: 0.5, ate: 50 })
      if (bom) tom(1318, t + 0.03, 0.4, { ganho: 0.07, eco: 0.4 })
    },
    voto: () => tom(260, agora(), 0.07, { tipo: "sawtooth", ganho: 0.06, ate: 170, corte: 900 }),
    prensa() {
      const t = agora()
      for (let i = 0; i < 14; i++) chiado(t + i * 0.075, 0.05, { freq: i % 2 ? 620 : 1100, tipo: "bandpass", q: 1, ganho: 0.25, em: efeitos })
      chiado(t + 1, 0.5, { freq: 3000, ate: 500, ganho: 0.3 })
    },
    papel: () => chiado(agora(), 0.3, { freq: 3400, ate: 1200, tipo: "bandpass", q: 0.8, ganho: 0.16, ataque: 0.06 }),
  }
}
