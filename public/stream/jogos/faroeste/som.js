// The western's sound, all made here: the wind, a tune of its own whistled over a guitar, the paces with spurs, the
// silence and its heart, the church bell, the shot, and what goes bump (a crow, a bottle, a sneeze, a cricket).
export function sonsDoOeste(som) {
  const { ctx, tom, chiado, nota, bumbo, agora, efeitos, no, acaso } = som
  // the wind never stops
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  ruido.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1))
  const fonte = no("BufferSource", { buffer: ruido, loop: true })
  const filtro = no("BiquadFilter", { type: "bandpass", frequency: 420, Q: 1.6 })
  const sopro = no("Gain", { gain: 0.05 })
  const lfo = no("Oscillator", { frequency: 0.13 })
  const lfo2 = no("Oscillator", { frequency: 0.31 })
  lfo.connect(no("Gain", { gain: 170 })).connect(filtro.frequency)
  lfo2.connect(no("Gain", { gain: 0.022 })).connect(sopro.gain)
  fonte.connect(filtro).connect(sopro).connect(efeitos)
  for (const x of [fonte, lfo, lfo2]) x.start()

  const corda = (n, t, em, g = 0.12, dur = 0.5) => {
    // a plucked string: a bright pick, a body that dies fast
    tom(nota(n), t, dur, { tipo: "sawtooth", ganho: g, corte: 1500, em, eco: 0.18 })
    tom(nota(n), t, dur * 0.8, { tipo: "triangle", ganho: g * 0.8, em })
    chiado(t, 0.02, { freq: 3200, tipo: "bandpass", q: 1, ganho: g * 0.5, em })
  }
  const assobio = (n, t, dur, em, g = 0.1) => {
    tom(nota(n), t, dur, { ganho: g, vibra: 26, ataque: 0.05, em, eco: 0.9, ate: nota(n) * 0.997 })
    chiado(t, dur * 0.7, { freq: nota(n) * 2, tipo: "bandpass", q: 14, ganho: g * 0.22, ataque: 0.06, em, eco: 0.4 })
  }
  // D minor, eight bars of sixteenths; the tune is the channel's own
  const ACORDES = [[50, 57, 62, 65], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [50, 57, 62, 65], [43, 55, 58, 62], [45, 52, 57, 61], [50, 57, 62, 65]]
  const MELODIA = { 0: [81, 3], 3: [86, 5], 8: [84, 2], 10: [81, 6], 16: [77, 4], 20: [79, 2], 22: [81, 10], 32: [82, 4], 36: [81, 2], 38: [77, 8], 48: [79, 4], 52: [76, 4], 56: [79, 6], 64: [81, 3], 67: [86, 5], 72: [89, 3], 75: [88, 1], 76: [86, 4], 80: [82, 6], 86: [79, 2], 88: [82, 6], 96: [81, 6], 102: [79, 1], 103: [77, 1], 104: [76, 8], 112: [74, 14] }
  const tema = (p, t, s, em) => {
    const a = ACORDES[Math.floor(p / 16) % 8]
    const b = p % 16
    // the gallop: low string, then the brush
    if (b % 8 === 0) corda(a[0], t, em, 0.16, 0.7)
    if (b % 8 === 4) corda(a[1], t, em, 0.11, 0.5)
    if ([2, 3, 6, 7].includes(b % 8)) a.slice(1).forEach((n, i) => corda(n + (b % 8 > 4 ? 12 : 0), t + i * 0.008, em, b % 4 === 3 ? 0.035 : 0.055, 0.18))
    if (b % 8 === 0) bumbo(t, em, 0.22)
    if (b % 4 === 2) chiado(t, 0.05, { freq: 6500, tipo: "highpass", ganho: 0.035, em })
    const m = p % 256 < 128 ? MELODIA[p % 128] : null
    if (m) assobio(m[0], t, m[1] * s * 1.05, em)
  }
  let alarme = 0
  const cada = (ms, f) => {
    clearInterval(alarme)
    alarme = setInterval(f, ms)
    f()
  }
  const cala = () => clearInterval(alarme)
  const coracao = (g = 0.35) => {
    const t = agora()
    tom(62, t, 0.16, { ganho: g, ate: 38 })
    tom(56, t + 0.2, 0.18, { ganho: g * 0.7, ate: 34 })
  }
  const sinoEm = (t, f = 392, g = 0.3) => {
    for (const [k, v, d] of [[0.5, 0.5, 5], [1, 1, 3.6], [1.19, 0.55, 2.6], [1.56, 0.3, 2], [2, 0.5, 1.8], [2.66, 0.25, 1.2], [3.76, 0.16, 0.7]]) tom(f * k, t, d, { ganho: g * v, eco: 0.5, ataque: 0.002 })
    chiado(t, 0.05, { freq: 3000, tipo: "bandpass", q: 1, ganho: g * 0.8 })
  }
  return {
    tema(g = 0.5) {
      cala()
      som.laco("oeste", { bpm: 104, batida: tema, ganho: g })
    },
    /** Back to back: one low string and a snare far away. */
    tensao() {
      cala()
      som.pararLaco(0.5)
      const t = agora()
      ;[38, 45, 50].forEach((n, i) => corda(n, t + i * 0.05, efeitos, 0.2, 2.2))
      assobio(74, t + 0.25, 1.6, efeitos, 0.09)
    },
    passo() {
      const t = agora()
      chiado(t, 0.13, { freq: 700, ate: 260, tipo: "bandpass", q: 0.8, ganho: 0.4 })
      tom(90, t, 0.12, { ganho: 0.35, ate: 45 })
      for (const [i, f] of [3900, 5100, 4400].entries()) tom(f * acaso(0.97, 1.03), t + 0.05 + i * 0.028, 0.09, { ganho: 0.028, eco: 0.3 })
    },
    virada() {
      const t = agora()
      chiado(t, 0.35, { freq: 500, ate: 1500, tipo: "bandpass", q: 0.9, ganho: 0.3, ataque: 0.1 })
      corda(50, t + 0.3, efeitos, 0.22, 1.4)
      corda(56, t + 0.3, efeitos, 0.16, 1.4)
    },
    coldre(k) {
      const t = agora()
      corda(k ? 53 : 50, t, efeitos, 0.24, 1.2)
      corda(k ? 59 : 57, t + 0.12, efeitos, 0.14, 1)
      chiado(t + 0.25, 0.18, { freq: 1300, ate: 700, tipo: "bandpass", q: 3, ganho: 0.1, ataque: 0.05 })
    },
    olhar() {
      const t = agora()
      ;[62, 63, 69].forEach((n, i) => tom(nota(n), t + i * 0.04, 1.9, { tipo: "sawtooth", ganho: 0.05, corte: 1900, ataque: 0.5, vibra: 20, eco: 0.6 }))
      assobio(86, t + 0.1, 0.5, efeitos, 0.1)
      assobio(87, t + 0.7, 1.1, efeitos, 0.11)
    },
    /** Only the wind and a heart (`tudo`: not even it). */
    silencio(tudo = false) {
      som.pararLaco(0.2)
      if (tudo) return cala()
      cada(950, () => coracao())
    },
    sino() {
      cala()
      const t = agora()
      sinoEm(t, 392, 0.34)
      sinoEm(t + 0.62, 392, 0.24)
    },
    lenta(seg) {
      const t = agora()
      tom(48, t, seg, { tipo: "sawtooth", ganho: 0.16, corte: 260, ataque: seg * 0.8, ate: 70 })
      chiado(t, seg, { freq: 300, ate: 2600, tipo: "bandpass", q: 2, ganho: 0.12, ataque: seg * 0.9 })
    },
    tique: () => tom(1900, agora(), 0.03, { tipo: "square", ganho: 0.05, corte: 5000 }),
    tiro() {
      const t = agora()
      chiado(t, 0.09, { freq: 7500, ate: 1500, ganho: 0.85, eco: 0.5, ataque: 0.001 })
      chiado(t + 0.01, 0.6, { freq: 1500, ate: 120, ganho: 0.6, eco: 0.9 })
      tom(150, t, 0.3, { ganho: 0.9, ate: 36, ataque: 0.001 })
      // off a rock somewhere
      tom(3100, t + 0.09, 0.55, { ganho: 0.05, ate: 900, vibra: 60, eco: 0.6 })
      for (const [d, g] of [[0.34, 0.12], [0.7, 0.05]]) chiado(t + d, 0.4, { freq: 700, ate: 160, ganho: g, eco: 0.8 })
    },
    baque() {
      const t = agora()
      tom(110, t, 0.28, { ganho: 0.6, ate: 38 })
      chiado(t, 0.35, { freq: 900, ate: 200, ganho: 0.35, ataque: 0.004 })
    },
    corvo() {
      const t = agora()
      for (const d of [0, 0.34, 0.68]) {
        tom(620, t + d, 0.24, { tipo: "sawtooth", ganho: 0.15, ate: 430, corte: 2300, vibra: 180, eco: 0.4 })
        chiado(t + d, 0.22, { freq: 1500, tipo: "bandpass", q: 3, ganho: 0.25, ataque: 0.02, eco: 0.3 })
      }
      for (let i = 0; i < 12; i++) chiado(t + 0.1 + i * 0.13, 0.07, { freq: 500, tipo: "bandpass", q: 1, ganho: 0.14, ataque: 0.02 })
    },
    vidro() {
      const t = agora()
      chiado(t, 0.12, { freq: 5200, tipo: "highpass", ganho: 0.4, ataque: 0.001 })
      for (let i = 0; i < 9; i++) tom(acaso(2300, 6200), t + acaso(0, 0.32), acaso(0.08, 0.3), { ganho: 0.05, eco: 0.4 })
    },
    espirro() {
      const t = agora()
      chiado(t - 0.01, 0.35, { freq: 900, ate: 2600, tipo: "bandpass", q: 2, ganho: 0.12, ataque: 0.3 })
      chiado(t + 0.38, 0.2, { freq: 3400, ate: 900, tipo: "bandpass", q: 0.9, ganho: 0.6, ataque: 0.004, eco: 0.3 })
      tom(420, t + 0.38, 0.18, { tipo: "sawtooth", ganho: 0.16, ate: 210, corte: 1500 })
    },
    grilo() {
      const t = agora()
      for (let g = 0; g < 3; g++) for (let i = 0; i < 5; i++) tom(4300, t + 0.3 + g * 0.9 + i * 0.055, 0.035, { ganho: 0.05 })
    },
    vitoria() {
      const t = agora()
      ;[[62, 65, 69], [62, 65, 69], [65, 69, 74], [67, 71, 74], [69, 74, 78, 81]].forEach((ac, i) => {
        const em = t + [0, 0.2, 0.4, 0.7, 1.0][i]
        for (const n of ac) tom(nota(n), em, i === 4 ? 1.8 : 0.26, { tipo: "sawtooth", ganho: 0.09, corte: 2400, eco: 0.5, ataque: 0.015, vibra: i === 4 ? 9 : 0 })
        bumbo(em, efeitos, 0.5)
      })
      sinoEm(t + 1.0, 587, 0.14)
      setTimeout(() => this.tema(0.55), 2600)
    },
    fechar() {
      cala()
      for (const x of [fonte, lfo, lfo2]) x.stop()
    },
  }
}
