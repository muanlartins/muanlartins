// The Oficina's room (oficina.html): a workshop in the channel's look (Klein walls with the lattice, a navy floor,
// warm wood and lamps), its stations, where each Claudinho goes for what its session is doing, and the benches, one
// per Claudinho, with its stool and its lamp. Everything from primitives, outlined in navy like the characters.
//
// Units: the characters are drawn at ESCALA (oficina.html), about 9.6 units tall.
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"

export const NAVY = "#001447"
const KLEIN = "#002fa7"
const CLARO = "#85a7ff"
const BRANCO = "#f4f5f7"
const MADEIRA = "#9a6a45"
const MADEIRA_ESCURA = "#6e4a31"
const METAL = "#3a4766"

// ---------- materials and pieces ----------
const DEGRAUS = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 235, 235, 235, 255, 255, 255, 255, 255]), 4, 1)
DEGRAUS.minFilter = DEGRAUS.magFilter = THREE.NearestFilter
DEGRAUS.needsUpdate = true
const mats = new Map()
export const toon = (c, extra) => {
  if (extra) return new THREE.MeshToonMaterial({ color: c, gradientMap: DEGRAUS, ...extra })
  if (!mats.has(c)) mats.set(c, new THREE.MeshToonMaterial({ color: c, gradientMap: DEGRAUS }))
  return mats.get(c)
}
const contorno = new THREE.MeshBasicMaterial({ color: NAVY, side: THREE.BackSide })
/** A piece of the set with the characters' navy outline (a hull pushed out along the normals). */
export function peca(pai, geo, cor, { p = [0, 0, 0], r = [0, 0, 0], linha = 0.07, sombra = true, mat } = {}) {
  const m = new THREE.Mesh(geo, mat ?? toon(cor))
  m.position.set(...p)
  m.rotation.set(...r)
  m.castShadow = sombra
  m.receiveShadow = true
  if (linha) {
    const casco = geo.clone()
    const pos = casco.attributes.position
    const nor = casco.attributes.normal
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + nor.getX(i) * linha, pos.getY(i) + nor.getY(i) * linha, pos.getZ(i) + nor.getZ(i) * linha)
    m.add(new THREE.Mesh(casco, contorno))
  }
  pai.add(m)
  return m
}
export const caixa = (w, h, d, r = 0.2) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
const cilindro = (r, h, n = 20) => new THREE.CylinderGeometry(r, r, h, n)
export function textura(w, h, desenhar) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  desenhar(c.getContext("2d"), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
/** A canvas that redraws (a screen): { tex, mat, desenhar(fn) }. */
function tela(w, h) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const g = c.getContext("2d")
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.MeshBasicMaterial({ map: tex })
  return { tex, mat, g, w, h, desenhar(fn) { fn(g, w, h); tex.needsUpdate = true } }
}
const brilho = (cor, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(k) })

function treliça(g, w, h, unidade, cor, fundo) {
  g.fillStyle = fundo
  g.fillRect(0, 0, w, h)
  g.strokeStyle = cor
  g.lineWidth = Math.max(1, unidade / 12)
  for (let x = -h; x < w + h; x += unidade) {
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x + h, h)
    g.moveTo(x + h, 0)
    g.lineTo(x, h)
    g.stroke()
  }
}

// ---------- the room ----------
export const PAREDE_Z = -34
export const LADO_X = 58
// the corridor every walk goes round (oficina/claudinho.js): the benches inside it, the stations outside
export const ANEL = { x0: -37, x1: 37, z0: -19, z1: 27 }

/**
 * The room, its stations and N benches. Returns { estacoes, bancadas, animar(t, dt, uso) }:
 * - estacoes[nome]: { lugares: [{ pos, giro, via }], clipe, sentado } (a place per Claudinho there at once)
 * - bancadas[i]: { pos (the plaque's front, for the label), lugar (standing behind it), banco (the stool's seat),
 *   via, faisca(), luz(on) }
 * - animar: the screens and machines, by how many are at each station (`uso`) and what just happened.
 */
export function montarSala(cena, n) {
  // floor: navy concrete tiles, a Klein strip round the benches' area
  const piso = textura(1024, 1024, (g, w, h) => {
    g.fillStyle = "#0b1638"
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        g.fillStyle = ["#0d1a40", "#0a1535", "#0e1c45", "#0b173b"][(i * 5 + j * 3) % 4]
        g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124)
      }
  })
  piso.wrapS = piso.wrapT = THREE.RepeatWrapping
  piso.repeat.set(8, 8)
  peca(cena, new THREE.PlaneGeometry(200, 160), null, { r: [-Math.PI / 2, 0, 0], linha: 0, sombra: false, mat: toon("#ffffff", { map: piso }) })
  // the yellow-and-navy safety line of a workshop, round the corridor
  const faixa = textura(256, 32, (g, w, h) => {
    g.fillStyle = "#ffd23f"
    g.fillRect(0, 0, w, h)
    g.fillStyle = NAVY
    for (let x = -h; x < w; x += 32) {
      g.beginPath()
      g.moveTo(x, h)
      g.lineTo(x + 16, 0)
      g.lineTo(x + 32, 0)
      g.lineTo(x + 16, h)
      g.fill()
    }
  })
  faixa.wrapS = THREE.RepeatWrapping
  for (const [x0, z0, x1, z1] of [[ANEL.x0 - 4, ANEL.z0 - 4, ANEL.x1 + 4, ANEL.z0 - 4], [ANEL.x0 - 4, ANEL.z1 + 4, ANEL.x1 + 4, ANEL.z1 + 4], [ANEL.x0 - 4, ANEL.z0 - 4, ANEL.x0 - 4, ANEL.z1 + 4], [ANEL.x1 + 4, ANEL.z0 - 4, ANEL.x1 + 4, ANEL.z1 + 4]]) {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const t = faixa.clone()
    t.repeat.set(len / 6, 1)
    t.needsUpdate = true
    const m = peca(cena, new THREE.PlaneGeometry(len, 0.9), null, { p: [(x0 + x1) / 2, 0.03, (z0 + z1) / 2], r: [-Math.PI / 2, 0, x0 === x1 ? Math.PI / 2 : 0], linha: 0, sombra: false, mat: toon("#ffffff", { map: t }) })
    m.receiveShadow = true
  }

  // walls: Klein with the lattice, a navy skirting, the mark's two streaks running along the top
  const parede = textura(1024, 512, (g, w, h) => treliça(g, w, h, 48, "rgba(133,167,255,0.22)", KLEIN))
  parede.wrapS = parede.wrapT = THREE.RepeatWrapping
  parede.repeat.set(4, 1)
  peca(cena, new THREE.PlaneGeometry(2 * LADO_X + 20, 60), null, { p: [0, 30, PAREDE_Z], linha: 0, sombra: false, mat: toon("#ffffff", { map: parede }) })
  for (const s of [-1, 1]) {
    const lat = parede.clone()
    lat.repeat.set(2, 1)
    lat.needsUpdate = true
    peca(cena, new THREE.PlaneGeometry(90, 60), null, { p: [s * LADO_X, 30, 10], r: [0, -s * Math.PI / 2, 0], linha: 0, sombra: false, mat: toon("#ffffff", { map: lat }) })
  }
  peca(cena, new THREE.BoxGeometry(2 * LADO_X + 20, 2.4, 0.6), NAVY, { p: [0, 1.2, PAREDE_Z + 0.3], linha: 0 })
  peca(cena, new THREE.BoxGeometry(2 * LADO_X + 20, 0.5, 0.4), BRANCO, { p: [0, 44, PAREDE_Z + 0.4], linha: 0, mat: brilho(BRANCO, 0.9) })
  peca(cena, new THREE.BoxGeometry(2 * LADO_X + 20, 0.5, 0.4), CLARO, { p: [0, 42.8, PAREDE_Z + 0.4], linha: 0, mat: brilho(CLARO) })

  const estacoes = {}
  const uso = {}
  const anim = []
  /** A station: its places (where a Claudinho stands, facing `giro`), each with its way out to the corridor. */
  function estacao(nome, { clipe, sentado = false, lugares }) {
    estacoes[nome] = { nome, clipe, sentado, lugares }
    uso[nome] = 0
  }
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z)

  // ---- the big screen on the back wall: the showcase (Fase 2 puts the approved previews here) and the browser ----
  const telao = tela(1280, 720)
  const tg = new THREE.Group()
  tg.position.set(0, 21, PAREDE_Z + 0.8)
  cena.add(tg)
  peca(tg, caixa(40, 23.5, 1.2, 0.4), NAVY, { linha: 0.12 })
  const telaM = new THREE.Mesh(new THREE.PlaneGeometry(37.6, 21.15), telao.mat)
  telaM.position.z = 0.65
  tg.add(telaM)
  estacao("telao", { clipe: "analise_tatica", lugares: [-9, 0, 9].map((x) => ({ pos: v3(x, 0, -24), giro: Math.PI, via: [v3(x, 0, ANEL.z0)] })) })
  let paginaY = 0
  function desenharTelao(t, ativo) {
    telao.desenhar((g, w, h) => {
      if (!ativo) {
        treliça(g, w, h, 48, "rgba(133,167,255,0.22)", KLEIN)
        g.fillStyle = BRANCO
        g.font = "700 120px 'Space Grotesk', sans-serif"
        g.textAlign = "center"
        g.textBaseline = "middle"
        g.fillText("OFICINA", w / 2, h / 2 - 20)
        g.fillStyle = CLARO
        g.font = "500 40px 'Space Grotesk', sans-serif"
        g.fillText("muanlartins", w / 2, h / 2 + 70)
        return
      }
      // a browser drawn in blocks: never a real page
      g.fillStyle = "#e9ecf3"
      g.fillRect(0, 0, w, h)
      g.fillStyle = "#c9d0e0"
      g.fillRect(0, 0, w, 56)
      for (let i = 0; i < 3; i++) {
        g.fillStyle = ["#ff6b6b", "#ffd23f", "#7bd389"][i]
        g.beginPath()
        g.arc(30 + i * 30, 28, 9, 0, 7)
        g.fill()
      }
      g.fillStyle = "#ffffff"
      g.fillRect(130, 14, w - 260, 28)
      paginaY = (paginaY + 2.2) % 900
      for (let k = 0; k < 12; k++) {
        const y = 90 + k * 110 - paginaY
        if (y < 56 || y > h) continue
        g.fillStyle = k % 4 === 0 ? KLEIN : "#c3cbe0"
        g.fillRect(80, y, k % 4 === 0 ? w - 160 : 420 + ((k * 137) % 380), k % 4 === 0 ? 70 : 18)
        if (k % 4) {
          g.fillStyle = "#d8deec"
          g.fillRect(80, y + 30, 300 + ((k * 211) % 500), 14)
        }
      }
      // the pointer
      g.fillStyle = NAVY
      const px = w / 2 + Math.sin(t * 0.9) * 300
      const py = h / 2 + Math.cos(t * 0.7) * 160
      g.beginPath()
      g.moveTo(px, py)
      g.lineTo(px + 22, py + 26)
      g.lineTo(px + 8, py + 26)
      g.lineTo(px, py + 38)
      g.fill()
    })
  }
  desenharTelao(0, false)

  // ---- the bookshelf (reading), back wall left ----
  const eg = new THREE.Group()
  eg.position.set(-42, 0, PAREDE_Z + 3)
  cena.add(eg)
  peca(eg, caixa(24, 26, 0.8, 0.1), MADEIRA_ESCURA, { p: [0, 13, -2.2], linha: 0.08 })
  for (const x of [-11.6, 11.6]) peca(eg, caixa(1, 26, 5, 0.15), MADEIRA_ESCURA, { p: [x, 13, 0], linha: 0.08 })
  peca(eg, caixa(24, 1, 5, 0.15), MADEIRA_ESCURA, { p: [0, 25.6, 0], linha: 0.08 })
  const livros = []
  const CORES_LIVROS = [KLEIN, "#d97757", BRANCO, CLARO, "#ffd166", "#7bd389", NAVY, "#f28fb1"]
  for (let prat = 0; prat < 4; prat++) {
    peca(eg, new THREE.BoxGeometry(22, 0.5, 4.6), MADEIRA, { p: [0, 2 + prat * 6, 0.3], linha: 0 })
    let x = -10.4
    let k = prat * 7
    while (x < 10) {
      const lw = 0.9 + ((k * 7) % 5) * 0.25
      const lh = 3.6 + ((k * 3) % 4) * 0.45
      if (x + lw > 10.4) break
      const l = peca(eg, caixa(lw, lh, 3.4, 0.08), CORES_LIVROS[k % CORES_LIVROS.length], { p: [x + lw / 2, 2.25 + prat * 6 + lh / 2, 0.6], linha: 0.05 })
      l.userData.base = l.position.clone()
      livros.push(l)
      x += lw + 0.08
      k++
    }
  }
  estacao("estante", { clipe: "mensagem_holografica", lugares: [-42, -49, -35].map((x) => ({ pos: v3(x, 0, -23.5), giro: Math.PI, via: [v3(Math.max(x, ANEL.x0), 0, ANEL.z0)] })) })

  // ---- the shipping (git push, publishing), back wall right: a conveyor into a hatch with a lamp ----
  const xg = new THREE.Group()
  xg.position.set(42, 0, PAREDE_Z + 3)
  cena.add(xg)
  peca(xg, caixa(14, 16, 4, 0.3), METAL, { p: [4, 8, -0.5], linha: 0.1 })
  peca(xg, new THREE.PlaneGeometry(9, 9), null, { p: [4, 8, 1.6], linha: 0, sombra: false, mat: brilho("#050a1c") })
  const lampadaX = peca(xg, new THREE.SphereGeometry(0.9, 16, 12), null, { p: [4, 14.4, 1.7], linha: 0.06, mat: brilho("#4a3410") })
  peca(xg, caixa(16, 1, 4.5, 0.2), "#2a3350", { p: [-6, 4, 3.5], linha: 0.08 })
  for (const x of [-13, -6, 1]) peca(xg, cilindro(0.4, 4, 10), METAL, { p: [x, 2, 3.5], linha: 0.05 })
  const pacotes = []
  for (let i = 0; i < 3; i++) {
    const c = peca(xg, caixa(2.4, 2, 2.4, 0.15), "#c8935b", { p: [-12 + i * 5, 5.5, 3.5], linha: 0.06 })
    peca(c, new THREE.BoxGeometry(2.45, 0.35, 0.5), "#e7d3a8", { p: [0, 0.5, 0], linha: 0 })
    pacotes.push(c)
  }
  estacao("expedicao", { clipe: "foguete_de_festa", lugares: [36, 43, 50].map((x) => ({ pos: v3(x, 0, -23.5), giro: Math.PI, via: [v3(Math.min(x, ANEL.x1), 0, ANEL.z0)] })) })

  // ---- the editing island (video, audio, captions), left: a desk with three monitors and stools ----
  const ig = new THREE.Group()
  ig.position.set(-52, 0, 4)
  ig.rotation.y = Math.PI / 2
  cena.add(ig)
  peca(ig, caixa(22, 0.8, 7, 0.2), MADEIRA, { p: [0, 4.6, 0], linha: 0.08 })
  for (const x of [-10, 10]) peca(ig, caixa(0.8, 4.6, 6, 0.1), MADEIRA_ESCURA, { p: [x, 2.3, 0], linha: 0.06 })
  const monitores = []
  for (const [x, ry] of [[-7, 0.25], [0, 0], [7, -0.25]]) {
    const mg = new THREE.Group()
    mg.position.set(x, 9.2, -1.6)
    mg.rotation.y = ry
    ig.add(mg)
    peca(mg, caixa(6.6, 4.2, 0.5, 0.15), NAVY, { linha: 0.06 })
    peca(mg, cilindro(0.3, 3.4, 8), METAL, { p: [0, -3.4, -0.2], linha: 0 })
    const tt = tela(256, 160)
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.6), tt.mat)
    m.position.z = 0.27
    mg.add(m)
    monitores.push(tt)
  }
  const bancosIlha = [-7, 0, 7].map((x) => {
    const b = new THREE.Group()
    b.position.set(x, 0, 5.6)
    ig.add(b)
    peca(b, cilindro(1.3, 0.5, 16), "#c96442", { p: [0, 3.2, 0], linha: 0.06 })
    peca(b, cilindro(0.25, 3, 8), METAL, { p: [0, 1.5, 0], linha: 0 })
    return b
  })
  estacao("ilha", {
    clipe: "sentado_falando",
    sentado: true,
    lugares: bancosIlha.map((b) => {
      const p = b.getWorldPosition(new THREE.Vector3())
      // seated on the stool facing the screens (the island's -z is the room's -x)
      return { pos: v3(p.x, 3.45, p.z), giro: -Math.PI / 2, via: [v3(ANEL.x0, 0, p.z)], chegada: v3(p.x + 3.2, 0, p.z) }
    }),
  })

  // ---- the test machine (tests, builds, commands), right: a cabinet with lamps, dials and a gear ----
  const mg = new THREE.Group()
  mg.position.set(53, 0, -6)
  mg.rotation.y = -Math.PI / 2
  cena.add(mg)
  peca(mg, caixa(16, 15, 6, 0.4), "#28345a", { p: [0, 7.5, 0], linha: 0.1 })
  peca(mg, caixa(14, 5, 0.6, 0.2), "#1a2340", { p: [0, 10.5, 3.1], linha: 0.05 })
  const lampadas = []
  for (let i = 0; i < 6; i++) lampadas.push(peca(mg, new THREE.SphereGeometry(0.6, 12, 10), null, { p: [-5 + i * 2, 10.5, 3.5], linha: 0.04, mat: brilho("#203018") }))
  const engrenagem = peca(mg, new THREE.CylinderGeometry(2.4, 2.4, 0.8, 12), METAL, { p: [-3.5, 4.5, 3.3], r: [Math.PI / 2, 0, 0], linha: 0.06 })
  for (let i = 0; i < 12; i += 2) peca(engrenagem, new THREE.BoxGeometry(0.9, 0.8, 0.9), METAL, { p: [Math.cos((i / 12) * Math.PI * 2) * 2.6, 0, Math.sin((i / 12) * Math.PI * 2) * 2.6], linha: 0 })
  const alavanca = peca(mg, cilindro(0.25, 3.4, 8), BRANCO, { p: [4.5, 4.5, 3.4], r: [0.5, 0, 0], linha: 0.04 })
  peca(alavanca, new THREE.SphereGeometry(0.6, 12, 10), "#ff6b6b", { p: [0, 1.8, 0], linha: 0.04 })
  const fumaca = []
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), new THREE.MeshBasicMaterial({ color: "#c9cfdd", transparent: true, opacity: 0 }))
    s.position.set(0, 16, 0)
    mg.add(s)
    fumaca.push(s)
  }
  estacao("maquina", { clipe: "impacto_flor", lugares: [-6, -14, 2].map((z) => ({ pos: v3(46.5, 0, z), giro: Math.PI / 2, via: [v3(ANEL.x1, 0, z)] })) })

  // ---- the sculpting stand (3D, Blender), right front: a turntable with a shape being worked ----
  const pg = new THREE.Group()
  pg.position.set(47, 0, 18)
  cena.add(pg)
  peca(pg, cilindro(2.2, 5.4, 20), BRANCO, { p: [0, 2.7, 0], linha: 0.08 })
  const prato = peca(pg, cilindro(2.6, 0.5, 24), METAL, { p: [0, 5.65, 0], linha: 0.05 })
  const escultura = peca(prato, new THREE.IcosahedronGeometry(1.7, 1), "#d97757", { p: [0, 2.1, 0], linha: 0.07 })
  estacao("prancheta", { clipe: "ajuste_de_precisao", lugares: [[41, 18], [47, 24.5], [47, 11.5]].map(([x, z]) => ({ pos: v3(x, 0, z), giro: 0, olhar: v3(47, 0, 18), via: [v3(ANEL.x1, 0, z)] })) })

  // ---- the benches: one per Claudinho, one row up to 3, two rows up to 6 ----
  const bancadas = []
  const filas = n <= 3 ? [[n, 1]] : [[Math.ceil(n / 2), -7], [n - Math.ceil(n / 2), 13]]
  let i = 0
  for (const [quantos, z] of filas) {
    for (let k = 0; k < quantos; k++, i++) {
      const x = (k - (quantos - 1) / 2) * 23.5
      bancadas.push(bancada(cena, i, x, z, z === 13))
    }
  }

  const faiscas = []
  function bancada(pai, i, x, z, frente) {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    pai.add(g)
    peca(g, caixa(17, 1, 7, 0.25), MADEIRA, { p: [0, 4.2, 0], linha: 0.09 })
    for (const sx of [-7.6, 7.6]) for (const sz of [-2.7, 2.7]) peca(g, caixa(0.8, 4, 0.8, 0.1), MADEIRA_ESCURA, { p: [sx, 2, sz], linha: 0.05 })
    peca(g, caixa(15.4, 0.5, 5.6, 0.1), MADEIRA_ESCURA, { p: [0, 1.2, 0], linha: 0.05 })
    // a vice and a few tools on top
    peca(g, caixa(2, 1.4, 1.6, 0.15), METAL, { p: [-5.6, 5.4, 1.4], linha: 0.05 })
    peca(g, cilindro(0.25, 3, 8), "#ffd166", { p: [3, 4.9, 2], r: [0, 0, Math.PI / 2], linha: 0.03 })
    peca(g, caixa(2.6, 0.6, 2, 0.1), "#c96442", { p: [5.2, 5, -1.6], linha: 0.04 })
    // the plaque on the front
    const placa = peca(g, caixa(12, 2.4, 0.4, 0.1), NAVY, { p: [0, 2.6, 3.75], linha: 0.05 })
    // the stool behind, to rest
    const banco = new THREE.Group()
    banco.position.set(-6.5, 0, -5.8)
    g.add(banco)
    peca(banco, cilindro(1.3, 0.5, 16), "#c96442", { p: [0, 3.2, 0], linha: 0.06 })
    peca(banco, cilindro(0.25, 3, 8), METAL, { p: [0, 1.5, 0], linha: 0 })
    // its desk lamp, lit while its Claudinho is there
    const lg = new THREE.Group()
    lg.position.set(6.6, 4.7, -2.2)
    g.add(lg)
    peca(lg, cilindro(1.1, 0.4, 16), NAVY, { p: [0, 0.2, 0], linha: 0.04 })
    peca(lg, cilindro(0.18, 5, 8), METAL, { p: [0, 2.6, 0], r: [0, 0, 0.25], linha: 0.03 })
    peca(lg, cilindro(0.18, 4, 8), METAL, { p: [-1.5, 5.6, 0], r: [0, 0, 1.15], linha: 0.03 })
    const cupula = peca(lg, new THREE.ConeGeometry(1.4, 1.8, 18, 1, true), "#2a3350", { p: [-3.4, 5.4, 0], r: [0, 0, 0.5], linha: 0.05 })
    cupula.material = toon("#2a3350", { side: THREE.DoubleSide })
    const bulbo = peca(lg, new THREE.SphereGeometry(0.55, 12, 10), null, { p: [-3.2, 5.0, 0], linha: 0, sombra: false, mat: brilho("#3a2a10") })
    const luz = new THREE.PointLight("#ffd6a0", 0, 26, 1.6)
    luz.position.set(-3.5, 4, 0)
    lg.add(luz)
    const mundo = (p) => g.localToWorld(p.clone())
    const viaZ = frente ? 4 : ANEL.z0 // the front row walks out along the aisle between the rows
    const atras = mundo(v3(0, 0, -5))
    return {
      i,
      grupo: g,
      cor: null,
      placa: mundo(v3(0, 0, 5.2)),
      topo: mundo(v3(0, 12, 0)),
      lugar: { pos: atras, giro: 0, via: frente ? [v3(atras.x, 0, viaZ), v3(atras.x < 0 ? ANEL.x0 : ANEL.x1, 0, viaZ)] : [v3(atras.x, 0, ANEL.z0)] },
      chamar: { pos: mundo(v3(9.8, 0, -1)), giro: 0.35, via: frente ? [v3(atras.x + 9.8, 0, viaZ), v3(atras.x < 0 ? ANEL.x0 : ANEL.x1, 0, viaZ)] : [v3(atras.x + 9.8, 0, ANEL.z0)] },
      banco: { pos: mundo(v3(-6.5, 3.45, -5.8)), giro: 0, chegada: mundo(v3(-6.5, 0, -8.6)), via: frente ? [v3(atras.x - 6.5, 0, viaZ), v3(atras.x < 0 ? ANEL.x0 : ANEL.x1, 0, viaZ)] : [v3(atras.x - 6.5, 0, ANEL.z0)] },
      ajudantes: [-1, 1].map((s) => ({ pos: mundo(v3(s * 5.5, 0, -4.4)), giro: 0, via: frente ? [v3(atras.x + s * 5.5, 0, viaZ)] : [v3(atras.x + s * 5.5, 0, ANEL.z0)] })),
      luz(on, cor) {
        luz.intensity = on ? 40 : 0
        bulbo.material = brilho(on ? "#ffe2a8" : "#3a2a10", on ? 1.4 : 1)
        if (cor) placa.material = toon(on ? cor : "#2a3350")
      },
      faisca() {
        const pos = mundo(v3(-1 + Math.random() * 2, 5.2, 0.5))
        for (let k = 0; k < 7; k++) {
          const f = faiscas.find((x) => !x.visible) ?? novaFaisca()
          f.visible = true
          f.position.copy(pos)
          f.userData.v = new THREE.Vector3((Math.random() - 0.5) * 9, 6 + Math.random() * 6, (Math.random() - 0.3) * 7)
          f.userData.vida = 0.6 + Math.random() * 0.3
        }
      },
    }
  }
  function novaFaisca() {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), brilho("#ffd166", 1.6))
    f.visible = false
    cena.add(f)
    faiscas.push(f)
    return f
  }

  // ---- animation of the stations, by who's there ----
  let falhaAte = -1
  let enviando = -1
  const tmp = new THREE.Vector3()
  return {
    estacoes,
    bancadas,
    /** The machine smokes: a test failed. */
    falhou(t) {
      falhaAte = t + 2.5
      fumaca.forEach((s, k) => {
        s.position.set((Math.random() - 0.5) * 4, 15, (Math.random() - 0.5) * 2)
        s.userData.desde = t + k * 0.18
      })
    },
    /** A package goes through the hatch: something was published. */
    enviou(t) {
      enviando = t
    },
    animar(t, dt, uso) {
      // the showcase screen: the browser while someone's there (~15 fps of redraws)
      if (Math.floor(t * 15) !== Math.floor((t - dt) * 15)) desenharTelao(t, uso.telao > 0)
      // the bookshelf: a book slides out and back while someone reads
      livros.forEach((l, k) => {
        const alvo = uso.estante > 0 && (k * 7 + Math.floor(t * 0.8)) % 11 === 0 ? 1.4 : 0
        l.position.z += (l.userData.base.z + alvo - l.position.z) * Math.min(1, dt * 6)
      })
      // the editing island's monitors: a timeline and a waveform moving while someone edits
      if (Math.floor(t * 12) !== Math.floor((t - dt) * 12))
        monitores.forEach((m, k) =>
          m.desenhar((g, w, h) => {
            const on = uso.ilha > k
            g.fillStyle = on ? "#0a1535" : "#050a1c"
            g.fillRect(0, 0, w, h)
            if (!on) return
            for (let f = 0; f < 4; f++) {
              g.fillStyle = [KLEIN, "#d97757", CLARO, "#7bd389"][f]
              for (let x = 0; x < w; x += 34) g.fillRect(x - ((t * 40) % 34), 18 + f * 22, 28 - ((x * 7 + f * 13) % 12), 14)
            }
            g.strokeStyle = BRANCO
            g.beginPath()
            for (let x = 0; x < w; x += 3) g.lineTo(x, 130 + Math.sin(x * 0.11 + t * 9) * Math.sin(x * 0.023 + t * 2) * 18)
            g.stroke()
            g.fillStyle = "#ff6b6b"
            g.fillRect((t * 30) % w, 10, 2, h - 20)
          }),
        )
      // the machine: lamps chase, the gear turns, the lever goes; red and smoke after a failure
      const maq = uso.maquina > 0
      lampadas.forEach((l, k) => {
        const falhando = t < falhaAte
        const on = falhando ? Math.floor(t * 6) % 2 === 0 : maq && (Math.floor(t * 8) + k) % 6 < 2
        l.material = brilho(falhando ? (on ? "#ff4d4d" : "#401010") : on ? "#9cff7a" : "#203018", on ? 1.6 : 1)
      })
      if (maq) engrenagem.rotation.y += dt * 2.4
      alavanca.rotation.x = 0.5 + (maq ? Math.sin(t * 3) * 0.3 : 0)
      fumaca.forEach((s) => {
        const a = t - (s.userData.desde ?? -99)
        s.material.opacity = a > 0 && a < 2.4 ? 0.7 * (1 - a / 2.4) : 0
        if (a > 0 && a < 2.4) {
          s.position.y = 15 + a * 4
          s.scale.setScalar(1 + a)
        }
      })
      // the sculpture turns and changes while someone sculpts
      if (uso.prancheta > 0) {
        prato.rotation.y += dt * 0.9
        const pos = escultura.geometry.attributes.position
        for (let k = 0; k < pos.count; k++) {
          tmp.fromBufferAttribute(pos, k).normalize()
          const r = 1.7 * (1 + 0.18 * Math.sin(tmp.x * 3 + t * 0.7) * Math.cos(tmp.y * 4 - t * 0.5))
          pos.setXYZ(k, tmp.x * r, tmp.y * r, tmp.z * r)
        }
        pos.needsUpdate = true
        escultura.geometry.computeVertexNormals()
      }
      // the conveyor: packages roll into the hatch when something ships
      const a = t - enviando
      const rolando = uso.expedicao > 0 || (a >= 0 && a < 3)
      if (rolando) pacotes.forEach((p) => (p.position.x = p.position.x + dt * 4 > 3 ? -12 : p.position.x + dt * 4))
      lampadaX.material = brilho(a >= 0 && a < 3 && Math.floor(t * 6) % 2 ? "#ffd23f" : "#4a3410", 1.5)
      // the benches' sparks
      for (const f of faiscas) {
        if (!f.visible) continue
        f.userData.vida -= dt
        if (f.userData.vida <= 0) {
          f.visible = false
          continue
        }
        f.userData.v.y -= 30 * dt
        f.position.addScaledVector(f.userData.v, dt)
        if (f.position.y < 4.8) f.userData.v.y = Math.abs(f.userData.v.y) * 0.3
      }
    },
  }
}
