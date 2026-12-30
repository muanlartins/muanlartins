// node --test infra/sala/sala.test.mjs: the live games' rules and room. CI's zip leaves this file out.

import assert from "node:assert/strict"
import { test } from "node:test"
import * as M from "./motor.mjs"
import { criarSala, lojaNaMemoria } from "./sala.mjs"

const recusa = (codigo) => (e) => e instanceof M.Recusa && e.message === codigo
const novo = (jogo, mais = {}) => M.comecar(M.abrir({ id: "g", jogo, lutadores: ["ana", "bia"], ...mais }, 0), 0)
const r = (j, login, dado, em = 100, sorte = () => 0) => M.responder(j, login, { jogo: "g", rodada: j.rodada, ...dado }, em, sorte)

test("jokenpô: every pair", () => {
  const espera = { "pedra papel": 1, "pedra tesoura": 0, "papel pedra": 0, "papel tesoura": 1, "tesoura pedra": 1, "tesoura papel": 0 }
  for (const a of M.JOGOS.jokenpo.opcoes)
    for (const b of M.JOGOS.jokenpo.opcoes) {
      const j = r(r(novo("jokenpo"), "ana", { valor: a }), "bia", { valor: b })
      assert.equal(j.fase, "revelada")
      assert.equal(j.resultado.vencedor, espera[`${a} ${b}`] ?? null)
    }
})

test("jokenpô: one pick each, only the two, only this round, only in time", () => {
  const j = r(novo("jokenpo"), "ana", { valor: "pedra" })
  assert.throws(() => r(j, "ana", { valor: "papel" }), recusa("repetida"))
  assert.throws(() => r(j, "caio", { valor: "papel" }), recusa("torcida"))
  assert.throws(() => r(j, "bia", { valor: "poço" }), recusa("valor"))
  assert.throws(() => M.responder(j, "bia", { jogo: "g", rodada: 9, valor: "papel" }, 1), recusa("rodada"))
  assert.throws(() => r(j, "bia", { valor: "papel" }, 60_000), recusa("fechou"))
})

test("jokenpô: whoever doesn't pick gets a drawn one, marked", () => {
  const j = M.fechar(r(novo("jokenpo"), "ana", { valor: "pedra" }), 13_000, () => 0.99)
  assert.deepEqual(j.resultado, { vencedor: 0, escolhas: ["pedra", "tesoura"], sorteadas: [false, true] })
})

test("a tie scores nothing and the match goes to `ate`", () => {
  let j = novo("jokenpo")
  const rodada = (a, b) => (j = M.mostrar(r(r(j, "ana", { valor: a }), "bia", { valor: b })))
  rodada("pedra", "pedra")
  assert.deepEqual([j.fase, j.pontos], ["placar", [0, 0]])
  j = M.comecar(j, 0)
  rodada("papel", "pedra")
  j = M.comecar(j, 0)
  rodada("papel", "pedra")
  assert.deepEqual([j.fase, j.pontos], ["fim", [2, 0]])
  assert.throws(() => M.comecar(j, 0), recusa("fase"))
})

test("nobody sees a pick before the reveal, the screen included, nor a phone the result before the screen", () => {
  let j = r(novo("jokenpo"), "ana", { valor: "tesoura" })
  for (const v of [M.paraOPalco(j, 0), M.paraOJogador(j, "bia", 0), M.paraOJogador(j, "caio", 0)]) assert.doesNotMatch(JSON.stringify(v), /tesoura/)
  assert.deepEqual(M.paraOPalco(j, 0).prontos, [true, false])
  assert.equal(M.paraOJogador(j, "ana", 0).minha, "tesoura")
  j = r(j, "bia", { valor: "papel" })
  assert.equal(M.paraOPalco(j, 0).resultado.vencedor, 0)
  const bia = M.paraOJogador(j, "bia", 0)
  assert.equal(bia.resultado, null)
  assert.deepEqual(bia.pontos, [0, 0], "the score would tell")
  assert.deepEqual(M.paraOJogador(M.mostrar(j), "bia", 0).pontos, [1, 0])
})

test("faroeste: the phone's own time decides, not who arrived first", () => {
  let j = M.sinal(novo("faroeste"), 1000)
  j = r(j, "bia", { tempo: 320 }, 1350)
  assert.equal(j.fase, "sinal")
  j = r(j, "ana", { tempo: 240 }, 2300) // faster, on a slow network
  assert.deepEqual(j.resultado, { vencedor: 0, tempos: [240, 320] })
})

test("faroeste: shooting early loses, and so does an impossible time", () => {
  assert.equal(r(novo("faroeste"), "ana", { antes: true }).resultado.vencedor, 1)
  assert.deepEqual(r(M.sinal(novo("faroeste"), 0), "ana", { tempo: 12 }, 50).resultado, { vencedor: 1, tempos: ["queimou", null] })
  // a claim far from when it arrived isn't believed
  assert.equal(r(M.sinal(novo("faroeste"), 0), "ana", { tempo: 150 }, 3000).respostas.ana, 1500)
  assert.throws(() => r(novo("faroeste"), "ana", { tempo: 200 }), recusa("fase"))
})

test("faroeste: only one shoots, or nobody", () => {
  const s = M.sinal(novo("faroeste"), 0)
  assert.equal(M.fechar(r(s, "bia", { tempo: 300 }, 320), 4000).resultado.vencedor, 1)
  assert.equal(M.fechar(s, 4000).resultado.vencedor, null)
  assert.throws(() => M.fechar(novo("faroeste"), 1), recusa("fase"))
})

test("dança: the crowd votes and may change, the dancers don't", () => {
  let j = novo("danca")
  j = r(j, "caio", { valor: 0 })
  j = r(j, "caio", { valor: 1 })
  j = r(j, "duda", { valor: 1 })
  assert.throws(() => r(j, "ana", { valor: 0 }), recusa("lutador"))
  assert.equal(M.paraOPalco(j, 0).votos, 2)
  assert.equal(M.paraOPalco(j, 0).resultado, null)
  assert.deepEqual(M.fechar(j, 20_000).resultado, { vencedor: 1, votos: [0, 2] })
  assert.equal(M.mostrar(M.fechar(novo("danca"), 20_000)).fase, "fim")
})

// ---------- the room ----------
function montar(opcoes) {
  const caixas = new Map()
  const mortas = new Set()
  const loja = lojaNaMemoria(opcoes)
  const sala = criarSala({
    loja,
    enviar: async (id, m) => (mortas.has(id) ? false : (caixas.set(id, [...(caixas.get(id) ?? []), structuredClone(m)]), true)),
    usuario: async (t) => (t ? { login: t } : null),
    chave: (c) => c === "k",
    sorte: () => 0,
  })
  const ultima = (id, t) => (caixas.get(id) ?? []).filter((m) => m.t === t).at(-1)
  return { sala, loja, caixas, mortas, ultima }
}
async function comJogo(jogo, gente = ["ana", "bia"], opcoes) {
  const m = montar(opcoes)
  await m.sala.receber("tv", { t: "palco", chave: "k" })
  for (const g of gente) await m.sala.receber(g, { t: "entrar", token: g })
  await m.sala.receber("tv", { t: "acao", acao: "abrir", id: "g", jogo, lutadores: ["ana", "bia"] })
  await m.sala.receber("tv", { t: "acao", acao: "comecar", jogo: "g", rodada: 0 })
  return m
}

test("room: a whole round, and no message to anyone leaks the pick", async () => {
  const { sala, caixas, ultima } = await comJogo("jokenpo", ["ana", "bia", "caio"])
  assert.deepEqual(ultima("tv", "presentes").gente, ["ana", "bia", "caio"])
  await sala.receber("ana", { t: "resposta", jogo: "g", rodada: 1, valor: "tesoura" })
  for (const id of ["tv", "bia", "caio"]) assert.doesNotMatch(JSON.stringify(caixas.get(id)), /tesoura/)
  assert.deepEqual(ultima("tv", "jogo").jogo.prontos, [true, false])
  await sala.receber("bia", { t: "resposta", jogo: "g", rodada: 1, valor: "papel" })
  assert.equal(ultima("tv", "jogo").jogo.resultado.vencedor, 0)
  for (const id of ["ana", "bia", "caio"]) assert.equal(ultima(id, "jogo").jogo.resultado, null)
  await sala.receber("tv", { t: "acao", acao: "mostrar", jogo: "g", rodada: 1 })
  assert.equal(ultima("caio", "jogo").jogo.resultado.vencedor, 0)
})

test("room: the doors", async () => {
  const { sala, ultima } = montar()
  await sala.receber("x", { t: "palco", chave: "errada" })
  assert.equal(ultima("x", "erro").codigo, "chave")
  await sala.receber("x", { t: "entrar", token: "" })
  assert.equal(ultima("x", "erro").codigo, "token")
  await sala.receber("x", { t: "resposta", jogo: "g", rodada: 1, valor: "pedra" })
  assert.equal(ultima("x", "erro").codigo, "fora")
  await sala.receber("ana", { t: "entrar", token: "ana" })
  assert.equal(ultima("ana", "jogo").aberta, false)
  await sala.receber("ana", { t: "acao", acao: "abrir", id: "g", jogo: "jokenpo", lutadores: ["ana", "bia"] })
  assert.equal(ultima("ana", "erro").codigo, "mensagem", "only the screen runs the game")
  await sala.receber("tv", { t: "palco", chave: "k" })
  assert.equal(ultima("ana", "jogo").aberta, true)
  await sala.sair("tv")
  assert.equal(ultima("ana", "jogo").aberta, false)
  await sala.receber("ana", null)
  assert.equal(ultima("ana", "erro").codigo, "mensagem")
})

test("room: a phone that comes back finds the round and its pick; a dead one is forgotten", async () => {
  const { sala, mortas, loja, ultima } = await comJogo("jokenpo")
  await sala.receber("ana", { t: "resposta", jogo: "g", rodada: 1, valor: "pedra" })
  await sala.sair("ana")
  await sala.receber("ana2", { t: "entrar", token: "ana" })
  assert.equal(ultima("ana2", "jogo").jogo.minha, "pedra")
  mortas.add("bia")
  await sala.receber("tv", { t: "acao", acao: "fechar", jogo: "g", rodada: 1 })
  assert.ok(!(await loja.conexoes()).some((c) => c.id === "bia"))
})

test("room: a late step for another round changes nothing", async () => {
  const { sala, ultima } = await comJogo("jokenpo")
  await sala.receber("tv", { t: "acao", acao: "fechar", jogo: "g", rodada: 0 })
  assert.equal(ultima("tv", "erro").codigo, "rodada")
  assert.equal(ultima("tv", "jogo").jogo.fase, "escolha")
})

test("room: 80 people voting at once, every vote counted", async () => {
  const gente = Array.from({ length: 80 }, (_, i) => `p${i}`)
  const { sala, loja, caixas } = await comJogo("danca", gente, { lento: 3 })
  await Promise.all(gente.map((g, i) => sala.receber(g, { t: "resposta", jogo: "g", rodada: 1, valor: i % 4 ? 1 : 0 })))
  const erros = gente.filter((g) => caixas.get(g).some((m) => m.t === "erro"))
  assert.equal(Object.keys((await loja.ler()).jogo.respostas).length, 80, `${erros.length} refused`)
})
