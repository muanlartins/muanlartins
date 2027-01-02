import assert from "node:assert/strict"
import test from "node:test"
import { criarDiretor } from "../../../public/stream/xadrez/diretor.js"

const S = 1000
/** A game told move by move: `jogo.lance({captura, xeque}, t)`, `jogo.passa(de, ate)` every half second. */
function partida(extra = {}) {
  const d = criarDiretor(), cortes = []
  let e = { partida: 1, fase: "jogando", lances: [], xeque: false, relogio: { w: { ms: 300e3 }, b: { ms: 300e3 } }, ...extra }
  const ver = (t) => { const v = d.olhar(e, t); if (v) cortes.push([t / S, v.plano]); return v }
  return {
    cortes, d, ver,
    lance(l, t) { e = { ...e, xeque: !!l.xeque, lances: [...e.lances, l] }; return ver(t) },
    muda(m, t) { e = { ...e, ...m }; return ver(t) },
    passa(de, ate) { for (let t = de; t <= ate; t += 500) ver(t) },
  }
}

test("opens in the square, then stays on the board for ordinary moves", () => {
  const p = partida()
  p.ver(0); p.passa(500, 8 * S)
  for (let i = 0; i < 20; i++) { p.lance({ captura: i % 5 ? null : "p" }, (9 + i * 3) * S); p.passa((9 + i * 3) * S + 500, (11.5 + i * 3) * S) }
  assert.deepEqual(p.cortes.map((c) => c[1]), ["praca", "2d"])
})
test("a big capture is seen at the table, its hand a little late, and the board comes back", () => {
  const p = partida()
  p.ver(0); p.passa(500, 8 * S)
  for (let i = 0; i < 8; i++) p.lance({}, (9 + i * 3) * S)
  const v = p.lance({ captura: "q" }, 34 * S)
  assert.equal(v.plano, "mesa"); assert.ok(v.espera > 0)
  p.passa(34.5 * S, 41 * S)
  assert.equal(p.d.plano, "2d")
  assert.equal(p.lance({ captura: "r" }, 42 * S), null, "not again right after")
})
test("little time on a clock: straight back to the board, and it stays", () => {
  const p = partida()
  p.ver(0)
  p.muda({ relogio: { w: { ms: 25e3 }, b: { ms: 90e3 } } }, 2 * S)
  assert.equal(p.d.plano, "2d")
  p.lance({ captura: "q", xeque: true }, 60 * S); p.passa(61 * S, 90 * S)
  assert.equal(p.d.plano, "2d")
})
test("with no clocks read, moves on top of each other count as little time", () => {
  const p = partida({ relogio: { w: null, b: null } })
  p.ver(0); p.passa(500, 30 * S)
  p.lance({}, 40 * S); p.passa(40.5 * S, 45 * S)
  for (let i = 0; i < 9; i++) p.lance({}, (70 + i) * S)
  assert.equal(p.lance({ captura: "q" }, 79 * S), null)
})
test("a long think: the face, later the square; the move made there is seen before the board", () => {
  const p = partida()
  p.ver(0); p.passa(500, 8 * S); p.lance({}, 25 * S); p.passa(25.5 * S, 75 * S)
  assert.deepEqual(p.cortes.slice(2).map((c) => c[1]).slice(0, 4), ["rosto", "2d", "praca", "2d"])
  const q = partida()
  q.ver(0); q.passa(500, 8 * S); q.lance({}, 25 * S); q.passa(25.5 * S, 37.5 * S)
  assert.equal(q.d.plano, "rosto")
  q.lance({}, 38 * S); q.passa(38.5 * S, 40 * S)
  assert.equal(q.d.plano, "rosto"); q.passa(40.5 * S, 43 * S); assert.equal(q.d.plano, "2d")
})
test("a run of moves doesn't keep it at the table", () => {
  const p = partida()
  p.ver(0); p.passa(500, 8 * S)
  for (let i = 0; i < 9; i++) p.lance({}, (9 + i * 2) * S)
  p.lance({ xeque: true }, 30 * S)
  for (let t = 31; t < 38; t += 1.4) { p.lance({}, t * S); p.ver(t * S + 500) }
  assert.equal(p.d.plano, "2d")
})
test("the end: the table, the circle, the board; waiting: the square", () => {
  const p = partida()
  p.ver(0); p.passa(500, 8 * S); p.lance({}, 9 * S); p.muda({ fase: "fim" }, 12 * S); p.passa(12.5 * S, 40 * S)
  assert.deepEqual(p.cortes.slice(2).map((c) => c[1]), ["mesa", "praca", "2d"])
  p.muda({ fase: "nenhuma" }, 41 * S); assert.equal(p.d.plano, "praca")
})
