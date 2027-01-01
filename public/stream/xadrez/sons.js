// The square's sounds: a wooden piece put down, the clock's button, and the circle's voices (ringue/sons/, already on
// the live's list of sources). Through the page's audio, so OBS monitors it with the rest.
export function criarSons({ volume = () => 1 } = {}) {
  let c = null
  const base = new URL("../ringue/sons/", import.meta.url).href
  const faixas = {}
  const pronto = (fn) => {
    const v = volume()
    if (!v) return
    try {
      c ??= new AudioContext()
      if (c.state === "suspended") c.resume()
      fn(c.currentTime, v)
    } catch {}
  }
  const saida = (t, pico, dur) => {
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(pico, t + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    g.connect(c.destination)
    return g
  }
  const batida = (t, freq, q, pico, dur) => {
    const b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.12))
    const s = c.createBufferSource(), f = c.createBiquadFilter()
    s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q
    s.connect(f).connect(saida(t, pico, dur))
    s.start(t)
  }
  return {
    peca: (captura) => pronto((t, v) => {
      const f = 0.92 + Math.random() * 0.16
      batida(t, 620 * f, 5, 0.9 * v, 0.11); batida(t, 1900 * f, 3, 0.35 * v, 0.05)
      if (captura) { batida(t + 0.07, 880 * f, 5, 0.5 * v, 0.09) }
    }),
    relogio: () => pronto((t, v) => { batida(t, 2600, 4, 0.3 * v, 0.03); batida(t + 0.035, 1300, 6, 0.3 * v, 0.05) }),
    /** "oh", "susto", "aplauso" or "festa". */
    reacao: (nome) => pronto(async (_, v) => {
      faixas.mapa ??= fetch(`${base}sons.json`).then((r) => r.json())
      faixas[nome] ??= fetch(`${base}${nome}.mp3`).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b))
      const [mapa, buf] = await Promise.all([faixas.mapa, faixas[nome]]).catch(() => [])
      if (!buf) return
      const lista = mapa[nome] ?? [[0, buf.duration]], [de, dur] = lista[Math.floor(Math.random() * lista.length)]
      const s = c.createBufferSource(), g = c.createGain()
      s.buffer = buf; g.gain.value = 0.35 * v
      s.connect(g).connect(c.destination)
      s.start(0, de, Math.min(dur, 5))
    }),
  }
}
