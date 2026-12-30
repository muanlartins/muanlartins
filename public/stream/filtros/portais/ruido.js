// The random table behind the shaders' `poeira`: 256 x 256 values, wrapping round.
// Shared with the page so both read the same noise (relampagos.js).
const N = 256
let n = 9
export const tabela = Float32Array.from({ length: N * N }, () => {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 | 0
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296
})

export function poeira(x, y) {
  const i = Math.floor(x), j = Math.floor(y)
  let u = x - i, v = y - j
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  const em = (a, b) => tabela[(b & 255) * N + (a & 255)]
  return (em(i, j) * (1 - u) + em(i + 1, j) * u) * (1 - v) + (em(i, j + 1) * (1 - u) + em(i + 1, j + 1) * u) * v
}

let textura
export function criarRuido(THREE) {
  if (textura) return textura
  textura = new THREE.DataTexture(Uint16Array.from(tabela, THREE.DataUtils.toHalfFloat), N, N, THREE.RedFormat, THREE.HalfFloatType)
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping
  textura.minFilter = textura.magFilter = THREE.LinearFilter
  textura.needsUpdate = true
  return textura
}
