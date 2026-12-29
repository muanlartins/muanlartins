// The boxing arena of ringue.html: the ring, the ringside, the stands, the truss and the hall, modelled and lit in
// Blender (scripts/ringue/blender/ → arena/arena.glb, its light baked in Cycles) and drawn as baked; what moves is
// made here: the ropes giving, the LED boards, the jumbotron, the moving heads and their beams, the crowd's flashes.
//
// montarArena({ THREE, cena, render, leve }) → { MEIO, ALTO, CANTOS, lugares, mesas, distantes, desenharTelao,
//   banquinhos, sino, batida, corda, luzEm, iluminar, penumbra, atualizar }, all in the page's metres, the canvas' centre over
//   the origin, x east (blue), z south (the camera's side).
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

const MEIO = 2.05
const ALTO = 0.5
const CORES = { a: "#ff2f48", b: "#2f74ff", n: "#dfe8ff", klein: "#1f4dff" }

export async function montarArena({ THREE, cena, render, leve = false, base = new URL("./arena/", import.meta.url).href } = {}) {
  const [glb, marcas] = await Promise.all([new GLTFLoader().loadAsync(`${base}arena.glb`), fetch(`${base}marcas.json`).then((r) => r.json())])
  const grupo = new THREE.Group()
  grupo.name = "arena"
  cena.add(grupo)

  // the bake is already graded: nothing maps its tones again
  render.toneMapping = THREE.NoToneMapping
  render.shadowMap.enabled = true
  render.shadowMap.type = THREE.PCFSoftShadowMap
  cena.background = new THREE.Color("#070b1f")
  cena.fog = new THREE.Fog("#0b1233", 7, 34)

  // ---------- the baked meshes ----------
  const aniso = Math.min(8, render.capabilities.getMaxAnisotropy())
  const mats = new Map()
  const assado = (m) => {
    if (!mats.has(m.name)) {
      if (m.map) m.map.anisotropy = aniso
      mats.set(m.name, new THREE.MeshBasicMaterial({ name: m.name, map: m.map ?? null, vertexColors: !m.map }))
    }
    return mats.get(m.name)
  }
  const soltos = {}
  const fixos = []
  glb.scene.updateMatrixWorld(true)
  glb.scene.traverse((o) => {
    if (!o.isMesh) return
    o.material = assado(o.material)
    if (o.userData.px != null) soltos[o.name] = o
    else fixos.push(o)
  })
  for (const o of fixos) {
    grupo.add(o)
    o.matrixAutoUpdate = false
    o.updateMatrix()
  }

  // ---------- the ropes: one mesh, bent by the shader where something leans on them, springing back ----------
  // per side (south, east, north, west): where along it, how high, how far out
  const lados = [0, 1, 2, 3].map(() => ({ s: 0, y: 1, x: 0, v: 0 }))
  const uCordas = { value: lados.map(() => new THREE.Vector3(0, 1, 0)) }
  const cordas = fixos.find((o) => o.name === "cordas")
  if (cordas) {
    const m = cordas.material.clone()
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uCordas = uCordas
      sh.vertexShader = "uniform vec3 uCordas[4];\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        { bool ns = abs(transformed.z) > abs(transformed.x);
          int l = ns ? (transformed.z > 0.0 ? 0 : 2) : (transformed.x > 0.0 ? 1 : 3);
          vec3 c = uCordas[l]; float s = ns ? transformed.x : transformed.z;
          float ponta = 1.0 - pow(min(1.0, abs(s) / 1.92), 4.0);
          float k = c.z * exp(-pow((s - c.x) / 0.75, 2.0)) * exp(-pow((transformed.y - c.y) / 0.42, 2.0)) * ponta;
          if (ns) transformed.z += sign(transformed.z) * k; else transformed.x += sign(transformed.x) * k;
          transformed.y -= abs(k) * 0.25; }`)
    }
    cordas.material = m
    cordas.frustumCulled = false
  }
  function corda(ponto, forca = 1) {
    const ns = Math.abs(ponto.z) > Math.abs(ponto.x)
    const l = lados[ns ? (ponto.z > 0 ? 0 : 2) : ponto.x > 0 ? 1 : 3]
    l.s = Math.max(-1.7, Math.min(1.7, ns ? ponto.x : ponto.z))
    l.y = ALTO + Math.max(0.17, Math.min(0.71, ponto.y - ALTO))
    l.v += 2.6 * forca
  }

  // ---------- the seats and chairs, instanced ----------
  const M = new THREE.Matrix4()
  const Q = new THREE.Quaternion()
  const P = new THREE.Vector3()
  const UM = new THREE.Vector3(1, 1, 1)
  const Y = new THREE.Vector3(0, 1, 0)
  const X = new THREE.Vector3(1, 0, 0)
  const cor = new THREE.Color()
  const porTipo = (t) => marcas.filter((m) => m.tipo === t)
  for (const t of ["cadeira_a", "cadeira_b", "cadeira_n", "poltrona_a", "poltrona_b", "poltrona_n"]) {
    const ms = porTipo(t)
    if (!soltos[t] || !ms.length) continue
    const im = new THREE.InstancedMesh(soltos[t].geometry, soltos[t].material, ms.length)
    ms.forEach((m, i) => {
      im.setMatrixAt(i, M.compose(P.set(m.x, m.y, m.z), Q.setFromAxisAngle(Y, m.giro), UM))
      // baked at one place: the rows fall off into the dark, and no two seats are quite alike
      const k = t.startsWith("poltrona") ? (1.18 - m.fila * 0.105) * (0.93 + 0.14 * Math.abs(Math.sin(i * 12.9898))) : 1 - (m.fila || 0) * 0.12
      im.setColorAt(i, cor.setScalar(k))
    })
    grupo.add(im)
  }

  // ---------- the people's places ----------
  const ladoDe = (m) => (m.lado === "oeste" ? "a" : m.lado === "leste" ? "b" : null)
  const nota = (l) => Math.abs(Math.atan2(l.x - 0.4, 4.6 - l.z)) * 2 + Math.hypot(l.x, l.z - 4.6) * 0.22
  const lugares = []
  for (const k of ["a", "b"])
    for (const m of porTipo(`cadeira_${k}`)) lugares.push({ x: m.x, y: 0.405, z: m.z, giro: m.giro, sentado: true, lado: k, fila: m.fila })
  // the tables' five (the commentators, the judges, the timekeeper), behind the fight in every shot: the first to fill
  const mesas = porTipo("cadeira_n").map((m) => ({ x: m.x, y: 0.405, z: m.z, giro: m.giro, sentado: true, lado: null, fila: 0, papel: "mesa" }))
  const poltronas = ["a", "b", "n"].flatMap((k) => porTipo(`poltrona_${k}`))
  const emPe = (m) => ({ x: m.x + Math.sin(m.giro) * 0.2, y: m.y, z: m.z + Math.cos(m.giro) * 0.2, giro: m.giro, sentado: false, lado: ladoDe(m), fila: m.fila })
  const perto = new Set(poltronas.filter((m) => m.lado === "norte" && m.fila < 2).sort((p, q) => Math.abs(p.x) + p.fila * 0.8 - Math.abs(q.x) - q.fila * 0.8).slice(0, 20))
  for (const m of perto) lugares.push(emPe(m))
  lugares.sort((p, q) => nota(p) - nota(q))
  lugares.unshift(...mesas.sort((p, q) => Math.abs(p.x) - Math.abs(q.x)))
  const distantes = poltronas.filter((m) => !perto.has(m)).map((m) => {
    const { x, y, z, giro, lado, fila } = emPe(m)
    return { x, y, z, giro, lado, fila }
  })

  // ---------- the stools and the bell ----------
  const solta = (nome) => {
    const g = new THREE.Group()
    const o = soltos[nome]
    if (o) {
      g.add(o)
      o.position.set(0, 0, 0)
      g.position.set(o.userData.px, o.userData.py, o.userData.pz)
      g.rotation.y = o.userData.giro
    }
    grupo.add(g)
    return g
  }
  const banquinhos = { a: solta("banquinho_a"), b: solta("banquinho_b"), altura: 0.32 }
  banquinhos.a.visible = banquinhos.b.visible = false
  const sinoG = solta("sino")
  const sino = sinoG.position.clone().add(new THREE.Vector3(0, 0.12, 0))
  let batidaEm = -9
  let relogio = 0
  const batida = () => (batidaEm = relogio)

  // ---------- the LED boards: the barriers', the upper ring's, the portals' ----------
  function letreiro(fundo, letra, texto) {
    const c = document.createElement("canvas")
    c.width = 2048
    c.height = 96
    const g = c.getContext("2d")
    const d = g.createLinearGradient(0, 0, 0, 96)
    d.addColorStop(0, fundo[0])
    d.addColorStop(1, fundo[1])
    g.fillStyle = d
    g.fillRect(0, 0, 2048, 96)
    g.textBaseline = "middle"
    g.fillStyle = letra
    g.font = '700 58px "Space Grotesk", sans-serif'
    // spread to fill the strip exactly, so it wraps without a seam
    const larg = texto.map((t) => g.measureText(t).width)
    const vao = (2048 - larg.reduce((a, b) => a + b, 0)) / texto.length
    let x = vao / 2
    texto.forEach((t, i) => {
      g.fillStyle = t === "Σ" ? "#ffcf5c" : letra
      g.fillText(t, x, 51)
      x += larg[i] + vao
    })
    // the panel's lamps
    g.fillStyle = "rgba(0,0,10,0.26)"
    for (let i = 0; i < 2048; i += 4) g.fillRect(i, 0, 1, 96)
    for (let i = 0; i < 96; i += 4) g.fillRect(0, i, 2048, 1)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = THREE.RepeatWrapping
    t.anisotropy = aniso
    return new THREE.MeshBasicMaterial({ map: t, fog: false })
  }
  await document.fonts?.load?.('700 58px "Space Grotesk"').catch(() => {})
  const paineis = {
    a: letreiro(["#c3122b", "#6d0414"], "#ffffff", ["CANTO VERMELHO", "Σ", "RINGUE", "Σ"]),
    b: letreiro(["#1c55ea", "#07207c"], "#ffffff", ["CANTO AZUL", "Σ", "RINGUE", "Σ"]),
    n: letreiro(["#0b34c0", "#03104d"], "#ffffff", ["RESOLUÇÃO DE CONFLITOS", "Σ", "RINGUE", "Σ"]),
  }
  const placas = { a: [], b: [], n: [] }
  function placa(m, k, inteira = false) {
    const g = new THREE.PlaneGeometry(m.largura, m.altura)
    const u = g.attributes.uv
    const voltas = m.largura / m.altura / (2048 / 96)
    for (let i = 0; i < u.count; i++) u.setX(i, inteira ? u.getX(i) * voltas : u.getX(i) * voltas + m.x * 0.13)
    g.applyMatrix4(M.compose(P.set(m.x, m.y, m.z), Q.setFromAxisAngle(Y, m.giro), UM))
    placas[k].push(g)
  }
  for (const m of porTipo("led")) placa(m, m.lado === "oeste" || (m.lado === "alto" && m.x < -8) ? "a" : m.lado === "leste" || (m.lado === "alto" && m.x > 8) ? "b" : "n")
  for (const [k, gs] of Object.entries(placas)) if (gs.length) grupo.add(new THREE.Mesh(mergeGeometries(gs), paineis[k]))
  // the portals' names stay put
  for (const m of porTipo("portal")) {
    const c = document.createElement("canvas")
    c.width = 768
    c.height = 188
    const g = c.getContext("2d")
    g.fillStyle = m.lado === "a" ? "#8f0b1f" : "#0d37ad"
    g.fillRect(0, 0, 768, 188)
    g.fillStyle = "#fff"
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.font = '700 82px "Space Grotesk", sans-serif'
    g.fillText(m.lado === "a" ? "VERMELHO" : "AZUL", 384, 100)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    const p = new THREE.Mesh(new THREE.PlaneGeometry(m.largura, m.altura), new THREE.MeshBasicMaterial({ map: t, fog: false }))
    p.position.set(m.x, m.y, m.z)
    p.rotation.y = m.giro
    grupo.add(p)
    // the tunnel's mouth: lit haze over a dark throat, brighter low in the middle, where a fighter walks out
    const nc = document.createElement("canvas")
    nc.width = nc.height = 256
    const n = nc.getContext("2d")
    n.fillStyle = m.lado === "a" ? "#1c0510" : "#050c2c"
    n.fillRect(0, 0, 256, 256)
    const luz = n.createRadialGradient(128, 190, 4, 128, 190, 175)
    luz.addColorStop(0, m.lado === "a" ? "rgba(255,120,130,0.85)" : "rgba(130,175,255,0.85)")
    luz.addColorStop(0.35, m.lado === "a" ? "rgba(205,28,52,0.62)" : "rgba(38,92,235,0.62)")
    luz.addColorStop(1, "rgba(0,0,0,0)")
    n.fillStyle = luz
    n.fillRect(0, 0, 256, 256)
    const nt = new THREE.CanvasTexture(nc)
    nt.colorSpace = THREE.SRGBColorSpace
    const nevoa = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.88), new THREE.MeshBasicMaterial({ map: nt, transparent: true, opacity: 0.93, depthWrite: false, fog: false }))
    nevoa.position.set(m.x - Math.sin(m.giro) * 0.55, 0.95, m.z - Math.cos(m.giro) * 0.55)
    nevoa.rotation.y = m.giro
    grupo.add(nevoa)
  }

  // ---------- the jumbotron ----------
  const telaoC = document.createElement("canvas")
  telaoC.width = 1024
  telaoC.height = 568
  const telaoT = new THREE.CanvasTexture(telaoC)
  telaoT.colorSpace = THREE.SRGBColorSpace
  telaoT.anisotropy = aniso
  grupo.add(new THREE.Mesh(mergeGeometries(porTipo("telao").map((m) => new THREE.PlaneGeometry(m.largura, m.altura).applyMatrix4(M.compose(P.set(m.x, m.y, m.z), Q.setFromAxisAngle(Y, m.giro), UM)))), new THREE.MeshBasicMaterial({ map: telaoT, fog: false })))
  function desenharTelao(linha1 = "", linha2 = "") {
    const g = telaoC.getContext("2d")
    const w = 1024
    const h = 568
    const d = g.createRadialGradient(w / 2, h * 0.6, 40, w / 2, h * 0.6, w * 0.62)
    d.addColorStop(0, "#1239bd")
    d.addColorStop(1, "#040a2b")
    g.fillStyle = d
    g.fillRect(0, 0, w, h)
    g.fillStyle = CORES.a
    g.fillRect(0, 0, 26, h)
    g.fillStyle = CORES.b
    g.fillRect(w - 26, 0, 26, h)
    g.fillStyle = "#ffffff"
    g.textAlign = "center"
    g.textBaseline = "middle"
    const caber = (t, s, max) => {
      do g.font = `700 ${s}px "Space Grotesk", sans-serif`
      while (g.measureText(t).width > max && (s -= 4) > 20)
    }
    caber(linha1, 74, w - 150)
    g.fillText(linha1, w / 2, 92)
    g.fillStyle = "#ffcf5c"
    g.fillRect(w / 2 - 70, 152, 140, 7)
    caber(linha2, 290, w - 150)
    g.fillText(linha2, w / 2, 366)
    telaoT.needsUpdate = true
  }
  desenharTelao("RESOLUÇÃO DE CONFLITOS", "Σ")

  // ---------- the light on whoever is live, and their shadows on the canvas ----------
  cena.add(new THREE.HemisphereLight("#dfe6ff", "#5a4a5e", 1.25))
  const chave = new THREE.DirectionalLight("#fff4e0", 2.3)
  chave.position.set(1.1, 7, 2.2)
  chave.castShadow = true
  chave.shadow.mapSize.setScalar(leve ? 1024 : 2048)
  Object.assign(chave.shadow.camera, { left: -2.7, right: 2.7, top: 2.7, bottom: -2.7, near: 2, far: 9 })
  chave.shadow.bias = -0.0008
  chave.shadow.radius = leve ? 3 : 5
  cena.add(chave)
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(2 * MEIO + 0.8, 2 * MEIO + 0.8), new THREE.ShadowMaterial({ color: "#0a1030", opacity: 0.44, fog: false }))
  sombra.rotation.x = -Math.PI / 2
  sombra.position.y = ALTO + 0.004
  sombra.receiveShadow = true
  grupo.add(sombra)

  /** The hall's light at a point, as a multiplier for whoever stands there (their toon colours take no scene light). */
  function luzEm(x, z, alvo = new THREE.Color()) {
    const d = Math.max(Math.abs(x), Math.abs(z))
    const k = d < 2.6 ? 1 : Math.max(0.34, 0.94 - (d - 2.6) * 0.085)
    const lado = Math.max(0, Math.min(1, (Math.abs(x) - 2.6) / 3)) * 0.42
    alvo.setRGB(k, k, k)
    if (x < 0) alvo.setRGB(k * (1 + lado * 0.25), k * (1 - lado * 0.75), k * (1 - lado * 0.6))
    else alvo.setRGB(k * (1 - lado * 0.75), k * (1 - lado * 0.45), k * (1 + lado * 0.3))
    return alvo
  }
  /** Lights a criarVivo character (its `raiz`, once ready) as the hall does at (x, z). */
  function iluminar(raiz, x = raiz.position.x, z = raiz.position.z) {
    const c = luzEm(x, z)
    const rim = new THREE.Color(Math.abs(x) < 2.6 ? "#ffffff" : x < 0 ? "#ff8a96" : "#8fb4ff")
    raiz.traverse((o) => {
      for (const m of new Set([o.material, o.userData?.cor])) {
        const u = m?.uniforms
        if (!u?.uFator) continue
        u.uFator0 ??= { value: u.uFator.value.clone() }
        const f = u.uFator.value
        const f0 = u.uFator0.value
        if (f.isColor) f.setRGB(f0.r * c.r, f0.g * c.g, f0.b * c.b)
        else f.set(f0.x * c.r, f0.y * c.g, f0.z * c.b)
        if (u.uRim?.value) u.uRim.value = u.uRim.value.isColor ? rim.clone() : new THREE.Vector3(rim.r, rim.g, rim.b)
      }
    })
  }

  // ---------- the moving heads and the beams ----------
  const moveis = porTipo("movel")
  const garfos = soltos.garfo && new THREE.InstancedMesh(soltos.garfo.geometry, soltos.garfo.material, moveis.length)
  const cabecas = soltos.cabecote && new THREE.InstancedMesh(soltos.cabecote.geometry, soltos.cabecote.material, moveis.length)
  if (garfos) grupo.add(garfos)
  if (cabecas) grupo.add(cabecas)
  const COMP = 6
  const cone = new THREE.CylinderGeometry(0.06, 1, 1, 28, 1, true).translate(0, -0.5, 0)
  const fachoM = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aCor; varying vec4 vCor; varying float vK; varying vec3 vN; varying vec3 vV;
      void main(){ vCor = aCor; vK = -position.y; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * vec3(position.x, 0.0, position.z)); vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec4 vCor; varying float vK; varying vec3 vN; varying vec3 vV;
      void main(){ float b = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float q = pow(1.0 - vK, 1.6) * smoothstep(0.0, 0.03, vK);
        gl_FragColor = vec4(vCor.rgb * vCor.a * b * q, 1.0); }`,
  })
  // the ring's own shafts, still, and the moving heads'
  const fixosF = leve ? [] : [-1.7, 0, 1.7].flatMap((s) => [[s, -3.05], [s, 3.05]]).concat([[-3.05, 0], [3.05, 0]])
  const nF = moveis.length + fixosF.length
  const fachos = new THREE.InstancedMesh(cone, fachoM, nF)
  const aCor = new THREE.InstancedBufferAttribute(new Float32Array(nF * 4), 4)
  cone.setAttribute("aCor", aCor)
  fachos.frustumCulled = false
  fachos.renderOrder = 5
  grupo.add(fachos)
  const PARA_BAIXO = new THREE.Vector3(0, -1, 0)
  const dir = new THREE.Vector3()
  const S = new THREE.Vector3()
  fixosF.forEach(([x, z], i) => {
    const j = moveis.length + i
    dir.set(-x * 0.85, -4.1, -z * 0.85).normalize()
    fachos.setMatrixAt(j, M.compose(P.set(x, 4.62, z), Q.setFromUnitVectors(PARA_BAIXO, dir), S.set(1.05, 4.4, 1.05)))
    aCor.setXYZW(j, 1, 0.93, 0.8, 0.1)
  })
  const doLado = moveis.map((m) => new THREE.Color(m.x < -2.5 ? CORES.a : m.x > 2.5 ? CORES.b : m.z > 0 ? CORES.klein : CORES.n))
  function mover(ts, animo) {
    const geral = Math.max(animo.a, animo.b)
    moveis.forEach((m, i) => {
      const k = m.x < -2.5 ? animo.a : m.x > 2.5 ? animo.b : geral
      // out over the stands, sweeping; in on the ring when the hall goes wild
      const fora = Math.atan2(m.x, m.z)
      const pan = fora + Math.sin(ts * 0.23 + i * 1.7) * 0.9 + Math.sin(ts * 1.9 + i) * 0.35 * k
      const t = 0.72 + Math.sin(ts * 0.31 + i * 2.3) * 0.34 + Math.sin(ts * 2.3 + i * 0.7) * 0.22 * k
      dir.set(Math.sin(pan) * Math.sin(t), -Math.cos(t), Math.cos(pan) * Math.sin(t))
      Q.setFromAxisAngle(Y, pan)
      garfos?.setMatrixAt(i, M.compose(P.set(m.x, m.y, m.z), Q, UM))
      Q.multiply(new THREE.Quaternion().setFromAxisAngle(X, -t))
      P.set(m.x, m.y - 0.22, m.z)
      cabecas?.setMatrixAt(i, M.compose(P, Q, UM))
      fachos.setMatrixAt(i, M.compose(P.addScaledVector(dir, 0.17), Q, S.set(0.62, COMP, 0.62)))
      const c = doLado[i]
      aCor.setXYZW(i, c.r, c.g, c.b, 0.34 + 0.5 * k)
    })
    if (garfos) garfos.instanceMatrix.needsUpdate = cabecas.instanceMatrix.needsUpdate = true
    fachos.instanceMatrix.needsUpdate = true
    aCor.needsUpdate = true
  }

  // ---------- the phones' flashes in the stands ----------
  const NF = leve ? 14 : 30
  const flashPos = new Float32Array(NF * 3).fill(-50)
  const flashG = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(flashPos, 3))
  const brilhoC = document.createElement("canvas")
  brilhoC.width = brilhoC.height = 64
  {
    const g = brilhoC.getContext("2d")
    const d = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    d.addColorStop(0, "rgba(255,255,255,1)")
    d.addColorStop(0.18, "rgba(235,242,255,0.9)")
    d.addColorStop(1, "rgba(150,180,255,0)")
    g.fillStyle = d
    g.fillRect(0, 0, 64, 64)
  }
  const flashes = new THREE.Points(flashG, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(brilhoC), size: 0.42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
  flashes.frustumCulled = false
  grupo.add(flashes)
  const flashAte = new Float32Array(NF)

  function atualizar(ts, dt, animo = { a: 0, b: 0 }) {
    relogio = ts
    const geral = Math.max(animo.a, animo.b)
    mover(ts, animo)
    lados.forEach((l, i) => {
      l.v += (-190 * l.x - 7 * l.v) * Math.min(dt, 0.02)
      l.x = Math.max(-0.12, Math.min(0.24, l.x + l.v * Math.min(dt, 0.02)))
      uCordas.value[i].set(l.s, l.y, l.x)
    })
    for (const [k, m] of Object.entries(paineis)) {
      m.map.offset.x = (ts * 0.022) % 1
      const e = k === "n" ? geral * 0.5 : animo[k]
      m.color.setScalar((0.92 + e * 0.35 * (0.5 + 0.5 * Math.sin(ts * 14))) * (m.userData.sala ?? 1))
    }
    const kb = ts - batidaEm
    sinoG.rotation.z = kb >= 0 && kb < 1.4 ? Math.sin(kb * 62) * 0.05 * Math.exp(-kb * 3.4) : 0
    for (let i = 0; i < NF; i++) {
      if (ts < flashAte[i]) continue
      if (Math.random() < dt * (0.35 + geral * 7)) {
        const d = distantes[Math.floor(Math.random() * distantes.length)]
        flashPos.set([d.x + Math.sin(d.giro) * 0.2, d.y + 0.85, d.z + Math.cos(d.giro) * 0.2], i * 3)
        flashAte[i] = ts + 0.09
      } else flashPos[i * 3 + 1] = -50
    }
    flashG.attributes.position.needsUpdate = true
  }
  atualizar(0, 0.016)

  /** The hall's light: 1 as baked, down to 0 (a special's or the belt's moment). The boards and the beams stay lit. */
  let luzDaSala = 1
  function penumbra(k) {
    if (Math.abs(k - luzDaSala) < 0.004) return
    luzDaSala = k
    for (const m of [...mats.values(), cordas?.material]) m?.color.setScalar(k)
    for (const m of Object.values(paineis)) m.userData.sala = 0.35 + 0.65 * k
  }

  return { MEIO, ALTO, CANTOS: { a: [-MEIO, -MEIO], b: [MEIO, MEIO] }, grupo, lugares, mesas, distantes, desenharTelao, banquinhos, sino, batida, corda, luzEm, iluminar, penumbra, atualizar }
}
