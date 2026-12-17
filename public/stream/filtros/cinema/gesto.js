// The Absolute Cinema's gesture (Luan, 2026-12-08: "ativando quando as duas mãos são levantadas e distantes, tipo o
// absolute cinema"): Scorsese's pose in the meme, both hands open and raised to about his head's height, fingers up,
// far apart on either side of it, held still for a moment. Only the hand tracker's points are read (the camera's
// image, 0..1, y down), so the page can watch for it with no other tracker running.
//
// What keeps a goal's celebration out: the hands have to be open and upright (fists and arms flung up aren't), both in
// the frame below its top edge, about level with each other, and still for SEGURA ms (a celebration moves); then it
// waits PAUSA ms and for the pose to be let go before it can fire again. Pure, so node can test it (scripts/cinema-gesto.test.mjs).

// How long the pose has to be held (ms), and how still (each hand's knuckles may move this much of the hand's size).
export const SEGURA = 380
const PARADO = 0.9
// Apart: the knuckles' gap across the image, at least this much of its width and this many hands' sizes.
const LONGE = 0.3
const LONGE_MAOS = 3.2
// Raised: the knuckles above this height (0 the top, 1 the bottom) and below this one (the hands in the frame).
// Loose on purpose: his face sits low in the camera's picture (~0.7 down, OBS crops above it), so his hands raised
// beside it were at 0.66–0.73 when he tried it (2026-12-08); upright, open, level and still do the rest.
const ALTURA = 0.85
const TOPO = 0.04
// Level: the two hands' heights apart by at most this many hands' sizes.
const NIVEL = 1.6
// Upright: from the wrist to the middle knuckle, at most this far from straight up (rad).
const EM_PE = 0.65
// After it fires, it can't again for this long (ms: the moment's 5 s and a little), nor before the pose was let go
// for SOLTA ms (holding it on never fires twice). 12 s until 2026-12-08, when half his tries in a row fell in it
// unseen and read as the gesture failing.
export const PAUSA = 5500
export const SOLTA = 250

/** One hand's points (21, x and y 0..1 of the image) as seen in an image `va` wide per tall: open, upright, where. */
export function mao(h, va) {
  const d = (p, o) => Math.hypot((p.x - o.x) * va, p.y - o.y)
  const s = Math.max(d(h[0], h[9]), d(h[5], h[17]) * 1.25)
  if (!(s > 0)) return null
  // Four fingers out: each tip far from the wrist, as handShape reads them.
  const abertos = [8, 12, 16, 20].filter((t) => d(h[t], h[0]) / s > 1.6).length
  const k = [5, 9, 13, 17].reduce((a, i) => ({ x: a.x + h[i].x / 4, y: a.y + h[i].y / 4 }), { x: 0, y: 0 })
  const ang = Math.atan2((h[9].x - h[0].x) * va, h[0].y - h[9].y)
  return { s, k, aberta: abertos >= 3, emPe: Math.abs(ang) < EM_PE }
}

/** Both hands in the pose this answer (no time in it): the two, left first, or null with why not. */
export function pose(maos, va) {
  if (!maos || maos.length < 2) return { ok: false, porque: "menos de duas mãos" }
  const ms = maos.map((h) => mao(h, va)).filter(Boolean)
  if (ms.length < 2) return { ok: false, porque: "mãos sem forma" }
  // The two furthest apart, if the tracker saw more.
  let par = [ms[0], ms[1]]
  for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) if (Math.abs(ms[i].k.x - ms[j].k.x) > Math.abs(par[0].k.x - par[1].k.x)) par = [ms[i], ms[j]]
  const [a, b] = par.sort((p, q) => p.k.x - q.k.x)
  const s = (a.s + b.s) / 2
  if (!a.aberta || !b.aberta) return { ok: false, porque: "mão fechada" }
  if (!a.emPe || !b.emPe) return { ok: false, porque: "dedos não apontam pra cima" }
  if (a.k.y > ALTURA || b.k.y > ALTURA) return { ok: false, porque: "mãos baixas" }
  if (a.k.y < TOPO || b.k.y < TOPO) return { ok: false, porque: "mãos no alto da imagem" }
  if (Math.abs(a.k.y - b.k.y) > NIVEL * s) return { ok: false, porque: "mãos desniveladas" }
  const gap = (b.k.x - a.k.x) * va
  if (gap < LONGE * va || gap < LONGE_MAOS * s) return { ok: false, porque: "mãos perto" }
  return { ok: true, a, b, s }
}

/**
 * The watcher: give it each hand answer (`ver(maos, va, t)`, t in ms); it answers true once, the moment the pose has
 * been held still for SEGURA ms, then nothing for PAUSA ms. `porque` says what's missing (for ?debug's line).
 */
export function vigia() {
  let desde = null // when the pose was first seen, with where each hand was then
  let disparou = -Infinity
  // Let go since it fired: when the pose was first missing (null while it's held), and whether that lasted SOLTA.
  let soltouEm = -Infinity
  let armada = true
  const v = {
    porque: "",
    ver(maos, va, t) {
      const p = pose(maos, va)
      if (!p.ok) {
        desde = null
        if (soltouEm === null) soltouEm = t
        if (t - soltouEm >= SOLTA) armada = true
        v.porque = p.porque
        return false
      }
      if (!armada) soltouEm = null
      if (t - disparou < PAUSA) {
        v.porque = "esperando o efeito acabar"
        desde = null
        return false
      }
      if (!armada) {
        v.porque = "baixe as mãos e faça de novo"
        desde = null
        return false
      }
      // Still: neither hand moved more than PARADO hands' sizes since the pose began.
      if (desde) {
        const mexeu = Math.max(Math.hypot((p.a.k.x - desde.a.x) * va, p.a.k.y - desde.a.y), Math.hypot((p.b.k.x - desde.b.x) * va, p.b.k.y - desde.b.y))
        if (mexeu > PARADO * p.s) desde = null
      }
      if (!desde) desde = { t, a: { ...p.a.k }, b: { ...p.b.k } }
      if (t - desde.t < SEGURA) {
        v.porque = `segurando ${Math.round(t - desde.t)} ms`
        return false
      }
      desde = null
      disparou = t
      armada = false
      soltouEm = null
      v.porque = "disparou"
      return true
    },
    // A moment fired another way (a key, the dock): the pause counts from it too.
    disparado(t) {
      disparou = t
    },
  }
  return v
}
