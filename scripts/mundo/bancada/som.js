// The world's sounds, all made here: the menu's bells and the place's own air (the fountain near, birds by day,
// crickets by night, the wind). Nothing plays before the first click or key, as browsers ask.
export function criarSom({ contexto = null } = {}) {
  let ac = contexto, saida, menu, lugar, eco, fonte, vento, noite = 0, agua = 0, volume = 0.7, timer = null
  const preparar = () => {
    if (saida) return true
    ac ??= new AudioContext()
    saida = ac.createGain(); saida.gain.value = volume
    const teto = ac.createDynamicsCompressor(); teto.threshold.value = -10; teto.ratio.value = 8
    saida.connect(teto).connect(ac.destination)
    menu = ac.createGain(); menu.gain.value = 0.5; menu.connect(saida)
    lugar = ac.createGain(); lugar.gain.value = 0.5; lugar.connect(saida)
    // a small bright room for the bells
    eco = ac.createConvolver()
    const n = Math.floor(ac.sampleRate * 1.6), b = ac.createBuffer(2, n, ac.sampleRate)
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4 }
    eco.buffer = b; const ge = ac.createGain(); ge.gain.value = 0.22; menu.connect(eco); eco.connect(ge).connect(saida)
    // running water and wind: one noise, two voices
    const r = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = r.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const voz = (tipo, f, q) => { const s = ac.createBufferSource(); s.buffer = r; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(lugar); s.start(0, Math.random() * 3); return { g, fl } }
    fonte = voz("bandpass", 1500, 0.6); vento = voz("lowpass", 260, 0.3)
    return true
  }
  const nota = (f, em = 0, dur = 0.9, forca = 0.16, alvo = menu) => {
    const t = ac.currentTime + em
    for (const [m, g, k] of [[1, 1, 1], [2.756, 0.32, 0.45], [5.4, 0.12, 0.2]]) { // a small bell
      const o = ac.createOscillator(), v = ac.createGain()
      o.frequency.value = f * m; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(forca * g, t + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, t + dur * k)
      o.connect(v).connect(alvo); o.start(t); o.stop(t + dur * k + 0.05)
    }
  }
  const sopro = (dur, de, ate, forca) => {
    const t = ac.currentTime, s = ac.createBufferSource(), n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = "bandpass"; f.Q.value = 1.1
    f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(ate, t + dur * 0.55); f.frequency.exponentialRampToValueAtTime(de, t + dur)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(forca, t + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.buffer = b; s.connect(f).connect(g).connect(menu); s.start(t)
  }
  /** A soft knock of something on something: noise through a closing filter over a low note. */
  const baque = (f, dur, forca, grave = 0) => {
    const t = ac.currentTime, s = ac.createBufferSource(), n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.5
    const fl = ac.createBiquadFilter(), g = ac.createGain(); fl.type = "lowpass"; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f * 0.3, t + dur); g.gain.value = forca; s.buffer = b; s.connect(fl).connect(g).connect(lugar); s.start(t)
    if (!grave) return
    const o = ac.createOscillator(), v = ac.createGain(); o.frequency.setValueAtTime(grave, t); o.frequency.exponentialRampToValueAtTime(grave * 0.55, t + dur); v.gain.setValueAtTime(forca * 0.6, t); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(v).connect(lugar); o.start(t); o.stop(t + dur)
  }
  const TOQUES = {
    // a jump is cloth and a foot leaving the ground, no note to it; coming down, how hard (0 to 1)
    pulo: () => { baque(900, 0.07, 0.22); sopro(0.2, 420, 900, 0.06) },
    pouso: (k = 0.5) => baque(480, 0.1 + k * 0.05, 0.25 + k * 0.3, 92),
    agua: (k = 1) => { for (let i = 0; i < 1 + Math.round(k * 4); i++) setTimeout(() => saida && baque(1500 + Math.random() * 1700, 0.16 + Math.random() * 0.2 * k, 0.1 + 0.16 * k), i * 34) },
    porta: (abre) => abre ? baque(750, 0.08, 0.3, 210) : setTimeout(() => saida && baque(520, 0.1, 0.34, 120), 380),
    abrir: () => [659.3, 987.8, 1318.5].forEach((f, i) => nota(f, i * 0.07, 1.1, 0.15)),
    icone: (i = 0) => nota([784, 880, 987.8, 1174.7, 1318.5, 1568][i % 6], 0, 0.45, 0.17),
    passar: () => nota(1975.5, 0, 0.12, 0.13),
    escolher: () => { nota(987.8, 0, 0.35, 0.18); nota(1480, 0.055, 0.6, 0.18) },
    voltar: () => { nota(1174.7, 0, 0.25, 0.16); nota(880, 0.05, 0.4, 0.16) },
    fechar: () => [1318.5, 987.8, 659.3].forEach((f, i) => nota(f, i * 0.05, 0.6, 0.1)),
    viajar: () => { sopro(1.7, 260, 1500, 0.5); [523.3, 659.3, 784, 1046.5].forEach((f, i) => nota(f, 0.1 + i * 0.12, 1.3, 0.09)) },
    /** A short miaow: a voice that opens and closes. `k`: how high. */
    miau: (k = 1) => {
      const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = "sawtooth"; f.type = "bandpass"; f.Q.value = 2.2
      o.frequency.setValueAtTime(430 * k, t); o.frequency.exponentialRampToValueAtTime(690 * k, t + 0.12); o.frequency.exponentialRampToValueAtTime(400 * k, t + 0.42)
      f.frequency.setValueAtTime(800, t); f.frequency.exponentialRampToValueAtTime(2300, t + 0.14); f.frequency.exponentialRampToValueAtTime(900, t + 0.42)
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.44); o.connect(f).connect(g).connect(menu); o.start(t); o.stop(t + 0.46)
    },
    // the cinema: velvet on its rail, a projector starting, the chime of the break, a room that cheers
    cortina: () => { sopro(1.8, 420, 1050, 0.5); setTimeout(() => saida && sopro(1.5, 1900, 2700, 0.12), 90) },
    projetor: () => { for (let i = 0; i < 64; i++) setTimeout(() => saida && baque(1900 + (i % 2) * 800, 0.025, 0.2 * Math.min(1, i / 10) * (1 - i / 64) ** 1.4), i * 42) },
    intervalo: () => { nota(659.3, 0, 1.9, 0.3); nota(523.3, 0.55, 2.2, 0.3) },
    torcida: () => { sopro(2.6, 700, 1300, 0.34); sopro(2.2, 1700, 2600, 0.14); palmas() },
    martelo: () => { for (const q of [0, 0.34, 0.68]) { nota(150, q, 0.16, 0.5); nota(310, q, 0.07, 0.3) } },
    frase: () => { nota(880, 0, 0.18, 0.17); nota(1318.5, 0.06, 0.25, 0.17) },
  }
  const passaro = () => {
    const t = ac.currentTime, base = 2300 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4), p = ac.createStereoPanner?.() ?? ac.createGain()
    if (p.pan) p.pan.value = Math.random() * 1.6 - 0.8
    p.connect(lugar)
    for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), a = t + i * (0.11 + Math.random() * 0.05); o.frequency.setValueAtTime(base, a); o.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * 0.3), a + 0.04); o.frequency.exponentialRampToValueAtTime(base * 0.9, a + 0.09); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.035, a + 0.02); g.gain.linearRampToValueAtTime(0, a + 0.09); o.connect(g).connect(p); o.start(a); o.stop(a + 0.12) }
  }
  const grilo = () => {
    const t = ac.currentTime, f = 4100 + Math.random() * 500
    for (let i = 0; i < 3; i++) { const o = ac.createOscillator(), g = ac.createGain(), a = t + i * 0.06; o.frequency.value = f; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.014, a + 0.01); g.gain.linearRampToValueAtTime(0, a + 0.045); o.connect(g).connect(lugar); o.start(a); o.stop(a + 0.06) }
  }
  const vida = () => { if (Math.random() < 0.5) (Math.random() < noite ? grilo : passaro)(); timer = setTimeout(vida, 450 + Math.random() * 1900) }
  /** Hands clapping, a room of them, two seconds and a half. */
  const palmas = () => { if (!ac || !saida) return; for (let i = 0; i < 90; i++) { const t = ac.currentTime + Math.random() * 2.4, s = ac.createBufferSource(), n = Math.floor(ac.sampleRate * 0.03), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / n) ** 3; const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = "bandpass"; f.frequency.value = 900 + Math.random() * 1100; g.gain.value = 0.3 * Math.sin(Math.min(1, (t - ac.currentTime) / 0.5 + 0.2) * 1.57); s.buffer = b; s.connect(f).connect(g).connect(menu); s.start(t) } }
  return {
    palmas,
    /** From a click or a key: the sounds may start. */
    acordar() { if (!preparar()) return; ac.resume?.()?.catch?.(() => {}); if (!timer && !contexto) { vento.g.gain.setTargetAtTime(0.16, ac.currentTime, 1.5); timer = setTimeout(vida, 600) } },
    tocar(nome, ...a) { if (saida && volume > 0) TOQUES[nome]?.(...a) },
    /** What's heard from where one stands: `perto` 0…1 of the fountain, `escuro` 0…1. */
    ambiente(perto, escuro) { noite = escuro; if (!saida || Math.abs(perto - agua) < 0.02) return; agua = perto; fonte.g.gain.setTargetAtTime(0.13 * perto * perto, ac.currentTime, 0.4) },
    volume(v) { if (v === undefined) return volume; volume = v; if (saida) saida.gain.setTargetAtTime(v, ac.currentTime, 0.05) },
    TOQUES: Object.keys(TOQUES),
  }
}
