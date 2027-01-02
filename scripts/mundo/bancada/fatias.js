// An island's mesh in pieces of some metres, so what's behind the camera, or out of the sun's reach, isn't drawn: whole, a
// phone ran through 3 to 4 million triangles a picture, and that, not the pixels, was what it spent its time on. The pieces
// keep the file's own small numbers, four to a corner (the three the file has is a shape Direct3D converts at every draw),
// and the page lets go of its copy once the card has it.
//   const pedacos = fatiar(malha, { lado, soltar })   → meshes in the same place, under the same parent; `malha` is gone
import * as THREE from "three"

const POUCO = 20000, MIGALHA = 1500 // triangles: what isn't worth cutting, and what isn't worth a piece of its own
function largar() { this.array = null }
const cru = (a) => a.isInterleavedBufferAttribute ? [a.data.array, a.data.stride, a.offset] : [a.array, a.itemSize, 0]

export function fatiar(malha, { lado = 20, soltar = true } = {}) {
  const g = malha.geometry, ix = g.index?.array, pai = malha.parent
  const nomes = ["position", "normal", "color", "uv"].filter((n) => g.attributes[n]), de = nomes.map((n) => cru(g.attributes[n]))
  if (!ix || !pai) return [malha]
  const T = ix.length / 3, nv = g.attributes.position.count, [P, passo, des] = de[0]
  // which piece each triangle is in, by its first corner
  const grupo = new Uint16Array(T), n = []
  if (T > POUCO) {
    const inteiro = g.attributes.position.normalized ? { 2: 32767, 1: 127 }[P.BYTES_PER_ELEMENT] : 1, k = malha.scale.x / inteiro / lado, ids = new Map()
    for (let t = 0; t < T; t++) {
      const o = ix[t * 3] * passo + des, c = (Math.floor(P[o] * k) + 64) * 128 + Math.floor(P[o + 2] * k) + 64
      let i = ids.get(c); if (i === undefined) { ids.set(c, (i = n.length)); n.push(0) }
      grupo[t] = i; n[i]++
    }
    const migalhas = n.length, para = n.map((q, i) => (q < MIGALHA ? migalhas : i)); let junto = 0
    for (let i = 0; i < migalhas; i++) if (n[i] < MIGALHA) { junto += n[i]; n[i] = 0 }
    n.push(junto); for (let t = 0; t < T; t++) grupo[t] = para[grupo[t]]
  } else n.push(T)
  const inicio = [0]; for (const q of n) inicio.push(inicio.at(-1) + q)
  const ordem = new Uint32Array(T), vai = inicio.slice(); for (let t = 0; t < T; t++) ordem[vai[grupo[t]]++] = t
  const novo = new Int32Array(nv), dono = new Int32Array(nv).fill(-1), velhos = new Uint32Array(nv), r = []
  for (let i = 0; i < n.length; i++) {
    if (!n[i]) continue
    const I = new Uint32Array(n[i] * 3); let q = 0
    for (let j = 0; j < n[i]; j++) for (let c = 0; c < 3; c++) { const v = ix[ordem[inicio[i] + j] * 3 + c]; if (dono[v] !== i) { dono[v] = i; novo[v] = q; velhos[q++] = v } I[j * 3 + c] = novo[v] }
    const geo = new THREE.BufferGeometry()
    nomes.forEach((nome, k) => {
      const a = g.attributes[nome], [A, s, o] = de[k], m = a.itemSize, w = m === 3 && A.BYTES_PER_ELEMENT < 4 ? 4 : m, v = new A.constructor(q * w)
      for (let j = 0; j < q; j++) for (let c = 0, d = velhos[j] * s + o; c < m; c++) v[j * w + c] = A[d + c]
      geo.setAttribute(nome, new THREE.BufferAttribute(v, w, a.normalized))
    })
    geo.setIndex(new THREE.BufferAttribute(q < 65536 ? Uint16Array.from(I) : I, 1))
    geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.3 / malha.scale.x // the wind moves its leaves a little
    if (soltar) for (const a of [geo.index, ...Object.values(geo.attributes)]) a.onUpload(largar)
    const o = new THREE.Mesh(geo, malha.material); o.name = malha.name; o.userData = malha.userData
    o.position.copy(malha.position); o.quaternion.copy(malha.quaternion); o.scale.copy(malha.scale); pai.add(o); r.push(o)
  }
  malha.removeFromParent(); g.dispose()
  return r
}
