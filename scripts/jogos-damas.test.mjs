// The draughts' camera: node --test scripts/jogos-damas.test.mjs
import assert from "node:assert/strict"
import test from "node:test"
import { criarDiretor } from "../public/stream/jogos/damas/diretor.js"

/** Looks every half second from `de` to `ate` (seconds); gives back every cut. */
function passa(d, e, de, ate) {
  const cortes = []
  for (let t = de; t <= ate; t += 0.5) {
    const v = d.olhar(typeof e === "function" ? e(t) : e, t * 1000)
    if (v) cortes.push([t, v.plano])
  }
  return cortes
}
const novo = () => {
  const d = criarDiretor()
  d.abrir({ n: 0 }, 0)
  return d
}

test("a long think goes from the table to the face, the board from above and back to the table", () => {
  const planos = passa(novo(), { n: 0, tomou: 0 }, 0, 60).map((c) => c[1])
  assert.deepEqual(planos.slice(0, 5), ["mesa", "rosto", "mesa", "cima", "mesa"])
})
test("it never leaves while a hand is moving, and a big take or a crown is seen from the table", () => {
  const d = novo()
  passa(d, { n: 0, tomou: 0 }, 0, 6)
  assert.deepEqual(passa(d, { n: 0, tomou: 0, ocupado: true }, 6, 60), [])
  for (const e of [{ n: 1, tomou: 2 }, { n: 1, tomou: 0, coroou: true }]) {
    const x = novo()
    let t = 5
    while (["mesa", "praca"].includes(x.plano) && t < 200) x.olhar({ n: 0, tomou: 0 }, (t += 0.5) * 1000)
    assert.ok(t < 200)
    x.olhar({ ...e, ocupado: true }, (t + 0.5) * 1000)
    assert.equal(x.plano, "mesa")
  }
})
test("the face is left at once when they move", () => {
  const d = novo()
  let t = 0
  while (d.plano !== "rosto" && t < 200e3) d.olhar({ n: 0, tomou: 0 }, (t += 500))
  assert.deepEqual(d.olhar({ n: 1, tomou: 0, ocupado: true }, t + 500), { plano: "mesa", seg: 0 })
})
test("short of time it stays where the board's seen", () => {
  const d = novo()
  const cortes = passa(d, (t) => ({ n: Math.floor(t / 2), tomou: 1, pouco: true }), 1, 60)
  assert.deepEqual(cortes, [[1, "mesa"]])
})
