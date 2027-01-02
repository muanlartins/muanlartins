// node --test infra/sala/lobby.test.mjs: the vote for the next of the live's games.

import assert from "node:assert/strict"
import { test } from "node:test"
import * as L from "./lobby.mjs"
import { Recusa } from "./motor.mjs"
import { criarSala, lojaNaMemoria } from "./sala.mjs"

const recusa = (codigo) => (e) => e instanceof Recusa && e.message === codigo

function montar({ sorte = () => 0 } = {}) {
  const caixas = new Map()
  const relogio = { t: 1000 }
  const loja = lojaNaMemoria({ conjuntos: [{ id: "q", titulo: "Q", perguntas: [{ tipo: "vf", texto: "?", certa: 1, tempo: 20 }] }] })
  const sala = criarSala({
    loja,
    enviar: async (id, m) => (caixas.set(id, [...(caixas.get(id) ?? []), m]), true),
    usuario: async (t) => ({ login: t }),
    chave: (c) => c === "k",
    agora: () => relogio.t++,
    sorte,
  })
  const ver = (id, t = "lobby") => caixas.get(id).findLast((m) => m.t === t)
  const tv = (m) => sala.receber("tv", m)
  const votar = (id, jogo) => sala.receber(id, { t: "voto", jogo, vez: ver(id).vez })
  const entrar = (id, mais = {}) => sala.receber(id, { t: "entrar", token: id, ...mais })
  const fechar = async () => {
    await tv({ t: "votacao", faz: "fechar" })
    relogio.t += L.CONTAGEM_VOTO
    await tv({ t: "votacao", faz: "apurar" })
  }
  return { sala, ver, tv, votar, entrar, fechar, relogio, abrir: () => tv({ t: "palco", chave: "k" }) }
}

test("the room votes, each once, and may change; the phones get the count, never who won", async () => {
  const s = montar()
  await s.abrir()
  for (const l of ["ana", "bia", "caio"]) await s.entrar(l)
  await s.votar("ana", "danca")
  await s.votar("bia", "bomba")
  await s.votar("ana", "bomba")
  assert.deepEqual(s.ver("tv").votos, { bia: "bomba", ana: "bomba" })
  assert.deepEqual([s.ver("caio").conta, s.ver("caio").meu, s.ver("ana").meu], [{ bomba: 2 }, null, "bomba"])
  await s.fechar()
  assert.equal(s.ver("tv").vencedor, "bomba")
  assert.equal(s.ver("ana").fechou, true)
  assert.equal("vencedor" in s.ver("ana"), false)
  await s.votar("caio", "danca")
  assert.equal(s.ver("caio", "erro").codigo, "fechou")
})

test("one person with two tabs is one vote, the latest", async () => {
  const s = montar()
  await s.abrir()
  await s.entrar("ana")
  await s.sala.receber("aba2", { t: "entrar", token: "ana" })
  await s.votar("ana", "danca")
  await s.votar("aba2", "stop")
  assert.deepEqual(s.ver("tv").votos, { ana: "stop" })
})

test("a tie is drawn between those tied; whoever leaves takes their vote", async () => {
  const s = montar({ sorte: () => 0.99 })
  await s.abrir()
  for (const l of ["ana", "bia", "caio"]) await s.entrar(l)
  await s.votar("ana", "danca")
  await s.votar("bia", "bomba")
  await s.votar("caio", "danca")
  await s.sala.sair("caio")
  await s.fechar()
  assert.deepEqual([s.ver("tv").empate, s.ver("tv").vencedor], [["danca", "bomba"], "bomba"])
})

test("a duel calls the line first, then who voted for it, never who only watches", async () => {
  const s = montar()
  await s.abrir()
  for (const l of ["ana", "bia", "caio"]) await s.entrar(l)
  await s.entrar("duda", { assiste: true })
  for (const l of ["duda", "bia", "ana"]) await s.votar(l, "faroeste")
  await s.sala.receber("caio", { t: "quero", sim: true })
  await s.fechar()
  assert.deepEqual(s.ver("tv").duelo, ["caio", "bia"])
})

test("what was just played sits one vote out, and the votes start over", async () => {
  const s = montar()
  await s.abrir()
  for (const l of ["ana", "bia"]) await s.entrar(l)
  await s.votar("ana", "bomba")
  await s.tv({ t: "acao", acao: "abrir", id: "g", jogo: "bomba" })
  await s.votar("ana", "danca")
  assert.equal(s.ver("ana", "erro").codigo, "fechou", "a game is on")
  await s.tv({ t: "acao", acao: "encerrar", jogo: "g", rodada: 0 })
  assert.deepEqual(s.ver("tv").votos, {})
  assert.ok(!s.ver("tv").opcoes.includes("bomba"))
  await s.votar("ana", "bomba")
  assert.equal(s.ver("ana", "erro").codigo, "jogo")
  await s.tv({ t: "votacao", faz: "poe", jogo: "bomba" })
  assert.ok(s.ver("tv").opcoes.includes("bomba"), "the stream may bring it back")
})

test("the stream takes a game out until the next day; the quiz needs its set", async () => {
  const s = montar()
  await s.abrir()
  await s.entrar("ana")
  assert.ok(!s.ver("tv").opcoes.includes("quiz"))
  await s.tv({ t: "votacao", faz: "quiz", conjunto: "nada" })
  assert.equal(s.ver("tv", "erro").codigo, "conjunto")
  await s.tv({ t: "votacao", faz: "quiz", conjunto: "q" })
  assert.ok(s.ver("ana").opcoes.includes("quiz"))
  await s.votar("ana", "danca")
  await s.tv({ t: "votacao", faz: "tira", jogo: "danca" })
  assert.deepEqual(s.ver("tv").votos, {})
  s.relogio.t += 13 * 3600_000
  await s.entrar("bia")
  assert.ok(s.ver("bia").opcoes.includes("danca"))
})

test("closing: needs a vote, can be called off, and a phone can't do it", async () => {
  const s = montar()
  await s.abrir()
  await s.entrar("ana")
  await s.tv({ t: "votacao", faz: "fechar" })
  assert.equal(s.ver("tv", "erro").codigo, "fase")
  await s.votar("ana", "danca")
  await s.sala.receber("ana", { t: "votacao", faz: "fechar" })
  assert.equal(s.ver("tv").fechaEm, null)
  await s.tv({ t: "votacao", faz: "fechar" })
  await s.tv({ t: "votacao", faz: "apurar" })
  assert.equal(s.ver("tv").vencedor, null, "not before its time")
  await s.tv({ t: "votacao", faz: "abrir" })
  assert.equal(s.ver("tv").fechaEm, null)
  assert.throws(() => L.mexer(L.novoLobby(0), { faz: "apurar" }, [], 0, () => 0), recusa("fase"))
})
