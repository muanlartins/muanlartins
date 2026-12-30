// The temple's sound, all made here: the night (crickets, a wind bell), a festival tune of its own on plucked strings and
// a bamboo flute over the drums, the three beats, the shout, and the ink.
export function sonsDoTemplo(som) {
  const { tom, chiado, nota, agora, efeitos, acaso } = som
  const taiko = (t, em, g = 0.6, f = 82) => {
    tom(f * 1.6, t, 0.55, { ganho: g, ate: f * 0.62, em, ataque: 0.002, eco: 0.35 })
    tom(f * 2.9, t, 0.16, { ganho: g * 0.3, ate: f * 1.4, em, ataque: 0.001 })
    chiado(t, 0.05, { freq: 900, ganho: g * 0.55, em, ataque: 0.001 })
  }
  const aro = (t, em, g = 0.2) => {
    chiado(t, 0.035, { freq: 2300, tipo: "bandpass", q: 3, ganho: g, em, ataque: 0.001 })
    tom(780, t, 0.04, { tipo: "triangle", ganho: g * 0.5, em, ataque: 0.001 })
  }
  const koto = (n, t, em, g = 0.13, dur = 0.9) => {
    tom(nota(n) * 1.012, t, dur, { tipo: "sawtooth", ate: nota(n), ganho: g, corte: 2100, em, eco: 0.3, ataque: 0.002 })
    tom(nota(n), t, dur * 1.2, { tipo: "triangle", ganho: g * 0.7, em, ataque: 0.002 })
    chiado(t, 0.015, { freq: 4200, tipo: "bandpass", q: 1, ganho: g * 0.6, em, ataque: 0.001 })
  }
  const flauta = (n, t, dur, em, g = 0.085) => {
    tom(nota(n) * 0.985, t, dur, { ate: nota(n), ganho: g, vibra: 32, ataque: 0.06, em, eco: 0.8 })
    tom(nota(n) * 2, t, dur * 0.8, { ganho: g * 0.14, vibra: 32, ataque: 0.07, em, eco: 0.5 })
    chiado(t, dur * 0.8, { freq: nota(n) * 1.5, tipo: "bandpass", q: 5, ganho: g * 0.4, ataque: 0.03, em, eco: 0.4 })
  }
  // the in scale on A (A B♭ D E F), eight bars; the tune is the channel's own
  const BAIXO = [57, 57, 53, 52, 57, 50, 52, 57]
  const KOTO = [0, 3, 6, 8, 11, 14]
  const ARP = [[69, 76, 77, 76, 74, 76], [69, 76, 81, 76, 77, 76], [65, 74, 77, 74, 77, 74], [64, 74, 76, 74, 70, 74], [69, 76, 77, 76, 74, 76], [62, 74, 77, 74, 69, 74], [64, 70, 76, 74, 76, 70], [69, 76, 81, 76, 69, 64]]
  const MEL = { 0: [81, 6], 6: [82, 2], 8: [81, 4], 12: [77, 4], 16: [76, 10], 28: [74, 2], 30: [76, 2], 32: [77, 6], 38: [81, 2], 40: [82, 6], 46: [81, 2], 48: [76, 14], 64: [81, 6], 70: [86, 2], 72: [88, 6], 78: [86, 2], 80: [82, 4], 84: [81, 4], 88: [77, 6], 94: [76, 2], 96: [74, 4], 100: [76, 4], 104: [70, 6], 110: [74, 2], 112: [69, 14] }
  const tema = (p, t, s, em) => {
    const c = Math.floor(p / 16) % 8
    const b = p % 16
    if (b === 0 || b === 10) taiko(t, em, b ? 0.32 : 0.5, 74)
    if (b === 6 || b === 14) taiko(t, em, 0.24, 108)
    if (b % 4 === 2) aro(t, em, 0.09)
    if (b === 13 || b === 15) aro(t, em, 0.05)
    if (b === 0) koto(BAIXO[c] - 12, t, em, 0.18, 1.4)
    const i = KOTO.indexOf(b)
    if (i >= 0) koto(ARP[c][i], t, em, 0.1)
    const m = p % 256 < 128 ? MEL[p % 128] : null
    if (m) flauta(m[0], t, m[1] * s * 1.05, em)
  }
  // the crickets never stop; a glass bell in the wind now and then
  const grilos = setInterval(() => {
    const t = agora()
    const f = acaso(4100, 4500)
    for (let i = 0; i < 4; i++) tom(f, t + i * 0.055, 0.04, { ganho: 0.008, em: efeitos })
    if (Math.random() < 0.12) for (const [k, g] of [[1, 0.03], [2.7, 0.015]]) tom(2350 * k, t + 0.3, 1.8, { ganho: g, eco: 0.8, em: efeitos })
  }, 900)
  let rufo = 0
  const parar = () => clearInterval(rufo)
  return {
    tema(g = 0.5) {
      parar()
      som.laco("templo", { bpm: 112, batida: tema, ganho: g })
    },
    /** While they pick: a low roll that closes in. */
    pensa(seg) {
      parar()
      som.pararLaco(0.4)
      const t0 = agora()
      let passo = 0
      const bate = () => {
        const q = Math.min(1, (agora() - t0) / seg)
        if (passo++ % Math.max(1, Math.round(3 - 2 * q)) === 0) taiko(agora() + 0.02, efeitos, 0.2 + 0.28 * q, passo % 2 ? 66 : 84)
      }
      rufo = setInterval(bate, 170)
      ;[57, 64, 65].forEach((n, i) => koto(n, t0 + i * 0.09, efeitos, 0.16, 1.8))
    },
    pronto(k) {
      const t = agora()
      aro(t, efeitos, 0.55)
      koto(k ? 76 : 69, t + 0.03, efeitos, 0.16, 0.8)
    },
    /** One of the three beats: 0, 1, 2 (the last one is the hit). */
    batida(i) {
      parar()
      const t = agora()
      taiko(t, efeitos, i === 2 ? 1.0 : 0.72, i === 2 ? 58 : 74)
      if (i === 2) {
        taiko(t + 0.012, efeitos, 0.6, 92)
        chiado(t, 0.5, { freq: 5200, ate: 500, ganho: 0.4, ataque: 0.001, eco: 0.5 })
      } else aro(t, efeitos, 0.25)
      // a crowd's syllable on it
      ;[1, 1.26, 1.5].forEach((k) => tom(190 * k, t, i === 2 ? 0.42 : 0.2, { tipo: "sawtooth", ganho: i === 2 ? 0.07 : 0.045, ate: 165 * k, corte: 1200, ataque: 0.02, eco: 0.3 }))
    },
    silencio() {
      parar()
      som.pararLaco(0.15)
    },
    pincel(dur = 0.35, g = 0.45) {
      const t = agora()
      chiado(t, dur, { freq: 900, ate: 3400, tipo: "bandpass", q: 0.7, ganho: g, ataque: dur * 0.35 })
      chiado(t + dur * 0.2, dur, { freq: 5200, ate: 2400, tipo: "bandpass", q: 1.2, ganho: g * 0.4, ataque: dur * 0.3 })
    },
    papel() {
      const t = agora()
      for (let i = 0; i < 9; i++) chiado(t + i * 0.045 + acaso(0, 0.02), 0.05, { freq: acaso(2200, 5200), tipo: "bandpass", q: 1.5, ganho: acaso(0.12, 0.3), ataque: 0.004 })
      tom(300, t + 0.4, 0.2, { ganho: 0.25, ate: 120 })
    },
    tesoura() {
      const t = agora()
      for (const d of [0, 0.17, 0.42]) {
        chiado(t + d, 0.1, { freq: 6400, ate: 3000, tipo: "bandpass", q: 2, ganho: 0.42, ataque: 0.02 })
        tom(3300, t + d + 0.08, 0.2, { ganho: 0.07, eco: 0.4, ataque: 0.001 })
        tom(4900, t + d + 0.08, 0.12, { ganho: 0.04, eco: 0.4, ataque: 0.001 })
      }
    },
    pedra() {
      const t = agora()
      tom(120, t, 0.5, { ganho: 0.95, ate: 32, ataque: 0.001 })
      chiado(t, 0.3, { freq: 1900, ate: 200, ganho: 0.7, ataque: 0.001, eco: 0.4 })
      for (let i = 0; i < 7; i++) chiado(t + 0.05 + acaso(0, 0.4), 0.05, { freq: acaso(500, 1600), tipo: "bandpass", q: 4, ganho: 0.18, ataque: 0.001 })
    },
    empate() {
      const t = agora()
      aro(t, efeitos, 0.5)
      aro(t + 0.12, efeitos, 0.5)
      koto(70, t + 0.05, efeitos, 0.2, 0.9)
      koto(69, t + 0.28, efeitos, 0.2, 1.2)
    },
    vitoria() {
      parar()
      const t = agora()
      ;[57, 64, 69, 76, 81].forEach((n, i) => koto(n, t + i * 0.07, efeitos, 0.22, 2))
      ;[0, 0.36, 0.72, 0.9, 1.08].forEach((d, i) => taiko(t + d, efeitos, 0.7, i % 2 ? 96 : 66))
      som.laco("templo", { bpm: 124, batida: tema, ganho: 0.55 })
    },
    fechar() {
      parar()
      clearInterval(grilos)
    },
  }
}
