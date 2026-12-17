// The party's rooms (festa.html, and the Sala dock's Festa tab, which has no three.js): each one's rectangle on the
// floor in metres, x to the east, z to the back of the plot (the street at z < 0, the yard at z > 16).
export const COMODOS = [
  { id: "sala", nome: "Sala", x0: 0, z0: 0, x1: 12, z1: 8, piso: "#c99a6b" },
  { id: "cozinha", nome: "Cozinha", x0: 12, z0: 0, x1: 24, z1: 8, piso: "#e9eefc" },
  { id: "jogos", nome: "Salão de jogos", x0: 0, z0: 8, x1: 12, z1: 16, piso: "#3d5fc4" },
  { id: "varanda", nome: "Varanda", x0: 12, z0: 8, x1: 24, z1: 16, piso: "#cfc6b8" },
  { id: "piscina", nome: "Piscina", x0: -6, z0: 16, x1: 13, z1: 34, piso: "#7cc46a", fora: true },
  { id: "pista", nome: "Pista de dança", x0: 13, z0: 16, x1: 30, z1: 34, piso: "#7cc46a", fora: true },
]
export const comodoEm = (x, z) => COMODOS.find((c) => x >= c.x0 && x < c.x1 && z >= c.z0 && z < c.z1) ?? null
export const LIMITES = { x0: -6, z0: -5, x1: 30, z1: 34 }
export const ENTRADA = { x: 10.5, z: -3.5 } // on the street, before the front door

// The baked house's (festa/casa_assada.js; stage 7 of festa/_projeto, 2026-12-15), festa.html's own unless ?casa=velha.
// The first that holds a point is its room (the lavabo sits in the kitchen's corner, the garden round the house), and
// `ir` is where the dock's button walks him to. Kept here, with no three.js, for the dock.
export const COMODOS_ASSADOS = [
  { id: "lavabo", nome: "Lavabo", x0: 17, z0: 5, x1: 20, z1: 8, piso: "#9cc7b4", ir: [18.5, 6.5] },
  { id: "sala", nome: "Sala", x0: 3, z0: 6.5, x1: 12, z1: 14, piso: "#c99a6b", ir: [7.5, 10] },
  { id: "hall", nome: "Hall", x0: 12, z0: 6.4, x1: 17, z1: 14, piso: "#d8c7a8", ir: [14.5, 10] },
  { id: "cozinha", nome: "Cozinha", x0: 17, z0: 5, x1: 32, z1: 14, piso: "#e9e2d4", ir: [24, 9] },
  { id: "varanda", nome: "Varanda", x0: 3, z0: 14, x1: 32, z1: 19, piso: "#c46a45", ir: [10, 16.5] },
  { id: "jogos", nome: "Salão de jogos", x0: 23, z0: 21, x1: 35, z1: 31, piso: "#b98d63", ir: [29, 26] },
  { id: "piscina", nome: "Piscina", x0: 0, z0: 19, x1: 22, z1: 33, piso: "#dfcfae", fora: true, ir: [13, 31] },
  { id: "pista", nome: "Pista de dança", x0: 4, z0: 33, x1: 22, z1: 43, piso: "#7cc46a", fora: true, ir: [13.5, 37] },
  { id: "quintal", nome: "Quintal", x0: 22, z0: 31, x1: 37, z1: 43, piso: "#7cc46a", fora: true, ir: [30, 37] },
  { id: "garagem", nome: "Garagem", x0: 0, z0: 0, x1: 8, z1: 6.5, piso: "#bdbdb4", fora: true, ir: [4, 3] },
  { id: "jardim", nome: "Jardim", x0: -1, z0: -1, x1: 37, z1: 19, piso: "#7cc46a", fora: true, ir: [10, 3] },
  { id: "rua", nome: "Calçada", x0: -8, z0: -12, x1: 44, z1: -1, piso: "#e8e2d6", fora: true, ir: [15, -3] },
]
export const comodoAssadoEm = (x, z) => COMODOS_ASSADOS.find((c) => x >= c.x0 && x < c.x1 && z >= c.z0 && z < c.z1) ?? null
export const LIMITES_ASSADOS = { x0: -8, z0: -8, x1: 38, z1: 43 }
// on the pavement, before the open pedestrian gate
export const ENTRADA_ASSADA = { x: 15, z: -2.6 }
