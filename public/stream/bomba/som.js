// The Bomba's sounds, all made here (Web Audio, nothing recorded), on its clock (tempo.js): the siren, the whistle
// coming down, the clang on his head, the counter, the blast and its rumble with the ears ringing after it, the dust
// wall, the steam and the cough. The whole thing is set ahead at once, so a busy page doesn't make it late.
//
//   tocarBomba(ctx, out, em)  → { parar() }   `em`: the ctx's time of the clock's zero (in the past when it came late)
import { T } from "./tempo.js"

export function tocarBomba(ctx, out, em) {
  const agora = ctx.currentTime
  const geral = ctx.createGain()
  const teto = ctx.createDynamicsCompressor()
  teto.threshold.value = -10
  teto.ratio.value = 12
  teto.attack.value = 0.002
  teto.release.value = 0.25
  // (the compressor makes up its own gain: turned down after it, so the blast never clips nor jumps in his headphones)
  const volume = ctx.createGain()
  volume.gain.value = 0.62
  geral.connect(teto).connect(volume).connect(out)
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = ruido.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

  // One voice: a tone or noise from `ms`, `dur` s long, through a filter, its volume along `curva` ([s, gain]…).
  function voz(ms, dur, { tipo = "sine", freq, filtro, q = 1, corte, curva }) {
    const t = em + ms / 1000
    if (t < agora - 0.05) return
    const n = tipo === "ruido" ? ctx.createBufferSource() : ctx.createOscillator()
    if (tipo === "ruido") Object.assign(n, { buffer: ruido, loop: true })
    else {
      n.type = tipo
      freq.forEach(([s, f], i) => (i ? n.frequency.exponentialRampToValueAtTime(f, t + s) : n.frequency.setValueAtTime(f, t)))
    }
    let fim = n
    if (filtro) {
      const f = ctx.createBiquadFilter()
      f.type = filtro
      f.Q.value = q
      corte.forEach(([s, v], i) => (i ? f.frequency.exponentialRampToValueAtTime(v, t + s) : f.frequency.setValueAtTime(v, t)))
      fim = n.connect(f)
    }
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    for (const [s, v] of curva) g.gain.linearRampToValueAtTime(v, t + s)
    fim.connect(g).connect(geral)
    n.start(t)
    n.stop(t + dur + 0.05)
  }

  // The siren: two horns a little apart, up and down every 1.5 s, dying as the bomb comes.
  const sobe = []
  for (let s = 0; s < T.toca / 1000; s += 1.5) sobe.push([s, 330], [s + 0.75, 640])
  for (const [k, v] of [[1, 0.13], [1.008, 0.1], [0.5, 0.08]])
    voz(0, T.toca / 1000, { tipo: "sawtooth", freq: sobe.map(([s, f]) => [s, f * k]), filtro: "lowpass", corte: [[0, 1500]], curva: [[0.25, v], [T.cai / 1000, v], [T.toca / 1000 - 0.1, v * 0.3], [T.toca / 1000, 0]] })
  // The whistle down.
  const queda = (T.toca - T.cai) / 1000
  voz(T.cai, queda, { freq: [[0, 2300], [queda, 520]], curva: [[0.2, 0.1], [queda - 0.05, 0.26], [queda, 0]] })
  // The clang: a pan's partials, and the knock.
  for (const [f, v, s] of [[523, 0.3, 0.9], [1187, 0.2, 0.7], [1874, 0.13, 0.5], [2741, 0.08, 0.35]]) voz(T.toca, s, { freq: [[0, f], [s, f * 0.985]], curva: [[0.004, v], [s * 0.3, v * 0.3], [s, 0]] })
  voz(T.toca, 0.12, { tipo: "ruido", filtro: "bandpass", corte: [[0, 900]], curva: [[0.003, 0.5], [0.12, 0]] })
  // It lands again on its belly, duller, and rattles as it rocks.
  for (const [ms, g] of [[T.toca + 560, 1], [T.toca + 820, 0.45]]) {
    for (const [f, v, s] of [[311, 0.26, 0.6], [742, 0.16, 0.4], [1390, 0.09, 0.25]]) voz(ms, s, { freq: [[0, f], [s, f * 0.98]], curva: [[0.004, v * g], [s * 0.3, v * g * 0.3], [s, 0]] })
    voz(ms, 0.1, { tipo: "ruido", filtro: "bandpass", corte: [[0, 600]], curva: [[0.003, 0.35 * g], [0.1, 0]] })
  }
  // The counter: one beep a number, a clockwork tick between them; then the long one, and nothing.
  for (let n = 0; n < 3; n++) {
    voz(T.conta + n * T.passo, 0.12, { tipo: "square", freq: [[0, 1480]], filtro: "lowpass", corte: [[0, 4200]], curva: [[0.004, 0.11], [0.09, 0.11], [0.12, 0]] })
    for (const m of [0.25, 0.5, 0.75]) voz(T.conta + (n + m) * T.passo, 0.03, { tipo: "ruido", filtro: "bandpass", q: 4, corte: [[0, 3100]], curva: [[0.002, 0.22], [0.03, 0]] })
  }
  voz(T.zero, 0.62, { tipo: "square", freq: [[0, 1976]], filtro: "lowpass", corte: [[0, 4200]], curva: [[0.004, 0.12], [0.58, 0.12], [0.62, 0]] })
  // (its metal starting to shiver, just before)
  voz(T.explode - 420, 0.42, { tipo: "ruido", filtro: "bandpass", q: 6, corte: [[0, 1700], [0.42, 2900]], curva: [[0.3, 0.1], [0.4, 0.2], [0.42, 0]] })
  // The blast: the crack, the body, the sub going down, and a long rumble.
  voz(T.explode, 0.5, { tipo: "ruido", filtro: "lowpass", corte: [[0, 9000], [0.5, 500]], curva: [[0.005, 0.5], [0.12, 0.3], [0.5, 0]] })
  voz(T.explode, 4.6, { tipo: "ruido", filtro: "lowpass", corte: [[0, 700], [4.6, 70]], curva: [[0.03, 0.8], [0.8, 0.55], [2.4, 0.3], [4.6, 0]] })
  voz(T.explode, 2.2, { freq: [[0, 120], [0.5, 46], [2.2, 30]], curva: [[0.01, 0.55], [0.7, 0.35], [2.2, 0]] })
  // The ears: a thin ring that stays after it.
  voz(T.explode + 900, 5.2, { freq: [[0, 3900]], curva: [[1.2, 0.045], [3, 0.035], [5.2, 0]] })
  // The dust wall: a roar coming, over us, and muffled under it.
  const vem = (T.coberto - T.poeira) / 1000
  const fica = (T.abre - T.poeira) / 1000
  voz(T.poeira, fica + 2.4, { tipo: "ruido", filtro: "lowpass", corte: [[0, 260], [vem, 2600], [vem + 0.3, 300], [fica + 2.4, 120]], curva: [[vem * 0.9, 0.6], [vem + 0.3, 0.34], [fica, 0.2], [fica + 2.4, 0]] })
  // His ears letting off steam, and the cough.
  voz(T.abre + 900, 1.1, { tipo: "ruido", filtro: "bandpass", q: 0.9, corte: [[0, 2600], [0.3, 4200], [1.1, 2400]], curva: [[0.14, 0.1], [0.5, 0.06], [1.1, 0]] })
  for (const [ms, v] of [[0, 0.34], [210, 0.22]]) voz(T.abre + 2300 + ms, 0.16, { tipo: "ruido", filtro: "bandpass", q: 1.4, corte: [[0, 900], [0.16, 380]], curva: [[0.012, v], [0.06, v * 0.4], [0.16, 0]] })
  // The soot falling off: a shake.
  for (let i = 0; i < 5; i++) voz(T.limpa + i * 90, 0.08, { tipo: "ruido", filtro: "bandpass", q: 1.5, corte: [[0, 2600 + (i % 2) * 900]], curva: [[0.02, 0.16], [0.08, 0]] })

  return {
    parar() {
      geral.gain.setTargetAtTime(0, ctx.currentTime, 0.06)
      setTimeout(() => volume.disconnect(), 600)
    },
  }
}
