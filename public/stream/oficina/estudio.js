// The Oficina's studio (oficina.html), in front of the workshop: a podcast desk where Luan (cut out of the camera,
// over the page on the left) and the host Claudinho, the one he talks to, sit and talk, behind them a glass wall
// onto the workshop where the benches' Claudinhos work (oficina/sala.js). Luan, 2026-12-14: "um estilo podcast
// comigo e o claudinho-mestre discutindo, e visualmente todos os outros claudes, e seus sub-agentes mini
// claudinhos, lá trabalhando na oficina".
//
// The host's messages to a bench fly through the glass as paper planes, and the answers fly back.
import * as THREE from "three"
import { peca, caixa, toon, textura, NAVY, LADO_X } from "./sala.js"

const KLEIN = "#002fa7"
const CLARO = "#85a7ff"
const BRANCO = "#f4f5f7"
const MADEIRA = "#9a6a45"
const METAL = "#3a4766"

// the glass between the studio and the workshop, and the studio's depth
export const VIDRO_Z = 38
const FUNDO_Z = 150
const v3 = (x, y, z) => new THREE.Vector3(x, y, z)

/**
 * The studio. Returns { mestre: the host's seat ({ pos, giro, olhar }), luan: where Luan is in the room (his head),
 * aviao(de, para, cor) a paper plane between two points, noAr(on) the ON AIR sign, animar(t, dt) }.
 */
export function montarEstudio(cena) {
  const g = new THREE.Group()
  cena.add(g)

  // floor: dark wood planks, a round Klein rug under the desk
  const tabuas = textura(512, 512, (c, w) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ["#2a1d17", "#2f2119", "#261a14", "#2c1f18"][i % 4]
      c.fillRect(0, i * 64, w, 62)
      c.fillStyle = "#1c130e"
      c.fillRect(((i * 197) % w) - 2, i * 64, 3, 62)
    }
  })
  tabuas.wrapS = tabuas.wrapT = THREE.RepeatWrapping
  tabuas.repeat.set(6, 4)
  peca(g, new THREE.PlaneGeometry(2 * LADO_X + 40, FUNDO_Z - VIDRO_Z), null, { p: [0, 0.04, (VIDRO_Z + FUNDO_Z) / 2], r: [-Math.PI / 2, 0, 0], linha: 0, sombra: false, mat: toon("#ffffff", { map: tabuas }) })
  const tapete = peca(g, new THREE.CircleGeometry(30, 64), KLEIN, { p: [2, 0.08, 78], r: [-Math.PI / 2, 0, 0], linha: 0, sombra: false })
  tapete.receiveShadow = true
  peca(g, new THREE.RingGeometry(28.6, 29.4, 64), CLARO, { p: [2, 0.1, 78], r: [-Math.PI / 2, 0, 0], linha: 0, sombra: false })

  // the glass wall: a low navy wall, the panes between Klein posts, a header with the mark's two streaks
  peca(g, new THREE.BoxGeometry(2 * LADO_X + 4, 5, 1.4), NAVY, { p: [0, 2.5, VIDRO_Z], linha: 0 })
  peca(g, new THREE.BoxGeometry(2 * LADO_X + 4, 0.6, 2.2), MADEIRA, { p: [0, 5.2, VIDRO_Z], linha: 0.08 })
  const vidro = new THREE.MeshPhysicalMaterial({ color: "#bcd0ff", transparent: true, opacity: 0.09, roughness: 0.05, metalness: 0, depthWrite: false })
  const pano = new THREE.Mesh(new THREE.PlaneGeometry(2 * LADO_X, 31), vidro)
  pano.position.set(0, 21, VIDRO_Z)
  pano.renderOrder = 2
  g.add(pano)
  // a few streaks of reflection on the glass, so it reads as glass
  const reflexo = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.07, depthWrite: false })
  for (const [x, w] of [[-30, 3], [-26, 1.2], [18, 2.4], [22.5, 0.9], [44, 2]]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, 40), reflexo)
    r.position.set(x, 21, VIDRO_Z + 0.1)
    r.rotation.z = 0.5
    r.renderOrder = 3
    g.add(r)
  }
  for (const x of [-57, -38, -19, 0, 19, 38, 57]) peca(g, caixa(1.2, 31, 1.6, 0.2), KLEIN, { p: [x, 21, VIDRO_Z], linha: 0.08 })
  peca(g, new THREE.BoxGeometry(2 * LADO_X + 4, 30, 1.6), NAVY, { p: [0, 51.5, VIDRO_Z], linha: 0 })
  peca(g, new THREE.BoxGeometry(2 * LADO_X + 4, 0.5, 0.4), BRANCO, { p: [0, 37.4, VIDRO_Z + 1], linha: 0, mat: new THREE.MeshBasicMaterial({ color: BRANCO }) })
  peca(g, new THREE.BoxGeometry(2 * LADO_X + 4, 0.5, 0.4), CLARO, { p: [0, 36.4, VIDRO_Z + 1], linha: 0, mat: new THREE.MeshBasicMaterial({ color: CLARO }) })

  // ON AIR: a box sign on the header, lit while the host or Luan talks
  const placa = textura(512, 128, (c, w, h) => {
    c.fillStyle = "#200a0a"
    c.fillRect(0, 0, w, h)
    c.fillStyle = "#ff5a4a"
    c.font = "700 84px 'Space Grotesk', sans-serif"
    c.textAlign = "center"
    c.textBaseline = "middle"
    c.fillText("NO AR", w / 2, h / 2 + 4)
  })
  const placaMat = new THREE.MeshBasicMaterial({ map: placa, color: "#555555" })
  peca(g, caixa(13, 4, 1.6, 0.4), NAVY, { p: [-8, 33, VIDRO_Z + 1.6], linha: 0.1 })
  const placaM = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.2), placaMat)
  placaM.position.set(-8, 33, VIDRO_Z + 2.45)
  g.add(placaM)
  const placaLuz = new THREE.PointLight("#ff5a4a", 0, 30, 1.8)
  placaLuz.position.set(-8, 31, VIDRO_Z + 6)
  g.add(placaLuz)

  // the desk: a long slab of wood on navy legs, running in from Luan's side to the host's
  // (from the laptop's side to the host's since 2026-12-15: Luan's own end, below, took the left)
  const MESA = { x: 12, z: 78, y: 6.6, w: 34, d: 8 }
  peca(g, caixa(MESA.w, 0.9, MESA.d, 0.35), MADEIRA, { p: [MESA.x, MESA.y, MESA.z], linha: 0.12 })
  peca(g, caixa(MESA.w - 2, 6.4, 1, 0.2), NAVY, { p: [MESA.x, MESA.y - 3.6, MESA.z + MESA.d / 2 - 1.2], linha: 0.08 })
  peca(g, new THREE.BoxGeometry(MESA.w - 2.4, 0.3, 0.2), CLARO, { p: [MESA.x, MESA.y - 1.4, MESA.z + MESA.d / 2 - 0.6], linha: 0, mat: new THREE.MeshBasicMaterial({ color: CLARO }) })
  for (const s of [-1, 1]) peca(g, caixa(1.2, MESA.y, MESA.d - 2, 0.2), NAVY, { p: [MESA.x + s * (MESA.w / 2 - 2), MESA.y / 2, MESA.z], linha: 0.08 })

  // the host's place: a chair on the desk's right, turned towards Luan and the camera
  const MESTRE = { x: 15, z: 72 }
  const ESCALA_MESTRE = 34
  const assento = 5.6 // the seat's height for the host's scale (the benches' stools are 3.45 at 21)
  const olharMestre = v3(-12, 10, 122) // between Luan and the camera
  const cadeira = new THREE.Group()
  cadeira.position.set(MESTRE.x, 0, MESTRE.z)
  cadeira.rotation.y = Math.atan2(olharMestre.x - MESTRE.x, olharMestre.z - MESTRE.z)
  g.add(cadeira)
  peca(cadeira, caixa(7.5, 1.2, 7, 0.5), "#d97757", { p: [0, assento - 0.6, 0], linha: 0.1 })
  peca(cadeira, caixa(7.5, 9, 1.2, 0.5), "#d97757", { p: [0, assento + 4, -3.6], r: [-0.12, 0, 0], linha: 0.1 })
  peca(cadeira, new THREE.CylinderGeometry(0.5, 0.5, assento - 1.2, 12), METAL, { p: [0, (assento - 1.2) / 2, 0], linha: 0.06 })
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2
    peca(cadeira, caixa(3.6, 0.4, 0.6, 0.15), METAL, { p: [Math.cos(a) * 1.8, 0.3, Math.sin(a) * 1.8], r: [0, -a, 0], linha: 0.05 })
  }
  const mestre = { pos: v3(MESTRE.x, assento, MESTRE.z), giro: Math.atan2(olharMestre.x - MESTRE.x, olharMestre.z - MESTRE.z), escala: ESCALA_MESTRE }

  // on the desk: the host's mic on a boom, a mug, a laptop with the Klein glow; Luan's mic on his side
  function microfone(x, z, giro, pai = g) {
    const m = new THREE.Group()
    m.position.set(x, MESA.y + 0.45, z)
    m.rotation.y = giro
    pai.add(m)
    peca(m, new THREE.CylinderGeometry(1.1, 1.3, 0.5, 20), NAVY, { p: [0, 0.25, 0], linha: 0.06 })
    peca(m, new THREE.CylinderGeometry(0.18, 0.18, 7, 8), METAL, { p: [0, 3.6, 0], linha: 0.04 })
    peca(m, new THREE.CylinderGeometry(0.16, 0.16, 5, 8), METAL, { p: [0, 7, 2.4], r: [Math.PI / 2 - 0.35, 0, 0], linha: 0.04 })
    peca(m, caixa(1.5, 3.2, 1.5, 0.7), "#1f2430", { p: [0, 7.6, 4.9], r: [0.5, 0, 0], linha: 0.08 })
    peca(m, new THREE.TorusGeometry(1.2, 0.18, 8, 20), METAL, { p: [0, 7.6, 4.9], r: [0.5, 0, 0], linha: 0 })
    return m
  }

  // Luan's end of the desk (2026-12-15, Luan: "minha câmera ficar por trás da bancada como se eu tivesse sentado de
  // lado pro claudinho"): a wing of its own, turned towards the host, that oficina.html?frente draws over his cut-out
  // camera (the Filtros source between the two pages in OBS), so the desk hides where the camera's frame ends. It's
  // drawn from the podcast's shot, still, and stays put while the shots change behind it, as he does; the scene
  // itself leaves it out.
  const mesaLuan = new THREE.Group()
  mesaLuan.position.set(-19, 0, 62)
  mesaLuan.rotation.y = 0.2
  mesaLuan.visible = false
  g.add(mesaLuan)
  const ASA = { w: 28, d: 8 }
  peca(mesaLuan, caixa(ASA.w, 0.9, ASA.d, 0.35), MADEIRA, { p: [0, MESA.y, 0], linha: 0.12 })
  peca(mesaLuan, caixa(ASA.w - 2, 6.4, 1, 0.2), NAVY, { p: [0, MESA.y - 3.6, ASA.d / 2 - 1.2], linha: 0.08 })
  peca(mesaLuan, new THREE.BoxGeometry(ASA.w - 2.4, 0.3, 0.2), CLARO, { p: [0, MESA.y - 1.4, ASA.d / 2 - 0.6], linha: 0, mat: new THREE.MeshBasicMaterial({ color: CLARO }) })
  for (const s of [-1, 1]) peca(mesaLuan, caixa(1.2, MESA.y, ASA.d - 2, 0.2), NAVY, { p: [s * (ASA.w / 2 - 2), MESA.y / 2, 0], linha: 0.08 })
  // his mic beside his face, the boom reaching in from the host's side
  microfone(7, -1.5, Math.PI - 0.5, mesaLuan)
  const caneca = new THREE.Group()
  caneca.position.set(MESTRE.x - 7, MESA.y + 0.45, MESA.z + 1.5)
  g.add(caneca)
  peca(caneca, new THREE.CylinderGeometry(1, 0.9, 2.2, 18), BRANCO, { p: [0, 1.1, 0], linha: 0.07 })
  peca(caneca, new THREE.TorusGeometry(0.6, 0.18, 8, 16), BRANCO, { p: [1.05, 1.2, 0], r: [0, 0, 0], linha: 0.05 })
  peca(caneca, new THREE.CylinderGeometry(0.85, 0.85, 0.1, 18), "#6e3b1f", { p: [0, 2.05, 0], linha: 0 })
  // Luan's laptop, on his end of the desk
  const notebook = new THREE.Group()
  notebook.position.set(-7, MESA.y + 0.45, -0.5)
  notebook.rotation.y = 0.1
  mesaLuan.add(notebook)
  peca(notebook, caixa(6, 0.35, 4.2, 0.12), "#c9ced8", { p: [0, 0.18, 0], linha: 0.06 })
  peca(notebook, caixa(6, 4, 0.25, 0.12), "#c9ced8", { p: [0, 2.1, -2], r: [-0.25, 0, 0], linha: 0.06 })
  const brilhoTela = new THREE.MeshBasicMaterial({ color: KLEIN })
  const telinha = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.4), brilhoTela)
  telinha.position.set(0, 2.1, -1.86)
  telinha.rotation.x = -0.25
  telinha.rotation.y = Math.PI
  notebook.add(telinha)

  // the studio's lights: a warm key on the host, a cool rim from the workshop
  const chave = new THREE.SpotLight("#ffe2c4", 260, 90, 0.5, 0.6, 1.4)
  chave.position.set(-4, 34, 104)
  chave.target.position.set(MESTRE.x, 8, MESTRE.z)
  g.add(chave, chave.target)
  const recorte = new THREE.PointLight("#85a7ff", 60, 60, 1.6)
  recorte.position.set(MESTRE.x + 6, 22, VIDRO_Z + 6)
  g.add(recorte)

  // ---------- the paper planes ----------
  const avioes = []
  const geoAviao = (() => {
    // a dart folded from a sheet: two wings and a keel, pointing +z
    const p = new Float32Array([0, 0, 1.6, -1.1, 0.15, -1, 0, 0, -0.8, 0, 0, 1.6, 0, 0, -0.8, 1.1, 0.15, -1, 0, 0, 1.6, 0, -0.5, -0.9, 0, 0, -0.8])
    const geo = new THREE.BufferGeometry()
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3))
    geo.computeVertexNormals()
    return geo
  })()
  /** A paper plane from `de` to `para` (world points) in an arc, `aoChegar` when it lands. */
  function aviao(de, para, { cor = BRANCO, aoChegar } = {}) {
    const m = new THREE.Mesh(geoAviao, new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide }))
    m.scale.setScalar(3.4) // big enough to follow across the glass on a 1080p stream
    const borda = new THREE.LineSegments(new THREE.EdgesGeometry(geoAviao), new THREE.LineBasicMaterial({ color: NAVY }))
    m.add(borda)
    g.add(m)
    const meio = de.clone().lerp(para, 0.5)
    meio.y = Math.max(de.y, para.y) + 14
    const curva = new THREE.QuadraticBezierCurve3(de.clone(), meio, para.clone())
    // its trail: a few dots behind it
    const rastro = Array.from({ length: 8 }, () => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.6 }))
      g.add(d)
      return d
    })
    avioes.push({ m, rastro, curva, t0: null, dur: 2.6 + de.distanceTo(para) / 50, aoChegar })
  }

  let noAr = false
  let brilhoNoAr = 0
  return {
    mestre,
    mesa: MESA,
    mesaLuan,
    // his head as he shows behind his end of the desk in the podcast's shot (the Filtros source's box in obs.py)
    luan: v3(-19, 14.5, 55),
    aviao,
    noAr(on) {
      noAr = on
    },
    animar(t, dt) {
      brilhoNoAr += ((noAr ? 1 : 0) - brilhoNoAr) * Math.min(1, dt * 6)
      placaMat.color.setScalar(0.33 + 0.67 * brilhoNoAr)
      placaLuz.intensity = 40 * brilhoNoAr
      brilhoTela.color.set(KLEIN).lerp(new THREE.Color(CLARO), 0.25 + 0.15 * Math.sin(t * 1.7))
      for (let i = avioes.length - 1; i >= 0; i--) {
        const a = avioes[i]
        a.t0 ??= t
        const k = Math.min(1, (t - a.t0) / a.dur)
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
        const p = a.curva.getPoint(e)
        a.m.position.copy(p)
        a.m.lookAt(a.curva.getPoint(Math.min(1, e + 0.02)))
        a.m.rotateZ(Math.sin(t * 9) * 0.25)
        a.rastro.forEach((d, j) => {
          d.position.copy(a.curva.getPoint(Math.max(0, e - (j + 1) * 0.025)))
          d.material.opacity = 0.5 * (1 - j / a.rastro.length) * (k < 1 ? 1 : 0)
        })
        if (k >= 1) {
          g.remove(a.m, ...a.rastro)
          avioes.splice(i, 1)
          a.aoChegar?.()
        }
      }
    },
  }
}
