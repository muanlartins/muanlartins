// What the Sala de Análise reads off a replay (RLR's: typed arrays per frame, metres, Blue's goal at -z), as plain
// numbers. It measures; whoever judges is Luan.
const SUPERSONICO = 22 // m/s
const LADO = 40.96, FUNDO = 51.2

export function quadroEm(times, t) {
  let a = 0, b = times.length - 1
  if (t <= times[0]) return 0
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (times[m] <= t) a = m
    else b = m
  }
  return a
}

/** Whether the ball is in play at frame `i` (between a kickoff's go and the goal that ends it), as a mask. */
export function emJogo(r) {
  const m = new Uint8Array(r.times.length)
  for (const k of r.kickoffs) {
    const gol = r.goals.find((g) => g.time > k.go)
    const ate = gol ? gol.time : Infinity
    for (let i = quadroEm(r.times, k.go); i < m.length && r.times[i] <= ate; i++) m[i] = 1
  }
  return m
}

const vel = (c, i) => Math.hypot(c.vel[i * 3], c.vel[i * 3 + 1], c.vel[i * 3 + 2])
const dist = (c, b, i) => Math.hypot(c.pos[i * 3] - b.pos[i * 3], c.pos[i * 3 + 1] - b.pos[i * 3 + 1], c.pos[i * 3 + 2] - b.pos[i * 3 + 2])

/** A player's match in numbers. */
export function exames(r, quem) {
  const c = r.cars[quem], jogo = emJogo(r)
  let tempo = 0, boost = 0, seco = 0, v = 0, sup = 0, ataque = 0, perto = 0, ultimo = 0
  const time = r.cars.filter((x) => x.team === c.team)
  for (let i = 0; i < r.times.length - 1; i++) {
    const dt = r.times[i + 1] - r.times[i]
    if (!jogo[i] || !c.present[i] || dt > 0.5) continue
    tempo += dt
    boost += c.boost[i] * dt
    if (c.boost[i] < 1) seco += dt
    const s = vel(c, i)
    v += s * dt
    if (s >= SUPERSONICO) sup += dt
    if ((c.team ? -1 : 1) * c.pos[i * 3 + 2] > 0) ataque += dt
    if (r.ball.present[i]) {
      const d = dist(c, r.ball, i)
      const ordem = time.filter((x) => x !== c && x.present[i] && dist(x, r.ball, i) < d).length
      if (ordem === 0) perto += dt
      if (ordem === time.length - 1) ultimo += dt
    }
  }
  const pct = (x) => Math.round((x / tempo) * 100)
  return {
    boost: Math.round(boost / tempo), seco: pct(seco), velocidade: Math.round((v / tempo) * 3.6), supersonico: pct(sup), ataque: pct(ataque), primeiro: pct(perto), ultimo: pct(ultimo),
    toques: (r.contacts ?? []).filter((t) => t.car === quem).length, gols: r.goals.filter((g) => g.scorer === c.name).length, demolido: r.demos.filter((d) => d.victim === c.name).length,
  }
}

/** One moment: each car's boost, speed, distance to the ball, and its place in its team by that distance. */
export function raioX(r, t) {
  const i = quadroEm(r.times, t)
  const out = r.cars.map((c, k) => ({ k, time: c.team, vivo: !!c.present[i], boost: Math.round(c.boost[i]), kmh: Math.round(vel(c, i) * 3.6), dist: dist(c, r.ball, i) }))
  for (const o of out) o.homem = 1 + out.filter((x) => x.time === o.time && x.vivo && x.dist < o.dist).length
  return out
}

/** Where a player spent the match: a grid nx (along the pitch, Blue's goal first) × nz, blurred, 0…1. */
export function calor(r, quem, nx = 128, nz = 104) {
  const c = r.cars[quem], jogo = emJogo(r)
  let g = new Float32Array(nx * nz)
  for (let i = 0; i < r.times.length - 1; i++) {
    const dt = r.times[i + 1] - r.times[i]
    if (!jogo[i] || !c.present[i] || dt > 0.5) continue
    const x = Math.min(nx - 1, Math.max(0, Math.floor(((c.pos[i * 3 + 2] + FUNDO) / (2 * FUNDO)) * nx)))
    const z = Math.min(nz - 1, Math.max(0, Math.floor(((-c.pos[i * 3] + LADO) / (2 * LADO)) * nz)))
    g[z * nx + x] += dt
  }
  const R = 9, S = 3.8, nucleo = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * S * S)))
  for (const eixo of [0, 1]) {
    const s = new Float32Array(nx * nz)
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
      let a = 0
      for (let k = -R; k <= R; k++) {
        const xx = eixo ? x : x + k, zz = eixo ? z + k : z
        if (xx >= 0 && xx < nx && zz >= 0 && zz < nz) a += g[zz * nx + xx] * nucleo[k + R]
      }
      s[z * nx + x] = a
    }
    g = s
  }
  // the top: the 99.5th percentile, so one spot stood on for long doesn't flatten the rest
  const topo = Float32Array.from(g).sort()[Math.floor(g.length * 0.995)] || 1
  return { nx, nz, g: g.map((v) => Math.min(1, v / topo)) }
}
