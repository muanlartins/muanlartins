// Walking in the party's house (festa.html): a grid over the floor, each cell free or blocked by the house's boxes
// (casa.js's colisores, grown by a body's radius), A* over it with the path pulled straight where the line is free,
// and the push out of the boxes for whoever is steered by hand (Luan). Pure: no three.js.
export const CELULA_PADRAO = 0.4
export const RAIO_PADRAO = 0.32
export const CELULA = CELULA_PADRAO
export const RAIO = RAIO_PADRAO

// `opcoes.celula`/`opcoes.raio` change the grid's cell and the body's radius; `opcoes.solidos` (x, z pairs, a flat
// array) are points of the house's geometry (casa_assada.js reads them off the baked rooms) that block their cell and
// every cell within the radius
export function criarNav(colisores, { x0, z0, x1, z1 }, opcoes = {}) {
  const CELULA = opcoes.celula ?? CELULA_PADRAO
  const RAIO = opcoes.raio ?? RAIO_PADRAO
  const nx = Math.ceil((x1 - x0) / CELULA)
  const nz = Math.ceil((z1 - z0) / CELULA)
  const livre = new Uint8Array(nx * nz).fill(1)
  for (const c of colisores) {
    const i0 = Math.max(0, Math.floor((c.x0 - RAIO - x0) / CELULA))
    const i1 = Math.min(nx - 1, Math.floor((c.x1 + RAIO - x0) / CELULA))
    const j0 = Math.max(0, Math.floor((c.z0 - RAIO - z0) / CELULA))
    const j1 = Math.min(nz - 1, Math.floor((c.z1 + RAIO - z0) / CELULA))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) livre[j * nx + i] = 0
  }
  if (opcoes.solidos) {
    const bruto = new Uint8Array(nx * nz)
    const pts = opcoes.solidos
    for (let k = 0; k < pts.length; k += 2) {
      const i = Math.floor((pts[k] - x0) / CELULA), j = Math.floor((pts[k + 1] - z0) / CELULA)
      if (i >= 0 && j >= 0 && i < nx && j < nz) bruto[j * nx + i] = 1
    }
    // grown by the radius (a disc of cells)
    const r = Math.ceil(RAIO / CELULA - 0.25)
    const disco = []
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (Math.hypot(Math.max(0, Math.abs(di) - 0.5), Math.max(0, Math.abs(dj) - 0.5)) * CELULA < RAIO) disco.push([di, dj])
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        if (!bruto[j * nx + i]) continue
        for (const [di, dj] of disco) {
          const a = i + di, b = j + dj
          if (a >= 0 && b >= 0 && a < nx && b < nz) livre[b * nx + a] = 0
        }
      }
  }
  const celula = (x, z) => [Math.floor((x - x0) / CELULA), Math.floor((z - z0) / CELULA)]
  const centro = (i, j) => [x0 + (i + 0.5) * CELULA, z0 + (j + 0.5) * CELULA]
  const ok = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && livre[j * nx + i] === 1
  const andavel = (x, z) => ok(...celula(x, z))

  // the nearest free cell to a point (a seat inside the sofa's box is reached from in front of it)
  function maisPerto(x, z, raio = 8) {
    const [ci, cj] = celula(x, z)
    if (ok(ci, cj)) return [x, z]
    for (let r = 1; r <= raio; r++)
      for (let dj = -r; dj <= r; dj++)
        for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue
          if (ok(ci + di, cj + dj)) return centro(ci + di, cj + dj)
        }
    return null
  }

  // straight line over free cells (sampled at a third of a cell)
  function visivel(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az)
    const n = Math.ceil(d / (CELULA / 3))
    for (let k = 1; k < n; k++) if (!andavel(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false
    return true
  }

  // A* (8 neighbours, no corner cutting), then pulled straight
  function caminho(ax, az, bx, bz) {
    const a = maisPerto(ax, az), b = maisPerto(bx, bz)
    if (!a || !b) return null
    const [si, sj] = celula(...a), [gi, gj] = celula(...b)
    const N = nx * nz
    const g = new Float32Array(N).fill(Infinity)
    const de = new Int32Array(N).fill(-1)
    const fechado = new Uint8Array(N)
    const heap = [] // [f, idx]
    const push = (f, idx) => {
      heap.push([f, idx])
      let k = heap.length - 1
      while (k > 0) {
        const p = (k - 1) >> 1
        if (heap[p][0] <= heap[k][0]) break
        ;[heap[p], heap[k]] = [heap[k], heap[p]]
        k = p
      }
    }
    const pop = () => {
      const top = heap[0]
      const fim = heap.pop()
      if (heap.length) {
        heap[0] = fim
        let k = 0
        for (;;) {
          const l = 2 * k + 1, r = l + 1
          let m = k
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r
          if (m === k) break
          ;[heap[m], heap[k]] = [heap[k], heap[m]]
          k = m
        }
      }
      return top
    }
    const h = (i, j) => {
      const dx = Math.abs(i - gi), dz = Math.abs(j - gj)
      return Math.max(dx, dz) + 0.414 * Math.min(dx, dz)
    }
    const s = sj * nx + si, alvo = gj * nx + gi
    g[s] = 0
    push(h(si, sj), s)
    let achou = false
    while (heap.length) {
      const [, idx] = pop()
      if (fechado[idx]) continue
      if (idx === alvo) {
        achou = true
        break
      }
      fechado[idx] = 1
      const i = idx % nx, j = (idx - i) / nx
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue
          const ni = i + di, nj = j + dj
          if (!ok(ni, nj)) continue
          if (di && dj && (!ok(i + di, j) || !ok(i, j + dj))) continue
          const n = nj * nx + ni
          const custo = g[idx] + (di && dj ? 1.414 : 1)
          if (custo < g[n]) {
            g[n] = custo
            de[n] = idx
            push(custo + h(ni, nj), n)
          }
        }
    }
    if (!achou) return null
    const celulas = []
    for (let k = alvo; k !== -1; k = de[k]) celulas.push(k)
    celulas.reverse()
    const pts = celulas.map((k) => centro(k % nx, Math.floor(k / nx)))
    pts[0] = a
    pts[pts.length - 1] = b
    // pull it straight: from each point, the farthest one still in sight
    const reto = [pts[0]]
    let k = 0
    while (k < pts.length - 1) {
      let m = pts.length - 1
      while (m > k + 1 && !visivel(...pts[k], ...pts[m])) m--
      reto.push(pts[m])
      k = m
    }
    return reto
  }

  // push a circle of radius r at (x, z) out of every box: Luan's steps
  function empurrar(p, r = RAIO, ignorar = null) {
    // over the grid (the baked house): a step into a blocked cell slides along it, or stays where it was
    if (opcoes.solidos) {
      const antes = p.__nav ?? [p.x, p.z]
      // a box to ignore (the pool's edge, for Luan to walk in) is walkable, with the body's room round it
      const m = RAIO + CELULA
      const pode = (x, z) => andavel(x, z) || (ignorar && x > ignorar.x0 - m && x < ignorar.x1 + m && z > ignorar.z0 - m && z < ignorar.z1 + m)
      if (!pode(p.x, p.z)) {
        if (pode(antes[0], p.z)) p.x = antes[0]
        else if (pode(p.x, antes[1])) p.z = antes[1]
        else if (pode(antes[0], antes[1])) [p.x, p.z] = antes
        else {
          const m = maisPerto(p.x, p.z, 6)
          if (m) [p.x, p.z] = m
        }
      }
      p.__nav = [p.x, p.z]
    }
    for (const c of colisores) {
      if (c === ignorar) continue
      const cx = Math.max(c.x0, Math.min(p.x, c.x1))
      const cz = Math.max(c.z0, Math.min(p.z, c.z1))
      const dx = p.x - cx, dz = p.z - cz
      const d2 = dx * dx + dz * dz
      if (d2 >= r * r) continue
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2)
        p.x = cx + (dx / d) * r
        p.z = cz + (dz / d) * r
      } else {
        // inside: out by the nearest side
        const lados = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z]
        const m = lados.indexOf(Math.min(...lados))
        if (m === 0) p.x = c.x0 - r
        else if (m === 1) p.x = c.x1 + r
        else if (m === 2) p.z = c.z0 - r
        else p.z = c.z1 + r
      }
    }
    return p
  }

  // boxes that come and go (the birthday's table, aniversario.js): their cells blocked until the function it returns
  // is called
  function fechar(caixas) {
    const antes = new Map()
    for (const c of caixas) {
      const [i0, j0] = celula(c.x0 - RAIO, c.z0 - RAIO), [i1, j1] = celula(c.x1 + RAIO, c.z1 + RAIO)
      for (let j = Math.max(0, j0); j <= Math.min(nz - 1, j1); j++)
        for (let i = Math.max(0, i0); i <= Math.min(nx - 1, i1); i++) {
          const k = j * nx + i
          if (!antes.has(k)) antes.set(k, livre[k])
          livre[k] = 0
        }
    }
    return () => antes.forEach((v, k) => (livre[k] = v))
  }

  return { andavel, maisPerto, fechar, caminho, visivel, empurrar, nx, nz, celula: CELULA, livre, x0, z0 }
}
