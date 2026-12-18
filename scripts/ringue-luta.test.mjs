// The Ringue's fight (public/stream/ringue/luta.js): fair odds, a fight that always ends, the same seed the same fight.
import { test } from "node:test"
import assert from "node:assert/strict"
import { chances, simular, escolherLuta } from "../public/stream/ringue/luta.js"

test("o apoio mexe nas chances só até 70/30", () => {
  assert.deepEqual(chances({ a: 0, b: 0 }), { a: 0.5, b: 0.5 })
  assert.ok(Math.abs(chances({ a: 100, b: 0 }).a - 0.7) < 1e-9)
  assert.ok(Math.abs(chances({ a: 0, b: 100 }).a - 0.3) < 1e-9)
  const c = chances({ a: 300, b: 100 })
  assert.ok(c.a > 0.5 && c.a < 0.7)
})

test("toda luta termina, com um fim e eventos em ordem", () => {
  for (let s = 1; s <= 300; s++) {
    const l = simular(s, { duracao: 40 })
    assert.ok(["nocaute", "pontos", "empate"].includes(l.como))
    assert.equal(l.eventos.at(-1).tipo, "fim")
    for (let i = 1; i < l.eventos.length; i++) assert.ok(l.eventos[i].t >= l.eventos[i - 1].t - 1e-9)
  }
})

test("a mesma semente dá a mesma luta", () => {
  assert.deepEqual(simular(42), simular(42))
  assert.deepEqual(escolherLuta({ semente: 7, tentativas: 60 }).eventos, escolherLuta({ semente: 7, tentativas: 60 }).eventos)
})

test("o vencedor é o do sorteio, que segue as chances", () => {
  let a = 0
  const N = 300
  for (let s = 1; s <= N; s++) {
    const l = escolherLuta({ semente: s, apoio: { a: 100, b: 0 }, tentativas: 40, duracao: 30 })
    assert.equal(l.vencedor, l.sorteio.vencedor)
    if (l.vencedor === "a") a++
  }
  assert.ok(a / N > 0.6 && a / N < 0.8, `a venceu ${a} de ${N}`)
})
