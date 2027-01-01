// Where one can be: the rooms, the places a trip can go to and the seats. Shared by the browser and Node.
// Same axes as the page (bancada/ilha.html): metres, the plaza's middle at the origin, a turn of 0 looks to +z.
// The plaza and the neighbourhood follow bancada/mundo.js and blender/*.py; blender/salas.py's.
import { DAS_SALAS } from "./assentos.js"

const rad = (g) => (g * Math.PI) / 180
/** The high island (blender/mirante.py): `y`, how much higher its ground is (bancada/chao.js's ALTO). */
export const MIRANTE = { x: 16, z: -88, y: 9 }
/** The party's pool, and how deep one stands in it: its water is at -0.12. */
export const PISCINA = { x0: -9.2, z0: 69.8, x1: 5.2, z1: 77.2, agua: -0.12 } // to the floor round it, over the rim
export const naPiscina = (x, z) => x > PISCINA.x0 && x < PISCINA.x1 && z > PISCINA.z0 && z < PISCINA.z1
const noAlto = (x, z, olhar) => ({ sala: "centro", x: MIRANTE.x + x, z: MIRANTE.z + z, giro: rad(olhar) })
/**
 * The live's places, each an island of its own (blender/mapa.py has the same numbers): the island's middle and half its
 * size, where the room's own origin stands in the world, its floor's height, and, in the room's metres, where one is
 * inside (`sala`, a rectangle; the gym's is its eight walls; none when the place is in the open, `aberto`) and where the building opens for whoever comes (`abre`).
 */
export const ILHAS = {
  cinema: { nome: "Cinema", x: 36, z: -39.5, rx: 14.5, rz: 14.5, origem: [36, 0.12, -42], sala: [-6, -5.5, 6, 5.5], abre: [-3.4, 5.5, 3.4, 9.2], altura: 14.5 },
  fliperama: { nome: "Fliperama", x: -33, z: -41, rx: 13.5, rz: 13.5, origem: [-33, 0.12, -43], sala: [-5.5, -4.5, 5.5, 4.5], abre: [-3, 4.5, 3, 7.4], altura: 13 },
  oficina: { nome: "Oficina", x: 73, z: -37, rx: 13.5, rz: 13.5, origem: [73, 0.12, -39], sala: [-5.5, -4.5, 5.5, 4.5], abre: [-3, 4.5, 3, 7.4], altura: 9.5 },
  ginasio: { nome: "Ginásio", x: -76, z: -38, rx: 22.5, rz: 22.5, origem: [-76, 0.02, -38], sala: [-16, -16, 16, 16], altura: 17.5 },
  festa: { nome: "Casa da Festa", x: 0.5, z: 67, rx: 32, rz: 31, origem: [-15, 0, 48], sala: [-7, -7, 38, 43], altura: 6 },
  estadio: { nome: "Estádio", x: -81, z: 7, rx: 18.5, rz: 16.5, origem: [-81, 0.02, 7], aberto: true, altura: 7.5 },
  tribunal: { nome: "Tribunal", x: -46, z: 23, rx: 14.5, rz: 14.5, origem: [-46, 0.12, 20.5], sala: [-6, -5.2, 6, 5.2], abre: [-3.2, 5.2, 3.2, 8.2], altura: 10 },
  escola: { nome: "Escola", x: -82, z: 47.5, rx: 14.5, rz: 14.5, origem: [-82, 0.12, 45], sala: [-5.7, -4.7, 5.7, 4.7], abre: [-3.2, 4.7, 3.2, 7.7], altura: 10.5 },
  teatro: { nome: "Teatro", x: -51.5, z: 63.5, rx: 15.5, rz: 15.5, origem: [-51.5, 0.12, 60.5], sala: [-6.5, -6.2, 6.5, 6.2], abre: [-3.2, 6.2, 3.2, 9.2], altura: 10 },
  estudio: { nome: "Estúdio", x: 54.5, z: 76, rx: 13.5, rz: 13.5, origem: [54.5, 0.12, 74], sala: [-5.5, -4.5, 5.5, 4.5], abre: [-3.2, 4.5, 3.2, 7.5], altura: 10.5 },
  analise: { nome: "Sala de Análise", x: 88.5, z: 83, rx: 14, rz: 14, origem: [88.5, 0.12, 80.8], sala: [-5.7, -4.8, 5.7, 4.8], abre: [-3.2, 4.8, 3.2, 7.8], altura: 10.5 },
  consultorio: { nome: "Consultório", x: 59.5, z: 108.5, rx: 12.5, rz: 12.5, origem: [59.5, 0.12, 106.7], sala: [-4.8, -4.1, 4.8, 4.1], abre: [-3.2, 4.1, 3.2, 7.1], altura: 8.5 },
}
/** From a room's own metres to the world's. */
export const noMundo = (id, x, z) => [ILHAS[id].origem[0] + x, ILHAS[id].origem[2] + z]
/** The place whose room (or doorstep, where its building opens) holds that spot of the world. */
export function lugarEm(x, z) {
  for (const id in ILHAS) {
    const i = ILHAS[id]; if (i.aberto) continue
    const X = x - i.origem[0], Z = z - i.origem[2], em = ([a, b, c, d]) => X > a && X < c && Z > b && Z < d
    if (i.abre && em(i.abre)) return id
    if (em(i.sala) && (id !== "ginasio" || Math.abs(X) + Math.abs(Z) < 26)) return id
  }
  return null
}
const naIlha = (x, z) => Object.values(ILHAS).some((i) => Math.abs((x - i.x) / (i.rx + 1)) ** 3.2 + Math.abs((z - i.z) / (i.rz + 1)) ** 3.2 <= 1)
/** The bridges to them, from where to where (blender/mapa.py's PONTES). */
export const PONTES = [[0, 23.6, 0.2, 38], [15.79, -17.54, 26.6, -29.7], [-14.85, -18.34, -24.9, -30.9], [48.9, -36.2, 61.3, -35.6], [-45, -44.4, -58.6, -48.9], [-78.95, -16.98, -80.47, -8.3], [-83.16, 22.39, -81.1, 34.66], [-66.21, 14.86, -59.05, 21.17], [-42.79, 35.86, -50.5, 49.13], [-69.7, 52.98, -64.78, 59.69], [-29.31, 65.44, -36.89, 64.52], [29.81, 71.12, 41.88, 76.44], [66.66, 78.59, 75.29, 80.67], [56.24, 88.41, 59.5, 96.61]]
const emPonte = (x, z) => PONTES.some(([a, b, c, d]) => { const X = c - a, Z = d - b, t = Math.max(-0.15, Math.min(1.15, ((x - a) * X + (z - b) * Z) / (X * X + Z * Z))); return Math.hypot(x - a - X * t, z - b - Z * t) < 2 })
const dentroDe = (id, x, z, giro) => { const [X, Z] = noMundo(id, x, z); return { sala: "centro", x: X, z: Z, giro } }
const BAIRRO = { x: 65.3, z: 21.2, giro: rad(-18) }
const daPraca = (g, r, olhar = g) => ({ sala: "centro", x: Math.sin(rad(g)) * r, z: Math.cos(rad(g)) * r, giro: rad(olhar) })
const naRua = (x, z, olhar) => {
  const c = Math.cos(BAIRRO.giro), s = Math.sin(BAIRRO.giro)
  return { sala: "centro", x: BAIRRO.x + x * c + z * s, z: BAIRRO.z - x * s + z * c, giro: rad(olhar) + BAIRRO.giro }
}

/** The neighbourhood's edge, as its Blender script draws it (its own axes). */
const noBairro = (X, Z) => {
  const c = Math.cos(BAIRRO.giro), s = Math.sin(BAIRRO.giro), dx = X - BAIRRO.x, dz = Z - BAIRRO.z
  const x = dx * c - dz * s, z = dx * s + dz * c
  return Math.abs(x / 34) ** 2.5 + Math.abs(z / 25) ** 2.5 <= 1
}
const noMirante = (x, z) => Math.abs((x - MIRANTE.x) / 28) ** 2.5 + Math.abs((z - MIRANTE.z) / 22.4) ** 2.5 <= 1
const naPonte = (x, z) => { const a = rad(72), longe = x * Math.sin(a) + z * Math.cos(a), lado = x * Math.cos(a) - z * Math.sin(a); return longe > 0 && longe < 40 && Math.abs(lado) < 2 }
const roda = (r) => (x, z) => Math.hypot(x, z) <= r

/** `vagas`: people with an account; `fantasmas`: theirs are counted apart. */
export const SALAS = {
  centro: { nome: "As ilhas", vagas: 200, fantasmas: 80, cabe: (x, z) => roda(25)(x, z) || naIlha(x, z) || emPonte(x, z) || naPonte(x, z) || noBairro(x, z) || noMirante(x, z) },
}

export const LUGARES = {
  praca: daPraca(8, 9.4, 188),
  cinema: dentroDe("cinema", 0, 11.8, Math.PI),
  fliperama: dentroDe("fliperama", 0, 9.6, Math.PI),
  torre: daPraca(180, 7.4),
  oficina: dentroDe("oficina", 0, 9.4, Math.PI),
  arvore: daPraca(44, 8.6),
  obra: daPraca(245, 11),
  estacao: daPraca(270, 17.2),
  estacaoVizinhanca: naRua(-9.5, 17.5, 0),
  mirante: noAlto(-9.2, 0.6, 90),
  estacaoMirante: noAlto(-20.2, 0.6, 270),
  correio: daPraca(160, 7.5),
  vizinhanca: naRua(-16, 0.4, 90),
  casa: naRua(-14.2, -4.9, 180),
  // the rings of wind: one lands beside the other island's
  anel: daPraca(207, 18.4, 27),
  anelMirante: noAlto(-3.4, 15.4, 180),
  festa: dentroDe("festa", 15, -8.6, 0),
  ginasio: dentroDe("ginasio", 15.6, -15.9, -Math.PI / 4),
  estadio: dentroDe("estadio", -2.5, 12.4, Math.PI),
  tribunal: dentroDe("tribunal", 0, 11.6, Math.PI),
  escola: dentroDe("escola", 0, 11.0, Math.PI),
  teatro: dentroDe("teatro", 0, 12.6, Math.PI),
  estudio: dentroDe("estudio", 0, 9.9, Math.PI),
  analise: dentroDe("analise", 0, 10.6, Math.PI),
  consultorio: dentroDe("consultorio", 0, 9.4, Math.PI),
}

/** The party's house, read off its model (bancada/festa.js, whose seats are found here by where they are): x, z, degrees, height. */
/** From a seat's middle to its front edge, by its place in the list: whoever sits goes up to it (bancada/gente.js). */
const bordaN = (n) => (n < 2 || n === 11 || n === 14 || n === 15 ? 0.12 : n > 2 && n < 6 ? 0.28 : n < 6 || n === 8 || n === 9 || n === 12 ? 0.22 : n === 38 || n === 39 ? 0.26 : n < 14 ? 0.27 : n > 46 ? 0.06 : 0.16)
const DA_FESTA = [
  [3.26, 11.96, 90, 0.03], [3.26, 12.45, 90, 0.03], [4.04, 8.82, 107, 0.05], [5.02, 10.42, -180, 0.05], [5.8, 10.42, -180, 0.05], [6.58, 10.42, -180, 0.05], [8.57, 4.04, 104, 0.2], [8.82, 16.38, 103, 0.2],
  [9.01, 11.52, 119, 0.03], [9.75, 12.7, -180, 0.02], [9.84, 15.44, -17, 0.2], [10.14, 16.78, -137, 0.2], [10.49, 11.52, -119, 0.03], [11.23, 4.04, -104, 0.2], [12.38, 7.61, 90, 0.03], [12.38, 8.1, 90, 0.03],
  [17.37, 16.4, 90, 0.03], [18.25, 15.68, 0, 0.03], [18.25, 17.12, -180, 0.03], [19.11, 17.12, -180, 0.03], [19.12, 15.4, 23, 0.03], [19.97, 15.68, 0, 0.03], [19.97, 17.12, -180, 0.03], [20.83, 15.68, 0, 0.03],
  [20.83, 17.12, -180, 0.03], [21, 10.35, 90, 0.03], [21, 11.1, 90, 0.03], [21, 11.85, 90, 0.03], [21.69, 15.68, 0, 0.03], [21.7, 9.65, 0, 0.03], [21.7, 12.55, -180, 0.03], [21.71, 17.43, 160, 0.03],
  [22.4, 10.35, -90, 0.03], [22.4, 11.1, -90, 0.03], [22.4, 11.85, -90, 0.03], [22.55, 15.68, 0, 0.03], [22.55, 17.12, -180, 0.03], [23.43, 16.4, -90, 0.03], [24.33, 30.42, -180, 0.05], [24.97, 30.42, -180, 0.05],
  [26.8, 8.27, -180, 0.25], [27.6, 8.27, -180, 0.25], [27.92, 15.45, 90, 0.25], [27.92, 16.3, 90, 0.25], [27.92, 17.15, 90, 0.25], [28.4, 8.27, -180, 0.25], [29.2, 8.27, -180, 0.25], [29.31, 36.92, -59, 0.03],
  [29.41, 35.94, -133, 0.03], [29.67, 28.11, 76, 0.03], [30.14, 37.3, 10, 0.03], [30.21, 29.03, 166, 0.03], [30.31, 35.75, 158, 0.03], [30.59, 27.57, -14, 0.03], [30.75, 36.82, 67, 0.03], [31.13, 28.49, -104, 0.03],
]

/** The gym's ringside chairs (bancada/ginasio.js). */
/** The same, for a seat at a spot of the house. */
export const bordaDaFesta = (x, z) => { let m = 1, r = 0.2; DA_FESTA.forEach((s, n) => { const d = Math.hypot(s[0] - x, s[1] - z); if (d < m) { m = d; r = bordaN(n) } }); return r }
const DO_GINASIO = [
  [-5.37, -2.29, 90, 0.22], [-5.37, -1.38, 90, 0.22], [-5.37, -0.46, 90, 0.22], [-5.37, 0.46, 90, 0.22], [-5.37, 1.38, 90, 0.22], [-5.37, 2.29, 90, 0.22], [-4.46, -2.29, 90, 0.22], [-4.46, -1.38, 90, 0.22],
  [-4.46, -0.46, 90, 0.22], [-4.46, 0.46, 90, 0.22], [-4.46, 1.38, 90, 0.22], [-4.46, 2.29, 90, 0.22], [-2.19, -5.02, 0, 0.22], [-0.57, -5.02, 0, 0.22], [0.57, -5.02, 0, 0.22], [2.19, -5.02, 0, 0.22],
  [3.67, -5.02, 0, 0.22], [4.46, -2.29, -90, 0.22], [4.46, -1.38, -90, 0.22], [4.46, -0.46, -90, 0.22], [4.46, 0.46, -90, 0.22], [4.46, 1.38, -90, 0.22], [4.46, 2.29, -90, 0.22], [5.37, -2.29, -90, 0.22],
  [5.37, -1.38, -90, 0.22], [5.37, -0.46, -90, 0.22], [5.37, 0.46, -90, 0.22], [5.37, 1.38, -90, 0.22], [5.37, 2.29, -90, 0.22],
]

/** Two people per bench. A seat travels by its place in this list, so it only grows at the end. */
export const ASSENTOS = [
  ...[40, 82, 118, 240, 305, 325].flatMap((g) => [-0.4, 0.4].map((lado) => {
    const b = daPraca(g, 9.2, g + 180)
    return { ...b, x: b.x + Math.cos(rad(g)) * lado, z: b.z - Math.sin(rad(g)) * lado }
  })),
  ...[-1.9, -0.2, 1.5, 3.2].flatMap((z) => [-3.9, -2.8, -1.7, 1.7, 2.8, 3.9].map((x) => ({ lugar: "cinema", ...dentroDe("cinema", x, z - 0.03, Math.PI), y: ILHAS.cinema.origem[1] + 0.1 }))),
  ...[[-5.9, 2.6, 110, 0.18], [7.2, -4.6, -50, 0.18], [-3.4, -5.3, 42, 0.18], [-12.75, 13, 180, 1.36]].flatMap(([x, z, g, y]) => [-0.4, 0.4].map((lado) => ({ ...noAlto(x + Math.cos(rad(g)) * lado, z - Math.sin(rad(g)) * lado, g), y: MIRANTE.y + y }))),
  ...DA_FESTA.map(([x, z, g, y], n) => ({ lugar: "festa", ...dentroDe("festa", x, z, rad(g)), y: y + 0.03, borda: bordaN(n) })),
  ...DO_GINASIO.map(([x, z, g, y]) => ({ lugar: "ginasio", ...dentroDe("ginasio", x, z, rad(g)), y: y + 0.03 + ILHAS.ginasio.origem[1] })),
  ...Object.entries(DAS_SALAS).flatMap(([id, l]) => l.map(([x, z, g, y]) => ({ lugar: id, ...dentroDe(id, x, z, rad(g)), y: y + ILHAS[id].origem[1] }))),
  // the stadium's stand: three rows
  ...[0, 1, 2].flatMap((f) => Array.from({ length: 17 }, (_, i) => ({ ...dentroDe("estadio", -8 + i, -8.55 - f, 0), y: 0.3 + f * 0.42 }))),
]
/** The sky train's seats, numbered train by train (trens.js): six trains of two carriages with four. */
export const LUGARES_DO_TREM = 48
/** How close one has to be to a station to get on. */
export const PERTO_DA_ESTACAO = 8
/** How close one has to be to sit. */
export const PERTO_DO_ASSENTO = 3
