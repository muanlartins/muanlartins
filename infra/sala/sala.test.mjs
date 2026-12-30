// node --test infra/sala/sala.test.mjs: the live games' rules and room. CI's zip leaves this file out.

import assert from "node:assert/strict"
import { test } from "node:test"
import * as M from "./motor.mjs"
import { limparConjunto, pontuar } from "./quiz.mjs"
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

// ---------- the quiz ----------
const CONJUNTO = {
  id: "teste",
  titulo: " Teste  de quiz ",
  perguntas: [
    { tipo: "opcoes", texto: "Qual?", opcoes: ["segredoA", "segredoB", "segredoC"], certa: 1, tempo: 20 },
    { tipo: "numero", texto: "Quantos?", certa: 777123, tempo: 20 },
  ],
}

test("quiz: a set is cleaned, or says what's missing and where", () => {
  const c = limparConjunto({ ...CONJUNTO, perguntas: [...CONJUNTO.perguntas, { tipo: "vf", texto: "?", certa: 0, quem: "@Exp0nja" }] })
  assert.equal(c.titulo, "Teste de quiz")
  assert.deepEqual(c.perguntas[2], { tipo: "vf", texto: "?", tempo: 20, opcoes: ["Verdadeiro", "Falso"], certa: 0, quem: "exp0nja" })
  const com = (q) => limparConjunto({ ...CONJUNTO, perguntas: [CONJUNTO.perguntas[0], q] })
  assert.deepEqual(com({ texto: "a", opcoes: ["x"], certa: 0 }), { erro: "opcoes", pergunta: 2 })
  assert.deepEqual(com({ texto: "a", opcoes: ["x", "y"], certa: 2 }), { erro: "certa", pergunta: 2 })
  assert.deepEqual(com({ tipo: "numero", texto: "a", certa: null }), { erro: "certa", pergunta: 2 })
  assert.deepEqual(com({ tipo: "vf", texto: "a", certa: 0, imagem: "javascript:x" }), { erro: "imagem", pergunta: 2 })
  assert.equal(limparConjunto(null).erro, "id")
})

test("quiz: speed, runs, double and closeness", () => {
  const p = { tipo: "opcoes", certa: 0, tempo: 20 }
  assert.deepEqual(pontuar(p, { a: { valor: 0, tempo: 0 }, b: { valor: 0, tempo: 20000 }, c: { valor: 1, tempo: 0 } }).ganhos, { a: 1000, b: 500, c: 0 })
  assert.equal(pontuar({ ...p, dobro: true }, { a: { valor: 0, tempo: 0 } }, { a: 9 }).ganhos.a, 3000)
  assert.deepEqual(pontuar({ tipo: "numero", certa: 40 }, { a: { valor: 40 }, b: { valor: 38 }, c: { valor: 42 }, d: { valor: 90 } }).ganhos, { a: 1000, b: 800, c: 800, d: 650 })
})

test("quiz: a whole game in the room, and nobody hears an answer early", async () => {
  const m = montar()
  await m.sala.receber("tv", { t: "palco", chave: "k" })
  for (const g of ["muanlartins", "ana", "bia"]) await m.sala.receber(g, { t: "entrar", token: g })
  await m.sala.receber("ana", { t: "salvar", conjunto: CONJUNTO })
  assert.equal(m.ultima("ana", "erro").codigo, "mensagem", "only the owner edits")
  await m.sala.receber("muanlartins", { t: "salvar", conjunto: CONJUNTO })
  assert.equal(m.ultima("muanlartins", "conjuntos").lista[0].perguntas[0].certa, 1)
  assert.deepEqual(m.ultima("tv", "conjuntos").lista, [{ id: "teste", titulo: "Teste de quiz", perguntas: 2 }])
  const passo = (acao, rodada, mais) => m.sala.receber("tv", { t: "acao", acao, jogo: "g", rodada, ...mais })
  await m.sala.receber("tv", { t: "acao", acao: "abrir", id: "g", jogo: "quiz", conjunto: "teste" })
  assert.doesNotMatch(JSON.stringify([m.caixas.get("tv"), m.caixas.get("ana")]), /777123|segredo/)
  await passo("comecar", 0)
  assert.doesNotMatch(JSON.stringify(m.caixas.get("tv")), /segredo/, "the options wait for the reading")
  await passo("sinal", 1)
  assert.deepEqual(m.ultima("ana", "jogo").jogo.pergunta.opcoes, ["segredoA", "segredoB", "segredoC"])
  await m.sala.receber("ana", { t: "resposta", jogo: "g", rodada: 1, valor: 1, tempo: 0 })
  await m.sala.receber("bia", { t: "resposta", jogo: "g", rodada: 1, valor: 2, tempo: 0 })
  await m.sala.receber("bia", { t: "resposta", jogo: "g", rodada: 1, valor: 1, tempo: 0 })
  assert.equal(m.ultima("bia", "erro").codigo, "repetida")
  const tv = m.ultima("tv", "jogo").jogo
  assert.deepEqual([tv.prontos, tv.resultado, tv.valores], [["ana", "bia"], null, undefined])
  await passo("fechar", 1)
  assert.deepEqual(m.ultima("tv", "jogo").jogo.resultado, { certa: 1, ganhos: { ana: 1000, bia: 0 }, acertou: { ana: true, bia: false }, valores: { ana: 1, bia: 2 } })
  const cedo = m.ultima("ana", "jogo").jogo
  assert.deepEqual([cedo.resultado, cedo.pontos], [null, 0])
  await passo("mostrar", 1)
  assert.deepEqual(m.ultima("ana", "jogo").jogo.resultado, { certa: 1, acertou: true, ganho: 1000, lugar: 1, gente: 2, seq: 1, certas: 1 })
  await passo("comecar", 1)
  await passo("sinal", 2)
  await m.sala.receber("bia", { t: "resposta", jogo: "g", rodada: 2, valor: 777000 })
  await passo("fechar", 2)
  await passo("mostrar", 2)
  assert.equal(m.ultima("bia", "jogo").jogo.fase, "fim")
  assert.deepEqual(m.ultima("tv", "jogo").jogo.ranking.map((x) => [x.login, x.pontos]), [["bia", 2000], ["ana", 1000]], "the last one is worth twice")
})
