// The arcade's machines (fliperama.js), one a game, in the order they stand: the body's colour and the sign's second one.
// A game without a line here still gets a machine, in the colours of RESTO. Its screen plays `<id>.webp`, 16 frames of the
// game itself in a 4 × 4 sheet (scripts/jogos/telas.mjs films them); without one, its name.
export const MAQUINAS = {
  quiz: { cor: "#2f6bff", luz: "#ffd23e" },
  jokenpo: { cor: "#e8413c", luz: "#ffe9b0" },
  bomba: { cor: "#ff8a24", luz: "#3a1470" },
  faroeste: { cor: "#a8612c", luz: "#ffd98a" },
  danca: { cor: "#d63fd0", luz: "#7df3ff" },
  desenho: { cor: "#22b8a6", luz: "#fff3c4" },
  stop: { cor: "#f2c21a", luz: "#c3202c" },
  ultimodepe: { cor: "#e84f8e", luz: "#c9ffe6" },
  damas: { cor: "#3f9a55", luz: "#ffe2a8" },
  maldade: { cor: "#8f1d3f", luz: "#ffd166" },
}
const RESTO = [["#7a5cff", "#ffe27a"], ["#1fa4d8", "#fff0c0"], ["#5fae2e", "#fff0c0"]]
const ordem = Object.keys(MAQUINAS)
/** These games as they stand along the wall: [{ id, cor, luz }]. */
export function enfileirar(ids) {
  const lugar = (id) => (ordem.indexOf(id) + 1 || ordem.length + 1)
  return [...ids]
    .sort((a, b) => lugar(a) - lugar(b) || a.localeCompare(b))
    .map((id, i) => ({ id, ...(MAQUINAS[id] ?? { cor: RESTO[i % 3][0], luz: RESTO[i % 3][1] }) }))
}

/** Where `n` machines stand, all in the picture: in a shallow arc, its ends coming forward and turned to the middle. */
export function arco(n) {
  const passo = Math.min(1.85, 13.2 / Math.max(1, n - 1))
  return Array.from({ length: n }, (_, i) => {
    const x = (i - (n - 1) / 2) * passo
    return { x, z: -2.75 + 0.022 * x * x, giro: -x * 0.042 }
  })
}

// ---------- where people stand: a staggered grid between the machines and the camera ----------
export const ATRAS = -1.25 // the row right by the machines
const FILAS = 5
const DX = 0.95
const DZ = 0.8
/** The voters' places and, nearer to the camera, those of whoever hasn't picked. */
export function celulas() {
  const l = []
  for (let f = 0; f < FILAS; f++) for (let i = -9; i <= 9; i++) l.push({ x: (i + (f % 2) / 2) * DX, z: ATRAS + f * DZ, voto: true })
  for (let f = 0; f < 2; f++) for (let i = -4; i <= 4; i++) l.push({ x: (i + (f % 2) / 2) * 1.02, z: 5.3 - f, voto: false })
  return l.map((c, i) => ({ ...c, i }))
}
/** The free place nearest to machine `m` ({ x, z }), or to the middle of those who haven't picked (null). */
export function melhorCelula(livres, m) {
  let melhor = null
  let menor = Infinity
  for (const c of livres) {
    const d = m ? (c.voto ? Math.abs(c.x - m.x) * 1.5 + Math.max(0, c.z - ATRAS) + (c.z < m.z + 1.25 ? 50 : 0) : 100 + Math.abs(c.x)) : c.voto ? 100 + Math.abs(c.x) - c.z : Math.abs(c.x) + (5.5 - c.z) * 1.6
    if (d < menor) [menor, melhor] = [d, c]
  }
  return melhor
}
