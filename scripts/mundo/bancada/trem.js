// The sky train as it's seen: where each of servidor/trens.js's trains is on the track, coming out of the light at a
// station and going back into it. With no server this page keeps the rules itself.
//   const trem = await criarTrem({ cena, ler, url, vestir, mats }) ; trem.passo(segundos) ; trem.situar(lista) (the server's)
//   trem.daqui(x, z) → from a platform: the train, a free seat · trem.assento(lugar) → { x, y, z, giro } · trem.viagem(lugar)
import * as THREE from "three"
import { CARROS, PARADAS, TRENS, Trens, dura } from "../servidor/trens.js"
import { queAbrem } from "./visual.js"

const VAO = 3.72, RAMPA = 0.26, LADO = 1.25 // from carriage to carriage; the part of a ride spent starting, and stopping; how far aside one passes another
const LUGARES = [[0.5, 0.4], [0.5, -0.4], [-0.98, 0.4], [-0.98, -0.4]] // a carriage's seats, x ahead
/** How far a ride is at `k` of its time: it starts and stops softly. */
const andou = (k) => { const v = 1 / (1 - RAMPA); return k <= 0 ? 0 : k >= 1 ? 1 : k < RAMPA ? (v * k * k) / (2 * RAMPA) : k > 1 - RAMPA ? 1 - (v * (1 - k) ** 2) / (2 * RAMPA) : v * (k - RAMPA / 2) }

export async function criarTrem({ cena, ler, url, vestir, mats }) {
  const [linha, loco, carro] = await Promise.all([fetch(url).then((r) => r.json()), ler("trem-loco"), ler("trem-carro")])
  const { pontos, total, paradas, altura } = linha, N = pontos.length, passoM = total / N, onde = paradas.map((p) => p.em * passoM)
  vestir(loco); vestir(carro)
  const regras = new Trens(), ocupado = new Set(), nome = (l) => `${l.t}/${l.c}/${l.a}`
  const trens = Array.from({ length: TRENS }, (_, t) => {
    const abre = { value: new THREE.Vector2(t < 3 ? 0 : 1, 5) }, meus = queAbrem(mats, abre), g = [loco.clone(), ...Array.from({ length: CARROS }, () => carro.clone())]
    for (const o of g) { o.traverse((m) => { if (m.isMesh) m.material = meus[m.name.replace(/^m_/, "")] ?? meus.solido }); o.visible = t < 3; cena.add(o) }
    return { g, abre, s: onde[Math.min(t, 2)], v: 0, lado: 0, some: t < 3 ? 0 : 1, pos: g.map(() => ({ x: 0, y: 0, z: 0, giro: 0, sobe: 0 })) }
  })
  const em = (s, o) => {
    const k = ((((s % total) + total) % total) / passoM), i = Math.floor(k), f = k - i, a = pontos[i % N], b = pontos[(i + 1) % N]
    o.x = a[0] + (b[0] - a[0]) * f; o.z = a[1] + (b[1] - a[1]) * f; o.y = a[2] + (b[2] - a[2]) * f
    return o
  }
  /** The short way from one stop to another, in metres: below zero, against the track's order. */
  const entre = (a, b) => { const d = (onde[b] - onde[a] + total) % total; return d > total / 2 ? d - total : d }
  const longe = (a, b) => { const d = Math.abs(a - b) % total; return Math.min(d, total - d) }
  const F = {}, T = {}
  let agora = 0, antes = null, remoto = false
  const cheio = (t) => [...ocupado].some((n) => n.startsWith(t + "/"))
  return {
    trens, ocupado, nome, paradas, regras, aoChegar: null, aoPartir: null,
    get remoto() { return remoto },
    situar(lista) { remoto = true; regras.ler(lista, agora) },
    /** Somebody aboard picks where to (with a server, it's asked there). */
    partir: (t, para) => regras.partir(t, para, agora),
    passo(seg) {
      const dt = Math.min(0.1, Math.max(0, seg - (antes ?? seg))); antes = agora = seg
      if (!remoto) for (const e of regras.passo(seg, cheio)) { if (e.chegou !== undefined) this.aoChegar?.(e.chegou, e.em); if (e.partiu !== undefined) this.aoPartir?.(e.partiu) }
      trens.forEach((tr, t) => {
        const r = regras.t[t], era = tr.s; tr.some = Math.min(1, Math.max(0, tr.some + (r ? -dt : dt) / 0.9))
        if (r) { const d = r.de ?? r.em; tr.rumo = r.para === undefined ? 0 : Math.sign(entre(d, r.para)); tr.s = onde[d] + (r.para === undefined ? 0 : entre(d, r.para) * andou((seg - r.parte) / dura(d, r.para))) }
        else tr.rumo = 0
        tr.v = dt ? Math.abs(tr.s - era) / dt : 0; if (tr.v > 40) tr.v = 0
      })
      trens.forEach((tr, t) => {
        // one going by another steps aside, each to its own right; by one that's stopped, away from the platform
        let quer = 0
        if (regras.t[t]?.de !== undefined) trens.forEach((o, i) => { if (i === t || !regras.t[i]) return; const d = longe(tr.s, o.s); if (d > 27) return; const r = regras.t[i]; if (r.de === undefined) { if (r.em !== regras.t[t].para && r.em !== regras.t[t].de) quer = -2 } else if (o.rumo !== tr.rumo) quer = quer || tr.rumo })
        tr.lado += Math.max(-dt * 2.4, Math.min(dt * 2.4, quer * LADO - tr.lado))
        tr.abre.value.x = tr.some
        tr.g.forEach((o, c) => { // the middle carriage is the one at the station's middle
          o.visible = tr.some < 1; o.traverse((m) => { if (m.isMesh && (m.name === "solido" || m.name === "m_solido")) m.castShadow = tr.some < 0.3 })
          const s = tr.s + (1 - c) * VAO, p = tr.pos[c]
          em(s + 0.95, F); em(s - 0.95, T)
          const dx = F.x - T.x, dz = F.z - T.z, L = Math.hypot(dx, dz)
          p.x = (F.x + T.x) / 2 - (dz / L) * tr.lado; p.z = (F.z + T.z) / 2 + (dx / L) * tr.lado; p.y = (F.y + T.y) / 2 + altura + Math.sin(seg * 2.1 + c) * 0.006 * Math.min(1, tr.v)
          p.giro = Math.atan2(dx, dz); p.sobe = Math.atan2(F.y - T.y, L); tr.abre.value.y = Math.max(...tr.pos.map((q) => q.y)) + 3.6
          o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.giro - Math.PI / 2, p.sobe, "YXZ")
        })
      })
    },
    /** Where whoever has that seat is now; `giro` looks ahead. */
    assento({ t, c, a }) {
      const p = trens[t].pos[c + 1], [ax, az] = LUGARES[a], s = Math.sin(p.giro), k = Math.cos(p.giro)
      return { x: p.x + s * ax - k * az, z: p.z + k * ax + s * az, y: p.y + 0.43 + Math.sin(p.sobe) * ax, giro: p.giro, v: trens[t].v }
    },
    some: ({ t }) => trens[t].some > 0.5,
    /** The station it's at, or null on the way. */
    parada: ({ t }) => regras.aberto(t),
    /** Its ride: { de, para, parte (seconds to leave, below zero on the way), chega, rumo, k }; `para` undefined while nobody picked. */
    viagem({ t }) { const r = regras.t[t]; if (!r) return null; const de = r.de ?? r.em; return r.para === undefined ? { de } : { de, para: r.para, parte: r.parte - agora, chega: r.chega - agora, rumo: trens[t].rumo, k: Math.max(0, (agora - r.parte) / (r.chega - r.parte)) } },
    dura,
    /** From a platform: the train that waits there and its nearest free seat. */
    daqui(x, z) {
      const i = onde.findIndex((s) => { em(s, F); return Math.hypot(F.x - x, F.z - z) < 6.2 }); if (i < 0) return null
      const t = regras.t.findIndex((r) => r?.em === i); if (t < 0) return { parada: i, lugar: null }
      let melhor = null, m = Infinity
      for (let c = 0; c < CARROS; c++) for (let a = 0; a < 4; a++) { const l = { t, c, a }; if (ocupado.has(nome(l))) continue; const q = this.assento(l), d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; melhor = l } }
      return { parada: i, t, lugar: melhor, para: regras.t[t].para, parte: regras.t[t].parte - agora }
    },
  }
}
export { PARADAS }
