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
  "oficina-dentro": { sala: "oficina", x: 0, z: 3.2, giro: Math.PI },
}

/** Two people per bench. A seat travels by its place in this list, so it only grows at the end. */
export const ASSENTOS = [
  ...[40, 82, 118, 240, 305, 325].flatMap((g) => [-0.4, 0.4].map((lado) => {
    const b = daPraca(g, 9.2, g + 180)
    return { ...b, x: b.x + Math.cos(rad(g)) * lado, z: b.z - Math.sin(rad(g)) * lado }
  })),
  ...[-1.9, -0.2, 1.5, 3.2].flatMap((z) => [-3.9, -2.8, -1.7, 1.7, 2.8, 3.9].map((x) => ({ sala: "cinema", x, z: z - 0.03, giro: Math.PI }))),
  ...[[-5.9, 2.6, 110, 0.1], [7.2, -4.6, -50, 0.1], [-3.4, -5.3, 42, 0.1], [-12.75, 13, 180, 1.28]].flatMap(([x, z, g, y]) => [-0.4, 0.4].map((lado) => ({ ...noAlto(x + Math.cos(rad(g)) * lado, z - Math.sin(rad(g)) * lado, g), y: MIRANTE.y + y }))),
]
/** The sky train: two trains of two carriages with four seats, numbered train by train (bancada/trem.js). */
export const LUGARES_DO_TREM = 16
/** How close one has to be to a station to get on. */
export const PERTO_DA_ESTACAO = 8
/** How close one has to be to sit. */
export const PERTO_DO_ASSENTO = 3
