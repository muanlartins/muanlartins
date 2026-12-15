// The Campeonato's crowd (2026-12-15, Luan, through the Oficina: "mais controle sobre os sons da torcida que tocam
// entre partidas do Campeonato… mais variedade e mais intensidade… hinos e músicas livres de direitos autorais… um
// tambor melhor, porque o atual está muito curto, e palmas com mais intensidade de campeonato"). Shared by the scene
// (campeonato.html plays it) and the Pareamento dock (pareamento.html shows the buttons).
//
// The takes: CC0 stadium recordings cut by brand/twitch/torcida.py (sons/torcida/), the anthems we play
// (brand/twitch/hinos.py) and the scene's own crowd from 2026-12-06 (sons/campeonato/). After the first previews
// (Luan: the applause, the anthems, the vuvuzelas and the beds "ficaram boas, e dá pra compor os sons"; the rest "não
// ficou tão interessante", two of the drums "muito esquisitas"), only those are played, and the other kinds are
// composed of them: a kind is layers, each drawn from its takes (never the one that layer just played), some only by
// chance, entering at a random moment, at a random level, a crowd bed from a random point of its recording. So a
// press never sounds like the last, and every piece of it is one Luan heard and kept.
// The beds ("clima") loop under the screens between games, crossfading take to take. Plain script: sets
// window.TorcidaSons.

;(() => {
  const PALMAS = ["torcida/palmas-ovacao", "torcida/palmas-ritmadas", "torcida/palmas-arena"]
  const BUZINAS = ["torcida/buzina-corneta", "torcida/buzina-vuvuzela", "torcida/buzina-festa"]
  const TAMBORES = ["torcida/tambor-surdo", "torcida/tambor-samba", "torcida/tambor-organizada"]
  const ARQUIBANCADA = ["torcida/clima-estadio", "torcida/clima-rua"]
  // the stadium's roar, the scene's since 2026-12-06 (the champions' and a game's end)
  const RUGIDOS = ["campeonato/torcida-campeao", "campeonato/torcida-jogo"]
  const HINOS = {
    "hino-muanlartins": "Hino do canal",
    "hino-alegria": "Ode à Alegria",
    "hino-aleluia": "Aleluia",
  }
  // A layer: `takes`, `volume` (a number or [min, max]), `depois` (seconds after the press, or [min, max]),
  // `chance` (0–1, else always), `meio` (starts at a random point of its take: a bed), `entra` (fade-in seconds).
  // The first layer is the base: the kind lasts as long as it does (up to the kind's `ate`), and the rest end with it.
  const TIPOS = {
    tambor: {
      nome: "Tambor",
      tecla: "F7",
      dica: "Um dos tambores com a arquibancada por baixo; às vezes as palmas entram no meio",
      ate: 24,
      camadas: [
        { takes: TAMBORES },
        { takes: ARQUIBANCADA, volume: [0.35, 0.5], meio: true, entra: 1.5 },
        { takes: PALMAS, volume: [0.45, 0.65], depois: [7, 12], chance: 0.5, entra: 1 },
      ],
    },
    palmas: { nome: "Palmas", tecla: "F5", dica: "Uma das palmas ritmadas, outra a cada clique", camadas: [{ takes: PALMAS }] },
    buzina: { nome: "Buzina", dica: "Cornetas e vuvuzelas, outra a cada clique", camadas: [{ takes: BUZINAS }] },
    festa: {
      nome: "Festa",
      dica: "Palmas, vuvuzelas entrando por cima e a arquibancada: as camadas sorteadas a cada clique",
      ate: 16,
      camadas: [
        { takes: PALMAS },
        { takes: BUZINAS, volume: [0.55, 0.8], depois: [1.2, 3] },
        { takes: ARQUIBANCADA, volume: [0.45, 0.6], meio: true, entra: 1 },
      ],
    },
    gol: {
      nome: "Gol!",
      dica: "O estádio explodindo, as vuvuzelas e depois as palmas",
      ate: 16,
      camadas: [
        { takes: RUGIDOS, volume: 0.8 },
        { takes: BUZINAS, volume: [0.5, 0.7], depois: [0.6, 1.6] },
        { takes: PALMAS, volume: [0.55, 0.75], depois: [4, 6], entra: 1.5 },
      ],
    },
    hino: { nome: "Hino", dica: "Toca o hino inteiro (~40 s); outro hino corta este", camadas: [{ takes: Object.keys(HINOS).map((h) => `torcida/${h}`) }] },
  }
  for (const t of Object.values(TIPOS)) t.takes = [...new Set(t.camadas.flatMap((c) => c.takes))]
  const CLIMAS = {
    arquibancada: { nome: "Arquibancada", takes: ["torcida/clima-rua", "torcida/clima-estadio"] },
    batucada: { nome: "Batucada", takes: ["torcida/clima-batucada", ...TAMBORES], volume: 0.55 },
    hinos: { nome: "Hinos", takes: TIPOS.hino.takes, volume: 0.45 },
  }
  // The beds under the one-shots: this much while one plays.
  const CLIMA_SOB = 0.35
  const CRUZA = 3 // seconds the bed's takes overlap
  const sorteio = (v) => (Array.isArray(v) ? v[0] + Math.random() * (v[1] - v[0]) : v)

  /**
   * A player into `saida` (an AudioNode of `ctx`), the files under `base` (the sons/ folder's URL).
   * tocar(tipo, { take, volume, ate }) · parar(seg) · clima(nome | null) · intensidade(v) · estado()
   */
  function tocador(ctx, saida, { base = "sons/", memoria = {} } = {}) {
    const bus = ctx.createGain()
    bus.connect(saida)
    const camaBus = ctx.createGain()
    camaBus.connect(bus)
    // Only the files' bytes are kept (~10 MB in all); each take is decoded as it's played (~50 ms) and let go after,
    // since all of it decoded would be ~200 MB in OBS's browser, which the Campeonato scene already strains.
    const bytes = new Map()
    const baixar = (take) => {
      if (!bytes.has(take)) bytes.set(take, fetch(`${base}${take}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null))
      return bytes.get(take)
    }
    const carregar = async (take) => {
      const b = await baixar(take)
      return b ? ctx.decodeAudioData(b.slice(0)).catch(() => null) : null
    }
    // the one-shots' bytes ahead, a few seconds after the page opens, so a first press plays at once
    setTimeout(() => Object.values(TIPOS).forEach((t) => t.takes.forEach(baixar)), 4000)
    // what each layer played last (`memoria`: shared by players, as the previews' renders are)
    const ultimo = memoria
    function sortear(takes, antes) {
      const opcoes = takes.length > 1 ? takes.filter((t) => t !== antes) : takes
      return opcoes[Math.floor(Math.random() * opcoes.length)]
    }
    const tocando = new Map() // tipo → { take, grupo, fontes, ate }
    function abaixarCama() {
      const t = ctx.currentTime
      camaBus.gain.cancelScheduledValues(t)
      camaBus.gain.setTargetAtTime(tocando.size ? CLIMA_SOB : 1, t, tocando.size ? 0.15 : 0.8)
    }
    function soltar(tipo, seg = 0.4) {
      const atual = tocando.get(tipo)
      if (!atual) return
      tocando.delete(tipo)
      const t = ctx.currentTime
      atual.grupo.gain.cancelScheduledValues(t)
      atual.grupo.gain.setTargetAtTime(0, t, seg / 4)
      for (const f of atual.fontes)
        try {
          f.stop(t + seg)
        } catch {}
      abaixarCama()
    }
    /**
     * Plays `tipo`, its layers drawn (`take` picks the base's: an anthem by name), cutting the one of the same kind
     * that plays; `ate` (seconds) ends it sooner, `volume` scales it.
     */
    async function tocar(tipo, { take, volume = 1, ate } = {}) {
      const def = TIPOS[tipo]
      if (!def) return null
      const escolhidas = def.camadas
        .map((c, i) => ({ c, i }))
        .filter(({ c, i }) => i === 0 || c.chance == null || Math.random() < c.chance)
        .map(({ c, i }) => {
          const chave = `${tipo}:${i}`
          const nome = i === 0 && take ? take : sortear(c.takes, ultimo[chave])
          ultimo[chave] = nome
          return { c, nome }
        })
      const buffers = await Promise.all(escolhidas.map((x) => carregar(x.nome)))
      if (!buffers[0]) return null
      if (ctx.state === "suspended") ctx.resume().catch(() => {})
      soltar(tipo, 0.5)
      const total = Math.min(buffers[0].duration, def.ate ?? Infinity, ate ?? Infinity)
      const grupo = ctx.createGain()
      grupo.gain.value = volume
      grupo.connect(bus)
      const t0 = ctx.currentTime + 0.05
      const fontes = []
      escolhidas.forEach(({ c }, i) => {
        const buffer = buffers[i]
        if (!buffer) return
        const depois = sorteio(c.depois ?? 0)
        const dura = Math.min(buffer.duration, total - depois)
        if (dura < 1.5) return
        const inicio = c.meio ? Math.random() * Math.max(0, buffer.duration - dura) : 0
        const v = sorteio(c.volume ?? 1)
        const entra = c.entra ?? 0.06
        const fonte = ctx.createBufferSource()
        fonte.buffer = buffer
        const g = ctx.createGain()
        const t = t0 + depois
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(v, t + entra)
        // a layer cut short fades over its last 1.2 s; one played to its own end keeps its own fade
        if (inicio > 0 || dura < buffer.duration - 0.05) g.gain.setTargetAtTime(0, t + dura - 1.2, 0.35)
        fonte.connect(g).connect(grupo)
        fonte.start(t, inicio, dura + 0.3)
        fontes.push(fonte)
      })
      const eu = { take: escolhidas[0].nome, grupo, fontes, ate: Date.now() + (total + 0.3) * 1000 }
      tocando.set(tipo, eu)
      setTimeout(() => {
        if (tocando.get(tipo) === eu) {
          tocando.delete(tipo)
          abaixarCama()
        }
        setTimeout(() => grupo.disconnect(), 1000)
      }, (total + 0.4) * 1000)
      abaixarCama()
      return { take: eu.take, camadas: escolhidas.map((x) => x.nome), parar: (seg) => tocando.get(tipo) === eu && soltar(tipo, seg) }
    }

    // --- the bed ---
    let cama = null // { nome, fontes, ultimo }
    async function clima(nome) {
      if ((cama?.nome ?? null) === (nome ?? null)) return
      const antes = cama
      cama = nome && CLIMAS[nome] ? { nome, fontes: new Set(), ultimo: null } : null
      if (antes) for (const f of antes.fontes) f.soltar(2.5)
      if (cama) proxima(cama)
    }
    async function proxima(c) {
      if (cama !== c) return
      const def = CLIMAS[c.nome]
      const take = sortear(def.takes, c.ultimo)
      c.ultimo = take
      const buffer = await carregar(take)
      if (cama !== c) return
      if (!buffer) return setTimeout(() => proxima(c), 2000)
      const fonte = ctx.createBufferSource()
      fonte.buffer = buffer
      const ganho = ctx.createGain()
      const t = ctx.currentTime
      const v = def.volume ?? 1
      ganho.gain.setValueAtTime(0, t)
      ganho.gain.linearRampToValueAtTime(v, t + CRUZA)
      ganho.gain.setValueAtTime(v, t + buffer.duration - CRUZA)
      ganho.gain.linearRampToValueAtTime(0, t + buffer.duration)
      fonte.connect(ganho).connect(camaBus)
      fonte.start(t)
      const item = {
        soltar(seg) {
          const a = ctx.currentTime
          ganho.gain.cancelScheduledValues(a)
          ganho.gain.setTargetAtTime(0, a, seg / 4)
          try {
            fonte.stop(a + seg)
          } catch {}
          c.fontes.delete(item)
        },
      }
      c.fontes.add(item)
      fonte.onended = () => c.fontes.delete(item)
      setTimeout(() => proxima(c), Math.max(1, buffer.duration - CRUZA) * 1000)
    }

    function parar(seg = 1.2) {
      for (const tipo of [...tocando.keys()]) soltar(tipo, seg)
    }
    function intensidade(v) {
      bus.gain.setTargetAtTime(Math.max(0, Math.min(2, Number(v) || 0)), ctx.currentTime, 0.1)
    }
    function estado() {
      const agora = Date.now()
      return {
        tocando: [...tocando].filter(([, x]) => x.ate > agora).map(([tipo, x]) => ({ tipo, take: x.take.split("/").pop(), ate: x.ate })),
        clima: cama?.nome ?? null,
      }
    }
    return { tocar, parar, clima, intensidade, estado, carregar }
  }

  window.TorcidaSons = { TIPOS, HINOS, CLIMAS, tocador }
})()
