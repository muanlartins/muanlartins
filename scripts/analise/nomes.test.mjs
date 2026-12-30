// node --test scripts/analise/nomes.test.mjs: the table's name plates never cover each other nor a car.
import assert from "node:assert/strict"
import test from "node:test"
import { resolver } from "../../public/stream/analise/nomes.js"
const placas = (carros, w = 150) => carros.map(([cx, cy], i) => ({ cx, cy, x: cx, y: cy - 66, w: w + i * 7, h: 38 }))
const cobertas = (ps) => {
  let n = 0
  ps.forEach((p, i) => ps.slice(i + 1).forEach((q) => { if (Math.abs(p.x - q.x) < (p.w + q.w) / 2 - 1 && Math.abs(p.y - q.y) < (p.h + q.h) / 2 - 1) n++ }))
  return n
}
test("spread out, each stays over its car", () => {
  for (const p of resolver(placas([[400, 500], [900, 500], [1400, 700]]))) {
    assert.ok(Math.abs(p.x - p.cx) < 3 && Math.abs(p.y - (p.cy - 66)) < 6)
  }
})
test("six cars in the same goal: no plate over another", () => {
  let s = 7
  const acaso = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let v = 0; v < 200; v++) {
    const ps = placas(Array.from({ length: 6 }, () => [1450 + acaso() * 220, 420 + acaso() * 160]))
    for (let q = 0; q < 6; q++) resolver(ps)
    assert.equal(cobertas(ps), 0, `round ${v}`)
    for (const p of ps) assert.ok(p.x - p.w / 2 >= 23 && p.x + p.w / 2 <= 1897 && p.y - p.h / 2 >= 115)
  }
})
test("a still picture stays still", () => {
  const ps = placas([[1500, 500], [1520, 510], [1540, 500], [1510, 540]])
  for (let q = 0; q < 40; q++) resolver(ps)
  const antes = ps.map((p) => [p.x, p.y])
  resolver(ps)
  ps.forEach((p, i) => assert.ok(Math.hypot(p.x - antes[i][0], p.y - antes[i][1]) < 1.5))
})
