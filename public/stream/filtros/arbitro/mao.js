// The card called with his hand (Luan, 2026-12-29: "preciso de alguma maneira de interagir com os cartões"): a hand
// raised as a referee raises it, the knuckles over his forehead and out to a side of his head, closed as if it held one,
// still for a moment. Over the forehead because he talks with his hands: beside his face, 72 s of him talking (the
// 2026-12-29 live) drew six cards nobody called. The picture's right is the red, the left the
// yellow (the picture's sides, so it holds with the webcam mirrored or not). It must be one
// hand (both up is a stretch or a complaint) and nearly still while it waits, and an open palm does nothing.

const PARADA = 450 // ms the hand holds before the card comes
const MOSTRA = 800 // ms more, card up, before it counts: down before that takes it back
const SOME = 450 // ms without the hand before the card goes (the tracker blinks)
const FOLGA = 0.09 // how far it may drift while it waits, in picture heights
const DESCANSO = 1500 // ms with the hands down before another

/** Where a card sits in the hand `h` (its 21 points): { x, y } its middle (0..1, y up), `cima` its up, `meia` half its height. */
export function cartaoNaMao(m, h) {
  const asp = m.W / m.H
  const p = (i) => {
    const [x, y] = m.toScreen(h[i].x, h[i].y)
    return [x * asp, y]
  }
  const pulso = p(0), base = p(9), polegar = p(4), indicador = p(8), n5 = p(5), n17 = p(17)
  const palma = Math.max(Math.hypot(base[0] - pulso[0], base[1] - pulso[1]), Math.hypot(n5[0] - n17[0], n5[1] - n17[1]) * 1.25, 0.03)
  // up is the hand's own way, straightened towards the picture's: a referee holds it upright
  let cx = (base[0] - pulso[0]) / palma, cy = (base[1] - pulso[1]) / palma + 1.1
  const c = Math.hypot(cx, cy) || 1
  cx /= c
  cy /= c
  const meia = palma * 0.92
  const px = (polegar[0] + indicador[0]) / 2, py = (polegar[1] + indicador[1]) / 2
  return { x: (px + cx * meia * 0.72) / asp, y: py + cy * meia * 0.72, cima: [cx, cy], meia }
}

export function criarMao(m) {
  let ancora = null
  let cor = null, desde = 0, visto = 0, valeu = false, livre = 0
  /** The raised hand that could hold a card, or null. */
  function erguida() {
    const f = m.faceBox()
    if (!m.faceLm) return null
    const asp = m.W / m.H
    if (m.lastHands.filter((h) => m.toScreen(h[9].x, h[9].y)[1] > f.c.y).length > 1) return null
    for (const h of m.lastHands) {
      const s = m.handShape(h, null, m.video.videoWidth / (m.video.videoHeight || 1) || asp)
      const [x, y] = m.toScreen(s.k.x, s.k.y)
      // once up it may sag a little
      const lado = ((x - f.c.x) * asp) / Math.max(f.w * asp, 0.05)
      if (s.open || y < f.c.y + f.h * (cor ? 0.3 : 0.5) || Math.abs(lado) < 0.95) continue
      return { h, x: x * asp, y, cor: lado > 0 ? "vermelho" : "amarelo" }
    }
    return null
  }
  return {
    /** Each frame: { cor, h, valeu } while a card is in his hand (`valeu` true on the one frame it counts), or null. */
    ler(now) {
      const e = erguida()
      if (e && (!cor || e.cor === cor)) {
        if (!cor) {
          if (now < livre) return (livre = now + DESCANSO), null
          cor = e.cor
          desde = now
          valeu = false
          ancora = e
        }
        if (now - desde < PARADA && Math.hypot(e.x - ancora.x, e.y - ancora.y) > FOLGA) {
          desde = now
          ancora = e
        }
        visto = now
      } else if (cor && now - visto > SOME) {
        if (now - desde > PARADA) livre = now + DESCANSO
        cor = null
      }
      if (!cor || now - desde < PARADA) return null
      const conta = !valeu && !!e && now - desde > PARADA + MOSTRA
      if (conta) valeu = true
      return { cor, h: e?.h ?? null, valeu: conta }
    },
    limpar() {
      cor = null
      livre = 0
    },
  }
}
