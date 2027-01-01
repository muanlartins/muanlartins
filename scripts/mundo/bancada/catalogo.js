// What one can put in a house: what it's called, what it counts against one's Σ (nothing is ever spent: the sum of what's
// out can't pass one's total), from how many Σ it opens, and where it goes. The models are blender/moveis.py's, same ids.
//   onde: "chao" · "tapete" (under everything) · "parede" · "solto" (the floor or a table) ; topo: a table's height
//   senta: seats [x, z, turn, sole off the floor, its front edge when deeper than a chair's] ; deita: where one lies ; cores: what its "tinta" can be
const TECIDO = ["#ff806c", "#5a78c9", "#5cc3a4", "#ffb6cf", "#a893e0", "#ffc845", "#fff0d4", "#3a3560"]
const CLARO = ["#fffaf0", "#a3dcff", "#97e4c6", "#ffb6cf", "#ffe7a6", "#cdbcf6", "#ff9d8c", "#3a4a8c"]
const MADEIRA = ["#c98a5a", "#8f5a3d", "#f6d9ae", "#fffaf0", "#26356e", "#e4605c"]
export const CATEGORIAS = [["moveis", "Móveis", "moveis"], ["plantas", "Plantas", "bairro"], ["luz", "Luz", "imagem"], ["parede", "Parede", "imagem"], ["mimos", "Mimos", "praca"]]
export const CATALOGO = {
  // the free ones: everybody's first house
  cama: { nome: "Cama", cat: "moveis", vale: 0, abre: 0, onde: "chao", cores: TECIDO, cor: 1, deita: [0, -0.05, 0.52] },
  mesa: { nome: "Mesa", cat: "moveis", vale: 0, abre: 0, onde: "chao", cores: TECIDO, cor: 0, topo: 0.735 },
  cadeira: { nome: "Cadeira", cat: "moveis", vale: 0, abre: 0, onde: "chao", cores: TECIDO, cor: 0, senta: [[0, 0.03, 0, 0.17]] },
  criado: { nome: "Criado-mudo", cat: "moveis", vale: 0, abre: 0, onde: "chao", cores: CLARO, cor: 1, topo: 0.5 },
  tapete_redondo: { nome: "Tapete redondo", cat: "moveis", vale: 0, abre: 0, onde: "tapete", cores: TECIDO, cor: 3 },
  luzinha: { nome: "Luzinha", cat: "luz", vale: 0, abre: 0, onde: "solto", cores: TECIDO, cor: 0 },
  cacto: { nome: "Cacto", cat: "plantas", vale: 0, abre: 0, onde: "solto", cores: TECIDO, cor: 0 },
  quadro_montanha: { nome: "Quadro das ilhas", cat: "parede", vale: 0, abre: 0, onde: "parede", cores: MADEIRA, cor: 0 },

  puff: { nome: "Pufe", cat: "moveis", vale: 20, abre: 0, onde: "chao", cores: TECIDO, cor: 5, senta: [[0, 0, 0, 0.1, 0.4]] },
  suculentas: { nome: "Suculentas", cat: "plantas", vale: 20, abre: 0, onde: "solto", cores: CLARO, cor: 0 },
  relogio: { nome: "Relógio", cat: "parede", vale: 25, abre: 0, onde: "parede", cores: TECIDO, cor: 0 },
  bola_grande: { nome: "Bola", cat: "mimos", vale: 30, abre: 0, onde: "solto", cores: TECIDO, cor: 1 },
  tapete: { nome: "Tapete", cat: "moveis", vale: 30, abre: 0, onde: "tapete", cores: TECIDO, cor: 2 },
  mesinha: { nome: "Mesa de centro", cat: "moveis", vale: 40, abre: 0, onde: "chao", cores: TECIDO, cor: 2, topo: 0.41 },
  caixa_brinquedos: { nome: "Caixa de brinquedos", cat: "mimos", vale: 40, abre: 0, onde: "chao", cores: TECIDO, cor: 2 },
  planta: { nome: "Planta grande", cat: "plantas", vale: 45, abre: 0, onde: "chao", cores: CLARO, cor: 0 },

  abajur: { nome: "Luminária de pé", cat: "luz", vale: 60, abre: 120, onde: "chao", cores: CLARO, cor: 4 },
  espelho: { nome: "Espelho", cat: "moveis", vale: 60, abre: 120, onde: "chao", cores: MADEIRA, cor: 0 },
  caminha_pet: { nome: "Caminha do bichinho", cat: "mimos", vale: 60, abre: 120, onde: "chao", cores: TECIDO, cor: 4 },
  quadro_bola: { nome: "Quadro da bola", cat: "parede", vale: 60, abre: 120, onde: "parede", cores: MADEIRA, cor: 4 },
  poltrona: { nome: "Poltrona", cat: "moveis", vale: 80, abre: 120, onde: "chao", cores: TECIDO, cor: 2, senta: [[0, 0.1, 0, 0.14]] },
  prateleira: { nome: "Prateleira", cat: "parede", vale: 80, abre: 120, onde: "parede", cores: TECIDO, cor: 0 },

  varal_luzes: { nome: "Varal de luzes", cat: "luz", vale: 100, abre: 370, onde: "parede" },
  estante: { nome: "Estante", cat: "moveis", vale: 120, abre: 370, onde: "chao", cores: TECIDO, cor: 2 },
  bau: { nome: "Baú", cat: "moveis", vale: 120, abre: 370, onde: "chao", cores: MADEIRA, cor: 4 },
  quadro_gatas: { nome: "Quadro das gatas", cat: "parede", vale: 120, abre: 370, onde: "parede", cores: MADEIRA, cor: 2 },
  guarda_roupa: { nome: "Guarda-roupa", cat: "moveis", vale: 150, abre: 370, onde: "chao", cores: CLARO, cor: 2 },
  sofa: { nome: "Sofá", cat: "moveis", vale: 160, abre: 370, onde: "chao", cores: TECIDO, cor: 0, senta: [[-0.42, 0.12, 0, 0.14], [0.42, 0.12, 0, 0.14]] },
  violao: { nome: "Violão", cat: "mimos", vale: 180, abre: 370, onde: "chao", cores: MADEIRA, cor: 0 },

  geladeira: { nome: "Geladeira", cat: "moveis", vale: 220, abre: 900, onde: "chao", cores: CLARO, cor: 2 },
  televisao: { nome: "TV com rack", cat: "moveis", vale: 260, abre: 900, onde: "chao", cores: CLARO, cor: 5 },
  cozinha: { nome: "Cozinha", cat: "moveis", vale: 280, abre: 900, onde: "chao", cores: CLARO, cor: 1, topo: 0.85 },
  cadeira_gamer: { nome: "Cadeira gamer", cat: "moveis", vale: 200, abre: 900, onde: "chao", cores: TECIDO, cor: 1, senta: [[0, 0.06, 0, 0.14]] },
  carrinho: { nome: "Carrinho turbo", cat: "mimos", vale: 240, abre: 900, onde: "solto", cores: TECIDO, cor: 1 },

  setup: { nome: "Setup gamer", cat: "moveis", vale: 420, abre: 2000, onde: "chao", cores: CLARO, cor: 0 },
  aquario: { nome: "Aquário", cat: "mimos", vale: 450, abre: 2000, onde: "chao", cores: CLARO, cor: 1 },
  lareira: { nome: "Lareira", cat: "luz", vale: 520, abre: 2000, onde: "chao", cores: TECIDO, cor: 1 },
  piano: { nome: "Piano", cat: "mimos", vale: 700, abre: 4400, onde: "chao", cores: MADEIRA, cor: 4, senta: [[0, 0.74, Math.PI, 0.09]] },
  sigma_mesa: { nome: "Σ de cristal", cat: "luz", vale: 1000, abre: 9400, onde: "solto" },
}
export const PAREDES = ["#a3dcff", "#97e4c6", "#ffb6cf", "#ffe7a6", "#cdbcf6", "#ffc59c", "#fff0d4", "#5a78c9"]
export const PISOS = ["#e0a676", "#b87a50", "#f6d9ae", "#8f6a8c", "#a3b8d8"]
export const QUARTO = { w: 8, d: 6.4, h: 3, porta: 2.4 } // the door's on the south wall, this far to the west of the middle

// a piece: [id, x, z, quarter-eighths of a turn, colour] · on a wall: [id, wall, along, height, colour]
export const PRONTAS = [
  { parede: 0, piso: 0, pecas: [["cama", -2.95, -1.75, 0, 1], ["criado", -1.85, -2.75, 0, 1], ["luzinha", -1.85, -2.75, 0, 0], ["tapete_redondo", 0.3, 0.1, 0, 3], ["mesa", 2.3, -2.3, 0, 0], ["cadeira", 2.0, -1.55, 4, 0], ["cacto", 2.75, -2.35, 0, 0], ["quadro_montanha", "l", 0.4, 1.7, 0]] },
  { parede: 2, piso: 2, pecas: [["cama", 3.05, -1.85, 0, 3], ["criado", 1.95, -2.75, 0, 2], ["luzinha", 1.95, -2.75, 0, 3], ["tapete", -1.4, -0.4, 0, 3], ["sofa", -1.4, -2.3, 0, 3], ["mesinha", -1.4, -0.5, 0, 3], ["planta", -3.5, -2.7, 0, 1], ["estante", -3.72, 1.1, 2, 3], ["quadro_gatas", "l", 0.6, 1.75, 2], ["caminha_pet", -3.2, -1.2, 0, 4], ["varal_luzes", "l", 0.6, 2.72, 0]] },
  { parede: 1, piso: 1, pecas: [["cama", -3.1, -1.8, 0, 2], ["setup", 1.2, -2.75, 0, 0], ["cadeira_gamer", 1.2, -1.95, 4, 1], ["televisao", 3.65, 0.3, 6, 5], ["poltrona", 1.6, 0.4, 2, 2], ["tapete_redondo", 1.9, 0.3, 0, 2], ["planta", 3.5, -2.7, 0, 0], ["prateleira", "o", -1.9, 1.7, 0], ["quadro_bola", "n", 0, 1.8, 4], ["bola_grande", 0.2, 1.9, 0, 1], ["cadeira", -3.2, 1.6, 1, 2]] },
]

/** Every seat and bed of a list of floor pieces ({ id, x, z, g }), in their order: the page and the server count the same. */
export function assentosDe(pecas) {
  const lugares = []
  for (const p of pecas) {
    const k = CATALOGO[p.id], a = (p.g ?? 0) * (Math.PI / 4), em = (x, z) => ({ x: p.x + x * Math.cos(a) + z * Math.sin(a), z: p.z - x * Math.sin(a) + z * Math.cos(a) })
    for (const [x, z, g, alto, borda] of k.senta ?? []) lugares.push({ ...em(x, z), giro: a + g, alto, ...(borda && { borda }), texto: "Sentar" })
    if (k.deita) lugares.push({ ...em(k.deita[0], k.deita[1]), giro: a, alto: k.deita[2], deita: true, texto: "Deitar", r: 1.7 })
  }
  return lugares
}
