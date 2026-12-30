// The Árbitro's whistle, made here (the same pea whistle as arbitro.html's): one blast for the yellow, two short and a
// long one for the red, a short one by itself.

const TOQUES = { amarelo: [[0, 0.55]], vermelho: [[0, 0.16], [0.26, 0.16], [0.52, 0.9]], apito: [[0, 0.4]] }

export function apitar(sfx, qual) {
  if (!sfx.on || !TOQUES[qual]) return
  const ctx = sfx.ctx
  for (const [atraso, dur] of TOQUES[qual]) {
    const t = ctx.currentTime + 0.02 + atraso
    const g = ctx.createGain(), am = ctx.createGain(), trilo = ctx.createOscillator(), tf = ctx.createGain(), ta = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.26, t + 0.015)
    g.gain.setValueAtTime(0.26, t + dur - 0.05)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    am.gain.value = 0.7
    trilo.frequency.value = 34 // the pea
    tf.gain.value = 120
    ta.gain.value = 0.3
    trilo.connect(tf)
    trilo.connect(ta).connect(am.gain)
    const tons = [["triangle", 2950, 1], ["sine", 5930, 0.18]].map(([type, f, k]) => {
      const o = ctx.createOscillator(), q = ctx.createGain()
      o.type = type
      o.frequency.value = f
      tf.connect(o.frequency)
      q.gain.value = k
      o.connect(q).connect(am)
      return o
    })
    am.connect(g).connect(sfx.saida)
    for (const o of [trilo, ...tons]) {
      o.start(t)
      o.stop(t + dur + 0.05)
    }
    trilo.onended = () => g.disconnect()
  }
}
