import { criarPalmas } from "./palmas.js"
import * as T from "three"
const limitar = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x))
const misturar = T.MathUtils.lerp

// A fresh rig per viewer. Keep the mixer's original pose apart from the pose on
// screen, so the hands and tracked spine never accumulate rotations.
export function criarAtor(m, inteiro) {
  const cena = new T.Scene()
  cena.add(m.corpo)
  const camera = new T.PerspectiveCamera(17, 16 / 9, 0.01, 30)
  const ossos = [],
    faces = []
  m.expressao("neutro")
  m.tocar("parado", 0, 0)
  m.corpo.traverse((o) => {
    if (o.isBone) ossos.push({ o, q: o.quaternion.clone(), p: o.position.clone(), pose: o.quaternion.clone() })
    if (o.morphTargetDictionary?.Fcl_MTH_A != null) faces.push(o)
  })
  const palmas = criarPalmas(m.corpo)
  const juntas = ["Spine", "Chest", "Neck", "Head"].map((n) => m.corpo.getObjectByName("J_Bip_C_" + n))
  const pai = new T.Quaternion(),
    delta = new T.Quaternion(),
    euler = new T.Euler()
  const atual = {
    boca: 0,
    redonda: 0,
    sorriso: 0,
    esquerda: 0,
    direita: 0,
    surpresa: 0,
    foco: 0,
    tristeza: 0,
    x: 0,
    y: 0,
    z: 0,
  }
  let acao = "parado",
    tempo = 0,
    dur = 0,
    troca = 0,
    aberto = inteiro ? 1 : 0,
    folga = 0
  function tocar(nome, segundos = 0) {
    if (!m.tem(nome)) return
    acao = nome
    for (const b of ossos) {
      b.de = b.pose.clone()
      b.inicio = b.p.clone()
    }
    tempo = 0
    dur = segundos
    troca = 0.18
  }
  function animar(dt, alvo, inteiro) {
    tempo += dt
    if (dur && tempo >= dur) tocar("parado")
    for (const k in atual) {
      const tau = ["esquerda", "direita"].includes(k) ? 0.023 : k === "boca" ? 0.04 : 0.075
      atual[k] = misturar(atual[k], alvo[k] ?? 0, 1 - Math.exp(-dt / tau))
    }
    // Restore the mixer's pose before adding the neck and spine rotation each frame.
    for (const b of ossos) {
      b.o.quaternion.copy(b.q)
      b.o.position.copy(b.p)
    }
    m.tocar(acao, tempo, 0)
    troca = Math.max(0, troca - dt)
    for (const b of ossos) {
      b.q.copy(b.o.quaternion)
      b.p.copy(b.o.position)
    }
    if (acao === "palmas") palmas(tempo)
    for (const b of ossos) {
      if (troca) {
        b.o.quaternion.slerp(b.de, troca / 0.18)
        b.o.position.lerp(b.inicio, troca / 0.18)
      }
      b.pose.copy(b.o.quaternion)
    }
    const { x, y, z, boca, redonda, sorriso, esquerda, direita, surpresa, foco, tristeza } = atual
    juntas.forEach((o, i) => {
      const k = [0.08, 0.14, 0.43, 0.35][i]
      o.parent.getWorldQuaternion(pai)
      delta.setFromEuler(euler.set(x * k, y * k, z * k, "YXZ"))
      delta.multiply(pai).premultiply(pai.invert())
      o.quaternion.premultiply(delta)
    })
    const abertoOlho = 1 - Math.max(esquerda, direita)
    const pesos = {
      EYE_Close_L: esquerda,
      EYE_Close_R: direita,
      EYE_Surprised: surpresa * 0.72 * abertoOlho,
      EYE_Angry: foco * 0.58 * abertoOlho,
      Eye_Fun: sorriso * 0.48 * abertoOlho,
      BRW_Fun: sorriso * 0.52,
      BRW_Surprised: surpresa,
      BRW_Angry: foco,
      BRW_Sorrow: tristeza,
      EYE_Sorrow: tristeza * 0.6 * abertoOlho,
      MTH_Sorrow: tristeza * 0.8 * (1 - boca),
      MTH_Fun: sorriso * (1 - 0.72 * boca),
      MTH_Joy: sorriso * boca * 0.35,
      MTH_A: boca * (1 - redonda),
      MTH_O: boca * redonda,
    }
    for (const [nome, v] of Object.entries(pesos))
      for (const o of faces) {
        const i = o.morphTargetDictionary["Fcl_" + nome]
        if (i !== undefined) o.morphTargetInfluences[i] = v
      }
    const comemorando = acao === "comemora"
    aberto = misturar(aberto, inteiro || comemorando || acao === "danca" ? 1 : 0, 1 - Math.exp(-dt / 0.135))
    folga = misturar(folga, comemorando || acao === "danca" ? 1 : 0, 1 - Math.exp(-dt / 0.09))
    const baixo = misturar(m.marcos.quadril - 0.035, -0.055, aberto) - folga * 0.04
    const topo = m.topo + misturar(0.058, 0.072, aberto) + folga * 0.135
    camera.position.set(0, (topo + baixo) / 2, (topo - baixo) / 2 / Math.tan((camera.fov * Math.PI) / 360))
    cena.updateMatrixWorld(true)
    camera.updateMatrixWorld(true)
    return { acao, aberto, boca, sorriso, esquerda, direita }
  }
  return { cena, camera, tocar, animar, descartar: m.descartar }
}

// Mirrored like the preview. The engine already smooths and extrapolates the
// head matrix. The blendshape scores remain independent, including each eyelid.
export function lerFace(cabeca, b = {}) {
  const a = new T.Euler().setFromRotationMatrix(new T.Matrix4().extractRotation(cabeca), "YXZ")
  const media = (k) => ((b[k + "Left"] || 0) + (b[k + "Right"] || 0)) / 2
  const piscar = (v) => limitar((v - 0.12) * 1.65)
  const sorriso = limitar((media("mouthSmile") - 0.08) * 1.5)
  return {
    x: limitar(a.x, -0.41, 0.42),
    y: limitar(-a.y, -0.75, 0.75),
    z: limitar(-a.z, -0.43, 0.43),
    esquerda: piscar(b.eyeBlinkRight || 0),
    direita: piscar(b.eyeBlinkLeft || 0),
    boca: limitar(((b.jawOpen || 0) - 0.026) * 2.15),
    redonda: limitar((b.mouthFunnel || 0) + (b.mouthPucker || 0)),
    sorriso,
    surpresa: limitar((b.browInnerUp || 0) * 0.95 + media("eyeWide") * 0.8) * (1 - sorriso),
    foco: limitar((media("browDown") - 0.12) * 1.55) * (1 - sorriso),
  }
}
