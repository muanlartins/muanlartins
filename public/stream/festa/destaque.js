// Whoever is in the chat now stands out at the party (Luan, 2026-12-15: all the torcida is there, "com um destaque
// especial… pra quem está online na twitch no momento"; his pick: "um anel de luz Klein com a bolinha vermelha ao
// vivo"): a ring of Klein light on the floor under each of them, glowing and sending a ripple out now and then. The
// plate's red dot is festa.html's (the HUD). One InstancedMesh for all of them; the floor's height under each is read
// once per spot (a ray down onto the house's floors), the pool's water where they swim.
import * as THREE from "three"
import { criarSonda } from "./sonda.js"

const PISOS = /^(piso|chao|calcada|canteiro|alpendre|garagem_piso|hall_piso|lavabo_piso|pista_piso|piso_borda|piscina_borda)/

// the colours: the brand's Klein and Klein claro (stream.css)
export function criarAneis(cena, { casa, max = 200, cor = "#002fa7", claro = "#85a7ff" }) {
  const geo = new THREE.PlaneGeometry(1.5, 1.5)
  geo.rotateX(-Math.PI / 2)
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: { uT: { value: 0 }, uCor: { value: new THREE.Color(cor) }, uClaro: { value: new THREE.Color(claro) } },
    vertexShader: `attribute float aFase; varying vec2 vUv; varying float vFase;
      void main(){ vUv = uv; vFase = aFase; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uT; uniform vec3 uCor; uniform vec3 uClaro; varying vec2 vUv; varying float vFase;
      void main(){
        float r = length(vUv - 0.5) * 2.0;
        float t = uT + vFase;
        float pulso = 0.72 + 0.28 * sin(t * 3.0);
        float anel = smoothstep(0.47, 0.52, r) * (1.0 - smoothstep(0.6, 0.65, r));
        float halo = exp(-pow((r - 0.56) / 0.12, 2.0)) * 0.45;
        float k = fract(t * 0.5);
        float onda = exp(-pow((r - (0.56 + k * 0.44)) / 0.03, 2.0)) * (1.0 - k) * 0.85;
        float a = max(anel * pulso, max(halo * pulso, onda));
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(uCor, uClaro, 0.3 + anel * 0.25 * pulso + onda * 0.45), a);
        #include <colorspace_fragment>
      }`,
  })
  const malha = new THREE.InstancedMesh(geo, mat, max)
  const fases = new Float32Array(max)
  for (let i = 0; i < max; i++) fases[i] = Math.random() * 6
  geo.setAttribute("aFase", new THREE.InstancedBufferAttribute(fases, 1))
  malha.frustumCulled = false
  malha.count = 0
  malha.renderOrder = 1
  cena.add(malha)

  const pisos = []
  casa.grupo.traverse((o) => o.isMesh && PISOS.test(o.name) && pisos.push(o))
  const sonda = criarSonda(pisos)
  const alturas = new Map()
  function piso(x, z) {
    const a = casa.agua
    if (a && x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1) return a.nivel + 0.02
    const k = `${Math.round(x * 4)},${Math.round(z * 4)}`
    if (!alturas.has(k)) {
      alturas.set(k, sonda.abaixo(x, z, 2.5) ?? 0)
    }
    return alturas.get(k) + 0.015
  }
  const m = new THREE.Matrix4()
  return {
    // `quem`: the people to ring ({ x, z }), this frame
    atualizar(t, quem) {
      mat.uniforms.uT.value = t
      let n = 0
      for (const p of quem) {
        if (n >= max) break
        m.makeTranslation(p.x, piso(p.x, p.z), p.z)
        malha.setMatrixAt(n++, m)
      }
      malha.count = n
      malha.instanceMatrix.needsUpdate = true
    },
  }
}
