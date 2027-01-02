// What moves in the baked set: the bulbs under the balcony chasing one another, soft beams sweeping the stage, dust in
// them. `animo(k)`: 0 calm, 1 a party; `alarme(k)`: the last seconds, when the bulbs go red and beat.
export function criarLuzes(c, { lampadas, largo }) {
  const { THREE } = c
  const t = { value: 0 }
  const animo = { value: 0 }
  const alarme = { value: 0 }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(lampadas.flatMap((l) => [l.x, l.y, l.z + 0.1]), 3))
  g.setAttribute("n", new THREE.Float32BufferAttribute(lampadas.map((_, i) => i), 1))
  const brilho = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { t, animo, alarme },
    vertexShader: `attribute float n; uniform float t, animo, alarme; varying float k;
      void main(){ float corre = pow(0.5 + 0.5 * sin(n * 1.0472 - t * (4.0 + animo * 9.0)), 3.0); float bate = pow(0.5 + 0.5 * sin(t * 12.566), 2.0);
        k = mix(0.25 + 0.75 * corre, bate, alarme);
        vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = (0.55 + 0.35 * k) * 2166.0 / -m.z; }`,
    fragmentShader: `uniform float alarme; varying float k; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.6);
        gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.16, 0.12), alarme) * a * k * 0.95, 1.0); }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  }))
  brilho.frustumCulled = false
  brilho.renderOrder = 20
  c.cena.add(brilho)

  // the beams: cones from over the balcony, behind the run
  const cone = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0)
  const feixes = Array.from({ length: 5 }, (_, i) => {
    const m = new THREE.Mesh(cone, new THREE.ShaderMaterial({
      uniforms: { t, animo, f: { value: i * 1.7 }, cor: { value: new THREE.Color(["#ffb56b", "#8ea2ff", "#ff8f7a", "#ffd58a", "#8ea2ff"][i]) } },
      vertexShader: `uniform float t, animo, f; varying vec2 u;
        void main(){ u = uv; float a = sin(t * (0.35 + animo * 1.1) + f) * (0.28 + animo * 0.25); float l = 9.5; vec2 p = vec2(position.x * mix(0.25, 2.9, -position.y), position.y * l);
          p = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0); }`,
      fragmentShader: `uniform vec3 cor; uniform float animo; varying vec2 u; void main(){ float l = 1.0 - abs(u.x - 0.5) * 2.0; gl_FragColor = vec4(cor * smoothstep(0.0, 1.0, l) * pow(u.y, 1.4) * (0.10 + 0.10 * animo), 1.0); }`,
      blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }))
    m.frustumCulled = false
    c.cena.add(m)
    return m
  })

  const N = 130
  const po = new THREE.BufferGeometry()
  po.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: N * 3 }, () => Math.random()), 3))
  const poeira = new THREE.Points(po, new THREE.ShaderMaterial({
    uniforms: { t, x: { value: 0 } },
    vertexShader: `uniform float t, x; varying float k;
      void main(){ vec3 p = position; float w = 22.0; float px = p.x * w + sin(t * 0.3 + p.y * 40.0) * 0.5; px = x + mod(px - x, w) - w * 0.5;
        vec3 q = vec3(px, mod(p.y * 9.0 - t * 0.09 * (0.5 + p.z), 9.0) - 0.5, -3.2 + p.z * 5.0); k = 0.25 + 0.35 * sin(t * (0.6 + p.z) + p.x * 60.0);
        vec4 m = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = (0.028 + 0.03 * p.z) * 2166.0 / -m.z; }`,
    fragmentShader: `varying float k; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.9, 0.72) * max(0.0, 1.0 - d) * max(0.0, k), 1.0); }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  }))
  poeira.frustumCulled = false
  c.cena.add(poeira)

  let quer = 0
  return {
    animo: (k) => (quer = k),
    alarme: (k) => (alarme.value = k),
    quadro(dt) {
      t.value = (t.value + dt) % 3600
      animo.value += (quer - animo.value) * (1 - Math.exp(-dt * 4))
      const x = c.cam.alvo.x
      poeira.material.uniforms.x.value = x
      feixes.forEach((m, i) => m.position.set(x - 8 + i * 4 + Math.sin(i * 9) * 0.8 - ((x * 0.25) % 4), 9.6, -5.3 + (i % 2) * 0.5))
    },
  }
}
