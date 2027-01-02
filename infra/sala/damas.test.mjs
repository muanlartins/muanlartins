// node --test infra/sala/damas.test.mjs: draughts by the Brazilian rules, and the game round them (clocks, draws, crowd).
import assert from "node:assert/strict"
import { test } from "node:test"
import { ABERTURA, VOLTA } from "./damas.mjs"
import { INICIO, jogar, lances, limite } from "./damas-regras.mjs"
import * as M from "./motor.mjs"
import { criarSala, lojaNaMemoria } from "./sala.mjs"

const recusa = (codigo) => (e) => e instanceof M.Recusa && e.message === codigo
const por = (o) => Array.from({ length: 64 }, (_, i) => o[i] ?? ".").join("")
const q = (r, c) => r * 8 + c
const r = (j, login, dado, em = ABERTURA + 100) => M.responder(j, login, { jogo: "g", rodada: j.rodada, n: j.n, ...dado }, em)
const mesa = (mais = {}) => ({ ...M.comecar(M.abrir({ id: "g", jogo: "damas", lutadores: ["ana", "bia"], minutos: 1 }, 0), 0, () => 0), ...mais })

test("the tree of moves is the Brazilian game's (the published counts)", () => {
  const conta = (casas, lado, d) => lances(casas, lado).reduce((s, l) => s + (d === 1 ? 1 : conta(jogar(casas, l).casas, 1 - lado, d - 1)), 0)
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((d) => conta(INICIO, 0, d)), [7, 49, 302, 1469, 7473, 37628])
})

test("taking: compulsory, backwards too, and the way that takes the most", () => {
  const atras = por({ [q(4, 4)]: "a", [q(3, 3)]: "b", [q(0, 0)]: "a" })
  assert.deepEqual(lances(atras, 0), [{ caminho: [q(4, 4), q(2, 2)], presas: [q(3, 3)] }])
  const maioria = por({ [q(2, 2)]: "a", [q(3, 1)]: "b", [q(3, 3)]: "b", [q(5, 5)]: "b" })
  assert.deepEqual(lances(maioria, 0), [{ caminho: [q(2, 2), q(4, 4), q(6, 6)], presas: [q(3, 3), q(5, 5)] }])
})

test("a king flies, lands anywhere past what it takes and never jumps the same piece twice", () => {
  const voa = lances(por({ [q(0, 0)]: "A", [q(3, 3)]: "b" }), 0)
  assert.deepEqual(voa.map((l) => l.caminho.at(-1)), [q(4, 4), q(5, 5), q(6, 6), q(7, 7)])
  assert.deepEqual(lances(por({ [q(0, 0)]: "A", [q(3, 3)]: "b", [q(4, 4)]: "b" }), 0).every((l) => !l.presas.length), true)
  for (const l of lances(por({ [q(0, 0)]: "A", [q(2, 2)]: "b", [q(4, 6)]: "b", [q(6, 4)]: "b", [q(5, 1)]: "b" }), 0)) assert.equal(new Set(l.presas).size, l.presas.length)
})

test("a man is crowned only where its move ends", () => {
  // through the last row and back out: still a man
  const passa = por({ [q(5, 1)]: "a", [q(6, 2)]: "b", [q(6, 4)]: "b" })
  const l = lances(passa, 0)
  assert.deepEqual(l.map((x) => x.caminho), [[q(5, 1), q(7, 3), q(5, 5)]])
  assert.deepEqual(jogar(passa, l[0]), { casas: por({ [q(5, 5)]: "a" }), coroou: false })
  const coroa = por({ [q(1, 1)]: "b" })
  assert.deepEqual(jogar(coroa, { caminho: [q(1, 1), q(0, 0)], presas: [] }), { casas: por({ [q(0, 0)]: "B" }), coroou: true })
})

test("the turns and the clocks: only the one playing spends, and a move gives some back", () => {
  let j = mesa()
  assert.equal(j.fecha, ABERTURA + 60_000)
  const abre = { caminho: [q(2, 0), q(3, 1)] }
  assert.throws(() => r(j, "bia", abre), recusa("vez"))
  assert.throws(() => r(j, "ana", { caminho: [q(2, 0), q(4, 2)] }), recusa("lance"))
  assert.throws(() => r(j, "ana", { ...abre, n: 7 }), recusa("vez"))
  assert.throws(() => r(j, "ana", abre, j.fecha + 5000), recusa("fechou"))
  j = r(j, "ana", abre, ABERTURA + 10_000)
  assert.deepEqual([j.vez, j.n, j.bancos], [1, 1, [50_000 + VOLTA, 60_000]])
  assert.equal(j.fecha, ABERTURA + 70_000)
  // played before the clock even started: never more than the bank
  assert.equal(r(mesa(), "ana", abre, 100).bancos[0], 60_000)
  assert.throws(() => M.fechar(j, j.fecha - 1), recusa("fase"))
  const f = M.fechar(j, j.fecha)
  assert.deepEqual([f.fase, f.resultado, f.pontos, f.bancos[1]], ["revelada", { vencedor: 0, motivo: "tempo" }, [1, 0], 0])
  assert.equal(M.mostrar(f).fase, "fim")
})

test("how it ends: nothing left, nowhere to go, giving up, and the draws", () => {
  assert.deepEqual(r(mesa({ casas: por({ 0: "a", 9: "b" }) }), "ana", { caminho: [0, 18] }).resultado, { vencedor: 0, motivo: "pecas" })
  const presa = por({ [q(7, 7)]: "b", [q(6, 6)]: "a", [q(4, 4)]: "a", [q(5, 5)]: "a", [q(0, 0)]: "a" })
  assert.deepEqual(r(mesa({ casas: presa }), "ana", { caminho: [q(0, 0), q(1, 1)] }).resultado, { vencedor: 0, motivo: "preso" })
  assert.deepEqual(r(mesa(), "bia", { desiste: true }).resultado, { vencedor: 0, motivo: "desistiu" })
  // two kings going back and forth: the same position for the third time
  let j = mesa({ casas: por({ [q(0, 0)]: "A", [q(1, 1)]: "a", [q(0, 6)]: "A", [q(7, 1)]: "B", [q(7, 3)]: "B", [q(6, 0)]: "b" }) })
  const vai = [["ana", [q(0, 6), q(1, 7)]], ["bia", [q(7, 3), q(6, 2)]], ["ana", [q(1, 7), q(0, 6)]], ["bia", [q(6, 2), q(7, 3)]]]
  for (let i = 0; i < 20 && j.fase === "vez"; i++) j = r(j, vai[i % 4][0], { caminho: vai[i % 4][1] }, j.desde + 10)
  assert.deepEqual(j.resultado, { vencedor: null, motivo: "repetiu" })
  const nua = por({ [q(0, 0)]: "A", [q(7, 1)]: "B" })
  assert.deepEqual([limite(nua), limite(INICIO)], [5, 15])
  assert.deepEqual(r(mesa({ casas: nua, quietos: 9 }), "ana", { caminho: [q(0, 0), q(1, 1)] }).resultado, { vencedor: null, motivo: "lances" })
})

test("whole games played at random always end, and never on a move the rules don't give", () => {
  let s = 11
  const sorte = () => ((s = (s * 16807) % 2147483647), s / 2147483647)
  const motivos = new Set()
  for (let g = 0; g < 40; g++) {
    let j = mesa()
    while (j.fase === "vez") {
      const ls = lances(j.casas, j.vez)
      j = r(j, j.lutadores[j.vez], ls[Math.floor(sorte() * ls.length)], j.desde + 10)
      assert.ok(j.n < 400)
    }
    motivos.add(j.resultado.motivo)
  }
  assert.ok(motivos.has("pecas"))
})

test("in the room: the crowd roots for a side, everyone sees the board at once, and the end waits for the screen", async () => {
  const ouviu = new Map()
  let t = 0
  const sala = criarSala({ loja: lojaNaMemoria(), enviar: async (id, m) => (ouviu.set(id, [...(ouviu.get(id) ?? []), m]), true), usuario: async (k) => ({ login: k }), chave: () => true, agora: () => t, sorte: () => 0 })
  const jogo = (id) => ouviu.get(id).findLast((m) => m.t === "jogo").jogo
  await sala.receber("tela", { t: "palco", chave: "x" })
  for (const l of ["ana", "bia", "caio", "duda"]) await sala.receber(l, { t: "entrar", token: l })
  await sala.receber("tela", { t: "acao", acao: "abrir", id: "g", jogo: "damas", lutadores: ["ana", "bia"], minutos: 5 })
  assert.equal(jogo("ana").banco, 300_000)
  const diz = (l, m) => sala.receber(l, { t: "resposta", jogo: "g", rodada: jogo(l).rodada, n: jogo(l).n, ...m })
  await diz("ana", { pronto: true })
  assert.deepEqual(jogo("tela").prontos, [true, false])
  await diz("caio", { valor: 1 })
  await sala.receber("tela", { t: "acao", acao: "comecar", jogo: "g", rodada: 0 })
  await diz("duda", { valor: 0 })
  await diz("bia", { valor: 0 }) // at the table: no vote
  assert.deepEqual(jogo("tela").torcida, { caio: 1, duda: 0 })
  assert.deepEqual([jogo("caio").minha, jogo("caio").eu, jogo("bia").eu], [1, -1, 1])
  t = ABERTURA + 1000
  await diz("ana", { caminho: [q(2, 0), q(3, 1)] })
  for (const id of ["tela", "ana", "bia", "caio"]) assert.equal(jogo(id).casas[q(3, 1)], "a", id)
  await sala.receber("tela", { t: "jogador", jogo: "g", faz: "por", login: "caio" })
  assert.deepEqual(jogo("tela").lutadores, ["ana", "bia"])
  await diz("bia", { desiste: true })
  assert.deepEqual([jogo("tela").resultado.vencedor, jogo("caio").resultado, jogo("ana").resultado], [0, null, null])
  await sala.receber("tela", { t: "acao", acao: "mostrar", jogo: "g", rodada: 1 })
  assert.equal(jogo("caio").resultado.vencedor, 0)
})
