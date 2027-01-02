import assert from "node:assert/strict"
import { test } from "node:test"
import { doFim, doPosJogo, porPartida } from "../public/stream/jogadas-escolha.js"

let n = 0
const l = (x) => ({ url: "u", em: ++n * 1000, tipo: "gol", ...x })
const ids = (lista) => lista.map((x) => x.id)

test("the end of the live: his own, goals by speed, in the order they happened", () => {
  const dia = [l({ id: "a", meu: true, kmh: 50 }), l({ id: "b", meu: true, tipo: "defesa" }), l({ id: "c", meu: true, kmh: 120 }), l({ id: "d", meu: false, kmh: 200 }), l({ id: "e", campeonato: "X", kmh: 200 })]
  assert.deepEqual(ids(doFim(dia, 2)), ["a", "c"])
  assert.deepEqual(ids(doFim(dia, 5)), ["a", "b", "c"])
})
test("a day without his: the team's, never the other side's nor a demolition", () => {
  assert.deepEqual(ids(doFim([l({ id: "a", meu: false }), l({ id: "b", deles: true }), l({ id: "c", tipo: "demolicao" })])), ["a"])
})
test("his say: pinned plays all go in, whatever they are; taken out ones leave their place to the next", () => {
  const dia = [l({ id: "a", meu: true, kmh: 90, fim: "nunca" }), l({ id: "b", meu: true, kmh: 80 }), l({ id: "c", meu: true, kmh: 70 }), l({ id: "d", campeonato: "X", fim: "sempre" })]
  assert.deepEqual(ids(doFim(dia, 2)), ["b", "d"])
  assert.deepEqual(ids(doFim(dia.map((x) => ({ ...x, fim: "sempre" })), 2)), ["a", "b", "c", "d"])
  assert.deepEqual(doFim(dia, 0), [])
})
test("the post-game: the saves go out first, then the oldest goals, never a pinned one", () => {
  const p = [l({ id: "g1" }), l({ id: "s1", tipo: "defesa", pos: "sempre" }), l({ id: "s2", tipo: "defesa" }), l({ id: "g2" }), l({ id: "g3", pos: "nunca" }), l({ id: "x", tipo: "demolicao" })]
  assert.deepEqual(ids(doPosJogo(p)), ["g1", "s1", "s2", "g2"])
  assert.deepEqual(ids(doPosJogo(p, 2)), ["s1", "g2"])
  assert.deepEqual(ids(doPosJogo(p.map((x) => ({ ...x, pos: "sempre" })), 2)).length, 5)
})
test("by match: a viewers' match by its id, his by the game's, old marks by number and time", () => {
  const t = (min, x) => ({ url: "u", tipo: "gol", em: min * 60000, ...x })
  const g = porPartida([
    t(0, { id: 1, campeonato: "A" }), t(1, { id: 2, campeonato: "B" }), t(2, { id: 3, campeonato: "A" }),
    t(10, { id: 4, partida: 1, modo: "2v2" }), t(12, { id: 5, partida: 1, modo: "2v2" }), t(30, { id: 6, partida: 1, modo: "2v2" }),
    t(40, { id: 7, partida: 2, jogo: "J", modo: "Partida privada" }), t(48, { id: 8, partida: 2, jogo: "J", modo: "Partida privada" }),
  ])
  assert.deepEqual(g.map((x) => ids(x.lances)), [[7, 8], [6], [4, 5], [2], [1, 3]])
  assert.equal(g[0].privada, true)
  assert.equal(g.at(-1).campeonato, true)
})
