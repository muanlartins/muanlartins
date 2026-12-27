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
    } else if (tipo === "trovao") {
      sopro(5900, 600, .24, .36, 0, .006)
      sopro(310, 56, 1.9, 1.18, .045, .055)
      sopro(140, 72, 2.28, .66, .28, .13)
    } else if (tipo === "teia") {
      sopro(1600, 7200, .28, .35, 0, .012)
      sopro(3600, 440, .44, .35, .13, .01)
      for (let i = 0; i < 7; i++) sopro(5800, 1200, .11, .105, .22+i*.045, .003)
    } else if (tipo === "escudo") {
      sopro(2600, 110, .7, .54)
      sopro(6400, 900, .27, .46, .37, .004)
      sopro(450, 3400, .57, .49, .54)
      sopro(1400, 260, .46, .66, 1.04, .008)
    } else if (tipo === "reator") {
      sopro(260, 4800, .3, .4, 0, .21)
      sopro(2300, 180, 1.2, .58, .2)
      sopro(190, 65, 1.35, .96, .19)
    } else if (tipo === "furia") {
      sopro(210, 48, 1.85, 1.6, .04, .018)
      for (let i = 0; i < 9; i++) sopro(900+i*170, 140, .31, .29, .1+i*.073, .008)
    } else if (tipo === "arcano") {
      sopro(750, 3600, 1.1, .27, 0, .29)
      sopro(5300, 900, 1.25, .18, .2)
      sopro(460, 115, 1.55, .51)
    } else if (tipo === "tempestade") {
      sopro(3100, 310, 2.36, .38, 0, .21)
      sopro(126, 62, 3.85, .8, 1.27, .39)
    } else if (tipo === "vazio") sopro(180, 110, 120, .075, 0, 5)
    else if (tipo === "traco") {
      sopro(3900, 1100, 3, .09)
      for (let i = 0; i < 26; i++) sopro(6500, 1700, .05, .12, i * .066 + Math.random() * .05, .003)
    } else sopro(2100, 140, 1.35, .54)
  }
  return { soar, parar }
}
