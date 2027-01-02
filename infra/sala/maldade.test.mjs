// node --test infra/sala/maldade.test.mjs: the Pista da maldade in the room: who leaves what, the lives, the score and who hears what.

import assert from "node:assert/strict"
import { test } from "node:test"
import { POR_RODADA, RODADAS, TURMA_MAX } from "./maldade.mjs"
import { montar, serve, TIPOS } from "./maldade-regras.mjs"
import * as M from "./motor.mjs"
import { criarSala, lojaNaMemoria } from "./sala.mjs"

const recusa = (codigo) => (e) => e instanceof M.Recusa && e.message === codigo
const semente = (s = 1) => () => ((s = (s * 16807) % 2147483647), s / 2147483647)
const r = (j, login, dado, em = 100) => M.responder(j, login, { jogo: "g", rodada: j.rodada, ...dado }, em, semente(3))
const NOMES = ["ana", "bia", "caio", "duda", "edu", "fe"]
const abrir = (nomes = NOMES, mais = {}) => M.abrir({ id: "g", jogo: "maldade", inscritos: ["luan", ...nomes], lutadores: ["luan"], ...mais }, 0)
const armando = (nomes) => M.comecar(abrir(nomes), 0, semente(7))
const correndo = (nomes) => M.fechar(armando(nomes), 0, semente(5))
const soma = (o) => Object.values(o).reduce((a, b) => a + b, 0)
const livre = (j, tipo) => montar(j.roteiro).lugares.find((l) => serve(l, tipo) && !j.armadilhas.some((a) => a.lugar === l.id))

test("called by the arcade's vote, it's Luan who runs when he's in the room, and somebody is picked when he isn't", () => {
  const voto = (inscritos) => M.abrir({ id: "g", jogo: "maldade", inscritos, lutadores: [] }, 0)
  const j = voto(["ana", "muanlartins", "bia"])
  assert.deepEqual([j.corre, j.turma.map((p) => p.login)], ["muanlartins", ["ana", "bia"]])
  assert.equal(voto(["ana", "bia"]).corre, null)
  assert.throws(() => M.comecar(voto(["ana", "bia"]), 0, semente(7)), M.Recusa)
})
test("whoever is on the page is in, the runner is the one picked, and may be changed before it starts", () => {
  let j = abrir()
  assert.deepEqual([j.corre, j.turma.map((p) => p.login)], ["luan", NOMES])
  j = M.mexer(j, { faz: "corre", login: "ana" }, 0)
  assert.equal(j.corre, "ana")
  assert.ok(j.turma.some((p) => p.login === "luan") && !j.turma.some((p) => p.login === "ana"))
  assert.equal(r(j, "ana", { pronto: true }).pronto, true)
  j = r(j, "ana", { pronto: false }) // only watching
  assert.equal(j.corre, null)
  assert.throws(() => M.comecar(j, 0, semente()), recusa("vazia"))
  assert.throws(() => M.mexer(armando(), { faz: "corre", login: "ana" }, 0), recusa("fase"))
  assert.equal(M.chegar(abrir([]), "zeca").turma.length, 1)
  const muitos = Array.from({ length: 30 }, (_, i) => `v${i}`)
  assert.equal(abrir(muitos).turma.length, TURMA_MAX)
})

test("a round brings twelve traps whoever they are; a crowd takes turns", () => {
  assert.equal(soma(armando(["ana"]).faltam), 3)
  assert.equal(soma(armando(NOMES).faltam), POR_RODADA)
  const muitos = Array.from({ length: 18 }, (_, i) => `v${i}`)
  let j = armando(muitos)
  const primeiros = Object.keys(j.faltam)
  assert.equal(primeiros.length, POR_RODADA)
  j = M.fechar(j, 0, semente(5))
  assert.equal(j.armadilhas.length, POR_RODADA)
  j = M.mostrar(r(j, "luan", { chegou: true, vida: 0, resta: 9000, sala: 5 }), 0)
  assert.equal(j.fase, "armando")
  assert.equal(Object.keys(j.faltam).filter((l) => !primeiros.includes(l)).length, 6, "who didn't leave one goes first")
})

test("each leaves theirs where it fits, and the last one sets the run off", () => {
  let j = armando(["ana", "bia", "caio", "duda"])
  const l = livre(j, "espinho")
  j = r(j, "ana", { lugar: l.id, tipo: "espinho" })
  assert.deepEqual([j.armadilhas[0].dono, j.armadilhas[0].rodada, j.faltam.ana], ["ana", 1, 2])
  assert.throws(() => r(j, "bia", { lugar: l.id, tipo: "falso" }), recusa("ocupado"))
  assert.throws(() => r(j, "bia", { lugar: livre(j, "martelo").id, tipo: "espinho" }), recusa("valor"))
  assert.throws(() => r(j, "bia", { lugar: "9-9-9", tipo: "espinho" }), recusa("valor"))
  assert.throws(() => r(j, "zeca", { lugar: l.id, tipo: "espinho" }), recusa("torcida"))
  assert.throws(() => r(j, "ana", { lugar: livre(j, "espinho").id, tipo: "espinho" }, j.fecha + 9000), recusa("fechou"))
  let n = 0
  while (j.fase === "armando") {
    const quem = Object.keys(j.faltam)[0]
    const tipo = Object.keys(TIPOS)[n++ % 6]
    const onde = livre(j, tipo)
    if (onde) j = r(j, quem, { lugar: onde.id, tipo, lado: 1 })
  }
  assert.deepEqual([j.fase, j.armadilhas.length, j.turma.map((p) => p.postas)], ["correndo", 12, [3, 3, 3, 3]])
})

test("deaths and assists count once, lives run out, and the crowd has the podium", () => {
  let j = correndo()
  const [a, b] = ["ana", "bia"]
  j = r(j, "luan", { morte: { dono: a, ajuda: b }, vida: 0, resta: 70_000, sala: 1 })
  assert.throws(() => r(j, "luan", { morte: { dono: a }, vida: 0, resta: 70_000 }), recusa("repetida"))
  assert.deepEqual(j.turma.slice(0, 2).map((p) => [p.mortes, p.passes]), [[1, 0], [0, 1]])
  j = r(j, "luan", { morte: { dono: null }, vida: 1, resta: 75_000, sala: 1 })
  assert.deepEqual([j.vidas, j.resta], [8, 70_000], "the clock never goes back")
  assert.throws(() => r(j, "ana", { chegou: true, vida: 2 }), recusa("fechou"))
  while (j.fase === "correndo") j = r(j, "luan", { morte: { dono: "caio" }, vida: j.vida, resta: 1000 })
  assert.deepEqual([j.fase, j.vidas, M.paraOJogador(j, "ana", 0).venceu], ["acabou", 0, null])
  j = M.mostrar(j, 0)
  assert.deepEqual(j.podio.slice(0, 3).map((p) => [p.login, p.lugar]), [["caio", 1], ["ana", 2], ["bia", 3]])
  assert.deepEqual(j.podio.at(-1), { login: "luan", lugar: null, passou: 0 })
  assert.equal(M.paraOJogador(j, "ana", 0).venceu, false)
})

test("across in every round, the runner wins; out of time, they don't", () => {
  let j = correndo()
  for (let n = 1; n < RODADAS; n++) {
    j = M.mostrar(r(j, "luan", { chegou: true, vida: j.vida, resta: 5000 }), 0)
    assert.deepEqual([j.fase, j.rodada, j.resta], ["armando", n + 1, 80_000])
    j = M.fechar(j, 0, semente(n))
  }
  assert.deepEqual([j.armadilhas.length, j.vidas], [48, 16])
  const venceu = M.mostrar(r(j, "luan", { chegou: true, vida: j.vida, resta: 5000 }), 0)
  assert.deepEqual([venceu.fase, venceu.podio[0]], ["fim", { login: "luan", lugar: 1, passou: 4 }])
  const tempo = M.mostrar(r(j, "luan", { tempo: true, vida: j.vida, resta: 0 }), 0)
  assert.ok(tempo.podio.every((p) => p.lugar === null), "nobody got him: the crowd wins, nobody in it")
})

test("the runner doesn't see the new traps before the run", () => {
  let j = armando()
  j = r(j, "ana", { lugar: livre(j, "espinho").id, tipo: "espinho" })
  assert.deepEqual([M.paraOJogador(j, "luan", 0).armadilhas.length, M.paraOJogador(j, "bia", 0).armadilhas.length, M.paraOPalco(j, 0).armadilhas.length], [0, 1, 1])
})

test("out of the game, their traps stay; another login takes everything along", () => {
  let j = correndo()
  const dele = j.armadilhas.filter((a) => a.dono === "ana").length
  j = M.mexer(j, { faz: "tirar", login: "ana" }, 0)
  assert.equal(j.armadilhas.filter((a) => a.dono === "ana").length, dele)
  j = M.trocarLogin(j, "bia", "bianca")
  assert.ok(j.armadilhas.some((a) => a.dono === "bianca") && j.turma.some((p) => p.login === "bianca"))
  assert.equal(M.trocarLogin(j, "luan", "lu").corre, "lu")
})

test("the room: the tape only to the screen, where he is to the crowd, a tomato only to the runner", async () => {
  const ouviu = new Map()
  const sala = criarSala({ loja: lojaNaMemoria(), enviar: async (id, m) => (ouviu.set(id, [...(ouviu.get(id) ?? []), m]), true), usuario: async (t) => ({ login: t }), chave: (c) => c === "k", agora: () => 1000, sorte: semente(4) })
  await sala.receber("tela", { t: "palco", chave: "k" })
  for (const l of ["luan", "ana", "bia"]) await sala.receber(l, { t: "entrar", token: l })
  await sala.receber("tela", { t: "acao", acao: "abrir", id: "g", jogo: "maldade", lutadores: ["luan"], vidas: 5 })
  const ultimo = (id) => ouviu.get(id).filter((m) => m.t === "jogo").at(-1).jogo
  assert.deepEqual([ultimo("tela").vidas, ultimo("luan").corro, ultimo("ana").corro], [5, true, false])
  await sala.receber("tela", { t: "acao", acao: "comecar", jogo: "g", rodada: 0 })
  await sala.receber("tela", { t: "acao", acao: "fechar", jogo: "g", rodada: 1 })
  assert.equal(ultimo("ana").fase, "correndo")
  ouviu.clear()
  const g = { jogo: "g", rodada: 1 }
  await sala.receber("luan", { t: "corre", ...g, lote: { v: 0, i: 0 }, onde: [3, 1, 79] })
  await sala.receber("ana", { t: "corre", ...g, lote: { v: 0, i: 9 } })
  await sala.receber("ana", { t: "tomate", ...g, x: 5 })
  await sala.receber("luan", { t: "tomate", ...g, x: 5 })
  assert.deepEqual(Object.fromEntries([...ouviu].map(([k, l]) => [k, l.map((m) => m.t)])), { tela: ["corre"], ana: ["onde"], bia: ["onde"], luan: ["tomate"] })
  assert.deepEqual([ouviu.get("luan")[0].login, ouviu.get("ana")[0].onde], ["ana", [3, 1, 79]])
})
