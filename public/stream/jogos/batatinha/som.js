// The batatinha's sound: the doll's song, sung (voz.mp3, scripts/jogos/voz/batatinha.py) over a music box on the phone's
// own tune, the paint guns, the heart while she looks; the waiting room's waltz. All the channel's own.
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
    tiro() {
      const t = agora()
      chiado(t, 0.07, { freq: 2600, ate: 500, ganho: 0.75, eco: 0.5 })
      tom(260, t, 0.13, { tipo: "triangle", ganho: 0.5, ate: 60 })
      chiado(t + 0.06, 0.3, { freq: 1400, ate: 240, ganho: 0.42, ataque: 0.01 }) // the splat
      tom(acaso(330, 420), t + 0.07, 0.16, { ganho: 0.2, ate: 110 })
    },
    passou: () => [74, 78, 81, 86].forEach((n, i) => tom(nota(n), agora() + i * 0.07, 0.5, { tipo: "triangle", ganho: 0.2, eco: 0.5 })),
    alarme: () => [0, 0.3, 0.6].forEach((d) => (tom(620, agora() + d, 0.26, { tipo: "square", ganho: 0.12, corte: 2600 }), tom(466, agora() + d, 0.26, { tipo: "square", ganho: 0.12, corte: 2600 }))),
    fechar: calar,
  }
}
