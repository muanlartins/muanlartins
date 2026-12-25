// The podium's air (2026-12-25; Luan: "trazer uma atmosfera mais bem-feita e trabalhada e menos improvisada"): what
// turns the baked square into a night show. Over the picture personagem.js's criarDesenho draws (its colours, and the
// normals and depth it keeps for the ink), each pixel is put back in its place in the square and lit again: a cool
// night over everything, the stage's lamps and a follow spot on whoever matters, the people's real shadows on the
// floor and the steps, haze with the distance; then the glow of what shines, the background out of focus in the close
// shots, and the grade. Also what floats in it: dust in the light, the crowd's phones in the suspense and their
// cameras' flashes in the party.
import * as THREE from "three"

const TELA = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`
const N_LUZES = 6
const PX_SOMBRA = 2048

/**
 * `renderer`, `desenho` (criarDesenho({ hdr: true })), `w`, `h` in drawn pixels. `atualizar(dt, s)` and then
 * `desenhar(cena, camera, ss, dist, sombreiam)` each frame, `sombreiam` the objects that cast a shadow; `seguir(p, k)`
 * the follow spot; `noite(k)` 0 the show … 1 the suspense; `celulares(k)`, `flashes(k)` 0 … 1 the crowd's.
 */
export function criarClima({ desenho, w, h, cena, lugares = [], altura = 1.6 }) {
  const { renderer } = desenho
  const meio = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
  const alvo = (k, extra = {}) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)), { ...meio, ...extra })
  const cru = alvo(1)
  const luz = alvo(1)
  const desc = [alvo(2), alvo(4), alvo(4)] // out of focus
  const brilhos = [2, 4, 8, 16, 32].map((k) => alvo(k))
  const sobe = [2, 4, 8, 16].map((k) => alvo(k))
  const mapaSombra = new THREE.WebGLRenderTarget(PX_SOMBRA, PX_SOMBRA, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })

  // --- The lamps -----------------------------------------------------------------------------------------------------
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  // { de, para, cor, forca, abre: [full, none] (radians) }
  const lampadas = [
    { de: V(-5, 9.5, 9.5), para: V(-0.2, 0.5, 0.1), cor: [1.0, 0.9, 0.74], forca: 0.62, abre: [0.2, 0.44], sombra: true },
    { de: V(7, 8, 7.5), para: V(0.4, 0.6, 0), cor: [0.72, 0.82, 1.0], forca: 0.24, abre: [0.22, 0.46] },
    { de: V(0, 10, 2.5), para: V(0, 0, -4.8), cor: [1.0, 0.88, 0.7], forca: 0.27, abre: [0.16, 0.4] },
    { de: V(4, 11, 8), para: V(0, 0, 0), cor: [1.0, 0.97, 0.9], forca: 0, abre: [0.05, 0.14] }, // the follow spot
    { de: V(-3, 8, 2), para: V(-6, 0.6, -5.4), cor: [0.86, 0.8, 1.0], forca: 0.26, abre: [0.3, 0.75] }, // the stands
    { de: V(3, 8, 2), para: V(6, 0.6, -5.4), cor: [0.86, 0.8, 1.0], forca: 0.26, abre: [0.3, 0.75] },
  ]
  const uLuz = Array.from({ length: N_LUZES }, () => ({ de: V(0, 0, 0), dir: V(0, -1, 0), cor: V(0, 0, 0), abre: new THREE.Vector2(1, 0) }))
  const camLuz = new THREE.OrthographicCamera(-8.2, 8.2, 7, -7, 1, 32)
  camLuz.position.set(-5, 11.5, 8)
  camLuz.lookAt(0, 0, -2.6)
  camLuz.updateMatrixWorld()
  camLuz.updateProjectionMatrix()

  const passar = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ uniforms, defines, vertexShader: TELA, fragmentShader: frag, depthTest: false, depthWrite: false, blending: THREE.NoBlending })
  const acender = passar(
    /* glsl */ `
    uniform sampler2D tCor, tG, tS; uniform mat4 uProjInv, uMundo, uParaLuz; uniform vec2 uMeia; uniform float uNoite, uFoco, uDesfoca;
    uniform vec3 uDe[N], uDir[N], uCorL[N]; uniform vec2 uAbre[N];
    varying vec2 vUv;
    float ruido(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    float sombra(vec3 w){
      vec3 l = (uParaLuz * vec4(w, 1.0)).xyz; vec2 uv = l.xy / uMeia * 0.5 + 0.5; float d = -l.z;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 1.0;
      float gira = ruido(gl_FragCoord.xy) * 6.2831; float ha = 0.0, dist = 0.0;
      for (int i = 0; i < 6; i++) { float a = gira + float(i) * 1.0472; float s = texture2D(tS, uv + vec2(cos(a), sin(a)) * 0.006 * (0.3 + 0.14 * float(i))).a; if (s > 0.0 && s < d - 0.07) { ha += 1.0; dist += d - s; } }
      if (ha < 0.5) return 1.0;
      // soft with the distance: crisp at the feet, loose at the head's
      float r = clamp(dist / ha * 0.0042, 0.0009, 0.0075); float n = 0.0;
      for (int i = 0; i < 16; i++) { float a = gira + float(i) * 2.39996; float q = r * sqrt((float(i) + 0.5) / 16.0); float s = texture2D(tS, uv + vec2(cos(a), sin(a)) * q).a; n += s > 0.0 && s < d - 0.07 ? 0.0 : 1.0; }
      return n / 16.0;
    }
    void main(){
      vec4 c = texture2D(tCor, vUv); if (!(c.r + c.g + c.b < 200.0)) c = vec4(4.0); // an infinite pixel would spread as a black square
      c.rgb = max(c.rgb, 0.0); vec4 g = texture2D(tG, vUv);
      if (g.a <= 0.0) { gl_FragColor = vec4(c.rgb, uDesfoca * 0.35); return; }
      vec4 p = uProjInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 v = p.xyz / p.w; v *= g.a / -v.z;
      vec3 w = (uMundo * vec4(v, 1.0)).xyz;
      vec3 n = normalize(mat3(uMundo) * vec3(g.xy, sqrt(max(1.0 - dot(g.xy, g.xy), 0.0))));
      bool gente = g.b >= 0.0;
      // the night: blue, a little deeper up the walls and away from the stage
      float longe = smoothstep(2.5, 11.0, length(w.xz - vec2(0.0, 0.2)));
      vec3 amb = mix(vec3(0.60, 0.62, 0.78), vec3(0.43, 0.45, 0.66), longe) * mix(1.0, 0.86, smoothstep(1.5, 6.0, w.y));
      if (gente) amb = mix(amb, vec3(0.60, 0.60, 0.72), 0.6);
      vec3 l = amb; float s = 1.0;
      if (w.y < 3.2 && !gente) s = sombra(w + n * 0.03); // on people the toon's own shade is enough: the map's would speckle it
      for (int i = 0; i < N; i++) {
        vec3 d = w - uDe[i]; float q = length(d); d /= q;
        float cone = smoothstep(uAbre[i].y, uAbre[i].x, dot(d, uDir[i]));
        float bate = gente ? 0.30 + 0.30 * max(dot(n, -d), 0.0) : 0.35 + 0.65 * max(dot(n, -d), 0.0);
        l += uCorL[i] * cone * bate * (i == 0 || i == 3 ? s : mix(0.62, 1.0, s));
      }
      l = mix(l, (gente ? vec3(0.74, 0.80, 1.0) : vec3(0.60, 0.68, 0.98)) + (l - amb), uNoite);
      // people keep their own colours, however many lamps are on them
      if (gente) { float k = max(l.r, max(l.g, l.b)); l *= min(1.0, 1.06 / k); }
      l *= mix(0.60, 1.0, s);
      // gold catches the lamps wherever it is (its hue, off the floor: wood is redder)
      float ouro = gente ? 0.0 : smoothstep(0.35, 0.6, (c.r - c.b) / max(c.r, 0.02)) * smoothstep(0.60, 0.70, c.g / max(c.r, 0.02)) * step(0.1, w.y);
      vec3 o = c.rgb * l * (1.0 + ouro * mix(0.75, 0.3, uNoite));
      // haze: the far side in the night's blue, thicker near the floor
      float nevoa = (1.0 - exp(-max(g.a - 5.0, 0.0) * 0.021)) * mix(1.0, 0.45, smoothstep(0.0, 6.0, w.y));
      o = mix(o, vec3(0.20, 0.23, 0.50) * mix(1.0, 0.42, uNoite), nevoa * 0.62);
      // out of focus behind who's being looked at (a little in front too)
      float fora = max((g.a - uFoco - 0.7) / (uFoco * 0.75 + 1.0), (uFoco * 0.55 - g.a) / (uFoco * 0.4) );
      gl_FragColor = vec4(o, clamp(fora, 0.0, 1.0) * uDesfoca);
    }`,
    {
      tCor: { value: cru.texture }, tG: { value: desenho.g }, tS: { value: mapaSombra.texture }, uProjInv: { value: new THREE.Matrix4() }, uMundo: { value: new THREE.Matrix4() }, uParaLuz: { value: camLuz.matrixWorldInverse },
      uMeia: { value: new THREE.Vector2(8.2, 7) }, uNoite: { value: 0 }, uFoco: { value: 6 }, uDesfoca: { value: 0 },
      uDe: { value: uLuz.map((x) => x.de) }, uDir: { value: uLuz.map((x) => x.dir) }, uCorL: { value: uLuz.map((x) => x.cor) }, uAbre: { value: uLuz.map((x) => x.abre) },
    },
    { N: N_LUZES },
  )
  // halves with 13 taps (no shimmer), the background's by how far out of focus it is, so nobody sharp bleeds into it
  const metade = passar(
    /* glsl */ `uniform sampler2D t; uniform vec2 uPx; uniform float uModo; varying vec2 vUv;
    vec4 le(vec2 o){ vec4 c = texture2D(t, vUv + o * uPx);
      if (uModo > 1.5) { float m = max(c.r, max(c.g, c.b)); return vec4(min(c.rgb * smoothstep(0.98, 1.5, m), vec3(6.0)), 1.0); }
      return uModo > 0.5 ? vec4(c.rgb * (c.a + 0.0005), c.a + 0.0005) : c; }
    void main(){
      vec4 s = le(vec2(0.0)) * 0.125;
      s += (le(vec2(-1.0, -1.0)) + le(vec2(1.0, -1.0)) + le(vec2(-1.0, 1.0)) + le(vec2(1.0, 1.0))) * 0.125;
      s += (le(vec2(-2.0, 0.0)) + le(vec2(2.0, 0.0)) + le(vec2(0.0, -2.0)) + le(vec2(0.0, 2.0))) * 0.0625;
      s += (le(vec2(-2.0, -2.0)) + le(vec2(2.0, -2.0)) + le(vec2(-2.0, 2.0)) + le(vec2(2.0, 2.0))) * 0.03125;
      gl_FragColor = s;
    }`,
    { t: { value: null }, uPx: { value: new THREE.Vector2() }, uModo: { value: 0 } },
  )
  const tenda = passar(
    /* glsl */ `uniform sampler2D t, tMais; uniform vec2 uPx; uniform float uMais; varying vec2 vUv;
    void main(){ vec4 s = texture2D(t, vUv) * 4.0;
      s += (texture2D(t, vUv + vec2(uPx.x, 0.0)) + texture2D(t, vUv - vec2(uPx.x, 0.0)) + texture2D(t, vUv + vec2(0.0, uPx.y)) + texture2D(t, vUv - vec2(0.0, uPx.y))) * 2.0;
      s += texture2D(t, vUv + uPx) + texture2D(t, vUv - uPx) + texture2D(t, vUv + vec2(uPx.x, -uPx.y)) + texture2D(t, vUv + vec2(-uPx.x, uPx.y));
      gl_FragColor = s / 16.0 + texture2D(tMais, vUv) * uMais; }`,
    { t: { value: null }, tMais: { value: null }, uPx: { value: new THREE.Vector2() }, uMais: { value: 0 } },
  )
  const revelar = passar(
    /* glsl */ `uniform sampler2D tLuz, tFora, tBrilho; uniform float uT, uNoite; varying vec2 vUv;
    float ruido(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT * 7.1) * 43758.5453); }
    void main(){
      vec4 a = texture2D(tLuz, vUv); vec4 f = texture2D(tFora, vUv);
      vec3 c = mix(a.rgb, f.rgb / max(f.a, 0.0005), smoothstep(0.06, 0.55, a.a));
      c += texture2D(tBrilho, vUv).rgb * 0.13;
      // the shoulder: what's over the white rolls off, keeping its colour
      float m = max(c.r, max(c.g, c.b)); if (m > 0.78) c *= (0.78 + 0.22 * (1.0 - exp(-(m - 0.78) / 0.30))) / m;
      // the grade: deeper in the blue, warm in the light, a touch more contrast and colour
      float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(y), c, 1.12);
      c += mix(vec3(-0.012, -0.006, 0.022), vec3(0.018, 0.006, -0.014), smoothstep(0.1, 0.75, y));
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.28);
      vec2 q = (vUv - vec2(0.56, 0.52)) * vec2(1.0, 0.86);
      c *= 1.0 - 0.42 * smoothstep(0.34, 0.92, length(q) * 1.25);
      c += (ruido(vUv * 1000.0) - 0.5) * 0.012;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
    { tLuz: { value: luz.texture }, tFora: { value: desc[2].texture }, tBrilho: { value: sobe[0].texture }, uT: { value: 0 }, uNoite: { value: 0 } },
  )
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), acender)
  quad.frustumCulled = false
  const camTela = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const passo = (mat, para) => {
    quad.material = mat
    renderer.setRenderTarget(para)
    renderer.render(quad, camTela)
  }
  const px = (rt, k = 1) => new THREE.Vector2(k / rt.width, k / rt.height)

  // --- What floats in the light, and the crowd's lights -----------------------------------------------------------------
  const pontos = (n, atributos, uniforms, vert, frag) => {
    const g = new THREE.BufferGeometry()
    for (const [k, [v, t]] of Object.entries(atributos)) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), t))
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    m.frustumCulled = false
    m.renderOrder = 6
    cena.add(m)
    return m
  }
  const TAM = `projectionMatrix[1][1] * ${(h * 0.5).toFixed(1)} / -mv.z`
  const uPo = { uT: { value: 0 }, uForca: { value: 1 } }
  {
    const n = 420
    const p = []
    const d = []
    for (let i = 0; i < n; i++) {
      p.push(Math.random() * 15 - 7.5, Math.random() * 5.2, Math.random() * 12 - 7.5)
      d.push(Math.random(), Math.random())
    }
    pontos(n, { position: [p, 3], dado: [d, 2] }, uPo,
      `attribute vec2 dado; uniform float uT, uForca; varying float vA; void main(){ vec3 p = position; float s = dado.x * 6.28;
        p += vec3(sin(uT * (0.12 + dado.y * 0.1) + s) * 0.9, sin(uT * 0.17 + s * 3.0) * 0.35, cos(uT * 0.1 + s * 2.0) * 0.6); p.y = mod(p.y - uT * (0.03 + 0.05 * dado.x), 5.2);
        vec4 mv = viewMatrix * vec4(p, 1.0); float perto = -mv.z; vA = uForca * (0.35 + 0.65 * dado.y) * (0.55 + 0.45 * sin(uT * (0.7 + dado.x) + s)) * smoothstep(1.2, 2.6, perto) * smoothstep(17.0, 9.0, perto);
        gl_Position = projectionMatrix * mv; gl_PointSize = clamp((0.012 + 0.016 * dado.x) * ${TAM}, 1.5, 9.0); }`,
      `varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.1, r) * vA; gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * a * 0.62, a); }`)
  }
  const uCel = { uT: { value: 0 }, uCel: { value: 0 }, uFlash: { value: 0 } }
  if (lugares.length) {
    const p = []
    const d = []
    lugares.forEach((l) => {
      const lado = Math.random() < 0.5 ? 1 : -1
      p.push(l.x + Math.cos(l.giro ?? 0) * 0.26 * lado + Math.sin(l.giro ?? 0) * 0.24, l.y + altura * (0.9 + Math.random() * 0.18), l.z - Math.sin(l.giro ?? 0) * 0.26 * lado + Math.cos(l.giro ?? 0) * 0.24)
      d.push(Math.random(), Math.random())
    })
    pontos(lugares.length, { position: [p, 3], dado: [d, 2] }, uCel,
      `attribute vec2 dado; uniform float uT, uCel, uFlash; varying vec3 vC; varying float vA;
        float h(float x){ return fract(sin(x * 91.7) * 43758.5); }
        void main(){ vec3 p = position; float s = dado.x * 6.28;
          // the lamps come on one by one, swaying slowly together, not quite
          float cel = step(dado.y, 0.75) * smoothstep(dado.x * 0.7, dado.x * 0.7 + 0.25, uCel);
          p.x += sin(uT * 1.5 + s * 0.35 + position.x * 0.25) * 0.09 * cel;
          // a flash: a twentieth of a second, at no beat
          float tic = floor(uT * 14.0); float fl = step(1.0 - 0.018 * uFlash, h(tic * 0.013 + dado.x * 7.0)) * uFlash;
          vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          vC = mix(vec3(0.82, 0.90, 1.0), vec3(1.0), fl); vA = cel * (0.75 + 0.25 * sin(uT * 3.0 + s)) + fl * 2.2;
          gl_PointSize = vA > 0.01 ? clamp((0.17 + 0.3 * fl) * ${TAM}, 2.0, 60.0) : 0.0; }`,
      `varying vec3 vC; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = (smoothstep(0.5, 0.15, r) + 0.35 * pow(max(1.0 - r, 0.0), 2.0)) * vA; if (a < 0.004) discard; gl_FragColor = vec4(vC * a * 3.0, a); }`)
  }

  const quer = { noite: 0, cel: 0, flash: 0, segue: 0, desfoca: 0 }
  const agora = { ...quer }
  const onde = V(0, 0.8, 0)
  const pontoSegue = V(0, 0.8, 0)
  const antes = []
  return {
    seguir(p, k = 1) {
      if (p) onde.copy(p)
      quer.segue = k
    },
    noite: (k) => (quer.noite = k),
    celulares: (k) => (quer.cel = k),
    flashes: (k) => (quer.flash = k),
    /** How far out of focus the background goes, 0 … 1 (`ja`: at once, on a cut). */
    desfocar(k, ja = false) {
      quer.desfoca = k
      if (ja) agora.desfoca = k
    },
    desfocado: () => agora.desfoca > 0.5,
    atualizar(dt, s) {
      for (const [k, vel] of [["noite", 1.7], ["cel", 0.8], ["flash", 2.5], ["segue", 2.2], ["desfoca", 3]]) agora[k] += (quer[k] - agora[k]) * (1 - Math.exp(-dt * vel))
      pontoSegue.lerp(onde, 1 - Math.exp(-dt * 3.2))
      lampadas[3].para.copy(pontoSegue)
      const fica = [1 - agora.noite, 1 - agora.noite, 1 - agora.noite * 0.85, 1, 1 - agora.noite * 0.9, 1 - agora.noite * 0.9]
      lampadas[3].forca = 0.5 * agora.segue
      lampadas.forEach((l, i) => {
        const u = uLuz[i]
        u.de.copy(l.de)
        u.dir.subVectors(l.para, l.de).normalize()
        u.cor.fromArray(l.cor).multiplyScalar(l.forca * fica[i])
        u.abre.set(Math.cos(l.abre[0]), Math.cos(l.abre[1]))
      })
      acender.uniforms.uNoite.value = agora.noite
      revelar.uniforms.uNoite.value = agora.noite
      revelar.uniforms.uT.value = s % 61
      uPo.uT.value = s
      uPo.uForca.value = 1 - 0.6 * agora.noite
      uCel.uT.value = s
      uCel.uCel.value = agora.cel
      uCel.uFlash.value = agora.flash
    },
    desenhar(cena, camera, ss, dist, sombreiam) {
      // who casts: only them, in their depth's material, from the key lamp
      antes.length = 0
      for (const o of cena.children) {
        antes.push(o.visible)
        o.visible = o.visible && sombreiam.has(o)
      }
      const trocados = []
      const escondidos = []
      for (const o of sombreiam)
        if (o.visible)
          o.traverse((m) => {
            if (m.userData.g) {
              trocados.push([m, m.material])
              m.material = m.userData.g
            } else if (m.visible && (m.isMesh || m.isSprite)) {
              escondidos.push(m)
              m.visible = false
            }
          })
      renderer.setRenderTarget(mapaSombra)
      renderer.setClearColor(0x000000, 0)
      renderer.clear()
      renderer.render(cena, camLuz)
      for (const [m, mat] of trocados) m.material = mat
      for (const m of escondidos) m.visible = true
      cena.children.forEach((o, i) => (o.visible = antes[i]))

      desenho.desenhar(cena, camera, ss, dist, cru)
      const u = acender.uniforms
      u.uProjInv.value.copy(camera.projectionMatrixInverse)
      u.uMundo.value.copy(camera.matrixWorld)
      u.uFoco.value = dist
      u.uDesfoca.value = agora.desfoca
      passo(acender, luz)
      const reduzir = (de, para, modo, k = 1) => {
        metade.uniforms.t.value = de.texture
        metade.uniforms.uPx.value.copy(px(de, k))
        metade.uniforms.uModo.value = modo
        passo(metade, para)
      }
      reduzir(luz, desc[0], 1)
      reduzir(desc[0], desc[1], 0)
      tenda.uniforms.t.value = desc[1].texture
      tenda.uniforms.uPx.value.copy(px(desc[1], 1.5))
      tenda.uniforms.uMais.value = 0
      passo(tenda, desc[2])
      reduzir(luz, brilhos[0], 2)
      for (let i = 1; i < brilhos.length; i++) reduzir(brilhos[i - 1], brilhos[i], 0)
      for (let i = sobe.length - 1; i >= 0; i--) {
        const de = i === sobe.length - 1 ? brilhos[i + 1] : sobe[i + 1]
        tenda.uniforms.t.value = de.texture
        tenda.uniforms.tMais.value = brilhos[i].texture
        tenda.uniforms.uPx.value.copy(px(de))
        tenda.uniforms.uMais.value = 1
        passo(tenda, sobe[i])
      }
      passo(revelar, null)
    },
    descartar() {
      for (const r of [cru, luz, ...desc, ...brilhos, ...sobe, mapaSombra]) r.dispose()
      for (const m of [acender, metade, tenda, revelar]) m.dispose()
      quad.geometry.dispose()
    },
  }
}
