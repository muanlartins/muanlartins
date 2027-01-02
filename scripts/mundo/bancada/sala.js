// A room one goes into: its own scene, light and floor, floating in the same sky. Whatever wall stands between the camera
// and the room steps aside. Used by casa.js; any other place inside is made the same way.
//   const s = criarSala({ pintura, hora, w, d }) ; s.cena, s.vestir(obj, giro), s.pintar(mesh, cor), s.luzes([...]),
//   s.obstaculos([{ x, z, w, d, giro }]) ; s.piso (as chao.js's) ; s.hora(H) ; s.passo(camera, dt) ; s.acender(luz, x, z)
import * as THREE from "three"
import { HORAS, LUZ, c, criarCeu, criarMateriais, mapaDeLuz, tempo } from "./visual.js"
import { AREA, BASE_Y, CEL, PASSO_Y, criarChao } from "./chao.js"

/** The hour as it comes indoors: softer, warmer, the lamps on a little even by day. */
function porDentro(h, meia = 0) {
  const e = h.escuro
  // a room with no windows: always the same, lit by its own lamps
  if (meia) return { ...h, luz: c("#ffe3cf").multiplyScalar(meia), sombra: c("#b9a6e0").multiplyScalar(meia), rim: h.rim.clone().multiplyScalar(0.7), lampadas: 1, nuvens: 0, brilho: 1.45 }
  return { ...h, luz: h.luz.clone().lerp(c("#ffe9cf"), 0.45), sombra: h.sombra.clone().lerp(c("#e6d3de"), 0.6 - e * 0.35).multiplyScalar(1 + 0.12 * (1 - e)), lampadas: 0.34 + 0.66 * Math.max(h.lampadas, e), nuvens: 0, brilho: Math.max(h.brilho, 1.2) }
}
const TELA = { w: 320, h: 180 }
/** What's on everybody's screens: the channel between lives. */
function criarTela() {
  const t = document.createElement("canvas"); t.width = TELA.w; t.height = TELA.h
  const g = t.getContext("2d"), tex = new THREE.CanvasTexture(t); tex.colorSpace = THREE.NoColorSpace
  const desenhar = (s) => {
    const f = g.createLinearGradient(0, 0, 0, TELA.h); f.addColorStop(0, "#0a1c6e"); f.addColorStop(1, "#2f6bff"); g.fillStyle = f; g.fillRect(0, 0, TELA.w, TELA.h)
    g.fillStyle = "#39c38f"; g.beginPath(); g.moveTo(0, 180); g.lineTo(0, 128); g.lineTo(320, 128); g.lineTo(320, 180); g.fill(); g.strokeStyle = "rgb(255 255 255 / .55)"; g.lineWidth = 2; g.beginPath(); g.moveTo(160, 128); g.lineTo(160, 180); g.stroke(); g.beginPath(); g.ellipse(160, 154, 46, 13, 0, 0, 7); g.stroke()
    const x = 160 + Math.sin(s * 0.9) * 118, y = 118 - Math.abs(Math.sin(s * 2.1)) * 74; g.fillStyle = "rgb(0 20 71 / .3)"; g.beginPath(); g.ellipse(x, 150, 15, 4, 0, 0, 7); g.fill(); g.fillStyle = "#f4f5f7"; g.beginPath(); g.arc(x, y + 14, 13, 0, 7); g.fill(); g.fillStyle = "#85a7ff"; g.beginPath(); g.arc(x - 3, y + 10, 5, 0, 7); g.fill()
    for (const [i, k] of [[0, "#ff806c"], [1, "#ffc845"]]) { const X = 160 + Math.sin(s * 0.9 - 0.5 - i * 0.7) * 120; g.fillStyle = k; g.fillRect(X - 15, 142 + i * 12, 30, 10); g.fillRect(X - 8, 136 + i * 12, 16, 7) }
    g.fillStyle = "rgb(0 20 71 / .82)"; g.fillRect(112, 8, 96, 22); g.fillStyle = "#f4f5f7"; g.font = "600 15px 'Space Grotesk', sans-serif"; g.textAlign = "center"; g.fillText(`${Math.floor(s / 23) % 4} × ${Math.floor(s / 31) % 3}`, 160, 24)
    tex.needsUpdate = true
  }
  desenhar(0)
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform sampler2D t; varying vec2 u; void main(){ vec3 k = texture2D(t, u).rgb; gl_FragColor = vec4(k * 1.12 + pow(max(1.0 - u.y, 0.0), 3.0) * 0.02, 1.0); }" })
  let ja = -1
  return { mat, passo(s) { const q = Math.floor(s * 12); if (q !== ja) { ja = q; desenhar(s) } } }
}

const ACIMA = 0.012 // the room's floor over the island's, which lies at the very same height and would show through it
/** `mundo`: { cena, origem, area } for a room that stands in the world: no sky nor sun of its own; built at the origin, then `pousar()`. */
export function criarSala({ pintura, hora, w, d, meiaLuz = 0, mundo = null }) {
  const [OX, OY, OZ] = mundo?.origem ?? [0, 0, 0]
  let H = porDentro(hora, meiaLuz), cheia = H, apagada = 0
  const cena = mundo ? new THREE.Group() : new THREE.Scene(), ceu = mundo ? null : criarCeu({ H: hora, pintura }); if (ceu) cena.add(ceu)
  if (meiaLuz && ceu) { ceu.visible = false; cena.background = c("#170c33") } // no windows: the dark all round
  const sol = new THREE.DirectionalLight(0xffffff, 1); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024)
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 }); sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.03
  sol.position.copy(LUZ).multiplyScalar(18); if (!mundo) cena.add(sol, sol.target)
  const area = mundo?.area && { x0: OX + mundo.area[0] - 2, z0: OZ + mundo.area[1] - 2, w: mundo.area[2] - mundo.area[0] + 4, d: mundo.area[3] - mundo.area[1] + 4 }
  const M = criarMateriais({ H, pintura, luzes: mapaDeLuz([], area) }), giros = new Map(), tela = criarTela()
  let LM = mapaDeLuz([], area)
  const mats = (g) => { const k = Math.round((((g / Math.PI) * 180) % 360 + 360) % 360); if (!giros.has(k)) giros.set(k, M.de((k * Math.PI) / 180)); return giros.get(k) }
  const vistaMat = new THREE.ShaderMaterial({
    uniforms: { a: {}, b: {}, d: {}, n: {}, uPintura: pintura, uTempo: tempo, uEscuro: { value: 0 } },
    vertexShader: "varying vec3 p; varying vec2 u; void main(){ u = uv; vec4 w = modelMatrix * vec4(position, 1.0); p = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray uPintura; uniform vec3 a; uniform vec3 b; uniform vec3 d; uniform vec3 n; uniform float uTempo; uniform float uEscuro; varying vec3 p; varying vec2 u;
      void main(){ vec3 v = normalize(p - cameraPosition); float h = clamp(v.y * 1.3 + 0.42 + (u.y - 0.5) * 0.35, 0.0, 1.0);
        vec3 k = mix(d, b, smoothstep(0.1, 0.5, h)); k = mix(k, a, smoothstep(0.5, 1.0, h));
        float x = texture(uPintura, vec3(vec2(atan(v.x, v.z) * 0.9 + uTempo * 0.004, h * 1.3), 9.0)).r; k = mix(k, n, smoothstep(0.5, 0.62, x) * 0.8 * smoothstep(0.95, 0.4, h));
        gl_FragColor = vec4(k * (1.0 + 0.12 * (1.0 - uEscuro)), 1.0); }`,
  })
  const aVista = (h) => { vistaMat.uniforms.a.value = h.ceu[0]; vistaMat.uniforms.b.value = h.ceu[1]; vistaMat.uniforms.d.value = h.ceu[2]; vistaMat.uniforms.n.value = h.nuvemCeu; vistaMat.uniforms.uEscuro.value = h.escuro }
  aVista(hora)
  const S0 = new THREE.Color(), L0 = new THREE.Color(), LAMP = new THREE.Color()
  const daGente = () => { S0.copy(H.sombra).lerp(c("#ffffff"), 0.16); L0.copy(H.luz) }; daGente()

  const ijk = (AREA.w / CEL) | 0, nz = (AREA.d / CEL) | 0, chao = new Uint8Array(ijk * nz), teto = new Uint8Array(ijk * nz)
  const paredes = []
  // the soft dark under one's feet
  const mancha = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.82).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 u; void main(){ float a = 1.0 - smoothstep(0.1, 1.0, length(u)); gl_FragColor = vec4(0.2, 0.09, 0.2, a * a * 0.55); }" }))
  mancha.renderOrder = 1; if (!mundo) cena.add(mancha)
  const s = {
    cena, M, tela, w, d, onde: [OX, OY, OZ], paredes, pontos: [], assentos: [], piso: criarChao(ijk, nz, chao, teto),
    /** Dresses a model for this room. `lisa`: gives light or is glass, no shadow. */
    vestir(o, giro = 0) {
      const m = mats(giro)
      o.traverse((x) => {
        if (x.userData.tipo === "tela" || x.userData.tipo === "vista") { if (!x.children.length) { const p = new THREE.Mesh(new THREE.PlaneGeometry(x.userData.larg, x.userData.alto), x.userData.tipo === "tela" ? tela.mat : vistaMat); x.add(p) } return }
        if (!x.isMesh || x.material === tela.mat || x.material === vistaMat) return
        const n = x.userData.grupo ??= x.name.split(".")[1]?.replace(/_\d+$/, "") ?? x.material.name.replace(/^m_/, "").replace(/\.\d+$/, "")
        x.material = m[n === "tinta" ? "solido" : n] ?? m.solido
        x.castShadow = !mundo && ["solido", "tinta", "vento"].includes(n); x.receiveShadow = !mundo && ["solido", "tinta", "vento"].includes(n)
      })
      return o
    },
    /** The colour of a piece's "tinta", its shading kept. */
    pintar(o, cor) {
      const k = c(cor)
      o.traverse((x) => {
        if (!x.isMesh || x.userData.grupo !== "tinta") return
        const a = x.userData.original ??= x.geometry.attributes.color, n = a.count, v = new Uint8Array(n * 4)
        for (let i = 0; i < n; i++) { const t = Math.min(1, (a.getX(i) + a.getY(i) + a.getZ(i)) / 2.9); v[i * 4] = k.r * t * 255; v[i * 4 + 1] = k.g * t * 255; v[i * 4 + 2] = k.b * t * 255; v[i * 4 + 3] = a.getW(i) * 255 }
        const g = new THREE.BufferGeometry(); for (const [nome, at] of Object.entries(x.geometry.attributes)) if (nome !== "color") g.setAttribute(nome, at)
        g.setAttribute("color", new THREE.BufferAttribute(v, 4, true)); g.setIndex(x.geometry.index); g.boundingSphere = x.geometry.boundingSphere; g.boundingBox = x.geometry.boundingBox; x.geometry = g
      })
    },
    luzes(l) { LM.uLmCor.value.dispose(); LM.uLmDir.value.dispose(); LM = mapaDeLuz(mundo ? l.map((k) => ({ ...k, p: new THREE.Vector3(k.p.x + OX, k.p.y + OY, k.p.z + OZ) })) : l, area); M.comuns.uMapa.value = LM.uMapa.value; M.comuns.uLmCor.value = LM.uLmCor.value; M.comuns.uLmDir.value = LM.uLmDir.value },
    acender(l, x, z, y = null) { if (y !== null) { mancha.position.set(x, 0.035, z); mancha.visible = y < 0.3 } LM.em(x, z, LAMP).multiplyScalar(H.lampadas * 0.5); l.uSombra.value.copy(S0).add(LAMP); l.uCorLuz.value.copy(L0).add(LAMP); l.uRim.value.copy(H.rim) },
    /** What can't be walked through, and `pisos`: stages one climbs on, [{ x, z, w, d, alto }]. */
    obstaculos(lista, pisos = []) {
      const i0 = Math.floor((-w / 2 - AREA.x0) / CEL) - 1, i1 = Math.ceil((w / 2 - AREA.x0) / CEL) + 1, j0 = Math.floor((-d / 2 - AREA.z0) / CEL) - 1, j1 = Math.ceil((d / 2 - AREA.z0) / CEL) + 1
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = AREA.x0 + (i + 0.5) * CEL, z = AREA.z0 + (j + 0.5) * CEL, f = 0.2
        let ok = Math.abs(x) < w / 2 - f && Math.abs(z) < d / 2 - f
        for (const o of lista) { if (!ok) break; const a = Math.cos(o.giro), b = Math.sin(o.giro), dx = x - o.x, dz = z - o.z; if (Math.abs(dx * a - dz * b) < o.w / 2 + f && Math.abs(dx * b + dz * a) < o.d / 2 + f) ok = false }
        const alto = Math.max(0, ...pisos.filter((o) => Math.abs(x - o.x) < o.w / 2 && Math.abs(z - o.z) < o.d / 2).map((o) => o.alto))
        chao[j * ijk + i] = ok ? Math.round((alto - BASE_Y) / PASSO_Y) + 1 : 0
      }
    },
    /** The floor of a place with a shape of its own: `livre(x, z)` for each cell of the rectangle. */
    marcarChao(x0, z0, x1, z1, livre) {
      for (let j = Math.floor((z0 - AREA.z0) / CEL); j < (z1 - AREA.z0) / CEL; j++) for (let i = Math.floor((x0 - AREA.x0) / CEL); i < (x1 - AREA.x0) / CEL; i++) chao[j * ijk + i] = livre(AREA.x0 + (i + 0.5) * CEL, AREA.z0 + (j + 0.5) * CEL) ? Math.round((0 - BASE_Y) / PASSO_Y) + 1 : 0
    },
    /** Into its place in the world: its seats and what can be done in it with it. */
    pousar() {
      for (const o of cena.children.filter((o) => o.isLight)) o.removeFromParent() // the world's sun is the only one
      cena.position.set(OX, OY + ACIMA, OZ); mundo.cena.add(cena); cena.updateMatrixWorld(true)
      for (const b of [...s.assentos, ...s.pontos]) { b.x += OX; b.z += OZ; b.base = OY }
    },
    /** The house lights, 0 on to 1 down: what's on the screen is what lights the room. */
    penumbra(k) { apagada = k; H = { ...cheia, luz: cheia.luz.clone().multiplyScalar(1 - 0.5 * k), sombra: cheia.sombra.clone().lerp(c("#4a5fb0"), 0.35 * k).multiplyScalar(1 - 0.45 * k), lampadas: cheia.lampadas * (1 - 0.62 * k), brilho: 1 + (cheia.brilho - 1) * (1 - k) }; M.hora(H); daGente() },
    hora(h) { H = cheia = porDentro(h, meiaLuz); if (apagada) s.penumbra(apagada); else M.hora(H); ceu?.hora(h); aVista(h); daGente() },
    passo(camera, seg) {
      ceu?.position.copy(camera.position); tela.passo(seg)
      for (const p of paredes) p.o.visible = (camera.position.x - OX) * p.nx + (camera.position.z - OZ) * p.nz < p.longe - 0.1
    },
  }
  return s
}
export { HORAS }
