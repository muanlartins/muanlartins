// Light and dust: one cloud of points for every spark, a few rings, the ball and the star that get thrown. All stepped
// by the fight's clock, so a hit-stop holds the sparks in the air too.
import * as THREE from "three"

const AZUL = [0.55, 0.85, 2.2], OURO = [2.0, 1.35, 0.5], BRANCO = [1.8, 1.9, 2.1], POEIRA = [0.93, 0.82, 0.74], VERDE = [0.8, 1.9, 1.2], ROSA = [2.0, 0.9, 1.1]
export const CORES = { azul: AZUL, ouro: OURO, branco: BRANCO, poeira: POEIRA, verde: VERDE, rosa: ROSA }
const r = (a = 1, b = 0) => b + Math.random() * (a - b)

export function criarEfeitos(cena) {
  const N = 900, pos = new Float32Array(N * 3), cor = new Float32Array(N * 4), forma = new Float32Array(N * 3) // size, kind, turn
  const P = Array.from({ length: N }, () => ({ vida: 0, dur: 1, v: [0, 0, 0] })); let proximo = 0
  const g = new THREE.BufferGeometry()
  for (const [n, a, k] of [["position", pos, 3], ["cor", cor, 4], ["forma", forma, 3]]) g.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage))
  const alto = { value: 800 }
  const nuvem = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uAlto: alto },
    vertexShader: "attribute vec4 cor; attribute vec3 forma; uniform float uAlto; varying vec4 vC; varying vec2 vF; void main(){ vC = cor; vF = forma.yz; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = forma.x * uAlto * projectionMatrix[1][1] * 0.5 / -p.z; }",
    fragmentShader: `varying vec4 vC; varying vec2 vF; void main(){ vec2 q = gl_PointCoord - 0.5; float c = cos(vF.y), s = sin(vF.y); q = mat2(c, -s, s, c) * q; float d = length(q) * 2.0, a;
      if (vF.x < 0.5) a = smoothstep(1.0, 0.0, d) * smoothstep(1.0, 0.3, d);          // a glow
      else if (vF.x < 1.5) a = smoothstep(1.0, 0.86, (abs(q.x) + abs(q.y)) * 2.0);     // the mark's diamond
      else if (vF.x < 2.5) a = smoothstep(1.0, 0.55, d) * 0.5;                          // dust
      else { vec2 k = abs(q) * 2.0; a = smoothstep(0.17, 0.05, k.x * k.y * 5.0 + 0.10 * d * d) * smoothstep(1.0, 0.2, d); } // a star
      if (a * vC.a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a * vC.a); }` }))
  nuvem.frustumCulled = false; nuvem.renderOrder = 5; cena.add(nuvem)
  const FORMA = { brilho: 0, losango: 1, poeira: 2, estrela: 3 }
  const um = (p, { v = [0, 0, 0], dur = 0.5, tam = 0.15, cor: k = BRANCO, tipo = "losango", peso = 0, arrasto = 2, cresce = 0, gira = 0, forca = 1, some = 1.5 } = {}) => {
    const i = proximo; proximo = (proximo + 1) % N
    Object.assign(P[i], { vida: dur, dur, v: [...v], peso, arrasto, cresce, gira, tam, forca, some }); pos.set([p.x, p.y, p.z], i * 3); cor.set([...k, forca], i * 4); forma.set([tam, FORMA[tipo], r(6.28)], i * 3)
  }
  // rings: on the ground or facing whoever looks
  const aneis = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, uCor: { value: new THREE.Vector3() }, uLosango: { value: 0 }, uFio: { value: 0.16 } },
    vertexShader: "varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 q; uniform float k; uniform vec3 uCor; uniform float uLosango; uniform float uFio; void main(){ float d = mix(length(q), abs(q.x) + abs(q.y), uLosango), R = 1.0 - pow(1.0 - k, 3.0), f = uFio * (1.0 - k) + 0.012; float a = smoothstep(f, 0.0, abs(d - R * 0.93)) + 0.22 * smoothstep(R, R * 0.35, d) * step(d, R) * (1.0 - k); a *= 1.0 - k * k; if (a < 0.01) discard; gl_FragColor = vec4(uCor, a); }" })); m.visible = false; m.renderOrder = 4; cena.add(m); return { m, t: 1, dur: 1, camera: false } })
  let qual = 0
  const anel = (p, { raio = 2, dur = 0.5, cor: k = AZUL, chao = true, losango = false, fio = 0.16 } = {}) => { const a = aneis[qual++ % aneis.length]; a.t = 0; a.dur = dur; a.camera = !chao; a.m.visible = true; a.m.position.copy(p); a.m.scale.setScalar(raio); if (chao) a.m.rotation.set(-Math.PI / 2, 0, 0); a.m.material.uniforms.uCor.value.set(...k); a.m.material.uniforms.uLosango.value = losango ? 1 : 0; a.m.material.uniforms.uFio.value = fio }
  // the ball: the channel's, white with its blue seams
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 20), new THREE.ShaderMaterial({ uniforms: { uCarga: { value: 0 } }, vertexShader: "varying vec3 vN; varying vec3 vO; varying vec3 vV; void main(){ vO = normal; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: "varying vec3 vN; varying vec3 vO; varying vec3 vV; uniform float uCarga; void main(){ float s = min(min(abs(vO.x), abs(vO.y)), min(abs(vO.z), abs(abs(vO.x) - abs(vO.y)) * 0.8)); float l = step(0.0, dot(vN, normalize(vec3(-0.55, 0.65, 0.75))) - 0.05); vec3 k = mix(vec3(0.74, 0.70, 0.95), vec3(1.0, 0.98, 0.95), l); k = mix(vec3(0.0, 0.18, 0.65), k, smoothstep(0.05, 0.075, s)); float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.0); gl_FragColor = vec4(k + vec3(0.25, 0.5, 1.5) * (f * 0.8 + uCarga * (0.5 + f)), 1.0); }" }))
  bola.visible = false; bola.castShadow = true; cena.add(bola)
  const e = {
    bola, um, anel, CORES,
    /** What flies off a blow: `k` how hard, `dir` where it was going. */
    impacto(p, { k = 1, dir = [1, 0, 0], cor: c = BRANCO, perfeito = false } = {}) {
      um(p, { tipo: "brilho", tam: 1.1 * k + 0.5, dur: 0.12, cor: c, forca: 0.95 }); um(p, { tipo: "estrela", tam: 1.5 * k + 0.5, dur: 0.17, cor: BRANCO, cresce: 2 })
      for (let i = 0; i < 9 + 12 * k; i++) { const a = r(6.28), f = r(7, 2) * (0.6 + 0.5 * k); um(p, { v: [dir[0] * f * 0.8 + Math.cos(a) * f * 0.6, r(5, -0.5), dir[2] * f * 0.8 + Math.sin(a) * f * 0.6], tam: r(0.17, 0.06), dur: r(0.55, 0.25), cor: i % 3 ? c : BRANCO, peso: 9, gira: r(9, -9) }) }
      anel(p, { chao: false, raio: 0.9 + 0.9 * k, dur: 0.28, cor: perfeito ? OURO : c, losango: perfeito, fio: 0.2 })
      if (perfeito) for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; um(p, { tipo: "estrela", v: [Math.cos(a) * 3.4, Math.sin(a) * 3.4, 0.3], tam: 0.3, dur: 0.42, cor: OURO, arrasto: 4 }) }
    },
    poeira(p, k = 1) { for (let i = 0; i < 12 * k; i++) { const a = r(6.28), f = r(3.4, 1.2) * Math.sqrt(k); um({ x: p.x + Math.cos(a) * 0.3 * k, y: p.y + 0.12, z: p.z + Math.sin(a) * 0.3 * k }, { tipo: "poeira", v: [Math.cos(a) * f, r(0.9, 0.2), Math.sin(a) * f], tam: r(0.55, 0.25) * Math.sqrt(k), dur: r(0.8, 0.4), cor: POEIRA, arrasto: 3.5, cresce: 1.1, forca: 0.7 }) } },
    cura(p) { for (let i = 0; i < 18; i++) { const a = r(6.28), R = r(0.55, 0.2); um({ x: p.x + Math.cos(a) * R, y: p.y + r(0.5), z: p.z + Math.sin(a) * R }, { tipo: i % 3 ? "losango" : "estrela", v: [0, r(1.9, 0.7), 0], tam: r(0.17, 0.07), dur: r(1.1, 0.6), cor: VERDE, arrasto: 0.4, gira: 2 }) } anel({ x: p.x, y: p.y + 0.06, z: p.z }, { raio: 0.95, dur: 0.7, cor: VERDE }) },
    /** Light drawn in to a point, as something big is about to come out. */
    carregar(p, c = AZUL, R = 1.1) { const a = r(6.28), b = r(1.4, -0.6), d = [Math.cos(a) * Math.cos(b) * R, Math.sin(b) * R, Math.sin(a) * Math.cos(b) * R]; um({ x: p.x + d[0], y: p.y + d[1], z: p.z + d[2] }, { v: d.map((x) => -x * 3.4), tam: r(0.13, 0.05), dur: 0.3, cor: c, arrasto: 0 }); if (Math.random() < 0.3) um(p, { tipo: "brilho", tam: 0.9, dur: 0.12, cor: c, forca: 0.5 }) },
    rastro(p, c = AZUL, k = 1) { um(p, { tipo: "brilho", tam: 0.55 * k, dur: 0.26, cor: c, cresce: -1.6, forca: 0.75 }); um({ x: p.x + r(0.1, -0.1), y: p.y + r(0.1, -0.1), z: p.z + r(0.1, -0.1) }, { tam: r(0.12, 0.05) * k, dur: 0.38, cor: BRANCO, v: [r(0.4, -0.4), r(0.4, -0.4), r(0.4, -0.4)] }) },
    passo(dt, camera, altura) {
      alto.value = altura
      for (let i = 0; i < N; i++) { const p = P[i]; if (p.vida <= 0) { if (forma[i * 3]) forma[i * 3] = 0; continue } p.vida -= dt; const f = Math.exp(-p.arrasto * dt); for (let c = 0; c < 3; c++) { p.v[c] *= f; pos[i * 3 + c] += p.v[c] * dt } p.v[1] -= p.peso * dt; if (p.peso && pos[i * 3 + 1] < 0.14) { pos[i * 3 + 1] = 0.14; p.v[1] *= -0.4 } p.tam *= 1 + p.cresce * dt; const k = Math.max(0, p.vida / p.dur); forma[i * 3] = p.vida > 0 ? p.tam * (p.cresce > 0 ? 1 : Math.min(1, k * 2)) : 0; forma[i * 3 + 2] += p.gira * dt; cor[i * 4 + 3] = p.forca * Math.min(1, k * p.some) }
      for (const n of ["position", "cor", "forma"]) g.attributes[n].needsUpdate = true
      for (const a of aneis) if (a.m.visible) { a.t += dt / a.dur; if (a.t >= 1) a.m.visible = false; else { a.m.material.uniforms.k.value = a.t; if (a.camera) a.m.quaternion.copy(camera.quaternion) } }
    },
  }
  return e
}
