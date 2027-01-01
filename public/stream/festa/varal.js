// The string of birthday photographs in the Festa's yard, by the dance floor (Luan, 2027-01-01: "mais uma cara de
// festa e menos de um evento temporário"): every birthday's picture stays hung in the house, the newest first, and the
// last card asks who's next. It's there all year, a birthday on or not (scripts/festa/blender/varal.py → varal.glb).
//
// The album is in the storage OBS's pages and docks share, "festa:album": [{ nome, em, dados (a small JPEG),
// melhor (the best gift's id) }], the newest first, MAXIMO at most. The dock hangs one from a file too.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { criarTinta } from "./casa_assada.js"
import { VARAL } from "./textos.js"

export const ALBUM = "festa:album"
const MAXIMO = 9 // ten pegs, the last one for the card
const LARGO_DA_FOTO = 0.46 // a card's width on the string (m)
// where it stands (world) and the way it faces: beside the birthday's set, turned to the floor
export const ONDE_O_VARAL = { x: 20.05, z: 38.25, giro: Math.PI + 0.75 }

export function lerAlbum() {
  try {
    const l = JSON.parse(localStorage.getItem(ALBUM) ?? "[]")
    return Array.isArray(l) ? l.filter((f) => f?.dados && f.nome) : []
  } catch {
    return []
  }
}
function gravar(l) {
  // the storage has a size: the oldest go first if it doesn't fit
  for (let n = Math.min(MAXIMO, l.length); n > 0; n--) {
    try {
      localStorage.setItem(ALBUM, JSON.stringify(l.slice(0, n)))
      return true
    } catch {}
  }
  return false
}
/** Any picture (a canvas, an image) as the album keeps it: 420 px wide. */
export function reduzir(imagem, w = imagem.naturalWidth || imagem.width, h = imagem.naturalHeight || imagem.height) {
  const c = document.createElement("canvas")
  c.width = 420
  c.height = Math.round((420 * h) / w)
  c.getContext("2d").drawImage(imagem, 0, 0, c.width, c.height)
  return c.toDataURL("image/jpeg", 0.85)
}
/** Hangs one (again for the same birthday: another photo takes its place). */
export function pendurar({ nome, em = Date.now(), dados, festa = null }) {
  return gravar([{ nome, em, dados, festa }, ...lerAlbum().filter((f) => !(festa && f.festa === festa))])
}
export const tirarDoVaral = (em) => {
  const l = lerAlbum().filter((f) => f.em !== em)
  if (l.length) gravar(l)
  else localStorage.removeItem(ALBUM)
}

export async function criarVaral({ cena, nav, base }) {
  // the last birthday before there was an album (2026-12-31's) is its first picture
  if (localStorage.getItem(ALBUM) === null) {
    try {
      const f = JSON.parse(localStorage.getItem("festa:foto") ?? "null")
      if (f?.dados) {
        const im = new Image()
        im.src = f.dados
        await im.decode()
        pendurar({ nome: f.nome, em: f.em, dados: reduzir(im) })
      }
    } catch {}
  }
  const { scene } = await new GLTFLoader().loadAsync(`${base}varal.glb`)
  const grupo = new THREE.Group()
  grupo.position.set(ONDE_O_VARAL.x, 0.045, ONDE_O_VARAL.z)
  grupo.rotation.y = ONDE_O_VARAL.giro
  const tinta = criarTinta(1.2)
  scene.updateMatrixWorld(true)
  const malhas = []
  let pregas = []
  scene.traverse((o) => {
    if (o.userData?.lista) pregas = JSON.parse(o.userData.lista)
    if (o.isMesh && o.material.map) malhas.push(o)
  })
  for (const o of malhas) {
    o.material.map.anisotropy = 8
    grupo.add(new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ map: o.material.map, side: THREE.DoubleSide })), new THREE.Mesh(o.geometry, tinta))
  }
  cena.add(grupo)
  const c = Math.cos(grupo.rotation.y), s = Math.sin(grupo.rotation.y)
  nav.fechar([-1.45, 1.45].map((x) => ({ x0: grupo.position.x + x * c - 0.1, x1: grupo.position.x + x * c + 0.1, z0: grupo.position.z - x * s - 0.1, z1: grupo.position.z - x * s + 0.1 })))

  const geo = new THREE.PlaneGeometry(1, 1)
  geo.translate(0, -0.5, 0) // hung by its top edge
  const cartoes = pregas.map(([x, y, giro], i) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
    m.position.set(x, y, 0.012)
    m.visible = false
    grupo.add(m)
    return { m, giro, fase: i * 1.7, chave: null }
  })
  function vestir(cartao, tela) {
    const t = new THREE.CanvasTexture(tela)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    const mat = cartao.m.material
    mat.map?.dispose()
    if (!mat.map) mat.needsUpdate = true
    mat.map = t
    cartao.m.scale.set(LARGO_DA_FOTO, (LARGO_DA_FOTO * tela.height) / tela.width, 1)
    cartao.m.visible = true
  }
  function convite() {
    const t = document.createElement("canvas")
    t.width = 420
    t.height = 300
    const g = t.getContext("2d")
    g.fillStyle = "#fbfaf6"
    g.fillRect(0, 0, 420, 300)
    g.fillStyle = "#002fa7"
    g.fillRect(18, 18, 384, 200)
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.fillStyle = "#fbfaf6"
    g.font = "700 46px 'Space Grotesk', sans-serif"
    VARAL.proximo.forEach((l, i) => g.fillText(l, 210, 92 + i * 54))
    g.fillStyle = "#001447"
    g.font = "700 30px 'Space Grotesk', sans-serif"
    g.fillText(VARAL.comando, 210, 260)
    return t
  }
  let telaDoConvite = null
  async function mostrar() {
    const album = lerAlbum().slice(0, MAXIMO)
    for (const [i, cartao] of cartoes.entries()) {
      const f = album[i]
      const chave = f ? `${f.em}|${f.dados.length}` : i === album.length ? "convite" : null
      if (chave === cartao.chave) continue
      cartao.chave = chave
      if (!chave) cartao.m.visible = false
      else if (!f) vestir(cartao, (telaDoConvite ??= convite()))
      else {
        const im = new Image()
        im.src = f.dados
        await im.decode().catch(() => {})
        if (cartao.chave !== chave || !im.naturalWidth) continue
        const t = document.createElement("canvas")
        t.width = im.naturalWidth
        t.height = im.naturalHeight
        t.getContext("2d").drawImage(im, 0, 0)
        vestir(cartao, t)
      }
    }
  }
  await mostrar()
  addEventListener("storage", (ev) => ev.key === ALBUM && mostrar())
  return {
    grupo,
    mostrar,
    /** The breeze. */
    atualizar(t) {
      for (const k of cartoes) if (k.m.visible) k.m.rotation.set(Math.sin(t * 1.1 + k.fase) * 0.05 + 0.03, 0, k.giro + Math.sin(t * 0.8 + k.fase * 2) * 0.025)
    },
  }
}
