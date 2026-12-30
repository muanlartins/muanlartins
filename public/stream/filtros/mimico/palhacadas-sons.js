// The clowning's sounds, as a silent film house's pit made them (the pianist and the drummer's box of toys): slide
// whistle, wood block, bulb horn, cymbal, celesta. All made with WebAudio, on the filters' sound output, like
// trilha.js. The dock's "Sons das palhaçadas" turns them off. `v` is their level (his own faces play them softer).

import { hz, nota } from "./trilha.js"

let chiado = null
function ruido(ctx, saida, t, dur, tipo, f0, f1, vol, q = 0.8) {
  if (!chiado || chiado.sampleRate !== ctx.sampleRate) {
    chiado = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = chiado.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const s = ctx.createBufferSource()
  s.buffer = chiado
  s.loop = true
  const b = ctx.createBiquadFilter()
  b.type = tipo
  b.Q.value = q
  b.frequency.setValueAtTime(f0, t)
  b.frequency.exponentialRampToValueAtTime(f1, t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.2))
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(b).connect(g).connect(saida)
  s.start(t, Math.random())
  s.stop(t + dur + 0.02)
}
function tom(ctx, saida, t, dur, onda, passos, vol, vibrato = 0) {
  const o = ctx.createOscillator()
  o.type = onda
  passos.forEach(([dt, f], i) => (i ? o.frequency.exponentialRampToValueAtTime(f, t + dt) : o.frequency.setValueAtTime(f, t + dt)))
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.012)
  g.gain.setValueAtTime(vol, t + dur * 0.7)
  g.gain.linearRampToValueAtTime(0, t + dur)
  if (vibrato) {
    const l = ctx.createOscillator()
    const lg = ctx.createGain()
    l.frequency.value = 9
    lg.gain.value = vibrato
    l.connect(lg).connect(o.detune)
    l.start(t)
    l.stop(t + dur)
  }
  o.connect(g).connect(saida)
  o.start(t)
  o.stop(t + dur + 0.02)
}
const madeira = (ctx, s, t, f, v) => (tom(ctx, s, t, 0.07, "triangle", [[0, f], [0.06, f * 0.8]], 0.3 * v), ruido(ctx, s, t, 0.03, "bandpass", f * 2, f * 2, 0.2 * v, 3))

/** The slide whistle up, a wood block as they stop, and a wobble; back down as they go in (only at full level). */
export function esbugalhar(ctx, s, v = 1) {
  const t = ctx.currentTime + 0.01
  tom(ctx, s, t, 0.24, "sine", [[0, 420], [0.2, 1900]], 0.13 * v)
  madeira(ctx, s, t + 0.22, 900, v)
  if (v < 1) return
  for (let i = 0; i < 5; i++) tom(ctx, s, t + 0.3 + i * 0.11, 0.1, "triangle", [[0, 190 - i * 9], [0.05, 290 - i * 18], [0.1, 190 - i * 9]], 0.13 * (1 - i / 6))
  tom(ctx, s, t + 2.05, 0.26, "sine", [[0, 1700], [0.24, 380]], 0.11)
  madeira(ctx, s, t + 2.32, 620, 0.8)
}
/** The slide whistle down, and the bass drum as it lands. */
export function queixo(ctx, s, v = 1) {
  const t = ctx.currentTime + 0.01
  tom(ctx, s, t, 0.26, "sine", [[0, 1400], [0.25, 260]], 0.13 * v)
  tom(ctx, s, t + 0.24, 0.3, "sine", [[0, 120], [0.2, 45]], 0.42 * v)
  ruido(ctx, s, t + 0.24, 0.08, "lowpass", 900, 200, 0.22 * v)
  if (v < 1) return
  // The tongue unrolling (a ratchet), and the jaw snapped shut.
  for (let i = 0; i < 9; i++) madeira(ctx, s, t + 0.36 + i * 0.028, 700 + i * 60, 0.28)
  madeira(ctx, s, t + 2.66, 1100, 1)
}
/** The bulb horn: fom-fom. */
export function buzina(ctx, s, v = 1) {
  const t = ctx.currentTime + 0.01
  for (const [dt, d, f] of [[0, 0.15, 311], [0.24, 0.22, 233]]) {
    const lp = ctx.createBiquadFilter()
    lp.type = "bandpass"
    lp.frequency.value = 950
    lp.Q.value = 0.9
    lp.connect(s)
    tom(ctx, lp, t + dt, d, "sawtooth", [[0, f * 0.92], [0.03, f], [d, f * 0.95]], 0.32 * v)
    tom(ctx, lp, t + dt, d, "square", [[0, f * 0.93], [0.03, f * 1.007], [d, f * 0.95]], 0.17 * v)
  }
}
/** The pie on its way. */
export function arremesso(ctx, s, dur) {
  ruido(ctx, s, ctx.currentTime + 0.01, dur, "bandpass", 500, 2600, 0.3, 1.4)
}
/** The pie landing: wet, low, a cymbal on top; the tin on the floor after. */
export function splat(ctx, s) {
  const t = ctx.currentTime + 0.005
  ruido(ctx, s, t, 0.28, "lowpass", 3200, 240, 0.6)
  tom(ctx, s, t, 0.16, "sine", [[0, 170], [0.14, 50]], 0.42)
  for (let i = 0; i < 4; i++) ruido(ctx, s, t + 0.07 + i * 0.05 + Math.random() * 0.02, 0.06, "bandpass", 700 + Math.random() * 900, 400, 0.22, 3)
  ruido(ctx, s, t, 1.1, "highpass", 6000, 7500, 0.09)
  for (let i = 0; i < 7; i++) {
    const at = t + 1.25 + 0.42 * (1 - (1 - i / 7) ** 1.8)
    for (const f of [1240, 1873, 2690]) tom(ctx, s, at, 0.08, "triangle", [[0, f * (1 + i * 0.01)], [0.07, f]], 0.045 * (1 - i / 9))
  }
}
/** Sobbing on the slide whistle over the water. */
export function chorar(ctx, s) {
  const t = ctx.currentTime + 0.01
  for (let i = 0; i < 9; i++) ruido(ctx, s, t + i * 0.5, 0.56, "bandpass", 2400, 1500, 0.085, 0.7)
  for (let i = 0; i < 5; i++) tom(ctx, s, t + 0.1 + i * 0.88, 0.62, "sine", [[0, 620], [0.12, 980 - i * 30], [0.6, 470]], 0.085, 45)
}
/** Celesta birds going round. */
export function tonto(ctx, s) {
  const t = ctx.currentTime + 0.01
  madeira(ctx, s, t, 420, 1)
  const roda = ["e6", "g#6", "f6", "a6", "f#6", "a#6", "g6", "b6"]
  for (let i = 0; i < 30; i++) nota(ctx, s, t + 0.15 + i * 0.16, hz(roda[i % 8]), 0.3 * (1 - i / 45), 0.2)
}
/** A harp's run up, then the heart on the bass drum. */
export function apaixonado(ctx, s) {
  const t = ctx.currentTime + 0.01
  ;["c4", "e4", "g4", "b4", "c5", "e5", "g5", "b5", "c6", "e6", "g6"].forEach((n, i) => nota(ctx, s, t + i * 0.045, hz(n), 0.42, 1.2))
  // (The painted hearts beat at sin(5.2 t): one beat every 0.6 s.)
  for (let i = 0; i < 6; i++) for (const d of [0, 0.17]) tom(ctx, s, t + 0.75 + i * 0.62 + d, 0.14, "sine", [[0, 84], [0.12, 46]], d ? 0.2 : 0.32)
}
