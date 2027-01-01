// Where one can be: the rooms, the places a trip can go to and the seats. Shared by the browser and Node, no imports.
// Same axes as the page (bancada/ilha.html): metres, the plaza's middle at the origin, a turn of 0 looks to +z.
// The plaza and the neighbourhood follow bancada/mundo.js and blender/*.py; blender/salas.py's.

const rad = (g) => (g * Math.PI) / 180
/** The high island (blender/mirante.py): `y`, how much higher its ground is (bancada/chao.js's ALTO). */
export const MIRANTE = { x: 16, z: -88, y: 9 }
const noAlto = (x, z, olhar) => ({ sala: "centro", x: MIRANTE.x + x, z: MIRANTE.z + z, giro: rad(olhar) })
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
/** A room's floor, its middle at the origin. */
const caixa = (w, d) => (x, z) => Math.abs(x) < w / 2 && Math.abs(z) < d / 2
const roda = (r) => (x, z) => Math.hypot(x, z) <= r

/** `vagas`: people with an account; `fantasmas`: theirs are counted apart. */
export const SALAS = {
  centro: { nome: "As ilhas", vagas: 100, fantasmas: 40, cabe: (x, z) => roda(24)(x, z) || naPonte(x, z) || noBairro(x, z) || noMirante(x, z) },
  cinema: { nome: "Dentro do Cinema", vagas: 40, fantasmas: 20, cabe: caixa(12, 11) },
  fliperama: { nome: "Dentro do Fliperama", vagas: 30, fantasmas: 15, cabe: caixa(11, 9) },
  oficina: { nome: "Dentro da Oficina", vagas: 20, fantasmas: 10, cabe: caixa(11, 9) },
  ginasio: { nome: "Ginásio", vagas: 40, fantasmas: 20, cabe: caixa(16, 16) },
  festa: { nome: "Casa da Festa", vagas: 60, fantasmas: 20, cabe: (x, z) => x > -7 && x < 38 && z > -7 && z < 43 }, // the house's own axes (bancada/festa.js)
}

export const LUGARES = {
  praca: daPraca(8, 9.4, 188),
  cinema: daPraca(138, 7.4),
  fliperama: daPraca(219, 7.2),
  torre: daPraca(180, 7.4),
  oficina: daPraca(97, 8.6),
  arvore: daPraca(44, 8.6),
  obra: daPraca(245, 11),
  estacao: daPraca(270, 17.2),
  estacaoVizinhanca: naRua(-9.5, 17.5, 0),
  mirante: noAlto(-9.2, 0.6, 90),
  estacaoMirante: noAlto(-20.2, 0.6, 270),
  correio: daPraca(160, 7.5),
  vizinhanca: naRua(-16, 0.4, 90),
  casa: naRua(-14.2, -4.9, 180),
  "cinema-dentro": { sala: "cinema", x: 0, z: 4.1, giro: Math.PI },
  "fliperama-dentro": { sala: "fliperama", x: 0, z: 3.2, giro: Math.PI },
  festa: daPraca(318, 10.9),
  ginasio: daPraca(293, 11),
  "ginasio-dentro": { sala: "ginasio", x: 5.5, z: -5.5, giro: -Math.PI / 4 },
  "festa-dentro": { sala: "festa", x: 15, z: -1.8, giro: 0 },
  "oficina-dentro": { sala: "oficina", x: 0, z: 3.2, giro: Math.PI },
}

/** The party's house, read off its model (bancada/festa.js, whose seats are found here by where they are): x, z, degrees, height. */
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
  ...[-1.9, -0.2, 1.5, 3.2].flatMap((z) => [-3.9, -2.8, -1.7, 1.7, 2.8, 3.9].map((x) => ({ sala: "cinema", x, z: z - 0.03, giro: Math.PI }))),
  ...[[-5.9, 2.6, 110, 0.1], [7.2, -4.6, -50, 0.1], [-3.4, -5.3, 42, 0.1], [-12.75, 13, 180, 1.28]].flatMap(([x, z, g, y]) => [-0.4, 0.4].map((lado) => ({ ...noAlto(x + Math.cos(rad(g)) * lado, z - Math.sin(rad(g)) * lado, g), y: MIRANTE.y + y }))),
  ...DA_FESTA.map(([x, z, g, y]) => ({ sala: "festa", x, z, giro: rad(g), y })),
  ...DO_GINASIO.map(([x, z, g, y]) => ({ sala: "ginasio", x, z, giro: rad(g), y })),
]
/** The sky train: two trains of two carriages with four seats, numbered train by train (bancada/trem.js). */
export const LUGARES_DO_TREM = 16
/** How close one has to be to a station to get on. */
export const PERTO_DA_ESTACAO = 8
/** How close one has to be to sit. */
export const PERTO_DO_ASSENTO = 3
