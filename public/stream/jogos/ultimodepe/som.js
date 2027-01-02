// Último de Pé's sound. The first trial's: the cat's song, sung (voz.mp3, scripts/jogos/voz/batatinha.py) over a music box on the phone's
// own tune, the heart while she looks; the waiting room's waltz. All the channel's own.
const NOTAS = [587, 587, 698, 698, 587, 523, 587, 698, 880] // components/site/jogar/avisos.ts, CANTO

export async function sonsDoCampo(som) {
  const { ctx, tom, chiado, nota, bumbo, agora, acaso, no, efeitos } = som
  const de = (f) => new URL(f, import.meta.url).href
  const [voz, marcas] = await Promise.all([
    fetch(de("./voz.mp3")).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)),
    fetch(de("./voz.json")).then((r) => r.json()),
  ]).catch(() => [null, []])
  som.buf.boneca = voz
  let canal = null
  const calar = () => {
    canal?.gain.setTargetAtTime(0, ctx.currentTime, 0.03)
    canal = null
  }
  const caixinha = (f, t, em, g = 0.13) => {
    tom(f * 2, t, 0.9, { ganho: g, em, eco: 0.35, ataque: 0.002 })
    tom(f * 5.4, t, 0.22, { ganho: g * 0.3, em, ataque: 0.001 })
  }
  // a waltz for a music box gone slightly out of tune, in D minor
  const BAIXO = [50, 57, 62, 55, 58, 62, 45, 52, 61, 50, 57, 62]
  const TEMA = [74, null, 77, 81, null, 77, 76, null, 73, 74, null, null, 77, null, 81, 82, null, 79, 76, 77, 73, 74, null, null]
  const valsa = (p, t, s, em) => {
    if (p % 2) return
    const b = (p / 2) % 24
    const n = BAIXO[b % 12]
    tom(nota(n), t, 0.5, { tipo: "triangle", ganho: b % 3 ? 0.06 : 0.16, em })
    if (TEMA[b]) caixinha(nota(TEMA[b]) / 2, t, em, 0.11)
    if (b % 3 === 0 && Math.random() < 0.3) chiado(t, 1.2, { freq: 400, ate: 900, tipo: "bandpass", q: 2, ganho: 0.03, ataque: 0.5, em }) // wind over the yard
  }
  return {
    valsa: () => som.laco("campo", { bpm: 88, batida: valsa, ganho: 0.5 }),
    /** The song: each syllable `tempos` ms after `comeco` (performance.now()'s clock); the ones gone by are left out. */
    cantar(comeco, tempos) {
      calar()
      canal = no("Gain", { gain: 1 })
      canal.connect(efeitos)
      tempos.forEach((ms, i) => {
        const t = ctx.currentTime + (comeco + ms - performance.now()) / 1000
        if (t < ctx.currentTime) return
        if (marcas[i]) som.trecho("boneca", t, { de: marcas[i][0], dur: marcas[i][1], ganho: 2.1, entra: 0.004, sai: 0.03, em: canal })
        caixinha(NOTAS[i], t, canal)
      })
    },
    calar,
    vira() {
      const t = agora()
      chiado(t, 0.24, { freq: 500, ate: 4200, tipo: "bandpass", q: 2, ganho: 0.4, ataque: 0.1 })
      for (let i = 0; i < 6; i++) tom(160 + i * 12, t + i * 0.035, 0.03, { tipo: "square", ganho: 0.1, corte: 1200 })
      tom(82, t + 0.22, 1.3, { tipo: "triangle", ganho: 0.6, ate: 36, eco: 0.5 })
    },
    desvira: () => [0, 1, 2, 3].forEach((i) => tom(230 - i * 18, agora() + i * 0.05, 0.03, { tipo: "square", ganho: 0.06, corte: 1200 })),
    coracao() {
      const t = agora()
      bumbo(t, efeitos, 0.5)
      bumbo(t + 0.17, efeitos, 0.34)
    },
    varre: () => tom(1900, agora(), 0.9, { ganho: 0.018, ate: 1300, vibra: 60, ataque: 0.2 }),
    mira: () => [0, 0.09].forEach((d) => tom(1450, agora() + d, 0.05, { tipo: "square", ganho: 0.07, corte: 4000 })),
    passou: () => [74, 78, 81, 86].forEach((n, i) => tom(nota(n), agora() + i * 0.07, 0.5, { tipo: "triangle", ganho: 0.2, eco: 0.5 })),
    alarme: () => [0, 0.3, 0.6].forEach((d) => (tom(620, agora() + d, 0.26, { tipo: "square", ganho: 0.12, corte: 2600 }), tom(466, agora() + d, 0.26, { tipo: "square", ganho: 0.12, corte: 2600 }))),
    // the trapdoor: a bolt, two leaves of wood swinging down; whoever it was, further and further away
    alcapao() {
      const t = agora()
      tom(1900, t, 0.04, { tipo: "square", ganho: 0.1, corte: 3500 })
      chiado(t + 0.02, 0.06, { freq: 1800, ate: 500, ganho: 0.6 })
      for (const d of [0.05, 0.13]) tom(acaso(120, 150), t + d, 0.22, { tipo: "triangle", ganho: 0.5, ate: 62, eco: 0.3 }), chiado(t + d, 0.1, { freq: 700, ate: 180, ganho: 0.5 })
    },
    queda() {
      const t = agora()
      tom(acaso(820, 980), t, 0.75, { ganho: 0.16, ate: 210, vibra: 35, ataque: 0.03, eco: 0.6 })
      chiado(t + 0.72, 0.3, { freq: 320, ate: 90, ganho: 0.4, ataque: 0.02, eco: 0.6 })
    },
    fecha() {
      const t = agora() + 0.16
      tom(105, t, 0.2, { tipo: "triangle", ganho: 0.45, ate: 58 })
      chiado(t, 0.07, { freq: 900, ate: 260, ganho: 0.4 })
    },
    // the biscuit
    risca: () => chiado(agora(), acaso(0.05, 0.12), { freq: acaso(3200, 4600), tipo: "bandpass", q: 3, ganho: 0.1 }),
    trinca() {
      const t = agora()
      for (let i = 0; i < 4; i++) chiado(t + i * acaso(0.012, 0.03), 0.03, { freq: acaso(2200, 4200), ate: 900, q: 2, tipo: "bandpass", ganho: 0.7 })
      tom(620, t, 0.05, { tipo: "triangle", ganho: 0.2, ate: 240 })
    },
    quebra() {
      const t = agora()
      chiado(t, 0.12, { freq: 3400, ate: 700, ganho: 0.6 })
      for (let i = 0; i < 9; i++) chiado(t + acaso(0.02, 0.42), 0.035, { freq: acaso(1600, 4400), q: 3, tipo: "bandpass", ganho: 0.5 })
      tom(330, t, 0.14, { tipo: "triangle", ganho: 0.3, ate: 90 })
    },
    tique: () => tom(1250, agora(), 0.05, { tipo: "square", ganho: 0.07, corte: 3000 }),
    // pizzicato on tiptoe, in G minor
    cozinha: () => som.laco("cozinha", { bpm: 104, ganho: 0.5, batida(p, t, s, em) {
      if (p % 2) return
      const b = (p / 2) % 32
      const pinga = (n, g) => tom(nota(n), t, 0.24, { tipo: "triangle", ganho: g, em, corte: 1800, eco: 0.2 })
      if (b % 4 === 0) pinga([43, 50, 46, 50, 41, 48, 42, 50][b / 4], 0.3)
      const m = [67, null, 70, null, 74, 73, 70, null, 67, null, 62, null, 66, 67, null, null, 65, null, 69, null, 72, 71, 69, null, 66, null, 69, 72, 74, null, null, null][b]
      if (m) pinga(m, 0.16)
      if (b % 8 === 4) chiado(t, 0.04, { freq: 5000, tipo: "highpass", ganho: 0.06, em })
    } }),
    // the bridge: a low drum and a high thread of glass
    circo: () => som.laco("circo", { bpm: 76, ganho: 0.5, batida(p, t, s, em) {
      const b = p % 32
      if (b === 0 || b === 3) bumbo(t, em, b ? 0.35 : 0.6)
      if (b === 0) for (const n of p % 64 ? [37, 44, 49] : [38, 45, 50]) tom(nota(n), t, s * 30, { tipo: "sawtooth", ganho: 0.05, ataque: 0.8, corte: 420, em })
      if (b % 8 === 6) tom(nota([86, 85, 81, 80][(b - 6) / 8]), t, 1.6, { ganho: 0.05, em, eco: 0.7, ataque: 0.01 })
    } }),
    // glass: it holds (a knock and a ring), or it doesn't
    segura() {
      const t = agora()
      tom(190, t, 0.12, { tipo: "triangle", ganho: 0.4, ate: 120 })
      for (const [f, g] of [[1318, 0.16], [2637, 0.08], [3520, 0.05]]) tom(f, t, 1.1, { ganho: g, ataque: 0.002, eco: 0.5 })
    },
    estilhaca() {
      const t = agora()
      chiado(t, 0.16, { freq: 7000, ate: 2400, tipo: "highpass", ganho: 0.75, eco: 0.5 })
      tom(240, t, 0.12, { tipo: "triangle", ganho: 0.4, ate: 80 })
      for (let i = 0; i < 26; i++) {
        const d = acaso(0, 1) ** 2 * 1.3
        const f = acaso(2300, 7200)
        tom(f, t + d, acaso(0.06, 0.25), { ganho: 0.1 * (1 - d / 1.8), ataque: 0.001, eco: 0.5 })
      }
    },
    cartela() {
      const t = agora()
      tom(65, t, 1.2, { tipo: "triangle", ganho: 0.7, ate: 42, eco: 0.5 })
      chiado(t, 0.5, { freq: 260, ate: 2400, ganho: 0.25, ataque: 0.2 })
      for (const n of [50, 57, 62]) tom(nota(n), t + 0.05, 1.3, { tipo: "sawtooth", ganho: 0.07, corte: 1200, ataque: 0.02, eco: 0.4 })
    },
    calar,
  }
}
