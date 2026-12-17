// The furniture kit (festa/kit/: Kenney's Furniture Kit 2.0, CC0, LICENSE-kenney.txt): its pieces as geometry for
// casa.js, which merges them with the rest of the house by colour (one mesh per colour, one outline), so a room full
// of furniture still costs a few draw calls. Each piece comes in metres (ESCALA_KIT: Kenney's wall is 1.29 high, ours
// 2.7), its footprint centred on (0, 0) and its feet at y 0, every part by the kit's material name, so a placement can
// paint it in the house's palette (CORES_KIT, or its own `cores`).
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js"

export const ESCALA_KIT = 2.1
const BASE = new URL("./kit/", import.meta.url)

// the kit's materials in the toon's flat colours (warm wood, cool metals, the brand's blues for fabric)
export const CORES_KIT = {
  wood: "#d99a62",
  woodDark: "#9a6a43",
  metal: "#c3cdd6",
  metalDark: "#3d4656",
  metalMedium: "#6b7a86",
  metalLight: "#eef1f6",
  carpet: "#2f55c9",
  carpetWhite: "#f4f5f7",
  carpetBlue: "#85a7ff",
  carpetDarker: "#001447",
  glass: "#bfe3f2",
  lamp: "#ffe39a",
  plant: "#4caf6a",
  fur: "#a87a4c",
  _defaultMat: "#e9eefc",
}

const cache = new Map()
const carregador = new GLTFLoader()

// One piece: [{ geo, contorno, mat }] (geo with its hard normals for the toon, contorno the same surface welded with
// smooth normals, so the outline pushed along them has no cracks at the corners), and its size { w, h, d }
function preparar(gltf) {
  const raiz = gltf.scene
  raiz.scale.setScalar(ESCALA_KIT)
  raiz.updateMatrixWorld(true)
  const caixa = new THREE.Box3().setFromObject(raiz)
  const centro = new THREE.Vector3((caixa.min.x + caixa.max.x) / 2, caixa.min.y, (caixa.min.z + caixa.max.z) / 2)
  const partes = []
  raiz.traverse((o) => {
    if (!o.isMesh) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    const grupos = o.geometry.groups.length ? o.geometry.groups : [{ start: 0, count: o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count, materialIndex: 0 }]
    for (const gr of grupos) {
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      if (o.geometry.groups.length) {
        // only this group's triangles
        const ini = gr.start, n = gr.count
        const novo = new THREE.BufferGeometry()
        for (const k of ["position", "normal"]) {
          const a = g.attributes[k]
          novo.setAttribute(k, new THREE.BufferAttribute(a.array.slice(ini * 3, (ini + n) * 3), 3))
        }
        g = novo
      }
      for (const k of Object.keys(g.attributes)) if (!["position", "normal"].includes(k)) g.deleteAttribute(k)
      g.applyMatrix4(o.matrixWorld)
      g.translate(-centro.x, -centro.y, -centro.z)
      const soPos = new THREE.BufferGeometry()
      soPos.setAttribute("position", g.attributes.position.clone())
      const contorno = mergeVertices(soPos, 1e-3)
      contorno.computeVertexNormals()
      const mat = mats[gr.materialIndex ?? 0]?.name ?? "_defaultMat"
      partes.push({ geo: g, contorno, mat })
    }
  })
  return { partes, w: caixa.max.x - caixa.min.x, h: caixa.max.y - caixa.min.y, d: caixa.max.z - caixa.min.z }
}

export async function carregarKit(nomes) {
  await Promise.all(
    [...new Set(nomes)].filter((n) => !cache.has(n)).map(async (n) => {
      const gltf = await carregador.loadAsync(new URL(`${n}.glb`, BASE).href)
      cache.set(n, preparar(gltf))
    }),
  )
  return cache
}

export const peca = (nome) => cache.get(nome)

// How high a piece's surface is at (x, z) of its own footprint (a seat's cushion, a table's top): where someone sits
// or something stands on it, found by a ray down onto it
const raio = new THREE.Raycaster()
const malhas = new Map()
export function alturaEm(nome, x, z) {
  if (!malhas.has(nome)) {
    const g = new THREE.Group()
    for (const pt of peca(nome).partes) g.add(new THREE.Mesh(pt.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))
    g.updateMatrixWorld(true)
    malhas.set(nome, g)
  }
  raio.set(new THREE.Vector3(x, 10, z), new THREE.Vector3(0, -1, 0))
  return raio.intersectObject(malhas.get(nome), true)[0]?.point.y ?? 0
}
