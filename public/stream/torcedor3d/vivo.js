// A character live in a 3D scene of the stream (the Consultório's couch and divan, the Aula's desks): the same model
// as the profile's stage (personagem.js's montar: the toon colours, the team's colour on a default's clothes), sitting,
// lying or with a hand up by its own clips (`sentado`, `deitado`, `mao_levantada`, made for these scenes), the head
// turned to whoever speaks, blinking, December's hat from the shared accessories (public/personagens/acessorios/, fitted
// to the head bone by folha.json's `gorro`), and an outline drawn as a shell (the stage's screen-space lines need a
// pass of their own, which the scenes' renderers don't have).
//
// criarVivo() answers at once with an empty `raiz`, which the scene places; the model comes into it when loaded.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { PASTA, carregar, montar } from "./personagem.js"

// The outline: the opaque meshes again, grown along their normals and drawn from the back, in the drawings' ink.
const CASCA_VERT = /* glsl */ `
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
uniform float uLargura;
varying vec2 vUv;
void main(){
  vUv = uv;
  #include <morphinstance_vertex>
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  w.xyz += normalize(mat3(modelMatrix) * objectNormal) * uLargura;
  gl_Position = projectionMatrix * viewMatrix * w;
}`
const CASCA_FRAG = /* glsl */ `
uniform vec3 uTinta; uniform sampler2D uMapa; uniform float uAlfaCorte;
varying vec2 vUv;
void main(){
  if (texture2D(uMapa, vUv).a < uAlfaCorte) discard;
  gl_FragColor = vec4(uTinta, 1.0);
}`
const TINTA = new THREE.Color("#141a3a")
const BRANCO = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
BRANCO.needsUpdate = true

function casca(malha, largura) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uLargura: { value: largura }, uTinta: { value: TINTA }, uMapa: { value: malha.material.uniforms?.uMapa?.value ?? malha.material.map ?? BRANCO }, uAlfaCorte: { value: 0.5 } },
    vertexShader: CASCA_VERT,
    fragmentShader: CASCA_FRAG,
    side: THREE.BackSide,
  })
  // not malha.clone(): that copies userData by JSON, and the stage keeps its materials there
  const c = malha.isSkinnedMesh ? new THREE.SkinnedMesh(malha.geometry, mat) : new THREE.Mesh(malha.geometry, mat)
  if (malha.isSkinnedMesh) c.bind(malha.skeleton, malha.bindMatrix)
  c.position.copy(malha.position)
  c.quaternion.copy(malha.quaternion)
  c.scale.copy(malha.scale)
  c.morphTargetInfluences = malha.morphTargetInfluences // the same array: it follows the face
  c.morphTargetDictionary = malha.morphTargetDictionary
  c.userData.superficie = malha.userData.superficie
  c.frustumCulled = false
  c.castShadow = false
  c.renderOrder = -1
  malha.parent.add(c)
  return c
}

// The old fans' moods (boneco.js's emocao) as the characters' expressions.
const EMOCOES = { normal: "neutro", alegre: "sorriso", pisca: "piscar", triste: "triste", grito: "grito" }

const chapeus = new Map()
/** December's hat (gorro or elfo), once per page; its meshes in flat toon colours lit by the scene. */
function chapeu(nome) {
  let p = chapeus.get(nome)
  if (!p) {
    p = new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(`${PASTA}/acessorios/${nome}.glb`)
      .then((g) => {
        g.scene.traverse((o) => {
          if (!o.isMesh) return
          const m = o.material
          // its colours as written, like the characters' (personagem.js): GLTFLoader took them as linear
          const cor = new THREE.Color().setRGB(m.color.r, m.color.g, m.color.b, THREE.SRGBColorSpace)
          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace
          o.material = new THREE.MeshToonMaterial({ color: cor, map: m.map ?? null, side: m.side })
          o.castShadow = true
        })
        return g.scene
      })
      .catch(() => null)
    chapeus.set(nome, p)
  }
  return p
}
const encaixes = new Map()
const encaixe = (id) => {
  if (!encaixes.has(id)) encaixes.set(id, fetch(`${PASTA}/${id}/folha.json`).then((r) => (r.ok ? r.json() : null)).then((f) => f?.gorro ?? null).catch(() => null))
  return encaixes.get(id)
}

const Y = new THREE.Vector3(0, 1, 0)
/**
 * A character `id` for a scene: `{ raiz, pronto, acao(nome), olhar(rad), emocao(nome), mao(v), atualizar(t), descartar() }`.
 * - `escala`: scene units per metre of the model (the whole body is 0.96 high before it).
 * - `cor`: the shirt's colour (their team's); `chapeu`: "gorro", "elfo" or null; `contorno`: the outline in scene units.
 * - `raiz`'s origin is the hips of the clip playing (`acao`), so a scene sets it on the seat or the divan.
 */
export function criarVivo(id, { escala = 12, cor = "", chapeu: qual = null, contorno = 0.05 } = {}) {
  const raiz = new THREE.Group()
  const quadril = new THREE.Group() // moved so the clip's hips sit at raiz's origin
  raiz.add(quadril)
  let m = null
  let acaoAtual = "sentado"
  let giro = 0
  let aceno = 0
  let alinhada = null
  let descartado = false
  let ossos = {}
  let repouso = []
  let joelhos = [] // [bone, its rest] of the knees and feet: straight legs, as the model stands at rest
  let esticadas = false
  const v = new THREE.Vector3()
  const q = new THREE.Quaternion()

  function alinhar() {
    // where the hips are at the clip's start, in raiz's space: the scene places that point
    m.tocar(acaoAtual, 0, 0)
    quadril.position.set(0, 0, 0)
    raiz.updateMatrixWorld(true)
    const h = ossos.quadril?.getWorldPosition(v)
    if (h) quadril.position.copy(raiz.worldToLocal(h)).multiplyScalar(-1)
    alinhada = acaoAtual
  }

  const pronto = carregar(id).then(async (dados) => {
    if (!dados || descartado) return false
    m = montar(dados, { cor })
    m.corpo.scale.setScalar(escala)
    quadril.add(m.corpo)
    m.corpo.traverse((o) => {
      if (o.isMesh) o.castShadow = true
      // what it holds (a skateboard, a rod, a barrel) stays out of a scene where it sits or lies
      if (dados.cfg.objetosDeMao?.includes(o.name)) o.visible = false
      // its own hat off when the season's goes on, where the pictures put it
      if (qual && (o.userData?.superficie === "ChapeuOriginal" || o.parent?.userData?.superficie === "ChapeuOriginal")) o.visible = false
    })
    const vista = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true }
    for (const o of m.gmeshes.filter(vista)) casca(o, contorno)
    const nome = (n) => m.corpo.getObjectByName(n)
    ossos = { quadril: nome("J_Bip_C_Hips"), pescoco: nome("J_Bip_C_Neck"), cabeca: nome("J_Bip_C_Head"), maoL: nome("J_Bip_L_Hand"), maoR: nome("J_Bip_R_Hand") }
    // the neck's and head's rest: a clip that doesn't move them leaves them as the last frame put them, so the turn
    // over the clip starts again from here every frame (or it would add up, frame after frame)
    repouso = [ossos.pescoco, ossos.cabeca].filter(Boolean).map((o) => [o, o.quaternion.clone()])
    joelhos = ["J_Bip_L_LowerLeg", "J_Bip_R_LowerLeg", "J_Bip_L_Foot", "J_Bip_R_Foot"].map(nome).filter(Boolean).map((o) => [o, o.quaternion.clone()])
    if (qual) {
      const [modelo, aqui] = await Promise.all([chapeu(qual), encaixe(id)])
      if (modelo && aqui && ossos.cabeca && !descartado) {
        const c = modelo.clone()
        c.position.fromArray(aqui.posicaoLocal)
        c.quaternion.fromArray(aqui.rotacaoLocal)
        c.scale.fromArray(aqui.escalaLocal)
        ossos.cabeca.add(c)
        const malhas = []
        c.traverse((o) => o.isMesh && malhas.push(o))
        for (const o of malhas) casca(o, contorno) // collected first: casca adds siblings
      }
    }
    m.expressao("neutro")
    alinhar()
    return true
  })

  return {
    raiz,
    pronto,
    /** The clip that plays: `sentado`, `mao_levantada`, `deitado`… (a missing one falls back to `parado`). */
    acao(nome) {
      acaoAtual = nome
    },
    /**
     * The head turned by `rad` about the vertical, over the clip (most of it in the neck, the rest in the head), and
     * nodded down by `inclina` (radians).
     */
    olhar(rad, inclina = 0) {
      giro = rad
      aceno = inclina
    },
    /**
     * Legs out straight from the hips over the clip's (a short-legged character deep in a couch, its feet off the
     * floor), or the clip's own again.
     */
    esticar(sim = true) {
      esticadas = sim
    },
    /** Where bone `qual` ("cabeca", "quadril") is in the world, into `alvo`, or null before it's loaded. */
    osso(qual, alvo) {
      const o = ossos[qual]
      if (!o) return null
      raiz.updateMatrixWorld(true)
      return o.getWorldPosition(alvo)
    },
    /** The clip's head minus its hips at its start, in raiz's space (which way the body lies), or null. */
    eixo() {
      if (!m) return null
      if (alinhada !== acaoAtual) alinhar()
      m.tocar(acaoAtual, 0, 0)
      raiz.updateMatrixWorld(true)
      const c = raiz.worldToLocal(ossos.cabeca.getWorldPosition(new THREE.Vector3()))
      const h = raiz.worldToLocal(ossos.quadril.getWorldPosition(new THREE.Vector3()))
      return c.sub(h)
    },
    emocao(nome) {
      m?.expressao(EMOCOES[nome] ?? nome)
    },
    /** The raised hand's place in the world, into `v` (the higher of the two), or null before it's loaded. */
    mao(alvo) {
      if (!m || !ossos.maoL || !ossos.maoR) return null
      const l = ossos.maoL.getWorldPosition(new THREE.Vector3())
      const r = ossos.maoR.getWorldPosition(new THREE.Vector3())
      return alvo.copy(l.y > r.y ? l : r)
    },
    /** The pose at `t` seconds: the clip, then the head's turn. */
    atualizar(t) {
      if (!m) return
      if (alinhada !== acaoAtual) alinhar()
      for (const [o, r] of repouso) o.quaternion.copy(r)
      m.tocar(acaoAtual, t, 0)
      if (esticadas) for (const [o, r] of joelhos) o.quaternion.copy(r)
      if ((giro || aceno) && ossos.pescoco && ossos.cabeca) {
        raiz.updateMatrixWorld(true)
        // the body's side (its local x) in the world, for the nod
        const lado = new THREE.Vector3(1, 0, 0).transformDirection(raiz.matrixWorld)
        for (const [osso, parte] of [[ossos.pescoco, 0.55], [ossos.cabeca, 0.45]]) {
          osso.parent.getWorldQuaternion(q)
          q.invert()
          // the world's vertical, then the side, in the bone's parent's space
          const vertical = v.copy(Y).applyQuaternion(q).normalize()
          const r = new THREE.Quaternion().setFromAxisAngle(vertical, giro * parte)
          if (aceno) r.multiply(new THREE.Quaternion().setFromAxisAngle(lado.clone().applyQuaternion(q).normalize(), aceno * parte))
          osso.quaternion.premultiply(r)
          osso.updateMatrixWorld(true)
        }
      }
    },
    descartar() {
      descartado = true
      raiz.parent?.remove(raiz)
      m?.descartar()
      raiz.traverse((o) => {
        if (o.isMesh && o.material?.isShaderMaterial && o.material.uniforms?.uLargura) o.material.dispose()
      })
    },
  }
}
