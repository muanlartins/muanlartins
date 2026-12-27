// Filtered air, crackling embers and the pressure drop, through Filtros' own audio bus.
export function criarSom(sfx) {
  const ctx = sfx.ctx
  let ruido, atual, modo
  const fontes = new Set()
  function parar() {
    if (atual) {
      const saida = atual
      saida.gain.setTargetAtTime(0, ctx.currentTime, .018)
      setTimeout(() => saida.disconnect(), 160)
    }
    for (const fonte of fontes) fonte.stop(ctx.currentTime + .15)
    fontes.clear()
    atual = modo = null
  }
  function soar(tipo) {
    if (!sfx.on || !tipo) return parar()
    if (modo === tipo) return
    parar()
    modo = tipo
    const t = ctx.currentTime
    atual = ctx.createGain()
    atual.connect(sfx.saida)
    if (!ruido) {
      ruido = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const v = ruido.getChannelData(0)
      for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1
    }
    function sopro(inicio, fim, dur, volume, atraso = 0, ataque = .06) {
      const fonte = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), amp = ctx.createGain()
      const a = t + atraso
      fonte.buffer = ruido
      fonte.loop = true
      filtro.type = "bandpass"
      filtro.frequency.setValueAtTime(inicio, a)
      filtro.frequency.exponentialRampToValueAtTime(fim, a + dur)
      amp.gain.setValueAtTime(0, a)
      amp.gain.linearRampToValueAtTime(volume, a + ataque)
      if (tipo !== "vazio") amp.gain.exponentialRampToValueAtTime(.0001, a + dur)
      fonte.connect(filtro).connect(amp).connect(atual)
      fonte.start(a, Math.random())
      fontes.add(fonte)
      fonte.onended = () => fontes.delete(fonte)
      if (tipo !== "vazio") fonte.stop(a + dur)
    }
    if (tipo === "colapso") {
      sopro(1400, 70, 6, .68, 0, 4.5)
      sopro(180, 55, 1.45, 1.7, 4.52)
    } else if (tipo === "vazio") sopro(180, 110, 120, .075, 0, 5)
    else if (tipo === "traco") {
      sopro(3900, 1100, 3, .09)
      for (let i = 0; i < 26; i++) sopro(6500, 1700, .05, .12, i * .066 + Math.random() * .05, .003)
    } else sopro(2100, 140, 1.35, .54)
  }
  return { soar, parar }
}
