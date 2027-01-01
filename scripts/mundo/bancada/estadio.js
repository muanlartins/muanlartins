// The stadium (blender/lugares.py's `campo`): a pitch in the open with a ball anyone can push about, and its board. The
// ball is this browser's own for now: the others don't see where you kicked it.
import * as THREE from "three"
import { ILHAS } from "../servidor/lugares.js"
import { c } from "./visual.js"

const W = 11.25, D = 6.45, R = 0.42, GOL = 2, ALTO = 2.1, PESO = 9.5
export function criarEstadio({ cena, som, aoGol }) {
  const { x: X, z: Z } = ILHAS.estadio, raiz = new THREE.Group(); raiz.position.set(X, 0.06, Z); cena.add(raiz)
  const t = document.createElement("canvas"); t.width = 1000; t.height = 340; const g = t.getContext("2d"), tex = new THREE.CanvasTexture(t); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4
  const placar = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.7), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); placar.position.set(0, 7.14, -11.27); raiz.add(placar)
  const gols = [0, 0]; let festa = 0
  const escrever = () => {
    g.fillStyle = "#0a1440"; g.fillRect(0, 0, 1000, 340); g.textAlign = "center"; g.fillStyle = festa ? "#ffc845" : "#9fb4f5"; g.font = "600 46px 'Space Grotesk', sans-serif"; g.fillText(festa ? "GOOOL!" : "BATE-BOLA", 500, 70)
    g.font = "700 190px 'Space Grotesk', sans-serif"; g.fillStyle = "#6f97ff"; g.fillText(gols[0], 300, 270); g.fillStyle = "#ff8a4c"; g.fillText(gols[1], 700, 270); g.fillStyle = "#f4f5f7"; g.font = "500 90px 'Space Grotesk', sans-serif"; g.fillText("×", 500, 245); tex.needsUpdate = true
  }
  escrever()
  // the ball: white panels with blue, lit like the painted world
  const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 5), new THREE.ShaderMaterial({ uniforms: { luz: { value: c("#ffffff") } }, vertexShader: "varying vec3 o; varying vec3 n; void main(){ o = normalize(position); n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 luz; varying vec3 o; varying vec3 n; void main(){ float p = 1.618, m = 0.0; vec3 q = abs(normalize(o)); m = max(dot(q, normalize(vec3(0.0, 1.0, p))), max(dot(q, normalize(vec3(1.0, p, 0.0))), dot(q, normalize(vec3(p, 0.0, 1.0)))));
      vec3 k = mix(vec3(0.97, 0.95, 0.93), vec3(0.2, 0.36, 0.86), smoothstep(0.935, 0.945, m)); float l = smoothstep(-0.15, 0.2, dot(normalize(n), normalize(vec3(0.5, 0.75, 0.35)))); gl_FragColor = vec4(k * mix(vec3(0.7, 0.66, 0.86), vec3(1.0, 0.98, 0.94), l) * luz, 1.0); }` }))
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(R * 1.05, 24).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: "varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform float k; varying vec2 u; void main(){ gl_FragColor = vec4(0.1, 0.1, 0.32, 0.42 * k * smoothstep(1.0, 0.3, length(u))); }" }))
  raiz.add(bola, sombra)
  const b = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0 }, EIXO = new THREE.Vector3(), Q = new THREE.Quaternion(); let volta = 0, chutou = 0
  const aoMeio = () => Object.assign(b, { x: 0, y: 3, z: 0, vx: 0, vy: 0, vz: 0 })
  const r = {
    bola: b, gols,
    /** Close enough to kick it: for the action key. */
    perto: (eu) => Math.hypot(eu.x - X - b.x, eu.z - Z - b.z) < 1.35 && b.y < 1.3,
    chutar(eu, forca = 1) { const dx = b.x - (eu.x - X), dz = b.z - (eu.z - Z), d = Math.hypot(dx, dz) || 1, sx = Math.sin(eu.giro), sz = Math.cos(eu.giro); b.vx = (sx * 0.75 + (dx / d) * 0.25) * 10.5 * forca; b.vz = (sz * 0.75 + (dz / d) * 0.25) * 10.5 * forca; b.vy = 3.6 * forca; som?.bola?.(1); chutou = 0.35 },
    hora(h) { bola.material.uniforms.luz.value.copy(h.luz).lerp(c("#ffffff"), 0.35) },
    passo(dt, eu, gente, camera) {
      raiz.visible = Math.hypot(camera.position.x - X, camera.position.z - Z) < 130; if (!raiz.visible) return
      dt = Math.min(dt, 0.05); chutou -= dt
      for (const p of gente) { // whoever walks into it pushes it
        if (!p.raiz?.visible || p.sentado || p.lugar) continue
        const dx = b.x - (p.x - X), dz = b.z - (p.z - Z), d = Math.hypot(dx, dz); if (d > R + 0.24 || b.y - R > 1.25 || (p === eu && chutou > 0)) continue
        const nx = d ? dx / d : 1, nz = d ? dz / d : 0, v = p === eu ? Math.hypot(eu.vx, eu.vz) : p.andando ? 1.3 : 0, perto = b.vx * nx + b.vz * nz, quer = v * 1.25 + 0.5
        b.x = p.x - X + nx * (R + 0.25); b.z = p.z - Z + nz * (R + 0.25); if (perto < quer) { b.vx += nx * (quer - perto); b.vz += nz * (quer - perto); if (v > 3) { b.vy = Math.max(b.vy, 1.1); som?.bola?.(0.4) } }
      }
      b.vy -= PESO * dt; const noChao = b.y <= R + 0.02 && Math.abs(b.vy) < 0.6, a = Math.exp(-dt * (noChao ? 0.75 : 0.12)); b.vx *= a; b.vz *= a
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt
      if (b.y < R) { b.y = R; if (b.vy < -1.2) som?.bola?.(Math.min(0.6, -b.vy / 12)); b.vy = b.vy < -0.5 ? -b.vy * 0.62 : 0 }
      const naBoca = Math.abs(b.z) < GOL - R * 0.6 && b.y < ALTO - R * 0.5
      if (volta > 0) { volta -= dt; b.x = Math.max(-W - 0.85, Math.min(W + 0.85, b.x)); b.z = Math.max(-GOL + R, Math.min(GOL - R, b.z)); b.vx *= 0.9; if (volta <= 0) { festa = 0; aoMeio(); escrever() } }
      else {
        if (Math.abs(b.x) > W - (naBoca ? -R : R)) { if (naBoca) { const de = b.x > 0 ? 0 : 1; gols[de]++; festa = 1; volta = 2.6; escrever(); aoGol?.(de) } else { const s = Math.sign(b.x); b.x = s * (W - R); b.vx = -s * Math.abs(b.vx) * 0.72 } }
        if (Math.abs(b.z) > D - R) { const s = Math.sign(b.z); b.z = s * (D - R); b.vz = -s * Math.abs(b.vz) * 0.72 }
      }
      bola.position.set(b.x, b.y, b.z); const v = Math.hypot(b.vx, b.vz); if (v > 0.02) { EIXO.set(b.vz / v, 0, -b.vx / v); bola.quaternion.premultiply(Q.setFromAxisAngle(EIXO, (v * dt) / R)) }
      sombra.position.set(b.x, 0.03, b.z); const k = Math.max(0, 1 - (b.y - R) / 5); sombra.material.uniforms.k.value = k; sombra.scale.setScalar(0.75 + k * 0.35)
    },
  }
  return r
}
