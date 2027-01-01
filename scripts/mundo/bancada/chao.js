// Where one can walk: a picture of the islands from above (scripts/mundo/assar/chao.js draws it), a cell every 20 cm, each
// with the floor's height or "no". No three.js here: the worker that finds the ways (rumos.js) reads it too.
// Over what nobody walks into, `cima` keeps how high its top is when a jump could land there: a rim, a bench, a hedge.
//   carregarChao(url) → { altura(x, z) | null, andar(pos, dx, dz), caminho(de, para), livre(x, z), teto(x, z) }
import { abrir } from "../assar/comum.js"
import { PISCINA, naPiscina } from "../servidor/lugares.js"

export const CEL = 0.2, CORPO = 0.26, DEGRAU = 0.25, PASSO_Y = 0.02, BASE_Y = -2
/** How high the feet of whoever swims are. */
export const NADANDO = PISCINA.agua - 0.62
export const AREA = { x0: -100, z0: -116, w: 210, d: 240 }
/** The high island: past this line to the north everything stands this much higher than the file says. */
export const ALTO = { z: -58, y: 9 }
const sobe = (z) => (z < ALTO.z ? ALTO.y : 0)

export async function carregarChao(url) {
  const { cab, bloco } = abrir(await (await fetch(url)).arrayBuffer())
  const { nx, nz } = cab
  const abre = async (n) => new Uint8Array(await new Response(new Blob([bloco(n)]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())
  return criarChao(nx, nz, await abre("chao"), await abre("teto"), cab.blocos?.cima ? await abre("cima") : null, true)
}
export function criarChao(nx, nz, chao, teto, cima = null, mundo = false) {
  const cel = (x, z) => { const i = Math.floor((x - AREA.x0) / CEL), j = Math.floor((z - AREA.z0) / CEL); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i }
  const ocupados = [] // what isn't in the models: { x, z, r }
  const livre = (x, z) => { const k = cel(x, z); return k >= 0 && chao[k] > 0 && !ocupados.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < o.r * o.r) }
  /** How walled in a spot is, 0 to 1, the cells' corners smoothed away: a slanting wall is a line, not a stair. */
  const muro = (x, z) => {
    const fx = (x - AREA.x0) / CEL - 0.5, fz = (z - AREA.z0) / CEL - 0.5, I = Math.round(fx), J = Math.round(fz); let s = 0, p = 0
    for (let j = J - 2; j <= J + 2; j++) for (let i = I - 2; i <= I + 2; i++) { const w = Math.max(0, 1 - Math.hypot(i - fx, j - fz) / 2.3); if (!w) continue; p += w; if (i < 0 || j < 0 || i >= nx || j >= nz || !chao[j * nx + i]) s += w }
    return s / p
  }
  const cabe = (x, z) => livre(x, z) || (muro(x, z) < 0.5 && !ocupados.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < o.r * o.r))
  const bruto = (k) => BASE_Y + (chao[k] - 1) * PASSO_Y
  // between cells the floor slopes, so steps and the bridge don't jolt
  const altura = (x, z) => {
    const fx = (x - AREA.x0) / CEL - 0.5, fz = (z - AREA.z0) / CEL - 0.5, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j
    let s = 0, p = 0
    for (const [q, w, k] of [[i, j, (1 - a) * (1 - b)], [i + 1, j, a * (1 - b)], [i, j + 1, (1 - a) * b], [i + 1, j + 1, a * b]]) { if (q < 0 || w < 0 || q >= nx || w >= nz || !chao[w * nx + q]) continue; s += bruto(w * nx + q) * k; p += k }
    return p > 0.01 ? s / p + sobe(z) : null
  }
  const perto = (x, z, raio = 3) => { // the nearest place to stand
    if (livre(x, z)) return [x, z]
    for (let r = CEL; r <= raio; r += CEL) for (let a = 0; a < 6.28; a += CEL / r) { const X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (livre(X, Z)) return [X, Z] }
    return null
  }
  const agua = (x, z) => mundo && naPiscina(x, z)
  /** What one's feet are on, a jump's landings and the pool too. */
  const pe = (x, z) => {
    if (agua(x, z)) return NADANDO
    const k = cel(x, z); if (k < 0) return null
    if (!chao[k] && cima?.[k]) return BASE_Y + (cima[k] - 1) * PASSO_Y + sobe(z)
    return altura(x, z)
  }
  return {
    agua, pe,
    /** Standing on what isn't floor. */
    emCima: (x, z) => { const k = cel(x, z); return k >= 0 && !chao[k] && Boolean(cima?.[k]) },
    /** A step in the air, in the water or over something: onto whatever isn't higher than the feet and a bit. */
    solto(p, dx, dz, folga = 0.25) {
      const ok = (x, z) => {
        const h = pe(x, z); if (h === null || h > p.y + folga || ocupados.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < o.r * o.r)) return false
        for (const [a, b] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) { const q = pe(x + a, z + b); if (q === null ? this.teto(x + a, z + b) > p.y + folga : q > p.y + folga) return false }
        return true
      }
      for (const [a, b] of [[dx, dz], [dx, 0], [0, dz]]) if ((a || b) && ok(p.x + a, p.z + b)) { p.x += a; p.z += b; return true }
      // squeezed already (a landing by a wall): any way that isn't deeper in
      const h = pe(p.x + dx, p.z + dz); if (!ok(p.x, p.z) && h !== null && h <= p.y + folga) { p.x += dx; p.z += dz; return true }
      return false
    },
    livre, altura, perto, ocupados, nx, nz, CEL,
    teto: (x, z) => { const k = cel(x, z); return k < 0 || !teto[k] ? 0 : teto[k] * 0.08 + sobe(z) },
    /** One step from `p` by (dx, dz): along what's in the way, and round it when it's small. True if it moved. */
    andar(p, dx, dz) {
      const aqui = altura(p.x, p.z), ok = (x, z) => { if (!cabe(x, z)) return false; const a = altura(x, z); return a !== null && (aqui === null || Math.abs(a - aqui) < DEGRAU) }
      const vai = (X, Z) => { if (!ok(p.x + X, p.z + Z)) return false; p.x += X; p.z += Z; return true }
      const d = Math.hypot(dx, dz); if (!d) return false
      const ux = dx / d, uz = dz / d, m = muro(p.x + dx, p.z + dz)
      if (m < 0.3) { p.lado = 0; if (vai(dx, dz)) return true }
      // the wall's own line there, whatever the cells' corners say
      const e = CEL * 0.75, gx = muro(p.x + e, p.z) - muro(p.x - e, p.z), gz = muro(p.x, p.z + e) - muro(p.x, p.z - e), g = Math.hypot(gx, gz)
      if (g > 0.02) {
        const nx = gx / g, nz = gz / g, f = ux * nx + uz * nz; let tx = ux - nx * f, tz = uz - nz * f; const t = Math.hypot(tx, tz)
        // the closer, the less of the step goes into the wall: one comes to lean along it, never bumps
        if (f > 0 && cabe(p.x + dx, p.z + dz)) { const q = f * Math.min(1, Math.max(0, (m - 0.3) / 0.18)); if (t > 0.26 || q < f * 0.9) { if (vai(dx - nx * d * q, dz - nz * d * q)) return true } }
        else if (f <= 0 && vai(dx, dz)) return true
        if (t > 0.26) { const k = d * Math.min(1, t * 1.12); tx *= k / t; tz *= k / t; for (const fora of [0, 0.25, 0.6]) if (vai(tx - nx * d * fora, tz - nz * d * fora)) return true }
      }
      // head on: round it if there's a way past within a step or so, else it's a wall
      for (const r of [0.35, 0.6, 0.85]) for (const l of p.lado ? [p.lado] : [1, -1]) if (ok(p.x + ux * 0.45 - uz * l * r, p.z + uz * 0.45 + ux * l * r) && ok(p.x - uz * l * r * 0.5, p.z + ux * l * r * 0.5))
        for (const a of [0.6, 1.1, 1.57, 1.9]) { const c = Math.cos(a), n = Math.sin(a) * l, k = 0.7; if (vai((dx * c - dz * n) * k, (dz * c + dx * n) * k)) { p.lado = l; return true } }
      if (vai(dx, dz)) return true
      // the nearest turn to either side that goes through
      for (const a of [0.35, 0.7, 1.05, 1.35]) for (const l of [1, -1]) { const c = Math.cos(a * l), n = Math.sin(a * l), k = Math.cos(a); if (vai((dx * c - dz * n) * k, (dx * n + dz * c) * k)) return true }
      return false
    },
    /** The way from one place to another, as points, or null. */
    caminho(de, para) {
      const fim = perto(para[0], para[1]), ini = perto(de[0], de[1]); if (!fim || !ini) return null
      const A = cel(...ini), B = cel(...fim), bx = B % nx, bz = (B / nx) | 0
      const g = new Map([[A, 0]]), veio = new Map(), heap = [[0, A]]
      const sobe = (v) => { heap.push(v); let i = heap.length - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q } }
      const tira = () => { const t = heap[0], u = heap.pop(); if (heap.length) { heap[0] = u; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m } } return t }
      const feito = new Set()
      while (heap.length) {
        const [, k] = tira(); if (k === B) break
        if (feito.has(k)) continue; feito.add(k)
        const i = k % nx, j = (k / nx) | 0
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
          if (!a && !b) continue
          const n = (j + b) * nx + i + a
          if (!chao[n] || (a && b && (!chao[j * nx + i + a] || !chao[(j + b) * nx + i]))) continue
          // away from walls when there's room
          let muro = 0; for (const [c, d] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!chao[(j + b + d) * nx + i + a + c]) muro += 0.35
          const v = g.get(k) + Math.hypot(a, b) + muro
          if (v < (g.get(n) ?? Infinity)) { g.set(n, v); veio.set(n, k); sobe([v + Math.hypot(i + a - bx, j + b - bz), n]) }
        }
      }
      if (A !== B && !veio.has(B)) return null
      const pts = []; for (let k = B; k !== undefined; k = veio.get(k)) pts.push([AREA.x0 + ((k % nx) + 0.5) * CEL, AREA.z0 + (((k / nx) | 0) + 0.5) * CEL])
      pts.reverse()
      // straight where nothing is in the way
      const reto = ([a, b], [c, d]) => { const n = Math.ceil(Math.hypot(c - a, d - b) / (CEL / 2)); for (let t = 1; t < n; t++) if (!livre(a + ((c - a) * t) / n, b + ((d - b) * t) / n)) return false; return true }
      const out = [pts[0]]; let i = 0
      while (i < pts.length - 1) { let j = Math.min(pts.length - 1, i + 60); while (j > i + 1 && !reto(pts[i], pts[j])) j--; out.push(pts[j]); i = j }
      return out
    },
  }
}
