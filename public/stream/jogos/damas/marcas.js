// The two sides of the draughts: their colours and the marks pressed on the caps (scripts/jogos/aderecos/tampinhas.py),
// drawn the same on the table, on the flat board and on the phones. Each mark is a polygon round its middle, y up, the
// cap 1 across (0.5 is its edge).

/** `nome` for what's said about them, `tinta` the cap's paint, `marca` the mark's colour. Player 0, then 1. */
export const CORES = [
  { nome: "#ffc53d", tinta: "#f7a91b", marca: "#0c1f6b" },
  { nome: "#ff6b6b", tinta: "#c81f2d", marca: "#fff3dc" },
]
/** The board's two kinds of square. */
export const CASAS = { clara: "#ead8b4", escura: "#3f5c9c", ultima: "#a3bdf6" }
const ESTRELA = Array.from({ length: 10 }, (_, k) => {
  const [a, r] = [Math.PI / 2 + (k * Math.PI) / 5, k % 2 ? 0.1 : 0.22]
  return [+(Math.cos(a) * r).toFixed(3), +(Math.sin(a) * r).toFixed(3)]
})
const RAIO = [[0.05, 0.22], [-0.136, -0.02], [-0.02, -0.02], [-0.065, -0.22], [0.136, 0.05], [0.02, 0.05], [0.107, 0.22]]
export const MARCAS = [ESTRELA, RAIO]
export const COROA = [[-0.18, -0.13], [-0.215, 0.12], [-0.1, 0.015], [0, 0.18], [0.1, 0.015], [0.215, 0.12], [0.18, -0.13]]
