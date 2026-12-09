// Absolute Cinema's gesture (public/stream/filtros/cinema/gesto.js) on made-up hands: the meme's pose fires once it's
// held, and what a live has otherwise (one hand, fists, hands together, arms flung up, a celebration that moves) doesn't.
//   node --test scripts/cinema-gesto.test.mjs
import assert from "node:assert/strict"
import { test } from "node:test"
import { mao, pose, vigia, SEGURA, PAUSA } from "../public/stream/filtros/cinema/gesto.js"

const VA = 16 / 9

/**
 * A hand's 21 points (MediaPipe's order) in the image (x, y 0..1, y down): its wrist at (x, y), its size the wrist to
 * the middle knuckle in image heights, pointing `ang` rad from straight up, the fingers out or curled.
 */
function hand(x, y, { size = 0.12, ang = 0, aberta = true } = {}) {
  const up = { x: Math.sin(ang) / VA, y: -Math.cos(ang) }
  const side = { x: Math.cos(ang) / VA, y: Math.sin(ang) }
  const at = (along, across) => ({ x: x + (up.x * along + side.x * across) * size, y: y + (up.y * along + side.y * across) * size, z: 0 })
  const pts = [at(0, 0)]
  // Thumb (1–4), out to the side.
  for (let i = 1; i <= 4; i++) pts.push(at(0.25 * i, -0.3 - 0.18 * i))
  // Index, middle, ring, little: knuckle, then three joints, out or curled back to the palm.
  for (const across of [-0.35, -0.05, 0.22, 0.45]) {
    pts.push(at(1, across))
    for (let j = 1; j <= 3; j++) pts.push(aberta ? at(1 + 0.42 * j, across) : at(1 + [0.35, 0.3, 0.05][j - 1], across))
  }
  return pts
}

const meme = (dx = 0, dy = 0) => [hand(0.22 + dx, 0.5 + dy), hand(0.78 + dx, 0.5 + dy)]

test("a hand reads open or closed, upright or not", () => {
  assert.equal(mao(hand(0.3, 0.5), VA).aberta, true)
  assert.equal(mao(hand(0.3, 0.5, { aberta: false }), VA).aberta, false)
  assert.equal(mao(hand(0.3, 0.5), VA).emPe, true)
  assert.equal(mao(hand(0.3, 0.5, { ang: 1.4 }), VA).emPe, false)
})

test("the meme's pose is the pose", () => {
  assert.equal(pose(meme(), VA).ok, true)
  assert.equal(pose([hand(0.25, 0.55, { ang: -0.4 }), hand(0.75, 0.5, { ang: 0.4 })], VA).ok, true)
})

test("what isn't the pose", () => {
  const nao = (maos, porque) => assert.equal(pose(maos, VA).porque, porque)
  nao([hand(0.3, 0.5)], "menos de duas mãos")
  nao([hand(0.22, 0.5, { aberta: false }), hand(0.78, 0.5)], "mão fechada")
  nao([hand(0.45, 0.5), hand(0.55, 0.5)], "mãos perto")
  nao([hand(0.22, 0.95), hand(0.78, 0.95)], "mãos baixas")
  // Arms flung up to the top of the picture.
  nao([hand(0.22, 0.12), hand(0.78, 0.12)], "mãos no alto da imagem")
  nao([hand(0.22, 0.3), hand(0.78, 0.62)], "mãos desniveladas")
  nao([hand(0.22, 0.5, { ang: Math.PI }), hand(0.78, 0.5, { ang: Math.PI })], "dedos não apontam pra cima")
})

test("held still for SEGURA, it fires once, then waits PAUSA", () => {
  const v = vigia()
  let t = 0
  const disparos = []
  for (; t <= SEGURA + 600; t += 120) if (v.ver(meme(), VA, t)) disparos.push(t)
  assert.equal(disparos.length, 1)
  assert.ok(disparos[0] >= SEGURA && disparos[0] < SEGURA + 240)
  // Still held: nothing until the pause is over.
  for (; t < disparos[0] + PAUSA - 120; t += 120) assert.equal(v.ver(meme(), VA, t), false)
  let de_novo = false
  for (let fim = t + SEGURA + 600; t <= fim; t += 120) de_novo ||= v.ver(meme(), VA, t)
  assert.equal(de_novo, true)
})

test("a celebration that moves never fires", () => {
  const v = vigia()
  for (let t = 0, i = 0; t < 4000; t += 120, i++) assert.equal(v.ver(meme(0, (i % 2 ? 1 : -1) * 0.12), VA, t), false)
})

test("a moment fired by key starts the pause too", () => {
  const v = vigia()
  v.disparado(0)
  for (let t = 0; t < PAUSA - 200; t += 120) assert.equal(v.ver(meme(), VA, t), false)
})
