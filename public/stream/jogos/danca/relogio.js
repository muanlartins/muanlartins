// What's coming out of the speaker right now, for the dance's notes to be drawn and judged against it (the phone and the
// screen). A browser says how late its sound comes out only once it's playing (10 ms at first, 45 a moment later, on
// Luan's PC), and a context that just started stalls for a moment, so it's followed, never read once.

const relogios = new WeakMap()
/**
 * The clock of a context, one for each: `pronto` once it can be trusted (a quarter of a second playing), `emCtx(p)` the
 * context's time heard at performance.now()'s `p`, `quadro` how long a frame drawn now takes to show (s).
 */
export function relogioDe(ctx) {
  if (relogios.has(ctx)) return relogios.get(ctx)
  let d = 0
  let n = 0
  let desde = 0
  let antes = 0
  let intervalo = 1 / 60
  function medir() {
    const p = performance.now()
    if (ctx.state !== "running" || !ctx.currentTime) {
      n = desde = 0
      return
    }
    desde ||= p
    if (p - desde < 150) return
    const s = ctx.getOutputTimestamp?.()
    let agora = s?.contextTime > 0 && s.performanceTime > 0 ? s.contextTime - s.performanceTime / 1000 : NaN
    const atraso = ctx.currentTime - p / 1000 - agora
    // a browser with no such stamp, or a broken one: what it says of its delay
    if (!(atraso > -0.03 && atraso < 0.8)) agora = ctx.currentTime - p / 1000 - (ctx.outputLatency || ctx.baseLatency || 0)
    if (n && Math.abs(agora - d) > 0.08) n = 0 // another output, or the sound choked: start over
    n++
    d += (agora - d) / Math.min(n, 60)
  }
  setInterval(medir, 20)
  const girar = (p) => {
    if (antes && p - antes < 60) intervalo += ((p - antes) / 1000 - intervalo) * 0.05
    antes = p
    requestAnimationFrame(girar)
  }
  requestAnimationFrame(girar)
  const r = {
    get pronto() {
      return n >= 5 && ctx.state === "running"
    },
    emCtx: (p = performance.now()) => p / 1000 + d,
    /** A frame drawn now is on the display about two frames later. */
    get quadro() {
      return Math.min(0.04, intervalo * 2)
    },
  }
  relogios.set(ctx, r)
  return r
}
