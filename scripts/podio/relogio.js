// A virtual clock for frame-by-frame capture: performance.now, setTimeout/setInterval and rAF follow __relogio.avancar.
(() => {
  let agora = 0
  const realST = window.setTimeout.bind(window)
  performance.now = () => agora
  const timers = new Map()
  let id = 1
  window.setTimeout = (fn, ms = 0, ...args) => {
    const i = id++
    timers.set(i, { quando: agora + Math.max(0, Number(ms) || 0), fn, args })
    return i
  }
  window.setInterval = (fn, ms = 0, ...args) => {
    const i = id++
    timers.set(i, { quando: agora + Math.max(1, Number(ms) || 0), fn, args, cada: Math.max(1, Number(ms) || 0) })
    return i
  }
  window.clearTimeout = window.clearInterval = (i) => timers.delete(i)
  let rafs = []
  window.requestAnimationFrame = (fn) => {
    rafs.push(fn)
    return rafs.length
  }
  window.cancelAnimationFrame = () => {}
  const flush = () => new Promise((r) => realST(r, 0))
  window.__relogio = {
    get agora() {
      return agora
    },
    async avancar(alvo) {
      for (;;) {
        let prox = null
        for (const [i, t] of timers) if (t.quando <= alvo && (!prox || t.quando < prox[1].quando)) prox = [i, t]
        if (!prox) break
        const [i, t] = prox
        agora = Math.max(agora, t.quando)
        if (t.cada) t.quando += t.cada
        else timers.delete(i)
        try {
          t.fn(...t.args)
        } catch (e) {
          console.error(e)
        }
        await flush()
      }
      agora = alvo
      const lista = rafs
      rafs = []
      for (const f of lista)
        try {
          f(agora)
        } catch (e) {
          console.error(e)
        }
      await flush()
    },
  }
})()
