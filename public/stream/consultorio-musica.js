// The consultório's music (consultorio.html, the "Terapia" scene; Luan, 2026-12-04: "colocar musiquinha no escritório
// de terapia"): a waiting room's bossa, a little corny on purpose, made as it plays and never the same twice: a Rhodes
// comping ii–V–Is in F with its auto-pan, a soft bass on the bossa's root and fifth, brushes and a cross-stick on the
// clave, and a vibraphone that now and then plays a phrase of the chord's notes. Under it the room: the wall clock
// ticking with the real seconds (the one on the wall in the page), a record's hiss and crackle, and now and then the
// doctor turning a page of his notes or scribbling. `harpa()` is the dream harp a new patient on the divan gets.
// Synthesized, no samples, so it may go into the recording and the VOD like Respiração's. Plain script: sets
// window.MusicaConsultorio. Plays into any AudioContext, live or offline (the preview renders it that way).

;(() => {
  const F3 = 174.61
  const hz = (n) => F3 * 2 ** (n / 12) // semitones from F3
  const BPM = 112
  const BEAT = 60 / BPM
  const BAR = 4 * BEAT
  const pick = (list) => list[Math.floor(Math.random() * list.length)]
  const chance = (p) => Math.random() < p

  // Each chord: its root in semitones from F (bass an octave and more down) and its rootless voicing from the root.
  const CHORDS = {
    Fmaj9: [0, [4, 7, 11, 14]],
    Dm9: [-3, [3, 7, 10, 14]],
    Gm9: [2, [3, 7, 10, 14]],
    C13: [-5, [10, 14, 16, 21]],
    C9sus: [-5, [5, 10, 14, 19]],
    Am7: [4, [3, 7, 10, 14]],
    D7b9: [-3, [4, 10, 13, 19]],
    Bbmaj9: [5, [4, 7, 11, 14]],
    Bbm6: [5, [3, 7, 9, 14]],
    Abdim7: [3, [3, 6, 9, 12]],
    Em7b5: [-1, [3, 6, 10, 14]],
    A7b9: [4, [4, 10, 13, 19]],
  }
  // Four bars each, a chord or two a bar; choruses of four phrases, never the same chorus twice in a row.
  const PHRASES = [
    [["Fmaj9"], ["Dm9"], ["Gm9"], ["C13"]],
    [["Am7"], ["D7b9"], ["Gm9"], ["C9sus", "C13"]],
    [["Bbmaj9"], ["Bbm6"], ["Am7"], ["Abdim7"]],
    [["Gm9"], ["C13"], ["Fmaj9"], ["Fmaj9"]],
    [["Em7b5"], ["A7b9"], ["Dm9"], ["Dm9"]],
    [["Gm9", "C13"], ["Fmaj9", "Dm9"], ["Gm9", "C13"], ["Fmaj9"]],
  ]
  const CHORUSES = [[0, 1, 2, 3], [4, 5, 2, 3], [0, 5, 4, 3], [0, 1, 4, 3]]
  // Where the Rhodes hits in a bar, in eighths (the last one, on 4&, anticipates the next bar's chord).
  const COMPS = [[0, 3, 6], [0, 3, 5], [1, 3, 6], [0, 3, 7], [0, 2, 5, 7]]
  // The bossa clave over two bars, in eighths: the cross-stick.
  const CLAVE = [[0, 3, 6], [2, 5]]

  /** A chord's voicing, each note folded into D3–G4 so the comping moves little. */
  function voicing(name) {
    const [root, notes] = CHORDS[name]
    return notes
      .map((i) => {
        let n = root + i
        while (n > 14) n -= 12
        while (n < -3) n += 12
        return n
      })
      .sort((a, b) => a - b)
  }

  function noiseBuffer(ctx, seconds) {
    const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    return b
  }

  function reverb(ctx, out, { seconds = 1.6, wet = 0.22, decay = 2.6 } = {}) {
    const input = ctx.createGain()
    const conv = ctx.createConvolver()
    const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** decay
    }
    conv.buffer = ir
    const send = ctx.createGain()
    send.gain.value = wet
    input.connect(out)
    input.connect(send).connect(conv).connect(out)
    return input
  }

  /**
   * The music into `out`. Returns { agendar(ate), harpa(), relogio(base) }: `agendar` schedules everything that starts
   * before the context's time `ate` (live, call it a little ahead every few hundred ms; offline, once for the length);
   * `relogio(base)` says which context time is the epoch's second 0, so the clock ticks on the real seconds.
   */
  function criar(ctx, out) {
    const ruido = noiseBuffer(ctx, 2)
    const room = reverb(ctx, out)

    // The band, a little dull, like a waiting room's speaker.
    const banda = ctx.createGain()
    banda.gain.value = 0.8
    const morno = ctx.createBiquadFilter()
    morno.type = "lowpass"
    morno.frequency.value = 6500
    const grave = ctx.createBiquadFilter()
    grave.type = "highpass"
    grave.frequency.value = 45
    banda.connect(grave).connect(morno).connect(room)

    // The Rhodes through its auto-pan (a slow sine across the stereo).
    const rhodes = ctx.createStereoPanner()
    const pan = ctx.createOscillator()
    const panDepth = ctx.createGain()
    pan.frequency.value = 3.2
    panDepth.gain.value = 0.35
    pan.connect(panDepth).connect(rhodes.pan)
    pan.start()
    rhodes.connect(banda)

    const ambiente = ctx.createGain()
    ambiente.gain.value = 1
    ambiente.connect(out)

    function tecla(t, n, dur, vel) {
      const f = hz(n)
      const car = ctx.createOscillator()
      car.frequency.value = f
      const mod = ctx.createOscillator()
      mod.frequency.value = f
      const idx = ctx.createGain()
      idx.gain.setValueAtTime(f * 1.8 * vel, t)
      idx.gain.exponentialRampToValueAtTime(f * 0.25, t + 0.35)
      mod.connect(idx).connect(car.frequency)
      const tine = ctx.createOscillator()
      tine.frequency.value = f * 7.02
      const tg = ctx.createGain()
      tg.gain.setValueAtTime(0.0001, t)
      tg.gain.linearRampToValueAtTime(0.012 * vel, t + 0.003)
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(0.05 * vel, t + 0.006)
      g.gain.exponentialRampToValueAtTime(0.03 * vel, t + 0.25)
      g.gain.setTargetAtTime(0.0001, t + dur, 0.09)
      car.connect(g).connect(rhodes)
      tine.connect(tg).connect(rhodes)
      const fim = t + dur + 0.6
      for (const o of [car, mod, tine]) {
        o.start(t)
        o.stop(fim)
      }
    }

    function baixo(t, n, dur) {
      const f = hz(n - 12)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(0.16, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.4)
      g.gain.setTargetAtTime(0.0001, t + dur, 0.06)
      const lp = ctx.createBiquadFilter()
      lp.type = "lowpass"
      lp.frequency.setValueAtTime(900, t)
      lp.frequency.exponentialRampToValueAtTime(380, t + 0.3)
      lp.connect(g).connect(banda)
      for (const [type, k] of [["sine", 1], ["triangle", 0.5]]) {
        const o = ctx.createOscillator()
        o.type = type
        o.frequency.value = f
        const m = ctx.createGain()
        m.gain.value = k
        o.connect(m).connect(lp)
        o.start(t)
        o.stop(t + dur + 0.4)
      }
    }

    function ruidoCurto(t, dest, { dur, type = "bandpass", freq, q = 1, peak, attack = 0.002 }) {
      const s = ctx.createBufferSource()
      s.buffer = ruido
      s.playbackRate.value = 0.8 + Math.random() * 0.4
      const f = ctx.createBiquadFilter()
      f.type = type
      f.frequency.value = freq
      f.Q.value = q
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(peak, t + attack)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      s.connect(f).connect(g).connect(dest)
      s.start(t, Math.random() * 1.5)
      s.stop(t + dur + 0.02)
      return f
    }

    function vibrafone(t, n, dur) {
      const f = hz(n)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(0.045, t + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.2)
      const trem = ctx.createGain()
      trem.gain.value = 0.75
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 5.2
      const ld = ctx.createGain()
      ld.gain.value = 0.25
      lfo.connect(ld).connect(trem.gain)
      g.connect(trem).connect(banda)
      for (const [ratio, level] of [[1, 1], [4, 0.12], [10.1, 0.03]]) {
        const o = ctx.createOscillator()
        o.frequency.value = f * ratio
        const m = ctx.createGain()
        m.gain.value = level
        o.connect(m).connect(g)
        o.start(t)
        o.stop(t + dur + 1.3)
      }
      lfo.start(t)
      lfo.stop(t + dur + 1.3)
    }

    // --- the band, bar by bar ---
    let compasso = 0
    let proximo = 0.1 // context time of the next bar
    let roteiro = [] // the chords still to play, one entry per bar
    let ultimoCoro = -1
    let melodia = { ate: 0, nota: 19 }
    function encherRoteiro() {
      let c
      do c = Math.floor(Math.random() * CHORUSES.length)
      while (c === ultimoCoro)
      ultimoCoro = c
      for (const p of CHORUSES[c]) roteiro.push(...PHRASES[p])
    }
    function acordesDe(i) {
      while (roteiro.length <= i) encherRoteiro()
      return roteiro[i]
    }

    function tocarCompasso(t) {
      const acordes = acordesDe(0)
      const seguinte = acordesDe(1)[0]
      const deEm = (oitavo) => (acordes.length > 1 && oitavo >= 4 ? acordes[1] : acordes[0])
      const oito = BEAT / 2
      // The Rhodes.
      const comp = pick(COMPS)
      comp.forEach((o, k) => {
        const nome = o === 7 ? seguinte : deEm(o)
        const fim = k + 1 < comp.length ? comp[k + 1] : 8
        const dur = Math.max(oito * 0.7, (fim - o) * oito * 0.8)
        const vel = (o % 2 ? 0.8 : 1) * (0.8 + Math.random() * 0.25)
        voicing(nome).forEach((n, j) => tecla(t + o * oito + j * 0.012 + Math.random() * 0.006, n, dur, vel))
      })
      // The bass: root on 1, fifth on 3, and now and then the next root anticipated on 4&.
      for (const [b, metade] of [[0, 0], [2, 4]]) {
        const nome = deEm(metade)
        const [root] = CHORDS[nome]
        const quinta = /dim|b5/.test(nome) ? 6 : 7
        baixo(t + b * BEAT, b === 0 ? root : root + quinta - (root + quinta > 6 ? 12 : 0), BEAT * 1.6)
      }
      if (chance(0.4)) baixo(t + 3.5 * BEAT, CHORDS[seguinte][0], BEAT * 0.4)
      // The brushes on every eighth (the offbeats louder), the cross-stick on the clave, a soft kick on 1 and 3.
      for (let o = 0; o < 8; o++) {
        ruidoCurto(t + o * oito, banda, { dur: 0.09, type: "highpass", freq: 3800, peak: (o % 2 ? 0.022 : 0.012) * (0.8 + Math.random() * 0.4), attack: 0.012 })
      }
      for (const o of CLAVE[compasso % 2]) {
        ruidoCurto(t + o * oito, banda, { dur: 0.04, freq: 1900, q: 5, peak: 0.08 })
        const click = ctx.createOscillator()
        click.frequency.value = 820
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.025, t + o * oito)
        g.gain.exponentialRampToValueAtTime(0.0001, t + o * oito + 0.03)
        click.connect(g).connect(banda)
        click.start(t + o * oito)
        click.stop(t + o * oito + 0.04)
      }
      for (const b of [0, 2]) {
        const k = ctx.createOscillator()
        k.frequency.setValueAtTime(90, t + b * BEAT)
        k.frequency.exponentialRampToValueAtTime(48, t + b * BEAT + 0.18)
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.05, t + b * BEAT)
        g.gain.exponentialRampToValueAtTime(0.0001, t + b * BEAT + 0.3)
        k.connect(g).connect(banda)
        k.start(t + b * BEAT)
        k.stop(t + b * BEAT + 0.32)
      }
      // The vibraphone: a phrase every so often, the chord's notes an octave up, stepping to the nearest.
      if (compasso >= melodia.ate) {
        if (compasso % 4 === 0 && chance(0.55)) melodia.ate = compasso + 2 + Math.floor(Math.random() * 2)
      }
      if (compasso < melodia.ate) {
        const lugares = pick([[0, 3, 4], [1, 3, 6], [0, 2, 4, 7], [2, 3, 5], [0, 4]])
        for (const o of lugares) {
          const [root, notas] = CHORDS[deEm(o)]
          const tons = notas.map((i) => root + i).flatMap((n) => [n + 12, n + 24, n]).filter((n) => n >= 12 && n <= 28)
          const perto = tons.sort((a, b) => Math.abs(a - melodia.nota) - Math.abs(b - melodia.nota))
          melodia.nota = perto[Math.min(perto.length - 1, Math.floor(Math.random() * 3))]
          vibrafone(t + o * oito, melodia.nota, oito * 1.5)
        }
      }
      roteiro.shift()
      compasso++
    }

    // --- the room ---
    let base = null // context time of the epoch's second 0; null offline: a tick every second from 0.5
    let proximoTique = 0.5
    let proximoEstalo = 0
    let proximaFolha = 12 + Math.random() * 20
    let proximaCaneta = 30 + Math.random() * 30
    const chiado = ctx.createBufferSource()
    chiado.buffer = ruido
    chiado.loop = true
    const hp = ctx.createBiquadFilter()
    hp.type = "bandpass"
    hp.frequency.value = 5000
    hp.Q.value = 0.4
    const cg = ctx.createGain()
    cg.gain.value = 0.006
    chiado.connect(hp).connect(cg).connect(ambiente)
    chiado.start()

    function tique(t, tac) {
      ruidoCurto(t, ambiente, { dur: 0.018, freq: tac ? 2600 : 3400, q: 6, peak: 0.05 })
      ruidoCurto(t + 0.004, ambiente, { dur: 0.05, freq: tac ? 900 : 1100, q: 3, peak: 0.012 })
    }
    function folha(t) {
      for (const [d, de, para, peak] of [[0, 700, 3200, 0.05], [0.22, 2600, 1200, 0.035]]) {
        const f = ruidoCurto(t + d, ambiente, { dur: 0.32, freq: de, q: 0.8, peak, attack: 0.06 })
        f.frequency.setValueAtTime(de, t + d)
        f.frequency.exponentialRampToValueAtTime(para, t + d + 0.3)
      }
    }
    function caneta(t) {
      let s = t
      const tracos = 6 + Math.floor(Math.random() * 8)
      for (let i = 0; i < tracos; i++) {
        const d = 0.05 + Math.random() * 0.1
        ruidoCurto(s, ambiente, { dur: d, freq: 3500 + Math.random() * 2500, q: 2.5, peak: 0.018 + Math.random() * 0.012, attack: 0.01 })
        s += d + Math.random() * 0.08
      }
    }

    function agendar(ate) {
      while (proximo < ate) {
        tocarCompasso(proximo)
        proximo += BAR
      }
      if (base !== null) proximoTique = Math.max(proximoTique, Math.ceil(ctx.currentTime - base) + base)
      while (proximoTique < ate) {
        if (proximoTique >= ctx.currentTime) tique(proximoTique, Math.round(proximoTique - (base ?? 0.5)) % 2 === 1)
        proximoTique += 1
      }
      while (proximoEstalo < ate) {
        ruidoCurto(proximoEstalo, ambiente, { dur: 0.003 + Math.random() * 0.004, type: "highpass", freq: 1500, peak: 0.02 + Math.random() ** 3 * 0.12, attack: 0.0005 })
        proximoEstalo += -Math.log(1 - Math.random()) / 5
      }
      while (proximaFolha < ate) {
        folha(proximaFolha)
        proximaFolha += 35 + Math.random() * 50
      }
      while (proximaCaneta < ate) {
        caneta(proximaCaneta)
        proximaCaneta += 45 + Math.random() * 70
      }
    }

    /** The dream harp: an arpeggio of F's major ninth up two octaves and a bit, for a new patient on the divan. */
    function harpa(t = ctx.currentTime + 0.05) {
      const notas = [0, 4, 7, 11, 14, 16, 19, 23, 26, 28, 31, 35, 38]
      notas.forEach((n, i) => {
        const at = t + i * 0.055
        const f = hz(n)
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.0001, at)
        g.gain.linearRampToValueAtTime(0.05, at + 0.004)
        g.gain.exponentialRampToValueAtTime(0.0001, at + 1.8)
        g.connect(room)
        for (const [type, ratio, level] of [["triangle", 1, 1], ["sine", 2, 0.3]]) {
          const o = ctx.createOscillator()
          o.type = type
          o.frequency.value = f * ratio
          const m = ctx.createGain()
          m.gain.value = level
          o.connect(m).connect(g)
          o.start(at)
          o.stop(at + 1.9)
        }
      })
    }

    return {
      agendar,
      harpa,
      relogio(b) {
        base = b
      },
      começo(t) {
        proximo = Math.max(proximo, t)
      },
    }
  }

  window.MusicaConsultorio = { criar }
})()
