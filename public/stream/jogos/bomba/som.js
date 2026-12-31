// The São João's sound, all made here: a forró of the channel's own (zabumba, triangle, accordion), the wick's hiss, the
// bang and the fireworks.
export function sonsDoArraial(som) {
  const { ctx, tom, chiado, nota, bumbo, agora, efeitos, no, acaso } = som
  // the fire never stops crackling
  const estalo = setInterval(() => ctx.state === "running" && Math.random() < 0.6 && chiado(agora() + acaso(0, 0.2), 0.03, { freq: acaso(1500, 5000), tipo: "bandpass", q: 3, ganho: acaso(0.02, 0.07) }), 260)
  // the wick: a hiss held while it burns
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  ruido.getChannelData(0).forEach((_, i, d) => (d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.02 ? 2.4 : 1)))
  const fonte = no("BufferSource", { buffer: ruido, loop: true })
  const chia = no("Gain", { gain: 0 })
  fonte.connect(no("BiquadFilter", { type: "bandpass", frequency: 5200, Q: 0.8 })).connect(chia).connect(efeitos)
  fonte.start()

  // the accordion: two reeds a hair apart, through its bellows
  const fole = (n, t, dur, em, g = 0.05) => {
    for (const d of [-9, 8]) tom(nota(n), t, dur, { tipo: "sawtooth", ganho: g, corte: 2300, detune: d, ataque: 0.02, em, eco: 0.12 })
    tom(nota(n + 12), t, dur, { tipo: "square", ganho: g * 0.18, corte: 3000, ataque: 0.02, em })
  }
  const triangulo = (t, em, solto) => {
    for (const [f, g] of [[4180, 1], [6310, 0.6], [9120, 0.35]]) tom(f, t, solto ? 0.3 : 0.05, { ganho: 0.026 * g, em, ataque: 0.001 })
  }
  // G mixolydian, eight bars of sixteenths, the baião's bass on 1, the "and" of 2
  const ACORDES = [[55, 59, 62, 65], [55, 59, 62, 65], [48, 55, 60, 64], [55, 59, 62, 65], [55, 59, 62, 65], [53, 57, 60, 65], [50, 57, 60, 66], [55, 59, 62, 67]]
  const TEMA = { 0: [74, 2], 2: [76, 1], 3: [77, 3], 6: [76, 2], 8: [74, 2], 10: [71, 2], 12: [74, 4], 16: [71, 2], 18: [72, 1], 19: [74, 3], 22: [72, 2], 24: [71, 2], 26: [67, 6], 32: [72, 2], 34: [74, 1], 35: [76, 3], 38: [79, 2], 40: [76, 2], 42: [72, 2], 44: [76, 4], 48: [74, 3], 51: [71, 3], 54: [67, 2], 56: [71, 8], 64: [74, 2], 66: [76, 1], 67: [77, 3], 70: [79, 2], 72: [77, 2], 74: [74, 2], 76: [71, 4], 80: [77, 3], 83: [76, 3], 86: [74, 2], 88: [72, 8], 96: [74, 2], 98: [72, 2], 100: [69, 2], 102: [66, 2], 104: [69, 2], 106: [72, 2], 108: [74, 4], 112: [71, 3], 115: [69, 3], 118: [67, 10] }
  const forro = (cheio) => (p, t, s, em) => {
    const b = p % 16
    const a = ACORDES[Math.floor(p / 16) % 8]
    if (b % 8 === 0 || b % 8 === 3) {
      bumbo(t, em, b % 8 ? 0.45 : 0.6)
      tom(nota(a[0] - 12), t, 0.24, { tipo: "triangle", ganho: 0.24, em })
    }
    if (b % 8 === 6) tom(nota(a[2] - 24), t, 0.2, { tipo: "triangle", ganho: 0.2, em })
    if (b % 4 === 2 || b % 8 === 5) chiado(t, 0.05, { freq: 1700, tipo: "bandpass", q: 1.2, ganho: 0.13, em }) // the zabumba's stick
    triangulo(t, em, b % 4 === 2)
    if ([2, 6, 7, 10, 14, 15].includes(b)) a.slice(1).forEach((n) => fole(n, t, s * 0.9, em, 0.022))
    const m = cheio && p % 256 < 128 ? TEMA[p % 128] : null
    if (m) fole(m[0], t, m[1] * s * 0.96, em, 0.055)
  }
  return {
    forro: () => som.laco("arraial", { bpm: 118, batida: forro(true), ganho: 0.42 }),
    /** While the bomb goes round: the rhythm alone, so the hiss is heard. */
    roda: () => som.laco("arraial-roda", { bpm: 126, batida: forro(false), ganho: 0.3 }),
    /** The wick, burning louder with `k` 0…1 (null: out). */
    pavio: (k) => chia.gain.setTargetAtTime(k === null ? 0 : 0.045 + 0.11 * k, ctx.currentTime, k === null ? 0.02 : 0.2),
    tique: (k) => tom(700 + 500 * k, agora(), 0.05, { tipo: "square", ganho: 0.05 + 0.06 * k, corte: 3000 }),
    passa: () => {
      const t = agora()
      chiado(t, 0.28, { freq: 700, ate: 3600, tipo: "bandpass", q: 1.6, ganho: 0.22, ataque: 0.1 })
    },
    pega: () => tom(190, agora(), 0.1, { tipo: "triangle", ganho: 0.35, ate: 90 }),
    certa(tamanho = 5) {
      const t = agora()
      for (let i = 0; i < Math.min(4, 1 + Math.floor(tamanho / 3)); i++) tom(nota([79, 83, 86, 91][i]), t + i * 0.05, 0.25, { tipo: "triangle", ganho: 0.2, eco: 0.35 })
    },
    negada: () => [0, 0.11].forEach((d) => tom(170, agora() + d, 0.09, { tipo: "sawtooth", ganho: 0.16, corte: 900 })),
    vida: () => [67, 71, 74, 79, 83].forEach((n, i) => fole(n + 12, agora() + i * 0.08, 0.3, efeitos, 0.08)),
    bum() {
      const t = agora()
      som.impacto()
      chiado(t, 0.12, { freq: 6000, ate: 900, ganho: 0.7 })
      chiado(t + 0.05, 1.5, { freq: 900, ate: 70, ganho: 0.6, eco: 0.7 })
      tom(70, t, 1.1, { tipo: "triangle", ganho: 0.8, ate: 26 })
      for (let i = 0; i < 26; i++) chiado(t + 0.2 + acaso(0, 1.1), 0.03, { freq: acaso(2000, 7000), tipo: "bandpass", q: 2, ganho: acaso(0.05, 0.2), eco: 0.5 })
    },
    /** Whoever is out goes up whistling. */
    voo: () => tom(420, agora(), 1.05, { ganho: 0.16, ate: 1900, ataque: 0.05, eco: 0.5, vibra: 40 }),
    queda: () => tom(1700, agora(), 0.7, { ganho: 0.13, ate: 260, ataque: 0.03, eco: 0.4 }),
    palha: () => chiado(agora(), 0.5, { freq: 2400, ate: 500, ganho: 0.4, ataque: 0.01 }),
    foguete() {
      const t = agora()
      tom(500, t, 0.5, { ganho: 0.07, ate: 2100, ataque: 0.05 })
      tom(120, t + 0.55, 0.5, { ganho: 0.3, ate: 40, eco: 0.8 })
      for (let i = 0; i < 18; i++) chiado(t + 0.6 + acaso(0, 0.8), 0.03, { freq: acaso(3000, 8000), tipo: "bandpass", q: 2, ganho: acaso(0.03, 0.1), eco: 0.6 })
    },
    fechar: () => (clearInterval(estalo), fonte.stop(), chia.disconnect()),
  }
}
