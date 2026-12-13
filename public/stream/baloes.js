// Several chat balloons on screen at once, none over another (Luan, 2026-12-13: "quando 2 da arquibancada falam juntos
// os textos competem e 1 some"; until then the Cinema, the Aula and the Terapia kept one balloon, and a new line wiped
// the one being read). Each page still places its own balloons by its characters' heads; these only keep them apart.

/** How many lines show at once; past it, the oldest goes. */
export const MAX_BALOES = 3

const cobre = (x, y, w, h, o, folga) => x < o.x + o.w + folga && x + w + folga > o.x && y < o.y + o.h + folga && y + h + folga > o.y

/**
 * Each box in turn (the first ones keep their places, so give the oldest first and nothing that's being read jumps)
 * goes to the free height nearest the one it wants, over or under the boxes already placed, within [topo, base].
 * caixas: [{ x, y, w, h }] in px, top-left, changed in place.
 */
export function separarBaloes(caixas, { topo = 0, base = Infinity, folga = 8 } = {}) {
  const postas = []
  for (const c of caixas) {
    const dentro = (y) => Math.max(topo, Math.min(base - c.h, y))
    const candidatos = [c.y]
    for (const o of postas) candidatos.push(o.y - c.h - folga, o.y + o.h + folga)
    const livres = candidatos.map(dentro).filter((y) => !postas.some((o) => cobre(c.x, y, c.w, c.h, o, folga)))
    if (livres.length) c.y = livres.reduce((a, b) => (Math.abs(b - c.y) < Math.abs(a - c.y) ? b : a))
    postas.push(c)
  }
  return caixas
}
