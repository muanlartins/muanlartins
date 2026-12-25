// The classroom's chalkboard (Luan, 2026-12-06: a scene to "dar aula" of any silly thing, an open board he draws on with
// the mouse): what's on it and how chalk looks, shared by the scene (aula.html, the board in the 3D room) and the
// Sala dock's Aula tab (sala-painel.html, where he draws), so the dock shows exactly what the live shows.
//
// The drawing is a list of strokes in board space (LARG × ALT pixels, integers), each drawn the same way from its own
// seed: a chalk line (`g`), the eraser (`a`) or a line of text (`x`) in a chalk handwriting font. Chalk isn't a vector
// line: the stroke's edge is roughened with small stamps on either side, and the board's grain (one fixed pattern
// in board space, so strokes over each other share it, as on a real board) is cut out of it. The eraser (`a`, the dock's
// Apagador until 2026-12-06, still drawn for boards from then) takes most of the chalk away and leaves a faint smudge.
// Since then the board is only cleared whole (Limpar): the scene's sponge scrubs it and its smudge dries away.
//
// Through the storage OBS's docks and sources share (as the Consultório dock's), the dock writes:
// - `aula:lousa`: { em, tracos, limpa } the finished drawing, on every stroke's end, undo and clear (`limpa`, when it
//   was last wiped: the scene wipes it with the sponge);
// - `aula:traco`: the stroke being drawn now, at most ~30 times a second while the button is down, `null` once done
//   (it's then the last of `aula:lousa`'s), so the live sees it drawn, not appear.
// A stroke: { i: id, t: "g" | "a" | "x", c: colour (CORES), w: size (ESPESSURAS), p: [x0, y0, x1, y1, …] } and, for
// text, `s` (the text; `p` is where its baseline starts).

export const LARG = 2048
export const ALT = 1024
// Which board: the whiteboard and its markers (Luan, 2026-12-18: "modernizar a sala de aula… um quadro de caneta"),
// or the chalkboard it was until then (`QUADRO = "giz"` brings it back whole: slate, chalk, dust).
export const QUADRO = "branco"
export const BRANCO = QUADRO === "branco"
// A stroke keeps its colour's place in the list, so a drawing from the chalkboard comes out in the markers' colours.
const CORES_GIZ = [
  ["Branco", "#f3f0e6"],
  ["Amarelo", "#ffe17d"],
  ["Rosa", "#ffa3c6"],
  ["Azul", "#a6d3ff"],
]
const CORES_CANETA = [
  ["Preto", "#1c2333"],
  ["Azul", "#1d4fd8"],
  ["Vermelho", "#d7322b"],
  ["Verde", "#178a4a"],
]
export const CORES = BRANCO ? CORES_CANETA : CORES_GIZ
// The chalk's width, the eraser's (× 3.4) and the text's size, per size picked.
export const ESPESSURAS = [8, 15, 28]
export const TEXTO = [64, 96, 150]
export const CHAVES = {
  lousa: "aula:lousa",
  traco: "aula:traco",
  perguntas: "aula:perguntas",
  chamada: "aula:chamada",
  sino: "aula:sino",
}
// More than this in the stored drawing and the dock asks to wipe the board first (localStorage has ~5 MB).
export const MAX_JSON = 900_000
export const FONTE = "Caveat"
export const FONTE_CSS = "https://cdn.jsdelivr.net/npm/@fontsource/caveat@5/700.css"
const FONTE_PESO = 700

/** Loads the handwriting font (once); text strokes drawn before it's in are drawn again when it comes. */
let fonteCarregada = null
export function carregarFonte() {
  if (fonteCarregada) return fonteCarregada
  const link = document.createElement("link")
  link.rel = "stylesheet"
  link.href = FONTE_CSS
  document.head.append(link)
  fonteCarregada = new Promise((ok) => {
    link.onload = () => document.fonts.load(`${FONTE_PESO} 80px ${FONTE}`).then(ok, ok)
    link.onerror = ok
    setTimeout(ok, 6000)
  })
  return fonteCarregada
}
export const fonte = (px) => `${FONTE_PESO} ${px}px ${FONTE}, "Comic Sans MS", cursive`

const tela = (w, h) => {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  return c
}

/** A seeded random (mulberry32), so a stroke is drawn the same in the dock, on the live and after a reload. */
export function sorteio(semente) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const sementeDe = (id) => {
  let h = 2166136261
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

// The board's grain: specks where chalk doesn't take, a few clustered, tiled over the board in board space.
let grao = null
function graoDaLousa() {
  if (grao) return grao
  const N = 384
  const c = tela(N, N)
  const g = c.getContext("2d")
  const img = g.createImageData(N, N)
  const r = sorteio(91)
  // A coarse field (soft blotches where chalk takes less) times fine specks.
  const M = 24
  const campo = Array.from({ length: M * M }, () => r())
  const em = (x, y) => {
    const fx = (x / N) * M, fy = (y / N) * M
    const x0 = Math.floor(fx), y0 = Math.floor(fy)
    const tx = fx - x0, ty = fy - y0
    const v = (i, j) => campo[((j % M) + M) % M * M + (((i % M) + M) % M)]
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * tx
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * tx
    return a + (b - a) * ty
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const s = r()
      const blot = em(x, y)
      // How much of the chalk this pixel takes away (0 keeps it all).
      let k = s < 0.2 + blot * 0.22 ? 0.55 + r() * 0.45 : s < 0.42 ? 0.18 : 0
      if (blot > 0.82) k = Math.max(k, 0.25)
      const i = (y * N + x) * 4
      img.data[i + 3] = Math.round(k * 255)
    }
  }
  g.putImageData(img, 0, 0)
  grao = c
  return c
}

/** The board itself: the whiteboard's glossy white, or the slate's deep green, darker at the edges. */
export function desenharArdosia(c) {
  const g = c.getContext("2d")
  const { width: w, height: h } = c
  if (BRANCO) {
    // Off-white, a touch cooler at the bottom, and the room's light as a soft diagonal sheen across it.
    const fundo = g.createLinearGradient(0, 0, 0, h)
    fundo.addColorStop(0, "#fbfcfd")
    fundo.addColorStop(1, "#eef1f5")
    g.fillStyle = fundo
    g.fillRect(0, 0, w, h)
    g.save()
    g.translate(w * 0.62, h * 0.5)
    g.rotate(-0.5)
    const brilho = g.createLinearGradient(-w * 0.12, 0, w * 0.12, 0)
    brilho.addColorStop(0, "rgba(255,255,255,0)")
    brilho.addColorStop(0.5, "rgba(255,255,255,0.9)")
    brilho.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = brilho
    g.fillRect(-w * 0.12, -h, w * 0.24, h * 2)
    g.fillStyle = "rgba(205,213,224,0.35)"
    g.fillRect(-w * 0.2, -h, w * 0.02, h * 2)
    g.restore()
    return
  }
  g.fillStyle = "#1e3b30"
  g.fillRect(0, 0, w, h)
  const v = g.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.62)
  v.addColorStop(0, "rgba(40,80,62,0.55)")
  v.addColorStop(1, "rgba(8,22,16,0.55)")
  g.fillStyle = v
  g.fillRect(0, 0, w, h)
  // Clean: no old wipes or scratches painted in (Luan, 2026-12-06, of the pale arcs: "essa coisa esquisita").
}

/** The path through a stroke's points: straight to the first midpoint, then curves through the midpoints. */
function caminho(g, p, ox, oy) {
  g.beginPath()
  const n = p.length / 2
  if (n === 1) {
    g.moveTo(p[0] - ox, p[1] - oy)
    g.lineTo(p[0] - ox + 0.1, p[1] - oy)
    return
  }
  g.moveTo(p[0] - ox, p[1] - oy)
  for (let i = 1; i < n - 1; i++) {
    const mx = (p[i * 2] + p[i * 2 + 2]) / 2, my = (p[i * 2 + 1] + p[i * 2 + 3]) / 2
    g.quadraticCurveTo(p[i * 2] - ox, p[i * 2 + 1] - oy, mx - ox, my - oy)
  }
  g.lineTo(p[n * 2 - 2] - ox, p[n * 2 - 1] - oy)
}

// A scratch canvas for one stroke, grown as needed.
let rascunho = null
function folha(w, h) {
  if (!rascunho || rascunho.width < w || rascunho.height < h) rascunho = tela(Math.max(w, rascunho?.width ?? 0), Math.max(h, rascunho?.height ?? 0))
  const g = rascunho.getContext("2d")
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalCompositeOperation = "source-over"
  g.globalAlpha = 1
  g.clearRect(0, 0, w, h)
  return g
}

function limites(p, m) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (let i = 0; i < p.length; i += 2) {
    x0 = Math.min(x0, p[i])
    x1 = Math.max(x1, p[i])
    y0 = Math.min(y0, p[i + 1])
    y1 = Math.max(y1, p[i + 1])
  }
  x0 = Math.floor(Math.max(0, x0 - m))
  y0 = Math.floor(Math.max(0, y0 - m))
  x1 = Math.ceil(Math.min(LARG, x1 + m))
  y1 = Math.ceil(Math.min(ALT, y1 + m))
  return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)]
}

/** Where a text stroke ends (for the chalk stick on the live). */
export function fimDoTexto(t) {
  const g = folha(4, 4)
  g.font = fonte(TEXTO[t.w] ?? TEXTO[1])
  return [t.p[0] + g.measureText(t.s || "").width, t.p[1] - (TEXTO[t.w] ?? TEXTO[1]) * 0.3]
}

/** Draws one stroke onto a board's chalk layer `g` (a context the board's size, in board space scaled by `k`). */
export function desenharTraco(g, t, k = 1) {
  if (!t?.p?.length) return
  const r = sorteio(sementeDe(t.i))
  const cor = CORES[t.c]?.[1] ?? CORES[0][1]
  g.save()
  g.setTransform(k, 0, 0, k, 0, 0)
  if (t.t === "a") {
    const w = (ESPESSURAS[t.w] ?? ESPESSURAS[1]) * 3.4
    g.lineCap = g.lineJoin = "round"
    g.globalCompositeOperation = "destination-out"
    g.globalAlpha = 0.45
    g.lineWidth = w * 1.25
    caminho(g, t.p, 0, 0)
    g.stroke()
    g.globalAlpha = 0.9
    g.lineWidth = w
    g.stroke()
    // The smudge a sponge leaves: a faint pale veil, streaked (a marker's: a grey ghost).
    g.globalCompositeOperation = "source-over"
    g.globalAlpha = 1
    if (BRANCO) {
      g.strokeStyle = "rgba(120,130,150,0.035)"
      g.lineWidth = w * 1.1
      g.stroke()
      g.restore()
      return
    }
    g.strokeStyle = "rgba(225,235,228,0.045)"
    g.lineWidth = w * 1.1
    g.stroke()
    g.strokeStyle = "rgba(225,235,228,0.03)"
    g.lineWidth = w * 0.35
    g.setLineDash([w * 0.6, w * 0.4])
    g.stroke()
    g.restore()
    return
  }
  if (BRANCO) {
    desenharCaneta(g, t, cor)
    g.restore()
    return
  }
  let x, y, w, h, s
  if (t.t === "x") {
    if (!t.s) {
      g.restore()
      return
    }
    const px = TEXTO[t.w] ?? TEXTO[1]
    const m = folha(4, 4)
    m.font = fonte(px)
    const larg = m.measureText(t.s).width
    ;[x, y, w, h] = [Math.floor(t.p[0] - px * 0.3), Math.floor(t.p[1] - px * 1.05), Math.ceil(larg + px * 0.7), Math.ceil(px * 1.5)]
    s = folha(w, h)
    s.font = fonte(px)
    s.fillStyle = cor
    s.textBaseline = "alphabetic"
    // Written twice, a hair apart: chalk's letters are never one clean fill.
    s.globalAlpha = 0.55
    s.fillText(t.s, t.p[0] - x + px * 0.012, t.p[1] - y + px * 0.01)
    s.globalAlpha = 1
    s.fillText(t.s, t.p[0] - x, t.p[1] - y)
  } else {
    const lw = ESPESSURAS[t.w] ?? ESPESSURAS[1]
    ;[x, y, w, h] = limites(t.p, lw * 1.6)
    s = folha(w, h)
    s.strokeStyle = s.fillStyle = cor
    s.lineCap = s.lineJoin = "round"
    s.lineWidth = lw * 0.82
    caminho(s, t.p, x, y)
    s.stroke()
    // The broken edge: small stamps either side along the line, more where it's drawn fast.
    const p = t.p
    for (let i = 0; i < p.length / 2 - 1; i++) {
      const ax = p[i * 2], ay = p[i * 2 + 1], bx = p[i * 2 + 2], by = p[i * 2 + 3]
      const len = Math.hypot(bx - ax, by - ay)
      const nx = len ? -(by - ay) / len : 0, ny = len ? (bx - ax) / len : 1
      const passos = Math.max(1, Math.ceil(len / (lw * 0.3)))
      for (let j = 0; j < passos; j++) {
        const f = j / passos
        const lado = r() < 0.5 ? -1 : 1
        const d = lw * (0.28 + r() * 0.2) * lado
        const rr = lw * (0.08 + r() * 0.16)
        s.globalAlpha = 0.5 + r() * 0.5
        s.beginPath()
        s.arc(ax + (bx - ax) * f + nx * d - x, ay + (by - ay) * f + ny * d - y, rr, 0, Math.PI * 2)
        s.fill()
      }
    }
    s.globalAlpha = 1
  }
  // The board's grain cut out of it, in board space.
  const pad = s.createPattern(graoDaLousa(), "repeat")
  pad.setTransform(new DOMMatrix().translate(-x, -y))
  s.globalCompositeOperation = "destination-out"
  s.fillStyle = pad
  s.fillRect(0, 0, w, h)
  // And a second, sparser pass shifted, so the grain isn't one pattern repeated.
  const pad2 = s.createPattern(graoDaLousa(), "repeat")
  pad2.setTransform(new DOMMatrix().translate(-x + 173, -y + 97).scale(1.7))
  s.globalAlpha = 0.35
  s.fillStyle = pad2
  s.fillRect(0, 0, w, h)
  g.globalAlpha = 0.93
  g.drawImage(rascunho, 0, 0, w, h, x, y, w, h)
  g.restore()
}

/** A marker's stroke: solid ink, a little thinner where it ran fast, a darker drop where it starts and ends. */
function desenharCaneta(g, t, cor) {
  g.lineCap = g.lineJoin = "round"
  g.fillStyle = g.strokeStyle = cor
  if (t.t === "x") {
    if (!t.s) return
    g.font = fonte(TEXTO[t.w] ?? TEXTO[1])
    g.textBaseline = "alphabetic"
    g.globalAlpha = 0.96
    g.fillText(t.s, t.p[0], t.p[1])
    return
  }
  const lw = (ESPESSURAS[t.w] ?? ESPESSURAS[1]) * 0.78
  g.globalAlpha = 0.94
  g.lineWidth = lw
  caminho(g, t.p, 0, 0)
  g.stroke()
  // the ink pooled where the tip rested
  g.globalAlpha = 0.35
  const n = t.p.length
  for (const [x, y] of [[t.p[0], t.p[1]], [t.p[n - 2], t.p[n - 1]]]) {
    g.beginPath()
    g.arc(x, y, lw * 0.52, 0, Math.PI * 2)
    g.fill()
  }
}

/**
 * A board: the slate, the chalk layer and the picture of both with the stroke being drawn (`saida`), at `escala` of
 * board space (the dock's is smaller). `refazer(lista)` draws a whole drawing again; `somar(traco)` adds one;
 * `compor(atual, sobre)` makes the picture with the stroke in progress over it, then `sobre(g)` drawing on it (the
 * Aula's detention lines, which are never part of the drawing).
 */
// How much the sponge's smudge shows over the slate.
const MANCHA = 0.075
export function criarLousa(escala = 1) {
  const w = Math.round(LARG * escala), h = Math.round(ALT * escala)
  const ardosia = tela(w, h)
  desenharArdosia(ardosia)
  const giz = tela(w, h)
  const gGiz = giz.getContext("2d")
  const vivo = tela(w, h)
  const gVivo = vivo.getContext("2d")
  const saida = tela(w, h)
  const gSaida = saida.getContext("2d")
  // The sponge's smudge on its own layer, so it can dry away (`secar`).
  const mancha = tela(w, h)
  const gMancha = mancha.getContext("2d")
  let manchaAlfa = 1
  let tracos = []
  function refazer(lista) {
    tracos = [...lista]
    gGiz.setTransform(1, 0, 0, 1, 0, 0)
    gGiz.clearRect(0, 0, w, h)
    for (const t of tracos) desenharTraco(gGiz, t, escala)
  }
  function somar(t) {
    tracos.push(t)
    desenharTraco(gGiz, t, escala)
  }
  /** Brings the board to `lista`: only the new strokes when it's what's there plus more, else all again. */
  function seguir(lista) {
    const mesmo = lista.length >= tracos.length && tracos.every((t, i) => t.i === lista[i].i)
    if (!mesmo) return refazer(lista)
    for (const t of lista.slice(tracos.length)) somar(t)
  }
  function compor(atual, sobre = null) {
    gSaida.globalCompositeOperation = "source-over"
    gSaida.globalAlpha = 1
    gSaida.drawImage(ardosia, 0, 0)
    if (manchaAlfa > 0) {
      gSaida.globalAlpha = manchaAlfa * MANCHA
      gSaida.drawImage(mancha, 0, 0)
      gSaida.globalAlpha = 1
    }
    if (atual?.p?.length) {
      // The stroke in progress over a copy of the chalk (the eraser's takes chalk away).
      gVivo.globalCompositeOperation = "copy"
      gVivo.drawImage(giz, 0, 0)
      gVivo.globalCompositeOperation = "source-over"
      desenharTraco(gVivo, atual, escala)
      gSaida.drawImage(vivo, 0, 0)
    } else gSaida.drawImage(giz, 0, 0)
    sobre?.(gSaida)
  }
  // The same picture as two layers, for the Aula's projector (2026-12-18), which shows its picture between them: the
  // board (`fundo`: the white or the slate, with the smudge) and what's written on it (`tinta`, see-through elsewhere).
  let fundo = null, gFundo = null, tinta = null, gTinta = null
  function camadas() {
    if (!fundo) {
      fundo = tela(w, h)
      gFundo = fundo.getContext("2d")
      tinta = tela(w, h)
      gTinta = tinta.getContext("2d")
    }
    return { fundo, tinta }
  }
  function comporCamadas(atual, sobre = null) {
    camadas()
    gFundo.globalAlpha = 1
    gFundo.drawImage(ardosia, 0, 0)
    if (manchaAlfa > 0) {
      gFundo.globalAlpha = manchaAlfa * MANCHA
      gFundo.drawImage(mancha, 0, 0)
      gFundo.globalAlpha = 1
    }
    gTinta.globalCompositeOperation = "copy"
    if (atual?.p?.length) {
      gVivo.globalCompositeOperation = "copy"
      gVivo.drawImage(giz, 0, 0)
      gVivo.globalCompositeOperation = "source-over"
      desenharTraco(gVivo, atual, escala)
      gTinta.drawImage(vivo, 0, 0)
    } else gTinta.drawImage(giz, 0, 0)
    gTinta.globalCompositeOperation = "source-over"
    sobre?.(gTinta)
  }
  /** The scene's sponge along a path: it takes all the chalk under it (`largura` wide) and leaves a pale smudge, on
   * its own layer; the list stays as it is. */
  function esfregar(p, largura) {
    gGiz.save()
    gGiz.setTransform(escala, 0, 0, escala, 0, 0)
    gGiz.globalCompositeOperation = "destination-out"
    gGiz.lineCap = gGiz.lineJoin = "round"
    gGiz.lineWidth = largura
    caminho(gGiz, p, 0, 0)
    gGiz.stroke()
    gGiz.restore()
    // The smudge is drawn solid and shown faint (MANCHA): the path comes in pieces, and translucent pieces would pile
    // up into rings where they overlap. Its streaks are thin grooves taken out of it.
    gMancha.save()
    gMancha.setTransform(escala, 0, 0, escala, 0, 0)
    gMancha.lineCap = gMancha.lineJoin = "round"
    caminho(gMancha, p, 0, 0)
    gMancha.strokeStyle = BRANCO ? "#8f9bb0" : "#e1ebe4"
    gMancha.lineWidth = largura * 0.92
    gMancha.stroke()
    gMancha.globalCompositeOperation = "destination-out"
    gMancha.strokeStyle = "rgba(0,0,0,0.35)"
    gMancha.lineWidth = Math.max(1, largura * 0.025)
    for (const d of [-0.3, -0.12, 0.05, 0.22, 0.36]) {
      caminho(gMancha, p, 0, d * largura)
      gMancha.stroke()
    }
    gMancha.restore()
  }
  /** How much of the smudge is still wet (1) or dried away (0). */
  const secar = (a) => (manchaAlfa = Math.max(0, Math.min(1, a)))
  /** Forgets the list but keeps the chalk as it is (the sponge then takes it); strokes after go over it. */
  const zerarLista = () => (tracos = [])
  /** The board as new: no chalk, no smudge, nothing on the list. */
  function zerar() {
    refazer([])
    gMancha.setTransform(1, 0, 0, 1, 0, 0)
    gMancha.clearRect(0, 0, w, h)
    manchaAlfa = 1
  }
  return { saida, ardosia, giz, camadas, refazer, somar, seguir, compor, comporCamadas, esfregar, secar, zerar, zerarLista, tracos: () => tracos, escala }
}

/** The stored drawing (`aula:lousa`), or an empty one. */
export function lerLousa() {
  try {
    const l = JSON.parse(localStorage.getItem(CHAVES.lousa) || "null")
    if (l && Array.isArray(l.tracos)) return { em: l.em ?? 0, tracos: l.tracos, limpa: l.limpa ?? 0 }
  } catch {
    // A broken entry: a clean board.
  }
  return { em: 0, tracos: [], limpa: 0 }
}
export function lerJson(chave) {
  try {
    return JSON.parse(localStorage.getItem(chave) || "null")
  } catch {
    return null
  }
}
