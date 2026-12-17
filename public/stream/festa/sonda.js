// A ray straight down onto the baked house, without three.js's Raycaster: that one tries every triangle of a mesh, and
// a room's furniture is one mesh of 200k+ triangles, so the online rings' floor (destaque.js, every few steps of
// whoever walks) and the seats' front edge (sentar.js, up to 40 rays a seat) froze the party 0.3–0.6 s at a time
// (measured 2026-12-15, 100 guests). Here the triangles that face up are put once in a grid seen from above, and a
// probe only tries the few under its point.
//
// criarSonda(malhas, { celula }) → { abaixo(x, z, deY) }: the highest surface at (x, z) at or under deY (as a ray from
// deY down would hit first), or null.
const CELULA = 0.5

export function criarSonda(malhas, { celula = CELULA } = {}) {
  const pontos = [] // world positions, 9 floats per triangle
  const baldes = new Map()
  const chave = (i, j) => i * 100003 + j
  for (const m of malhas) {
    m.updateWorldMatrix(true, false)
    const g = m.geometry, pos = g.attributes.position, idx = g.index
    const e = m.matrixWorld.elements
    const n = idx ? idx.count : pos.count
    const w = new Float32Array(pos.count * 3)
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v)
      w[v * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]
      w[v * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
      w[v * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
    }
    for (let k = 0; k < n; k += 3) {
      const a = (idx ? idx.getX(k) : k) * 3, b = (idx ? idx.getX(k + 1) : k + 1) * 3, c = (idx ? idx.getX(k + 2) : k + 2) * 3
      const ax = w[a], ay = w[a + 1], az = w[a + 2], bx = w[b], by = w[b + 1], bz = w[b + 2], cx = w[c], cy = w[c + 1], cz = w[c + 2]
      // facing up (the side a ray from above meets; walls and undersides never are)
      const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az)
      if (ny <= 1e-9) continue
      const t = pontos.length / 9
      pontos.push(ax, ay, az, bx, by, bz, cx, cy, cz)
      const i0 = Math.floor(Math.min(ax, bx, cx) / celula), i1 = Math.floor(Math.max(ax, bx, cx) / celula)
      const j0 = Math.floor(Math.min(az, bz, cz) / celula), j1 = Math.floor(Math.max(az, bz, cz) / celula)
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const kk = chave(i, j)
          let l = baldes.get(kk)
          if (!l) baldes.set(kk, (l = []))
          l.push(t)
        }
    }
  }
  const P = new Float32Array(pontos)
  return {
    abaixo(x, z, deY = Infinity) {
      const l = baldes.get(chave(Math.floor(x / celula), Math.floor(z / celula)))
      if (!l) return null
      let melhor = -Infinity
      for (const t of l) {
        const o = t * 9
        const ax = P[o], az = P[o + 2], bx = P[o + 3], bz = P[o + 5], cx = P[o + 6], cz = P[o + 8]
        // barycentric in the plan
        const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
        if (Math.abs(d) < 1e-12) continue
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d
        const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue
        const y = u * P[o + 1] + v * P[o + 4] + (1 - u - v) * P[o + 7]
        if (y <= deY && y > melhor) melhor = y
      }
      return melhor === -Infinity ? null : melhor
    },
  }
}
