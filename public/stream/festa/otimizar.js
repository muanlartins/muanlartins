// What makes a character cheap enough for a house full of them (festa.html). A kit character is its parts, each a
// skinned mesh with a skeleton of its own over the same bones (12 to 18 skeletons a character): three.js computes
// and uploads each skeleton's matrices every frame, so 30 guests were ~480 uploads a frame. Here every part of a
// character is bound to one skeleton (the one with the most bones), its skin indices rewritten to that skeleton's
// order, when its bones are the same objects in the same rest; a part that isn't (its own bones) keeps its own.
import * as THREE from "three"

const PERTO = 1e-4

function mesmoRepouso(a, b) {
  const x = a.elements, y = b.elements
  for (let i = 0; i < 16; i++) if (Math.abs(x[i] - y[i]) > PERTO) return false
  return true
}

export function unificarEsqueleto(raiz) {
  const malhas = []
  raiz.traverse((o) => o.isSkinnedMesh && malhas.push(o))
  if (malhas.length < 2) return { antes: malhas.length, depois: malhas.length }
  const esqueletos = [...new Set(malhas.map((m) => m.skeleton))]
  const mestre = esqueletos.reduce((a, b) => (b.bones.length > a.bones.length ? b : a))
  const indice = new Map(mestre.bones.map((b, i) => [b, i]))
  for (const m of malhas) {
    const s = m.skeleton
    if (s === mestre) continue
    // every bone of its skeleton in the master's, with the same rest
    const mapa = new Int32Array(s.bones.length)
    let ok = true
    for (let i = 0; i < s.bones.length && ok; i++) {
      const j = indice.get(s.bones[i])
      if (j === undefined || !mesmoRepouso(s.boneInverses[i], mestre.boneInverses[j])) ok = false
      else mapa[i] = j
    }
    if (!ok) continue
    const si = m.geometry.attributes.skinIndex
    // the geometry may be shared with another character's part: rewrite a copy
    const geo = m.geometry.clone()
    const novo = new Uint16Array(si.count * 4)
    for (let k = 0; k < si.count; k++) for (let c = 0; c < 4; c++) novo[k * 4 + c] = mapa[si.getComponent(k, c)]
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(novo, 4))
    m.geometry = geo
    m.bind(mestre, m.bindMatrix)
  }
  const depois = new Set(malhas.map((m) => m.skeleton)).size
  return { antes: esqueletos.length, depois }
}
