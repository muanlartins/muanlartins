// The studio's sound, all made here: a light swing for a room at work (a walking bass, brushes on the snare, a soft
// piano), the charcoal's scratch under each stroke, the guesses' little plucks and the curtain of the exhibition.
export function sonsDoAtelie(som) {
  const { ctx, tom, chiado, nota, bumbo, agora, efeitos, no, acaso } = som
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  ruido.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1))
  const fonte = no("BufferSource", { buffer: ruido, loop: true })
  const risco = no("Gain", { gain: 0 })
  const filtro = no("BiquadFilter", { type: "bandpass", frequency: 2400, Q: 1.1 })
  fonte.connect(filtro).connect(risco).connect(efeitos)
  fonte.start()

  // eight bars of a turnaround in F, swung
  const ACORDES = [[53, 57, 60, 64], [50, 53, 57, 60], [55, 58, 62, 65], [48, 52, 58, 62], [57, 60, 64, 67], [50, 54, 60, 63], [55, 58, 62, 65], [48, 52, 58, 63]]
  const TEMA = { 0: [72, 3], 6: [69, 2], 12: [65, 4], 18: [67, 2], 22: [69, 4], 32: [70, 3], 38: [67, 2], 44: [62, 4], 50: [64, 2], 54: [67, 6], 64: [72, 2], 67: [74, 2], 70: [76, 3], 76: [72, 4], 82: [69, 3], 86: [66, 4], 96: [70, 2], 99: [69, 2], 102: [67, 3], 108: [65, 3], 112: [64, 4], 118: [60, 6] }
  const swing = (cheio) => (p, t0, s, em) => {
    const b = p % 16
    const t = b % 4 === 2 ? t0 + s * 0.66 : t0
    const a = ACORDES[Math.floor(p / 16) % 8]
    if (b % 4 === 0) {
      const linha = [a[0], a[1], a[2], a[0] + (b === 12 ? 11 : 0)][b / 4] - 12
      tom(nota(linha), t, 0.34, { tipo: "triangle", ganho: 0.3, em, ataque: 0.01 })
      chiado(t, 0.2, { freq: 3200, tipo: "bandpass", q: 0.5, ganho: b % 8 ? 0.055 : 0.03, ataque: 0.03, em })
    }
    if (b % 4 === 2) chiado(t, 0.05, { freq: 7500, tipo: "highpass", ganho: 0.03, em })
    if (b === 6 || b === 14 || (b === 0 && cheio)) a.slice(1).forEach((n, i) => tom(nota(n + 12), t + i * 0.008, 0.32, { tipo: "triangle", ganho: 0.05, em, eco: 0.2 }))
    const m = cheio && p % 256 < 128 ? TEMA[p % 128] : null
    if (m) tom(nota(m[0]), b % 4 === 2 ? t : t0, m[1] * s * 1.1, { tipo: "sine", ganho: 0.13, em, eco: 0.35, vibra: 7, ataque: 0.02 })
  }
  let ate = 0
  return {
    swing: () => som.laco("atelie", { bpm: 120, batida: swing(true), ganho: 0.5 }),
    trabalho: () => som.laco("atelie-calmo", { bpm: 112, batida: swing(false), ganho: 0.62 }),
    /** A stroke going by: the scratch rises and falls off by itself. */
    risca(forca = 0.5) {
      const t = ctx.currentTime
      filtro.frequency.setTargetAtTime(1800 + acaso(0, 1500), t, 0.05)
      if (t < ate - 0.05) return
      ate = t + 0.14
      risco.gain.cancelScheduledValues(t)
      risco.gain.setTargetAtTime(0.03 + 0.06 * forca, t, 0.02)
      risco.gain.setTargetAtTime(0, t + 0.14, 0.06)
    },
    balde: () => (som.espuma(0.35), tom(320, agora(), 0.25, { ganho: 0.12, ate: 120 })),
    apaga: () => chiado(agora(), 0.35, { freq: 900, ate: 3800, tipo: "bandpass", q: 0.8, ganho: 0.22, ataque: 0.1 }),
    palpite: () => tom(nota(64 + Math.floor(acaso(0, 5)) * 2), agora(), 0.07, { tipo: "triangle", ganho: 0.07 }),
    perto: () => [67, 68, 67].forEach((n, i) => tom(nota(n), agora() + i * 0.09, 0.12, { tipo: "triangle", ganho: 0.13 })),
    acertou: (n = 0) => [72, 76, 79, 84].forEach((k, i) => tom(nota(k + Math.min(6, n)), agora() + i * 0.06, 0.35, { tipo: "triangle", ganho: 0.18, eco: 0.4 })),
    letra: () => (tom(nota(88), agora(), 0.5, { ganho: 0.12, eco: 0.6 }), tom(nota(95), agora() + 0.07, 0.5, { ganho: 0.08, eco: 0.6 })),
    pano: () => chiado(agora(), 0.9, { freq: 500, ate: 2600, tipo: "bandpass", q: 0.7, ganho: 0.3, ataque: 0.3, eco: 0.3 }),
    corda: () => [0, 0.12, 0.24].forEach((d) => tom(acaso(150, 190), agora() + d, 0.06, { tipo: "square", ganho: 0.05, corte: 700 })),
    batuque: () => bumbo(agora(), efeitos, 0.4),
    fechar: () => (fonte.stop(), risco.disconnect()),
  }
}
