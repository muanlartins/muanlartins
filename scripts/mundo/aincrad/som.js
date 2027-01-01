// The fight's sounds, all made here: blows, bells, light, and a small piece of music that grows with the danger. What
// matters most is what comes BEFORE a blow: a rising breath that ends where the player should press.
export function criarSom() {
  let ac, saida, efeitos, musica, eco, ruido, volume = 0.7, timer = null, passo = 0, quando = 0, nivel = 0
  const preparar = () => {
    if (saida) return
    ac = new AudioContext(); saida = ac.createGain(); saida.gain.value = volume
    const teto = ac.createDynamicsCompressor(); teto.threshold.value = -9; teto.ratio.value = 9; saida.connect(teto).connect(ac.destination)
    efeitos = ac.createGain(); efeitos.gain.value = 0.75; efeitos.connect(saida); musica = ac.createGain(); musica.gain.value = 0.3; musica.connect(saida)
    eco = ac.createConvolver(); const n = Math.floor(ac.sampleRate * 2.2), b = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.6 }
    eco.buffer = b; const ge = ac.createGain(); ge.gain.value = 0.26; efeitos.connect(eco); musica.connect(eco); eco.connect(ge).connect(saida)
    ruido = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const tom = (f, { em = 0, dur = 0.3, forca = 0.2, tipo = "sine", ate = f, ataque = 0.004, alvo = efeitos } = {}) => { const t = ac.currentTime + em, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate !== f) o.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(forca, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(alvo); o.start(t); o.stop(t + dur + 0.05) }
  const sopro = ({ em = 0, dur = 0.2, de = 800, ate = de, q = 1, forca = 0.3, sobe = 0.1, tipo = "bandpass", alvo = efeitos } = {}) => { const t = ac.currentTime + em, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(forca, t + dur * sobe); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(alvo); s.start(t, Math.random()); s.stop(t + dur + 0.02) }
  const sino = (f, { em = 0, dur = 1, forca = 0.16, alvo = efeitos } = {}) => { for (const [m, g, k] of [[1, 1, 1], [2.0, 0.35, 0.7], [2.756, 0.3, 0.45], [5.4, 0.11, 0.2]]) tom(f * m, { em, dur: dur * k, forca: forca * g, alvo }) }
  const S = {
    passar: () => sino(1975.5, { dur: 0.12, forca: 0.1 }), escolher: () => { sino(987.8, { dur: 0.3, forca: 0.14 }); sino(1480, { em: 0.055, dur: 0.5, forca: 0.14 }) }, naoDa: () => tom(190, { dur: 0.16, tipo: "triangle", ate: 150, forca: 0.2 }),
    /** The breath before a blow: `s` seconds long, ending on it, a tick at its door. */
    aviso: (s, defesa) => { sopro({ dur: s, de: defesa ? 240 : 500, ate: defesa ? 1500 : 2600, q: 2.2, sobe: 0.9, forca: defesa ? 0.22 : 0.13 }); if (defesa) sino(1174.7, { em: Math.max(0, s - 0.3), dur: 0.14, forca: 0.09 }) },
    soco: (k = 1) => { tom(170, { dur: 0.16, ate: 48, forca: 0.5 * k }); sopro({ dur: 0.09, de: 2400, ate: 500, forca: 0.5 * k, sobe: 0.02 }) },
    bola: () => { tom(260, { dur: 0.13, ate: 90, forca: 0.42 }); sopro({ dur: 0.07, de: 1500, ate: 700, forca: 0.4, sobe: 0.02 }); tom(820, { dur: 0.07, ate: 500, tipo: "triangle", forca: 0.12 }) },
    lancar: () => sopro({ dur: 0.28, de: 700, ate: 2600, forca: 0.22, sobe: 0.25 }),
    luz: () => [1046.5, 1318.5, 1568, 2093].forEach((f, i) => sino(f, { em: i * 0.035, dur: 0.7, forca: 0.09 })),
    perfeito: () => { sino(1568, { dur: 0.7, forca: 0.17 }); sino(2349.3, { em: 0.03, dur: 0.8, forca: 0.14 }) },
    aparar: () => { sino(1318.5, { dur: 1.1, forca: 0.24 }); tom(3100, { dur: 0.09, tipo: "square", forca: 0.05 }); sopro({ dur: 0.12, de: 5000, ate: 2500, forca: 0.3, sobe: 0.02 }) },
    bloquear: () => { tom(210, { dur: 0.15, ate: 90, tipo: "triangle", forca: 0.4 }); sopro({ dur: 0.1, de: 900, ate: 400, forca: 0.35, sobe: 0.02 }) },
    apanhar: () => { tom(130, { dur: 0.25, ate: 38, forca: 0.65 }); sopro({ dur: 0.2, de: 900, ate: 180, forca: 0.55, sobe: 0.02 }) },
    quebrar: () => { for (let i = 0; i < 7; i++) sino(1400 + Math.random() * 2400, { em: i * 0.022, dur: 0.35, forca: 0.08 }); sopro({ dur: 0.4, de: 3800, ate: 700, forca: 0.4, sobe: 0.02 }); tom(90, { dur: 0.45, ate: 34, forca: 0.6 }) },
    cura: () => [523.3, 659.3, 784, 1046.5].forEach((f, i) => sino(f, { em: i * 0.08, dur: 1, forca: 0.11 })),
    carregar: (s = 0.7) => { tom(140, { dur: s, ate: 560, tipo: "sawtooth", forca: 0.05, ataque: s * 0.8 }); sopro({ dur: s, de: 300, ate: 3400, forca: 0.2, sobe: 0.95 }) },
    especial: () => { tom(110, { dur: 0.7, ate: 28, forca: 0.8 }); sopro({ dur: 0.6, de: 4200, ate: 180, forca: 0.65, sobe: 0.02 }); sino(784, { dur: 1.5, forca: 0.14 }) },
    sino: (k = 1) => { sino(98 + 40 * (1 - k), { dur: 3.4, forca: 0.34 * k + 0.06 }); sino(147, { dur: 2.4, forca: 0.15 * k }) }, chao: () => { tom(75, { dur: 0.5, ate: 26, forca: 0.85 }); sopro({ dur: 0.45, de: 500, ate: 90, forca: 0.6, sobe: 0.02 }) },
    furia: () => { tom(82, { dur: 1.1, ate: 155, tipo: "sawtooth", forca: 0.17, ataque: 0.3 }); sopro({ dur: 1.1, de: 250, ate: 700, q: 3, forca: 0.5, sobe: 0.4 }) },
    cair: () => { tom(420, { dur: 0.5, ate: 90, tipo: "triangle", forca: 0.22 }); S.luz() },
    vencer: () => [523.3, 659.3, 784, 1046.5, 1318.5, 1568].forEach((f, i) => { sino(f, { em: 0.1 + i * 0.11, dur: 1.7, forca: 0.15 }); if (i > 2) sino(f / 2, { em: 0.1 + i * 0.11, dur: 1.9, forca: 0.1 }) }), perder: () => [392, 349.2, 311.1, 261.6].forEach((f, i) => sino(f, { em: i * 0.28, dur: 1.5, forca: 0.14 })),
  }
  // the music: eighths at 126, D minor's four chords; the bells always, then the bass, then the drums
  const ACORDES = [[146.8, 220, 293.7, 349.2], [116.5, 233.1, 293.7, 349.2], [174.6, 220, 261.6, 349.2], [130.8, 196, 261.6, 329.6]], DESENHO = [0, 2, 3, 1, 2, 3, 1, 2], C = 60 / 126 / 2
  const tocarMusica = () => {
    while (quando < ac.currentTime + 0.35) {
      const em = Math.max(0, quando - ac.currentTime), a = ACORDES[Math.floor(passo / 16) % 4], i = passo % 16, o = { em, alvo: musica }
      sino(a[DESENHO[i % 8]] * (i > 7 ? 4 : 2), { ...o, dur: 0.5, forca: 0.085 + (i % 4 ? 0 : 0.035) })
      if (nivel > 0 && [0, 3, 6, 8, 11, 14].includes(i)) tom(a[0] / 2, { ...o, dur: 0.26, tipo: "triangle", forca: 0.32 })
      if (nivel > 1) { if (i % 8 === 0 || i === 10) tom(125, { ...o, dur: 0.16, ate: 42, forca: 0.55 }); if (i % 8 === 4) sopro({ ...o, dur: 0.13, de: 1900, ate: 1300, q: 0.7, forca: 0.3, sobe: 0.02 }); sopro({ ...o, dur: 0.035, de: 8000, q: 1, forca: i % 2 ? 0.05 : 0.09, sobe: 0.05 }) }
      if (nivel > 2 && i % 4 === 2) tom(a[3], { ...o, dur: 0.4, tipo: "sawtooth", forca: 0.035, ataque: 0.05 })
      passo++; quando += C
    }
  }
  return {
    acordar() { preparar(); ac.resume?.().catch?.(() => {}) },
    tocar(n, ...a) { if (saida && volume > 0) S[n]?.(...a) },
    /** 0 the bells alone, 1 with the bass, 2 the drums, 3 the boss furious; null silence. */
    musica(n) { nivel = n ?? 0; if (!saida) return; if (n === null) { clearInterval(timer); timer = null } else if (!timer) { quando = ac.currentTime + 0.1; timer = setInterval(tocarMusica, 90) } },
    volume(v) { if (v === undefined) return volume; volume = v; if (saida) saida.gain.setTargetAtTime(v, ac.currentTime, 0.04) },
  }
}
