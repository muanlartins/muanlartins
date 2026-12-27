import * as THREE from "three"

/** Bone `osso` turned (in the world) so its direction `de` becomes `para`, its children with it. */
function girar(osso, de, para) {
  const q = new THREE.Quaternion().setFromUnitVectors(de.normalize(), para.normalize())
  const pai = osso.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
  osso.quaternion.copy(pai.multiply(q.multiply(osso.getWorldQuaternion(new THREE.Quaternion()))))
  osso.updateMatrixWorld(true)
}

/**
 * Two-bone IK: the upper bone `a` and the lower `b` turned so `c` (the hand) reaches `alvo`, the bend towards `polo`
 * (a direction in the world); out of reach, the arm straight towards it.
 */
export function doisOssos(a, b, c, alvo, polo) {
  a.updateMatrixWorld(true)
  const A = a.getWorldPosition(new THREE.Vector3()), B = b.getWorldPosition(new THREE.Vector3()), C = c.getWorldPosition(new THREE.Vector3())
  const la = A.distanceTo(B), lb = B.distanceTo(C)
  const dir = alvo.clone().sub(A)
  const d = THREE.MathUtils.clamp(dir.length(), Math.abs(la - lb) + 1e-4, (la + lb) * 0.999)
  dir.normalize()
  const cosA = THREE.MathUtils.clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1)
  const perp = polo.clone().addScaledVector(dir, -polo.dot(dir))
  if (perp.lengthSq() < 1e-8) perp.set(0, -1, 0)
  perp.normalize()
  const cotovelo = A.clone().addScaledVector(dir, la * cosA).addScaledVector(perp, la * Math.sqrt(1 - cosA * cosA))
  girar(a, B.clone().sub(A), cotovelo.clone().sub(A))
  const B2 = b.getWorldPosition(new THREE.Vector3()), C2 = c.getWorldPosition(new THREE.Vector3())
  girar(b, C2.sub(B2), A.clone().addScaledVector(dir, d).sub(B2))
}
