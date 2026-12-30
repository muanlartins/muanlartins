// The live games' sound desk: the crowd's recordings (the Ringue's, CC0) and everything else made here by code, so it
// may stay in the VOD. A sequencer runs each game's loop on the context's own clock, quieter under the voice of a
// moment (`abaixa`). One volume for the page (?volume=).
import { baixarSons } from "../ringue/som.js"

const limitar = (x, a, b) => Math.min(b, Math.max(a, x))
const nota = (n) => 440 * 2 ** ((n - 69) / 12)

export async function abrirSom({ volume = 1, base = "./" } = {}) {
  const ctx = new AudioContext()
  const no = (tipo, props = {}) => {
    const x = ctx[`create${tipo}`]()
    for (const [k, v] of Object.entries(props)) x[k] instanceof AudioParam ? (x[k].value = v) : (x[k] = v)
    return x
  }
  const teto = no("DynamicsCompressor", { threshold: -12, knee: 6, ratio: 10, attack: 0.003, release: 0.2 })
  teto.connect(no("Gain", { gain: 0.55 * volume })).connect(ctx.destination)
  const musica = no("Gain", { gain: 0.5 })
  const efeitos = no("Gain", { gain: 0.9 })
  const publico = no("Gain", { gain: 0.7 })
  for (const g of [musica, efeitos, publico]) g.connect(teto)
  // a small room for everything that rings
  const eco = no("Convolver")
  {
    const n = ctx.sampleRate * 1.6
    const b = ctx.createBuffer(2, n, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c)
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2
    }
    eco.buffer = b
  }
  eco.connect(no("Gain", { gain: 0.35 })).connect(teto)
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  ruido.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1))

  function tom(f, t, dur, { tipo = "sine", ganho = 0.3, ate = null, ataque = 0.005, em = efeitos, eco: e = 0, corte = 0, vibra = 0, detune = 0 } = {}) {
    const o = no("Oscillator", { type: tipo, detune })
    o.frequency.setValueAtTime(f, t)
    if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur)
    const g = no("Gain", { gain: 0 })
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(ganho, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    let s = o
    if (corte) s = s.connect(no("BiquadFilter", { type: "lowpass", frequency: corte }))
    s.connect(g)
    g.connect(em)
    if (e) g.connect(no("Gain", { gain: e })).connect(eco)
    if (vibra) {
      const v = no("Oscillator", { frequency: 5.5 })
      v.connect(no("Gain", { gain: vibra })).connect(o.detune)
      v.start(t)
      v.stop(t + dur)
    }
    o.start(t)
    o.stop(t + dur + 0.05)
  }
  function chiado(t, dur, { freq = 800, ate = null, q = 1, tipo = "lowpass", ganho = 0.3, ataque = 0.005, em = efeitos, eco: e = 0 } = {}) {
    const s = no("BufferSource", { buffer: ruido, loop: true })
    const f = no("BiquadFilter", { type: tipo, Q: q })
    f.frequency.setValueAtTime(freq, t)
    if (ate) f.frequency.exponentialRampToValueAtTime(ate, t + dur)
    const g = no("Gain", { gain: 0 })
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(ganho, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(f).connect(g).connect(em)
    if (e) g.connect(no("Gain", { gain: e })).connect(eco)
    s.start(t, Math.random())
    s.stop(t + dur + 0.05)
  }

  // ---------- the recordings ----------
  const { bytes, onde } = await baixarSons(base)
  const buf = {}
  await Promise.all(Object.entries(bytes).map(async ([n, b]) => (buf[n] = await ctx.decodeAudioData(b.slice(0)).catch(() => null))))
  function trecho(nome, t, { de = 0, dur = null, ganho = 1, vel = 1, entra = 0.02, sai = 0.3, em = publico } = {}) {
    if (!buf[nome]) return
    const s = no("BufferSource", { buffer: buf[nome] })
    s.playbackRate.value = vel
    const n = Math.min(dur ?? 1e9, buf[nome].duration - de) / vel
    const g = no("Gain", { gain: 0 })
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(ganho, t + entra)
    g.gain.setValueAtTime(ganho, Math.max(t + entra, t + n - sai))
    g.gain.linearRampToValueAtTime(0, t + n)
    s.connect(g).connect(em)
    s.start(t, de)
    s.stop(t + n + 0.02)
  }
  const curto = (nome, t, o = {}) => {
    const l = onde[nome]
    if (!l?.length) return
    const [de, dur] = l[Math.floor(Math.random() * l.length)]
    trecho(nome, t, { de, dur, ...o })
  }
  const acaso = (a, b) => a + Math.random() * (b - a)

  // ---------- the loops: `batida(passo, t, seg)` writes each sixteenth ----------
  let laco = null
  let relogio = 0
  function tocarLaco(nome, { bpm = 112, batida, ganho = 0.5, entra = 0.6 } = {}) {
    if (laco?.nome === nome) return
    pararLaco(0.5)
    const saida = no("Gain", { gain: 0 })
    saida.gain.setValueAtTime(0.0001, ctx.currentTime)
    saida.gain.linearRampToValueAtTime(ganho, ctx.currentTime + entra)
    saida.connect(musica)
    laco = { nome, bpm, batida, saida, passo: 0, em: ctx.currentTime + 0.08, comeco: ctx.currentTime + 0.08 }
    clearInterval(relogio)
    const adiantar = () => {
      if (!laco || ctx.state !== "running") return
      const seg = 60 / laco.bpm / 4
      if (laco.em < ctx.currentTime) laco.em = ctx.currentTime + 0.05
      while (laco.em < ctx.currentTime + 0.35) {
        laco.batida(laco.passo++, laco.em, seg, laco.saida)
        laco.em += seg
      }
    }
    adiantar()
    relogio = setInterval(adiantar, 90)
  }
  function pararLaco(some = 0.4) {
    if (!laco) return
    const g = laco.saida.gain
    g.cancelScheduledValues(ctx.currentTime)
    g.setTargetAtTime(0, ctx.currentTime, some / 3)
    laco = null
    clearInterval(relogio)
  }
  const bumbo = (t, em, g = 0.7) => tom(140, t, 0.2, { ganho: g, ate: 42, em })
  const caixa = (t, em, g = 0.25) => (chiado(t, 0.16, { freq: 1900, tipo: "bandpass", q: 0.7, ganho: g, em }), tom(210, t, 0.09, { ganho: g * 0.5, ate: 150, em }))
  const prato = (t, em, g = 0.07, dur = 0.04) => chiado(t, dur, { freq: 8000, tipo: "highpass", ganho: g, em })
  const pluck = (n, t, em, g = 0.14, dur = 0.22, tipo = "triangle") => tom(nota(n), t, dur, { tipo, ganho: g, em, eco: 0.25 })

  const agora = () => ctx.currentTime + 0.015
  return {
    ctx, tom, chiado, trecho, curto, nota, acaso, bumbo, caixa, prato, pluck, musica, efeitos, publico, agora, buf, no, eco,
    laco: tocarLaco,
    pararLaco,
    /** The music steps back for `seg` seconds (a moment on top). */
    abaixa(seg = 2, k = 0.25) {
      const g = musica.gain
      const t = ctx.currentTime
      g.cancelScheduledValues(t)
      g.setTargetAtTime(0.5 * k, t, 0.06)
      g.setTargetAtTime(0.5, t + seg, 0.4)
    },
    volumeMusica: (v, em = 0.3) => musica.gain.setTargetAtTime(0.5 * v, ctx.currentTime, em),
    // ---------- the ones every game uses ----------
    aplauso: (dur = 4, g = 0.8) => trecho("aplauso", agora(), { de: acaso(0, 8), dur, ganho: g, entra: 0.3, sai: dur * 0.5 }),
    oh: (g = 0.8) => curto("oh", agora(), { ganho: g, vel: acaso(0.93, 1.06), sai: 0.5 }),
    susto: (g = 0.8) => curto("susto", agora(), { ganho: g, sai: 0.7 }),
    rugido: (dur = 4, g = 0.7) => trecho("rugido", agora(), { dur, ganho: g, entra: 0.12, sai: dur * 0.5 }),
    delirio: (dur = 7, g = 0.7) => trecho("delirio", agora(), { dur, ganho: g, entra: 0.12, sai: 3 }),
    pop: (i = 0) => tom(nota(76 + (i % 5) * 2), agora(), 0.12, { tipo: "triangle", ganho: 0.16, eco: 0.3 }),
    tique: (forte = false) => tom(forte ? 1500 : 1050, agora(), 0.05, { tipo: "square", ganho: forte ? 0.09 : 0.05, corte: 4000 }),
    passa: (g = 0.2) => chiado(agora(), 0.4, { freq: 500, ate: 5200, tipo: "bandpass", q: 1.4, ganho: g, ataque: 0.2 }),
    impacto() {
      const t = agora()
      tom(95, t, 0.9, { ganho: 0.8, ate: 32 })
      chiado(t, 0.6, { freq: 1200, ate: 120, ganho: 0.4, eco: 0.5 })
    },
    /** A roll that grows for `seg` seconds. */
    rufo(seg = 2.5) {
      const t = agora()
      const n = Math.floor(seg * 26)
      for (let i = 0; i < n; i++) caixa(t + (i / n) * seg, efeitos, 0.05 + 0.17 * (i / n) ** 1.5)
      return seg
    },
    fanfarra() {
      const t = agora()
      ;[[60, 64, 67], [60, 64, 67], [60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]].forEach((ac, i) => {
        const em = t + [0, 0.16, 0.32, 0.48, 0.72, 0.96][i]
        const dur = i === 5 ? 1.8 : 0.24
        for (const n of ac) {
          tom(nota(n), em, dur, { tipo: "sawtooth", ganho: 0.1, corte: 2600, eco: 0.5, ataque: 0.015, vibra: i === 5 ? 8 : 0 })
          tom(nota(n), em, dur, { tipo: "square", ganho: 0.035, corte: 1800, detune: 7 })
        }
        bumbo(em, efeitos, 0.6)
      })
      chiado(t + 0.96, 1.8, { freq: 6500, tipo: "highpass", ganho: 0.12, eco: 0.4 })
    },
    certo() {
      const t = agora()
      ;[72, 76, 79, 84].forEach((n, i) => tom(nota(n), t + i * 0.07, 0.6, { tipo: "triangle", ganho: 0.2, eco: 0.5 }))
      chiado(t, 0.8, { freq: 7000, tipo: "highpass", ganho: 0.05, eco: 0.6 })
    },
    errado() {
      const t = agora()
      ;[58, 57, 56, 51].forEach((n, i) => tom(nota(n), t + i * 0.2, i === 3 ? 0.7 : 0.19, { tipo: "sawtooth", ganho: 0.12, corte: 1100, vibra: i === 3 ? 30 : 0, eco: 0.2 }))
    },
    alcapao() {
      const t = agora()
      tom(180, t, 0.12, { tipo: "square", ganho: 0.2, ate: 60, corte: 900 })
      chiado(t, 0.12, { freq: 2600, tipo: "bandpass", q: 2, ganho: 0.3 })
      tom(900, t + 0.05, 0.75, { tipo: "sine", ganho: 0.13, ate: 190 })
    },
    espuma(g = 0.4) {
      const t = agora()
      chiado(t, 0.35, { freq: 900, ate: 200, ganho: g, ataque: 0.02 })
      tom(110, t, 0.2, { ganho: g * 0.6, ate: 55 })
    },
    fechar: () => (pararLaco(0.1), ctx.close()),
  }
}
