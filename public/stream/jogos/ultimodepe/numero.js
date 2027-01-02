// The number on the chest and the back: a cloth laid on the jacket, bending with it. criarNumeros(c) → { numerar(a, n), descartar() }
import { limitar } from "../cena3d.js"

export const num = (n) => String(n).padStart(2, "0")

export function criarNumeros(c) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const placas = new Map()
  function placa(n) {
    if (!placas.has(n)) {
      const t = document.createElement("canvas")
      t.width = 256
      t.height = 160
      const g = t.getContext("2d")
      g.fillStyle = "#f8f6ee"
      g.fillRect(0, 0, 256, 160)
      g.fillStyle = "#14172b"
      g.font = '700 128px "Space Grotesk", sans-serif'
      g.textAlign = "center"
      g.textBaseline = "middle"
      g.fillText(num(n), 128, 88)
      const x = new THREE.CanvasTexture(t)
      x.colorSpace = THREE.SRGBColorSpace
      x.anisotropy = 4
      placas.set(n, new THREE.MeshBasicMaterial({ map: x, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    }
    return placas.get(n)
  }
  const raio = new THREE.Raycaster()
  function numerar(a, n) {
    if (a.numero === n) return
    a.numero = n
    if (a.numeros) return a.numeros.forEach((m) => (m.material = placa(n)))
    const peito = a.raiz.getObjectByName("J_Bip_C_UpperChest")
    if (!peito) return
    a.numeros = []
    a.raiz.updateMatrixWorld(true)
    const malhas = []
    a.raiz.traverse((o) => o.isMesh && o.visible && !a.cascas.includes(o) && o.geometry.attributes.position && malhas.push(o))
    const g = a.raiz.rotation.y
    const centro = peito.getWorldPosition(V(0, 0, 0))
    const direita = V(Math.cos(g), 0, -Math.sin(g))
    for (const s of [1, -1]) {
      const frente = V(Math.sin(g) * s, 0, Math.cos(g) * s)
      // laid on the jacket: each of its columns sits on the cloth in front of it, so it bends with the chest
      const w = 0.25
      const h = 0.156
      const geo = new THREE.PlaneGeometry(w, h, 6, 4)
      const p = geo.attributes.position
      const alto = centro.y - 0.05
      const fundo = []
      for (let i = 0; i < p.count; i++) {
        raio.set(centro.clone().addScaledVector(direita, s * p.getX(i)).addScaledVector(frente, 1.5).setY(alto + p.getY(i)), frente.clone().negate())
        raio.far = 1.5
        fundo.push(raio.intersectObjects(malhas, false)[0]?.distance ?? null)
      }
      const perto = Math.min(...fundo.filter((d) => d !== null), 1.4)
      for (let i = 0; i < p.count; i++) p.setZ(i, -limitar((fundo[i] ?? perto + 0.05) - perto, 0, 0.16))
      geo.computeVertexNormals()
      const m = new THREE.Mesh(geo, placa(n))
      m.position.copy(centro).addScaledVector(frente, 1.5 - perto + 0.014)
      m.position.y = alto
      m.rotation.y = g + (s < 0 ? Math.PI : 0)
      c.cena.add(m)
      m.updateMatrixWorld(true)
      peito.attach(m)
      a.numeros.push(m)
    }
  }
  return {
    numerar,
    descartar() {
      for (const m of placas.values()) m.map.dispose(), m.dispose()
    },
  }
}
