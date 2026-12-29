// What flies, glows and bursts in the Ringue (Luan, 2026-12-29: "mais efeitos… poderes"): sparks, sweat, dust, embers
// and confetti in two draws (one additive, one not), the rings of a shock, the flames round whoever calls a special, the
// stars over a dazed head, the shaft of light over the belt. Everything runs on the scene's clock, so it slows down
// with the slow motion; only the flash of an impact keeps its own.
//
// criarEfeitos({ THREE, cena, chao }) → { impacto(ponto, dir, forca, cor, poder), suor, poeira, onda(ponto, cor, raio,
//   { deFrente }), brasas, faiscas, chafariz, confete(n, cor), aura(k, { ponto, cor, forca }), tonto(k, ponto, sim),
//   facho(ponto, forca), atualizar(ts, dt, dtReal, camera) }
const sorte = (a, b) => a + Math.random() * (b - a)
const limitar = (x, a, b) => Math.min(b, Math.max(a, x))

// the pictures, side by side on one texture
const DESENHOS = ["bolinha", "estrela", "risco", "fumaca", "gota", "papel"]
function atlas(THREE) {
  const L = 128
  const c = document.createElement("canvas")
  c.width = L * DESENHOS.length
  c.height = L
  const g = c.getContext("2d")
  const em = (i, fn) => {
    g.save()
    g.translate(i * L + L / 2, L / 2)
    fn()
    g.restore()
  }
  const radial = (r, paradas) => {
    const d = g.createRadialGradient(0, 0, 0, 0, 0, r)
    for (const [k, a] of paradas) d.addColorStop(k, `rgba(255,255,255,${a})`)
    g.fillStyle = d
    g.beginPath()
    g.arc(0, 0, r, 0, 7)
    g.fill()
  }
  em(0, () => radial(60, [[0, 1], [0.25, 0.9], [1, 0]]))
  em(1, () => {
    g.fillStyle = "#fff"
    g.beginPath()
    for (let i = 0; i < 10; i++) g.lineTo(Math.sin((i * Math.PI) / 5) * (i % 2 ? 25 : 58), -Math.cos((i * Math.PI) / 5) * (i % 2 ? 25 : 58))
    g.fill()
  })
  em(2, () => {
    g.scale(1, 0.13)
    radial(60, [[0, 1], [0.5, 0.95], [1, 0]])
  })
  em(3, () => {
    // a comic puff: round lobes, hard edged
    g.fillStyle = "#fff"
    for (const [x, y, r] of [[0, 4, 32], [-26, 10, 22], [27, 9, 21], [-13, -18, 23], [15, -16, 22], [0, 24, 22]]) {
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fill()
    }
  })
  em(4, () => {
    g.fillStyle = "#fff"
    g.beginPath()
    g.ellipse(0, 0, 46, 24, 0, 0, 7)
    g.fill()
  })
  em(5, () => {
    g.fillStyle = "#fff"
    g.fillRect(-46, -27, 92, 54)
  })
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 4
  return t
}

export function criarEfeitos({ THREE, cena, chao = 0 }) {
  const V = () => new THREE.Vector3()
  const mapa = atlas(THREE)
  const tmpC = new THREE.Color()

  // ---------- the particles ----------
  /** `n` quads in one draw: each faces the lens, stretched along its way on the screen by `estica`. */
  function sistema(n, soma) {
    const geo = new THREE.InstancedBufferGeometry()
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    const at = { aPos: 3, aVel: 3, aCor: 4, aForma: 4 } // aForma: size, turn, picture, stretch
    for (const [k, t] of Object.entries(at)) {
      at[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * t), t).setUsage(THREE.DynamicDrawUsage)
      geo.setAttribute(k, at[k])
    }
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMapa: { value: mapa } },
      transparent: true,
      depthWrite: false,
      blending: soma ? THREE.AdditiveBlending : THREE.NormalBlending,
      side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aPos, aVel; attribute vec4 aCor, aForma; varying vec2 vUv; varying vec4 vCor;
        void main(){
          vCor = aCor;
          vUv = vec2((aForma.z + clamp(position.x + 0.5, 0.01, 0.99)) / ${DESENHOS.length}.0, position.y + 0.5);
          vec4 mv = viewMatrix * vec4(aPos, 1.0);
          vec2 v = (viewMatrix * vec4(aVel, 0.0)).xy;
          float veloz = length(v) * aForma.w;
          float g = aForma.w > 0.0 && length(v) > 0.001 ? atan(v.y, v.x) : aForma.y;
          vec2 q = position.xy * aForma.x * vec2(1.0 + veloz, 1.0);
          mv.xy += vec2(cos(g) * q.x - sin(g) * q.y, sin(g) * q.x + cos(g) * q.y);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform sampler2D uMapa; varying vec2 vUv; varying vec4 vCor;
        void main(){ float a = texture2D(uMapa, vUv).a * vCor.a; if (a < 0.01) discard; gl_FragColor = vec4(vCor.rgb${soma ? " * a" : ""}, a);
          #include <colorspace_fragment>
        }`,
    })
    const malha = new THREE.Mesh(geo, mat)
    malha.frustumCulled = false
    malha.renderOrder = soma ? 9 : 8
    malha.raycast = () => {}
    cena.add(malha)
    const vivas = []
    return {
      vivas,
      /** One more; the oldest gives its place when it's full. */
      nascer(o) {
        if (vivas.length >= n) vivas.shift()
        vivas.push({ p: V(), v: V(), cor: [1, 1, 1], tam: 0.03, fim: null, giro: Math.random() * 6, roda: 0, des: 0, estica: 0, peso: 0, ar: 0, vida: 0.5, idade: 0, alfa: 1, quica: false, ...o })
      },
      atualizar(dt) {
        let j = 0
        for (let i = 0; i < vivas.length; i++) {
          const x = vivas[i]
          x.idade += dt
          if (x.idade >= x.vida) continue
          x.v.y -= x.peso * dt
          if (x.ar) x.v.multiplyScalar(Math.exp(-x.ar * dt))
          if (x.vaga) {
            x.v.x += Math.sin(x.idade * 3 + x.giro) * x.vaga * dt
            x.v.z += Math.cos(x.idade * 2.3 + x.giro) * x.vaga * dt
          }
          x.p.addScaledVector(x.v, dt)
          if (x.quica && x.p.y < chao + 0.01) {
            x.p.y = chao + 0.01
            x.v.set(x.v.x * 0.5, Math.abs(x.v.y) * 0.35, x.v.z * 0.5)
          } else if (x.pousa && x.p.y < (Math.max(Math.abs(x.p.x), Math.abs(x.p.z)) < 2.35 ? chao : 0) + 0.012) {
            x.v.set(0, 0, 0)
            x.peso = x.roda = x.vaga = 0
          }
          vivas[j++] = x
        }
        vivas.length = j
        for (let i = 0; i < j; i++) {
          const x = vivas[i]
          const k = x.idade / x.vida
          at.aPos.setXYZ(i, x.p.x, x.p.y, x.p.z)
          at.aVel.setXYZ(i, x.v.x, x.v.y, x.v.z)
          at.aCor.setXYZW(i, x.cor[0], x.cor[1], x.cor[2], x.alfa * (x.firme ? Math.min(1, (1 - k) * 8) : 1 - k * k))
          // paper turns over as it falls: seen from its edge, it's thin
          const cara = x.papel ? 0.25 + 0.75 * Math.abs(Math.cos(x.giro + x.idade * x.roda)) : 1
          at.aForma.setXYZW(i, (x.fim == null ? x.tam : x.tam + (x.fim - x.tam) * Math.sqrt(k)) * cara, x.giro + x.roda * x.idade, x.des, x.estica)
        }
        geo.instanceCount = j
        malha.visible = j > 0
        if (j) for (const a of Object.values(at)) a.needsUpdate = true
      },
    }
  }
  const luz = sistema(700, true)
  const corpo = sistema(900, false)
  const rgb = (c) => tmpC.set(c).toArray()
  const BRANCO = [1, 1, 1]

  // ---------- the star of a hit and the rings, drawn once and reused ----------
  function textura(l, desenhar) {
    const c = document.createElement("canvas")
    c.width = c.height = l
    desenhar(c.getContext("2d"), l)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  const pontas = (g, l, n, fora, dentro, cor, torto = 0) => {
    g.fillStyle = cor
    g.beginPath()
    for (let i = 0; i < n * 2; i++) {
      const a = (i / n) * Math.PI
      const r = (i % 2 ? dentro : fora * (1 - torto * ((i * 37) % 11) * 0.09)) * l
      g.lineTo(l / 2 + Math.cos(a) * r, l / 2 + Math.sin(a) * r)
    }
    g.fill()
  }
  const explosoes = [11, 14, 17].map((n, i) =>
    textura(256, (g, l) => {
      pontas(g, l, n, 0.49, 0.22, "#ffffff", 0.5 + i * 0.2)
      pontas(g, l, n, 0.36, 0.17, "#ffe9a8", 0.4)
      pontas(g, l, n, 0.2, 0.12, "#ffffff")
    }),
  )
  const anelT = textura(256, (g, l) => {
    const d = g.createRadialGradient(l / 2, l / 2, l * 0.28, l / 2, l / 2, l * 0.5)
    d.addColorStop(0, "rgba(255,255,255,0)")
    d.addColorStop(0.72, "rgba(255,255,255,0.25)")
    d.addColorStop(0.86, "rgba(255,255,255,1)")
    d.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = d
    g.fillRect(0, 0, l, l)
  })
  const claroes = Array.from({ length: 10 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: explosoes[0], transparent: true, depthTest: false, depthWrite: false, fog: false }))
    s.renderOrder = 10
    s.visible = false
    cena.add(s)
    return { s, idade: 9, dur: 0.1, tam: 0.1 }
  })
  const aneis = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: anelT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }))
    m.renderOrder = 7
    m.visible = false
    cena.add(m)
    return { m, idade: 9, dur: 0.4, raio: 1, deFrente: false }
  })
  let voltaC = 0
  let voltaA = 0

  // ---------- the flames ----------
  const chamas = {}
  function chama(k) {
    if (chamas[k]) return chamas[k]
    const geo = new THREE.CylinderGeometry(0.4, 0.3, 1.25, 40, 1, true).translate(0, 0.625, 0)
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uCor: { value: new THREE.Color() }, uForca: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide, // only the far wall: the flames are behind the fighter, never over them
      vertexShader: `uniform float uT, uForca; varying vec2 vUv; varying float vBorda;
        void main(){ vUv = uv; vec3 p = position; float a = uv.x * 6.2832;
          p.xz *= 1.0 + 0.10 * sin(a * 3.0 + uT * 9.0 + uv.y * 5.0) * uv.y; p.y *= 0.55 + 0.45 * uForca;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * vec3(position.x, 0.0, position.z));
          vBorda = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
      // tongues of fire in two flat tones, as the characters are drawn
      fragmentShader: `uniform float uT, uForca; uniform vec3 uCor; varying vec2 vUv; varying float vBorda;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        float n(vec2 p, float w){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          vec2 e = vec2(mod(i.x, w), mod(i.x + 1.0, w));
          return mix(mix(h(vec2(e.x, i.y)), h(vec2(e.y, i.y)), f.x), mix(h(vec2(e.x, i.y + 1.0)), h(vec2(e.y, i.y + 1.0)), f.x), f.y); }
        void main(){
          float v = n(vec2(vUv.x * 11.0, vUv.y * 2.2 - uT * 3.4), 11.0) * 0.62 + n(vec2(vUv.x * 23.0, vUv.y * 5.0 - uT * 5.6), 23.0) * 0.38;
          float f = v + 0.34 - vUv.y * 1.12 + (uForca - 1.0) * 0.5;
          float fora = smoothstep(0.30, 0.36, f), miolo = smoothstep(0.55, 0.61, f);
          vec3 c = mix(uCor, mix(uCor, vec3(1.0, 0.95, 0.75), 0.62), miolo);
          gl_FragColor = vec4(c, (0.62 * fora + 0.3 * miolo) * min(1.0, uForca) * smoothstep(0.0, 0.3, vBorda));
          #include <colorspace_fragment>
        }`,
    })
    const m = new THREE.Mesh(geo, mat)
    m.frustumCulled = false
    m.renderOrder = 6
    m.visible = false
    cena.add(m)
    return (chamas[k] = { m, forca: 0, quer: 0, cor: "#fff", sobra: 0 })
  }

  // ---------- the stars over a dazed head, and the shaft of light ----------
  const tontos = {}
  const estrelaT = textura(128, (g, l) => {
    g.lineJoin = "round"
    g.beginPath()
    for (let i = 0; i < 10; i++) g.lineTo(l / 2 + Math.sin((i * Math.PI) / 5) * (i % 2 ? 24 : 54), l / 2 - Math.cos((i * Math.PI) / 5) * (i % 2 ? 24 : 54))
    g.closePath()
    g.fillStyle = "#ffd23f"
    g.strokeStyle = "#001447"
    g.lineWidth = 9
    g.fill()
    g.stroke()
  })
  const fachoM = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.62, 5, 40, 1, true).translate(0, 2.5, 0),
    new THREE.ShaderMaterial({
      uniforms: { uForca: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying float vB; varying float vY; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vB = abs(dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uForca; varying float vB; varying float vY;
        void main(){ gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * uForca * 0.30 * pow(vB, 1.8) * smoothstep(0.0, 0.15, vY) * (0.35 + 0.65 * vY), 1.0); }`,
    }),
  )
  fachoM.frustumCulled = false
  fachoM.renderOrder = 6
  fachoM.visible = false
  cena.add(fachoM)
  let fachoQuer = 0

  const api = {
    /** A glove that lands: the star, sparks along the punch, sweat; `poder`: a special's, in its colour. */
    impacto(ponto, dir, forca = 1, cor = "#ffd166", poder = false) {
      const c = claroes[voltaC++ % claroes.length]
      c.s.material.map = explosoes[voltaC % explosoes.length]
      c.s.material.color.set(poder ? cor : "#ffffff")
      c.s.material.rotation = Math.random() * 6
      c.s.position.copy(ponto)
      Object.assign(c, { idade: 0, dur: 0.08 + forca * 0.045, tam: 0.13 + forca * 0.13 })
      const cr = rgb(cor)
      for (let i = 0; i < 5 + forca * 9; i++) {
        const v = dir.clone().multiplyScalar(sorte(0.6, 2.6) * (0.7 + forca * 0.5)).add(V().set(sorte(-1, 1), sorte(-0.5, 1.5), sorte(-1, 1)).multiplyScalar(0.5 + forca * 0.55))
        luz.nascer({ p: ponto.clone(), v, cor: i % 3 ? cr : BRANCO, tam: sorte(0.012, 0.026), des: 2, estica: 1.7, peso: 5, ar: 1.6, vida: sorte(0.18, 0.42) })
      }
      api.suor(ponto, dir, forca)
      if (forca > 1.6) api.onda(ponto, poder ? cor : "#ffffff", 0.5 + forca * 0.22, { deFrente: true, dur: 0.32 })
    },
    suor(ponto, dir, forca = 1) {
      for (let i = 0; i < 4 + forca * 7; i++) {
        const v = dir.clone().multiplyScalar(sorte(0.2, 1.5) * forca).add(V().set(sorte(-0.8, 0.8), sorte(0.4, 1.9), sorte(-0.8, 0.8)))
        corpo.nascer({ p: ponto.clone(), v, cor: [0.86, 0.94, 1], tam: sorte(0.008, 0.018), des: 4, estica: 0.5, peso: 6, vida: sorte(0.4, 0.8), alfa: 0.95 })
      }
    },
    /** Dust off the canvas round a point. */
    poeira(ponto, n = 14, v = 1, cor = [0.86, 0.89, 1]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + sorte(-0.2, 0.2)
        corpo.nascer({ p: V().set(ponto.x + Math.cos(a) * 0.1, chao + 0.03, ponto.z + Math.sin(a) * 0.1), v: V().set(Math.cos(a) * sorte(0.5, 1.3) * v, sorte(0.1, 0.5) * v, Math.sin(a) * sorte(0.5, 1.3) * v), cor, tam: 0.05, fim: sorte(0.14, 0.26) * v, des: 3, roda: sorte(-2, 2), ar: 3.4, vida: sorte(0.35, 0.7), alfa: 0.5 })
      }
    },
    /** A ring running out from `ponto`: on the canvas, or (`deFrente`) facing the lens. */
    onda(ponto, cor = "#ffffff", raio = 1.6, { deFrente = false, dur = 0.55 } = {}) {
      const a = aneis[voltaA++ % aneis.length]
      a.m.position.copy(ponto)
      if (!deFrente) {
        a.m.position.y = chao + 0.02
        a.m.rotation.set(-Math.PI / 2, 0, 0)
      }
      a.m.material.color.set(cor)
      a.m.material.depthTest = !deFrente
      Object.assign(a, { idade: 0, dur, raio, deFrente })
    },
    /** Embers rising round a point. */
    brasas(ponto, n, cor) {
      const c = rgb(cor)
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.3
        const r = sorte(0.12, 0.42)
        luz.nascer({ p: V().set(ponto.x + Math.cos(a) * r, ponto.y + sorte(0, 0.35), ponto.z + Math.sin(a) * r), v: V().set(sorte(-0.15, 0.15), sorte(0.7, 1.9), sorte(-0.15, 0.15)), cor: Math.random() < 0.3 ? BRANCO : c, tam: sorte(0.014, 0.034), fim: 0.004, vaga: 2.2, vida: sorte(0.5, 1.1) })
      }
    },
    /** Stars and glitter thrown about a point. */
    faiscas(ponto, n = 10, cor = "#ffd23f", v = 1) {
      const c = rgb(cor)
      for (let i = 0; i < n; i++) luz.nascer({ p: ponto.clone().add(V().set(sorte(-0.2, 0.2), sorte(-0.1, 0.1), sorte(-0.1, 0.1))), v: V().set(sorte(-1, 1), sorte(-0.4, 1.2), sorte(-1, 1)).multiplyScalar(v), cor: i % 3 ? c : BRANCO, tam: sorte(0.02, 0.055), fim: 0.004, des: 1, roda: sorte(-5, 5), peso: 1.2, ar: 1.5, vida: sorte(0.5, 1.1) })
    },
    /** A fountain of cold fire, a moment of it: call it each frame it burns. */
    chafariz(ponto, dt, cor = "#ffd98a") {
      const c = rgb(cor)
      for (let i = 0; i < Math.min(8, dt * 210 + Math.random()); i++) luz.nascer({ p: ponto.clone(), v: V().set(sorte(-0.45, 0.45), sorte(2.7, 4.3), sorte(-0.45, 0.45)), cor: Math.random() < 0.4 ? BRANCO : c, tam: sorte(0.012, 0.024), des: 2, estica: 0.9, peso: 5.4, vida: sorte(0.6, 1.15), quica: true })
    },
    /** Paper over the ring; `cor`: the winner's, in the mix. */
    confete(n = 260, cor = "#ffd166") {
      const cores = ["#ffd23f", "#ffffff", cor, cor, "#7aa2ff"].map((c) => [...rgb(c)])
      for (let i = 0; i < n; i++)
        corpo.nascer({ p: V().set(sorte(-3, 3), sorte(3, 5.4), sorte(-2.6, 2.6)), v: V().set(sorte(-0.4, 0.4), sorte(-0.9, -0.45), sorte(-0.4, 0.4)), cor: cores[i % cores.length], tam: sorte(0.035, 0.055), des: 5, roda: sorte(3, 8), papel: true, pousa: true, vaga: 1.4, ar: 0.05, vida: sorte(11, 16), firme: true })
    },
    /** A cannon of paper from `ponto` towards `dir`. */
    canhao(ponto, dir, n = 70, cor = "#ffd166") {
      const cores = ["#ffd23f", "#ffffff", cor, cor].map((c) => [...rgb(c)])
      for (let i = 0; i < n; i++)
        corpo.nascer({ p: ponto.clone(), v: dir.clone().multiplyScalar(sorte(2.4, 5.2)).add(V().set(sorte(-1, 1), sorte(-0.5, 1), sorte(-1, 1))), cor: cores[i % cores.length], tam: sorte(0.03, 0.05), des: 5, roda: sorte(4, 10), papel: true, pousa: true, vaga: 1.6, ar: 1.5, peso: 1.35, vida: sorte(5, 8), firme: true })
    },
    /** The flames round fighter `k`, eased to `forca` (0: out). */
    aura(k, forca, cor) {
      const x = chama(k)
      x.quer = forca
      if (cor) x.cor = cor
    },
    /** Where fighter `k` stands, each frame. */
    seguir(k, ponto) {
      if (chamas[k]) chamas[k].m.position.set(ponto.x, chao, ponto.z)
    },
    /** Three stars going round a head, or none. */
    tonto(k, ponto, sim, ts) {
      const g = (tontos[k] ??= Array.from({ length: 3 }, () => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: estrelaT, transparent: true, depthWrite: false, fog: false }))
        s.scale.setScalar(0.085)
        s.visible = false
        cena.add(s)
        return s
      }))
      g.forEach((s, i) => {
        s.visible = Boolean(sim)
        if (!sim) return
        const a = ts * 4.2 + (i * Math.PI * 2) / 3
        s.position.set(ponto.x + Math.cos(a) * 0.2, ponto.y + 0.02 * Math.sin(ts * 7 + i), ponto.z + Math.sin(a) * 0.2)
        s.material.rotation = Math.sin(ts * 5 + i) * 0.4
      })
    },
    facho(ponto, forca) {
      if (ponto) fachoM.position.set(ponto.x, chao, ponto.z)
      fachoQuer = forca
    },
    atualizar(ts, dt, dtReal, ritmo, camera) {
      luz.atualizar(dt)
      corpo.atualizar(dt)
      for (const c of claroes) {
        // its own clock: a star doesn't hang in the air through a slow motion
        c.idade += dtReal * Math.max(0.45, ritmo)
        const k = c.idade / c.dur
        c.s.visible = k < 1
        if (k >= 1) continue
        c.s.scale.setScalar(c.tam * (0.45 + Math.min(1, k * 3) * 0.75))
        c.s.material.opacity = 1 - k * k
      }
      for (const a of aneis) {
        a.idade += dt
        const k = a.idade / a.dur
        a.m.visible = k < 1
        if (k >= 1) continue
        if (a.deFrente) a.m.quaternion.copy(camera.quaternion)
        a.m.scale.setScalar(0.05 + a.raio * 2 * (1 - (1 - k) ** 2.4))
        a.m.material.opacity = (1 - k) ** 1.4
      }
      for (const x of Object.values(chamas)) {
        x.forca += (x.quer - x.forca) * (1 - Math.exp(-dtReal * (x.quer > x.forca ? 9 : 5)))
        x.m.visible = x.forca > 0.03
        if (!x.m.visible) continue
        const u = x.m.material.uniforms
        u.uT.value = ts
        u.uForca.value = limitar(x.forca, 0, 1.3)
        u.uCor.value.set(x.cor)
        x.sobra += dt * 34 * x.forca
        if (x.sobra >= 1) {
          api.brasas(x.m.position, Math.floor(x.sobra), x.cor)
          x.sobra %= 1
        }
      }
      const f = fachoM.material.uniforms.uForca
      f.value += (fachoQuer - f.value) * (1 - Math.exp(-dtReal * 3))
      fachoM.visible = f.value > 0.02
    },
  }
  return api
}

/** Dims a criarVivo character: `k` 1 as it was, 0 in the dark. Its uniforms are found once. */
export function escurecer(raiz, k) {
  const us = (raiz.userData.fatores ??= (() => {
    const v = new Map()
    raiz.traverse((o) => {
      for (const m of [o.material].flat()) if (m?.uniforms?.uFator) v.set(m, [m.uniforms.uFator, m.uniforms.uFator.value.clone()])
    })
    return [...v.values()]
  })())
  for (const [u, de] of us) u.value.copy(de).multiplyScalar(k)
}
