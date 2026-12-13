// The pre-show's music (Luan, 2026-12-11: "uma musiquinha de fundo, pra conectar todas as cenas"), made by the page
// like its sounds (no samples, nothing to clear): an electronic loop at 118 BPM over Am9, Fmaj7, Cadd9 and G6, in four
// levels the slides ask for: 0 the pad alone and dark (text to read), 1 with the bass and hats, 2 with the kick, the
// clap and the pad pumping under the kick, 3 with the arpeggio through an echo (openings, face to face, the bolão).
// Scheduled a beat at a time, so a change of level lands on the next beat; the same code plays live and offline
// (?captura's preview video): call agendarAte(t) with the clock ahead of the events, and the events in their order.

const BPM = 118
export const BATIDA = 60 / BPM
const freq = (m) => 440 * 2 ** ((m - 69) / 12)

// Each bar's chord: the bass root and the pad's voicing (MIDI), moving by step.
const ACORDES = [
  { baixo: 45, notas: [57, 60, 64, 67, 71] }, // Am9
  { baixo: 41, notas: [53, 57, 60, 64] }, // Fmaj7
  { baixo: 48, notas: [55, 60, 62, 64] }, // Cadd9
  { baixo: 43, notas: [55, 59, 62, 64] }, // G6
]
// The arpeggio, sixteenths over the chord's tones an octave up (the second four bars an octave higher still).
const ARPEJO = [0, 2, 1, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 3, 1, 2]
const CORTE = [650, 1100, 1700, 2600] // the pad's lowpass by level

export function criarMusica(ctx, destino, { volume = 0.5 } = {}) {
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = ruido.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

  const saida = ctx.createGain()
  saida.gain.value = 0.0001
  saida.connect(destino)
  const mix = ctx.createGain()
  mix.connect(saida)

  // a short room for the pad and the arpeggio
  const sala = ctx.createConvolver()
  const ir = ctx.createBuffer(2, ctx.sampleRate * 2.4, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const x = ir.getChannelData(c)
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2.6
  }
  sala.buffer = ir
  const molhado = ctx.createGain()
  molhado.gain.value = 0.28
  sala.connect(molhado).connect(mix)

  const padSC = ctx.createGain()
  const padFiltro = ctx.createBiquadFilter()
  padFiltro.type = "lowpass"
  padFiltro.Q.value = 0.8
  padFiltro.frequency.value = CORTE[0]
  const pad = ctx.createGain()
  pad.connect(padFiltro).connect(padSC)
  padSC.connect(mix)
  padSC.connect(sala)

  const baixoSC = ctx.createGain()
  const baixoFiltro = ctx.createBiquadFilter()
  baixoFiltro.type = "lowpass"
  baixoFiltro.frequency.value = 520
  baixoFiltro.connect(baixoSC).connect(mix)

  const arp = ctx.createGain()
  const eco = ctx.createDelay(1)
  eco.delayTime.value = BATIDA * 0.75
  const volta = ctx.createGain()
  volta.gain.value = 0.32
  const ecoFiltro = ctx.createBiquadFilter()
  ecoFiltro.type = "lowpass"
  ecoFiltro.frequency.value = 3000
  arp.connect(mix)
  arp.connect(sala)
  arp.connect(eco)
  eco.connect(ecoFiltro).connect(volta).connect(eco)
  const ecoPan = ctx.createStereoPanner()
  ecoPan.pan.value = 0.45
  ecoFiltro.connect(ecoPan).connect(mix)

  const bateria = ctx.createGain()
  bateria.connect(mix)

  let tocando = false
  let prox = 0 // the next beat's time
  let n = 0 // beats since the start
  let nivel = 1

  function env(t, a, segura, r, pico) {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(pico, t + a)
    g.gain.setValueAtTime(pico, t + a + segura)
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + segura + r)
    return g
  }
  function osc(tipo, f, t, fim, destinoNo, detune = 0) {
    const o = ctx.createOscillator()
    o.type = tipo
    o.frequency.value = f
    o.detune.value = detune
    o.connect(destinoNo)
    o.start(t)
    o.stop(fim)
    return o
  }
  function barulho(t, dur, filtro, freqF, q, pico, destinoNo = bateria) {
    const s = ctx.createBufferSource()
    s.buffer = ruido
    const f = ctx.createBiquadFilter()
    f.type = filtro
    f.frequency.value = freqF
    f.Q.value = q
    const g = env(t, 0.001, 0, dur, pico)
    s.connect(f).connect(g).connect(destinoNo)
    s.start(t, Math.random() * 1.5)
    s.stop(t + dur + 0.05)
  }

  function batida(t, i, nv) {
    const compasso = Math.floor(i / 4)
    const tempo = i % 4
    const ac = ACORDES[compasso % 4]
    const bar = BATIDA * 4
    if (tempo === 0) {
      padFiltro.frequency.setTargetAtTime(CORTE[nv], t, 0.4)
      for (const m of ac.notas) {
        const g = env(t, 0.35, bar - 0.35, 0.9, 0.032)
        g.connect(pad)
        osc("sawtooth", freq(m), t, t + bar + 1, g, -9)
        osc("sawtooth", freq(m), t, t + bar + 1, g, 9)
      }
      // a soft low octave under the pad, always
      const g = env(t, 0.4, bar - 0.4, 0.8, 0.05)
      g.connect(pad)
      osc("triangle", freq(ac.baixo + 12), t, t + bar + 1, g)
    }
    if (nv >= 1) {
      // the bass on the off-beat eighth
      const tb = t + BATIDA / 2
      const g = env(tb, 0.006, 0.12, 0.12, 0.2)
      g.connect(baixoFiltro)
      osc("sawtooth", freq(ac.baixo), tb, tb + 0.4, g)
      osc("sine", freq(ac.baixo - 12), tb, tb + 0.4, g)
      // closed hats on the off-beat, sixteenths at the top level
      barulho(tb, 0.045, "highpass", 8000, 0.7, nv >= 3 ? 0.07 : 0.05)
      if (nv >= 3) {
        barulho(t + BATIDA / 4, 0.03, "highpass", 9000, 0.7, 0.025)
        barulho(t + (BATIDA * 3) / 4, 0.03, "highpass", 9000, 0.7, 0.03)
      }
    }
    if (nv >= 2) {
      // the kick, and the pad and bass pumping under it
      const o = ctx.createOscillator()
      o.type = "sine"
      o.frequency.setValueAtTime(150, t)
      o.frequency.exponentialRampToValueAtTime(46, t + 0.12)
      const g = env(t, 0.002, 0.02, 0.3, 0.55)
      o.connect(g).connect(bateria)
      o.start(t)
      o.stop(t + 0.4)
      for (const sc of [padSC, baixoSC]) {
        sc.gain.setValueAtTime(0.3, t)
        sc.gain.linearRampToValueAtTime(1, t + BATIDA * 0.6)
      }
      if (tempo === 1 || tempo === 3) {
        for (const k of [0, 0.012, 0.026]) barulho(t + k, 0.09, "bandpass", 1500, 1.2, 0.16)
        barulho(t + 0.03, 0.22, "bandpass", 1800, 0.9, 0.05, sala)
      }
    }
    if (nv >= 3) {
      const alto = compasso % 8 >= 4 ? 24 : 12
      for (let k = 0; k < 4; k++) {
        const passo = tempo * 4 + k
        const nota = ac.notas[ARPEJO[passo] % ac.notas.length] + alto
        const tt = t + (k * BATIDA) / 4
        const g = env(tt, 0.003, 0.02, 0.16, k === 0 ? 0.075 : 0.05)
        const f = ctx.createBiquadFilter()
        f.type = "lowpass"
        f.frequency.setValueAtTime(5200, tt)
        f.frequency.exponentialRampToValueAtTime(900, tt + 0.18)
        g.connect(f).connect(arp)
        osc("square", freq(nota), tt, tt + 0.25, g)
      }
    }
  }

  return {
    get tocando() {
      return tocando
    },
    // Schedules every beat that starts before t.
    agendarAte(t) {
      while (tocando && prox < t) {
        batida(prox, n, nivel)
        prox += BATIDA
        n++
      }
    },
    iniciar(t) {
      if (tocando) return
      tocando = true
      prox = t
      n = 0
      saida.gain.cancelScheduledValues(t)
      saida.gain.setValueAtTime(Math.max(saida.gain.value, 0.0001), t)
      saida.gain.exponentialRampToValueAtTime(volume, t + 1.5)
    },
    parar(t, fade = 3) {
      if (!tocando) return
      tocando = false
      saida.gain.cancelScheduledValues(t)
      saida.gain.setValueAtTime(volume, t)
      saida.gain.exponentialRampToValueAtTime(0.0001, t + fade)
    },
    nivel(v) {
      nivel = Math.max(0, Math.min(3, v))
    },
    volume(v, t) {
      volume = Math.max(0.0001, v)
      if (tocando) saida.gain.setTargetAtTime(volume, t, 0.2)
    },
  }
}
