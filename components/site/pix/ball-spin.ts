/**
 * The crowd tree's balls turning on their strings: each one is the minigames' ball drawn flat as bolinha.js's `disco`
 * draws it (the half facing you, lit from the top left in the fan's two toon steps, a glint), but with its map turned
 * by an angle, so it can spin round and come back to its face. One loop for every ball on the page: a ball is
 * redrawn only while it turns (now and then by itself, once more when the pointer finds it), and nothing turns while
 * the tree is off screen or for whoever asks for less motion.
 */

interface Geometry {
  /** The pixels inside the circle, as offsets into the ball's picture. */
  at: Int32Array
  /** Each one's longitude on the map (0 to 1, the face at 0.25 as three's sphere has it) and its row. */
  u: Float32Array
  row: Int32Array
  /** Its light: the toon step and the rim, what the glint adds, and how much of it is covered at the edge. */
  shade: Float32Array
  glint: Float32Array
  alpha: Uint8Array
}

const geometries = new Map<string, Geometry>()

/** Where each pixel of a ball `px` across falls on a map `w` × `h`, worked out once per size. */
function geometry(px: number, w: number, h: number): Geometry {
  const key = `${px}|${w}|${h}`
  const known = geometries.get(key)
  if (known) return known
  const at: number[] = []
  const u: number[] = []
  const row: number[] = []
  const shade: number[] = []
  const glint: number[] = []
  const alpha: number[] = []
  const [lx, ly, lz] = [-0.45, -0.6, 0.66]
  for (let j = 0; j < px; j++)
    for (let i = 0; i < px; i++) {
      const nx = ((i + 0.5) / px) * 2 - 1
      const ny = ((j + 0.5) / px) * 2 - 1
      const r2 = nx * nx + ny * ny
      if (r2 > 1) continue
      const nz = Math.sqrt(1 - r2)
      const theta = Math.acos(Math.max(-1, Math.min(1, -ny)))
      let lon = Math.atan2(nz, -nx) / (Math.PI * 2)
      if (lon < 0) lon += 1
      const luz = nx * lx + ny * ly + nz * lz
      const passo = luz > 0.12 ? 1 : luz > 0.02 ? 0.86 + (luz - 0.02) * 1.4 : 0.86
      const borda = 1 - Math.max(0, r2 - 0.82) * 0.6
      const fora = Math.sqrt(r2) * px * 0.5 - (px * 0.5 - 1)
      at.push((j * px + i) * 4)
      u.push(lon)
      row.push(Math.min(h - 1, Math.floor((theta / Math.PI) * h)) * w)
      shade.push(passo * borda)
      glint.push(luz > 0.93 ? (luz - 0.93) * 4 * 255 : 0)
      alpha.push(fora > 0 ? Math.round(255 * (1 - fora)) : 255)
    }
  const g = { at: Int32Array.from(at), u: Float32Array.from(u), row: Int32Array.from(row), shade: Float32Array.from(shade), glint: Float32Array.from(glint), alpha: Uint8Array.from(alpha) }
  if (geometries.size > 8) geometries.clear()
  geometries.set(key, g)
  return g
}

interface Ball {
  ctx: CanvasRenderingContext2D
  image: ImageData
  map: Uint8ClampedArray
  w: number
  g: Geometry
  /** The turn under way: when it started, how long it takes and which way; null when it's facing you. */
  turn: { start: number; length: number; dir: 1 | -1 } | null
  /** When it turns by itself next. */
  next: number
}

/** Draws a ball turned by `turn` (a whole turn is 1). */
function draw(b: Ball, turn: number) {
  const { g, map, w, image } = b
  const d = image.data
  const shift = ((turn % 1) + 1) % 1
  for (let k = 0; k < g.at.length; k++) {
    let lon = g.u[k] + shift
    if (lon >= 1) lon -= 1
    const s = (g.row[k] + Math.min(w - 1, Math.floor(lon * w))) * 4
    const o = g.at[k]
    const shade = g.shade[k]
    const glint = g.glint[k]
    d[o] = Math.min(255, map[s] * shade + glint)
    d[o + 1] = Math.min(255, map[s + 1] * shade + glint)
    d[o + 2] = Math.min(255, map[s + 2] * shade + glint)
    d[o + 3] = g.alpha[k]
  }
  b.ctx.putImageData(image, 0, 0)
}

const balls = new Set<Ball>()
let frame = 0
let onScreen = false
const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
/** Every so often, one turn: between 7 and 19 s apart, so the tree is never all turning at once. */
const later = (now: number) => now + 7000 + Math.random() * 12000
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)

function tick(now: number) {
  frame = 0
  if (!onScreen || still()) return
  for (const b of balls) {
    if (!b.turn && now >= b.next) b.turn = { start: now, length: 1600 + Math.random() * 900, dir: Math.random() < 0.5 ? 1 : -1 }
    if (!b.turn) continue
    const t = (now - b.turn.start) / b.turn.length
    if (t >= 1) {
      draw(b, 0)
      b.turn = null
      b.next = later(now)
    } else draw(b, ease(t) * b.turn.dir)
  }
  frame = requestAnimationFrame(tick)
}

function run() {
  if (!frame && onScreen && balls.size && !still()) frame = requestAnimationFrame(tick)
}

/** Whether the tree is on screen: the balls turn only then. */
export function setTreeOnScreen(visible: boolean) {
  onScreen = visible
  if (!visible && frame) {
    cancelAnimationFrame(frame)
    frame = 0
  }
  run()
}

/**
 * Puts a ball's picture on `canvas` (`px` across) from its baked map, facing you, and keeps it turning now and then.
 * Returns what makes it turn once more (the pointer on it) and what takes it off the loop.
 */
export function spinBall(canvas: HTMLCanvasElement, map: HTMLCanvasElement, px: number): { spin: () => void; stop: () => void } {
  canvas.width = canvas.height = px
  const ctx = canvas.getContext("2d")
  const source = map.getContext("2d")
  if (!ctx || !source) return { spin: () => {}, stop: () => {} }
  const b: Ball = {
    ctx,
    image: ctx.createImageData(px, px),
    map: source.getImageData(0, 0, map.width, map.height).data,
    w: map.width,
    g: geometry(px, map.width, map.height),
    turn: null,
    next: later(performance.now()),
  }
  draw(b, 0)
  balls.add(b)
  run()
  return {
    spin: () => {
      if (b.turn || still()) return
      b.turn = { start: performance.now(), length: 1100, dir: 1 }
      run()
    },
    stop: () => balls.delete(b),
  }
}
