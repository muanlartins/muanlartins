// The Sala de Análise's music (Luan, 2026-12-30: "uma música ambiente de fundo pro estúdio, como na terapia?"): a late
// sports round table's bed, made as it plays, no samples, so it may go into the VOD: a warm pad, a round bass, a soft
// kick, rim and shaker at 92 a minute, and a plucked figure with its echo that comes and goes. It follows the room:
//   "estudio"  everyone at the table: all of it
//   "analise"  the lights down over the table or the wall: the drums out, the pad and a slow pulse under the talking
//   "pausa"    "Para tudo!": only a held note
// criarMusica(ctx, saida) → { agendar(ate), clima(nome), volume(0…1) }; works offline too (the preview's render).
const BPM = 92, T = 60 / BPM, COMPASSO = 4 * T
const hz = (n) => 174.61 * 2 ** (n / 12) // semitones from F3
// eight bars: [bass, the pad's voicing, kept within an octave so it barely moves]
const VOLTA = [
  [-12, [0, 4, 7, 11, 14]], [-15, [-3, 0, 4, 7, 11]], [-10, [2, 5, 9, 12, 16]], [-17, [-5, 0, 5, 7, 10]],
  [-7, [-3, 0, 5, 9, 12]], [-8, [-1, 4, 7, 11, 14]], [-15, [-3, 0, 4, 7, 12]], [-17, [-5, 0, 2, 5, 10]],
]
const FIGURAS = [[0, 3, 6, 10], [2, 5, 7, 11], [0, 4, 7, 12], [3, 6, 8, 14]] // sixteenths
const CLIMAS = {
  estudio: { base: 1, bateria: 1, figura: 1, pulso: 0, filtro: 5200 },
  analise: { base: 0.8, bateria: 0, figura: 0.35, pulso: 1, filtro: 1500 },
  pausa: { base: 0.42, bateria: 0, figura: 0, pulso: 0, filtro: 620 },
}

export function criarMusica(ctx, saida, { volume = 0.7 } = {}) {
  const ganho = (v, para) => {
    const g = ctx.createGain()
    g.gain.value = v
    g.connect(para)
    return g
  }
  const mestre = ganho(volume, saida)
  const filtro = ctx.createBiquadFilter()
  filtro.type = "lowpass"
  filtro.frequency.value = CLIMAS.estudio.filtro
  filtro.Q.value = 0.3
  filtro.connect(mestre)
  const bus = { base: ganho(1, filtro), figura: ganho(1, filtro), bateria: ganho(1, mestre), pulso: ganho(0, filtro) }
  // the figure's echo, three sixteenths behind
  const eco = ctx.createDelay(1), volta = ganho(0.36, eco)
  eco.delayTime.value = T * 0.75
  eco.connect(volta)
  eco.connect(bus.figura)
  const mandaEco = ganho(0.4, eco)
  const chiado = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  {
    const d = chiado.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }

  const nota = (t, n, { dur, pico, sobe = 0.01, tipo = "sine", para, corte = 0, solta = 0.1, desafina = 0 }) => {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = tipo
    o.frequency.value = hz(n)
    o.detune.value = desafina
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(pico, t + sobe)
    g.gain.setTargetAtTime(0, t + dur, solta)
    let fim = g
    if (corte) {
      fim = ctx.createBiquadFilter()
      fim.type = "lowpass"
      fim.frequency.setValueAtTime(corte, t)
      fim.frequency.exponentialRampToValueAtTime(Math.max(200, corte * 0.35), t + dur + solta)
      g.connect(fim)
    }
    o.connect(g)
    for (const p of [].concat(para)) fim.connect(p)
    o.start(t)
    o.stop(t + dur + solta * 7)
  }
  const batida = (t, freq, q, pico, dur) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = chiado
    f.type = "bandpass"
    f.frequency.value = freq
    f.Q.value = q
    g.gain.setValueAtTime(pico, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(f).connect(g).connect(bus.bateria)
    s.start(t, Math.random() * 0.8, dur + 0.02)
  }
  const bumbo = (t, pico) => {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(110, t)
    o.frequency.exponentialRampToValueAtTime(46, t + 0.12)
    g.gain.setValueAtTime(pico, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
    o.connect(g).connect(bus.bateria)
    o.start(t)
    o.stop(t + 0.3)
  }

  let n = 0, proximo = ctx.currentTime + 0.1
  function compasso(t) {
    const [raiz, acorde] = VOLTA[n % VOLTA.length], q = T / 4
    for (const a of acorde) for (const d of [-7, 6]) nota(t, a, { dur: COMPASSO - 0.25, pico: 0.013, sobe: 0.7, tipo: "sawtooth", para: bus.base, corte: 1500, solta: 0.5, desafina: d })
    for (const [onde, dur] of [[0, 5], [7, 2], [10, 4]]) nota(t + onde * q, raiz, { dur: dur * q, pico: 0.12, tipo: "triangle", para: bus.base, corte: 620, solta: 0.07 })
    for (let i = 0; i < 8; i++) nota(t + i * 2 * q, raiz + 12, { dur: 0.05, pico: i % 2 ? 0.02 : 0.034, tipo: "triangle", para: bus.pulso, solta: 0.06 })
    bumbo(t, 0.16)
    bumbo(t + 10 * q, 0.11)
    for (const b of [4, 12]) batida(t + b * q, 1750, 3, 0.1, 0.09)
    for (let i = 0; i < 16; i++) batida(t + i * q + (i % 2 ? 0.012 : 0), 7600, 1.2, (i % 4 === 2 ? 0.026 : 0.011) * (0.8 + Math.random() * 0.4), 0.045)
    // the figure: two bars on, two off
    if (n % 4 < 2) {
      const f = FIGURAS[(n >> 2) % FIGURAS.length]
      f.forEach((onde, i) => nota(t + onde * q, acorde[(i * 2 + n) % acorde.length] + 12, { dur: 0.05, pico: 0.05, sobe: 0.004, tipo: "triangle", para: [bus.figura, mandaEco], corte: 2600, solta: 0.14 }))
    }
    n++
  }
  return {
    /** Everything that starts before the context's time `ate`: live, a second ahead a few times a second. */
    agendar(ate) {
      // back from a pause: from now on, never the bars missed
      if (proximo < ctx.currentTime) proximo = ctx.currentTime + 0.05
      while (proximo < ate) {
        compasso(proximo)
        proximo += COMPASSO
      }
    },
    clima(nome, em = ctx.currentTime) {
      const c = CLIMAS[nome], dura = nome === "pausa" ? 0.05 : 0.6
      for (const k of Object.keys(bus)) bus[k].gain.setTargetAtTime(c[k], em, dura)
      filtro.frequency.setTargetAtTime(c.filtro, em, dura)
    },
    volume(v) {
      mestre.gain.setTargetAtTime(v, ctx.currentTime, 0.08)
    },
  }
}
