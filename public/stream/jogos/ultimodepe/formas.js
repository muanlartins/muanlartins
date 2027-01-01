// The biscuits' shapes (Último de Pé), the same line on the phone (components/site/jogar/ultimodepe-biscoito.tsx) and on the live
// (ultimodepe/biscoito.js): `contorno(forma)`, PONTOS points evenly along it, closed, in the biscuit's radius, y down.
export const PONTOS = 240
const arco = (cx, cy, r, de, ate, n = 24) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(de + ((ate - de) * i) / n), cy + r * Math.sin(de + ((ate - de) * i) / n)])
/** The corners cut round, `vezes` times over. */
const arredondar = (l, vezes, k = 0.2) => {
  for (; vezes > 0; vezes--) l = l.flatMap((a, i) => { const b = l[(i + 1) % l.length]; return [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k]] })
  return l
}
const P = Math.PI
const giro = (n, r, de = -P / 2) => Array.from({ length: n }, (_, i) => { const q = typeof r === "function" ? r(i) : r; return [q * Math.cos(de + (2 * P * i) / n), q * Math.sin(de + (2 * P * i) / n)] })
function coracao() {
  return Array.from({ length: 80 }, (_, i) => {
    const a = (2 * P * i) / 80
    return [0.041 * 16 * Math.sin(a) ** 3, -0.041 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 0.06]
  })
}
/** A cat's head: a wide round face and two ears. */
function gato() {
  const cara = (a) => [0.62 * Math.cos(a), 0.12 + 0.5 * Math.sin(a)]
  const de = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => cara(a + ((b - a) * i) / n))
  return arredondar([...de(-0.16 * P, 1.16 * P, 40), [-0.6, -0.66], cara(1.37 * P), cara(1.5 * P), cara(1.63 * P), [0.6, -0.66]], 2, 0.16)
}
const CRUAS = {
  estrela: () => arredondar(giro(10, (i) => (i % 2 ? 0.34 : 0.74)), 2, 0.14),
  coracao,
  gato,
  raio: () => arredondar([[0.2, -0.74], [-0.46, 0.1], [-0.06, 0.1], [-0.2, 0.74], [0.46, -0.14], [0.06, -0.14]], 2, 0.12),
}
const feitas = {}
/** @param {string} forma @returns {[number, number][]} */
export function contorno(forma) {
  return (feitas[forma] ??= (() => {
    const l = CRUAS[forma]()
    const trechos = l.map((a, i) => [a, l[(i + 1) % l.length]]).map(([a, b]) => ({ a, b, d: Math.hypot(b[0] - a[0], b[1] - a[1]) }))
    const total = trechos.reduce((s, t) => s + t.d, 0)
    const out = []
    let i = 0
    let antes = 0
    for (let k = 0; k < PONTOS; k++) {
      const quer = (total * k) / PONTOS
      while (antes + trechos[i].d < quer) antes += trechos[i++].d
      const { a, b, d } = trechos[i]
      const f = d ? (quer - antes) / d : 0
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f])
    }
    return out
  })())
}
/** The nearest point of the line to (x, y): [its index, how far]. @param {[number, number][]} pontos @param {number} x @param {number} y @returns {[number, number]} */
export function perto(pontos, x, y) {
  let i = 0
  let d = Infinity
  pontos.forEach((p, k) => {
    const q = (p[0] - x) ** 2 + (p[1] - y) ** 2
    if (q < d) (d = q), (i = k)
  })
  return [i, Math.sqrt(d)]
}
/** A crack from (x, y) to the rim, the same every time for the same `n`. @param {number} x @param {number} y @param {number} n @returns {[number, number][]} */
export function trinca(x, y, n) {
  const sorte = (k) => ((Math.sin(n * 91.7 + k * 37.3 + x * 13 + y * 29) * 43758.5) % 1 + 1) % 1
  let a = Math.atan2(y, x) + (sorte(0) - 0.5) * 1.2
  const l = [[x, y]]
  for (let k = 1; k < 30 && Math.hypot(...l.at(-1)) < 0.97; k++) {
    const [px, py] = l.at(-1)
    a += (sorte(k) - 0.5) * 1.5 + (Math.atan2(py, px) - a) * 0.15
    l.push([px + Math.cos(a) * 0.09, py + Math.sin(a) * 0.09])
  }
  return l
}
