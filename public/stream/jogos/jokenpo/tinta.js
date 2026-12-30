// The ink of the jan-ken-pon: brush strokes painted as they go on a canvas over the scene (a brush is a comb of bristles,
// each with its own ink), and the sheet of paper that takes the courtyard's place for the reveal.
import * as THREE from "three"

const sorteio = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
export const TINTA = "#0a1036"

/** A stroke along `pts` ([x, y] each), `largura` wide: pintar(ctx, k) draws it up to k (0 to 1). */
export function traco(pts, largura, { cor = TINTA, semente = 7, seco = 0.35, ponta = 0.12 } = {}) {
  const r = sorteio(semente * 7919 + 13)
  // evenly spaced along its length, with the way across at each point
  const comp = [0]
  for (let i = 1; i < pts.length; i++) comp.push(comp[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const total = comp.at(-1)
  const N = Math.max(12, Math.round(total / 16))
  const eixo = []
  for (let i = 0, j = 0; i <= N; i++) {
    const d = (total * i) / N
    while (j < pts.length - 2 && comp[j + 1] < d) j++
    const q = (d - comp[j]) / (comp[j + 1] - comp[j] || 1)
    const [a, b] = [pts[j], pts[j + 1]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    eixo.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, -(b[1] - a[1]) / l, (b[0] - a[0]) / l])
  }
  const cerdas = []
  const n = Math.round(largura / 3)
  for (let i = 0; i < n; i++) {
    const v = (i / (n - 1)) * 2 - 1
    cerdas.push({ v, de: r() * 0.02 + Math.abs(v) * 0.02 * r(), ate: 1 - r() * ponta - Math.abs(v) ** 3 * 0.05, falha: r() < seco * (0.35 + Math.abs(v)) ? 0.35 + r() * 0.5 : 2, volta: r() * 0.25, g: 2.6 + r() * 3.4, onda: r() * 9 })
  }
  return function pintar(ctx, k) {
    ctx.strokeStyle = cor
    ctx.lineCap = "round"
    for (const c of cerdas) {
      ctx.lineWidth = c.g
      ctx.beginPath()
      let dentro = false
      for (let i = 0; i <= N; i++) {
        const q = i / N
        if (q > k * 1.02) break
        const some = q < c.de || q > c.ate || (q > c.falha && q < c.falha + c.volta)
        if (some) {
          dentro = false
          continue
        }
        // pressed at the start, thinner as it leaves
        const w = (largura / 2) * (0.72 + 0.4 * Math.sin(Math.min(1, q * 1.35 + 0.18) * Math.PI)) * c.v + Math.sin(q * 14 + c.onda) * 1.2
        const [x, y] = [eixo[i][0] + eixo[i][2] * w, eixo[i][1] + eixo[i][3] * w]
        if (dentro) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
        dentro = true
      }
      ctx.stroke()
    }
  }
}

/** A blot thrown at (x, y): spikes, a ragged middle and drops, growing with k. */
export function respingo(x, y, raio, { cor = TINTA, semente = 3, pontas = 26 } = {}) {
  const r = sorteio(semente * 104729 + 7)
  const ps = Array.from({ length: pontas }, (_, i) => ({ a: ((i + r() * 0.8) / pontas) * Math.PI * 2, l: 0.45 + r() ** 2 * 0.75, w: 0.05 + r() * 0.1 }))
  const gotas = Array.from({ length: 46 }, () => ({ a: r() * Math.PI * 2, d: 0.55 + r() * 0.95, t: 0.012 + r() ** 3 * 0.06 }))
  return function pintar(ctx, k) {
    const R = raio * (1 - (1 - k) ** 3)
    ctx.fillStyle = cor
    ctx.beginPath()
    ps.forEach((p, i) => {
      const m = R * 0.42
      const f = i ? "lineTo" : "moveTo"
      ctx[f](x + Math.cos(p.a - p.w * 1.6) * m, y + Math.sin(p.a - p.w * 1.6) * m)
      ctx.quadraticCurveTo(x + Math.cos(p.a - p.w * 0.3) * m * 1.15, y + Math.sin(p.a - p.w * 0.3) * m * 1.15, x + Math.cos(p.a) * R * p.l, y + Math.sin(p.a) * R * p.l)
      ctx.quadraticCurveTo(x + Math.cos(p.a + p.w * 0.3) * m * 1.15, y + Math.sin(p.a + p.w * 0.3) * m * 1.15, x + Math.cos(p.a + p.w * 1.6) * m, y + Math.sin(p.a + p.w * 1.6) * m)
    })
    ctx.fill()
    for (const g of gotas) {
      ctx.beginPath()
      ctx.arc(x + Math.cos(g.a) * R * g.d, y + Math.sin(g.a) * R * g.d, raio * g.t * k, 0, 7)
      ctx.fill()
    }
  }
}

/** A ring drawn in one go, open where it ends (the ensō). */
export const anel = (x, y, r, o = {}) => traco(Array.from({ length: 40 }, (_, i) => [x + Math.cos(-2.1 + (i / 39) * 6.0) * r * 1.06, y + Math.sin(-2.1 + (i / 39) * 6.0) * r]), r * 0.3, o)

/** The sheet behind the hands: paper with its fibres, and strokes rushing to the middle from all round. */
export function folha() {
  const W = 2048
  const H = 1152
  const t = document.createElement("canvas")
  t.width = W
  t.height = H
  const g = t.getContext("2d")
  const r = sorteio(4242)
  g.fillStyle = "#f3efe4"
  g.fillRect(0, 0, W, H)
  for (let i = 0; i < 2600; i++) {
    g.strokeStyle = r() < 0.5 ? "rgba(120,100,70,.07)" : "rgba(255,255,255,.4)"
    g.lineWidth = 1 + r() * 1.5
    const [x, y, a, l] = [r() * W, r() * H, r() * 6.3, 10 + r() * 46]
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 8, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.3) * l, y + Math.sin(a + 0.3) * l)
    g.stroke()
  }
  for (let i = 0; i < 44; i++) {
    const a = ((i + r() * 0.7) / 44) * Math.PI * 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const fora = 1500
    const dentro = 560 + r() * 330
    traco([[W / 2 + c * fora, H / 2 + s * fora * 0.72], [W / 2 + c * dentro, H / 2 + s * dentro * 0.72]], 16 + r() * 62, { semente: i + 2, seco: 0.9, ponta: 0.5 })(g, 1)
  }
  const tex = new THREE.CanvasTexture(t)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, H / W), new THREE.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false }))
  m.visible = false
  return m
}
