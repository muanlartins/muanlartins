// The live's baked places brought into the world (festa.js, ginasio.js): their colours in the world's values, and the line
// between the camera and whoever it follows kept clear.
//   const tons = noMundo(grupo, alinhar)                → the materials, each with its own colour in userData.cor
//   const vista = abrirVista(grupo, { acima, luz }) ; vista.mirar(camera, ponto) once a frame
//     `luz`: { uniforms, glsl } more light over the bake, with `vTubo` (the place in the world) and gl_FragColor at hand
import * as THREE from "three"

export function noMundo(grupo, alinhar) {
  const feitas = new Set(), tons = new Set()
  grupo.traverse((o) => {
    if (!o.isMesh && !o.isPoints) return
    if (o.isMesh && !feitas.has(o.geometry)) { feitas.add(o.geometry); alinhar?.(o.geometry) }
    const m = o.material
    if (!(m.isMeshBasicMaterial || m.isPointsMaterial) || tons.has(m)) return
    tons.add(m); m.userData.cor = m.color.clone().convertLinearToSRGB() // the world paints in the screen's own values
    m.color.copy(m.userData.cor)
    if (m.map) { m.map.colorSpace = THREE.NoColorSpace; m.map.needsUpdate = true }
  })
  return tons
}

/** What hangs between the camera and whoever it follows opens round that line, in a fine dither. */
export function abrirVista(grupo, { acima = 1.25, raio = 1.05, luz = null } = {}) {
  const u = { uDe: { value: new THREE.Vector3() }, uAte: { value: new THREE.Vector3() }, ...luz?.uniforms }, abertos = new Set()
  grupo.traverse((o) => {
    const m = o.material
    if (!o.isMesh || abertos.has(m) || m.transparent) return
    abertos.add(m)
    const antes = m.onBeforeCompile, chave = m.customProgramCacheKey?.() ?? ""
    m.onBeforeCompile = (sh, r) => {
      antes?.call(m, sh, r); Object.assign(sh.uniforms, u)
      const fim = sh.vertexShader.lastIndexOf("}")
      sh.vertexShader = "varying vec3 vTubo;\n" + sh.vertexShader.slice(0, fim) + `
  vec4 noTubo = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  noTubo = instanceMatrix * noTubo;
  #endif
  vTubo = (modelMatrix * noTubo).xyz;
}`
      sh.fragmentShader = `varying vec3 vTubo; uniform vec3 uDe; uniform vec3 uAte; ${luz?.declara ?? ""}\n` + sh.fragmentShader.replace(/void main\(\)\s*\{/, `void main() {
  { vec3 k = uAte - uDe; float t = dot(vTubo - uDe, k) / dot(k, k);
    if (vTubo.y > ${acima.toFixed(2)} && t < 0.94) { float longe = length(vTubo - uDe - k * clamp(t, 0.0, 1.0)), pontilho = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (longe < ${raio.toFixed(2)} + pontilho * 0.5) discard; } }
`)
      if (!luz) return
      const f = sh.fragmentShader.lastIndexOf("}")
      sh.fragmentShader = sh.fragmentShader.slice(0, f) + luz.glsl + "\n}"
    }
    m.customProgramCacheKey = () => chave + "-tubo" + (luz ? "-luz" : "") + acima
    m.needsUpdate = true
  })
  return { mirar(camera, ponto) { u.uDe.value.copy(camera.position); u.uAte.value.copy(ponto) } }
}
