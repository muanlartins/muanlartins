// The mime's sounds (Luan, 2026-12-06: "efeitos sonoros no efeito do mímico"; his picks: the silent film's piano and
// the entrance's sounds, "só piano, elegante", no cartoon effects). All made here with WebAudio, no recordings, so
// they may go into the VOD (as sons.js): on the camera filters' sound output (sfx.js's `saida`), so the dock's
// "Sons dos filtros" switch and the Filtros source's audio in OBS carry them, while his own mic is muted.
//
// - criarTrilha(ctx, saida): an upright piano playing an original rag (A A' B A', about 42 s, round again, a touch
//   of humanising each time) with the projector's clatter under it, slightly old-recording in tone; ligar() and
//   desligar(fade), abafar(sim) to dip it under an intertitle's chord.
// - acorde(ctx, saida, n): the intertitle's piano chord, a different one per card.
// - cortina(ctx, saida): the curtains drawn open on their rings; refletor(ctx, saida): the spotlight's clunk and hum;
//   boina(ctx, saida): the beret landing (a felt puff and a soft high note).

// ---------- the piano ----------
const NOTAS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
/** "c#6", "bb5", "g3" → Hz. */
export function hz(nome) {
  const m = /^([a-g])(#|b)?(-?\d)$/.exec(nome)
  if (!m) throw new Error(`nota ${nome}`)
  const midi = 12 * (Number(m[3]) + 1) + NOTAS[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0)
  return 440 * 2 ** ((midi - 69) / 12)
}

// A piano's partials, a little bright, as one wave (made once per context).
const ondas = new WeakMap()
function onda(ctx) {
  if (!ondas.has(ctx)) {
    const n = 12
    const real = new Float32Array(n + 1)
    const imag = new Float32Array(n + 1)
    for (let k = 1; k <= n; k++) imag[k] = (k === 1 ? 1 : 0.62 / k ** 1.15) * (k % 7 === 0 ? 0.3 : 1)
    ondas.set(ctx, ctx.createPeriodicWave(real, imag))
  }
  return ondas.get(ctx)
}
const ruidos = new WeakMap()
function ruido(ctx) {
  if (!ruidos.has(ctx)) {
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    ruidos.set(ctx, b)
  }
  return ruidos.get(ctx)
}

/**
 * One piano note at `t`: two strings a few cents apart (an upright a little out of tune), a hammer's knock, the
 * brightness closing as it rings; `dur` s held, then the damper.
 */
export function nota(ctx, saida, t, f, vel = 0.7, dur = 0.4) {
  const g = ctx.createGain()
  const lp = ctx.createBiquadFilter()
  lp.type = "lowpass"
  lp.Q.value = 0.4
  const brilho = Math.min(9000, f * (5 + 7 * vel))
  lp.frequency.setValueAtTime(brilho, t)
  lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.6, 300), t + 0.25 + 0.6 * (220 / f))
  lp.connect(g)
  g.connect(saida)
  // Low notes ring longer; the damper ends it.
  const anel = Math.min(2.4, 0.5 + 180 / f)
  const pico = 0.22 * vel
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(pico, t + 0.004)
  g.gain.setTargetAtTime(pico * 0.35, t + 0.004, 0.06)
  g.gain.setTargetAtTime(0.0001, t + 0.08, anel / 3)
  const fim = t + dur
  g.gain.setTargetAtTime(0, fim, 0.05)
  for (const cents of [-5, 6]) {
    const o = ctx.createOscillator()
    o.setPeriodicWave(onda(ctx))
    o.frequency.value = f
    o.detune.value = cents + (Math.random() - 0.5) * 3
    o.connect(lp)
    o.start(t)
    o.stop(fim + 0.4)
  }
  // The hammer.
  const h = ctx.createBufferSource()
  h.buffer = ruido(ctx)
  const hb = ctx.createBiquadFilter()
  hb.type = "bandpass"
  hb.frequency.value = Math.min(6000, f * 3)
  hb.Q.value = 1.2
  const hg = ctx.createGain()
  hg.gain.setValueAtTime(0.05 * vel, t)
  hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.03)
  h.connect(hb).connect(hg).connect(saida)
  h.start(t, Math.random() * 0.9, 0.04)
}

// ---------- the rag ----------
// Each bar is 2/4 in sixteenths (8): the right hand's notes as "nota:duração" ("-" a rest); the left hand strides
// (bass, chord, bass, chord) on the bar's chord, or two chords a half each ("C|G7").
const ACORDES = {
  C: ["c", "e", "g"],
  A7: ["a", "c#", "e", "g"],
  D7: ["d", "f#", "a", "c"],
  G7: ["g", "b", "d", "f"],
  E7: ["e", "g#", "b", "d"],
  F: ["f", "a", "c"],
  Fm: ["f", "ab", "c"],
  C7: ["c", "e", "g", "bb"],
  Bb: ["bb", "d", "f"],
  Bdim: ["b", "d", "f", "ab"],
}
const A1 = [
  ["C", "e5:1 g5:1 c6:1 e6:2 c6:1 g5:2"],
  ["C", "a5:1 g5:1 e5:1 g5:3 -:2"],
  ["A7", "c#6:1 e6:1 a5:1 c#6:2 e6:1 g6:2"],
  ["A7", "f6:1 e6:1 c#6:1 a5:3 -:2"],
  ["D7", "f#5:1 a5:1 d6:1 f#6:2 d6:1 c6:2"],
  ["G7", "b5:1 a5:1 g5:1 f5:2 d5:1 b4:2"],
  ["C", "c5:1 e5:1 g5:1 c6:2 b5:1 c6:2"],
  ["G7", "d6:2 b5:1 g5:2 f5:1 d5:2"],
]
const A2 = [
  ["C", "e5:1 g5:1 c6:1 e6:2 c6:1 g5:2"],
  ["C", "a5:1 g5:1 e5:1 g5:3 -:2"],
  ["E7", "g#5:1 b5:1 e6:1 g#6:2 e6:1 d6:2"],
  ["E7", "d6:1 c6:1 b5:1 g#5:3 -:2"],
  ["F", "a5:1 c6:1 f6:1 a6:2 f6:1 c6:2"],
  ["Fm", "ab5:1 c6:1 f6:1 ab6:2 f6:1 c6:2"],
  ["C|G7", "g5:1 e6:1 d6:1 c6:1 b5:1 d6:1 f6:2"],
  ["C", "e6:2 c6:2 g5:2 c5:2"],
]
const B = [
  ["F", "c6:1 a5:1 f5:1 a5:1 c6:2 f6:2"],
  ["F", "e6:1 f6:1 g6:1 f6:3 -:2"],
  ["C7", "e6:1 g6:1 bb6:1 g6:2 e6:1 c6:2"],
  ["C7", "bb5:1 g5:1 e5:1 c5:3 -:2"],
  ["Bb", "d6:1 f6:1 bb6:1 f6:2 d6:1 bb5:2"],
  ["Bdim", "b5:1 d6:1 f6:1 ab6:2 f6:1 d6:2"],
  ["F|C7", "c6:2 a5:1 f5:1 g5:1 bb5:1 e6:2"],
  ["F|G7", "f6:2 -:1 f5:1 g5:1 b5:1 d6:2"],
]
export const RAG = [...A1, ...A2, ...B, ...A2]
const SEMI = 60 / 96 / 4 // a sixteenth at 96 to the quarter

/** The notes of bar `n` from `t`: [t, Hz, velocity, duration]. `volta` makes each round a little different. */
export function compasso(n, t, volta = 0) {
  const [acorde, linha] = RAG[n % RAG.length]
  const out = []
  // The left hand.
  const metades = acorde.split("|")
  for (let q = 0; q < 4; q++) {
    const nome = metades[metades.length === 2 && q >= 2 ? 1 : 0]
    const notas = ACORDES[nome]
    const tq = t + q * 2 * SEMI
    if (q % 2 === 0) {
      // Bass: the root, then the fifth (or the root an octave up).
      const raiz = notas[0]
      const baixo = q === 0 || metades.length === 2 ? `${raiz}2` : `${notas[2]}2`
      out.push([tq, hz(baixo), 0.75, SEMI * 1.8])
      out.push([tq, hz(baixo.replace("2", "3")), 0.4, SEMI * 1.8])
    } else {
      // The chord, round middle C.
      for (const x of notas.slice(0, 4)) {
        const f = hz(`${x}3`)
        out.push([tq, f < 180 ? f * 2 : f, 0.42, SEMI * 1.4])
      }
    }
  }
  // The right hand.
  let s = 0
  for (const passo of linha.split(" ")) {
    const [nome, d] = passo.split(":")
    const dur = Number(d)
    if (nome !== "-") {
      const acento = s === 0 || s === 3 ? 0.08 : 0
      // From the second round on, now and then an octave below doubles a long note.
      const vel = 0.62 + acento + (Math.random() - 0.5) * 0.08
      out.push([t + s * SEMI, hz(nome), vel, dur * SEMI * 0.92])
      if (volta % 2 === 1 && dur >= 2) out.push([t + s * SEMI, hz(nome) / 2, vel * 0.5, dur * SEMI * 0.9])
    }
    s += dur
  }
  return out
}
export const COMPASSO_S = 8 * SEMI

/**
 * The silent film's piano and projector. ligar() starts both (the rag from its top), desligar(fade) stops them,
 * abafar(sim) dips the piano for an intertitle's chord.
 */
// Under the game's sound: about −22 LUFS (measured offline), the details a little over it.
const NIVEL = 0.42
export function criarTrilha(ctx, saida) {
  // Old recording: no lows, no highs, a little warm.
  const mix = ctx.createGain()
  mix.gain.value = 0
  const hp = ctx.createBiquadFilter()
  hp.type = "highpass"
  hp.frequency.value = 110
  const lp = ctx.createBiquadFilter()
  lp.type = "lowpass"
  lp.frequency.value = 5200
  mix.connect(hp).connect(lp).connect(saida)
  const piano = ctx.createGain()
  piano.gain.value = 0.9
  piano.connect(mix)

  // The projector: the gate's clicks at 18 frames a second (the filter's film), the motor's whir, the reel's flutter.
  function projetorBuffer() {
    const sr = ctx.sampleRate
    const seg = 3
    const b = ctx.createBuffer(1, sr * seg, sr)
    const d = b.getChannelData(0)
    let lpv = 0
    for (let i = 0; i < d.length; i++) {
      const t = i / sr
      lpv += 0.02 * (Math.random() * 2 - 1 - lpv)
      const fase = (t * 18) % 1
      const clique = fase < 0.012 ? (Math.random() * 2 - 1) * (1 - fase / 0.012) * 0.9 : 0
      const segundo = Math.abs(fase - 0.5) < 0.006 ? (Math.random() * 2 - 1) * 0.35 : 0
      const motor = 0.35 * Math.sin(2 * Math.PI * 100 * t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 18 * t))
      d[i] = 0.5 * clique + segundo * 0.5 + 0.18 * motor + 2.2 * lpv
    }
    return b
  }
  const projetor = ctx.createGain()
  projetor.gain.value = 0.11
  const pf = ctx.createBiquadFilter()
  pf.type = "bandpass"
  pf.frequency.value = 1800
  pf.Q.value = 0.5
  projetor.connect(pf).connect(mix)
  let fonteProj = null
  let buf = null

  let tocando = false
  let prox = 0 // the next bar's start (ctx time)
  let n = 0
  let timer = 0
  function agendar() {
    // A quarter of a second ahead, the bars in turn.
    while (prox < ctx.currentTime + 0.25) {
      const volta = Math.floor(n / RAG.length)
      for (const [t, f, v, d] of compasso(n, prox, volta)) nota(ctx, piano, t + (Math.random() - 0.5) * 0.008, f, v, d)
      prox += COMPASSO_S
      n++
    }
  }
  return {
    get tocando() {
      return tocando
    },
    ligar() {
      if (tocando) return
      ctx.resume()
      tocando = true
      n = 0
      prox = ctx.currentTime + 0.12
      const t = ctx.currentTime
      mix.gain.cancelScheduledValues(t)
      mix.gain.setValueAtTime(mix.gain.value, t)
      mix.gain.linearRampToValueAtTime(NIVEL, t + 0.4)
      buf ||= projetorBuffer()
      fonteProj = ctx.createBufferSource()
      fonteProj.buffer = buf
      fonteProj.loop = true
      fonteProj.connect(projetor)
      fonteProj.start()
      agendar()
      timer = setInterval(agendar, 60)
    },
    desligar(fade = 0.8) {
      if (!tocando) return
      tocando = false
      clearInterval(timer)
      const t = ctx.currentTime
      mix.gain.cancelScheduledValues(t)
      mix.gain.setValueAtTime(mix.gain.value, t)
      mix.gain.linearRampToValueAtTime(0, t + fade)
      fonteProj?.stop(t + fade + 0.05)
      fonteProj = null
    },
    abafar(sim) {
      piano.gain.setTargetAtTime(sim ? 0.25 : 0.9, ctx.currentTime, 0.12)
    },
  }
}

// ---------- the details ----------
// The intertitle's chord, rolled up from the bass, one per card in turn.
const ACORDES_PLACA = [
  ["c2", "g2", "e3", "c4", "g4", "c5", "e5"], // "O Mímico": C, bright
  ["b1", "f2", "d3", "ab3", "b3", "f4", "ab4"], // "Silêncio.": diminished, the villain's
  ["c3", "e4", "g4"], // "…": a small one
  ["f2", "c3", "ab3", "c4", "f4", "ab4"], // "Nem uma palavra.": F minor
  ["g2", "d3", "b3", "f4", "g4", "b4"], // "(ele não vai falar)": G7, left hanging
  ["c2", "c3", "e4", "g4", "c5"], // "Fim do áudio."
  ["e5", "g5"], // "Shhh.": two quiet notes
]
export function acorde(ctx, saida, n = 0) {
  const notas = ACORDES_PLACA[n % ACORDES_PLACA.length]
  const t = ctx.currentTime + 0.02
  const g = ctx.createGain()
  g.gain.value = 0.5
  g.connect(saida)
  notas.forEach((x, i) => nota(ctx, g, t + i * 0.035, hz(x), i === 0 ? 0.85 : 0.7, 2.2))
}

// The curtains drawn apart: heavy cloth sliding, the rings on the rail.
export function cortina(ctx, saida) {
  const t = ctx.currentTime + 0.02
  const s = ctx.createBufferSource()
  s.buffer = ruido(ctx)
  s.loop = true
  const bp = ctx.createBiquadFilter()
  bp.type = "bandpass"
  bp.Q.value = 0.8
  bp.frequency.setValueAtTime(500, t)
  bp.frequency.exponentialRampToValueAtTime(1600, t + 0.7)
  bp.frequency.exponentialRampToValueAtTime(700, t + 1.5)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.16, t + 0.25)
  g.gain.setTargetAtTime(0.09, t + 0.3, 0.3)
  g.gain.setTargetAtTime(0, t + 1.2, 0.18)
  s.connect(bp).connect(g).connect(saida)
  s.start(t)
  s.stop(t + 2.2)
  // The rings: little metal ticks, faster then slower.
  for (let k = 0, at = t + 0.05; k < 14; k++) {
    at += 0.04 + 0.05 * (k / 14) ** 1.5 + Math.random() * 0.02
    const o = ctx.createOscillator()
    o.type = "triangle"
    o.frequency.value = 2400 + Math.random() * 900
    const og = ctx.createGain()
    og.gain.setValueAtTime(0.025 * (1 - k / 18), at)
    og.gain.exponentialRampToValueAtTime(0.0001, at + 0.05)
    o.connect(og).connect(saida)
    o.start(at)
    o.stop(at + 0.06)
  }
}

// The spotlight thrown on: a heavy switch's clunk, the arc's crackle settling into a low hum.
export function refletor(ctx, saida) {
  const t = ctx.currentTime + 0.02
  const o = ctx.createOscillator()
  o.frequency.setValueAtTime(110, t)
  o.frequency.exponentialRampToValueAtTime(48, t + 0.12)
  const og = ctx.createGain()
  og.gain.setValueAtTime(0.35, t)
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
  o.connect(og).connect(saida)
  o.start(t)
  o.stop(t + 0.25)
  const s = ctx.createBufferSource()
  s.buffer = ruido(ctx)
  const bp = ctx.createBiquadFilter()
  bp.type = "bandpass"
  bp.frequency.value = 2600
  bp.Q.value = 2
  const sg = ctx.createGain()
  sg.gain.setValueAtTime(0.22, t)
  sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
  s.connect(bp).connect(sg).connect(saida)
  s.start(t, Math.random() * 0.5, 0.08)
  // The hum, fading after a moment.
  const h = ctx.createOscillator()
  h.type = "sawtooth"
  h.frequency.value = 120
  const hl = ctx.createBiquadFilter()
  hl.type = "lowpass"
  hl.frequency.value = 400
  const hg = ctx.createGain()
  hg.gain.setValueAtTime(0, t)
  hg.gain.linearRampToValueAtTime(0.03, t + 0.08)
  hg.gain.setTargetAtTime(0, t + 0.6, 0.4)
  h.connect(hl).connect(hg).connect(saida)
  h.start(t)
  h.stop(t + 2.5)
}

// The beret landing: a soft felt puff and a light high note.
export function boina(ctx, saida) {
  const t = ctx.currentTime + 0.02
  const s = ctx.createBufferSource()
  s.buffer = ruido(ctx)
  const lp = ctx.createBiquadFilter()
  lp.type = "lowpass"
  lp.frequency.setValueAtTime(1400, t)
  lp.frequency.exponentialRampToValueAtTime(300, t + 0.1)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.28, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
  s.connect(lp).connect(g).connect(saida)
  s.start(t, Math.random() * 0.5, 0.16)
  nota(ctx, saida, t + 0.05, hz("g6"), 0.35, 0.5)
  nota(ctx, saida, t + 0.13, hz("c7"), 0.3, 0.7)
}
