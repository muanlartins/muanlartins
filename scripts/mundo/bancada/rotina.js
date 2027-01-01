// What the residents do all day, in the world with or without a live: a walk to somewhere, a while there, another walk.
// It's worked out from the clock and who they are, so everybody sees the same without anyone sending anything.
//
//   const r = criarRotina({ chao, lugares, achar }) ; r.agora(k, segundos) → { x, z, giro, clipe, velocidade, alto, fala } | null
import { ASSENTOS, MIRANTE } from "../servidor/lugares.js"

const VEZ = 78 // seconds at each place, the walk there included
const PASSO = 1.15 // metres a second, a stroll
const conta = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }

/** `lugares`: [{ x, z, giro, clipes, alto?, fala? }], pairs who talk side by side in the list. `achar(de, para, cb)`. */
export function criarRotina({ lugares, achar, quantos }) {
  const S = lugares.length, rumos = new Map()
  // nobody shares a place: everybody moves on by the same stride through a shuffled list, two by two so talkers stay together
  const pares = Array.from({ length: Math.floor(S / 2) }, (_, i) => i).sort((a, b) => conta(a, 7) - conta(b, 7))
  const P = pares.length, salto = [7, 11, 13, 5, 3].find((n) => P % n) ?? 1
  const lugarDe = (k, vez) => lugares[pares[(((Math.floor(k / 2) * 3) % P) + Math.floor(k / 2 / P) + vez * salto) % P] * 2 + (k % 2)]
  const rumo = (a, b) => {
    const n = a.n + ">" + b.n
    if (!rumos.has(n)) {
      const r = { pts: null }; rumos.set(n, r)
      achar([a.x, a.z], [b.x, b.z], (pts) => {
        if (!pts) { r.pts = [[b.x, b.z]]; r.ate = [0]; r.semCaminho = true; return } // no way there: they are simply there already
        pts = [[a.x, a.z], ...pts.slice(1, -1), [b.x, b.z]]
        r.ate = pts.map(() => 0); for (let i = 1; i < pts.length; i++) r.ate[i] = r.ate[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
        r.pts = pts
      })
    }
    return rumos.get(n)
  }
  lugares.forEach((l, n) => (l.n = n))
  return {
    quantos: Math.min(quantos ?? S, P * 2),
    agora(k, s) {
      const meu = s + (k % 2 ? 0.8 : 0) + conta(k >> 1, 3) * VEZ // couples go together, each couple in its own time
      const vez = Math.floor(meu / VEZ), t = meu - vez * VEZ, de = lugarDe(k, vez - 1), para = lugarDe(k, vez), r = rumo(de, para)
      if (t > VEZ - 12) rumo(para, lugarDe(k, vez + 1)) // the next way, before it's needed
      if (!r.pts) return { x: de.x, z: de.z, giro: de.giro, clipe: "em_pe", alto: 0, parado: true, pensando: true }
      const L = r.ate.at(-1), v = Math.max(PASSO, L / (VEZ * 0.7)), d = t * v // whoever goes far hurries
      if (d < L) {
        let i = 1; while (i < r.ate.length - 1 && r.ate[i] < d) i++
        const [a, b] = [r.pts[i - 1], r.pts[i]], f = (d - r.ate[i - 1]) / Math.max(1e-6, r.ate[i] - r.ate[i - 1])
        return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, giro: Math.atan2(b[0] - a[0], b[1] - a[1]), clipe: v > 1.9 ? "correr" : "andar", velocidade: v, alto: 0, fim: [para.x, para.z] }
      }
      const espera = t - L / v, c = para.clipes, clipe = c[Math.floor(conta(k, vez) * c.length)]
      const fala = para.fala && Math.floor(s / 3.4 + (k >> 1)) % 2 === k % 2
      return { x: para.x, z: para.z, giro: para.giro, clipe: para.fala && !fala && clipe === "conversar" ? "em_pe" : clipe, alto: para.alto ?? 0, base: para.base, parado: true, fala, espera, sentado: para.sentado, fim: [para.x, para.z], pula: r.semCaminho }
    },
  }
}

const rad = (g) => (g * Math.PI) / 180
/** The places of the first two islands: `rua(x, z)` turns the neighbourhood's own metres into the world's. */
export function lugaresDoMundo({ chao, rua, giroDaRua }) {
  const out = []
  const par = (a, b) => { const [A, B] = [a, b].map((l) => { const c = l.sentado ? [l.x, l.z] : chao.perto(l.x, l.z, 2); return c && { ...l, x: c[0], z: c[1] } }); if (A && B) out.push(A, B) }
  const conversa = (x, z, g = 0, d = 0.46) => { const a = rad(g), X = Math.sin(a) * d, Z = Math.cos(a) * d; par({ x: x + X, z: z + Z, giro: a + Math.PI, clipes: ["conversar"], fala: true }, { x: x - X, z: z - Z, giro: a, clipes: ["conversar"], fala: true }) }
  const sozinhos = (x, z, g, clipes, d = 0.9) => { const a = rad(g), X = Math.cos(a) * d, Z = -Math.sin(a) * d; par({ x: x + X, z: z + Z, giro: a, clipes }, { x: x - X, z: z - Z, giro: a + 0.3, clipes }) }
  const naPraca = (g, r) => [Math.sin(rad(g)) * r, Math.cos(rad(g)) * r]
  const quieto = ["em_pe", "trocar_peso", "no_telefone", "beber"], festa = ["danca", "passinho", "bater_palmas"]
  const s = assentos({ rua, giroDaRua })
  for (let i = 0; i + 1 < s.length; i += 2) par({ ...s[i], sentado: true, clipes: ["sentado_falando", "sentado_quieto"], fala: true }, { ...s[i + 1], sentado: true, clipes: ["sentado_quieto", "sentado_falando"], fala: true })
  conversa(...naPraca(20, 6.4), 40); conversa(...naPraca(285, 5.9), 100); conversa(...naPraca(200, 7.4), 10); conversa(...naPraca(100, 5.4), 70); conversa(...naPraca(345, 8.2), 150)
  sozinhos(...naPraca(150, 5.9), 330, festa); sozinhos(...naPraca(222, 9.3), 219, quieto); sozinhos(...naPraca(137, 9.6), 138, ["em_pe", "trocar_peso"]); sozinhos(...naPraca(44, 10.9), 44, quieto, 0.7); sozinhos(...naPraca(180, 10.4), 180, ["em_pe", "trocar_peso"])
  sozinhos(...naPraca(0, 15.5), 20, quieto); conversa(...naPraca(8, 20.5), 60); sozinhos(...naPraca(262, 15), 80, quieto)
  const r2 = (x, z, g) => { const [X, Z] = rua(x, z); return [X, Z, g + (giroDaRua * 180) / Math.PI] }
  { const [x, z, g] = r2(-20, -3.1, 90); conversa(x, z, g) } { const [x, z, g] = r2(-7.2, 3.1, 90); conversa(x, z, g) } { const [x, z, g] = r2(-14.2, -4.9, 0); sozinhos(x, z, g, quieto, 0.5) }
  { const [x, z, g] = r2(8.6, 4.6, 120); conversa(x, z, g) } { const [x, z, g] = r2(8.2, -4.8, 300); sozinhos(x, z, g, festa) } { const [x, z, g] = r2(-4.8, 4.9, 180); sozinhos(x, z, g, quieto, 0.5) } { const [x, z, g] = r2(-26, -0.9, 270); sozinhos(x, z, g, ["em_pe", "trocar_peso"]) }
  return out
}
/** The high island's places (blender/mirante.py), for whoever lives up there. */
export function lugaresDoMirante({ chao }) {
  const out = [], M = MIRANTE, s = assentos().filter((a) => a.base)
  const par = (a, b) => { const [A, B] = [a, b].map((l) => { const c = l.sentado ? [l.x, l.z] : chao.perto(l.x + M.x, l.z + M.z, 2); return c && { ...l, x: c[0], z: c[1] } }); if (A && B) out.push(A, B) }
  const conversa = (x, z, g, d = 0.46) => { const a = rad(g), X = Math.sin(a) * d, Z = Math.cos(a) * d; par({ x: x + X, z: z + Z, giro: a + Math.PI, clipes: ["conversar"], fala: true }, { x: x - X, z: z - Z, giro: a, clipes: ["conversar"], fala: true }) }
  const juntos = (x, z, g, clipes, d = 0.7) => { const a = rad(g), X = Math.cos(a) * d, Z = -Math.sin(a) * d; par({ x: x + X, z: z + Z, giro: a, clipes }, { x: x - X, z: z - Z, giro: a, clipes }) }
  for (let i = 0; i + 1 < s.length; i += 2) par({ ...s[i], sentado: true, clipes: ["sentado_falando"], fala: true }, { ...s[i + 1], sentado: true, clipes: ["sentado_quieto"], fala: true })
  juntos(-11.6, 13.4, 0, ["em_pe", "trocar_peso"], 0.55); juntos(3.1, 8.9, 0, ["em_pe", "trocar_peso", "no_telefone"], 0.6) // over the rail, over the bridge
  conversa(-9.3, 3.6, 30); conversa(8.2, -6.2, 100); juntos(12.1, 1.4, 270, ["danca", "passinho", "bater_palmas"], 0.9); conversa(1, -9, 60)
  return out
}
/** Every seat of the islands, two by two: the benches round the square. `alto`: how far the sole is off the floor. */
export function assentos() {
  const out = []
  for (const g of [40, 118, 240, 305, 325]) {
    const a = rad(g), bx = Math.sin(a) * 9.2, bz = Math.cos(a) * 9.2, ux = Math.cos(a), uz = -Math.sin(a)
    for (const l of [-0.4, 0.4]) out.push({ x: bx + ux * l - Math.sin(a) * 0.02, z: bz + uz * l - Math.cos(a) * 0.02, giro: a + Math.PI, alto: 0.17, banco: g })
  }
  for (const b of ASSENTOS) if (b.y && !b.lugar) out.push({ x: b.x, z: b.z, giro: b.giro, alto: 0.18, base: b.y - 0.18 })
  return out
}
