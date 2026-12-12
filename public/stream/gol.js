// The goal's song (2026-12-11, Luan: "uma musiquinha quando tocar gol… uma autoral nossa"): one tune, sung as
// "muan-lar-TINS" (sol, dó, MI: up a fourth, then the third, held), dressed in five styles to pick from. Each style
// plays the same score, so whichever is picked, the tune stays the channel's: the goal, and later the intro, the
// champions, the goodbye. Synthesized here, no samples but the CC0 crowd (sons/campeonato/torcida-jogo.mp3, see
// brand/README.md), so it may go into the VOD and the reels.
//
// Versions, by the goal: "normal"; "golaco" (fast or aerial: the tune climbs twice more, the crowd in); "decisivo"
// (overtime, the one that ends a series: a drum roll before, the tune climbing, three hits after); "contra" (an own
// goal: the tune falling and going flat). And the tournaments' moments, which the Campeonato scene plays: "abertura"
// (the teams' intro), "classificado" (a bracket's match won before the final), "podio" (a tournament over).
//
// Plain script, no build: sets window.Gol. Gol.tocar(ctx, out, tema, versao, { torcida }) plays into any AudioContext,
// live or offline, and returns the seconds it lasts; brand/twitch/gol.mjs renders every pair to WAV.

;(() => {
  // ---------- notes and time ----------
  const NOMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  /** "F#4" → Hz. */
  function hz(nota) {
    const [, l, acc, o] = /^([A-G])([#b]?)(-?\d)$/.exec(nota)
    const n = NOMES[l] + (acc === "#" ? 1 : acc === "b" ? -1 : 0) + (Number(o) + 1) * 12
    return 440 * 2 ** ((n - 69) / 12)
  }

  // ---------- the score ----------
  // In beats. mel: the tune; acorde: the chords under it; baixo: the bass; hit: a full-band stab (with the crash);
  // rufo: a drum roll's crescendo. The phrases climb: sol-dó-MI on C, lá-ré-FÁ on Dm, si-ré-SOL on G, then the high dó.
  const FRASES = {
    I: { mel: ["G4", "C5", "E5"], acorde: ["C4", "E4", "G4"], baixo: "C2" },
    ii: { mel: ["A4", "D5", "F5"], acorde: ["D4", "F4", "A4"], baixo: "D2" },
    V: { mel: ["B4", "D5", "G5"], acorde: ["B3", "D4", "G4"], baixo: "G1" },
  }
  /** A phrase at `t`: two eighths and the held note; the chord and the bass from its first note. */
  function frase(ev, t, f, longa = 1.5) {
    const { mel, acorde, baixo } = FRASES[f]
    ev.push({ papel: "mel", t, dur: 0.45, nota: mel[0] }, { papel: "mel", t: t + 0.5, dur: 0.45, nota: mel[1] },
      { papel: "mel", t: t + 1, dur: longa, nota: mel[2], acento: true })
    ev.push({ papel: "acorde", t, dur: 1 + longa, notas: acorde }, { papel: "baixo", t, dur: 1 + longa, nota: baixo })
  }
  /** The ending: sol-dó-mi-sol up to the high dó, held on the C chord, and the stab under it. */
  function final(ev, t, segura = 2) {
    ;["G4", "C5", "E5", "G5"].forEach((nota, i) => ev.push({ papel: "mel", t: t + i * 0.25, dur: 0.22, nota }))
    ev.push({ papel: "mel", t: t + 1, dur: segura, nota: "C6", acento: true })
    ev.push({ papel: "acorde", t: t + 1, dur: segura, notas: ["C4", "E4", "G4", "C5"] }, { papel: "baixo", t: t + 1, dur: segura, nota: "C2" })
    ev.push({ papel: "hit", t: t + 1 })
  }

  const PARTITURAS = {
    // GOL! (stab) · muan-lar-TINS · sol-dó-mi-sol DÓ!
    normal() {
      const ev = [{ papel: "hit", t: 0 }]
      frase(ev, 1, "I")
      final(ev, 3.5)
      return { ev, batidas: 6.5 }
    },
    golaco() {
      const ev = [{ papel: "hit", t: 0 }]
      frase(ev, 1, "I", 1)
      frase(ev, 3, "ii", 1)
      frase(ev, 5, "V", 1)
      final(ev, 7, 2.5)
      return { ev, batidas: 10.5 }
    },
    decisivo() {
      const ev = [{ papel: "rufo", t: 0, dur: 2 }, { papel: "hit", t: 2 }]
      frase(ev, 3, "I", 1)
      frase(ev, 5, "ii", 1)
      frase(ev, 7, "V", 1)
      final(ev, 9, 1.5)
      // é-cam-PEÃO: three stabs on the tonic, the last held.
      for (const [t, dur] of [[11.5, 0.4], [12, 0.4], [12.5, 2.5]]) {
        ev.push({ papel: "hit", t }, { papel: "mel", t, dur, nota: "C6", acento: true },
          { papel: "acorde", t, dur, notas: ["C4", "E4", "G4", "C5"] }, { papel: "baixo", t, dur, nota: "C2" })
      }
      return { ev, batidas: 15 }
    },
    // The tournaments' moments (2026-12-11, the Campeonato scene; Luan: "com os novos sons que fizemos, podemos
    // incorporar pra melhorar a atmosfera do campeonato"), the same tune:
    // "abertura", the teams' intro: a drum roll, the stab, muan-lar-TINS once and the stab held.
    abertura() {
      const ev = [{ papel: "rufo", t: 0, dur: 2 }, { papel: "hit", t: 2 }]
      frase(ev, 3, "I", 1)
      ev.push({ papel: "hit", t: 5 }, { papel: "acorde", t: 5, dur: 1.5, notas: ["C4", "E4", "G4", "C5"] }, { papel: "baixo", t: 5, dur: 1.5, nota: "C2" }, { papel: "mel", t: 5, dur: 1.5, nota: "C5", acento: true })
      return { ev, batidas: 7 }
    },
    // "classificado", a bracket's match won before the final: the tune twice, the second time from the dominant, and up.
    classificado() {
      const ev = [{ papel: "hit", t: 0 }]
      frase(ev, 1, "I", 1)
      frase(ev, 3, "V", 1)
      final(ev, 5, 2)
      return { ev, batidas: 8 }
    },
    // "podio", a tournament over: the decisive one's climb, held longer, three é-cam-PEÃO stabs and the high dó held.
    podio() {
      const ev = [{ papel: "rufo", t: 0, dur: 3 }, { papel: "hit", t: 3 }]
      frase(ev, 4, "I", 1.5)
      frase(ev, 6.5, "ii", 1.5)
      frase(ev, 9, "V", 1.5)
      final(ev, 11.5, 2)
      for (const [t, dur] of [[14.5, 0.4], [15, 0.4], [15.5, 4]]) {
        ev.push({ papel: "hit", t }, { papel: "mel", t, dur, nota: "C6", acento: true },
          { papel: "acorde", t, dur, notas: ["C4", "E4", "G4", "C5"] }, { papel: "baixo", t, dur, nota: "C2" })
      }
      return { ev, batidas: 20 }
    },
    // The tune upside down and slower: MI-dó-sol, then it sags a semitone on the way down.
    contra() {
      const ev = []
      ev.push({ papel: "mel", t: 0, dur: 0.45, nota: "E5" }, { papel: "mel", t: 0.5, dur: 0.45, nota: "C5" },
        { papel: "mel", t: 1, dur: 0.9, nota: "G4" }, { papel: "mel", t: 2, dur: 2, nota: "F#4", caindo: true })
      ev.push({ papel: "acorde", t: 0, dur: 2, notas: ["C4", "Eb4", "G4"] }, { papel: "acorde", t: 2, dur: 2, notas: ["C4", "Eb4", "F#4"] })
      ev.push({ papel: "baixo", t: 0, dur: 2, nota: "C2" }, { papel: "baixo", t: 2, dur: 2, nota: "F#1", caindo: true })
      return { ev, batidas: 4.5, triste: true }
    },
  }

  // ---------- building blocks ----------
  const ruidos = new WeakMap()
  function ruido(ctx) {
    if (!ruidos.has(ctx)) {
      const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const d = b.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      ruidos.set(ctx, b)
    }
    return ruidos.get(ctx)
  }
  /** Noise from `t` for `seg` seconds through a filter, with an envelope; returns its gain to shape further. */
  function chiado(ctx, out, t, seg, { tipo = "bandpass", f = 2000, q = 1, pico = 0.5, ataque = 0.002, pan = 0 } = {}) {
    const src = ctx.createBufferSource()
    src.buffer = ruido(ctx)
    src.loop = true
    const fil = ctx.createBiquadFilter()
    fil.type = tipo
    fil.frequency.value = f
    fil.Q.value = q
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(pico, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(seg, ataque + 0.01))
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    src.connect(fil).connect(g).connect(p).connect(out)
    src.start(t, Math.random() * 1.5)
    src.stop(t + seg + 0.05)
    return { g, fil }
  }
  /** An oscillator with a plain attack/release envelope, optionally gliding to `ate`. */
  function tom(ctx, out, t, f, seg, { forma = "sine", pico = 0.3, ataque = 0.005, ate = null, glide = 0.1, onda = null, detune = 0, pan = 0 } = {}) {
    const o = ctx.createOscillator()
    if (onda) o.setPeriodicWave(onda)
    else o.type = forma
    o.frequency.setValueAtTime(f, t)
    if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + glide)
    o.detune.value = detune
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(pico, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + seg)
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    o.connect(g).connect(p).connect(out)
    o.start(t)
    o.stop(t + seg + 0.05)
    return { o, g }
  }
  /** A held note: attack, sustain at `sus`, release after `seg`. */
  function envelope(ctx, t, seg, { pico = 0.3, ataque = 0.02, sus = 0.7, decai = 0.15, solta = 0.12 } = {}) {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(pico, t + ataque)
    g.gain.setTargetAtTime(pico * sus, t + ataque, decai)
    g.gain.setTargetAtTime(0, t + seg, solta)
    return g
  }
  /** A room: a convolver with a decaying noise tail mixed in. */
  function sala(ctx, out, { seg = 1.6, molhado = 0.22, decai = 3 } = {}) {
    const entra = ctx.createGain()
    const conv = ctx.createConvolver()
    const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * seg), ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** decai
    }
    conv.buffer = ir
    const seco = ctx.createGain()
    seco.gain.value = 1 - molhado / 2
    const envia = ctx.createGain()
    envia.gain.value = molhado
    entra.connect(seco).connect(out)
    entra.connect(envia).connect(conv).connect(out)
    return entra
  }
  /** Soft clipping, `k` how hard. */
  function saturar(ctx, k = 2) {
    const ws = ctx.createWaveShaper()
    const c = new Float32Array(1024)
    for (let i = 0; i < c.length; i++) {
      const x = (i / (c.length - 1)) * 2 - 1
      c[i] = Math.tanh(k * x) / Math.tanh(k)
    }
    ws.curve = c
    ws.oversample = "2x"
    return ws
  }
  /** A pulse wave of duty `d` (the 8-bit lead). */
  const pulsos = new Map()
  function pulso(ctx, d) {
    const key = `${d}`
    if (!pulsos.has(ctx)) pulsos.set(ctx, {})
    const cache = pulsos.get(ctx)
    if (!cache[key]) {
      const n = 48
      const re = new Float32Array(n)
      const im = new Float32Array(n)
      for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * d)
      cache[key] = ctx.createPeriodicWave(re, im)
    }
    return cache[key]
  }

  // ---------- drums ----------
  const bateria = {
    bumbo(ctx, out, t, { pico = 0.9, de = 150, ate = 45, seg = 0.4 } = {}) {
      tom(ctx, out, t, de, seg, { pico, ate, glide: 0.09 })
      chiado(ctx, out, t, 0.02, { tipo: "highpass", f: 3000, pico: pico * 0.25 })
    },
    caixa(ctx, out, t, { pico = 0.5, seg = 0.18, pan = 0 } = {}) {
      chiado(ctx, out, t, seg, { f: 1900, q: 0.8, pico, pan })
      tom(ctx, out, t, 200, 0.09, { forma: "triangle", pico: pico * 0.6, ate: 160, glide: 0.05, pan })
    },
    palma(ctx, out, t, { pico = 0.45 } = {}) {
      for (const d of [0, 0.011, 0.022]) chiado(ctx, out, t + d, 0.02, { f: 1200, q: 1.2, pico })
      chiado(ctx, out, t + 0.03, 0.16, { f: 1200, q: 1.2, pico: pico * 0.6 })
    },
    chimbal(ctx, out, t, { pico = 0.12, aberto = false, pan = 0.3 } = {}) {
      chiado(ctx, out, t, aberto ? 0.22 : 0.035, { tipo: "highpass", f: 7500, pico, pan })
    },
    prato(ctx, out, t, { pico = 0.32, seg = 2.2 } = {}) {
      chiado(ctx, out, t, seg, { tipo: "highpass", f: 4500, pico, pan: -0.25 })
      chiado(ctx, out, t, seg * 0.7, { f: 6200, q: 3, pico: pico * 0.5, pan: 0.25 })
    },
    tambor(ctx, out, t, { pico = 0.7, f = 92, seg = 1.4 } = {}) {
      tom(ctx, out, t, f * 1.08, seg, { pico, ate: f, glide: 0.2 })
      chiado(ctx, out, t, 0.25, { tipo: "lowpass", f: 900, pico: pico * 0.35 })
    },
    // Samba's: the surdo (open or muffled), the tamborim, the agogô's two bells, the whistle, the ganzá.
    surdo(ctx, out, t, { pico = 0.85, abafado = false } = {}) {
      tom(ctx, out, t, 72, abafado ? 0.14 : 0.75, { pico, ate: 58, glide: 0.12 })
      chiado(ctx, out, t, 0.04, { tipo: "lowpass", f: 600, pico: pico * 0.3 })
    },
    tamborim(ctx, out, t, { pico = 0.25, pan = 0.35 } = {}) {
      tom(ctx, out, t, 980, 0.06, { pico, ate: 900, glide: 0.04, pan })
      chiado(ctx, out, t, 0.05, { f: 3200, q: 1.5, pico: pico * 0.8, pan })
    },
    agogo(ctx, out, t, { pico = 0.16, alto = true, pan = -0.35 } = {}) {
      const f = alto ? 1240 : 930
      for (const [r, a, s] of [[1, 1, 0.35], [2.76, 0.4, 0.18], [5.4, 0.18, 0.08]]) tom(ctx, out, t, f * r, s, { pico: pico * a, pan })
    },
    apito(ctx, out, t, seg, { pico = 0.07 } = {}) {
      const o = ctx.createOscillator()
      o.frequency.value = 2950
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 34
      const fundo = ctx.createGain()
      fundo.gain.value = 140
      lfo.connect(fundo).connect(o.frequency)
      const am = ctx.createGain()
      am.gain.value = 0
      const lfoA = ctx.createGain()
      lfoA.gain.value = 0.5
      lfo.connect(lfoA).connect(am.gain)
      const g = envelope(ctx, t, seg, { pico, ataque: 0.01, sus: 0.9, solta: 0.03 })
      o.connect(am)
      const base = ctx.createConstantSource()
      base.offset.value = 0.5
      base.connect(am.gain)
      am.connect(g).connect(out)
      for (const n of [o, lfo, base]) {
        n.start(t)
        n.stop(t + seg + 0.2)
      }
    },
    ganza(ctx, out, t, { pico = 0.07 } = {}) {
      chiado(ctx, out, t, 0.06, { tipo: "highpass", f: 5500, pico, ataque: 0.015, pan: 0.15 })
    },
    // Phonk's 808 cowbell, tuned: two squares a ~1.44 apart through a band-pass.
    cowbell(ctx, out, t, f, seg, { pico = 0.22 } = {}) {
      const bp = ctx.createBiquadFilter()
      bp.type = "bandpass"
      bp.frequency.value = f * 3.2
      bp.Q.value = 1.4
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(pico, t + 0.002)
      g.gain.exponentialRampToValueAtTime(pico * 0.35, t + 0.05)
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.25, seg))
      bp.connect(g).connect(out)
      for (const r of [1, 1.44]) {
        const o = ctx.createOscillator()
        o.type = "square"
        o.frequency.value = f * r
        o.connect(bp)
        o.start(t)
        o.stop(t + Math.max(0.25, seg) + 0.05)
      }
    },
    // A noise drum for the 8-bit kit.
    ruido8(ctx, out, t, { pico = 0.25, seg = 0.08, f = 3000 } = {}) {
      chiado(ctx, out, t, seg, { tipo: "lowpass", f, pico })
    },
    /** A riser: noise sweeping up and swelling, for `seg` seconds before `t + seg`. */
    subida(ctx, out, t, seg, { pico = 0.25 } = {}) {
      const { g, fil } = chiado(ctx, out, t, seg + 0.05, { f: 300, q: 2, pico: 0.001, ataque: 0.001 })
      g.gain.cancelScheduledValues(t)
      g.gain.setValueAtTime(0.001, t)
      g.gain.exponentialRampToValueAtTime(pico, t + seg)
      g.gain.linearRampToValueAtTime(0, t + seg + 0.04)
      fil.frequency.setValueAtTime(300, t)
      fil.frequency.exponentialRampToValueAtTime(7000, t + seg)
    },
  }

  // ---------- voices (the instruments that play the tune and the chords) ----------
  const vozes = {
    /** A brass section: three detuned saws, a filter that opens on the attack, a late vibrato. */
    metal(ctx, out, t, f, seg, { pico = 0.12, brilho = 1, pan = 0 } = {}) {
      const lp = ctx.createBiquadFilter()
      lp.type = "lowpass"
      lp.Q.value = 0.9
      const topo = Math.min(14000, f * (6 + 4 * brilho))
      lp.frequency.setValueAtTime(f * 1.2, t)
      lp.frequency.linearRampToValueAtTime(topo, t + 0.045)
      lp.frequency.setTargetAtTime(Math.min(9000, f * (3.5 + 2 * brilho)), t + 0.05, 0.12)
      const g = envelope(ctx, t, seg, { pico, ataque: 0.025, sus: 0.72, decai: 0.12, solta: 0.08 })
      const p = ctx.createStereoPanner()
      p.pan.value = pan
      lp.connect(g).connect(p).connect(out)
      const vib = ctx.createOscillator()
      vib.frequency.value = 5.4
      const prof = ctx.createGain()
      prof.gain.setValueAtTime(0, t)
      prof.gain.linearRampToValueAtTime(0, t + 0.25)
      prof.gain.linearRampToValueAtTime(f * 0.006, t + 0.6)
      vib.connect(prof)
      for (const d of [-8, 0, 8]) {
        const o = ctx.createOscillator()
        o.type = "sawtooth"
        o.frequency.value = f
        o.detune.value = d
        prof.connect(o.frequency)
        o.connect(lp)
        o.start(t)
        o.stop(t + seg + 0.5)
      }
      vib.start(t)
      vib.stop(t + seg + 0.5)
    },
    /** A plucked string (cavaquinho): a bright saw whose filter closes fast. */
    corda(ctx, out, t, f, seg, { pico = 0.14, pan = 0 } = {}) {
      const lp = ctx.createBiquadFilter()
      lp.type = "lowpass"
      lp.frequency.setValueAtTime(f * 9, t)
      lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.25)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(pico, t + 0.003)
      g.gain.exponentialRampToValueAtTime(pico * 0.3, t + 0.2)
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(seg + 0.2, 1.4))
      const p = ctx.createStereoPanner()
      p.pan.value = pan
      lp.connect(g).connect(p).connect(out)
      for (const d of [-4, 4]) {
        const o = ctx.createOscillator()
        o.type = "sawtooth"
        o.frequency.value = f
        o.detune.value = d
        o.connect(lp)
        o.start(t)
        o.stop(t + 1.5)
      }
    },
    /** The 8-bit lead: a 25% pulse with a little vibrato on long notes; `onda` .125 for the harmony. */
    chip(ctx, out, t, f, seg, { pico = 0.09, duty = 0.25, pan = 0, vibrato = true } = {}) {
      const o = ctx.createOscillator()
      o.setPeriodicWave(pulso(ctx, duty))
      o.frequency.value = f
      if (vibrato && seg > 0.4) {
        const v = ctx.createOscillator()
        v.frequency.value = 6
        const pv = ctx.createGain()
        pv.gain.setValueAtTime(0, t)
        pv.gain.linearRampToValueAtTime(0, t + 0.2)
        pv.gain.linearRampToValueAtTime(f * 0.012, t + 0.4)
        v.connect(pv).connect(o.frequency)
        v.start(t)
        v.stop(t + seg + 0.1)
      }
      const g = ctx.createGain()
      g.gain.setValueAtTime(pico, t)
      g.gain.setValueAtTime(pico * 0.8, t + 0.06)
      g.gain.setValueAtTime(pico * 0.8, t + seg)
      g.gain.linearRampToValueAtTime(0, t + seg + 0.02)
      const p = ctx.createStereoPanner()
      p.pan.value = pan
      o.connect(g).connect(p).connect(out)
      o.start(t)
      o.stop(t + seg + 0.05)
    },
    /** A supersaw (the electronic drop's): seven saws spread wide. */
    supersaw(ctx, out, t, f, seg, { pico = 0.07, pan = 0 } = {}) {
      const lp = ctx.createBiquadFilter()
      lp.type = "lowpass"
      lp.frequency.value = Math.min(12000, f * 8)
      const g = envelope(ctx, t, seg, { pico, ataque: 0.01, sus: 0.85, decai: 0.2, solta: 0.1 })
      lp.connect(g).connect(out)
      ;[-28, -17, -7, 0, 7, 17, 28].forEach((d, i) => {
        const o = ctx.createOscillator()
        o.type = "sawtooth"
        o.frequency.value = f
        o.detune.value = d
        const p = ctx.createStereoPanner()
        p.pan.value = Math.max(-1, Math.min(1, pan + (i - 3) * 0.22))
        o.connect(p).connect(lp)
        o.start(t)
        o.stop(t + seg + 0.4)
      })
    },
    /** The 808: a sine with a punch of pitch at the start, driven a little, gliding when it falls. */
    oitocentos(ctx, out, t, f, seg, { pico = 0.5, caindo = false } = {}) {
      const o = ctx.createOscillator()
      o.frequency.setValueAtTime(f * 2.2, t)
      o.frequency.exponentialRampToValueAtTime(f, t + 0.04)
      if (caindo) o.frequency.exponentialRampToValueAtTime(f * 0.7, t + seg)
      const sat = saturar(ctx, 2.5)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(pico, t + 0.004)
      g.gain.setTargetAtTime(pico * 0.7, t + 0.05, 0.3)
      g.gain.setTargetAtTime(0, t + seg, 0.08)
      o.connect(sat).connect(g).connect(out)
      o.start(t)
      o.stop(t + seg + 0.5)
    },
    /** A plain bass: a triangle (8-bit) or a filtered saw. */
    baixo(ctx, out, t, f, seg, { pico = 0.3, forma = "sawtooth", caindo = false } = {}) {
      const o = ctx.createOscillator()
      o.type = forma
      o.frequency.setValueAtTime(f, t)
      if (caindo) o.frequency.exponentialRampToValueAtTime(f * 0.75, t + seg)
      const lp = ctx.createBiquadFilter()
      lp.type = "lowpass"
      lp.frequency.value = forma === "triangle" ? 6000 : 420
      const g = envelope(ctx, t, seg, { pico, ataque: 0.008, sus: 0.8, solta: 0.06 })
      o.connect(lp).connect(g).connect(out)
      o.start(t)
      o.stop(t + seg + 0.4)
    },
  }

  /** The CC0 crowd from `torcida` (an AudioBuffer) at `t`, swelling in and fading out over `seg`. */
  function multidao(ctx, out, torcida, t, seg, { pico = 0.5, de = 0 } = {}) {
    if (!torcida) return
    const src = ctx.createBufferSource()
    src.buffer = torcida
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(pico, t + 0.25)
    g.gain.setValueAtTime(pico, t + seg - 1.2)
    g.gain.linearRampToValueAtTime(0, t + seg)
    src.connect(g).connect(out)
    src.start(t, de, seg + 0.1)
  }

  // ---------- the five styles ----------
  // Each: bpm, and how it plays each role of the score. `b` turns beats into seconds from the start.
  const TEMAS = {
    // A stadium fanfare: the brass section, timpani and cymbals, the crowd.
    estadio: {
      nome: "Fanfarra de estádio",
      bpm: 128,
      sala: { seg: 2.2, molhado: 0.3 },
      mel(c, o, t, f, s, e) { vozes.metal(c, o, t, f, s, { pico: e.acento ? 0.13 : 0.11, brilho: 1.2 }); vozes.metal(c, o, t, f / 2, s, { pico: 0.06, brilho: 0.6, pan: -0.3 }) },
      acorde(c, o, t, notas, s) { notas.forEach((n, i) => vozes.metal(c, o, t, hz(n), s, { pico: 0.035, brilho: 0.5, pan: (i - 1) * 0.4 })) },
      baixo(c, o, t, f, s, e) { vozes.baixo(c, o, t, f, s, { pico: 0.22, caindo: e.caindo }) },
      hit(c, o, t) { bateria.tambor(c, o, t, { pico: 0.8 }); bateria.prato(c, o, t); bateria.bumbo(c, o, t, { pico: 0.7 }) },
      ritmo(c, o, b, batidas, triste) {
        for (let k = 0; k < batidas - 1; k++) {
          if (triste) { if (k % 2 === 0) bateria.tambor(c, o, b(k), { pico: 0.35, f: 70 }); continue }
          bateria.caixa(c, o, b(k + 0.5), { pico: 0.18 })
          if (k % 2 === 1) bateria.caixa(c, o, b(k + 0.75), { pico: 0.12 })
        }
      },
      rufo(c, o, t, seg) { for (let x = 0; x < seg; x += 0.045) bateria.caixa(c, o, t + x, { pico: 0.05 + 0.3 * (x / seg) ** 2, seg: 0.08 }) },
    },
    // Samba: the tune on a brass pair over the bateria (surdo, tamborim, agogô, ganzá) and the whistle.
    samba: {
      nome: "Batucada",
      bpm: 104,
      sala: { seg: 1.2, molhado: 0.15 },
      mel(c, o, t, f, s, e) { vozes.metal(c, o, t, f, s, { pico: 0.1, brilho: 1.4 }); vozes.corda(c, o, t, f * 2, s, { pico: 0.05, pan: 0.4 }) },
      acorde(c, o, t, notas, s) {
        // the cavaquinho strums the chord on the off-beats: a sixteenth apart
        for (let x = 0; x < s; x += 0.29) notas.forEach((n, i) => vozes.corda(c, o, t + x + 0.145 + i * 0.012, hz(n) * 2, 0.2, { pico: 0.035, pan: 0.4 }))
      },
      baixo() {},
      hit(c, o, t) { bateria.surdo(c, o, t, { pico: 1 }); bateria.prato(c, o, t, { pico: 0.2, seg: 1.4 }); bateria.apito(c, o, t, 0.5) },
      ritmo(c, o, b, batidas, triste) {
        for (let k = 0; k < batidas - 1; k++) {
          if (triste) { bateria.surdo(c, o, b(k), { pico: 0.6, abafado: k % 2 === 1 }); continue }
          bateria.surdo(c, o, b(k), { pico: k % 2 ? 0.95 : 0.55, abafado: k % 2 === 0 })
          for (const x of [0, 0.25, 0.5, 0.75]) bateria.ganza(c, o, b(k + x), { pico: x === 0.5 ? 0.09 : 0.05 })
          for (const x of [0, 0.25, 0.75]) bateria.tamborim(c, o, b(k + x), { pico: x === 0.75 ? 0.22 : 0.15 })
          if (k % 2 === 0) { bateria.agogo(c, o, b(k), { alto: true }); bateria.agogo(c, o, b(k + 0.5), { alto: false }); bateria.agogo(c, o, b(k + 0.75), { alto: true }) }
        }
      },
      rufo(c, o, t, seg) { for (let x = 0; x < seg; x += 0.06) bateria.tamborim(c, o, t + x, { pico: 0.08 + 0.2 * (x / seg) }); bateria.apito(c, o, t, seg * 0.45) },
    },
    // Phonk: the tune on a tuned cowbell, the 808 sliding under it, triplet hats.
    phonk: {
      nome: "Phonk",
      bpm: 140,
      sala: { seg: 0.9, molhado: 0.12 },
      mel(c, o, t, f, s, e) { bateria.cowbell(c, o, t, f / 2, Math.min(s, 0.5), { pico: e.acento ? 0.42 : 0.34 }); if (s > 0.6) bateria.cowbell(c, o, t + 0.5 * (60 / 140), f / 2, 0.3, { pico: 0.18 }) },
      acorde(c, o, t, notas, s) { notas.forEach((n, i) => tom(c, o, t, hz(n), s, { forma: "triangle", pico: 0.03, ataque: 0.12, pan: (i - 1) * 0.5 })) },
      baixo(c, o, t, f, s, e) { vozes.oitocentos(c, o, t, f * 2, s, { pico: 0.28, caindo: e.caindo }) },
      hit(c, o, t) { bateria.bumbo(c, o, t, { pico: 0.95, de: 120, ate: 40, seg: 0.6 }); bateria.palma(c, o, t, { pico: 0.4 }); bateria.prato(c, o, t, { pico: 0.18, seg: 1.2 }) },
      ritmo(c, o, b, batidas, triste) {
        for (let k = 0; k < batidas - 1; k++) {
          if (k % 2 === 1) bateria.palma(c, o, b(k), { pico: triste ? 0.2 : 0.35 })
          if (triste) continue
          for (const x of [0, 1 / 3, 2 / 3]) bateria.chimbal(c, o, b(k + x), { pico: x ? 0.06 : 0.1 })
          if (k % 4 === 2) bateria.bumbo(c, o, b(k + 0.75), { pico: 0.6, de: 120, ate: 40 })
        }
      },
      rufo(c, o, t, seg) { for (let x = 0; x < seg; x += 0.07) bateria.chimbal(c, o, t + x, { pico: 0.04 + 0.12 * (x / seg) }); bateria.subida(c, o, t, seg, { pico: 0.12 }) },
    },
    // 8-bit: pulse waves and a noise drum, an arpeggio on the held notes, a coin-like sparkle on the hits.
    oitobits: {
      nome: "8-bit",
      bpm: 150,
      sala: { seg: 0.4, molhado: 0.05 },
      mel(c, o, t, f, s, e) {
        vozes.chip(c, o, t, f, s, { pico: 0.09 })
        vozes.chip(c, o, t + 0.06, f, s, { pico: 0.03, duty: 0.125, pan: 0.5, vibrato: false })
      },
      acorde(c, o, t, notas, s) {
        // arpeggiated, like the old chips did chords: one voice running through the notes
        const passo = 60 / 150 / 4
        for (let x = 0, i = 0; x < s - 0.02; x += passo, i++) vozes.chip(c, o, t + x, hz(notas[i % notas.length]), passo * 0.9, { pico: 0.035, duty: 0.5, pan: -0.4, vibrato: false })
      },
      baixo(c, o, t, f, s, e) { vozes.baixo(c, o, t, f * 2, s, { pico: 0.22, forma: "triangle", caindo: e.caindo }) },
      hit(c, o, t) {
        bateria.ruido8(c, o, t, { pico: 0.35, seg: 0.3, f: 6000 })
        ;["B5", "E6"].forEach((n, i) => vozes.chip(c, o, t + i * 0.07, hz(n), i ? 0.35 : 0.07, { pico: 0.06, duty: 0.5, vibrato: false }))
      },
      ritmo(c, o, b, batidas, triste) {
        for (let k = 0; k < batidas - 1; k++) {
          if (triste) { if (k % 2 === 0) bateria.ruido8(c, o, b(k), { pico: 0.2, seg: 0.2, f: 900 }); continue }
          bateria.ruido8(c, o, b(k), { pico: 0.22, seg: 0.09, f: 1500 })
          bateria.ruido8(c, o, b(k + 0.5), { pico: 0.12, seg: 0.04, f: 8000 })
        }
      },
      rufo(c, o, t, seg) { for (let x = 0; x < seg; x += 0.05) bateria.ruido8(c, o, t + x, { pico: 0.06 + 0.2 * (x / seg), seg: 0.04, f: 5000 }) },
    },
    // Electronic: a riser into a drop, the tune on a supersaw, four on the floor, the chords pumping.
    eletronico: {
      nome: "Eletrônico",
      bpm: 128,
      sala: { seg: 1.8, molhado: 0.25 },
      mel(c, o, t, f, s, e) { vozes.supersaw(c, o, t, f, s, { pico: e.acento ? 0.06 : 0.05 }); vozes.chip(c, o, t, f * 2, s, { pico: 0.025, duty: 0.5, vibrato: false }) },
      acorde(c, o, t, notas, s) {
        // the sidechain pump: each beat the chord ducks under the kick and swells back
        const passo = 60 / 128
        for (let x = 0; x < s - 0.05; x += passo) notas.forEach((n) => vozes.supersaw(c, o, t + x + 0.12, hz(n), Math.min(passo - 0.14, s - x - 0.12), { pico: 0.016 }))
      },
      baixo(c, o, t, f, s, e) { vozes.baixo(c, o, t, f * 2, s, { pico: 0.24, caindo: e.caindo }) },
      hit(c, o, t) { bateria.bumbo(c, o, t, { pico: 1, de: 160, ate: 42, seg: 0.5 }); bateria.prato(c, o, t, { pico: 0.28 }); bateria.palma(c, o, t, { pico: 0.3 }) },
      ritmo(c, o, b, batidas, triste) {
        for (let k = 0; k < batidas - 1; k++) {
          bateria.bumbo(c, o, b(k), { pico: triste ? 0.5 : 0.8, de: 150, ate: 42 })
          if (triste) continue
          bateria.chimbal(c, o, b(k + 0.5), { pico: 0.1, aberto: true })
          if (k % 2 === 1) bateria.palma(c, o, b(k), { pico: 0.3 })
        }
      },
      rufo(c, o, t, seg) { for (let x = 0; x < seg; x += seg / 16) bateria.caixa(c, o, t + x, { pico: 0.06 + 0.3 * (x / seg), seg: 0.08 }); bateria.subida(c, o, t, seg, { pico: 0.22 }) },
    },
  }

  /**
   * Plays the goal's song `tema` (a key of TEMAS) in `versao` (a key of PARTITURAS) from `inicio` (the context's
   * time). `torcida`, the CC0 crowd's AudioBuffer, comes in under the golaço and the decisive one. Returns its seconds.
   */
  function tocar(ctx, out, tema, versao = "normal", { inicio = ctx.currentTime, torcida = null } = {}) {
    const T = TEMAS[tema]
    const { ev, batidas, triste } = PARTITURAS[versao]()
    const bpm = triste ? T.bpm * 0.72 : T.bpm
    const seg = 60 / bpm
    const b = (x) => inicio + x * seg
    const o = sala(ctx, out, T.sala)
    for (const e of ev) {
      const t = b(e.t)
      const s = (e.dur ?? 0) * seg
      if (e.papel === "mel") {
        T.mel(ctx, o, t, hz(e.nota), s, e)
        // the own goal's last note sags a semitone as it dies
        if (e.caindo) T.mel(ctx, o, t + s * 0.45, hz(e.nota) * 0.94, s * 0.55, { ...e, acento: false })
      } else if (e.papel === "acorde") T.acorde(ctx, o, t, e.notas, s, e)
      else if (e.papel === "baixo") T.baixo(ctx, o, t, hz(e.nota), s, e)
      else if (e.papel === "hit") T.hit(ctx, o, t)
      else if (e.papel === "rufo") T.rufo(ctx, o, t, s)
    }
    T.ritmo(ctx, o, b, batidas, triste)
    const total = batidas * seg + 1.2
    if (versao === "golaco") multidao(ctx, out, torcida, inicio, total, { pico: 0.45, de: 0.6 })
    if (versao === "decisivo") multidao(ctx, out, torcida, b(2), total - 2 * seg, { pico: 0.55, de: 0.3 })
    if (versao === "classificado") multidao(ctx, out, torcida, inicio, total, { pico: 0.4, de: 0.6 })
    if (versao === "podio") multidao(ctx, out, torcida, b(3), total - 3 * seg, { pico: 0.5, de: 0.3 })
    return total
  }

  /** The seconds `tema` in `versao` lasts, without playing it. */
  function duracao(tema, versao = "normal") {
    const { batidas, triste } = PARTITURAS[versao]()
    return (batidas * 60) / (triste ? TEMAS[tema].bpm * 0.72 : TEMAS[tema].bpm) + 1.2
  }

  /** The guide to sing along to: four clicks, then the tune alone on a soft lead, three times, at the fanfare's pace. */
  function guia(ctx, out, { inicio = ctx.currentTime } = {}) {
    const seg = 60 / 112
    for (let k = 0; k < 4; k++) tom(ctx, out, inicio + k * seg, k ? 1000 : 1500, 0.05, { pico: 0.25 })
    for (let r = 0; r < 3; r++) {
      const t0 = inicio + (4 + r * 4) * seg
      ;[["G4", 0, 0.45], ["C5", 0.5, 0.45], ["E5", 1, 1.5]].forEach(([n, x, d]) => tom(ctx, out, t0 + x * seg, hz(n), d * seg, { forma: "triangle", pico: 0.3, ataque: 0.02 }))
      for (let k = 0; k < 4; k++) tom(ctx, out, t0 + k * seg, 1000, 0.03, { pico: 0.08 })
    }
    return 16 * seg + 0.5
  }

  window.Gol = { TEMAS, PARTITURAS, tocar, duracao, guia, hz }
})()
