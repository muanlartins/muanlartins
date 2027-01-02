// His hands: keyboard and controller as one. ler() each frame gives { dx, pulo, pulou, arrancou, algo }; the presses are
// kept until someone reads them, so none is lost between two frames.
const PULA = ["Space", "ArrowUp", "KeyW", "KeyZ"]
const ARRANCA = ["KeyX", "ShiftLeft", "ShiftRight", "KeyK"]
export function criarControle() {
  const teclas = new Set()
  let pulou = false
  let arrancou = false
  let algo = false
  let clicou = false
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault()
    if (e.repeat) return
    teclas.add(e.code)
    algo = true
    if (PULA.includes(e.code)) pulou = true
    if (ARRANCA.includes(e.code)) arrancou = true
  })
  addEventListener("keyup", (e) => teclas.delete(e.code))
  addEventListener("blur", () => teclas.clear())
  addEventListener("pointerdown", () => (algo = clicou = true))
  let antes = { a: false, x: false }
  return function ler() {
    let dx = (teclas.has("ArrowRight") || teclas.has("KeyD") ? 1 : 0) - (teclas.has("ArrowLeft") || teclas.has("KeyA") ? 1 : 0)
    let a = false
    let x = false
    for (const g of navigator.getGamepads?.() ?? []) {
      if (!g?.connected) continue
      const ap = (i) => Boolean(g.buttons[i]?.pressed)
      const eixo = g.axes[0] ?? 0
      if (ap(15)) dx = 1
      else if (ap(14)) dx = -1
      else if (Math.abs(eixo) > 0.35) dx = Math.sign(eixo) // all or nothing, as on the keyboard
      a ||= ap(0)
      x ||= ap(1) || ap(2) || ap(5) || ap(7)
      if (ap(9)) algo = true
    }
    if (a && !antes.a) pulou = algo = true
    if (x && !antes.x) arrancou = algo = true
    antes = { a, x }
    const r = { dx, pulo: a || PULA.some((t) => teclas.has(t)), pulou, arrancou, algo, clicou }
    pulou = arrancou = algo = clicou = false
    return r
  }
}
