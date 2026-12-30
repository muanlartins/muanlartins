// Trovão's lightning. Where each arc starts and ends is worked out here, once a frame,
// and the shader draws the whole list in one loop: with each arc written out in it,
// Windows took 19 s to build that shader alone (2026-12-29).
import { poeira } from "./ruido.js"

export const MAX = 32
export const CEU = 0, CORPO = 1, GOLPE = 2

const parte = (x) => x - Math.floor(x)
// The shader's `alea`, for one-off choices (nothing on the GPU has to match it).
function alea(x, y) {
  let a = parte(x * .1031), b = parte(y * .1030), c = parte(x * .0973)
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33)
  a += d
  b += d
  c += d
  return parte((a + b) * c)
}
const sobe = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// The shader's `percurso`: a branch has to leave from a point its trunk goes through.
export function percurso(de, ate, h, seed) {
  const x = ate[0] - de[0], y = ate[1] - de[1]
  const d = ((poeira(h * 5, seed) - .5) * .31 + (poeira(h * 17, seed + 9) - .5) * .13 +
    (poeira(h * 47, seed + 6) - .5) * .061 + (poeira(h * 117, seed - 3) - .5) * .024) *
    Math.min(1, Math.min(h, 1 - h) * 10)
  return [de[0] + x * h - y * d, de[1] + y * h + x * d]
}

function raio(lista, de, ate, seed, esp, forca, grupo) {
  lista.push([de, ate, seed, esp, forca, grupo])
  for (let n = 0; n < 5; n++) {
    const origem = percurso(de, ate, (12 + n * 14) / 92, seed)
    const lado = n % 2 * 2 - 1
    const destino = [origem[0] + lado * (.068 + .16 * alea(n, seed)), origem[1] + .05 + .15 * alea(seed, n)]
    lista.push([origem, destino, seed + n + 3, esp * .38, forca * .78, grupo])
  }
}

// Every arc of this frame: [from, to, seed, thickness, strength, group].
export function relampagos({ tempo, poder, carga, idade, alvo, ombroE, ombroD, giroCorpo, vestir }) {
  const lista = []
  const eco = .64 * Math.max(0, Math.cos(tempo * 1.62 - .04)) ** 48
  if (eco > .01) raio(lista, [1.38, -.04], [1.49, .4], Math.floor(tempo * .258 + .5) + 11, .53, eco, CEU)
  if (poder <= .01) return lista
  const seed = Math.floor(tempo * 7)
  const dx = [ombroD.x - ombroE.x, ombroD.y - ombroE.y]
  if (dx[0] >= .08 && Math.hypot(...dx) >= .12) {
    const meio = [(ombroE.x + ombroD.x) / 2, (ombroE.y + ombroD.y) / 2]
    // In shoulder widths from between them, x across and y down.
    const em = (x, y) => [meio[0] + dx[0] * x - dx[1] * y, meio[1] + dx[1] * x + dx[0] * y]
    const pulso = .5 + .5 * Math.sin(tempo * 4.6)
    const energia = .63 + .24 * pulso + (carga + .72 * Math.exp(-Math.abs(idade - 2.23) * 5)) * .69
    for (const s of [-1, 1]) {
      const ombro = em(s * .53, -.113), faisca = seed + 13 * s
      const fase = parte(tempo * 2.2 + s * .22)
      const forca = energia * (.55 + .65 * sobe(0, .17, fase) * (1 - sobe(.23, .89, fase)))
      const inicio = vestir ? em(giroCorpo * .19, .053) : em(s * .25, -.12)
      lista.push(
        [inicio, ombro, faisca, .95, forca, CORPO],
        [percurso(inicio, ombro, 52 / 92, faisca), em(s * .32, .27), faisca + 4, .56, forca * .77, CORPO],
        [ombro, em(s * .695, .4), faisca + 1, 1.09, forca, CORPO],
        [ombro, em(s * .74, .07), faisca + 7, .53, forca * .82, CORPO],
      )
      if (carga > .001 && (alvo.x - meio[0]) * s >= 0)
        lista.push([ombro, [alvo.x, alvo.y], faisca + 9, 1.16, carga, CORPO])
    }
  }
  if (carga > .001) {
    const lado = alvo.x < 8 / 9 ? -1 : 1, mao = [alvo.x, alvo.y]
    raio(lista, [alvo.x + .14 * lado, -.09], mao, seed + 2, 1.45, carga, GOLPE)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + tempo * 2.2, r = .09 + .03 * Math.sin(seed)
      lista.push([mao, [alvo.x + r * Math.cos(a), alvo.y + r * Math.sin(a)], seed + i, .62, carga, GOLPE])
    }
  }
  return lista
}
