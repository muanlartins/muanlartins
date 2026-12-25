// The Ringue's sound (Luan, 2026-12-25: "trazer o barulho da torcida na hora da briga, que está completamente ausente").
// Real recordings (brand/twitch/ringue.py, all CC0) mixed as the fight goes, over what's synthesized here (the swing, the
// fall, the fanfare). The hall never stops: three loops, from a murmur to a crowd on its feet, blended by how hot the
// fight is (`calor`, 0..1). Over them, the crowd answers: an "oh" to a clean punch, a gasp and a roar to a knockdown.
// In slow motion everything but the punch goes under water, with a heartbeat.
//
// Every sound takes the moment it plays at, so a capture's sound is rendered offline from the same calls (ringue.html).

const CAMAS = ["sala", "gritos", "festa"]
const CURTOS = ["oh", "susto", "luva", "pancada", "gongo"]
const limitar = (x, a, b) => Math.min(b, Math.max(a, x))

/** The recordings' bytes: { nome: ArrayBuffer }, and where each short one is in its file (`onde`). */
export async function baixarSons(base) {
  const arquivos = {
    ...Object.fromEntries([...CAMAS, ...CURTOS, "aplauso"].map((n) => [n, `${base}ringue/sons/${n}.mp3`])),
    rugido: `${base}sons/campeonato/torcida-jogo.mp3`,
    delirio: `${base}sons/campeonato/torcida-campeao.mp3`,
  }
  const bytes = {}
  await Promise.all(Object.entries(arquivos).map(async ([n, u]) => {
    const r = await fetch(u).catch(() => null)
    if (r?.ok) bytes[n] = await r.arrayBuffer()
  }))
  const onde = await fetch(`${base}ringue/sons/sons.json`).then((r) => r.json()).catch(() => ({}))
  return { bytes, onde }
}

/** A loop with no seam: its last `cruza` seconds laid over its first. */
function emLaco(ctx, b, cruza = 2.5) {
  const n = Math.floor(cruza * b.sampleRate)
  const tam = b.length - n
  if (tam < n) return b
  const o = ctx.createBuffer(b.numberOfChannels, tam, b.sampleRate)
  for (let c = 0; c < b.numberOfChannels; c++) {
    const x = b.getChannelData(c)
    const y = o.getChannelData(c)
    y.set(x.subarray(0, tam))
    for (let i = 0; i < n; i++) {
      const k = i / n
      y[i] = x[i] * Math.sqrt(k) + x[tam + i] * Math.sqrt(1 - k)
    }
  }
  return o
}

export async function montarSom(ctx, { bytes, onde }, { volume = 1 } = {}) {
  const buf = {}
  await Promise.all(Object.entries(bytes).map(async ([n, b]) => {
    buf[n] = await ctx.decodeAudioData(b.slice(0)).catch(() => null)
  }))
  const no = (tipo, props = {}) => {
    const x = ctx[`create${tipo}`]()
    for (const [k, v] of Object.entries(props)) x[k] instanceof AudioParam ? (x[k].value = v) : (x[k] = v)
    return x
  }
  // the crowd and the ring each on its bus, a limiter over both: a knockout never clips
  const mestre = no("Gain", { gain: 0.5 })
  const teto = no("DynamicsCompressor", { threshold: -12, knee: 4, ratio: 12, attack: 0.002, release: 0.18 })
  // (the compressor makes up its own gain, about 6 dB here: this takes it back, and is the page's one volume)
  mestre.connect(teto).connect(no("Gain", { gain: 0.6 * volume })).connect(ctx.destination)
  const publico = no("Gain", { gain: 1 })
  const agua = no("BiquadFilter", { type: "lowpass", frequency: 19000, Q: 0.4 })
  publico.connect(agua).connect(mestre)
  const lona = no("Gain", { gain: 1.35 })
  lona.connect(mestre)
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = ruido.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

  function tom(f, t, dur, { tipo = "sine", ganho = 0.3, freqFim = null, ataque = 0.005, em = lona } = {}) {
    const o = no("Oscillator", { type: tipo })
    o.frequency.setValueAtTime(f, t)
    if (freqFim) o.frequency.exponentialRampToValueAtTime(freqFim, t + dur)
    const g = no("Gain")
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(ganho, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(em)
    o.start(t)
    o.stop(t + dur + 0.05)
  }
  function chiado(t, dur, { freq = 800, q = 1, tipo = "lowpass", ganho = 0.3, ataque = 0.005, freqFim = null } = {}) {
    const s = no("BufferSource", { buffer: ruido, loop: true })
    const f = no("BiquadFilter", { type: tipo })
    f.frequency.setValueAtTime(freq, t)
    if (freqFim) f.frequency.exponentialRampToValueAtTime(freqFim, t + dur)
    f.Q.value = q
    const g = no("Gain")
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(ganho, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(f).connect(g).connect(lona)
    s.start(t, Math.random())
    s.stop(t + dur + 0.05)
  }
  /** A stretch of a recording: `de`, `dur` seconds of it, at `vel`, `lado` −1..1, fading in and out. */
  function trecho(nome, t, { de = 0, dur = null, ganho = 1, vel = 1, lado = 0, entra = 0.005, sai = 0.05, em = publico } = {}) {
    if (!buf[nome]) return
    const s = no("BufferSource", { buffer: buf[nome] })
    s.playbackRate.value = vel
    const n = (dur ?? buf[nome].duration - de) / vel
    const g = no("Gain")
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(ganho, t + entra)
    g.gain.setValueAtTime(ganho, Math.max(t + entra, t + n - sai))
    g.gain.linearRampToValueAtTime(0, t + n)
    const p = no("StereoPanner", { pan: limitar(lado, -1, 1) })
    s.connect(g).connect(p).connect(em)
    s.start(t, de, dur ?? undefined)
    s.stop(t + n + 0.02)
  }
  const ultimos = {}
  /** One of the short ones, never the one just played. */
  function curto(nome, t, o = {}) {
    const lista = onde[nome]
    if (!lista?.length) return
    let i = Math.floor(Math.random() * lista.length)
    if (lista.length > 1 && i === ultimos[nome]) i = (i + 1) % lista.length
    ultimos[nome] = i
    trecho(nome, t, { de: lista[i][0], dur: lista[i][1], ...o })
  }
  const acaso = (a, b) => a + Math.random() * (b - a)

  // the hall
  const camas = {}
  function abrir(t) {
    for (const n of CAMAS) {
      if (!buf[n] || camas[n]) continue
      const s = no("BufferSource", { buffer: emLaco(ctx, buf[n]), loop: true })
      const g = no("Gain", { gain: 0 })
      s.connect(g).connect(publico)
      s.start(t, Math.random() * 10)
      camas[n] = { s, g: g.gain, v: 0 }
    }
  }
  let ohAte = 0

  const SONS = {
    /** The hall opens its doors. */
    murmurio: (t) => (abrir(t), SONS.calor(t, 0.1)),
    /** How hot it is, 0..1: up at once, down slowly, as a crowd does. */
    calor(t, v) {
      const quer = { sala: 0.7 - 0.35 * v, gritos: 0.04 + 0.85 * limitar((v - 0.12) / 0.7, 0, 1) ** 1.2, festa: 0.85 * limitar((v - 0.5) / 0.5, 0, 1) }
      for (const [n, c] of Object.entries(camas)) {
        c.g.setTargetAtTime(quer[n], t, quer[n] > c.v ? 0.16 : 1.1)
        c.v = quer[n]
      }
    },
    /** The crowd's "oh": `forca` 0.4..2; the great ones come from both sides of the hall. */
    oh(t, forca = 1, lado = 0) {
      if (forca < 1.2 && t < ohAte) return
      ohAte = t + (forca < 1.2 ? 0.9 : 0.4)
      const g = limitar(0.32 + 0.38 * forca, 0.4, 1.05)
      curto("oh", t + acaso(0.05, 0.12), { ganho: g, vel: acaso(0.93, 1.07), lado: lado * 0.5, entra: 0.03, sai: 0.4 })
      if (forca > 1.1) curto("oh", t + acaso(0.12, 0.24), { ganho: g * 0.75, vel: acaso(0.86, 0.96), lado: -lado * 0.5 || 0.4, entra: 0.05, sai: 0.5 })
    },
    susto: (t) => {
      curto("susto", t, { ganho: 0.95, sai: 0.7, entra: 0.03 })
      curto("oh", t + 0.1, { ganho: 0.7, vel: 0.92, sai: 0.5 })
    },
    /** The house comes down: `forca` 1..2, `dur` seconds. */
    rugido(t, forca = 1, dur = 5) {
      const n = forca > 1.6 ? "delirio" : "rugido"
      if (buf[n]) trecho(n, t, { dur: Math.min(dur, buf[n].duration), ganho: 0.6 * forca, entra: 0.12, sai: Math.min(2.5, dur * 0.5) })
    },
    aplauso: (t, dur = 5, ganho = 0.8) => trecho("aplauso", t, { de: acaso(0, Math.max(0, 16 - dur)), dur, ganho, entra: 0.5, sai: dur * 0.4 }),
    sino(t, vezes = 1) {
      for (let i = 0; i < vezes; i++) curto("gongo", t + i * 0.42, { ganho: 0.8, em: lona, sai: 1 })
      if (!buf.gongo) for (const [f, g, x] of [[830, 0.22, 2.4], [1660, 0.08, 1.4], [2490, 0.05, 0.9]]) tom(f, t, x, { ganho: g })
    },
    /** A glove that lands: leather, then the weight under it. */
    soco(t, forca = 1, lado = 0) {
      curto("luva", t, { ganho: 0.75 + forca * 0.25, vel: acaso(0.88, 1.12) - forca * 0.06, lado: lado * 0.4, em: lona })
      tom(120, t, 0.14 + forca * 0.09, { ganho: 0.22 + forca * 0.2, freqFim: 46 })
      if (forca > 0.9) curto("pancada", t, { ganho: 0.4 + forca * 0.35, vel: acaso(0.85, 1), lado: lado * 0.4, em: lona, sai: 0.2 })
      if (forca > 1.5) chiado(t, 0.5, { freq: 420, ganho: 0.28, freqFim: 80 })
    },
    bloqueio(t, lado = 0) {
      curto("luva", t, { ganho: 0.6, vel: acaso(1.15, 1.4), lado: lado * 0.4, em: lona })
      tom(190, t, 0.09, { ganho: 0.14, freqFim: 120 })
    },
    vento: (t, forca = 1) => chiado(t, 0.2, { freq: 700, tipo: "bandpass", q: 3, ganho: 0.07 + forca * 0.05, ataque: 0.06, freqFim: 2600 }),
    passo: (t, forca = 1) => chiado(t, 0.05, { freq: 900, ganho: 0.03 * forca, freqFim: 250 }),
    corda: (t) => {
      tom(74, t, 0.5, { tipo: "triangle", ganho: 0.22, freqFim: 58 })
      chiado(t, 0.16, { freq: 1500, tipo: "bandpass", q: 2, ganho: 0.1 })
    },
    contagem(t) {
      curto("pancada", t, { ganho: 0.45, vel: 1.35, em: lona, sai: 0.2 })
    },
    queda(t) {
      tom(74, t, 0.6, { ganho: 0.6, freqFim: 30 })
      chiado(t, 0.4, { freq: 300, ganho: 0.4, freqFim: 60 })
      curto("pancada", t, { ganho: 1, vel: 0.6, em: lona, sai: 0.2 })
    },
    /** Under water for `dur` real seconds, a heart beating. */
    lento(t, dur) {
      const f = agua.frequency
      f.cancelScheduledValues(t)
      f.setValueAtTime(19000, t)
      f.exponentialRampToValueAtTime(420, t + 0.08)
      f.setValueAtTime(420, t + Math.max(0.1, dur - 0.2))
      f.exponentialRampToValueAtTime(19000, t + dur + 0.15)
      for (let x = 0.12; x < dur - 0.1; x += 0.62) for (const [a, g] of [[0, 0.5], [0.17, 0.34]]) tom(62, t + x + a, 0.16, { ganho: g, freqFim: 42 })
    },
    fanfarra(t) {
      ;[523, 659, 784, 1047, 784, 1047].forEach((f, i) => {
        tom(f, t + i * 0.14, 0.5, { tipo: "triangle", ganho: 0.14 })
        tom(f / 2, t + i * 0.14, 0.5, { tipo: "sawtooth", ganho: 0.03 })
      })
    },
  }
  return { ctx, tocar: (nome, t, ...args) => SONS[nome]?.(t, ...args), mestre }
}
