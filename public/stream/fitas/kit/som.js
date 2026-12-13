// The pre-show's sound design, made by the page (no samples, so nothing to clear; same idea as sons.js): a whoosh for
// every wipe, a sub impact with a click for each slam, a riser before the face to face, soft ticks while numbers count
// and a shimmer when something lands. Every recipe plays into any AudioContext, so ?captura can render the same
// sounds offline for the preview video (tocar() logs what played and when).

import { criarMusica } from "./musica.js"

const semitom = (f, n) => f * 2 ** (n / 12)

function ruido(ctx, s) {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * s), ctx.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return b
}

function env(ctx, t, { a = 0.005, h = 0, r = 0.2, pico = 1 }) {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(pico, t + a)
  g.gain.setValueAtTime(pico, t + a + h)
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + h + r)
  return g
}

function sala(ctx, saida, { s = 1.6, wet = 0.22 } = {}) {
  const entrada = ctx.createGain()
  const conv = ctx.createConvolver()
  const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * s), ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
  }
  conv.buffer = ir
  const molhado = ctx.createGain()
  molhado.gain.value = wet
  entrada.connect(saida)
  entrada.connect(molhado).connect(conv).connect(saida)
  return entrada
}

const RECEITAS = {
  // A band of noise sweeping up then down, panned across: the 45° wipe.
  whoosh(ctx, out, t, { dur = 0.7, pico = 0.32, de = 250, ate = 4200 } = {}) {
    const src = ctx.createBufferSource()
    src.buffer = ruido(ctx, dur + 0.1)
    const f = ctx.createBiquadFilter()
    f.type = "bandpass"
    f.Q.value = 1.4
    f.frequency.setValueAtTime(de, t)
    f.frequency.exponentialRampToValueAtTime(ate, t + dur * 0.55)
    f.frequency.exponentialRampToValueAtTime(de * 2, t + dur)
    const p = ctx.createStereoPanner()
    p.pan.setValueAtTime(-0.8, t)
    p.pan.linearRampToValueAtTime(0.8, t + dur)
    const g = env(ctx, t, { a: dur * 0.5, r: dur * 0.5, pico })
    src.connect(f).connect(g).connect(p).connect(out)
    src.start(t)
    src.stop(t + dur + 0.1)
  },
  // A sub drop with a click on top and a short room: a slam.
  impacto(ctx, out, t, { pico = 0.9, grave = 1 } = {}) {
    const o = ctx.createOscillator()
    o.type = "sine"
    o.frequency.setValueAtTime(150 * grave, t)
    o.frequency.exponentialRampToValueAtTime(38 * grave, t + 0.45)
    const g = env(ctx, t, { a: 0.003, r: 0.55, pico })
    const s = sala(ctx, out, { s: 1.2, wet: 0.18 })
    o.connect(g).connect(s)
    o.start(t)
    o.stop(t + 0.7)
    const c = ctx.createBufferSource()
    c.buffer = ruido(ctx, 0.08)
    const hp = ctx.createBiquadFilter()
    hp.type = "highpass"
    hp.frequency.value = 1800
    const gc = env(ctx, t, { a: 0.001, r: 0.06, pico: pico * 0.5 })
    c.connect(hp).connect(gc).connect(s)
    c.start(t)
  },
  // A rising filtered saw and noise into the slam (about a second).
  riser(ctx, out, t, { dur = 1.1, pico = 0.16 } = {}) {
    const o = ctx.createOscillator()
    o.type = "sawtooth"
    o.frequency.setValueAtTime(110, t)
    o.frequency.exponentialRampToValueAtTime(880, t + dur)
    const f = ctx.createBiquadFilter()
    f.type = "lowpass"
    f.frequency.setValueAtTime(300, t)
    f.frequency.exponentialRampToValueAtTime(6000, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(pico, t + dur)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05)
    o.connect(f).connect(g).connect(out)
    o.start(t)
    o.stop(t + dur + 0.1)
    RECEITAS.whoosh(ctx, out, t + dur * 0.2, { dur: dur * 0.8, pico: pico * 1.2, de: 400, ate: 7000 })
  },
  // A soft high tick, for numbers counting.
  tick(ctx, out, t, { pico = 0.06, nota = 0 } = {}) {
    const o = ctx.createOscillator()
    o.type = "triangle"
    o.frequency.value = semitom(1760, nota)
    const g = env(ctx, t, { a: 0.002, r: 0.05, pico })
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + 0.08)
  },
  // Three bell partials, for a landing (a title, a highlight).
  brilho(ctx, out, t, { pico = 0.12, base = 0 } = {}) {
    const s = sala(ctx, out, { s: 2.2, wet: 0.35 })
    ;[0, 7, 12, 19].forEach((n, i) => {
      const o = ctx.createOscillator()
      o.type = "sine"
      o.frequency.value = semitom(659.25, n + base)
      const g = env(ctx, t + i * 0.035, { a: 0.004, r: 1.1 - i * 0.15, pico: pico / (1 + i * 0.6) })
      o.connect(g).connect(s)
      o.start(t + i * 0.035)
      o.stop(t + 1.4)
    })
  },
  // The car's boost: a rumble and a hiss swelling past, under the wipe's ball.
  boost(ctx, out, t, { dur = 0.8, pico = 0.2 } = {}) {
    const src = ctx.createBufferSource()
    src.buffer = ruido(ctx, dur + 0.1)
    const f = ctx.createBiquadFilter()
    f.type = "lowpass"
    f.frequency.setValueAtTime(300, t)
    f.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.6)
    const g = env(ctx, t, { a: dur * 0.35, r: dur * 0.6, pico })
    const p = ctx.createStereoPanner()
    p.pan.setValueAtTime(-0.9, t)
    p.pan.linearRampToValueAtTime(0.9, t + dur)
    src.connect(f).connect(g).connect(p).connect(out)
    src.start(t)
    src.stop(t + dur + 0.1)
    const o = ctx.createOscillator()
    o.type = "sawtooth"
    o.frequency.setValueAtTime(55, t)
    o.frequency.exponentialRampToValueAtTime(95, t + dur)
    const lp = ctx.createBiquadFilter()
    lp.type = "lowpass"
    lp.frequency.value = 260
    const go = env(ctx, t, { a: dur * 0.3, r: dur * 0.6, pico: pico * 0.8 })
    o.connect(lp).connect(go).connect(p)
    o.start(t)
    o.stop(t + dur + 0.1)
  },
  // A goal explosion's burst: a noise blast opening up and a bright crackle tailing off, in a big room.
  explosao(ctx, out, t, { pico = 0.32 } = {}) {
    const s = sala(ctx, out, { s: 2.4, wet: 0.4 })
    const src = ctx.createBufferSource()
    src.buffer = ruido(ctx, 1.6)
    const f = ctx.createBiquadFilter()
    f.type = "lowpass"
    f.frequency.setValueAtTime(6000, t)
    f.frequency.exponentialRampToValueAtTime(400, t + 1.2)
    const g = env(ctx, t, { a: 0.004, r: 1.3, pico })
    src.connect(f).connect(g).connect(s)
    src.start(t)
    for (let i = 0; i < 14; i++) {
      const tt = t + 0.08 + i * 0.045 + (i % 3) * 0.013
      const c = ctx.createBufferSource()
      c.buffer = ruido(ctx, 0.03)
      const hp = ctx.createBiquadFilter()
      hp.type = "highpass"
      hp.frequency.value = 3000 + (i % 4) * 900
      const gc = env(ctx, tt, { a: 0.001, r: 0.03, pico: pico * 0.35 * (1 - i / 16) })
      c.connect(hp).connect(gc).connect(s)
      c.start(tt)
    }
  },
  // A boost pad taken: a quick rising blip.
  pegar(ctx, out, t, { pico = 0.12, nota = 0 } = {}) {
    const o = ctx.createOscillator()
    o.type = "triangle"
    o.frequency.setValueAtTime(semitom(520, nota), t)
    o.frequency.exponentialRampToValueAtTime(semitom(1040, nota), t + 0.09)
    const g = env(ctx, t, { a: 0.004, r: 0.18, pico })
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + 0.25)
    RECEITAS.tick(ctx, out, t + 0.06, { pico: pico * 0.5, nota: nota + 12 })
  },
  // A low pulse under a chip or a row arriving.
  pop(ctx, out, t, { pico = 0.18, nota = 0 } = {}) {
    const o = ctx.createOscillator()
    o.type = "sine"
    o.frequency.setValueAtTime(semitom(420, nota), t)
    o.frequency.exponentialRampToValueAtTime(semitom(220, nota), t + 0.12)
    const g = env(ctx, t, { a: 0.003, r: 0.14, pico })
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + 0.2)
  },
}

// The music's actions (criarMusica's): "iniciar", "parar", "nivel" (0–3), "volume".
function musicar(m, acao, valor, t) {
  if (acao === "iniciar") m.iniciar(t)
  else if (acao === "parar") m.parar(t, valor ?? 3)
  else if (acao === "nivel") m.nivel(valor)
  else if (acao === "volume") m.volume(valor, t)
}

export function criarSom({ volume = 0.8, ativo = true, musica = 0.5 } = {}) {
  let ctx = null
  let mestre = null
  let trilha = null
  let suspenso = false
  const registro = []
  let relogio = () => 0
  function garantir() {
    if (ctx || !ativo) return ctx
    ctx = new AudioContext()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 4
    mestre = ctx.createGain()
    mestre.gain.value = volume
    mestre.connect(comp).connect(ctx.destination)
    trilha = criarMusica(ctx, mestre, { volume: Math.max(0.0001, musica) })
    // a beat is scheduled a little ahead of the clock
    setInterval(() => trilha.agendarAte(ctx.currentTime + 0.3), 60)
    return ctx
  }
  return {
    registro,
    definirRelogio(f) {
      relogio = f
    },
    tocar(nome, opcoes = {}) {
      registro.push({ nome, opcoes, t: relogio() })
      const c = garantir()
      if (!c) return
      if (c.state === "suspended" && !suspenso) c.resume()
      RECEITAS[nome]?.(c, mestre, c.currentTime + 0.01, opcoes)
    },
    musica(acao, valor) {
      registro.push({ nome: "musica", opcoes: { acao, valor }, t: relogio() })
      const c = garantir()
      if (!c) return
      if (c.state === "suspended" && !suspenso) c.resume()
      musicar(trilha, acao, valor, c.currentTime + 0.02)
    },
    // Off the air (OBS's source not on program): everything holds where it is.
    suspender(sim) {
      suspenso = sim
      if (!ctx) return
      if (sim) ctx.suspend()
      else ctx.resume()
    },
  }
}

// The preview video's sound: every logged sound rendered offline into a 48 kHz stereo WAV (as base64).
export async function renderizar(eventos, duracao, volume = 0.8, musica = 0.5) {
  const sr = 48000
  const ctx = new OfflineAudioContext(2, Math.ceil(sr * (duracao + 2)), sr)
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -14
  comp.ratio.value = 4
  const m = ctx.createGain()
  m.gain.value = volume
  m.connect(comp).connect(ctx.destination)
  const trilha = criarMusica(ctx, m, { volume: Math.max(0.0001, musica) })
  for (const e of eventos) {
    trilha.agendarAte(e.t + 0.02)
    if (e.nome === "musica") musicar(trilha, e.opcoes.acao, e.opcoes.valor, e.t + 0.02)
    else RECEITAS[e.nome]?.(ctx, m, e.t + 0.01, e.opcoes)
  }
  trilha.agendarAte(duracao)
  const buf = await ctx.startRendering()
  const n = buf.length
  const dados = new DataView(new ArrayBuffer(44 + n * 4))
  const str = (o, s) => [...s].forEach((ch, i) => dados.setUint8(o + i, ch.charCodeAt(0)))
  str(0, "RIFF")
  dados.setUint32(4, 36 + n * 4, true)
  str(8, "WAVEfmt ")
  dados.setUint32(16, 16, true)
  dados.setUint16(20, 1, true)
  dados.setUint16(22, 2, true)
  dados.setUint32(24, sr, true)
  dados.setUint32(28, sr * 4, true)
  dados.setUint16(32, 4, true)
  dados.setUint16(34, 16, true)
  str(36, "data")
  dados.setUint32(40, n * 4, true)
  const L = buf.getChannelData(0)
  const R = buf.getChannelData(1)
  for (let i = 0; i < n; i++) {
    dados.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true)
    dados.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true)
  }
  let bin = ""
  const bytes = new Uint8Array(dados.buffer)
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
