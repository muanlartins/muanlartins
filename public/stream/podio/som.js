// The podium's sound desk (2026-12-25; Luan: "a gente precisa equilibrar os volumes pra que a voz do Galvão esteja
// equilibrada com a música e a torcida"): every sound on a bus of its own (voice, music, crowd, effects), each file
// brought to a level said in LUFS from what it measures (ffmpeg's ebur128), the narrator's lines measured as they
// come (each one is generated, none as loud as the last), and everything else stepping back while he speaks.
// Everything is scheduled on the context's own clock, so the page's live AudioContext and the preview's
// OfflineAudioContext (scripts/podio/mixar.mjs) play the very same mix.

// where each one sits, in LUFS, before the scene's own volume
const NIVEL_VOZ = -15
// and how far a performed line sits from it: the hush before the champions, the shout
const TOM_VOZ = { suspense: -3, campeao: 1.5 }
// how far each bus steps back under the voice, in dB
const ABAIXA = { musica: -9, torcida: -8, efeitos: -5 }
// file: measured loudness; nivel: the one it plays at; ate/some: cut after so many seconds, fading over
const SONS = {
  hino: [{ arquivo: "torcida/hino-muanlartins", mede: -14.9, nivel: -19.5, via: "musica", entra: 0.4 }],
  palmas: [
    { arquivo: "torcida/palmas-ovacao", mede: -19.6, nivel: -23, via: "torcida", ate: 6, some: 2.5 },
    { arquivo: "torcida/palmas-arena", mede: -17.7, nivel: -23, via: "torcida", ate: 6, some: 2.5 },
  ],
  "palmas-longas": [{ arquivo: "torcida/palmas-ovacao", mede: -19.6, nivel: -22, via: "torcida", ate: 12, some: 4 }],
  festa: [{ arquivo: "torcida/buzina-festa", mede: -19, nivel: -24, via: "torcida", ate: 9, some: 3 }],
  "torcida-campeao": [{ arquivo: "campeonato/torcida-campeao", mede: -15.8, nivel: -19, via: "torcida" }],
  tambor: [{ arquivo: "torcida/tambor-surdo", mede: -19, nivel: -26, via: "torcida", ate: 14, some: 3, entra: 1 }],
  portao: [
    { arquivo: "campeonato/transicao", mede: -17.4, nivel: -25, via: "efeitos" },
    { arquivo: "campeonato/bumbo", mede: -17.6, nivel: -25, via: "efeitos", ate: 1.6, some: 0.8 },
  ],
  impacto: [{ arquivo: "campeonato/impacto", mede: -14.4, nivel: -21, via: "efeitos" }],
  coracao: [{ arquivo: "campeonato/coracao", mede: -17.9, nivel: -19, via: "efeitos" }],
}
const JUNTOS = new Set(["portao"]) // all of its layers at once; the others play one of theirs, in turn
const FUNDO = { arquivo: "torcida/clima-estadio", mede: -20.8, nivel: -31 } // the crowd's murmur under it all
// how much each cue wakes the murmur (dB over its level) and for how long
const ACORDA = { "torcida-campeao": [8, 10], palmas: [4, 4], "palmas-longas": [5, 8], festa: [5, 6], impacto: [3, 2] }

const db = (x) => 10 ** (x / 20)

/** A voice line's loudness, near enough to LUFS: the mean power of its 400 ms blocks over the gate. */
export function sonoridade(buffer) {
  const d = buffer.getChannelData(0)
  const bloco = Math.floor(buffer.sampleRate * 0.4)
  const potencias = []
  for (let i = 0; i + bloco <= d.length; i += bloco >> 1) {
    let p = 0
    for (let k = i; k < i + bloco; k++) p += d[k] * d[k]
    potencias.push(p / bloco)
  }
  const media = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
  const lufs = (p) => 10 * Math.log10(p + 1e-12) - 0.7
  const audiveis = potencias.filter((p) => lufs(p) > -60)
  const corte = lufs(media(audiveis)) - 10
  return lufs(media(audiveis.filter((p) => lufs(p) > corte)))
}

/**
 * The desk on `c` into `saida`. `buscar(arquivo)`: a file of sons/ as an AudioBuffer (or null). `preparar()` loads
 * everything; `tocar(nome, { n, em })` and `voz(buffer, { em, tom })` at `em` on the context's clock (now by default);
 * `fundo({ em })` starts the murmur; `parar()` fades it all out.
 */
export function criarMesa(c, saida, { buscar }) {
  const buffers = new Map()
  const buffer = (arquivo) => {
    if (!buffers.has(arquivo)) buffers.set(arquivo, Promise.resolve(buscar(arquivo)).catch(() => null))
    return buffers.get(arquivo)
  }
  const prontos = new Map()
  const geral = c.createGain()
  // the peaks of a roar, a hit and a firework together stay under full scale
  const teto = c.createDynamicsCompressor()
  teto.threshold.value = -5
  teto.knee.value = 4
  teto.ratio.value = 14
  teto.attack.value = 0.002
  teto.release.value = 0.12
  // Web Audio's compressor adds a makeup gain of its own (its full reduction to the power 0.6): taken back here
  const tetoSai = c.createGain()
  tetoSai.gain.value = db(-1.3)
  geral.connect(teto).connect(tetoSai).connect(saida)
  const via = {}
  for (const nome of ["musica", "torcida", "efeitos"]) {
    via[nome] = c.createGain()
    via[nome].connect(geral)
  }
  // the crowd leaves the voice its place: a little less where speech lives
  const vale = c.createBiquadFilter()
  vale.type = "peaking"
  vale.frequency.value = 2200
  vale.Q.value = 0.7
  vale.gain.value = -4
  via.torcida.disconnect()
  via.torcida.connect(vale).connect(geral)
  // the voice: evened out, and a breath of the square around it so it's in the place, not over it
  const vozEntra = c.createDynamicsCompressor()
  vozEntra.threshold.value = -20
  vozEntra.ratio.value = 2.5
  vozEntra.attack.value = 0.008
  vozEntra.release.value = 0.18
  const vozSai = c.createGain()
  vozSai.gain.value = db(-3.1) // the compressor's own makeup, less what it takes
  vozEntra.connect(vozSai).connect(geral)
  const sala = c.createConvolver()
  const eco = c.createBuffer(2, Math.floor(c.sampleRate * 1.1), c.sampleRate)
  for (let k = 0; k < 2; k++) {
    const d = eco.getChannelData(k)
    for (let i = 0; i < d.length; i++) {
      const t = i / c.sampleRate
      d[i] = t < 0.028 ? 0 : (Math.random() * 2 - 1) * Math.exp(-t * 5.5)
    }
  }
  sala.buffer = eco
  const molhado = c.createGain()
  molhado.gain.value = db(-17)
  vozEntra.connect(sala).connect(molhado).connect(geral)

  let murmurio = null
  const vez = {}
  function fonte(b, { nivel, mede, destino, em, entra = 0, ate = 0, some = 1, laco = false }) {
    const f = c.createBufferSource()
    f.buffer = b
    f.loop = laco
    const g = c.createGain()
    const v = db(nivel - mede)
    if (entra) {
      g.gain.setValueAtTime(0.0001, em)
      g.gain.linearRampToValueAtTime(v, em + entra)
    } else g.gain.setValueAtTime(v, em)
    if (ate && ate < b.duration) {
      g.gain.setValueAtTime(v, em + ate)
      g.gain.exponentialRampToValueAtTime(0.0001, em + ate + some)
    }
    f.connect(g).connect(destino)
    f.start(em)
    if (ate && ate < b.duration) f.stop(em + ate + some + 0.05)
    return g
  }
  /** The other buses down from `em` for `dur` seconds: ahead of the first word, back slowly after the last. */
  function abaixar(em, dur) {
    for (const [nome, quanto] of Object.entries(ABAIXA)) {
      const g = via[nome].gain
      const de = Math.max(c.currentTime, em - 0.12)
      g.cancelScheduledValues(de)
      g.setTargetAtTime(db(quanto), de, 0.07)
      g.setTargetAtTime(1, em + dur - 0.05, 0.38)
    }
  }
  function sino(n, em) {
    const base = { 1: 1318.5, 2: 1174.7, 3: 1046.5 }[n] ?? 1046.5
    const nota = (freq, nivel, t, dec) => {
      const o = c.createOscillator()
      const g = c.createGain()
      o.frequency.value = freq
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(nivel, t + 0.006)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dec)
      o.connect(g).connect(via.efeitos)
      o.start(t)
      o.stop(t + dec + 0.05)
    }
    for (const [mult, nivel, dec] of [[1, 0.13, 1.6], [2.76, 0.045, 0.9], [5.4, 0.025, 0.5], [1.5, 0.035, 1.2]]) nota(base * mult, nivel, em, dec)
    ;[1, 1.25, 1.5, 2].forEach((k, i) => nota(base * 2 * k, 0.022, em + 0.12 + i * 0.07, 0.5))
  }
  let ruido = null
  function fogo(em) {
    // the shell going up, its thump far off, then the crackle: never twice the same
    if (!ruido) {
      ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
      const d = ruido.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    const lado = c.createStereoPanner()
    lado.pan.value = Math.random() * 1.4 - 0.7
    lado.connect(via.efeitos)
    const forca = 0.6 + Math.random() * 0.4
    const chiado = (t, dur, freq, q, nivel, ataque = 0.004) => {
      const f = c.createBufferSource()
      f.buffer = ruido
      const b = c.createBiquadFilter()
      b.type = "bandpass"
      b.frequency.value = freq
      b.Q.value = q
      const g = c.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(nivel * forca, t + ataque)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      f.connect(b).connect(g).connect(lado)
      f.start(t, Math.random())
      f.stop(t + dur + 0.02)
    }
    chiado(em, 0.7, 130 + Math.random() * 60, 0.8, 0.5)
    chiado(em, 0.25, 900, 0.5, 0.12)
    for (let i = 0; i < 16; i++) chiado(em + 0.25 + Math.random() * 1.1, 0.03 + Math.random() * 0.03, 2400 + Math.random() * 3000, 2, 0.1 * Math.random(), 0.001)
  }
  const agora = (em) => em ?? c.currentTime + 0.02
  return {
    async preparar() {
      const nomes = new Set([FUNDO.arquivo, ...Object.values(SONS).flat().map((s) => s.arquivo)])
      await Promise.all([...nomes].map(async (n) => prontos.set(n, await buffer(n))))
    },
    fundo({ em } = {}) {
      const b = prontos.get(FUNDO.arquivo)
      if (b && !murmurio) murmurio = fonte(b, { ...FUNDO, destino: via.torcida, em: agora(em), entra: 2, laco: true })
    },
    tocar(nome, { n = 3, em } = {}) {
      const t = agora(em)
      if (nome === "medalha") return sino(n, t)
      if (nome === "fogos") return fogo(t)
      const lista = SONS[nome]
      if (!lista) return
      const camadas = JUNTOS.has(nome) ? lista : [lista[(vez[nome] = (vez[nome] ?? -1) + 1) % lista.length]]
      for (const s of camadas) {
        const b = prontos.get(s.arquivo)
        if (b) fonte(b, { ...s, destino: via[s.via], em: t })
      }
      const [sobe, dura] = ACORDA[nome] ?? []
      if (sobe && murmurio) {
        const base = db(FUNDO.nivel - FUNDO.mede)
        murmurio.gain.setTargetAtTime(base * db(sobe), t, 0.3)
        murmurio.gain.setTargetAtTime(base, t + dura, 2)
      }
    },
    /** A narrator's line, brought to the voice's level; everything else steps back under it. */
    voz(b, { em, tom } = {}) {
      const t = agora(em)
      fonte(b, { nivel: NIVEL_VOZ + (TOM_VOZ[tom] ?? 0), mede: sonoridade(b), destino: vozEntra, em: t })
      abaixar(t, b.duration)
    },
    parar(seg = 1.5) {
      geral.gain.setTargetAtTime(0, c.currentTime, seg / 4)
      setTimeout(() => teto.disconnect(), seg * 1500)
    },
  }
}
