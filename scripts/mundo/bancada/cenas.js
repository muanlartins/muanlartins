// The live's places as islands of the world (mundo/ilhas.md): no door that takes one elsewhere. Each has its ground and
// its building, seen from afar; the room itself is brought while somebody comes near, and the building opens from the roof
// down as one steps on its doorstep, so the way in is only walking. Far off, a ground is its light version (blender/longe.sh),
// without grass; the whole one comes as somebody gets close.
//   const cenas = criarCenas({...}) ; cenas.chegar() (grounds and buildings) ; cenas.passo(dt, eu, camera) ; cenas.aqui → the
//   place one is in, or null ; cenas.em(x, z) → the place whose light falls on that spot
import * as THREE from "three"
import { ILHAS, lugarEm } from "../servidor/lugares.js"
import { queAbrem } from "./visual.js"

const CHEIA = 42, VOLTA = 60 // metres from the island's edge: when its whole ground comes, and when the light one is back
const JA = 4 // metres: while the world is still arriving, only what one is standing at comes whole; the rest waits its turn
const PERTO = 26, LONGE = 90 // metres from the building's edge: when its room is fetched, and when it's no longer drawn
export function criarCenas({ inteiras = false, chegando = () => false, cena, trazer, aquecer, novo, criar, M, ler, alinhar, hora }) {
  let H = hora
  const todas = Object.entries(ILHAS).map(([id, i]) => {
    const raiz = new THREE.Group(); raiz.position.set(i.x, 0, i.z); cena.add(raiz)
    const chao = new THREE.Group(), leve = new THREE.Group(), cheio = new THREE.Group(); raiz.add(chao); chao.add(leve, cheio); cheio.visible = false
    return { id, ...i, raiz, chao, leve, cheio, inteira: null, casca: null, interior: null, pedido: null, abre: { value: new THREE.Vector2(0, i.altura) }, malhas: [] }
  })
  const por = Object.fromEntries(todas.map((c) => [c.id, c]))
  const beira = (c, x, z) => { if (c.aberto) return 1e9; const [a, b, d, e] = c.sala, X = x - c.origem[0], Z = z - c.origem[2]; return Math.hypot(Math.max(a - X, 0, X - d), Math.max(b - Z, 0, Z - e)) }
  async function vestirCasca(c) {
    if (c.id === "festa" || c.aberto) return // the party's house has its own walls and roof, which already step aside
    const o = await ler("casca-" + c.id), mats = queAbrem(M.de(0), c.abre)
    o.traverse((m) => { if (!m.isMesh) return; const n = m.name.replace(/^m_/, ""); alinhar(m.geometry); m.material = mats[n] ?? mats.solido; m.castShadow = ["solido", "vento"].includes(n); m.receiveShadow = n === "solido"; c.malhas.push(m) })
    o.position.set(c.origem[0] - c.x, 0, c.origem[2] - c.z); c.raiz.add(o); c.casca = o
  }
  const borda = (c, x, z) => { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); return d - d / Math.max(1e-6, Math.hypot(dx / c.rx, dz / c.rz)) }
  /** The whole ground, once; it takes the light one's place when it's all there. */
  const completar = (c) => (c.inteira ??= trazer("ilha-" + c.id, c.cheio, { quieta: true }).then(() => { c.pronta = true }).catch((e) => { console.warn(c.id, e.message); c.cheio.clear(); setTimeout(() => (c.inteira = null), 8000) }))
  /** The room, once: built apart and set in its place. */
  const buscar = (c) => (c.pedido ??= criar(c.id, { cena, origem: c.origem, area: c.sala }).then(async (I) => { I.sala.hora(H); I.sala.pousar(); I.sala.cena.visible = false; await aquecer?.(I.sala.cena); c.interior = I; novo?.(c, I); return I }).catch((e) => { console.warn(c.id, e.message); setTimeout(() => (c.pedido = null), 8000) }))
  let aqui = null, t = 0
  const r = {
    todas, por, buscar, completar,
    get aqui() { return aqui },
    /** Grounds and buildings, the nearest first. */
    async chegar({ x = 0, z = 0 } = {}) { for (const c of [...todas].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))) {
      await vestirCasca(c)
      if (inteiras || borda(c, x, z) < JA) { await completar(c); c.cheio.visible = true } // one is already there: straight to the whole one
      if (!c.pronta) await trazer("ilha-" + c.id, c.leve, { leve: true })
    } },
    /** A room still on its way: one waits at its door. */
    fechado(x, z) { const id = lugarEm(x, z); return Boolean(id) && id !== "festa" && !por[id].interior && beira(por[id], x, z) < 0.3 },
    em(x, z) { const id = lugarEm(x, z); return id && por[id].interior ? por[id] : null },
    hora(h) { H = h; for (const c of todas) c.interior?.sala.hora(h) },
    /** `eu`: who the picture follows; null on a film. */
    passo(dt, eu, camera) {
      t += dt
      const id = eu ? lugarEm(eu.x, eu.z) : null, c = id ? por[id] : null
      const cedo = chegando(), perto = cedo ? JA : PERTO, cheia = cedo ? JA : CHEIA
      const antes = aqui; aqui = c?.interior ? c : null
      if (antes && antes !== aqui) antes.interior.sair()
      for (const k of todas) {
        const d = Math.min(eu ? beira(k, eu.x, eu.z) : 1e9, beira(k, camera.position.x, camera.position.z))
        if (d < perto || (k.id === "festa" && d < perto * 2)) buscar(k)
        const e = Math.min(eu ? borda(k, eu.x, eu.z) : 1e9, borda(k, camera.position.x, camera.position.z))
        if (e < cheia && k.leve.children.length) completar(k)
        if (k.pronta) { const inteira = !k.leve.children.length || e < (k.cheio.visible ? VOLTA : CHEIA); k.cheio.visible = inteira; k.leve.visible = !inteira }
        const quer = k === aqui ? 1 : 0, a = k.abre.value
        a.x = quer ? Math.min(1, a.x + dt / 0.75) : Math.max(0, a.x - dt / 0.6)
        if (k.casca) { k.casca.position.y = k.leve.visible ? k.leve.position.y : 0; k.casca.visible = a.x < 1 && k.chao.visible; for (const m of k.malhas) if (["m_solido", "solido", "m_vento", "vento"].includes(m.name)) m.castShadow = a.x < 0.25 }
        const I = k.interior; if (!I) continue
        I.sala.cena.visible = k.casca ? a.x > 0 : d < LONGE
        if (I.sala.cena.visible && dt) I.passo(camera, t, k === aqui ? eu : null)
      }
      return aqui
    },
  }
  return r
}
