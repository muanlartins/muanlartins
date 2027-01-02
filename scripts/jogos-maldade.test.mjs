// node --test scripts/jogos-maldade.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { LARGO, ALTO, PASSO, SALAS, TIPOS, VOO, arco, montar, pisoEm, por, serve, sortear, nascer, passo } from "../public/stream/jogos/maldade/regras.js"
import * as Regras from "../public/stream/jogos/maldade/regras.js"
import { criarGravador, criarLeitor } from "../public/stream/jogos/maldade/fita.js"
import { criarRobo } from "../public/stream/jogos/maldade/robo.js"

const { caminho, passa, completar } = criarRobo(Regras)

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
  const p = montar(Object.keys(SALAS))
  p.roteiro.forEach((n, s) => assert.ok(caminho(p, s), n))
})
test("standing still is safe, and a hole is his own fault", () => {
  const p = montar()
  const j = nascer()
  correr(p, j, parado, 3)
  assert.equal(j.morto, null)
  assert.equal(j.y, 1)
  correr(p, j, { ...parado, dx: 1 }, 4)
  assert.deepEqual([j.morto.como, j.morto.dono, j.morto.ajuda], ["queda", null, null])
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
    let p = montar(Object.keys(SALAS))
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
  const limpa = montar(Object.keys(SALAS))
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
test("a tomato never kills: dizzy for a moment, then his again; off its mark, nothing", () => {
  const p = montar()
  const tom = [{ id: 1, dono: "ana", x: 2, y: 1, t: 0.2 }]
  const corre = (x) => {
    const j = { ...nascer(), x }
    const ev = []
    for (let i = 0; i < 3 / PASSO; i++) ev.push(...passo(p, j, parado, i * PASSO, 0, tom))
    return [j, ev.filter((e) => e === "tomate").length]
  }
  const [j, n] = corre(1.9)
  assert.equal(n, 1)
  assert.ok(!j.morto && j.chao && j.tonto <= 0)
  assert.equal(corre(4)[1], 0)
  assert.ok(VOO > 0.9, "time to see the mark and get out")
})
test("a spring into someone's trap: theirs, with the spring's assist; alone with its owner's, no assist", () => {
  // over the largada's floor: the spring at 4 throws forward; whatever partner its arc finds must die so
  const livre = por(montar(), { lugar: "0-4-1", tipo: "mola", dono: "ana", lado: 1 })
  let achou = 0
  for (const l of livre.lugares.filter((l) => l.sala === 0))
    for (const tipo of ["serra", "martelo", "espinho"]) {
      const p = por(livre, { lugar: l.id, tipo, dono: "bia" })
      if (p === livre) continue
      const { parceiros } = arco(p, p.armadilhas[0])
      if (!parceiros.length) continue
      achou++
      assert.equal(parceiros[0].dono, "bia")
      let visto = false
      for (let t0 = 0; t0 < 2.4 && !visto; t0 += 0.1) {
        const j = { ...nascer(), x: 4.5 }
        correr(p, j, parado, 1.6, t0)
        if (j.morto?.dono === "bia") visto = true, assert.deepEqual(j.morto.ajuda, { tipo: "mola", dono: "ana" })
      }
      assert.ok(visto, `${l.id} ${tipo}`)
      const so = { ...p, armadilhas: p.armadilhas.map((a) => ({ ...a, dono: "ana" })) }
      for (let t0 = 0; t0 < 2.4; t0 += 0.1) {
        const j = { ...nascer(), x: 4.5 }
        correr(so, j, parado, 1.6, t0)
        assert.ok(!j.morto?.ajuda)
      }
    }
  assert.ok(achou >= 2, `partners found: ${achou}`)
})
test("another track each game, the ends always the same", () => {
  const r = new Set()
  for (let i = 0; i < 40; i++) {
    const l = sortear()
    assert.equal(l.length, 6)
    assert.equal(new Set(l).size, 6)
    assert.deepEqual([l[0], l[5]], ["largada", "chegada"])
    r.add(l.join())
  }
  assert.ok(r.size > 10)
})
test("the floor seen from above", () => {
  const p = montar()
  assert.equal(pisoEm(p, 1.5), 1)
  assert.equal(pisoEm(p, 5.5), null)
})

/** The robot's run through room 0, step by step: f(j, e, t) before each one. → how it ended. */
function correrComo(pista, f) {
  const plano = caminho(pista, 0)
  const j = nascer()
  let t = 3.7
  plano.forEach((m) => {
    for (let i = 0; i < 12 && !j.morto; i++, t += PASSO) {
      const e = { dx: m.dx, pulo: m.b === "pula" || m.b === "segura", pulou: m.b === "pula" && !i, arrancou: m.b === "arranca" && !i }
      f(j, e, t)
      passo(pista, j, e, t)
    }
  })
  return { j, t }
}
const tocar = (pista, leitor) => {
  const j = nascer()
  let t = 0
  for (let vazios = 0; vazios < 200; ) {
    const q = leitor.proximo(PASSO)
    if (!q) {
      vazios++
      continue
    }
    if (q.lote) Object.assign(j, structuredClone(q.lote.s)), (t = q.lote.t)
    passo(pista, j, q.e, t)
    t += PASSO
  }
  return { j, t }
}
test("the tape plays the very same run, its pieces shuffled, and goes on over a lost one", () => {
  const pista = completar(montar(), ["ana", "bia", "caio", "duda", "ana", "bia"], { rodada: 1 })
  const g = criarGravador(100)
  const lotes = []
  let n = 0
  g.vida(4)
  const fim = correrComo(pista, (j, e, t) => {
    g.passo(j, e, t, 50, [])
    if (++n % 12 === 0) lotes.push(JSON.parse(JSON.stringify(g.tirar())))
  })
  const resto = g.tirar()
  if (resto) lotes.push(resto)
  assert.ok(lotes.length >= 10 && lotes.every((l) => JSON.stringify(l).length < 1500))
  for (const perdidos of [[], [5]]) {
    const leitor = criarLeitor()
    leitor.vida(4)
    for (const l of lotes.filter((l) => !perdidos.includes(l.i - 100)).sort(() => Math.random() - 0.5)) leitor.receber(l)
    leitor.receber({ ...lotes[0], v: 3 })
    const r = tocar(pista, leitor)
    assert.ok(Math.abs(r.j.x - fim.j.x) < 1e-9 && Math.abs(r.j.y - fim.j.y) < 1e-9 && Math.abs(r.t - fim.t) < 1e-9, perdidos.join())
  }
})
test("a runner's page that comes back in the same life is picked up where it is now", () => {
  const leitor = criarLeitor()
  leitor.vida(0)
  for (const [base, x] of [[10, 5], [900, 40]]) {
    const g = criarGravador(base)
    g.vida(0)
    g.passo({ ...nascer(), x }, { dx: 1, pulo: false, pulou: false, arrancou: false }, 0, 50, [])
    leitor.receber(g.tirar())
  }
  assert.equal(leitor.proximo(PASSO).lote.s.x, 5)
  let q = null
  for (let n = 0; !q && n < 200; n++) q = leitor.proximo(PASSO)
  assert.equal(q.lote.s.x, 40)
})
test("the next life is known as soon as something of it comes", () => {
  const leitor = criarLeitor()
  leitor.vida(1)
  assert.equal(leitor.depois(), Infinity)
  leitor.receber({ v: 2, i: 0, t: 0, s: nascer(), e: [2, 12], r: 40 })
  assert.equal(leitor.depois(), 2)
  assert.ok(Math.abs(leitor.tem(2) - 0.1) < 1e-9)
  assert.equal(leitor.proximo(PASSO), null)
})
