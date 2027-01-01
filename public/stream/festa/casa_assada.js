// The party's house as baked in Blender (scripts/festa/blender/*.py → festa/casa/<room>.glb, stages 2–6 of
// festa/_projeto): every room at its lot, drawn as baked, with what festa.html needs from a house:
// - `lugares`: the use points of the rooms (the marks of type assento, lugar, chegada and fila) as places for the
//   guests (gente.js), in the world, with their room;
// - the walking grid's solid points (`solidos`, for nav.js): the geometry between the ankles and the head, read off
//   the meshes themselves, so a sofa, a wall or a tree trunk blocks and a rug or a doorway doesn't;
// - `marcas`: every mark in the world, for the rooms' life (jogos.js, cozinha.js, quintal.js) and the page's screens;
// - **the walls down, The Sims' way** (Luan, 2026-12-15: the first cut, a plane through what the camera looked at that
//   swept with it and a roof dissolving in a dither, "desintegra as paredes", wasn't right; he picked The Sims'):
//   each wall of the GLB is its own mesh (parede_norte, hall_frente…), and a wall the line from the camera to what
//   it looks at crosses goes down whole, quickly and cleanly, to a stub, its top filled flat as an architect's
//   section, and stays down while it's in the way; what stands against it (a shelf, a picture, the TV's panel: the
//   walls' mask) goes down with it. The steeper the camera looks down, the less goes (from above nothing is in the way);
// - **the roof** comes off whole while the camera looks into the house or is under it.
//
// montarCasaAssada({ aoProgresso }) → { grupo, salas, marcas, lugares, solidos, agua, comodos, limites, entrada, corte, moveis }
// `aoProgresso(fracao)`, 0 → 1, as the rooms' files come in (for the Cortina, which shows the scene loading).
// corte.atualizar(camera, alvo, dt) once a frame, after the camera moved.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"

export const LOTES = { sala: [3, 6.5], cozinha: [17, 5], jogos: [23, 21], varanda: [3, 14], quintal: [0, 19], frente: [0, 0] }

// the rooms of the new plan (the dock's !ir and the map): the first that holds a point is its room
export { COMODOS_ASSADOS, comodoAssadoEm, LIMITES_ASSADOS, ENTRADA_ASSADA } from "./comodos.js"
import { COMODOS_ASSADOS, comodoAssadoEm, LIMITES_ASSADOS, ENTRADA_ASSADA } from "./comodos.js"

// the roof's floor plan (it dissolves when the camera looks into it)
const SOB_O_TELHADO = [2.1, 4.5, 32.9, 14.1]
// the walls' mask, seen from above: which wall stands where (its number, with the furniture against it), 10 cm a pixel
const MASCARA = { x0: 1, z0: -1, x1: 37, z1: 33, px: 0.1, faixa: 0.45 }
const MAX_PAREDES = 48
// a wall down is cut at the stub's height; up, at a height over every wall (so the drop starts at once)
const TOPO = 3.6, TOCO = 0.32

// ---------- the walls' shader, shared by every material that goes down with a wall ----------
const CORTE = {
  uBaixas: { value: new Float32Array(MAX_PAREDES) }, // each wall: 0 up … 1 down to the stub
  uTampa: { value: new THREE.Color("#2a2e45") },
  uParedes: { value: null },
  uMascara: { value: new THREE.Vector4(MASCARA.x0, MASCARA.z0, MASCARA.x1 - MASCARA.x0, MASCARA.z1 - MASCARA.z0) },
}
const GLSL_TOPO = `
uniform float uBaixas[${MAX_PAREDES}]; uniform vec3 uTampa; uniform float uParede;
uniform sampler2D uParedes; uniform vec4 uMascara;
varying vec3 vMundo;
`
// a wall knows its own number; what isn't a wall reads the mask under it. Over the cut's height, nothing; under it,
// the far side's inner faces (seen through the cut) are the section's flat fill.
const glslCorte = (tipo) => `
  ${tipo === "parede" ? "int id = int(uParede + 0.5);" : "vec2 uvM = (vMundo.xz - uMascara.xy) / uMascara.zw; int id = (uvM.x > 0.0 && uvM.y > 0.0 && uvM.x < 1.0 && uvM.y < 1.0) ? int(texture2D(uParedes, uvM).r * 255.0 + 0.5) : 0;"}
  // over 128: what goes all the way down with its wall (the door's leaf), no stub
  bool rente = id >= 128;
  id = rente ? id - 128 : id;
  float baixa = (id > 0 && id <= ${MAX_PAREDES}) ? uBaixas[id - 1] : 0.0;
  bool faixa = baixa > 0.001 && !rente;
  if (baixa > 0.001 && vMundo.y > mix(${TOPO.toFixed(2)}, rente ? 0.04 : ${TOCO.toFixed(2)}, baixa)) discard;
`
const GLSL_TAMPA = `
  if (!gl_FrontFacing) { if (faixa) { gl_FragColor = vec4(uTampa, 1.0); return; } discard; }
`
function cortavel(mat, { tipo = "parede", tampa = true, parede = 0 } = {}) {
  const uParede = { value: parede }
  if (tampa) mat.side = THREE.DoubleSide
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CORTE, { uParede })
    sh.vertexShader = "varying vec3 vMundo;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;")
    sh.fragmentShader = GLSL_TOPO + sh.fragmentShader.replace("void main() {", "void main() {\n" + glslCorte(tipo) + (tampa ? GLSL_TAMPA : ""))
  }
  mat.customProgramCacheKey = () => `corte-${tipo}-${tampa ? 1 : 0}`
  return mat
}

// ---------- the outline (the toon's ink), cut with what it outlines ----------
export function criarTinta(largura = 1.6) {
  return new THREE.ShaderMaterial({
    uniforms: { ...CORTE, uPx: { value: largura }, uTela: { value: new THREE.Vector2(1920, 1080) }, uTinta: { value: new THREE.Color("#1a1f33") }, uParede: { value: 0 } },
    vertexShader: `uniform float uPx; uniform vec2 uTela; varying vec3 vMundo;
      void main(){
        vMundo = (modelMatrix * vec4(position, 1.0)).xyz;
        vec4 c = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        vec2 d = normalize((projectionMatrix * vec4(n, 0.0)).xy + 1e-6);
        c.xy += d * uPx * 2.0 / uTela * c.w;
        gl_Position = c;
      }`,
    fragmentShader: `uniform vec3 uTinta;` + GLSL_TOPO + `void main(){` + glslCorte("movel") + ` gl_FragColor = vec4(uTinta, 1.0); }`,
    side: THREE.BackSide,
  })
}

// what each mesh is, by its name in the GLB
const PAREDE = /^(parede|hall_frente|hall_fundo|lavabo_(frente|oeste|leste|sul)|banho_|cobogo)/
const VIDRO = /vidro/
const CHAO = /^(piso|chao|calcada|canteiro|alpendre|garagem_piso|hall_piso|lavabo_piso|pista_piso|piscina_|agua)/
// not in the walking grid: floors are under the ankles anyway; these are over the head or water
const SEM_SOLIDO = /^(telhado|vidro|fio|agua|rede|balanco|boia|flamingo|rosquinha)/

const V = new THREE.Vector3()

export async function montarCasaAssada({ base = new URL("./casa/", import.meta.url).href, largura = 1920, altura = 1080, versao = "", aoProgresso = () => {}, meshopt = null } = {}) {
  const loader = new GLTFLoader()
  if (meshopt) loader.setMeshoptDecoder(meshopt) // the world's copies come packed (scripts/mundo/bancada/festa.js)
  // each room's share of the bytes it has (its size is known only once its download starts, so a room counts the same
  // as any other), a finished room whole
  const parte = Object.fromEntries(Object.keys(LOTES).map((nome) => [nome, 0]))
  const contar = (nome, k) => {
    parte[nome] = Math.max(parte[nome], k)
    aoProgresso(Object.values(parte).reduce((a, b) => a + b, 0) / Object.keys(parte).length)
  }
  const grupo = new THREE.Group()
  grupo.name = "casa_assada"
  const tinta = criarTinta()
  tinta.uniforms.uTela.value.set(largura, altura)
  let telhadoSome = 0
  const paredes = [] // { malha, x0, z0, x1, z1, baixa, ate }
  const salas = {}
  const marcas = []
  const moveis = []
  const telhados = []
  const vidro = cortavel(new THREE.MeshBasicMaterial({ color: "#d6eef7", transparent: true, opacity: 0.16, depthWrite: false }), { tipo: "movel", tampa: false })
  const fio = new THREE.MeshBasicMaterial({ color: "#2a2b30" })

  await Promise.all(Object.entries(LOTES).map(async ([nome, [x, z]]) => {
    const g = (await loader.loadAsync(`${base}${nome}.glb${versao ? `?v=${versao}` : ""}`, (e) => e.total && contar(nome, 0.95 * (e.loaded / e.total)))).scene
    contar(nome, 1)
    g.name = `sala_${nome}`
    g.position.set(x, 0, z)
    const mapas = new Map() // one cut material per room and kind
    const mat = (map, tipo) => {
      const k = `${map.uuid}|${tipo}`
      if (!mapas.has(k)) {
        map.anisotropy = 8
        const m = new THREE.MeshBasicMaterial({ map })
        if (tipo === "movel") cortavel(m, { tipo: "movel" })
        mapas.set(k, m)
      }
      return mapas.get(k)
    }
    g.traverse((o) => {
      if (o.isMesh) {
        const m = o.material
        if (m.name === "vidro" || VIDRO.test(o.name)) {
          o.material = vidro
          o.renderOrder = 2
        } else if (/^fio/.test(o.name) && !m.map) o.material = fio
        else if (/^agua/.test(o.name)) o.material = new THREE.MeshBasicMaterial({ color: "#5fc3dc", transparent: true, opacity: 0.55, depthWrite: false })
        else if (!m.map && o.geometry.attributes.color) o.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
        else if (m.map) {
          const tipo = /^telhado/.test(o.name) ? "telhado" : PAREDE.test(o.name) ? "parede" : /^moveis/.test(o.name) ? "movel" : "chao"
          // a wall: its own material, which knows its number
          if (tipo === "parede" && paredes.length < MAX_PAREDES) {
            m.map.anisotropy = 8
            o.material = cortavel(new THREE.MeshBasicMaterial({ map: m.map }), { parede: paredes.length + 1 })
            paredes.push({ malha: o, baixa: 0, ate: 0 })
          } else o.material = mat(m.map, tipo)
          if (tipo === "movel") {
            const c = new THREE.Mesh(o.geometry, tinta)
            c.name = o.name + "_contorno"
            o.add(c)
            moveis.push(o)
          }
          if (tipo === "telhado") telhados.push(o)
        }
      } else if (o.userData?.tipo) {
        o.userData.sala = nome
        marcas.push(o)
      }
    })
    salas[nome] = g
    grupo.add(g)
  }))
  grupo.updateMatrixWorld(true)

  // ---------- the places ----------
  const q = new THREE.Quaternion()
  const lugares = []
  for (const m of marcas) {
    const u = m.userData
    if (!["assento", "lugar", "chegada", "fila"].includes(u.tipo)) continue
    m.getWorldPosition(V)
    m.getWorldQuaternion(q)
    const giro = new THREE.Euler().setFromQuaternion(q, "YXZ").y
    const [lx, lz] = LOTES[u.sala]
    const c = comodoAssadoEm(V.x, V.z)
    // a room baked before the front: its spot under what the front built over it (the kitchen's standing spot in
    // the lavabo) is no place to party
    if (c?.id === "lavabo" && u.sala !== "frente") continue
    const l = { id: `${u.sala}-${m.name}`, comodo: c?.id ?? u.sala, sala: u.sala, x: V.x, z: V.z, giro, acao: u.acao ?? "em_pe", marca: m }
    if (u.tipo === "assento") {
      l.sentado = u.sentado ?? V.y
      l.encosto = u.encosto ?? 0
      if (u.tv) l.tv = true
    }
    if (u.chegar_x != null) l.chegar = [u.chegar_x + lx, u.chegar_z + lz]
    lugares.push(l)
  }

  // ---------- the walls: each one's footprint, and the mask (each wall's number where it stands, widened) ----------
  const caixa = new THREE.Box3()
  for (const p of paredes) {
    caixa.setFromObject(p.malha)
    Object.assign(p, { x0: caixa.min.x, z0: caixa.min.z, x1: caixa.max.x, z1: caixa.max.z })
  }
  const mw = Math.round((MASCARA.x1 - MASCARA.x0) / MASCARA.px), mh = Math.round((MASCARA.z1 - MASCARA.z0) / MASCARA.px)
  const bruto = new Uint8Array(mw * mh)
  {
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3()
    paredes.forEach(({ malha: o }, iParede) => {
      const pos = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : pos.count
      for (let k = 0; k < n; k += 3) {
        A.fromBufferAttribute(pos, idx ? idx.getX(k) : k).applyMatrix4(o.matrixWorld)
        B.fromBufferAttribute(pos, idx ? idx.getX(k + 1) : k + 1).applyMatrix4(o.matrixWorld)
        C.fromBufferAttribute(pos, idx ? idx.getX(k + 2) : k + 2).applyMatrix4(o.matrixWorld)
        if (Math.max(A.y, B.y, C.y) < 2.0) continue
        const s = Math.max(1, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / 0.08))
        for (let i = 0; i <= s; i++)
          for (let j = 0; j <= s - i; j++) {
            P.copy(A).multiplyScalar(1 - (i + j) / s).addScaledVector(B, i / s).addScaledVector(C, j / s)
            if (P.y < 1.6) continue
            const a = Math.floor((P.x - MASCARA.x0) / MASCARA.px), b = Math.floor((P.z - MASCARA.z0) / MASCARA.px)
            if (a >= 0 && b >= 0 && a < mw && b < mh) bruto[b * mw + a] = iParede + 1
          }
      }
    })
  }
  const r = Math.round(MASCARA.faixa / MASCARA.px)
  const mascara = new Uint8Array(mw * mh)
  for (let b = 0; b < mh; b++)
    for (let a = 0; a < mw; a++) {
      if (!bruto[b * mw + a]) continue
      for (let db = -r; db <= r; db++)
        for (let da = -r; da <= r; da++) {
          const x = a + da, y = b + db
          if (x >= 0 && y >= 0 && x < mw && y < mh && !mascara[y * mw + x]) mascara[y * mw + x] = bruto[b * mw + a]
        }
    }
  // the front door's pivoting leaf, open square to the hall's front wall in the middle of its doorway (frente.py's
  // PORTA): it goes down with that wall, or it stands edge-on between the camera and whoever comes in
  const iHall = paredes.findIndex((p) => p.malha.name === "hall_frente")
  if (iHall >= 0) {
    const hp = paredes[iHall], zc = (hp.z0 + hp.z1) / 2
    for (let z = zc - 1.9; z <= zc + 1.9; z += MASCARA.px / 2)
      for (let x = 14.4; x <= 15.5; x += MASCARA.px / 2) {
        const a = Math.floor((x - MASCARA.x0) / MASCARA.px), b = Math.floor((z - MASCARA.z0) / MASCARA.px)
        if (a >= 0 && b >= 0 && a < mw && b < mh) mascara[b * mw + a] = 128 + iHall + 1
      }
  }
  const texParedes = new THREE.DataTexture(mascara, mw, mh, THREE.RedFormat, THREE.UnsignedByteType)
  texParedes.needsUpdate = true
  CORTE.uParedes.value = texParedes

  // ---------- the walking grid's solid points: the geometry between ankle and head height ----------
  const solidos = []
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3()
  const PASSO = 0.18
  grupo.traverse((o) => {
    if (!o.isMesh || o.material === tinta || SEM_SOLIDO.test(o.name) || o.name.endsWith("_contorno")) return
    const pos = o.geometry.attributes.position
    const idx = o.geometry.index
    const n = idx ? idx.count : pos.count
    const mw = o.matrixWorld
    for (let k = 0; k < n; k += 3) {
      const ia = idx ? idx.getX(k) : k, ib = idx ? idx.getX(k + 1) : k + 1, ic = idx ? idx.getX(k + 2) : k + 2
      A.fromBufferAttribute(pos, ia).applyMatrix4(mw)
      B.fromBufferAttribute(pos, ib).applyMatrix4(mw)
      C.fromBufferAttribute(pos, ic).applyMatrix4(mw)
      const ymin = Math.min(A.y, B.y, C.y), ymax = Math.max(A.y, B.y, C.y)
      if (ymax < 0.14 || ymin > 1.4) continue
      // samples over the triangle, a few per cell
      const la = A.distanceTo(B), lb = B.distanceTo(C), lc = C.distanceTo(A)
      const s = Math.max(1, Math.ceil(Math.max(la, lb, lc) / PASSO))
      for (let i = 0; i <= s; i++)
        for (let j = 0; j <= s - i; j++) {
          const u = i / s, v = j / s
          P.copy(A).multiplyScalar(1 - u - v).addScaledVector(B, u).addScaledVector(C, v)
          if (P.y >= 0.14 && P.y <= 1.4) solidos.push(P.x, P.z)
        }
    }
  })

  // the pool (quintal.js's water; the guests go in only from its places, Luan by walking in)
  const piscina = marcas.find((m) => m.userData.tipo === "piscina")
  let agua = null
  if (piscina) {
    const u = piscina.userData
    const [lx, lz] = LOTES[u.sala]
    agua = { x0: u.x0 + lx, z0: u.z0 + lz, x1: u.x1 + lx, z1: u.z1 + lz, nivel: u.nivel ?? -0.12, fundo: -1.2, prainha: (u.prainha ?? u.x0) + lx }
  }

  // ---------- the walls and the roof, once a frame ----------
  // A wall goes down when the line from the camera to what it looks at crosses it (by its footprint, a metre past
  // each end, so one just beside the line doesn't cut a shoulder off); it stays down half a second after it's out of
  // the way, so walking along it doesn't flicker it.
  const baixas = CORTE.uBaixas.value
  let antes = 0
  const corte = {
    tinta,
    paredes,
    ativo: true,
    atualizar(camera, alvo, dt = 1 / 30) {
      const t = (antes += dt)
      const o = camera.position
      const dx = alvo.x - o.x, dz = alvo.z - o.z
      const h = Math.hypot(dx, dz)
      const desce = Math.atan2(o.y - alvo.y, h) // how steeply it looks down
      const quanto = this.ativo && h > 1e-3 ? 1 - THREE.MathUtils.smoothstep(desce, 0.8, 1.15) : 0
      const M = 1.0
      paredes.forEach((p, i) => {
        // along x (thin in z) or along z
        const aoLongoDeX = p.x1 - p.x0 > p.z1 - p.z0
        const c = aoLongoDeX ? (p.z0 + p.z1) / 2 : (p.x0 + p.x1) / 2
        const s1 = (aoLongoDeX ? o.z : o.x) - c, s2 = (aoLongoDeX ? alvo.z : alvo.x) - c
        let cruza = false
        if (s1 * s2 < 0) {
          const k = s1 / (s1 - s2)
          const q = aoLongoDeX ? o.x + dx * k : o.z + dz * k
          cruza = aoLongoDeX ? q > p.x0 - M && q < p.x1 + M : q > p.z0 - M && q < p.z1 + M
        }
        if (cruza && quanto > 0.5) p.ate = t + 0.5
        const quer = t < p.ate ? quanto : 0
        p.baixa += (quer - p.baixa) * Math.min(1, dt * 7)
        if (p.baixa < 0.002) p.baixa = 0
        baixas[i] = p.baixa
      })
      // the roof: off while it looks into the house, or from under it, or while a wall under it is down
      const [x0, z0, x1, z1] = SOB_O_TELHADO
      const sob = alvo.x > x0 && alvo.x < x1 && alvo.z > z0 && alvo.z < z1
      const olhoSob = o.x > x0 && o.x < x1 && o.z > z0 && o.z < z1 && o.y < 4.6
      const some = this.ativo && (sob || olhoSob) ? 1 : 0
      telhadoSome = some
      for (const tl of telhados) tl.visible = !some
    },
    get some() {
      return telhadoSome
    },
  }

  return { grupo, salas, marcas, lugares, solidos: new Float32Array(solidos), agua, comodos: COMODOS_ASSADOS, limites: LIMITES_ASSADOS, entrada: ENTRADA_ASSADA, corte, moveis, telhados }
}

// ---------- festa.html's house: what casa.js gave it, from the baked one ----------
// The screens (the TV the sofa's players play on, the Museu's paintings and the cats' drawings) on their marks; the
// cake's table for the Parabéns (its candles are cozinha.js's, `ligarBolo`); the buffet for the delivery's boxes.
// The rooms' life (jogos.js, cozinha.js, quintal.js) is festa.html's, as it needs guests.
export function paraAFesta(a, cena) {
  const canvasTv = document.createElement("canvas")
  canvasTv.width = 640
  canvasTv.height = 360
  const texTv = new THREE.CanvasTexture(canvasTv)
  texTv.colorSpace = THREE.SRGBColorSpace
  const carregador = new THREE.TextureLoader()
  const base = new URL("./_projeto/sala.html", import.meta.url)
  const q = new THREE.Quaternion()
  let bolo = null, buffet = null
  for (const m of a.marcas) {
    const u = m.userData
    m.getWorldPosition(V)
    m.getWorldQuaternion(q)
    const giro = new THREE.Euler().setFromQuaternion(q, "YXZ").y
    if (u.tipo === "tela" || u.tipo === "quadro") {
      const tex = u.tipo === "tela" ? texTv : carregador.load(new URL(u.imagem, base).href, (t) => { t.colorSpace = THREE.SRGBColorSpace })
      if (/gatas\//.test(u.imagem ?? "")) { tex.repeat.set(0.72, 0.72); tex.offset.set(0.14, 0.13) }
      // on a wall: it goes down with the wall in the section
      const mat = cortavel(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, alphaTest: 0.5 }), { tipo: "movel", altura: 1.45, tampa: false })
      const p = new THREE.Mesh(new THREE.PlaneGeometry(u.largura, u.altura), mat)
      p.position.copy(V)
      p.quaternion.copy(q)
      cena.add(p)
    } else if (u.tipo === "bolo") bolo = { x: V.x, z: V.z, y: V.y, giro, comp: u.comprimento ?? 2, fundo: u.fundo ?? 0.6 }
    else if (u.tipo === "buffet") buffet = { x: V.x, z: V.z, y: V.y, giro, comp: u.comprimento ?? 2, fundo: u.fundo ?? 0.5 }
  }
  // the cake's table: an axis-aligned box (parabens.js rings it); its head is the side away from the wall, facing it
  let mesa = null
  if (bolo) {
    const aoLongoDeZ = Math.abs(Math.sin(bolo.giro)) > 0.7
    const w = aoLongoDeZ ? bolo.fundo : bolo.comp, d = aoLongoDeZ ? bolo.comp : bolo.fundo
    const fx = Math.sin(bolo.giro), fz = Math.cos(bolo.giro) // the table's front (the cake faces the room)
    const c = comodoAssadoEm(bolo.x, bolo.z) ?? COMODOS_ASSADOS[0]
    const frente = bolo.fundo / 2 + 0.75
    mesa = { x: bolo.x, z: bolo.z, w, d, h: bolo.y, y: bolo.y, cabeceira: { x: bolo.x + fx * frente, z: bolo.z + fz * frente, giro: bolo.giro + Math.PI }, limites: [c.x0 + 0.3, c.z0 + 0.3, c.x1 - 0.3, c.z1 - 0.3], comodo: c.id }
  }
  // the delivery's boxes along the buffet; the delivery guy stands in front of it
  let pizza = null
  if (buffet) {
    const fx = Math.sin(buffet.giro), fz = Math.cos(buffet.giro)
    pizza = { x: buffet.x, z: buffet.z, y: buffet.y + 0.02, comp: buffet.comp - 0.3, eixo: [Math.cos(buffet.giro), -Math.sin(buffet.giro)], frente: [buffet.x + fx * 1.0, buffet.z + fz * 1.0], giro: buffet.giro + Math.PI }
  }
  let ligado = null // cozinha.js's cake, once there
  const velas = [{ get visible() { return true }, set visible(v) { ligado?.[v ? "acender" : "apagar"]?.() } }]
  const vidas = []
  return {
    grupo: a.grupo,
    paredes: [],
    colisores: a.agua ? [{ x0: a.agua.x0, z0: a.agua.z0, x1: a.agua.x1, z1: a.agua.z1 }] : [],
    agua: a.agua,
    lugares: a.lugares,
    marcas: a.marcas,
    salas: a.salas,
    solidos: a.solidos,
    moveis: a.moveis,
    tv: { textura: texTv },
    mesa,
    pizza,
    velas,
    corte: a.corte,
    comodos: a.comodos,
    limites: a.limites,
    entrada: a.entrada,
    ligarBolo(b) { ligado = b },
    vida(v) { vidas.push(v) },
    animar(t) { for (const v of vidas) v.atualizar(t) },
  }
}
