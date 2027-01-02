// The newsroom's sound. The typewriters are real ones, somebody typing on each (sons/, scripts/jogos/sons_redacao.py: CC0
// recordings), heard at the very second of the take their desk moves to (gente.js); the nearest few apart, the rest a
// murmur at the back. The board, the night editor's bell, the press and the brushed swing underneath are made here.
export function sonsDaRedacao(som) {
  const { ctx, no, buf, trecho, tom, chiado, nota, agora, acaso, efeitos } = som
  const baixo = [38, 41, 43, 44, 45, 43, 41, 40, 43, 47, 50, 52, 53, 50, 47, 45]
  const acordes = [[60, 65, 69, 72], [59, 65, 69, 74]]
  const swing = (cheio) => (p, t, s, em) => {
    const b = p % 16
    const atraso = b % 4 === 2 ? s * 0.66 : 0
    if (b % 4 === 0) tom(nota(baixo[(p / 4) % 16]), t, 0.34, { tipo: "triangle", ganho: 0.24, em, ataque: 0.01 })
    if (b % 8 === 4) chiado(t, 0.16, { freq: 2600, tipo: "bandpass", q: 0.6, ganho: 0.06, em, ataque: 0.04 })
    if (b % 4 === 0 || b % 8 === 6) chiado(t + (b % 8 === 6 ? s * 0.66 : 0), 0.05, { freq: 7600, tipo: "highpass", ganho: 0.035, em })
    if (cheio && (b === 6 || b === 12) && Math.floor(p / 16) % 2 === (b === 6 ? 0 : 1)) acordes[Math.floor(p / 64) % 2].forEach((n) => tom(nota(n), t + atraso, 0.3, { tipo: "sine", ganho: 0.07, em, eco: 0.3, vibra: 6 }))
  }
  const de = (f) => new URL(`./sons/${f}`, import.meta.url).href
  const sons = ["smith", "linhas", "portatil", "fundo", "volta", "sino", "folha"]
  let soltas = [] // the keys that ring alone in the takes: [take, second]
  const sala = no("Gain", { gain: 0 }) // the far machines
  sala.connect(efeitos)
  Promise.all([fetch(de("maquinas.json")).then((r) => r.json()), ...sons.map(async (n) => (buf[`redacao-${n}`] = await ctx.decodeAudioData(await (await fetch(de(`${n}.mp3`))).arrayBuffer())))])
    .then(([m]) => {
      soltas = Object.entries(m).flatMap(([n, { teclas }]) => teclas.flatMap(([t, f], i) => (f > 0.5 && (teclas[i + 1]?.[0] ?? 0) - t > 0.19 && t - (teclas[i - 1]?.[0] ?? t) > 0.12 ? [[n, t]] : [])))
      const s = no("BufferSource", { buffer: buf["redacao-fundo"], loop: true })
      s.connect(sala)
      s.start()
    })
    .catch((e) => console.warn("STOP: sem as máquinas de escrever", e))
  /** One key, a different one each time. */
  const batida = (g = 1, t = agora(), vel = acaso(0.94, 1.06)) => {
    const k = soltas[Math.floor(Math.random() * soltas.length)]
    if (k) trecho(`redacao-${k[0]}`, t, { de: Math.max(0, k[1] - 0.02), dur: 0.17, ganho: g, vel, entra: 0.003, sai: 0.05, em: efeitos })
  }
  const vozes = new Map() // who → their machine, playing
  return {
    swing: () => som.laco("redacao", { bpm: 132, batida: swing(true), ganho: 0.5 }),
    /** While they write: the bass and the brushes alone, faster. */
    pressa: () => som.laco("redacao-pressa", { bpm: 152, batida: swing(false), ganho: 0.42 }),
    /**
     * The machines heard apart (`quem`, whose `maquina` is at `tau` seconds into its take, `ganho`, `lado` -1 to 1, `perto`:
     * nothing between it and us), called as often as they change; `n`, how many type in all.
     */
    maquinas(lista, n) {
      const t = ctx.currentTime
      for (const [quem, v] of vozes)
        if (!lista.some((x) => x.quem === quem)) {
          v.g.gain.setTargetAtTime(0, t, 0.05)
          v.s.stop(t + 0.35)
          vozes.delete(quem)
        }
      for (const x of lista) {
        const b = buf[`redacao-${x.maquina}`]
        if (!b) continue
        let v = vozes.get(x.quem)
        if (!v) {
          v = { s: no("BufferSource", { buffer: b, loop: true }), f: no("BiquadFilter", { type: "lowpass", frequency: 4000 }), p: no("StereoPanner"), g: no("Gain", { gain: 0 }) }
          v.s.connect(v.f).connect(v.p).connect(v.g).connect(efeitos)
          v.s.start(t, x.tau % b.duration)
          vozes.set(x.quem, v)
        }
        v.f.frequency.setTargetAtTime(x.perto ? 16000 : 5200, t, 0.06)
        v.p.pan.setTargetAtTime(x.lado, t, 0.1)
        v.g.gain.setTargetAtTime(x.ganho, t, 0.06)
      }
      sala.gain.setTargetAtTime(n > 3 ? Math.min(0.8, 0.3 + 0.045 * (n - 3)) : n ? 0.12 : 0, t, 0.25)
    },
    palheta: () => batida(0.45, agora(), acaso(1.25, 1.5)),
    caiu() {
      const t = agora()
      chiado(t, 0.09, { freq: 900, ganho: 0.6 })
      tom(120, t, 0.4, { tipo: "triangle", ganho: 0.55, ate: 48 })
      tom(1568, t + 0.02, 1, { ganho: 0.12, eco: 0.5, ataque: 0.001 })
    },
    categoria: (i) => (batida(1.1), tom(nota(67 + [0, 3, 5, 7, 10][i % 5]), agora(), 0.35, { tipo: "triangle", ganho: 0.14, eco: 0.3 })),
    /** STOP!: the night editor's bell, held. */
    stop() {
      const t = agora()
      som.impacto()
      for (let i = 0; i < 22; i++) for (const [f, g] of [[1760, 0.1], [2637, 0.06], [4120, 0.03]]) tom(f, t + i * 0.055, 0.1, { ganho: g, ataque: 0.001, eco: 0.2 })
    },
    carimbo(bom) {
      const t = agora()
      chiado(t, 0.06, { freq: bom ? 1500 : 700, ganho: 0.5 })
      tom(bom ? 150 : 95, t, 0.16, { tipo: "triangle", ganho: 0.5, ate: 50 })
      if (bom) tom(1318, t + 0.03, 0.4, { ganho: 0.07, eco: 0.4 })
    },
    voto: () => tom(260, agora(), 0.07, { tipo: "sawtooth", ganho: 0.06, ate: 170, corte: 900 }),
    prensa() {
      const t = agora()
      for (let i = 0; i < 14; i++) chiado(t + i * 0.075, 0.05, { freq: i % 2 ? 620 : 1100, tipo: "bandpass", q: 1, ganho: 0.25, em: efeitos })
      chiado(t + 1, 0.5, { freq: 3000, ate: 500, ganho: 0.3 })
    },
    papel: () => trecho("redacao-folha", agora(), { ganho: 0.25, sai: 0.1, em: efeitos }),
  }
}
