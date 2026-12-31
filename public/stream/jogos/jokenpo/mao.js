// A playing hand on a character: the arm reaches a point, the hand points where it's told with the thumb up, and the
// fingers make rock, paper or scissors. It goes over whatever clip is playing (the actor's `ossos` hook), by `peso`.
// A bone's own y runs along it: a finger curls and spreads round the open hand's axes, from the rest pose, which is read
// off the skeleton (its bind matrices), whatever the clip is doing.
import * as THREE from "three"

const DEDOS = ["Index", "Middle", "Ring", "Little"]
const FECHADO = [1.35, 1.6, 1.0]
// per finger: how curled (0 straight, 1 in the palm) and how far it opens to the side
const POSES = {
  solta: { curva: [0.25, 0.3, 0.36, 0.42], abre: [0.05, 0, -0.04, -0.08], polegar: 0.2 },
  pedra: { curva: [1, 1, 1, 1], abre: [0, 0, 0, 0], polegar: 1 },
  papel: { curva: [-0.03, -0.05, -0.04, -0.02], abre: [0.3, 0.08, -0.16, -0.42], polegar: -0.35 },
  tesoura: { curva: [-0.04, -0.02, 1, 1], abre: [0.3, -0.26, 0, 0], polegar: 1 },
}
export const JOGADAS = ["pedra", "papel", "tesoura"]

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const EY = V(0, 1, 0)
// the thumb, joint by joint: in towards the fingers, and round under the palm over them
const TV = [-0.05, 0.2, 0.55]
const TR = [1.25, 0.6, 0.2]

export function criarMao(a, lado) {
  const s = lado === "L" ? -1 : 1
  const o = (n) => a.raiz.getObjectByName(`J_Bip_${lado}_${n}`)
  const [ombro, cotovelo, mao] = ["UpperArm", "LowerArm", "Hand"].map(o)
  const dedos = DEDOS.map((d) => [1, 2, 3].map((k) => o(`${d}${k}`)))
  const polegar = [1, 2, 3].map((k) => o(`Thumb${k}`))
  if (!ombro || !cotovelo || !mao || dedos.flat().some((b) => !b)) return null
  // the rest pose: each bone's rotation in the world, and against its parent
  const repouso = new Map()
  a.raiz.traverse((x) => x.isSkinnedMesh && x.skeleton.bones.forEach((b, i) => repouso.has(b) || repouso.set(b, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(x.skeleton.boneInverses[i].clone().invert())))))
  const R = (b) => repouso.get(b) ?? new THREE.Quaternion()
  // the open hand's own axes in the rest pose, palm down: along the fingers, up through its back, and across it
  const reto = V(0, 1, 0).applyQuaternion(R(mao))
  const dorso = V(0, 1, 0).addScaledVector(reto, -reto.y).normalize()
  const fecha = dorso.clone().cross(reto)
  /** A finger's bone turned from its rest by `q`, which is in the rest pose's own axes. */
  const girado = (b, q) => q.multiply(R(b)).premultiply(qa.copy(R(b.parent)).invert())
  const [l1, l2] = [cotovelo.position.length(), mao.position.length()]
  const estado = { peso: 0, alvo: V(), frente: V(1, 0, 0), cima: V(0, 1, 0), polo: V(0, -1, 0), escala: 1, pose: { ...copia(POSES.solta) } }
  function copia(p) {
    return { curva: [...p.curva], abre: [...p.abre], polegar: p.polegar }
  }
  let de = copia(POSES.solta)
  let para = POSES.solta
  let k = 1
  /** The fingers go to `nome` (or to a pose of the same shape, festa/gestos.js); `ja` cuts straight to it. */
  function fazer(nome, ja = false) {
    de = copia(estado.pose)
    para = typeof nome === "string" ? POSES[nome] : nome
    k = ja ? 1 : 0
  }
  const m = new THREE.Matrix4()
  const [qa, qb] = [new THREE.Quaternion(), new THREE.Quaternion()]
  /** Sets a bone's rotation from one in the world, blended with the clip's. */
  function noMundo(b, q, peso) {
    b.parent.getWorldQuaternion(qa).invert()
    b.quaternion.slerp(qa.multiply(q), peso)
    b.updateWorldMatrix(false, false)
  }
  const quadro = (f, c) => {
    const x = f.clone().normalize()
    const z = x.clone().cross(c).normalize()
    return m.makeBasis(x, z.clone().cross(x), z)
  }
  /** `b`'s rotation in the world for it to point along `f`, what was up in the rest pose now along `c`. */
  function virado(b, f, c) {
    const q0 = repouso.get(b)
    const antes = new THREE.Quaternion().setFromRotationMatrix(quadro(V(0, 1, 0).applyQuaternion(q0), EY)).invert()
    return qb.setFromRotationMatrix(quadro(f, c)).multiply(antes).multiply(q0)
  }
  function aplicar(dt) {
    if (k < 1) k = Math.min(1, k + dt / 0.09)
    const p = estado.pose
    for (let i = 0; i < 4; i++) {
      p.curva[i] = de.curva[i] + (para.curva[i] - de.curva[i]) * k
      p.abre[i] = de.abre[i] + (para.abre[i] - de.abre[i]) * k
    }
    p.polegar = de.polegar + (para.polegar - de.polegar) * k
    const w = estado.peso
    mao.scale.setScalar(1 + (estado.escala - 1) * w)
    if (w < 0.001) return
    ombro.parent.updateWorldMatrix(true, false)
    const A = ombro.getWorldPosition(V())
    const esc = ombro.getWorldScale(V()).x
    const [L1, L2] = [l1 * esc, l2 * esc]
    const d = estado.alvo.clone().sub(A)
    const dist = Math.min(d.length(), (L1 + L2) * 0.995)
    d.normalize()
    const cos = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1)
    const n = estado.polo.clone().addScaledVector(d, -estado.polo.dot(d)).normalize()
    const C = A.clone().addScaledVector(d, L1 * cos).addScaledVector(n, L1 * Math.sqrt(1 - cos * cos))
    const M = A.clone().addScaledVector(d, dist)
    const cima = estado.cima
    noMundo(ombro, virado(ombro, C.clone().sub(A), EY), w)
    noMundo(cotovelo, virado(cotovelo, M.clone().sub(C), EY.clone().lerp(torcido(), 0.55)), w)
    noMundo(mao, virado(mao, estado.frente, torcido()), w)
    function torcido() {
      // the rest pose's hand has its palm down and the thumb ahead: the thumb up is a quarter turn round the arm
      return cima.clone().cross(estado.frente).multiplyScalar(-s).normalize()
    }
    dedos.forEach((ossos, i) =>
      ossos.forEach((b, j) => {
        qb.setFromAxisAngle(fecha, FECHADO[j] * p.curva[i])
        if (!j) qb.premultiply(qa.setFromAxisAngle(dorso, s * p.abre[i]))
        b.quaternion.slerp(girado(b, qb), w)
      }),
    )
    const g = p.polegar
    polegar.forEach((b, j) => {
      if (!b) return
      qb.setFromAxisAngle(dorso, -s * TV[j] * g).premultiply(qa.setFromAxisAngle(reto, s * TR[j] * Math.max(0, g)))
      b.quaternion.slerp(girado(b, qb), w)
    })
  }
  return { estado, fazer, aplicar, mao, alcance: () => (l1 + l2) * ombro.getWorldScale(V()).x, ombro: () => ombro.getWorldPosition(V()) }
}
