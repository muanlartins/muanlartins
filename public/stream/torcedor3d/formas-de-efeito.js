import * as T from "three"

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const TAU = 2 * Math.PI
export const suave = T.MathUtils.smoothstep
export const pulso = (p) => suave(p, 0, 0.2) * (1 - suave(p, 0.82, 1))
export function parte(pai, geo, cor, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: cor, side: T.DoubleSide }))
  pai.add(m)
  m.position.set(x, y, z)
  return m
}
export function ovo(pai, cor, x, y, z, rx, ry, rz) {
  const m = parte(pai, new T.SphereGeometry(1, 14, 10), cor, x, y, z)
  m.scale.set(rx, ry, rz)
  return m
}
export function curva(pai, pontos, r, cor) {
  const caminho = new T.CatmullRomCurve3(pontos.map(([x, y, z]) => v(x, y, z)))
  return parte(pai, new T.TubeGeometry(caminho, Math.max(12, pontos.length * 2), r, 6, false), cor)
}
export function aro(pai, r, esp, cor) {
  return parte(pai, new T.TorusGeometry(r, esp, 7, 36), cor)
}
export function grupo(pai) {
  const g = new T.Group()
  pai.add(g)
  return g
}
