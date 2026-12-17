// Export only the bodywork, in workshop centimetres. No face, textures or suspension.
import * as T from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"

// Proportions adapted from Jako’s CC BY 4.0 models. Sources in README.md.
const { clamp, smoothstep } = T.MathUtils

function modelar(o, modelo) {
  const buggy = modelo === "octane"
  const g = o.geometry.clone()
  // The GLBs quantize coordinates. Work in world-space floats before touching proportions.
  g.deleteAttribute("normal")
  const p = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  const v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(o.matrixWorld)
    const x = -v.z,
      y = v.y,
      z = v.x
    const cabine = buggy ? smoothstep(z, -27, 1) * (1 - smoothstep(Math.abs(x), 17, 26)) : 1
    const largo = buggy ? 1 + 0.41 * smoothstep(y, 25, 32) * cabine : 1
    const h = y + clamp(y - 31, 0, 15) * cabine * (buggy ? 0.72 : 0.44)
    p.setXYZ(
      i,
      x * largo,
      h + (buggy ? 1.73 : 1.49),
      z * 0.93 + (buggy ? 0 : clamp(y - 34, 0, 12) * 0.25 * smoothstep(z, -5, 3)),
    )
  }
  return g.setAttribute("position", p)
}

function extrair(geo, nome, tinta) {
  const p = geo.attributes.position
  const v = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)])
  const f = geo.index ? Array.from(geo.index.array) : v.map((_, i) => i)
  return { nome, tinta, v, f }
}

window.pronto = (async () => {
  const carros = {}
  for (const id of ["octane", "fennec"]) {
    const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/models/" + id + ".glb")
    scene.updateMatrixWorld(true)
    carros[id] = []
    scene.traverse((o) => {
      if (!o.isMesh) return
      const nome = o.material.name
      if (/_(Rim|Tread)$/.test(nome)) return
      carros[id].push(extrair(modelar(o, id), nome, nome.endsWith("_Body") ? 0 : nome === "Headlights" ? 2 : 1))
    })
  }
  return JSON.stringify(carros)
})().catch((e) => "ERRO " + e.stack)
