// Far guests as pictures (festa.html): past `LONGE` metres a character is drawn as a picture of itself in the pose
// it's in (seated, dancing, swimming), from the front and from the back, on a card that turns about the vertical to
// face the camera; near, the real 3D character again. A 3D character is 20 to 70 draws, its picture one, so a wide
// shot of the whole house with everyone in it costs what one room did. A picture is taken again when the pose
// changes (another place, another clip), at most `POR_QUADRO` a frame.
import * as THREE from "three"

export const LONGE = 13
const POR_QUADRO = 1
const LARG = 160, ALT = 256

/** A material whose texture already has the screen's colours: written with no conversion, on the screen or in a picture. */
export function corDireta(mat) {
  mat.onBeforeCompile = (s) => (s.fragmentShader = s.fragmentShader.replace("#include <colorspace_fragment>", ""))
  mat.customProgramCacheKey = () => "cor-direta"
  return mat
}

export function criarForno(render) {
  const cena = new THREE.Scene()
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20)
  const caixa = new THREE.Box3()
  const tam = new THREE.Vector3(), centro = new THREE.Vector3()
  const PLANO = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
  let feitosNesteQuadro = 0

  function alvo() {
    const rt = new THREE.WebGLRenderTarget(LARG, ALT, { samples: 4 })
    // the characters' shaders write the screen's colours themselves: kept as written, and shown as they are (`mat`, below;
    // labelled sRGB until 2026-12-31, the GPU encoded them once more and everyone far looked washed out)
    rt.texture.colorSpace = THREE.NoColorSpace
    return rt
  }

  // the character `p` (gente.js's) photographed as it is now; false when this frame's quota is spent
  function assar(p, chave, posar) {
    if (feitosNesteQuadro >= POR_QUADRO) return false
    feitosNesteQuadro++
    // a guest out of sight isn't posed every frame: its pose brought up to date before its picture
    posar?.()
    const raiz = p.boneco.raiz
    const pai = raiz.parent
    const pos = raiz.position.clone()
    const rot = raiz.rotation.clone()
    const vis = raiz.visible
    const cascas = (p.cascas ?? []).map((c) => [c, c.visible])
    for (const [c] of cascas) c.visible = true
    cena.add(raiz)
    raiz.position.set(0, 0, 0)
    raiz.rotation.set(0, 0, 0)
    raiz.visible = true
    raiz.updateMatrixWorld(true)
    caixa.setFromObject(raiz, true)
    caixa.getSize(tam)
    caixa.getCenter(centro)
    // the card's frame: its height and a width at the target's 5:8, with a margin
    const h = Math.max(tam.y, (tam.x * ALT) / LARG, (tam.z * ALT) / LARG) * 1.06
    const w = (h * LARG) / ALT
    cam.left = -w / 2
    cam.right = w / 2
    cam.top = h / 2
    cam.bottom = -h / 2
    cam.updateProjectionMatrix()
    const im = (p.impostor ??= { frente: alvo(), costas: alvo(), malha: null })
    const antes = render.getRenderTarget()
    const cor = render.getClearColor(new THREE.Color())
    const alfa = render.getClearAlpha()
    render.setClearColor(0x000000, 0)
    for (const [lado, z] of [["frente", 5], ["costas", -5]]) {
      cam.position.set(centro.x, centro.y, centro.z + z)
      cam.lookAt(centro.x, centro.y, centro.z)
      render.setRenderTarget(im[lado])
      render.clear()
      render.render(cena, cam)
    }
    render.setRenderTarget(antes)
    render.setClearColor(cor, alfa)
    // back where it was
    pai.add(raiz)
    raiz.position.copy(pos)
    raiz.rotation.copy(rot)
    raiz.visible = vis
    for (const [c, v] of cascas) c.visible = v
    raiz.updateMatrixWorld(true)
    if (!im.malha) {
      im.mat = new THREE.MeshBasicMaterial({ map: im.frente.texture, transparent: true, alphaTest: 0.45, depthWrite: true })
      corDireta(im.mat)
      im.malha = new THREE.Mesh(PLANO, im.mat)
      im.malha.renderOrder = 1
      pai.add(im.malha)
    }
    // the card's foot where the picture's bottom was, its size the picture's, relative to the root (the hips)
    im.baixo = caixa.min.y - 0 // the box was taken with the root at the origin
    im.dx = centro.x
    im.w = w
    im.h = h
    im.chave = chave
    return true
  }

  return {
    // its picture taken again when next needed. The old one stays until then: thrown away while the scene builds its
    // shaders (segurarDesenho in stream.js), it broke the wait and left the screen empty 10 s
    refazer(p) {
      if (p.impostor) p.impostor.chave = null
    },
    novoQuadro() {
      feitosNesteQuadro = 0
    },
    // each frame for a far guest: its card where it stands, turned to the camera, front or back by where it faces
    mostrar(p, camera, chave, posar) {
      if (!p.impostor || p.impostor.chave !== chave) {
        if (!assar(p, chave, posar) && !p.impostor) return false
      }
      const im = p.impostor
      const r = p.boneco.raiz
      const m = im.malha
      m.visible = true
      const paraCam = Math.atan2(camera.position.x - r.position.x, camera.position.z - r.position.z)
      // which side of them the camera sees: their face (front) within 90° of it
      let d = ((paraCam - r.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI
      if (d < -Math.PI) d += Math.PI * 2
      const frente = Math.abs(d) < Math.PI / 2
      im.mat.map = frente ? im.frente.texture : im.costas.texture
      m.rotation.set(0, paraCam, 0)
      // the picture was taken square to the body's front: offset sideways mirrored for the back
      m.position.set(r.position.x, r.position.y + im.baixo, r.position.z)
      m.scale.set(im.w, im.h, 1)
      return true
    },
    esconder(p) {
      if (p.impostor?.malha) p.impostor.malha.visible = false
    },
    descartar(p) {
      const im = p.impostor
      if (!im) return
      im.malha?.parent?.remove(im.malha)
      im.mat?.dispose()
      im.frente.dispose()
      im.costas.dispose()
      p.impostor = null
    },
  }
}
