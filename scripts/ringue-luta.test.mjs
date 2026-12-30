// The Ringue's fight (public/stream/ringue/luta.js): fair odds, even styles, a fight that always ends, short hot
// rounds, the same seed the same fight.
import { test } from "node:test"
import assert from "node:assert/strict"
import { ateOFim, chances, criarLuta, ESTILOS, estiloDe, PODERES, simular } from "../public/stream/ringue/luta.js"

const IDS = Object.keys(ESTILOS)
/** A whole planned fight: { rounds: each bell's plan, eventos, fim, L }. */
function jogar(semente, { apoio = () => ({ a: 0, b: 0 }), gas = () => null, tentativas = 40, ...o } = {}) {
  const L = criarLuta({ semente, estilos: { a: IDS[semente % 5], b: IDS[(semente * 3 + 1) % 5] }, ...o })
  const planos = []
  do planos.push(ateOFim(L.planejar({ apoio: apoio(L.round), gas: gas(L.round), tentativas })))
  while (!planos.at(-1).fim)
  return { planos, eventos: L.eventos, fim: planos.at(-1).fim, L }
}

test("o apoio mexe nas chances só até 70/30", () => {
  assert.deepEqual(chances({ a: 0, b: 0 }), { a: 0.5, b: 0.5 })
  assert.ok(Math.abs(chances({ a: 100, b: 0 }).a - 0.7) < 1e-9)
  assert.ok(Math.abs(chances({ a: 0, b: 100 }).a - 0.3) < 1e-9)
  const c = chances({ a: 300, b: 100 })
  assert.ok(c.a > 0.5 && c.a < 0.7)
})

test("toda luta termina, com um fim e eventos em ordem", () => {
  for (let s = 1; s <= 60; s++) {
    const { eventos, planos } = jogar(s, { rounds: 1 + (s % 5) })
    assert.equal(eventos.at(-1).tipo, "fim")
    assert.equal(eventos.filter((e) => e.tipo === "sino").length, planos.length)
    const golpes = [...eventos].sort((x, y) => x.t - y.t)
    assert.deepEqual(golpes.map((e) => e.t), eventos.map((e) => e.t))
  }
})

test("a mesma semente e o mesmo apoio dão a mesma luta", () => {
  assert.deepEqual(simular(42), simular(42))
  assert.deepEqual(jogar(7).eventos, jogar(7).eventos)
})

test("o vencedor é o do sorteio, que segue as chances", () => {
  let a = 0
  const N = 130
  for (let s = 1; s <= N; s++) {
    const { fim, L } = jogar(s * 97, { apoio: () => ({ a: 100, b: 0 }), tentativas: 20 })
    assert.equal(fim.vencedor, L.u < 0.7 ? "a" : "b")
    if (fim.vencedor === "a") a++
  }
  assert.ok(a / N > 0.58 && a / N < 0.82, `a venceu ${a} de ${N}`)
})

test("o apoio que chega durante a luta ainda vale, até o último gongo", () => {
  // all of it behind a at first, all behind b by the last round: only the last odds count
  let viradas = 0
  for (let s = 1; s <= 80; s++) {
    const { planos, fim, L } = jogar(s, { apoio: (round) => (round === 1 ? { a: 100, b: 0 } : { a: 0, b: 100 }), tentativas: 20 })
    const c = planos.length === 1 ? 0.7 : 0.3
    assert.equal(fim.vencedor, L.u < c ? "a" : "b")
    if (planos.length > 1 && L.u > 0.3 && L.u < 0.7) viradas++
  }
  assert.ok(viradas > 6)
})

test("os estilos são equilibrados", () => {
  const N = 170
  for (const a of IDS) {
    let ganhou = 0
    let lutas = 0
    for (const b of IDS) {
      if (a === b) continue
      for (let s = 1; s <= N; s++) {
        const l = simular(s * 7919 + IDS.indexOf(b), { estilos: { a, b } })
        if (!l.vencedor) continue
        lutas++
        if (l.vencedor === "a") ganhou++
      }
    }
    assert.ok(Math.abs(ganhou / lutas - 0.5) < 0.06, `${a} ganhou ${((100 * ganhou) / lutas).toFixed(1)}%`)
  }
})

test("rounds de 30 s quentes: golpes, especiais dos dois e quem perde também bate", () => {
  let golpes = 0
  let ativo = 0
  let parte = 0
  let especiais = 0
  const fins = new Set()
  const N = 24
  for (let s = 1; s <= N; s++) {
    const { eventos, fim, planos } = jogar(s * 13, { tentativas: 60 })
    fins.add(fim.como)
    for (const e of eventos) {
      if (e.tipo === "golpe") golpes++
      if (e.tipo === "especial") especiais++
      if (e.tipo === "contagem") ativo -= 0.62
    }
    for (const p of planos) ativo += p.eventos.at(-1).t - p.eventos[0].t
    const { F } = planos.at(-1)
    parte += F[fim.vencedor === "a" ? "b" : "a"].dano / (F.a.dano + F.b.dano)
  }
  assert.ok(golpes / ativo > 2, `${(golpes / ativo).toFixed(2)} golpes por segundo`)
  assert.ok(parte / N > 0.42, `quem perde deu ${((100 * parte) / N).toFixed(0)}% do dano`)
  assert.ok(especiais / N > 2)
  assert.deepEqual([...fins].sort(), ["nocaute", "pontos"])
})

test("quem fez mais barulho começa com o especial pronto", () => {
  const { eventos } = jogar(5, { gas: (round) => (round === 2 ? "b" : null) })
  const sino = eventos.find((e) => e.tipo === "sino" && e.round === 2)
  assert.equal(sino.gas.b, 100)
})

test("o estilo de cada login é sempre o mesmo, e cada estilo tem o seu especial", () => {
  assert.equal(estiloDe("neilahm"), estiloDe("neilahm"))
  const usados = new Set(Array.from({ length: 200 }, (_, i) => estiloDe(`pessoa_${i}`)))
  assert.equal(usados.size, IDS.length)
  assert.equal(new Set(IDS.map((id) => ESTILOS[id].poder)).size, IDS.length)
  for (const id of IDS) assert.ok(PODERES[ESTILOS[id].poder])
})
