// The referee's pitch on the page (arbitro.html): the set modelled and lit in Blender (scripts/arbitro/blender/campo.py,
// campo.glb and its pictures), with what moves drawn here: the crowd in the seats (each one bouncing on their own
// time, blue on the left of the goal, orange on the right, as the match's teams), the LED boards round the end (their
// words follow the moment), the goal's net, the night sky and its floodlights' glow, the phones' flashes, the soft
// shadows under the feet; and the props, for the moments to hold: the stretcher, the card, the whistle, the bag.
// Colours are as written (personagem.js's criarDesenho converts nothing).
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"

const LOCAL = new URL("./", import.meta.url).href
const PUBLICADO = "/personagens/arbitro/"
export const cruda = (h) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace)

const VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w; }`
// what hides the characters' ink behind it: a solid prop takes a line too (id 0), the set doesn't (an id under 0)
const materialG = (id) =>
  new THREE.ShaderMaterial({
    uniforms: { uId: { value: id } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `uniform float uId; varying vec3 vN; varying vec3 vW;
      void main(){ vec3 n = normalize((viewMatrix * vec4(normalize(vN), 0.0)).xyz); if (!gl_FrontFacing) n = -n;
        gl_FragColor = vec4(n.xy, uId, -(viewMatrix * vec4(vW, 1.0)).z); }`,
    side: THREE.DoubleSide,
  })
const G_CENARIO = materialG(-16), G_SOLIDO = materialG(0)

/** What every material of the set shares: the red's gloom over the stands and the flash of the card. */
const LUZ = { uClarao: { value: new THREE.Color(0, 0, 0) }, uFundo: { value: 1 } }
// far things sink a little into the night's blue, so whoever is in front stands out
const NEVOA = /* glsl */ `
vec3 nevoa(vec3 c, float d){ float k = smoothstep(5.0, 24.0, d); return mix(c, vec3(0.05, 0.085, 0.27), k * 0.44) * mix(1.0, uFundo, k); }`

const assado = (mapa, tinta = null) =>
  new THREE.ShaderMaterial({
    uniforms: { ...LUZ, tA: { value: mapa }, uTinta: { value: tinta ?? new THREE.Color(1, 1, 1) } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `uniform sampler2D tA; uniform vec3 uTinta; uniform vec3 uClarao; uniform float uFundo; varying vec2 vUv; varying vec3 vW; ${NEVOA}
      void main(){ vec3 a = texture2D(tA, vUv).rgb * uTinta; float d = distance(cameraPosition, vW);
        gl_FragColor = vec4(nevoa(a, d) + a * uClarao, 1.0); }`,
    side: THREE.DoubleSide,
  })

// ---------------------------------------------------------------- the crowd
const VERT_GENTE = /* glsl */ `
attribute vec3 aCor; attribute vec4 aVida; uniform float uT; uniform float uAnimo; varying vec3 vCor; varying vec3 vN; varying vec3 vW;
void main(){
  // aVida: phase, pace, how much this one joins in, lean
  float ani = clamp(uAnimo * 1.5 - (1.0 - aVida.z), 0.0, 1.0);
  float s = uT * aVida.y + aVida.x;
  vec3 p = position;
  float gira = sin(s * 0.42) * 0.22 + sin(s * 2.6) * 0.16 * ani;
  float c = cos(gira), n = sin(gira);
  p.xz = mat2(c, -n, n, c) * p.xz;
  p.x += (sin(s * 0.8) * 0.020 + sin(s * 3.1) * 0.05 * ani) * p.y;
  p.y += abs(sin(s * 3.4)) * 0.17 * ani;
  p.y *= 1.0 + sin(s * 1.3) * 0.008;
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vec3 no = normal; no.xz = mat2(c, -n, n, c) * no.xz;
  vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * no); vW = w.xyz; vCor = aCor;
  gl_Position = projectionMatrix * viewMatrix * w;
}`
const FRAG_GENTE = /* glsl */ `
uniform vec3 uClarao; uniform float uFundo; varying vec3 vCor; varying vec3 vN; varying vec3 vW; ${NEVOA}
void main(){
  vec3 n = normalize(vN);
  float l = dot(n, normalize(vec3(-0.35, 0.75, 0.6)));
  float k = smoothstep(0.02, 0.42, l);
  vec3 c = vCor * mix(vec3(0.46, 0.52, 0.80), vec3(1.0, 0.99, 0.95), k);
  c += vCor * vec3(0.25, 0.32, 0.5) * pow(1.0 - max(dot(n, normalize(cameraPosition - vW)), 0.0), 3.0);
  c = nevoa(c * 0.86, distance(cameraPosition, vW));
  gl_FragColor = vec4(c + vCor * uClarao * 0.5, 1.0);
}`
const PELES = ["#fbe1cf", "#f6d2b8", "#f2c9a8", "#e9b48a", "#d9a074", "#c68a5e", "#8d5a3a"].map(cruda)
const CABELOS = ["#17181d", "#2b211d", "#3b2a20", "#5a3a24", "#a36b3c", "#e3c98f", "#8f3b2a"].map(cruda)
const CALCAS = ["#26304f", "#1b2136", "#3a4568", "#54586b", "#6b5a4a"].map(cruda)
const AZUIS = ["#1f55e0", "#2f6bff", "#0b3fc4", "#5d8cff", "#f1f4fa", "#0b1a4a"].map(cruda)
const LARANJAS = ["#ff7a1f", "#ff9440", "#e8610c", "#ffb070", "#f7f2ea", "#7a2f08"].map(cruda)

function sorteio(semente) {
  let s = semente >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function plateia(protos, cadeira, lugares, uniforms) {
  const g = new THREE.Group()
  const r = sorteio(20261225)
  const um = (l) => l[Math.floor(r() * l.length)]
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0)
  const nomes = ["gente_b", "gente_e", "gente_b", "gente_e", "gente_c", "gente_a", "gente_c", "gente_d"]
  const grupos = {}
  for (const [x, z, y, gira, f] of lugares) {
    if (r() > 0.93) continue
    const lado = x + (r() - 0.5) * 3 < 1.2 ? AZUIS : LARANJAS
    const esc = 0.94 + r() * 0.14
    ;(grupos[um(nomes)] ??= []).push({
      m: new THREE.Matrix4().compose(new THREE.Vector3(x + (r() - 0.5) * 0.08, y, z), q.setFromAxisAngle(Y, gira + (r() - 0.5) * 0.3).clone(), new THREE.Vector3(esc, esc * (0.95 + r() * 0.1), esc)),
      vida: [r() * 40, 0.75 + r() * 0.6, r(), f],
      cor: { g_pele: um(PELES), g_camisa: um(lado), g_cabelo: um(CABELOS), g_calca: um(CALCAS), g_pano: r() < 0.6 ? lado[Math.floor(r() * 3)] : cruda("#f4f5f7") },
    })
  }
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT_GENTE, fragmentShader: FRAG_GENTE, side: THREE.DoubleSide })
  for (const [nome, gente] of Object.entries(grupos)) {
    for (const malha of protos[nome] ?? []) {
      const geo = malha.geometry.clone()
      const inst = new THREE.InstancedMesh(geo, material, gente.length)
      const cor = new Float32Array(gente.length * 3), vida = new Float32Array(gente.length * 4)
      gente.forEach((p, i) => {
        inst.setMatrixAt(i, p.m)
        ;(p.cor[malha.material.name] ?? p.cor.g_camisa).toArray(cor, i * 3)
        vida.set(p.vida, i * 4)
      })
      geo.setAttribute("aCor", new THREE.InstancedBufferAttribute(cor, 3))
      geo.setAttribute("aVida", new THREE.InstancedBufferAttribute(vida, 4))
      inst.frustumCulled = false
      g.add(inst)
    }
  }
  const matCadeira = new THREE.ShaderMaterial({
    uniforms: LUZ,
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vW; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform float uFundo; varying vec3 vN; varying vec3 vW; ${NEVOA}
      void main(){ float k = smoothstep(0.0, 0.5, dot(normalize(vN), normalize(vec3(-0.35, 0.75, 0.6)))); gl_FragColor = vec4(nevoa(mix(vec3(0.05, 0.10, 0.34), vec3(0.12, 0.27, 0.72), k), distance(cameraPosition, vW)), 1.0); }`,
    side: THREE.DoubleSide,
  })
  for (const malha of cadeira) {
    const inst = new THREE.InstancedMesh(malha.geometry, matCadeira, lugares.length)
    lugares.forEach(([x, z, y, gira], i) => inst.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, gira), new THREE.Vector3(1, 1, 1))))
    inst.frustumCulled = false
    g.add(inst)
  }
  return g
}

// ---------------------------------------------------------------- the LED boards
function placas(malhas) {
  const c = document.createElement("canvas")
  c.width = 4096
  c.height = 120
  const g = c.getContext("2d")
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.NoColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.anisotropy = 8
  let escrito = null
  /** `textos`: what the boards say, one whole on each board, moving on to the next every few seconds (`passar`); `fundo`, `cor`: two of each, taking turns. */
  function escrever(textos, fundos, cores) {
    const chave = JSON.stringify([textos, fundos, cores])
    if (chave === escrito) return
    escrito = chave
    const n = 6, w = c.width / n
    for (let i = 0; i < n; i++) {
      const fundo = fundos[i % fundos.length]
      g.fillStyle = fundo
      g.fillRect(i * w, 0, w + 1, c.height)
      // the house's 45° cut at each one's left
      g.beginPath()
      g.moveTo(i * w + 6, c.height)
      g.lineTo(i * w + 66, 0)
      g.lineTo(i * w + 104, 0)
      g.lineTo(i * w + 44, c.height)
      g.fillStyle = "rgba(255,255,255,0.10)"
      g.fill()
      g.fillStyle = cores[i % cores.length]
      g.font = "700 86px 'Space Grotesk', sans-serif"
      g.textAlign = "center"
      g.textBaseline = "middle"
      const texto = textos[i % textos.length]
      const k = Math.min(1, (w - 200) / g.measureText(texto).width)
      g.save()
      g.translate(i * w + w / 2, c.height / 2 + 6)
      g.scale(k, 1)
      g.fillText(texto, 0, 0)
      g.restore()
    }
    t.needsUpdate = true
  }
  const u = { ...LUZ, tA: { value: t }, uDes: { value: 0 }, uPisca: { value: 0 } }
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: VERT,
    fragmentShader: /* glsl */ `uniform sampler2D tA; uniform float uDes; uniform float uPisca; varying vec2 vUv; varying vec3 vW;
      void main(){ vec3 c = texture2D(tA, vec2(vUv.x + uDes, 1.0 - vUv.y)).rgb;
        vec2 p = fract(vec2(vW.x * 32.2, vUv.y * 26.0)) - 0.5; float perto = 1.0 - smoothstep(4.0, 11.0, distance(cameraPosition, vW));
        c *= 1.0 - perto * 0.35 * smoothstep(0.2, 0.5, length(p));
        gl_FragColor = vec4(min(c * (1.05 + uPisca * 0.5), 1.0), 1.0); }`,
  })
  for (const m of malhas) m.material = m.userData.cor = material
  // each board holds its text whole, then all of them slide on by one board: text drifting across the gaps between
  // boards read as broken letters
  const FICA = 2.4, DESLIZA = 0.55
  let relogio = 0
  function passar(dt) {
    relogio += dt
    const n = Math.floor(relogio / (FICA + DESLIZA)), k = Math.min(1, Math.max(0, (relogio - n * (FICA + DESLIZA) - FICA) / DESLIZA))
    u.uDes.value = ((n + k * k * (3 - 2 * k)) / 6) % 1
  }
  return { escrever, u, passar, voltar: () => (relogio = 0) }
}

const ladrilho = async (url) => {
  const t = await new THREE.TextureLoader().loadAsync(url)
  t.colorSpace = THREE.NoColorSpace
  t.flipY = false
  t.anisotropy = 16
  return t
}

/** Loads the pitch: { grupo, prop(nome), clima({…}), sombrasNovas(), sombra(…), clarao(cor, k), atualizar(t, dt) }. */
export async function montarCampo() {
  const daqui = await fetch(`${LOCAL}campo.glb`, { method: "HEAD" }).then((r) => r.ok).catch(() => false)
  const de = daqui ? LOCAL : PUBLICADO
  const [glb, tCampo, tPerto, tLonge] = await Promise.all([
    new GLTFLoader().loadAsync(`${de}campo.glb`),
    ladrilho(`${de}campo.webp`),
    ladrilho(`${de}gramado.webp`),
    ladrilho(`${de}gramado-longe.webp`),
    document.fonts?.load("700 86px 'Space Grotesk'").catch(() => {}),
  ])
  const grupo = new THREE.Group()
  const protos = {}, props = {}, leds = [], redes = []
  let lugares = []
  const matCampo = assado(tCampo)
  const lista = []
  glb.scene.updateMatrixWorld(true)
  glb.scene.traverse((o) => lista.push(o))
  const donoDe = (o) => {
    for (let x = o; x; x = x.parent) if (/^(gente_|cadeira|prop_|placa_|rede_|campo|gramado)/.test(x.name)) return x.name
    return ""
  }
  for (const o of lista) {
    if (o.userData?.lugares) lugares = JSON.parse(o.userData.lugares)
    if (!o.isMesh) continue
    const nome = donoDe(o)
    if (nome.startsWith("gente_") || nome === "cadeira") {
      ;(protos[nome] ??= []).push(o)
      continue
    }
    if (nome.startsWith("prop_")) {
      const g = (props[nome.slice(5)] ??= new THREE.Group())
      const m = new THREE.Mesh(o.geometry, matCampo.clone())
      Object.assign(m.material.uniforms, { ...LUZ, tA: { value: tCampo }, uTinta: { value: new THREE.Color(1, 1, 1) } })
      m.userData.cor = m.material
      m.userData.g = G_SOLIDO
      g.add(m)
      g.visible = false
      grupo.add(g)
      continue
    }
    if (nome.startsWith("placa_")) leds.push(o)
    else if (nome.startsWith("rede_")) redes.push(o)
    else if (nome === "gramado") o.material = assado(tPerto)
    else if (nome === "gramado_longe") {
      o.material = assado(tLonge)
      Object.assign(o.material, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 })
    } else o.material = matCampo
    o.userData.cor = o.material
    if (!nome.startsWith("rede_")) o.userData.g = G_CENARIO
    grupo.add(o)
  }
  const led = placas(leds)

  // the net: its threads drawn from the sheets' metres, thin and even at any distance
  const rede = new THREE.ShaderMaterial({
    uniforms: LUZ,
    vertexShader: VERT,
    fragmentShader: /* glsl */ `varying vec2 vUv; varying vec3 vW;
      void main(){ vec2 q = vUv / 0.13; vec2 w = fwidth(q); vec2 d = abs(fract(q - 0.5) - 0.5);
        vec2 meia = vec2(0.055); vec2 l = 1.0 - smoothstep(meia, meia + w * 1.1, d); vec2 cob = clamp(meia * 2.0 / max(w, meia * 2.0), 0.0, 1.0);
        float a = max(l.x * mix(1.0, cob.x, step(meia.x * 2.0, w.x)), l.y * mix(1.0, cob.y, step(meia.y * 2.0, w.y)));
        gl_FragColor = vec4(vec3(0.93, 0.95, 1.0), a * 0.72); }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  for (const o of redes) Object.assign(o, { material: rede, renderOrder: 3 }), (o.userData.cor = rede)

  const uGente = { ...LUZ, uT: { value: 0 }, uAnimo: { value: 0.12 } }
  grupo.add(plateia(protos, protos.cadeira ?? [], lugares, uGente))

  // --- The night, the floodlights' glow and the phones' flashes
  const ceu = new THREE.Mesh(
    new THREE.SphereGeometry(80, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vD; void main(){ float y = max(normalize(vD).y, 0.0); gl_FragColor = vec4(mix(vec3(0.13, 0.20, 0.50), vec3(0.03, 0.05, 0.19), smoothstep(0.0, 0.5, y)), 1.0); }`,
    }),
  )
  ceu.renderOrder = -10
  grupo.add(ceu)
  const pontos = (n, frag) => {
    const inst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute float forca; varying vec2 vUv; varying float vF; void main(){ vUv = uv - 0.5; vF = forca; vec4 c = viewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * instanceMatrix[0][0]; gl_Position = projectionMatrix * c; }`,
        fragmentShader: frag,
      }),
      n,
    )
    inst.geometry.setAttribute("forca", new THREE.InstancedBufferAttribute(new Float32Array(n), 1))
    inst.frustumCulled = false
    inst.renderOrder = 5
    grupo.add(inst)
    return inst
  }
  const M = new THREE.Matrix4()
  const halos = pontos(2, `varying vec2 vUv; varying float vF; void main(){ float r = length(vUv) * 2.0; float a = pow(max(1.0 - r, 0.0), 2.6) + 0.5 * pow(max(1.0 - r, 0.0), 9.0); a += 0.25 * pow(max(1.0 - abs(vUv.y) * 26.0, 0.0), 2.0) * pow(max(1.0 - abs(vUv.x) * 2.0, 0.0), 2.0); gl_FragColor = vec4(vec3(0.82, 0.90, 1.0) * a * vF, a * vF); }`)
  for (const [i, s] of [-1, 1].entries()) {
    halos.setMatrixAt(i, M.makeScale(15, 15, 15).setPosition(s * 20.2, 15.2, -24.6))
    halos.geometry.attributes.forca.array[i] = 0.5
  }
  const FLASHES = 26
  const flashes = pontos(FLASHES, `varying vec2 vUv; varying float vF; void main(){ float r = length(vUv) * 2.0; float a = pow(max(1.0 - r, 0.0), 3.0) + pow(max(1.0 - abs(vUv.x * vUv.y) * 160.0, 0.0), 4.0) * max(1.0 - r, 0.0) * 0.7; gl_FragColor = vec4(vec3(1.0) * a * vF, a * vF); }`)
  const r = sorteio(77)
  const fl = Array.from({ length: FLASHES }, () => ({ em: r() * 2 }))

  // --- Soft shadows
  const MAX = 40
  const sombras = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
      vertexShader: `varying vec2 vUv; attribute float forca; varying float vF; void main(){ vUv = uv; vF = forca; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vUv; varying float vF; void main(){ float r = length(vUv - 0.5) * 2.0; float a = pow(max(1.0 - r, 0.0), 1.4); gl_FragColor = vec4(0.02, 0.07, 0.10, a * vF); }`,
    }),
    MAX,
  )
  sombras.geometry.setAttribute("forca", new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1))
  sombras.frustumCulled = false
  sombras.renderOrder = 1
  grupo.add(sombras)
  const qS = new THREE.Quaternion(), pS = new THREE.Vector3(), eS = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)

  const alvo = { animo: 0.12, fundo: 1, flashes: 0 }
  const claraoCor = new THREE.Color()
  let claraoK = 0
  return {
    grupo,
    prop: (nome) => props[nome],
    tingir(nome, cor) {
      props[nome]?.traverse((o) => o.isMesh && o.material.uniforms.uTinta.value.copy(cruda(cor)))
    },
    /** What the stand feels: `animo` 0–1, `fundo` the stands' light 0–1, `flashes` 0–1, `placas` [texts, grounds, colours]. */
    clima({ placas: p, ...x }) {
      Object.assign(alvo, x)
      if (p) {
        led.escrever(...p)
        led.voltar()
      }
    },
    clarao(cor, k) {
      claraoCor.copy(cruda(cor))
      claraoK = k
    },
    sombrasNovas() {
      sombras.count = 0
    },
    sombra(x, z, rx, rz = rx, forca = 0.5, gira = 0) {
      if (sombras.count >= MAX) return
      const i = sombras.count++
      sombras.setMatrixAt(i, M.compose(pS.set(x, 0.012, z), qS.setFromAxisAngle(Y, gira), eS.set(rx * 2, 1, rz * 2)))
      sombras.geometry.attributes.forca.array[i] = forca
    },
    atualizar(t, dt) {
      uGente.uT.value = t % 3600
      uGente.uAnimo.value += (alvo.animo - uGente.uAnimo.value) * (1 - Math.exp(-dt * 5))
      LUZ.uFundo.value += (alvo.fundo - LUZ.uFundo.value) * (1 - Math.exp(-dt * 4))
      claraoK *= Math.exp(-dt * 5)
      LUZ.uClarao.value.copy(claraoCor).multiplyScalar(claraoK)
      led.passar(dt)
      led.u.uPisca.value = Math.min(1, claraoK * 1.5)
      const f = flashes.geometry.attributes.forca
      fl.forEach((x, i) => {
        x.em -= dt
        if (x.em < 0 && lugares.length) {
          const l = lugares[Math.floor(r() * lugares.length)]
          const e = 0.7 + r() * 0.7
          flashes.setMatrixAt(i, M.makeScale(e, e, e).setPosition(l[0], l[2] + 1.15, l[1] + 0.35))
          x.em = 0.35 + r() * 1.6
          x.vivo = alvo.flashes > r() ? 1 : 0
        }
        f.array[i] = (x.vivo ?? 0)
        x.vivo = (x.vivo ?? 0) * Math.exp(-dt * 16)
      })
      f.needsUpdate = flashes.instanceMatrix.needsUpdate = true
      sombras.instanceMatrix.needsUpdate = sombras.geometry.attributes.forca.needsUpdate = true
    },
  }
}
