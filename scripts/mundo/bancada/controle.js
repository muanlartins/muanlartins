// Walking and looking: keys, mouse, one finger or two. It only says where one wants to go and from where one looks.
//   WASD or arrows walk, Shift runs, Space jumps, E does what's near; the mouse's drag or the right stick's side of a phone
//   turns the picture, the wheel comes closer, and a click on the floor walks there.
/** On a touch screen, the whole of it and lying down; asked from a tap, and wherever it can't be, nothing changes. */
export async function deitar() {
  if (!matchMedia("(pointer: coarse)").matches || document.fullscreenElement) return
  try { await document.documentElement.requestFullscreen({ navigationUI: "hide" }); await screen.orientation.lock("landscape") } catch { /* an iPhone, or a tablet that stays as it is */ }
}
export function criarControle(tela, { livre, aoTocar, aoFazer, aoPular, agarrar, arrastar, soltar }) {
  const teclas = new Set(), c = { giro: 0, queda: 0.16, longe: 5.4, mexeu: -99, correr: false, x: 0, y: 0, parado: true }
  let agora = 0
  const nome = { KeyW: "w", ArrowUp: "w", KeyS: "s", ArrowDown: "s", KeyA: "a", ArrowLeft: "a", KeyD: "d", ArrowRight: "d", ShiftLeft: "corre", ShiftRight: "corre" }
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !livre()) return
    if (nome[e.code]) { teclas.add(nome[e.code]); e.preventDefault() }
    if (e.code === "Space" && document.activeElement?.tagName !== "BUTTON") { e.preventDefault(); if (!e.repeat) aoPular() }
    if (e.code === "KeyE" && !e.repeat) aoFazer()
  })
  addEventListener("keyup", (e) => teclas.delete(nome[e.code]))
  addEventListener("blur", () => teclas.clear())

  // the stick appears where the thumb lands, on the left of a touch screen
  const alavanca = document.createElement("div"); alavanca.className = "alavanca"; alavanca.innerHTML = "<i></i>"; alavanca.hidden = true; document.body.append(alavanca)
  const salto = document.createElement("button"); salto.className = "salto"; salto.hidden = true; salto.setAttribute("aria-label", "Pular"); salto.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 13 7-7 7 7M5 20l7-7 7 7"/></svg>'; document.body.append(salto)
  salto.addEventListener("pointerdown", (e) => { e.preventDefault(); if (livre()) aoPular() })
  const dedos = new Map(); let pinca = 0
  tela.addEventListener("pointerdown", (e) => {
    if (!livre()) return
    tela.setPointerCapture(e.pointerId)
    if (!dedos.size && agarrar?.(e.clientX, e.clientY)) { dedos.set(e.pointerId, { pega: true }); return }
    const anda = e.pointerType === "touch" && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.35 && ![...dedos.values()].some((d) => d.anda)
    dedos.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), foi: 0, anda })
  })
  tela.addEventListener("pointermove", (e) => {
    const d = dedos.get(e.pointerId); if (!d) return
    if (d.pega) return arrastar(e.clientX, e.clientY)
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    d.x = e.clientX; d.y = e.clientY; d.foi += Math.abs(dx) + Math.abs(dy)
    if (d.anda) {
      const X = d.x - d.x0, Y = d.y - d.y0, L = Math.hypot(X, Y), k = Math.min(1, L / 52)
      if (L > 8) { alavanca.hidden = false; alavanca.style.transform = `translate(${d.x0}px, ${d.y0}px)`; alavanca.firstChild.style.transform = `translate(${(X / L) * k * 42}px, ${(Y / L) * k * 42}px)`; c.x = (X / L) * k; c.y = (-Y / L) * k }
      return
    }
    const outros = [...dedos.values()].filter((o) => !o.anda && !o.pega)
    if (outros.length === 2) { const q = Math.hypot(outros[0].x - outros[1].x, outros[0].y - outros[1].y); if (pinca) c.longe = Math.max(2.2, Math.min(12, c.longe * (pinca / q))); pinca = q; return }
    if (d.foi < 5) return
    c.giro -= dx * 0.0052; c.queda = Math.max(-0.35, Math.min(1.25, c.queda + dy * 0.0042)); c.mexeu = agora
  })
  const solta = (e) => {
    const d = dedos.get(e.pointerId); if (!d) return
    dedos.delete(e.pointerId); pinca = 0
    if (d.pega) return soltar()
    if (d.anda) { alavanca.hidden = true; c.x = c.y = 0 }
    if (e.type === "pointerup" && d.foi < 8 && performance.now() - d.t < 350 && e.button === 0) aoTocar(e.clientX, e.clientY)
  }
  tela.addEventListener("pointerup", solta); tela.addEventListener("pointercancel", solta)
  tela.addEventListener("wheel", (e) => { if (!livre()) return; e.preventDefault(); c.longe = Math.max(2.2, Math.min(12, c.longe * Math.exp(e.deltaY * 0.0011))) }, { passive: false })
  tela.addEventListener("contextmenu", (e) => e.preventDefault())

  return Object.assign(c, {
    /** Where one wants to go now, in the picture's own right and forward: [right, forward], up to 1. */
    quer(dt) {
      agora += dt; salto.hidden = !livre()
      if (!livre()) { teclas.clear(); return [0, 0] }
      let x = (teclas.has("d") ? 1 : 0) - (teclas.has("a") ? 1 : 0), y = (teclas.has("w") ? 1 : 0) - (teclas.has("s") ? 1 : 0)
      const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L }
      if (!L) { x = c.x; y = c.y }
      c.correr = teclas.has("corre") || Math.hypot(c.x, c.y) > 0.97
      return [x, y]
    },
    get quieto() { return agora - c.mexeu },
  })
}
