// The party's house (festa.html): four rooms and the backyard, furnished with Kenney's Furniture Kit (festa/kit.js,
// CC0) painted in the toon's flat colours, and what the kit lacks built here from rounded boxes, cylinders and spheres
// (the games room's tables, the cake, the barbecue, the pool, the dance floor), with the channel's own touches: the
// Museu's paintings in gold frames, Zosia and Lumi framed on the living room's wall, the ranks' emblems in the games
// room, the RL ball floating in the pool, the Octane parked on the street, Copacabana's sidewalk, bunting in the
// brand's colours. What it gives the page:
// - `grupo`: the whole house; every still thing merged into one mesh painted by vertex colours (and one outline), so
//   the house costs a few dozen draw calls whatever is in it;
// - `paredes`: each wall a mesh of its own (its windows, skirting and door frames in it), so the camera can fade the
//   ones between it and Luan; what hangs on a wall (a picture) is a child of it and fades with it;
// - `colisores`: boxes on the floor (x0, z0, x1, z1) that nobody walks through; `agua`: the pool, where one swims;
// - `lugares`: every place where someone does something (a seat on the sofa, a side of the ping-pong table, a spot on
//   the dance floor, a place in the pool), with what they do there;
// - `pebolim`, `pingpong`, `pizza`: what the guests' code moves or fills (the foosball's rods, the ball's table, where
//   the delivery's boxes go);
// - `animar(t)`: what moves by itself (the dance floor's tiles and lights, the candles, the smoke, the water, the TV).
// Units are metres; y up, the house's front (the street) at z < 0, the backyard at z > 16. `montarCasa` is async: it
// loads the kit's pieces first.
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { COMODOS, LIMITES } from "./comodos.js"
import { carregarKit, peca, alturaEm, CORES_KIT } from "./kit.js"
export { COMODOS, comodoEm, LIMITES, ENTRADA } from "./comodos.js"

const DEGRAUS = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 235, 235, 235, 255, 255, 255, 255, 255]), 4, 1)
DEGRAUS.minFilter = DEGRAUS.magFilter = THREE.NearestFilter
DEGRAUS.needsUpdate = true
export const toon = (cor, extra = {}) => new THREE.MeshToonMaterial({ color: cor, gradientMap: DEGRAUS, ...extra })

export const NAVY = "#001447"
export const KLEIN = "#002fa7"
export const KLEIN_CLARO = "#85a7ff"
export const PAPEL = "#f4f5f7"
export const OURO = "#ffd166"
const VERMELHO = "#c8302b"
const ROSA = "#ff6fa8"
const VERDE = "#5fbf6a"
const MADEIRA = "#d99a62"
const MADEIRA_ESCURA = "#7a4f2e"

export const ALTURA_PAREDE = 2.7
const ESPESSURA = 0.2
const VERGA = 2.2 // a door's top

// The outline of still things: their surfaces pushed out along the normals and drawn from the back, in navy
// (the characters' is the same idea, vivo.js's casca)
const LINHA = new THREE.MeshBasicMaterial({ color: NAVY, side: THREE.BackSide })
LINHA.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * 0.022;")
}

// The walls, as runs along x (z fixed) or z (x fixed), with the doors' gaps [from, to] and the windows' [from, to]
// (sill 1.0 to 2.1, or a third number for a higher sill, the kitchen's over the counter)
const PAREDES = [
  // outside
  { z: 0, de: 0, ate: 24, portas: [[9.6, 11.4]], janelas: [[2.2, 3.8], [5.6, 7.2], [15.45, 16.35, 1.3], [20.7, 22.2, 1.3]] },
  { x: 0, de: 0, ate: 16, portas: [], janelas: [[1.0, 2.4], [9.6, 11.4], [12.6, 14.4]] },
  { x: 24, de: 0, ate: 16, portas: [], janelas: [[1.6, 3.0], [5.6, 7.0]] },
  { z: 16, de: 0, ate: 12, portas: [[4.1, 7.1]], janelas: [[1.2, 3.4], [7.8, 10.6]] }, // the games room to the pool: wide, everyone bound for the pool comes this way
  // inside
  { x: 12, de: 0, ate: 8, portas: [[3.2, 5]], janelas: [] },
  { x: 12, de: 8, ate: 16, portas: [[11, 12.8]], janelas: [] },
  { z: 8, de: 0, ate: 12, portas: [[8.6, 10.4]], janelas: [] },
  { z: 8, de: 12, ate: 24, portas: [[16.6, 18.4]], janelas: [[13.2, 15.2], [20.2, 22.2]] },
]

// Still geometry painted by vertex colour: everything added goes into one mesh (and its outline into another)
function lote() {
  const partes = []
  const linhas = []
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const c = new THREE.Color()
  const pintar = (g, cor) => {
    c.set(cor)
    const n = g.attributes.position.count
    const cores = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) cores.set([c.r, c.g, c.b], i * 3)
    g.setAttribute("color", new THREE.BufferAttribute(cores, 3))
  }
  const limpar = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    for (const k of Object.keys(g.attributes)) if (!["position", "normal"].includes(k)) g.deleteAttribute(k)
    return g
  }
  return {
    // `contorno`: the surface for the outline when it isn't the same (the kit's, welded with smooth normals)
    add(geo, cor, [x, y, z], { ry = 0, rx = 0, rz = 0, linha = true, escala = null, contorno = null } = {}) {
      q.setFromEuler(new THREE.Euler(rx, ry, rz))
      m.compose(new THREE.Vector3(x, y, z), q, escala ? new THREE.Vector3(...escala) : new THREE.Vector3(1, 1, 1))
      const g = limpar(geo)
      g.applyMatrix4(m)
      pintar(g, cor)
      partes.push(g)
      if (linha) {
        const l = contorno ? limpar(contorno) : g.clone()
        if (contorno) l.applyMatrix4(m)
        if (l.attributes.color) l.deleteAttribute("color")
        linhas.push(l)
      }
    },
    geometria() {
      return partes.length ? mergeGeometries(partes) : null
    },
    fechar(grupo, material = toon("#ffffff", { vertexColors: true })) {
      if (partes.length) grupo.add(new THREE.Mesh(mergeGeometries(partes), material))
      if (linhas.length) grupo.add(new THREE.Mesh(mergeGeometries(linhas), LINHA))
    },
  }
}

const caixa = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
const bloco = (w, h, d) => new THREE.BoxGeometry(w, h, d)
const cilindro = (r, h, n = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n)
const esfera = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7))

function textura(w, h, desenhar) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  desenhar(c.getContext("2d"), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const imagem = (url) =>
  new Promise((ok) => {
    const i = new Image()
    i.crossOrigin = "anonymous"
    i.onload = () => ok(i)
    i.onerror = () => ok(null)
    i.src = url
  })

// a floor's texture: planks, tiles, a deck, Copacabana's waves
const PISOS = {
  madeira: (g, w, h) => {
    const n = 8
    for (let i = 0; i < n; i++) {
      g.fillStyle = ["#c99a6b", "#c4935f", "#cfa171", "#c08f5d"][i % 4]
      g.fillRect(0, (i * h) / n, w, h / n)
      g.fillStyle = "rgba(90,55,30,0.35)"
      g.fillRect(0, (i * h) / n, w, 2)
      const corte = ((i * 137) % 5) * (w / 5) + 40
      g.fillRect(corte % w, (i * h) / n, 2, h / n)
    }
  },
  ladrilho: (g, w, h) => {
    const n = 4
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.fillStyle = (i + j) % 2 ? "#dfe6fb" : "#f7f8fb"
        g.fillRect((i * w) / n, (j * h) / n, w / n, h / n)
      }
    g.strokeStyle = "rgba(0,20,71,0.12)"
    g.lineWidth = 2
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo((i * w) / n, 0); g.lineTo((i * w) / n, h); g.stroke()
      g.beginPath(); g.moveTo(0, (i * h) / n); g.lineTo(w, (i * h) / n); g.stroke()
    }
  },
  terracota: (g, w, h) => {
    const n = 4
    g.fillStyle = "#e9e2d2"
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.fillStyle = ["#c9774f", "#bf6d47", "#cf8058"][(i * 3 + j * 5) % 3]
        g.fillRect((i * w) / n + 2, (j * h) / n + 2, w / n - 4, h / n - 4)
      }
  },
  deck: (g, w, h) => {
    g.fillStyle = "#8f6240"
    g.fillRect(0, 0, w, h)
    const n = 6
    for (let i = 0; i < n; i++) {
      g.fillStyle = ["#c08a5c", "#b9845a", "#c69264"][i % 3]
      g.fillRect((i * w) / n + 2, 0, w / n - 4, h)
    }
  },
  grama: (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#6fbf63" : "#79c86c"
      g.fillRect((i * w) / 8, 0, w / 8, h)
    }
  },
  calcadao: (g, w, h) => {
    // the waves of Copacabana's promenade, navy on white
    g.fillStyle = "#f4f5f7"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#1b2a55"
    g.beginPath()
    g.moveTo(0, h)
    for (let x = 0; x <= w; x += 4) g.lineTo(x, h / 2 + Math.sin((x / w) * Math.PI * 2) * (h / 4))
    g.lineTo(w, h)
    g.closePath()
    g.fill()
  },
  asfalto: (g, w, h) => {
    g.fillStyle = "#4a4f5c"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#ffd166"
    g.fillRect(32, h / 2 - 6, w / 2, 12)
  },
}

export async function montarCasa() {
  const KIT = [
    "loungeSofa", "loungeChair", "cabinetTelevisionDoors", "tableCoffee", "rugRounded", "rugDoormat", "bookcaseOpen", "books",
    "lampRoundFloor", "lampSquareTable", "pottedPlant", "plantSmall2", "speaker", "speakerSmall", "sideTable",
    "coatRackStanding", "kitchenCabinet", "kitchenCabinetDrawer", "kitchenSink", "kitchenStove", "kitchenFridgeLarge", "kitchenCabinetUpper",
    "kitchenCabinetUpperDouble", "hoodModern", "kitchenMicrowave", "kitchenCoffeeMachine", "kitchenBlender", "toaster", "trashcan", "chair",
    "chairCushion", "laptop", "radio",
  ]
  const modelos = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const [, octane, bolaRL, ...quadros] = await Promise.all([
    carregarKit(KIT),
    modelos.loadAsync(new URL("../../models/octane.glb", import.meta.url).href).catch(() => null),
    modelos.loadAsync(new URL("../../models/ball.glb", import.meta.url).href).catch(() => null),
    ...["../../museu/this-is-rocket.webp", "../../museu/esponja-se-consagra-campeao.webp", "../../museu/girada-puramente-estetica.webp", "../gatas/zosia-sentada.webp", "../gatas/lumi-sentada.webp", "../../ranks/gold-1.webp", "../../ranks/platinum-1.webp", "../../ranks/diamond-1.webp", "../../ranks/champion-1.webp", "../../ranks/grand-champion-1.webp", "../../ranks/supersonic-legend.webp"].map((u) => imagem(new URL(u, import.meta.url).href)),
  ])

  const grupo = new THREE.Group()
  const colisores = []
  const lugares = []
  const paredes = []
  const animados = []
  const solido = (x0, z0, x1, z1) => colisores.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) })
  const L = lote()
  function ocupa(x, z, w, d, ry = 0) {
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry))
    const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2
    solido(x - hw, z - hd, x + hw, z + hd)
  }
  // A box standing on the floor at its centre (x, z), and solid unless told
  function movel(w, h, d, cor, x, z, { y = 0, ry = 0, r = 0.04, solida = true, linha = true } = {}) {
    L.add(caixa(w, h, d, r), cor, [x, y + h / 2, z], { ry, linha })
    if (solida) ocupa(x, z, w, d, ry)
  }
  // A piece of the kit at (x, z), turned ry (its front, the kit's +z, to ry's direction), painted by its materials
  function kit(nome, x, z, { ry = 0, y = 0, cores = {}, solida = true, linha = true } = {}) {
    const p = peca(nome)
    if (!p) return null
    for (const pt of p.partes) L.add(pt.geo, cores[pt.mat] ?? CORES_KIT[pt.mat] ?? "#ff00ff", [x, y, z], { ry, linha, contorno: pt.contorno })
    if (solida) ocupa(x, z, p.w, p.d, ry)
    return p
  }
  // a point of a piece (its own lx, lz) in the world
  const ponto = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)]
  // A place: where they stand or sit (x, z), facing `giro` (0 = +z), doing `acao`
  const lugar = (comodo, x, z, giro, acao, extra = {}) => lugares.push({ id: `${comodo}-${lugares.length}`, comodo, x, z, giro, acao, ...extra })
  const olhando = (x, z, ax, az) => Math.atan2(ax - x, az - z)
  // a seat of a kit piece: the place on its cushion, at its height
  function assento(comodo, nome, x, z, ry, lx, lz, acao, extra = {}) {
    const [px, pz] = ponto(x, z, ry, lx, lz)
    lugar(comodo, px, pz, ry, acao, { sentado: alturaEm(nome, lx, lz) - 0.02, ...extra })
  }
  const texPisos = new Map()
  function pisoTex(desenho, rx, rz) {
    if (!texPisos.has(desenho)) texPisos.set(desenho, textura(256, 256, PISOS[desenho]))
    const t = texPisos.get(desenho).clone()
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(rx, rz)
    t.needsUpdate = true
    return t
  }
  function chao(x0, z0, x1, z1, desenho, { y = 0.005, repete = 1, mat = null } = {}) {
    const m = mat ?? toon("#ffffff", { map: pisoTex(desenho, (x1 - x0) / repete, (z1 - z0) / repete) })
    const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m)
    p.rotation.x = -Math.PI / 2
    p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2)
    grupo.add(p)
    return p
  }

  // ---------- floors ----------
  chao(0, 0, 12, 8, "madeira", { repete: 2.4 }) // sala
  chao(12, 0, 24, 8, "ladrilho", { repete: 1.6 }) // cozinha
  chao(12, 8, 24, 16, "terracota", { repete: 1.2 }) // varanda
  // the games room: the brand's ±45° lattice on a carpet
  const trelica = textura(512, 512, (g, w, h) => {
    g.fillStyle = "#3d5fc4"
    g.fillRect(0, 0, w, h)
    g.strokeStyle = "rgba(133,167,255,0.35)"
    g.lineWidth = 6
    for (let i = -w; i < w * 2; i += 128) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke()
      g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke()
    }
  })
  trelica.wrapS = trelica.wrapT = THREE.RepeatWrapping
  trelica.repeat.set(4, 3)
  chao(0, 8, 12, 16, null, { mat: toon("#ffffff", { map: trelica }) })
  // the grass around the pool's hole (x 1..11, z 20..28), the deck, the sidewalk, the street
  const matGrama = toon("#ffffff", { map: pisoTex("grama", 10, 10) })
  for (const [x0, z0, x1, z1] of [[-18, -5, 1, 44], [11, -5, 42, 44], [1, -5, 11, 20], [1, 28, 11, 44]]) chao(x0, z0, x1, z1, null, { y: -0.01, mat: matGrama })
  {
    const b = 1.4
    for (const [x0, z0, x1, z1] of [[1 - b, 20 - b, 11 + b, 20], [1 - b, 28, 11 + b, 28 + b], [1 - b, 20, 1, 28], [11, 20, 11 + b, 28]]) chao(x0, z0, x1, z1, "deck", { y: 0.012, repete: 1.2 })
  }
  chao(-18, -5, 42, -1, "calcadao", { y: 0.006, repete: 2 })
  chao(-18, -12, 42, -5, "asfalto", { y: 0.002, repete: 4 })
  chao(9.7, -1, 11.3, 0, null, { y: 0.008, mat: toon("#d9dbe2") }) // the step to the door
  L.add(bloco(60, 0.14, 0.18), "#c7cad3", [12, 0.07, -5], { linha: false }) // the kerb

  // ---------- walls: each its own mesh, painted by vertex colour (the wall, its skirting and rail, the windows, the
  // door frames), a picture hung on it a child ----------
  const COR_PAREDE = "#f6f3ec"
  const COR_BARRADO = "#dfe6fb"
  const linhaDasParedes = []
  for (const p of PAREDES) {
    const ao = p.z !== undefined // along x
    const trechos = []
    let a = p.de
    for (const [x0, x1] of p.portas) {
      trechos.push([a, x0])
      a = x1
    }
    trechos.push([a, p.ate])
    const pos = (u, y) => (ao ? [u, y, p.z] : [p.x, y, u])
    const dim = (comp, h, prof) => (ao ? [comp, h, prof] : [prof, h, comp])
    const fazer = (de, ate, y0, y1, comJanelas) => {
      const W = lote()
      const comp = ate - de
      const meio = (de + ate) / 2
      const janelas = comJanelas ? p.janelas.filter(([j0, j1]) => j0 >= de && j1 <= ate) : []
      // the wall's body, in pieces around its windows
      const corpo = (u0, u1, h0, h1) => u1 - u0 > 0.01 && h1 - h0 > 0.01 && W.add(bloco(...dim(u1 - u0, h1 - h0, ESPESSURA)), COR_PAREDE, pos((u0 + u1) / 2, (h0 + h1) / 2))
      let u = de
      for (const [j0, j1, peitoril = 1.0] of janelas) {
        corpo(u, j0, y0, y1)
        corpo(j0, j1, y0, peitoril)
        corpo(j0, j1, 2.1, y1)
        // the window: glass, a Klein frame, a cross, a white sill
        const jm = (j0 + j1) / 2, jw = j1 - j0, jh = 2.1 - peitoril
        W.add(bloco(...dim(jw, jh, 0.04)), "#bfe3f2", pos(jm, peitoril + jh / 2))
        for (const [cw, ch, cu, cy] of [[jw, 0.07, jm, peitoril + 0.035], [jw, 0.07, jm, 2.1 - 0.035], [0.07, jh, j0 + 0.035, peitoril + jh / 2], [0.07, jh, j1 - 0.035, peitoril + jh / 2], [0.045, jh, jm, peitoril + jh / 2], [jw, 0.045, jm, peitoril + jh * 0.55]])
          W.add(bloco(...dim(cw, ch, ESPESSURA + 0.04)), KLEIN, pos(cu, cy))
        W.add(caixa(...dim(jw + 0.16, 0.05, ESPESSURA + 0.18), 0.02), "#ffffff", pos(jm, peitoril - 0.02))
        u = j1
      }
      corpo(u, ate, y0, y1)
      if (y0 === 0) {
        // the lower band, its rail, the skirting (both sides, over the body)
        W.add(bloco(...dim(comp, 0.95, ESPESSURA + 0.012)), COR_BARRADO, pos(meio, 0.475))
        W.add(bloco(...dim(comp, 0.05, ESPESSURA + 0.05)), KLEIN_CLARO, pos(meio, 0.97))
        W.add(bloco(...dim(comp, 0.1, ESPESSURA + 0.05)), "#33416b", pos(meio, 0.05))
      }
      // its top in Klein, so the dollhouse reads from above
      W.add(bloco(...dim(comp + 0.02, 0.06, ESPESSURA + 0.02)), KLEIN, pos(meio, y1))
      const geo = W.geometria()
      const centro = pos(meio, (y0 + y1) / 2)
      geo.translate(-centro[0], -centro[1], -centro[2])
      const mesh = new THREE.Mesh(geo, toon("#ffffff", { vertexColors: true, transparent: true, opacity: 1 }))
      mesh.position.set(...centro)
      mesh.userData.opacidade = 1
      mesh.userData.linha = { ao, fixo: ao ? p.z : p.x, de, ate }
      grupo.add(mesh)
      paredes.push(mesh)
      return mesh
    }
    for (const [de, ate] of trechos) {
      if (ate - de < 0.05) continue
      const m = fazer(de - (de === p.de ? ESPESSURA / 2 : 0), ate + (ate === p.ate ? ESPESSURA / 2 : 0), 0, ALTURA_PAREDE, true)
      linhaDasParedes.push(m)
      if (ao) solido(de, p.z - ESPESSURA / 2, ate, p.z + ESPESSURA / 2)
      else solido(p.x - ESPESSURA / 2, de, p.x + ESPESSURA / 2, ate)
    }
    // over each door, the wall above it and a Klein frame round it
    for (const [x0, x1] of p.portas) {
      const m = fazer(x0, x1, VERGA, ALTURA_PAREDE, false)
      const W = lote()
      for (const [cw, ch, cu, cy] of [[0.09, VERGA, x0 + 0.045, VERGA / 2], [0.09, VERGA, x1 - 0.045, VERGA / 2], [x1 - x0, 0.09, (x0 + x1) / 2, VERGA - 0.045]]) W.add(bloco(...dim(cw, ch, ESPESSURA + 0.06)), KLEIN, pos(cu, cy))
      const g = W.geometria()
      g.translate(-m.position.x, -m.position.y, -m.position.z)
      // the frame rides on the wall over the door (it fades with it)
      m.geometry = mergeGeometries([m.geometry, g])
    }
  }
  // the wall at a point (a picture hangs on it)
  function paredeEm(x, z) {
    return linhaDasParedes.find((m) => {
      const l = m.userData.linha
      return l.ao ? Math.abs(z - l.fixo) < 0.3 && x >= l.de && x <= l.ate : Math.abs(x - l.fixo) < 0.3 && z >= l.de && z <= l.ate
    })
  }
  // a picture on a wall: (x, z) on the wall's line, facing the room at `ry`; a frame (gold, Klein…), the picture
  // drawn on paper to fit (or filling it), a plate under it if asked
  function pendurar(x, z, ry, y, w, h, img, { moldura = OURO, fundo = PAPEL, preencher = false, placa = null } = {}) {
    const parede = paredeEm(x, z)
    if (!parede) return
    const tex = textura(Math.round(w * 400), Math.round(h * 400), (g, cw, ch) => {
      g.fillStyle = fundo
      g.fillRect(0, 0, cw, ch)
      if (!img) return
      const k = preencher ? Math.max(cw / img.width, ch / img.height) : Math.min((cw * 0.86) / img.width, (ch * 0.86) / img.height)
      g.drawImage(img, (cw - img.width * k) / 2, (ch - img.height * k) / 2, img.width * k, img.height * k)
    })
    const quadro = new THREE.Group()
    const borda = 0.07
    const mold = new THREE.Mesh(caixa(w + borda * 2, h + borda * 2, 0.05, 0.02), toon(moldura, { transparent: true }))
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
    tela.position.z = 0.03
    quadro.add(mold, tela)
    if (placa) {
      const tp = textura(512, 96, (g, cw, ch) => {
        g.fillStyle = "#2b2b2b"
        g.fillRect(0, 0, cw, ch)
        g.fillStyle = OURO
        let tam = 40
        do g.font = `600 ${tam--}px 'Space Grotesk', sans-serif`
        while (g.measureText(placa).width > cw - 24 && tam > 14)
        g.textAlign = "center"
        g.textBaseline = "middle"
        g.fillText(placa, cw / 2, ch / 2 + 2)
      })
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.1), new THREE.MeshBasicMaterial({ map: tp, transparent: true }))
      pl.position.set(0, -h / 2 - borda - 0.12, 0.012)
      quadro.add(pl)
    }
    quadro.position.set(x + Math.sin(ry) * (ESPESSURA / 2 + 0.035), y, z + Math.cos(ry) * (ESPESSURA / 2 + 0.035))
    quadro.rotation.y = ry
    quadro.position.sub(parede.position)
    parede.add(quadro)
  }

  // ---------- the living room ----------
  // the TV on the west wall, on its cabinet, speakers either side; the sofa and two armchairs facing it
  kit("cabinetTelevisionDoors", 0.42, 4, { ry: Math.PI / 2 })
  L.add(caixa(0.08, 1.15, 2.1, 0.03), "#1b1f2c", [0.2, 1.45, 4])
  const tela = textura(640, 360, () => {})
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.05), new THREE.MeshBasicMaterial({ map: tela }))
  tv.rotation.y = Math.PI / 2
  tv.position.set(0.25, 1.45, 4)
  grupo.add(tv)
  for (const z of [2.45, 5.55]) kit("speaker", 0.32, z, { ry: Math.PI / 2 })
  kit("rugRounded", 2.6, 4, { ry: Math.PI / 2, solida: false, linha: false, cores: { carpet: OURO, carpetDarker: "#e3a52e", carpetWhite: OURO } })
  const sofa = { x: 4.55, z: 4, ry: -Math.PI / 2 }
  kit("loungeSofa", sofa.x, sofa.z, { ry: sofa.ry, cores: { carpet: KLEIN } })
  assento("sala", "loungeSofa", sofa.x, sofa.z, sofa.ry, -0.48, 0.12, "sentado_jogando", { tv: true })
  assento("sala", "loungeSofa", sofa.x, sofa.z, sofa.ry, 0.48, 0.12, "sentado_jogando", { tv: true })
  for (const [z, giro] of [[1.95, -Math.PI / 2 - 0.4], [6.05, -Math.PI / 2 + 0.4]]) {
    kit("loungeChair", 4.25, z, { ry: giro, cores: { carpet: KLEIN_CLARO } })
    assento("sala", "loungeChair", 4.25, z, giro, 0, 0.1, z < 4 ? "sentado_jogando" : "sentado_quieto", { tv: z < 4 })
  }
  kit("tableCoffee", 2.55, 4, { ry: Math.PI / 2 })
  const mesinha = alturaEm("tableCoffee", 0, 0)
  for (const dz of [-0.35, 0.05, 0.4]) L.add(cilindro(0.11, 0.07, 14, 0.15), PAPEL, [2.55, mesinha + 0.035, 4 + dz])
  for (const dz of [-0.35, 0.05, 0.4]) for (let k = 0; k < 4; k++) L.add(esfera(0.035, 8), ["#c8762b", "#e9b44c", "#c8762b"][k % 3], [2.55 + Math.cos(k * 1.7) * 0.05, mesinha + 0.09, 4 + dz + Math.sin(k * 1.7) * 0.05], { linha: false })
  // the Museu's wall behind the sofa: its paintings in gold frames, each with its plate
  const nomesMuseu = ["This is Rocket", "Esponja se consagra campeão", "Girada puramente estética"]
  ;[0, 1, 2].forEach((i) => pendurar(2.4 + i * 2.25, 8, Math.PI, 1.7, 1.5, 0.84, quadros[i], { preencher: true, placa: nomesMuseu[i] }))
  // the cats, framed on the front wall
  pendurar(1.1, 0, 0, 1.6, 0.6, 0.75, quadros[3], { moldura: KLEIN, fundo: "#ffe8c2", placa: "Zosia" })
  pendurar(4.7, 0, 0, 1.6, 0.6, 0.75, quadros[4], { moldura: KLEIN, fundo: "#ffd9e6", placa: "Lumi" })
  // a bookcase, plants, the floor lamp, the coat rack by the door
  kit("bookcaseOpen", 0.6, 7.55, { ry: Math.PI })
  kit("pottedPlant", 11.45, 7.45)
  kit("pottedPlant", 0.45, 0.5)
  kit("lampRoundFloor", 5.55, 6.9)
  kit("coatRackStanding", 8.9, 0.45)
  kit("rugDoormat", 10.5, 0.4, { solida: false, linha: false, cores: { carpet: KLEIN } })
  kit("rugDoormat", 10.5, -0.5, { solida: false, linha: false, cores: { carpet: KLEIN } })
  // the red armchair in the corner, its lamp
  kit("loungeChair", 8.6, 6.95, { ry: Math.PI, cores: { carpet: VERMELHO } })
  assento("sala", "loungeChair", 8.6, 6.95, Math.PI, 0, 0.1, "sentado_quieto")
  kit("sideTable", 7.6, 7.45, { ry: Math.PI })
  kit("lampSquareTable", 7.6, 7.5, { y: alturaEm("sideTable", 0, 0), solida: false })
  for (const [x, z] of [[8, 2.4], [9.2, 2.2], [8.6, 3.4]]) lugar("sala", x, z, olhando(x, z, 8.6, 2.7), "conversar", { copo: true })
  // balloons in a corner (the party)
  const bexigas = [VERMELHO, OURO, KLEIN_CLARO, VERDE, PAPEL]
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4
    L.add(esfera(0.22), bexigas[i % bexigas.length], [11.2 + Math.cos(a) * 0.35, 2.1 + (i % 3) * 0.25, 0.8 + Math.sin(a) * 0.35])
  }

  // ---------- the kitchen: the counter along the street's wall, the fridge, the party table, the buffet ----------
  const balcao = ["kitchenCabinetDrawer", "kitchenCabinet", "kitchenSink", "kitchenCabinet", "kitchenCabinetDrawer", "kitchenStove", "kitchenCabinet", "kitchenCabinetDrawer"]
  const xBalcao = (i) => 13.2 + i * 0.9 + 0.45
  const zBalcao = 0.1 + 0.48
  const branco = { metalLight: "#e9eefc", wood: "#f4f5f7", woodDark: "#c3cdd6" }
  balcao.forEach((n, i) => kit(n, xBalcao(i), zBalcao, { cores: branco }))
  const tampo = alturaEm("kitchenCabinet", 0, 0)
  ;[0, 1, 6, 7].forEach((i) => kit("kitchenCabinetUpper", xBalcao(i), 0.1 + 0.24, { y: 1.62, solida: false, cores: branco }))
  kit("hoodModern", xBalcao(5), 0.1 + 0.3, { y: 1.55, solida: false })
  kit("kitchenMicrowave", xBalcao(0), 0.45, { y: tampo, solida: false })
  kit("kitchenCoffeeMachine", xBalcao(1) + 0.1, 0.45, { y: tampo, solida: false })
  kit("toaster", xBalcao(3), 0.5, { y: tampo, solida: false })
  kit("kitchenBlender", xBalcao(4), 0.45, { y: tampo, solida: false })
  kit("radio", xBalcao(7), 0.42, { y: tampo, solida: false, cores: { metalDark: KLEIN } })
  kit("kitchenFridgeLarge", 23.25, 0.62, { cores: { metal: "#f4f5f7", metalLight: "#ffffff" } })
  kit("trashcan", 23.55, 7.5)
  // the party table: a long table, its cloth, the cake, the snacks, the bottles, the glasses
  const mesa = { x: 18, z: 4.5, w: 4.6, d: 1.8, h: 0.82 }
  L.add(caixa(mesa.w, 0.06, mesa.d, 0.03), MADEIRA_ESCURA, [mesa.x, mesa.h - 0.03, mesa.z])
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.add(caixa(0.08, mesa.h - 0.06, 0.08, 0.02), MADEIRA_ESCURA, [mesa.x + dx * (mesa.w / 2 - 0.15), (mesa.h - 0.06) / 2, mesa.z + dz * (mesa.d / 2 - 0.15)])
  ocupa(mesa.x, mesa.z, mesa.w, mesa.d)
  L.add(caixa(mesa.w + 0.1, 0.03, mesa.d + 0.1, 0.01), PAPEL, [mesa.x, mesa.h + 0.005, mesa.z], { linha: false })
  for (const s of [-1, 1]) L.add(bloco(mesa.w + 0.1, 0.32, 0.012), PAPEL, [mesa.x, mesa.h - 0.15, mesa.z + s * (mesa.d / 2 + 0.05)], { linha: false })
  for (const s of [-1, 1]) L.add(bloco(0.012, 0.32, mesa.d + 0.1), PAPEL, [mesa.x + s * (mesa.w / 2 + 0.05), mesa.h - 0.15, mesa.z], { linha: false })
  // the cake: three tiers, Klein claro icing, a gold ribbon, candles
  const yMesa = mesa.h + 0.02
  for (const [r, h, y, cor] of [[0.42, 0.22, yMesa, PAPEL], [0.32, 0.2, yMesa + 0.22, KLEIN_CLARO], [0.22, 0.18, yMesa + 0.42, PAPEL]]) L.add(cilindro(r, h, 28), cor, [mesa.x, y + h / 2, mesa.z])
  L.add(cilindro(0.425, 0.04, 28), OURO, [mesa.x, yMesa + 0.06, mesa.z], { linha: false })
  L.add(cilindro(0.5, 0.02, 28), "#dfe6fb", [mesa.x, yMesa + 0.01, mesa.z], { linha: false })
  const chamas = []
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const x = mesa.x + Math.cos(a) * 0.12, z = mesa.z + Math.sin(a) * 0.12
    L.add(cilindro(0.015, 0.14, 8), [VERMELHO, OURO, KLEIN_CLARO][i % 3], [x, yMesa + 0.67, z], { linha: false })
    const chama = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffd23f" }))
    chama.scale.set(1, 1.7, 1)
    chama.position.set(x, yMesa + 0.77, z)
    grupo.add(chama)
    chamas.push(chama)
  }
  animados.push((t) => chamas.forEach((c, i) => c.scale.set(1 + Math.sin(t * 17 + i) * 0.15, 1.6 + Math.sin(t * 23 + i * 2) * 0.3, 1)))
  // coxinhas, brigadeiros, pão de queijo on plates; soda bottles; the copos americanos in a row
  for (const [x, z, tipo] of [[16.4, 4.1, 0], [19.6, 4.9, 1], [16.6, 5.0, 2], [19.4, 4.0, 0]]) {
    L.add(cilindro(0.2, 0.02, 20), PAPEL, [x, yMesa + 0.01, z], { linha: false })
    for (let k = 0; k < 6; k++) {
      const px = x + Math.cos(k * 1.05) * 0.1, pz = z + Math.sin(k * 1.05) * 0.1
      if (tipo === 0) L.add(new THREE.ConeGeometry(0.045, 0.1, 10), "#c8762b", [px, yMesa + 0.07, pz], { linha: false })
      else if (tipo === 1) L.add(esfera(0.035, 8), "#4a2a18", [px, yMesa + 0.055, pz], { linha: false })
      else L.add(esfera(0.04, 8), "#f0c46a", [px, yMesa + 0.055, pz], { linha: false })
    }
  }
  for (const [x, z, cor] of [[17.2, 3.9, "#3b1d10"], [18.8, 5.1, VERDE], [20.4, 4.2, "#ff8a2b"], [15.9, 4.9, "#3b1d10"]]) {
    L.add(cilindro(0.08, 0.34, 14), cor, [x, yMesa + 0.17, z])
    L.add(cilindro(0.03, 0.06, 10), VERMELHO, [x, yMesa + 0.37, z], { linha: false })
  }
  for (let k = 0; k < 8; k++) L.add(copoAmericano(), "#dfe8ff", [15.95 + k * 0.12, yMesa + 0.045, 3.75], { linha: false })
  for (const [x, z, g] of [[16.2, 2.95, 0], [18, 2.9, 0], [19.8, 2.95, 0], [16.2, 6.05, Math.PI], [18, 6.1, Math.PI], [19.8, 6.05, Math.PI], [15.1, 4.5, Math.PI / 2], [20.9, 4.5, -Math.PI / 2]])
    lugar("cozinha", x, z, g, Math.random() < 0.5 ? "beber" : "conversar", { copo: true })
  // the buffet along the east wall: where the pizzas go (the Pix's delivery)
  const buffet = { x: 23.45, z: 4.4, w: 0.8, d: 2.6, h: 0.86 }
  movel(buffet.w, buffet.h, buffet.d, "#e9eefc", buffet.x, buffet.z, { r: 0.04 })
  L.add(caixa(buffet.w + 0.04, 0.04, buffet.d + 0.04, 0.01), KLEIN, [buffet.x, buffet.h, buffet.z], { linha: false })
  const pizza = { x: buffet.x, z: buffet.z, y: buffet.h + 0.02, comp: buffet.d - 0.3, frente: [buffet.x - 1.0, buffet.z], giro: Math.PI / 2 }
  // around it, places only open while there's pizza on it (gente.js's `pizza`): a slice in the hand
  for (const [x, z, g] of [[22.35, 3.2, Math.PI / 2], [22.35, 5.6, Math.PI / 2], [21.7, 3.9, 1.2], [21.7, 4.9, 1.9], [21.0, 3.3, 0.9], [21.0, 5.5, 2.2]])
    lugar("cozinha", x, z, g, "beber", { copo: true, pizza: true })
  // a cooler full of cans (the refri) by the door to the veranda
  movel(0.7, 0.5, 0.45, PAPEL, 13.0, 7.45, { r: 0.05 })
  L.add(caixa(0.72, 0.06, 0.47, 0.03), KLEIN, [13.0, 0.52, 7.45])
  // a banner over the table, on the wall to the veranda
  const faixa = textura(1024, 160, (g, w, h) => {
    g.fillStyle = KLEIN
    g.fillRect(0, 0, w, h)
    g.fillStyle = PAPEL
    g.font = "700 92px 'Space Grotesk', sans-serif"
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.fillText("FESTA DA TORCIDA", w / 2, h / 2 + 4)
  })
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.66), new THREE.MeshBasicMaterial({ map: faixa, side: THREE.DoubleSide }))
  banner.position.set(18, 2.42, 7.86)
  banner.rotation.y = Math.PI
  grupo.add(banner)

  // ---------- the games room: ping-pong, pool table, foosball, a card table, the ranks on the wall ----------
  // ping-pong along x: a green top with its white lines, navy legs, the net on posts
  const PP = { x: 3.3, z: 10.6, w: 2.5, d: 1.4, h: 0.74 }
  L.add(caixa(PP.w, 0.04, PP.d, 0.01), "#1f6f4a", [PP.x, PP.h - 0.02, PP.z])
  for (const [w, d, dx, dz] of [[PP.w, 0.03, 0, PP.d / 2 - 0.02], [PP.w, 0.03, 0, -PP.d / 2 + 0.02], [0.03, PP.d, PP.w / 2 - 0.02, 0], [0.03, PP.d, -PP.w / 2 + 0.02, 0], [PP.w, 0.012, 0, 0]])
    L.add(bloco(w, 0.006, d), PAPEL, [PP.x + dx, PP.h + 0.002, PP.z + dz], { linha: false })
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.add(caixa(0.06, PP.h - 0.04, 0.06, 0.01), NAVY, [PP.x + dx * (PP.w / 2 - 0.2), (PP.h - 0.04) / 2, PP.z + dz * (PP.d / 2 - 0.15)])
  L.add(bloco(0.02, 0.15, PP.d + 0.1), "#e9eefc", [PP.x, PP.h + 0.075, PP.z], { linha: false })
  for (const s of [-1, 1]) L.add(cilindro(0.015, 0.17, 8), NAVY, [PP.x, PP.h + 0.085, PP.z + s * (PP.d / 2 + 0.05)], { linha: false })
  ocupa(PP.x, PP.z, PP.w, PP.d)
  const pingpong = { mesa: { x: PP.x, z: PP.z, y: PP.h + 0.01, comp: PP.w } }
  lugar("jogos", 1.45, 10.6, Math.PI / 2, "pingpong", { lado: 0 })
  lugar("jogos", 5.15, 10.6, -Math.PI / 2, "pingpong", { lado: 1 })
  // the pool table (sinuca): a wooden frame, the green cloth, six pockets, thick legs, the balls racked
  const SN = { x: 8.8, z: 10.4, w: 2.3, d: 1.3, h: 0.8 }
  L.add(caixa(SN.w, 0.16, SN.d, 0.04), "#6b3f22", [SN.x, SN.h - 0.08, SN.z])
  L.add(caixa(SN.w - 0.2, 0.02, SN.d - 0.2, 0.01), "#1f8a4f", [SN.x, SN.h + 0.005, SN.z], { linha: false })
  for (const [dx, dz] of [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]]) L.add(cilindro(0.06, 0.03, 12), "#141414", [SN.x + dx * (SN.w / 2 - 0.1), SN.h + 0.01, SN.z + dz * (SN.d / 2 - 0.1)], { linha: false })
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.add(cilindro(0.09, SN.h - 0.16, 12, 0.07), "#5a341c", [SN.x + dx * (SN.w / 2 - 0.22), (SN.h - 0.16) / 2, SN.z + dz * (SN.d / 2 - 0.2)])
  L.add(caixa(SN.w - 0.5, 0.3, SN.d - 0.4, 0.04), "#5a341c", [SN.x, SN.h - 0.3, SN.z])
  ocupa(SN.x, SN.z, SN.w, SN.d)
  const coresBolas = ["#ffd23f", "#2d3f73", VERMELHO, "#6b2d8a", "#ff8a2b", "#1f6f4a", "#7a1f1f", "#141414", "#ffd23f", "#2d3f73"]
  let kb = 0
  for (let fila = 0; fila < 4; fila++) for (let k = 0; k <= fila; k++) L.add(esfera(0.035, 10), coresBolas[kb++ % coresBolas.length], [SN.x + 0.45 + fila * 0.062, SN.h + 0.045, SN.z + (k - fila / 2) * 0.072], { linha: false })
  L.add(esfera(0.035, 10), PAPEL, [SN.x - 0.55, SN.h + 0.045, SN.z], { linha: false })
  for (const [x, z, g] of [[7.2, 10.1, Math.PI / 2], [10.4, 10.8, -Math.PI / 2], [8.8, 11.6, Math.PI]]) lugar("jogos", x, z, g, "sinuca", { taco: true })
  // the cues on the wall by the door
  for (let k = 0; k < 4; k++) L.add(cilindro(0.012, 1.45, 8, 0.02), "#e3c98f", [11.82, 0.85, 8.6 + k * 0.14], { rx: 0.08, linha: false })
  L.add(caixa(0.06, 0.08, 0.7, 0.02), MADEIRA_ESCURA, [11.86, 1.5, 8.81])
  // the foosball (pebolim): the cabinet on legs, the field with its lines and goals, the rods with their players
  // (Klein against red) and handles out both sides; the rods move while two play (gente.js sets `jogando`)
  const PB = { x: 8.8, z: 14, w: 0.75, d: 1.25, h: 0.86 }
  L.add(caixa(PB.w, 0.24, PB.d, 0.03), "#2b211d", [PB.x, PB.h - 0.12, PB.z])
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.add(caixa(0.07, PB.h - 0.24, 0.07, 0.01), "#2b211d", [PB.x + dx * (PB.w / 2 - 0.05), (PB.h - 0.24) / 2, PB.z + dz * (PB.d / 2 - 0.05)])
  L.add(bloco(PB.w - 0.08, 0.01, PB.d - 0.08), "#1f8a4f", [PB.x, PB.h - 0.07, PB.z], { linha: false })
  L.add(bloco(PB.w - 0.08, 0.004, 0.012), PAPEL, [PB.x, PB.h - 0.062, PB.z], { linha: false })
  for (const s of [-1, 1]) L.add(bloco(0.2, 0.06, 0.02), "#141414", [PB.x, PB.h - 0.04, PB.z + s * (PB.d / 2 - 0.035)], { linha: false })
  ocupa(PB.x, PB.z, PB.w, PB.d)
  const hastes = []
  const matHaste = toon("#c3cdd6")
  const matTimeA = toon(KLEIN), matTimeB = toon(VERMELHO), matCabo = toon("#141414")
  const FORMACAO = [1, 2, 3, 5, 5, 3, 2, 1] // goalie, defence, midfield… from one goal to the other
  FORMACAO.forEach((n, k) => {
    const h = new THREE.Group()
    const z = PB.z - PB.d / 2 + 0.11 + k * ((PB.d - 0.22) / 7)
    h.position.set(PB.x, PB.h - 0.02, z)
    const barra = new THREE.Mesh(cilindro(0.012, PB.w + 0.5, 8), matHaste)
    barra.rotation.z = Math.PI / 2
    h.add(barra)
    const time = [0, 1, 3, 5].includes(k) ? matTimeA : matTimeB
    for (let i = 0; i < n; i++) {
      const boneco = new THREE.Mesh(caixa(0.035, 0.09, 0.03, 0.01), time)
      boneco.position.set((i - (n - 1) / 2) * ((PB.w - 0.16) / Math.max(n, 2)), -0.03, 0)
      h.add(boneco)
    }
    const cabo = new THREE.Mesh(cilindro(0.022, 0.12, 8), matCabo)
    cabo.rotation.z = Math.PI / 2
    cabo.position.x = (time === matTimeA ? -1 : 1) * (PB.w / 2 + 0.25)
    h.add(cabo)
    h.userData.base = { x: PB.x, fase: Math.random() * 10 }
    grupo.add(h)
    hastes.push(h)
  })
  const pebolim = { jogando: false, hastes }
  animados.push((t) => {
    for (const h of hastes) {
      const { x, fase } = h.userData.base
      h.position.x = x + (pebolim.jogando ? Math.sin(t * 3.1 + fase) * 0.06 : 0)
      h.rotation.x = pebolim.jogando ? Math.sin(t * 5 + fase * 2) * 0.5 + (Math.sin(t * 1.7 + fase) > 0.93 ? -1.2 : 0) : 0
    }
  })
  lugar("jogos", 8.05, 14, Math.PI / 2, "pebolim", { lado: 0 })
  lugar("jogos", 9.55, 14, -Math.PI / 2, "pebolim", { lado: 1 })
  // the card table (dominó, truco, mahjong): round, four of the kit's chairs
  L.add(cilindro(0.75, 0.05, 28), MADEIRA_ESCURA, [3.2, 0.74, 14])
  L.add(cilindro(0.72, 0.012, 28), "#1f6f4a", [3.2, 0.77, 14], { linha: false })
  L.add(cilindro(0.08, 0.72, 10), "#5a3a24", [3.2, 0.36, 14])
  L.add(cilindro(0.35, 0.04, 16), "#5a3a24", [3.2, 0.02, 14])
  solido(2.5, 13.3, 3.9, 14.7)
  for (let k = 0; k < 12; k++) L.add(caixa(0.07, 0.02, 0.035, 0.005), PAPEL, [3 + (k % 4) * 0.12, 0.785, 13.85 + Math.floor(k / 4) * 0.12], { ry: k * 0.4, linha: false })
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4
    const x = 3.2 + Math.cos(a) * 1.15, z = 14 + Math.sin(a) * 1.15
    const giro = olhando(x, z, 3.2, 14)
    kit("chairCushion", x, z, { ry: giro, cores: { carpet: KLEIN } })
    assento("jogos", "chairCushion", x, z, giro, 0, 0, Math.random() < 0.5 ? "sentado_pegando" : "sentado_falando")
  }
  // the ranks on the wall over the card table, from Ouro to Lenda Supersônica
  ;[5, 6, 7, 8, 9, 10].forEach((i, k) => pendurar(0.75 + k * 0.62, 16, Math.PI, 1.85, 0.46, 0.46, quadros[i], { moldura: NAVY, fundo: "#0c1f5c" }))
  kit("speakerSmall", 11.6, 15.6, { ry: Math.PI })
  kit("speakerSmall", 0.4, 8.4)
  kit("plantSmall2", 11.6, 8.4, { solida: false })

  // ---------- the veranda: the barbecue, the long table, plants, lamps ----------
  // the barbecue: brick, its grill, a hood and a chimney up the wall
  L.add(caixa(0.9, 1.0, 2.2, 0.04), "#a5523a", [23.45, 0.5, 10.6])
  for (let k = 0; k < 5; k++) L.add(bloco(0.91, 0.012, 2.21), "#8a4130", [23.45, 0.15 + k * 0.18, 10.6], { linha: false })
  L.add(caixa(0.7, 0.04, 1.9, 0.01), "#2a2a2a", [23.4, 1.02, 10.6], { linha: false })
  for (let k = 0; k < 6; k++) L.add(cilindro(0.04, 0.4, 8), "#8f3b2a", [23.4, 1.07, 9.9 + k * 0.28], { rz: Math.PI / 2, linha: false })
  L.add(new THREE.CylinderGeometry(0.25, 0.55, 0.6, 4), "#55607a", [23.55, 2.0, 10.6], { ry: Math.PI / 4 })
  L.add(caixa(0.35, 0.4, 0.35, 0.02), "#a5523a", [23.62, 2.5, 10.6])
  ocupa(23.45, 10.6, 0.9, 2.2)
  const fumaca = []
  for (let k = 0; k < 8; k++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: "#e9eefc", transparent: true, opacity: 0.5, depthWrite: false }))
    grupo.add(f)
    fumaca.push(f)
  }
  animados.push((t) =>
    fumaca.forEach((f, k) => {
      const p = (t * 0.25 + k / fumaca.length) % 1
      f.position.set(23.6 + Math.sin(t + k) * 0.15, 2.75 + p * 1.6, 10.6 + Math.cos(t * 0.7 + k) * 0.3)
      f.scale.setScalar(0.6 + p * 1.6)
      f.material.opacity = 0.45 * (1 - p)
    }),
  )
  lugar("varanda", 22.5, 10.6, Math.PI / 2, "em_pe", { churrasqueiro: true })
  // the long table with the kit's chairs
  const MV = { x: 17.5, z: 12.2, w: 4.4, d: 1.2, h: 0.78 }
  L.add(caixa(MV.w, 0.07, MV.d, 0.03), MADEIRA, [MV.x, MV.h - 0.035, MV.z])
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.add(caixa(0.09, MV.h - 0.07, 0.09, 0.02), MADEIRA_ESCURA, [MV.x + dx * (MV.w / 2 - 0.15), (MV.h - 0.07) / 2, MV.z + dz * (MV.d / 2 - 0.12)])
  ocupa(MV.x, MV.z, MV.w, MV.d)
  for (let k = 0; k < 3; k++)
    for (const lado of [-1, 1]) {
      const x = 16 + k * 1.5, z = MV.z + lado * 0.95
      const giro = lado > 0 ? Math.PI : 0
      kit("chair", x, z, { ry: giro })
      assento("varanda", "chair", x, z, giro, 0, 0, "sentado_comendo")
    }
  for (let k = 0; k < 4; k++) L.add(cilindro(0.16, 0.02, 18), PAPEL, [16 + k * 1.1, MV.h + 0.01, MV.z], { linha: false })
  L.add(cilindro(0.3, 0.05, 20), "#a8774f", [17.5, MV.h + 0.025, MV.z], { linha: false }) // the board with the barbecue's meat
  for (let k = 0; k < 6; k++) L.add(caixa(0.12, 0.04, 0.06, 0.01), "#8f3b2a", [17.4 + (k % 3) * 0.1, MV.h + 0.07, MV.z - 0.05 + Math.floor(k / 3) * 0.1], { linha: false })
  // the veranda's posts on the garden side (it has no wall there), plants by them, lamps on the wall
  for (const x of [12.2, 16, 20, 23.8]) movel(0.22, ALTURA_PAREDE, 0.22, PAPEL, x, 15.9, { r: 0.04 })
  for (const x of [15.55, 20.45]) kit("pottedPlant", x, 15.6)
  movel(0.7, 0.5, 0.45, PAPEL, 21.4, 8.45, { r: 0.05 })
  L.add(caixa(0.72, 0.06, 0.47, 0.03), VERMELHO, [21.4, 0.52, 8.45])

  // ---------- the pool ----------
  const agua = { x0: 1, z0: 20, x1: 11, z1: 28, nivel: -0.25, fundo: -1.25 }
  const buraco = new THREE.Mesh(new THREE.BoxGeometry(agua.x1 - agua.x0, 1.25, agua.z1 - agua.z0), toon("#3fa7d6", { side: THREE.BackSide }))
  buraco.position.set((agua.x0 + agua.x1) / 2, -0.625 + 0.01, (agua.z0 + agua.z1) / 2)
  grupo.add(buraco)
  // the pool's edge, a white coping round it
  for (const [px, pz, sx, sz] of [[6, agua.z0 - 0.15, 10.6, 0.3], [6, agua.z1 + 0.15, 10.6, 0.3], [agua.x0 - 0.15, 24, 0.3, 8], [agua.x1 + 0.15, 24, 0.3, 8]]) L.add(caixa(sx, 0.08, sz, 0.03), "#f4f5f7", [px, 0.02, pz], { linha: false })
  const ondas = textura(256, 256, (g, w, h) => {
    g.fillStyle = "#57c3ea"
    g.fillRect(0, 0, w, h)
    g.strokeStyle = "rgba(255,255,255,0.55)"
    g.lineWidth = 5
    for (let i = 0; i < 6; i++) {
      g.beginPath()
      for (let x = 0; x <= w; x += 8) g.lineTo(x, (i + 0.5) * (h / 6) + Math.sin((x / w) * Math.PI * 4 + i) * 7)
      g.stroke()
    }
  })
  ondas.wrapS = ondas.wrapT = THREE.RepeatWrapping
  ondas.repeat.set(3, 2.4)
  const superficie = new THREE.Mesh(new THREE.PlaneGeometry(agua.x1 - agua.x0, agua.z1 - agua.z0), new THREE.MeshBasicMaterial({ map: ondas, transparent: true, opacity: 0.78, depthWrite: false }))
  superficie.rotation.x = -Math.PI / 2
  superficie.position.set((agua.x0 + agua.x1) / 2, agua.nivel, (agua.z0 + agua.z1) / 2)
  superficie.renderOrder = 2
  grupo.add(superficie)
  animados.push((t) => ondas.offset.set(t * 0.03, Math.sin(t * 0.4) * 0.05))
  // the ladder at the deep end
  for (const s of [-1, 1]) L.add(new THREE.TorusGeometry(0.3, 0.025, 6, 12, Math.PI), "#c3cdd6", [agua.x1 - 0.05, 0.05, 21.2 + s * 0.25], { ry: Math.PI / 2, linha: false })
  for (let k = 0; k < 3; k++) L.add(caixa(0.12, 0.03, 0.5, 0.01), "#c3cdd6", [agua.x1 - 0.12, -0.25 - k * 0.25, 21.2], { linha: false })
  // floats (boias) and the RL ball
  const boias = []
  for (const [x, z, cor] of [[3, 22.5, ROSA], [8.5, 25.5, OURO], [6, 26.8, VERDE]]) {
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 12, 24), toon(cor))
    b.rotation.x = Math.PI / 2
    b.position.set(x, agua.nivel + 0.05, z)
    grupo.add(b)
    boias.push(b)
  }
  animados.push((t) => boias.forEach((b, k) => (b.position.y = agua.nivel + 0.05 + Math.sin(t * 1.3 + k * 2) * 0.03)))
  let bolaNaAgua = null
  if (bolaRL) {
    const bola = bolaRL.scene
    toonificar(bola)
    // its texture is a dark PBR metal: lit up by itself (its own map as the glow), so it reads as the game's ball in the sun
    bola.traverse((o) => {
      if (!o.isMesh || !o.material.map) return
      o.material.emissive = new THREE.Color("#ffffff")
      o.material.emissiveMap = o.material.map
      o.material.emissiveIntensity = 0.75
    })
    const cx = new THREE.Box3().setFromObject(bola)
    bola.scale.multiplyScalar(0.95 / (cx.max.y - cx.min.y))
    bolaNaAgua = new THREE.Group()
    bolaNaAgua.add(bola)
    const c2 = new THREE.Box3().setFromObject(bolaNaAgua).getCenter(new THREE.Vector3())
    bola.position.sub(c2)
    grupo.add(bolaNaAgua)
    animados.push((t) => {
      bolaNaAgua.position.set(7.6 + Math.sin(t * 0.11) * 1.2, agua.nivel + 0.22 + Math.sin(t * 1.1) * 0.04, 22.2 + Math.sin(t * 0.07 + 1) * 0.8)
      bolaNaAgua.rotation.set(0, t * 0.15, Math.sin(t * 0.6) * 0.15)
    })
  }
  for (const [x, z] of [[3, 22.5], [8.5, 25.5], [6, 26.8], [4.2, 25]]) lugar("piscina", x, z, Math.random() * Math.PI * 2, "boiar", { agua: true })
  lugar("piscina", 2.2, 21.2, 0, "nadar", { agua: true, volta: [[2.2, 21.2], [9.8, 21.2]] })
  lugar("piscina", 9.8, 26.8, 0, "nadar", { agua: true, volta: [[9.8, 26.8], [2.2, 26.8]] })
  // sitting on the edge, feet in the water
  for (const x of [3.5, 5.5, 7.5]) lugar("piscina", x, 19.75, 0, "sentado_quieto", { sentado: 0.02, beira: true })
  // sun loungers on legs with a towel each, an umbrella between them
  for (const [x, cor] of [[-2.6, "#ff8a2b"], [-0.9, KLEIN_CLARO]]) {
    L.add(caixa(0.7, 0.07, 1.9, 0.03), PAPEL, [x, 0.34, 24.5])
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.add(cilindro(0.025, 0.3, 6), "#c3cdd6", [x + dx * 0.3, 0.15, 24.5 + dz * 0.85], { linha: false })
    L.add(caixa(0.7, 0.07, 0.85, 0.03), PAPEL, [x, 0.6, 23.75], { rx: -0.75 })
    L.add(caixa(0.6, 0.02, 1.2, 0.01), cor, [x, 0.385, 24.7], { linha: false })
    ocupa(x, 24.5, 0.7, 1.9)
    lugar("piscina", x, 24.6, Math.PI, "sentado_quieto", { sentado: 0.4 })
  }
  {
    const ux = -1.75, uz = 22.9
    L.add(cilindro(0.03, 2.4, 8), PAPEL, [ux, 1.2, uz])
    const gomos = 8
    for (let k = 0; k < gomos; k++) L.add(new THREE.ConeGeometry(1.25, 0.45, 1, 1, true, (k / gomos) * Math.PI * 2, (Math.PI * 2) / gomos), k % 2 ? PAPEL : KLEIN, [ux, 2.35, uz], { linha: false })
    solido(ux - 0.1, uz - 0.1, ux + 0.1, uz + 0.1)
  }
  solido(agua.x0, agua.z0, agua.x1, agua.z1) // agents walk around it (Luan swims: festa.html lets him in)

  // ---------- the dance floor, the DJ, the speakers, the lights ----------
  const pista = { x0: 15, z0: 21, x1: 24, z1: 29 }
  const N = 6
  const ladrilhos = []
  const cores = [KLEIN, ROSA, OURO, KLEIN_CLARO, VERDE, VERMELHO].map((c) => new THREE.Color(c))
  const geoL = new THREE.BoxGeometry((pista.x1 - pista.x0) / N - 0.06, 0.06, (pista.z1 - pista.z0) / N - 0.06)
  const piso = new THREE.InstancedMesh(geoL, new THREE.MeshBasicMaterial({ color: 0xffffff }), N * N)
  const mtmp = new THREE.Matrix4()
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      mtmp.setPosition(pista.x0 + (i + 0.5) * ((pista.x1 - pista.x0) / N), 0.03, pista.z0 + (j + 0.5) * ((pista.z1 - pista.z0) / N))
      piso.setMatrixAt(i * N + j, mtmp)
      ladrilhos.push([i, j])
    }
  grupo.add(piso)
  L.add(caixa(pista.x1 - pista.x0 + 0.2, 0.05, pista.z1 - pista.z0 + 0.2, 0.02), "#1b1f2c", [(pista.x0 + pista.x1) / 2, 0.02, (pista.z0 + pista.z1) / 2], { linha: false })
  const ctmp = new THREE.Color()
  animados.push((t) => {
    const batida = Math.floor(t * 2) // 120 bpm
    ladrilhos.forEach(([i, j], k) => {
      ctmp.copy(cores[(i + j + batida) % cores.length]).multiplyScalar((i * 7 + j * 3 + batida) % 3 === 0 ? 1 : 0.45)
      piso.setColorAt(k, ctmp)
    })
    piso.instanceColor.needsUpdate = true
  })
  // the speakers: the kit's, a pair on a stand either side of the floor
  for (const x of [pista.x0 - 0.8, pista.x1 + 0.8]) {
    movel(0.9, 0.5, 0.7, "#1b1f2c", x, pista.z0 + 0.4, { r: 0.04 })
    kit("speaker", x - 0.2, pista.z0 + 0.4, { y: 0.5, solida: false })
    kit("speaker", x + 0.2, pista.z0 + 0.4, { y: 0.5, solida: false })
  }
  // the DJ's booth: the mark's neon on its front, two turntables spinning, a laptop
  const DJ = { x: (pista.x0 + pista.x1) / 2, z: pista.z0 - 0.9 }
  movel(2.4, 0.95, 0.75, NAVY, DJ.x, DJ.z, { r: 0.05 })
  const neon = textura(1024, 300, (g, w, h) => {
    g.fillStyle = "#000a26"
    g.fillRect(0, 0, w, h)
    g.shadowColor = KLEIN_CLARO
    g.shadowBlur = 28
    g.fillStyle = "#cfe0ff"
    g.font = "700 120px 'Space Grotesk', sans-serif"
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.fillText("muanlartins", w / 2, h / 2 + 6)
  })
  const placaNeon = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.64), new THREE.MeshBasicMaterial({ map: neon }))
  placaNeon.position.set(DJ.x, 0.5, DJ.z + 0.38)
  grupo.add(placaNeon)
  const discos = []
  for (const s of [-1, 1]) {
    L.add(caixa(0.5, 0.06, 0.45, 0.02), "#2b3245", [DJ.x + s * 0.65, 0.98, DJ.z])
    const d = new THREE.Mesh(cilindro(0.17, 0.02, 20), toon("#141414"))
    d.position.set(DJ.x + s * 0.65, 1.02, DJ.z)
    const selo = new THREE.Mesh(cilindro(0.05, 0.022, 12), toon(s < 0 ? KLEIN : OURO))
    selo.position.x = 0.06
    d.add(selo)
    grupo.add(d)
    discos.push(d)
  }
  animados.push((t) => discos.forEach((d, i) => (d.rotation.y = t * 3.5 * (i ? 1 : -1))))
  kit("laptop", DJ.x, DJ.z + 0.05, { y: 0.95, ry: Math.PI, solida: false })
  // a mirror ball on a pole, and four spotlights sweeping the floor
  L.add(cilindro(0.05, 3.8, 8), "#55607a", [pista.x1 + 1.4, 1.9, pista.z1 + 1.2])
  L.add(caixa(0.06, 0.06, 1.4, 0.02), "#55607a", [pista.x1 + 1.4, 3.8, pista.z1 + 0.5])
  solido(pista.x1 + 1.3, pista.z1 + 1.1, pista.x1 + 1.5, pista.z1 + 1.3)
  const geoGlobo = new THREE.IcosahedronGeometry(0.4, 1).toNonIndexed()
  geoGlobo.computeVertexNormals()
  const globo = new THREE.Mesh(geoGlobo, toon("#dfe8ff"))
  globo.position.set(pista.x1 + 1.4, 3.3, pista.z1 - 0.2)
  grupo.add(globo)
  animados.push((t) => (globo.rotation.y = t * 0.8))
  const fachos = []
  const geoFacho = new THREE.ConeGeometry(0.9, 4.2, 18, 1, true)
  geoFacho.translate(0, -2.1, 0)
  ;[[pista.x0 - 0.8, 3.2, pista.z0 - 0.2], [pista.x1 + 0.8, 3.2, pista.z0 - 0.2], [pista.x0 - 0.5, 3.2, pista.z1 + 0.5], [pista.x1 + 0.5, 3.2, pista.z1 + 0.5]].forEach(([x, y, z], k) => {
    L.add(cilindro(0.04, y, 6), "#55607a", [x, y / 2, z], { linha: false })
    L.add(caixa(0.22, 0.22, 0.22, 0.04), "#1b1f2c", [x, y + 0.05, z])
    const f = new THREE.Mesh(geoFacho, new THREE.MeshBasicMaterial({ color: [KLEIN_CLARO, ROSA, OURO, VERDE][k], transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))
    f.position.set(x, y, z)
    f.userData.fase = k * 1.7
    grupo.add(f)
    fachos.push(f)
  })
  const centroPista = new THREE.Vector3((pista.x0 + pista.x1) / 2, 0, (pista.z0 + pista.z1) / 2)
  const alvoFacho = new THREE.Vector3()
  const PRA_BAIXO = new THREE.Vector3(0, -1, 0)
  animados.push((t) =>
    fachos.forEach((f) => {
      const a = t * 0.7 + f.userData.fase
      alvoFacho.copy(centroPista).add(new THREE.Vector3(Math.cos(a) * 3, 0, Math.sin(a * 1.3) * 3)).sub(f.position).normalize()
      f.quaternion.setFromUnitVectors(PRA_BAIXO, alvoFacho)
    }),
  )
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const x = pista.x0 + 1.4 + i * 2.1 + (j % 2) * 0.9, z = pista.z0 + 1.5 + j * 2.3
      lugar("pista", x, z, olhando(x, z, (pista.x0 + pista.x1) / 2, pista.z0 - 2) + (Math.random() - 0.5) * 0.6, "passinho", { y: 0.06 })
    }
  // circles of people talking, glass in hand: the veranda, by the pool, by the dance floor, the street
  for (const [cx, cz, n, comodo] of [[19.5, 9.6, 3, "varanda"], [14.2, 14.6, 3, "varanda"], [-2.5, 28.5, 4, "piscina"], [8.5, 31, 3, "piscina"], [26.5, 24, 4, "pista"], [13.5, 26, 3, "pista"], [5, 18.2, 3, "piscina"], [6.5, -2.8, 3, "sala"]]) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + cx
      const x = cx + Math.cos(a) * 0.75, z = cz + Math.sin(a) * 0.75
      lugar(comodo, x, z, olhando(x, z, cx, cz), k % 3 === 2 ? "beber" : "conversar", { copo: true, roda: true })
    }
  }
  lugar("sala", 1.5, 7.2, Math.PI, "no_telefone")
  lugar("pista", 28.5, 31.5, -2.3, "no_telefone")

  // ---------- bunting indoors and on the veranda, string lights over the yard ----------
  const bandeiras = []
  function varal(pontos, cada = 0.32) {
    const curva = new THREE.CatmullRomCurve3(pontos.map((p) => new THREE.Vector3(...p)))
    const n = Math.floor(curva.getLength() / cada)
    for (let k = 0; k < n; k++) bandeiras.push({ p: curva.getPointAt((k + 0.5) / n), t: curva.getTangentAt((k + 0.5) / n), k })
    grupo.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curva.getPoints(n * 2)), new THREE.LineBasicMaterial({ color: NAVY })))
  }
  varal([[12.3, 2.6, 15.8], [16, 2.3, 13.5], [20, 2.35, 12.5], [23.7, 2.6, 9.5]])
  varal([[0.2, 2.6, 0.3], [6, 2.3, 4], [11.8, 2.6, 7.6]])
  varal([[12.2, 2.6, 7.7], [18, 2.35, 5.5], [23.8, 2.6, 7.7]])
  varal([[0.2, 2.6, 8.3], [6, 2.35, 12], [11.8, 2.6, 15.7]])
  const triangulo = new THREE.BufferGeometry()
  triangulo.setAttribute("position", new THREE.Float32BufferAttribute([-0.11, 0, 0, 0.11, 0, 0, 0, -0.22, 0], 3))
  triangulo.computeVertexNormals()
  const flamulas = new THREE.InstancedMesh(triangulo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), bandeiras.length)
  const qtmp = new THREE.Quaternion()
  bandeiras.forEach(({ p, t, k }, i) => {
    qtmp.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(t.x, 0, t.z).normalize())
    mtmp.compose(p, qtmp, new THREE.Vector3(1, 1, 1))
    flamulas.setMatrixAt(i, mtmp)
    flamulas.setColorAt(i, new THREE.Color([KLEIN, OURO, PAPEL, KLEIN_CLARO, VERMELHO][k % 5]))
  })
  grupo.add(flamulas)
  const fio = []
  for (let k = 0; k <= 40; k++) {
    const x = -4 + k * 0.85, z = 18.5 + Math.sin(k * 0.6) * 0.3
    fio.push(new THREE.Vector3(x, 3.1 - Math.abs(Math.sin(k * 0.39)) * 0.5, z))
  }
  const lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), fio.length)
  fio.forEach((p, k) => {
    mtmp.makeTranslation(p.x, p.y - 0.08, p.z)
    lamp.setMatrixAt(k, mtmp)
    lamp.setColorAt(k, new THREE.Color([OURO, ROSA, KLEIN_CLARO, VERDE][k % 4]))
  })
  grupo.add(lamp)
  grupo.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(fio), new THREE.LineBasicMaterial({ color: NAVY })))
  for (const [x0, z0, x1, z1] of [[-6, 33, 30, 34], [-6, 16, -5, 34], [29, 16, 30, 34]]) movel(x1 - x0, 1.1, z1 - z0, "#3f8f4a", (x0 + x1) / 2, (z0 + z1) / 2, { r: 0.3 })
  // a coconut tree or two by the pool
  for (const [x, z] of [[-3.5, 20], [12.5, 30.5]]) {
    L.add(cilindro(0.16, 4, 10, 0.12), "#8d5a3a", [x, 2, z], { rz: 0.08 })
    for (let k = 0; k < 6; k++) L.add(caixa(1.6, 0.05, 0.45, 0.02), "#3f8f4a", [x + Math.cos(k) * 0.7 + 0.16, 3.95, z + Math.sin(k) * 0.7], { ry: -k, rz: -0.35 })
    for (let k = 0; k < 3; k++) L.add(esfera(0.12, 10), "#6b4a2a", [x + 0.16 + Math.cos(k * 2) * 0.15, 3.75, z + Math.sin(k * 2) * 0.15], { linha: false })
    solido(x - 0.3, z - 0.3, x + 0.3, z + 0.3)
  }

  // ---------- the street side: the balloon arch over the door, the hedge, the mailbox, the Octane ----------
  for (let k = 0; k <= 22; k++) {
    const a = (k / 22) * Math.PI
    const x = 10.5 + Math.cos(a) * 1.25, y = Math.sin(a) * 2.5
    for (const [dz, dx, i] of [[-0.35, 0.05, 1], [-0.14, 0, 0]]) L.add(esfera(0.17, 10), [KLEIN, OURO, PAPEL, KLEIN_CLARO][(k + i) % 4], [x + dx, y + 0.1, dz])
  }
  for (const [x0, x1] of [[0.2, 8.8], [12.2, 23.8]]) movel(x1 - x0, 0.7, 0.5, "#3f8f4a", (x0 + x1) / 2, -0.55, { r: 0.22 })
  L.add(cilindro(0.04, 1.0, 8), NAVY, [9.3, 0.5, -1.4])
  L.add(caixa(0.32, 0.24, 0.45, 0.06), KLEIN, [9.3, 1.1, -1.4])
  solido(9.1, -1.6, 9.5, -1.2)
  if (octane) {
    const carro = octane.scene
    toonificar(carro, { Octane_Body: KLEIN, Paint: "#1b1f2c", Window: "#1b2a55" })
    const cx = new THREE.Box3().setFromObject(carro)
    const tam = cx.getSize(new THREE.Vector3())
    carro.scale.multiplyScalar(3.1 / Math.max(tam.x, tam.z))
    const pivo = new THREE.Group()
    pivo.add(carro)
    const c2 = new THREE.Box3().setFromObject(pivo)
    carro.position.x -= (c2.min.x + c2.max.x) / 2
    carro.position.z -= (c2.min.z + c2.max.z) / 2
    carro.position.y -= c2.min.y
    const t2 = c2.getSize(new THREE.Vector3())
    pivo.rotation.y = t2.x > t2.z ? 0 : Math.PI / 2
    pivo.position.set(4.2, 0, -7)
    grupo.add(pivo)
  }

  // the limits of the plot
  solido(LIMITES.x0 - 1, LIMITES.z0 - 1, LIMITES.x0, LIMITES.z1)
  solido(LIMITES.x1, LIMITES.z0 - 1, LIMITES.x1 + 1, LIMITES.z1)
  solido(LIMITES.x0, LIMITES.z1, LIMITES.x1, LIMITES.z1 + 1)
  solido(LIMITES.x0, LIMITES.z0 - 1, LIMITES.x1, LIMITES.z0)
  solido(-6, 0, 0, 16.0) // the side gardens beside the house: closed, so the yard is reached through the house
  solido(24, 0, 30, 16.0)

  L.fechar(grupo)
  const moveis = new Set([...hastes, ...fachos, ...discos, ...chamas, ...fumaca, ...boias, globo, bolaNaAgua, ...paredes])
  for (const o of grupo.children) {
    if (moveis.has(o)) continue
    o.matrixAutoUpdate = false
    o.updateMatrix()
  }

  return {
    grupo,
    paredes,
    colisores,
    agua,
    lugares,
    tv: { malha: tv, textura: tela },
    pingpong,
    pebolim,
    pizza,
    velas: chamas,
    mesa: { ...mesa, y: yMesa },
    animar(t) {
      for (const a of animados) a(t)
    },
  }
}

// a loaded model's materials made toon, keeping their pictures; `cores` by material name paints some
function toonificar(raiz, cores = {}) {
  raiz.traverse((o) => {
    if (!o.isMesh) return
    const trocar = (m) => toon(cores[m.name] ?? m.color ?? "#ffffff", { map: cores[m.name] ? null : (m.map ?? null) })
    o.material = Array.isArray(o.material) ? o.material.map(trocar) : trocar(o.material)
  })
}

// The copo americano: the Brazilian bar glass, its lower two thirds in facets
export function copoAmericano(escala = 1) {
  const pts = []
  const r = 0.036 * escala, h = 0.09 * escala
  pts.push(new THREE.Vector2(0, 0), new THREE.Vector2(r * 0.86, 0), new THREE.Vector2(r * 0.9, h * 0.62), new THREE.Vector2(r, h * 0.7), new THREE.Vector2(r * 1.02, h))
  const g = new THREE.LatheGeometry(pts, 12)
  g.translate(0, -h / 2, 0)
  return g
}
