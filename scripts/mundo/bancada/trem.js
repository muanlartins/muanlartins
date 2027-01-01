// The sky train: where it is comes from the clock alone, so everybody sees the same one and nobody sends anything.
//   const trem = await criarTrem({ cena, ler, vestir }) ; trem.passo(segundos) ; trem.perto(x, z, y) → a seat free, or when it comes
//   trem.assento(lugar) → { x, y, z, giro } of a seat now · trem.parado(lugar) → the stop it's at, or null

const V = 10, A = 1.7, PARA = 13, VAO = 3.72 // cruise m/s, how hard it starts and stops, seconds at a station, from carriage to carriage
export const TRENS = 2, CARROS = 2
const LUGARES = [[0.5, 0.4], [0.5, -0.4], [-0.98, 0.4], [-0.98, -0.4]] // a carriage's seats, x ahead

/** Metres gone after `t` seconds of a leg `L` long, and the speed. */
function trecho(t, L) {
  const ta = V / A, da = (V * V) / (2 * A), cruza = (L - 2 * da) / V, T = 2 * ta + cruza
  if (t < ta) return [(A * t * t) / 2, A * t]
  if (t < ta + cruza) return [da + V * (t - ta), V]
  const r = T - t; return [L - (A * r * r) / 2, A * r]
}
const dura = (L) => (2 * V) / A + (L - (V * V) / A) / V

export async function criarTrem({ cena, ler, url, vestir }) {
  const [linha, loco, carro] = await Promise.all([fetch(url).then((r) => r.json()), ler("trem-loco"), ler("trem-carro")])
  const { pontos, total, paradas, altura } = linha, N = pontos.length, passoM = total / N
  const onde = paradas.map((p) => p.em * passoM)
  const pernas = onde.map((a, i) => (onde[(i + 1) % onde.length] - a + total) % total)
  const ciclo = pernas.reduce((s, L) => s + dura(L) + PARA, 0)
  vestir(loco); vestir(carro)
  const trens = Array.from({ length: TRENS }, (_, t) => {
    const g = [loco.clone(), ...Array.from({ length: CARROS }, () => carro.clone())]
    for (const o of g) cena.add(o)
    return { g, fase: (t * ciclo) / TRENS, s: 0, v: 0, parada: null, falta: 0, pos: g.map(() => ({ x: 0, y: 0, z: 0, giro: 0, sobe: 0 })) }
  })
  const em = (s, o) => {
    const k = ((((s % total) + total) % total) / passoM), i = Math.floor(k), f = k - i, a = pontos[i % N], b = pontos[(i + 1) % N]
    o.x = a[0] + (b[0] - a[0]) * f; o.z = a[1] + (b[1] - a[1]) * f; o.y = a[2] + (b[2] - a[2]) * f
    return o
  }
  const F = {}, T = {}
  const ocupado = new Set() // "train/carriage/seat"
  const nome = (l) => `${l.t}/${l.c}/${l.a}`
  return {
    ciclo, trens, ocupado, nome, paradas,
    passo(seg) {
      for (const tr of trens) {
        let t = (seg + tr.fase) % ciclo, i = 0
        for (;; i++) {
          if (t < PARA) { tr.s = onde[i]; tr.v = 0; tr.parada = i; tr.falta = PARA - t; break }
          t -= PARA
          const T0 = dura(pernas[i])
          if (t < T0) { const [d, v] = trecho(t, pernas[i]); tr.s = onde[i] + d; tr.v = v; tr.parada = null; tr.proxima = (i + 1) % onde.length; tr.falta = T0 - t; break }
          t -= T0
        }
        tr.g.forEach((o, c) => { // the middle carriage is the one at the station's middle
          const s = tr.s + (1 - c) * VAO, p = tr.pos[c]
          em(s + 0.95, F); em(s - 0.95, T)
          p.x = (F.x + T.x) / 2; p.z = (F.z + T.z) / 2; p.y = (F.y + T.y) / 2 + altura + Math.sin(seg * 2.1 + c) * 0.006 * Math.min(1, tr.v)
          const dx = F.x - T.x, dz = F.z - T.z
          p.giro = Math.atan2(dx, dz); p.sobe = Math.atan2(F.y - T.y, Math.hypot(dx, dz))
          o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.giro - Math.PI / 2, p.sobe, "YXZ")
        })
      }
    },
    /** Where whoever has that seat is now; `giro` looks ahead. */
    assento({ t, c, a }) {
      const p = trens[t].pos[c + 1], [ax, az] = LUGARES[a], s = Math.sin(p.giro), k = Math.cos(p.giro)
      return { x: p.x + s * ax - k * az, z: p.z + k * ax + s * az, y: p.y + 0.43 + Math.sin(p.sobe) * ax, giro: p.giro, v: trens[t].v }
    },
    parada: ({ t }) => trens[t].parada,
    /** From a platform: the nearest free seat of a train that's stopped there, or how long until one comes. */
    daqui(x, z) {
      const i = onde.findIndex((s) => { em(s, F); return Math.hypot(F.x - x, F.z - z) < 6.2 }); if (i < 0) return null
      let melhor = null, m = 3.6, espera = Infinity, parado = false
      trens.forEach((tr, t) => {
        if (tr.parada !== i) { espera = Math.min(espera, tr.parada === null && tr.proxima === i ? tr.falta : Infinity); return }
        parado = true
        for (let c = 0; c < CARROS; c++) for (let a = 0; a < 4; a++) { const l = { t, c, a }; if (ocupado.has(nome(l))) continue; const q = this.assento(l), d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; melhor = l } }
      })
      return { parada: i, lugar: melhor, espera, parado }
    },
  }
}
