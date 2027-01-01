// The party house's doors, in place of the ones baked standing open in the middle of their doorways (which the walls, going
// down for the camera, cut into stumps): each opens away from whoever comes and closes after them, and a frame goes down whole
// with its wall. Also a sill under every doorway, where the island's grass showed between two rooms' floors.
//   const portas = trocarPortas(casa, tinta) ; portas.livre(x, z) → a doorway's own floor ; portas.passo(seg, pessoas, aoMexer)
// In the house's own metres (scripts/festa/blender: frente.py, sala.py, cozinha.py, varanda.py, jogos.py).
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

const E = 0.14 // a wall's thickness
/** `em`: the doorway's middle; `ao`: the wall runs along x or z; `folha`: its door; `mata`: where the baked leaf stood. */
const VAOS = [
  { em: [15.15, 6.43], ao: "x", w: 1.6, h: 2.4, folha: "ipe", piso: "pedra", mata: [14.3, 5.0, 16.0, 7.9] },
  { em: [15, 13.93], ao: "x", w: 1.3, h: 2.4, folha: "ipe", piso: "pedra", mata: [14.25, 12.6, 15.75, 15.3] },
  { em: [16.93, 7.05], ao: "z", w: 1, h: 2.1, folha: "mel", piso: "pedra" },
  { em: [28.8, 31.07], ao: "x", w: 1, h: 2.15, folha: "mel", piso: "mel" },
  { em: [32.07, 23.2], ao: "z", w: 0.8, h: 2.1, folha: "mel", piso: "pedra" },
  { em: [12.07, 10.8], ao: "z", w: 1.8, h: 2.2, piso: "mel" },
  { em: [16.93, 9.3], ao: "z", w: 1.8, h: 2.3, piso: "mel" },
  { em: [15, 0.09], ao: "x", w: 1.28, h: 1.8, folha: "portao", mata: [14.2, -0.02, 15.75, 1.5] },
]
const COR = { ipe: [0.43, 0.24, 0.17], mel: [0.72, 0.45, 0.25], pedra: [0.8, 0.77, 0.74], ferro: [0.17, 0.16, 0.22], ripa: [0.5, 0.3, 0.2], latao: [0.86, 0.66, 0.3] }
/** A box in its colour, lit as the bake is: its top bright, its sides by where they look. */
function caixa(w, h, d, x, y, z, cor, k = 1) {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), n = g.attributes.normal, v = new Float32Array(n.count * 3); g.deleteAttribute("uv")
  for (let i = 0; i < n.count; i++) { const l = k * (0.86 + n.getY(i) * 0.14 + n.getX(i) * 0.05 - n.getZ(i) * 0.05); for (let j = 0; j < 3; j++) v[i * 3 + j] = Math.min(1, COR[cor][j] * l) }
  g.setAttribute("color", new THREE.BufferAttribute(v, 3)); return g
}
/** A leaf from its hinge at x = 0 to x = w. */
function folha(tipo, w, h) {
  const p = []
  if (tipo === "portao") {
    for (const y of [0.06, h - 0.05]) p.push(caixa(w, 0.05, 0.05, w / 2, y, 0, "ferro")); for (const x of [0.025, w - 0.025]) p.push(caixa(0.05, h, 0.05, x, 0, 0, "ferro"))
    const n = Math.floor((w - 0.1) / 0.11); for (let i = 0; i < n; i++) p.push(caixa(0.06, h - 0.2, 0.035, 0.05 + ((i + 0.5) * (w - 0.1)) / n, 0.1, 0, "ripa", 0.94 + (i % 3) * 0.05))
  } else {
    const n = Math.round(w / 0.17); for (let i = 0; i < n; i++) p.push(caixa(w / n - 0.008, h - 0.03, 0.045, ((i + 0.5) * w) / n, 0.015, 0, tipo, 0.95 + ((i * 7) % 3) * 0.05)) // planks
    p.push(caixa(w - 0.01, h - 0.05, 0.03, w / 2, 0.025, 0, tipo, 0.62))
  }
  for (const s of [1, -1]) p.push(caixa(0.03, tipo === "ipe" ? 0.9 : 0.16, 0.03, w - 0.11, tipo === "ipe" ? 0.7 : 0.98, s * 0.055, "latao"))
  return mergeGeometries(p)
}

export function trocarPortas(casa, tinta) {
  // the baked doors and frames out: every triangle wholly inside a doorway, but what lies flat on the floor
  const fora = VAOS.flatMap((v) => { const [x, z] = v.em, a = v.w / 2 + 0.11, b = E / 2 + 0.07, h = v.h + 0.13; return [v.folha === "portao" ? null : v.ao === "x" ? [x - a, z - b, x + a, z + b, h] : [x - b, z - a, x + b, z + a, h], v.mata && [...v.mata, h]].filter(Boolean) })
  const P = new THREE.Vector3(), feitas = new Set(); casa.grupo.updateMatrixWorld(true)
  casa.grupo.traverse((o) => {
    if (!o.isMesh || !/^moveis(\.\d+)?$/.test(o.name) || feitas.has(o.geometry)) return
    feitas.add(o.geometry); const g = o.geometry, i = g.index, p = g.attributes.position, em = new Int8Array(p.count).fill(-1), chata = new Uint8Array(p.count), fica = []
    for (let k = 0; k < p.count; k++) { P.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld); chata[k] = P.y < 0.055 ? 1 : 0; em[k] = P.y < -0.1 ? -1 : fora.findIndex(([a, b, c, d, h]) => P.x > a && P.x < c && P.z > b && P.z < d && P.y < h) }
    for (let k = 0; k < i.count; k += 3) { const [a, b, c] = [i.getX(k), i.getX(k + 1), i.getX(k + 2)]; if (em[a] >= 0 && em[b] >= 0 && em[c] >= 0 && !(chata[a] && chata[b] && chata[c])) continue; fica.push(a, b, c) }
    g.setIndex(fica)
  })
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true }), grupo = new THREE.Group(); grupo.name = "portas"; casa.grupo.add(grupo)
  const peca = (g, pai) => { const m = new THREE.Mesh(g, mat), c = new THREE.Mesh(g, tinta); m.add(c); pai.add(m); return m }
  const portas = VAOS.map((v) => {
    const raiz = new THREE.Group(), sobe = new THREE.Group(), [x, z] = v.em; raiz.position.set(x, 0, z); raiz.rotation.y = v.ao === "z" ? Math.PI / 2 : 0; raiz.add(sobe); grupo.add(raiz)
    if (v.piso) raiz.add(new THREE.Mesh(caixa(v.w, 0.03, E + 0.14, 0, -0.012, 0, v.piso), mat))
    if (v.folha !== "portao") { const c = v.folha === "ipe" ? "ipe" : "mel", f = E + 0.07; peca(mergeGeometries([caixa(0.07, v.h, f, -v.w / 2 + 0.01, 0, 0, c), caixa(0.07, v.h, f, v.w / 2 - 0.01, 0, 0, c), caixa(v.w + 0.05, 0.07, f, 0, v.h - 0.03, 0, c)]), sobe) }
    const gira = new THREE.Group(), w = v.w - (v.folha === "portao" ? 0.02 : 0.1); gira.position.x = -w / 2; sobe.add(gira); if (v.folha) peca(folha(v.folha, w, v.h - 0.04), gira)
    const parede = casa.corte.paredes.find((p) => x > p.x0 - 0.2 && x < p.x1 + 0.2 && z > p.z0 - 0.2 && z < p.z1 + 0.2 && (p.x1 - p.x0 > p.z1 - p.z0) === (v.ao === "x"))
    return { ...v, sobe, gira, parede, a: 0, va: 0, quer: 0 }
  })
  return {
    livre: (x, z) => portas.some((p) => { const a = Math.abs((p.ao === "x" ? x : z) - p.em[p.ao === "x" ? 0 : 1]), b = Math.abs((p.ao === "x" ? z : x) - p.em[p.ao === "x" ? 1 : 0]); return a < p.w / 2 - 0.05 && b < (p.mata ? 1.3 : 0.3) }),
    /** `pessoas`: who's about, in the house's metres. */
    passo(seg, pessoas, aoMexer) {
      for (const p of portas) {
        const baixa = p.parede?.baixa ?? 0; p.sobe.visible = baixa < 0.9; p.sobe.scale.y = Math.max(0.02, 1 - baixa)
        if (!p.folha) continue
        let perto = null, d0 = p.quer ? 1.75 : 1.45
        for (const q of pessoas) { const d = Math.hypot(q.x - p.em[0], q.z - p.em[1]); if (d < d0) { d0 = d; perto = q } }
        // away from whoever comes: decided when it's shut, kept while anyone is in it
        if (perto && !p.quer) { const lado = p.ao === "x" ? perto.z - p.em[1] : perto.x - p.em[0]; p.quer = lado > 0 ? 1.5 : -1.5; if (Math.abs(p.a) < 0.1) aoMexer?.(p, true) }
        else if (!perto && p.quer) { p.quer = 0; aoMexer?.(p, false) }
        for (let t = Math.min(seg, 0.1); t > 0; t -= 0.02) { const k = Math.min(t, 0.02); p.va += ((p.quer - p.a) * (p.quer ? 46 : 20) - p.va * (p.quer ? 10.5 : 8.5)) * k; p.a += p.va * k }
        p.gira.rotation.y = p.a
      }
    },
  }
}
