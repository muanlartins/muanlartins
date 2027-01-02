// node --test scripts/jogos-maldade.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { LARGO, ALTO, PASSO, SALAS, TIPOS, montar, por, serve, nascer, passo } from "../public/stream/jogos/maldade/regras.js"
import { caminho, passa } from "../public/stream/jogos/maldade/robo.js"

const parado = { dx: 0, pulo: false, pulou: false, arrancou: false }
const correr = (p, j, e, seg, t = 0) => {
  const ev = []
  for (let i = 0; i < seg / PASSO; i++) ev.push(...passo(p, j, e, t + i * PASSO))
  return ev
}
test("rooms are the right size, with floor at both ends", () => {
  for (const [n, s] of Object.entries(SALAS)) {
    assert.equal(s.length, ALTO, n)
    for (const l of s) assert.equal(l.length, LARGO, n)
    assert.ok(s.at(-1).startsWith("###") && s.at(-1).endsWith("###"), n)
    s.forEach((l, i) => [...l].forEach((q, x) => q === "c" && assert.equal(s[i + 1][x], "#", `${n}: a floor place over nothing at ${x}`)))
  }
})
test("the clean track can be passed, every room", () => {
  const p = montar()
  p.roteiro.forEach((n, s) => assert.ok(caminho(p, s), n))
})
test("standing still is safe, and a hole is his own fault", () => {
  const p = montar()
  const j = nascer()
  correr(p, j, parado, 3)
  assert.equal(j.morto, null)
  assert.equal(j.y, 1)
  correr(p, j, { ...parado, dx: 1 }, 4)
  assert.deepEqual([j.morto.como, j.morto.dono], ["queda", null])
})
test("a death is the trap's owner's", () => {
  const p = por(montar(), { lugar: "0-4-1", tipo: "falso", dono: "lufe" })
  const j = nascer()
  correr(p, j, { ...parado, dx: 1 }, 0.62)
  correr(p, j, parado, 2, 0.62)
  assert.deepEqual([j.morto?.como, j.morto?.por, j.morto?.dono], ["queda", "falso", "lufe"])
  const q = por(montar(), { lugar: "0-4-1", tipo: "espinho", dono: "ana" })
  const k = nascer()
  correr(q, k, { ...parado, dx: 1 }, 0.62)
  correr(q, k, parado, 2.4, 0.62)
  assert.deepEqual([k.morto?.como, k.morto?.dono], ["espinho", "ana"])
})
test("a place takes one trap, of its own kind", () => {
  const p = por(montar(), { lugar: "0-4-1", tipo: "mola", dono: "a" })
  assert.equal(por(p, { lugar: "0-4-1", tipo: "falso", dono: "b" }), p)
  assert.equal(por(p, { lugar: "0-6-1", tipo: "martelo", dono: "b" }), p)
})
test("as many as they like: what's let in always leaves a way", { timeout: 300000 }, () => {
  let s = 7
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let jogo = 0; jogo < 2; jogo++) {
    let p = montar()
    let nao = 0
    let pior = 0
    for (const l of [...p.lugares].sort(() => r() - 0.5)) {
      const tipos = Object.keys(TIPOS).filter((k) => serve(l, k))
      const q = por(p, { lugar: l.id, tipo: tipos[Math.floor(r() * tipos.length)], dono: "x", fase: Math.floor(r() * 24) / 10 })
      const de = performance.now()
      passa(q, l.sala) ? (p = q) : nao++
      pior = Math.max(pior, performance.now() - de)
    }
    console.log(`lugares ${p.lugares.length}, postas ${p.armadilhas.length}, recusadas ${nao}, pior conta ${Math.round(pior)} ms`)
    p.roteiro.forEach((n, i) => assert.ok(caminho(p, i), n))
    assert.ok(p.armadilhas.length > p.lugares.length * 0.7)
  }
})
test("every trap can really get him: on the floor by it or in a jump from there, at some moment", () => {
  const limpa = montar()
  for (const l of limpa.lugares)
    for (const tipo of Object.keys(TIPOS).filter((k) => serve(l, k) && k !== "mola" && k !== "falso")) {
      const p = por(limpa, { lugar: l.id, tipo, dono: "x" })
      let pega = false
      for (let dx = -2; dx <= 2 && !pega; dx++)
        for (let y = ALTO - 1; y >= 0 && !pega; y--) {
          const cx = l.x + dx + (tipo === "canhao" ? 3 * (l.tipo === "l" ? -1 : 1) : 0)
          if (!p.solidos.has(cx * 64 + y) || p.solidos.has(cx * 64 + y + 1)) continue
          const j = { ...nascer(), x: cx + 0.5, y: y + 1 }
          correr(p, j, parado, 2.5)
          pega = Boolean(j.morto)
          for (let t = 0; t < 2.4 && !pega; t += 0.05)
            for (const [lado, sobe] of [[0, 0.5], [0, 1], [0, 1.4], [1, 0.5], [1, 1], [1, 1.4], [-1, 0.5], [-1, 1], [-1, 1.4]]) {
              const k = { ...nascer(), x: cx + 0.5 + lado, y: y + 1 + sobe }
              passo(p, k, parado, t)
              pega ||= Boolean(k.morto)
            }
        }
      assert.ok(pega, `${p.roteiro[l.sala]} ${l.id} ${tipo}`)
    }
})
