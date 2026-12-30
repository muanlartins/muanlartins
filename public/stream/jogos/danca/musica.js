// The dance battle's music, made by code from the songs in notas.js, the same on the phone and on the live: the band
// (drums, bass, chords, by the part of the song) on a sequencer over the context's clock, and the melody, which is what
// the players tap: `lead(i, forte)` sounds note i. No samples: it may stay in the VOD.
import { compassosDe, notasDe, passoDe } from "./notas.js"

const hz = (n) => 440 * 2 ** ((n - 69) / 12)
const TOM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10 }
function acorde(nome) {
  const menor = nome.endsWith("m")
  const r = TOM[menor ? nome.slice(0, -1) : nome]
  return { baixo: 36 + (r > 6 ? r - 12 : r), notas: [0, menor ? 3 : 4, 7].map((i) => 60 + ((r + i) % 12)).sort((a, b) => a - b) }
}

/**
 * `inicio`: the context's time of the song's first step (it may be past: a phone that came back joins in the middle).
 * `melodia`: how loud the melody plays by itself, 0–1, a guide under the taps.
 */
export function criarMusica({ ctx, destino, musica, inicio, melodia = 0.25, volume = 1 }) {
  const passo = passoDe(musica)
  const total = compassosDe(musica) * 16
  const partes = musica.partes.flatMap((p) => p.compassos.map((_, i) => ({ nome: p.nome, i, n: p.compassos.length })))
  const acordes = musica.acordes.map(acorde)
  const notas = notasDe(musica)
  const batidas = new Set(notas.map((n) => n.passo)) // the steps with something to tap: the band strikes on them too
  const saida = ctx.createGain()
  saida.gain.value = volume
  const teto = ctx.createDynamicsCompressor()
  teto.threshold.value = -14
  teto.ratio.value = 6
  teto.attack.value = 0.004
  teto.release.value = 0.16
  saida.connect(teto).connect(destino)
  const grupo = (g) => {
    const x = ctx.createGain()
    x.gain.value = g
    x.connect(saida)
    return x
  }
  const bateria = grupo(0.95)
  const banda = grupo(0.8) // pumped down by each kick
  const voz = grupo(0.9)
  const eco = ctx.createDelay(1)
  eco.delayTime.value = passo * 3
  const volta = ctx.createGain()
  volta.gain.value = 0.28
  eco.connect(volta).connect(eco)
  volta.connect(saida)
  const ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  ruido.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1))
  const vivas = new Set()
  const guarda = (n) => (vivas.add(n), (n.onended = () => vivas.delete(n)))

  function osc(f, t, dur, { tipo = "sine", g = 0.3, ate = 0, corte = 0, abre = 0, q = 1, em = banda, desafina = 0, ataque = 0.004, eco: e = 0 } = {}) {
    const o = ctx.createOscillator()
    o.type = tipo
    o.detune.value = desafina
    o.frequency.setValueAtTime(f, t)
    if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur * 0.6)
    const v = ctx.createGain()
    v.gain.setValueAtTime(0, t)
    v.gain.linearRampToValueAtTime(g, t + ataque)
    v.gain.exponentialRampToValueAtTime(0.0008, t + dur)
    let s = o
    if (corte) {
      const fl = ctx.createBiquadFilter()
      fl.type = "lowpass"
      fl.Q.value = q
      fl.frequency.setValueAtTime(abre || corte, t)
      if (abre) fl.frequency.exponentialRampToValueAtTime(corte, t + dur * 0.7)
      s = o.connect(fl)
    }
    s.connect(v).connect(em)
    if (e) {
      const x = ctx.createGain()
      x.gain.value = e
      v.connect(x).connect(eco)
    }
    o.start(t)
    o.stop(t + dur + 0.03)
    guarda(o)
  }
  function sopro(t, dur, { tipo = "highpass", f = 7000, ate = 0, q = 0.8, g = 0.1, em = bateria, ataque = 0.002 } = {}) {
    const s = ctx.createBufferSource()
    s.buffer = ruido
    s.loop = true
    const fl = ctx.createBiquadFilter()
    fl.type = tipo
    fl.Q.value = q
    fl.frequency.setValueAtTime(f, t)
    if (ate) fl.frequency.exponentialRampToValueAtTime(ate, t + dur)
    const v = ctx.createGain()
    v.gain.setValueAtTime(0, t)
    v.gain.linearRampToValueAtTime(g, t + ataque)
    v.gain.exponentialRampToValueAtTime(0.0008, t + dur)
    s.connect(fl).connect(v).connect(em)
    s.start(t, Math.random() * 0.9)
    s.stop(t + dur + 0.02)
    guarda(s)
  }
  const bumbo = (t, g = 0.95) => {
    osc(150, t, 0.3, { g, ate: 44, em: bateria })
    sopro(t, 0.012, { f: 3000, g: 0.16 })
    banda.gain.setValueAtTime(0.42, t)
    banda.gain.linearRampToValueAtTime(0.8, t + passo * 2.6)
  }
  const palma = (t, g = 0.34) => {
    for (const d of [0, 0.011, 0.024]) sopro(t + d, d === 0.024 ? 0.16 : 0.02, { tipo: "bandpass", f: 1500, q: 0.9, g })
  }
  const prato = (t, aberto = false, g = 0.085) => sopro(t, aberto ? 0.17 : 0.035, { f: 8200, g })
  const tambor = (t, f, g = 0.5) => osc(f * 1.5, t, 0.2, { g, ate: f, em: bateria })
  const crash = (t) => sopro(t, 1.5, { f: 5200, g: 0.16 })

  function banda16(k, t) {
    const c = Math.floor(k / 16)
    const s = k % 16
    const { nome, i, n } = partes[c]
    const ac = acordes[c % 4]
    if (nome === "fim") {
      if (i === 0 && s === 0) {
        bumbo(t)
        crash(t)
        for (const x of ac.notas) osc(hz(x), t, 2.2, { tipo: "sawtooth", g: 0.09, corte: 700, abre: 4500, eco: 0.5 })
        osc(hz(ac.baixo), t, 1.8, { tipo: "sawtooth", g: 0.3, corte: 500 })
      }
      return
    }
    const ref = nome === "refrao"
    const sobe = nome === "sobe"
    const nota = batidas.has(k)
    if ((ref || nome === "a") && i === 0 && s === 0) crash(t)
    // every note to tap is heard in the band: a chord and a click
    if (nota) {
      for (const x of ac.notas) osc(hz(x + 12), t, passo * 1.5, { tipo: musica.id === "disco" ? "sawtooth" : "square", g: 0.06, corte: 1500, abre: 5200, desafina: 6, eco: 0.2 })
      osc(1250, t, 0.045, { tipo: "triangle", g: 0.22, ate: 800, em: bateria, ataque: 0.001 })
      sopro(t, 0.05, { tipo: "bandpass", f: 2600, q: 1, g: 0.22 })
    }
    if (musica.id === "disco") {
      if (nome === "entrada") {
        if (s % 4 === 0) bumbo(t, 0.8)
        if (c === 1 && s % 4 === 2) prato(t, true)
        // the count: four sticks before the first note
        if (c === 1 && s % 4 === 0) osc(s === 12 ? 1900 : 1400, t, 0.05, { tipo: "square", g: 0.09, em: bateria })
        return
      }
      if (sobe && i === n - 1) {
        if (s < 12) palma(t, 0.1 + s * 0.018)
        return s === 0 ? sopro(t, passo * 15, { tipo: "bandpass", f: 500, ate: 7000, q: 1.5, g: 0.16, ataque: passo * 13 }) : undefined
      }
      if (s % 4 === 0) bumbo(t)
      if (s === 4 || s === 12) palma(t)
      prato(t, s % 4 === 2, s % 4 === 2 ? 0.1 : 0.05)
      if (sobe && s % 2 === 0) palma(t, 0.07 + i * 0.03)
      // the bass jumps octaves on the eighths
      if (s % 2 === 0) osc(hz(ac.baixo + (s % 4 === 2 ? 12 : 0)), t, passo * 1.7, { tipo: "sawtooth", g: 0.34, corte: 420, abre: 1700, q: 5 })
      if (ref && s === 0) for (const x of ac.notas) for (const d of [-9, 9]) osc(hz(x), t, passo * 15.5, { tipo: "sawtooth", g: 0.034, corte: 1900, desafina: d, ataque: 0.05 })
      return
    }
    // funk
    if (nome === "entrada") {
      if (c === 1 || s % 8 === 0) if ([0, 3, 6, 8, 11, 14].includes(s)) tambor(t, s % 8 === 0 ? 62 : 120 + (s % 3) * 40, 0.5)
      if (c === 1 && s % 4 === 0) osc(s === 12 ? 1900 : 1400, t, 0.05, { tipo: "square", g: 0.09, em: bateria })
      return
    }
    if (sobe && i === n - 1) {
      if (s < 12) tambor(t, 100 + s * 14, 0.3)
      return s === 0 ? sopro(t, passo * 15, { tipo: "bandpass", f: 500, ate: 7000, q: 1.5, g: 0.16, ataque: passo * 13 }) : undefined
    }
    // straight while it's getting going, and the funk's 3 + 3 + 2 in the chorus, where the notes are
    if (ref ? s === 0 || s === 8 : s % 4 === 0) bumbo(t)
    if (ref ? nota && s % 8 !== 0 : s === 4 || s === 12) palma(t, 0.32)
    if (ref && nota) tambor(t, { 0: 120, 3: 150, 6: 190, 8: 120, 11: 150, 12: 170, 14: 210 }[s] ?? 150, 0.36)
    prato(t, false, s % 4 === 2 ? 0.09 : 0.04)
    if (ref ? nota : s % 4 === 0) osc(hz(ac.baixo + (s >= 12 ? 12 : 0)), t, passo * 2.2, { tipo: "square", g: 0.24, corte: 260, abre: 900, q: 4 })
    if (sobe && s % 2 === 0) sopro(t, 0.05, { f: 4000, g: 0.05 + i * 0.03 })
  }

  /** The melody's note `i`; `forte`, somebody hit it: a sparkle over it, short, since a tap is never quite on time. */
  function lead(i, forte = true, t = ctx.currentTime) {
    const n = notas[i]
    if (!n) return
    if (forte) return osc(hz(n.midi + 12), t, 0.16, { tipo: "triangle", g: 0.2, em: voz, eco: 0.3 })
    const g = 0.24 * melodia * (n.dupla ? 0.75 : 1)
    if (g < 0.004) return
    const dur = n.dur ? n.dur : passo * 2.6
    osc(hz(n.midi), t, dur, { tipo: "sawtooth", g: g * 0.55, corte: 1600, abre: 6500, q: 2, em: voz })
    osc(hz(n.midi), t, dur, { tipo: "square", g: g * 0.35, corte: 2600, desafina: 8, em: voz })
  }

  // ---------- the sequencer ----------
  let k = Math.max(0, Math.ceil((ctx.currentTime + 0.05 - inicio) / passo))
  let q = notas.findIndex((n) => inicio + n.t > ctx.currentTime)
  if (q < 0) q = notas.length
  function adiantar() {
    if (ctx.state !== "running") return
    const ate = ctx.currentTime + 0.45
    for (; k < total && inicio + k * passo < ate; k++) {
      const t = inicio + k * passo
      if (t > ctx.currentTime) banda16(k, t)
    }
    for (; melodia && q < notas.length && inicio + notas[q].t < ate; q++) if (inicio + notas[q].t > ctx.currentTime) lead(q, false, inicio + notas[q].t)
  }
  adiantar()
  const relogio = setInterval(adiantar, 100)
  return {
    lead,
    passo,
    /** Where the song is, in seconds, as the context plays it. */
    get t() {
      return ctx.currentTime - inicio
    },
    /** Fades out and lets everything go. */
    parar(some = 0.4) {
      clearInterval(relogio)
      saida.gain.setTargetAtTime(0, ctx.currentTime, some / 3)
      setTimeout(() => {
        for (const o of vivas) try { o.stop() } catch {}
        saida.disconnect()
        teto.disconnect()
      }, some * 1000 + 200)
    },
  }
}
