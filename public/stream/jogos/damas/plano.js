// The draughts' board flat, in the picture's corner: as the table's seen from the front, the first player at the left.
// The last move stays lit. { e, por(j) }
import { CASAS, CORES, COROA, MARCAS } from "./marcas.js"
import { donoDe, ehDama } from "./regras.js"

const LADO = 400
const Q = LADO / 8

export function criarPlano() {
  const e = document.createElement("canvas")
  e.className = "dm-plano"
  e.width = e.height = LADO * 2
  const g = e.getContext("2d")
  g.scale(2, 2)
  let visto = ""
  const meio = (i) => [((i >> 3) + 0.5) * Q, ((i & 7) + 0.5) * Q]
  function tampa(x, y, lado, dama) {
    const cor = CORES[lado]
    const R = Q * 0.41
    g.fillStyle = "rgb(0 10 40 / 0.35)"
    g.beginPath()
    g.arc(x, y + 3, R, 0, 7)
    g.fill()
    g.fillStyle = cor.tinta
    g.beginPath()
    for (let k = 0; k <= 84; k++) {
      const a = (k / 84) * Math.PI * 2
      const r = R * (0.94 + 0.06 * Math.cos(a * 21))
      g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
    }
    g.fill()
    g.strokeStyle = dama ? "#fff" : "rgb(255 255 255 / 0.55)"
    g.lineWidth = dama ? 3.5 : 1.5
    g.beginPath()
    g.arc(x, y, R * 0.74, 0, 7)
    g.stroke()
    g.fillStyle = cor.marca
    g.beginPath()
    for (const [a, b] of dama ? COROA : MARCAS[lado]) g.lineTo(x + a * R * 2.45, y - b * R * 2.45)
    g.fill()
  }
  return {
    e,
    por({ casas, ultimo, fase }) {
      const k = `${casas}|${ultimo?.caminho}|${fase}`
      if (k === visto) return
      visto = k
      for (let i = 0; i < 64; i++) {
        const [x, y] = meio(i)
        g.fillStyle = ((i >> 3) + i) % 2 ? CASAS.clara : CASAS.escura
        g.fillRect(x - Q / 2, y - Q / 2, Q, Q)
      }
      if (ultimo) {
        g.fillStyle = CASAS.ultima
        for (const i of ultimo.caminho) {
          const [x, y] = meio(i)
          g.fillRect(x - Q / 2, y - Q / 2, Q, Q)
        }
      }
      ;[...casas].forEach((x, i) => donoDe(x) >= 0 && tampa(...meio(i), donoDe(x), ehDama(x)))
    },
  }
}
