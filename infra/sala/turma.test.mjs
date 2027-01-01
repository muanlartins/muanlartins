// node --test infra/sala/turma.test.mjs: STOP's and the batatinha's rules, and what of each the room tells whom.

import assert from "node:assert/strict"
import { test } from "node:test"
import { CANTOS_MAX, CORREDORES_MAX, GRACA, PISTA, SILABAS, sortearCanto } from "./batatinha.mjs"
import * as M from "./motor.mjs"
import { criarSala, lojaNaMemoria } from "./sala.mjs"
import { CATEGORIAS, DEPOIS_DO_STOP, FOLGA_CELULAR, RODADAS, TEMPO } from "./stop.mjs"

const recusa = (codigo) => (e) => e instanceof M.Recusa && e.message === codigo
const semente = (s = 1) => () => ((s = (s * 16807) % 2147483647), s / 2147483647)
const r = (j, login, dado, em = 100) => M.responder(j, login, { jogo: "g", rodada: j.rodada, ...dado }, em, semente(3))
const abrir = (jogo, nomes) => nomes.reduce((j, n) => r(j, n, { pronto: true }), M.abrir({ id: "g", jogo }, 0))

// ---------- batatinha ----------
const campo = (nomes) => M.comecar(abrir("batatinha", nomes), 0, semente(7))
const de = (j, l) => j.corrida.find((p) => p.login === l)
/** A whole song: what each says at its end, then the doll's look and who goes down. */
function cantar(j, falas = {}) {
  let t = j.fecha
  for (const [l, d] of Object.entries(falas)) j = r(j, l, d, t)
  j = M.fechar(j, t, semente(2))
  assert.equal(j.fase, "parada")
  return M.fechar(j, j.fecha, semente(2))
}

test("batatinha: the songs are never one pace, always nine syllables, and she turns on the last", () => {
  const sorte = semente(11)
  const jeitos = new Set()
  for (let i = 1; i <= 60; i++) {
    const c = sortearCanto((i % CANTOS_MAX) + 1, sorte)
    jeitos.add(c.jeito)
    assert.equal(c.tempos.length, SILABAS)
    assert.ok(c.tempos.every((t, k) => !k || t > c.tempos[k - 1] + 90), JSON.stringify(c))
    assert.equal(c.dura, c.tempos.at(-1))
    assert.ok(c.dura > 1800 && c.dura < 7500, `${c.jeito} ${c.dura}`)
  }
  assert.equal(jeitos.size, 4)
})

test("batatinha: in and out in the call, each with a number of their own, up to the field's size", () => {
  let j = abrir("batatinha", ["ana", "bia"])
  assert.equal(new Set(j.corrida.map((p) => p.numero)).size, 2)
  j = r(j, "ana", { pronto: false })
  assert.deepEqual(j.corrida.map((p) => p.login), ["bia"])
  const cheia = abrir("batatinha", Array.from({ length: CORREDORES_MAX }, (_, i) => `p${i}`))
  assert.equal(new Set(cheia.corrida.map((p) => p.numero)).size, CORREDORES_MAX)
  assert.throws(() => r(cheia, "ana", { pronto: true }), recusa("lotada"))
  assert.throws(() => M.comecar(M.abrir({ id: "g", jogo: "batatinha" }, 0), 0), recusa("vazia"))
})

test("batatinha: who walks advances, who moves under her eyes is out and stays out", () => {
  let j = cantar(campo(["ana", "bia", "caio"]), { ana: { andou: 1500 }, bia: { andou: 2000, mexeu: true } })
  assert.equal(j.fase, "tiros")
  assert.deepEqual(j.resultado, { fora: ["bia"], chegaram: [], tarde: [] })
  assert.deepEqual([de(j, "ana").andou, de(j, "bia").fora, de(j, "caio").andou], [1500, 1, 0])
  j = M.comecar(j, 1e5, semente(5))
  assert.throws(() => r(j, "bia", { andou: 100 }, 1e5 + 500), recusa("torcida"))
  j = cantar(j, { ana: { andou: 1200 } })
  assert.equal(de(j, "ana").andou, 2700)
})

test("batatinha: a phone can't have walked more than the song, nor before it happened", () => {
  const j = campo(["ana"])
  assert.equal(de(r(j, "ana", { andou: 1e9 }, j.fecha + 5000), "ana").agora, j.canto.dura + GRACA)
  assert.ok(de(r(j, "ana", { andou: 1e9 }, 200), "ana").agora <= 1700)
  // a later, smaller word never takes back what's in
  assert.equal(de(r(r(j, "ana", { andou: 900 }, 2000), "ana", { andou: 10 }, 2100), "ana").agora, 900)
  assert.throws(() => r(j, "ana", { valor: 1 }), recusa("valor"))
})

test("batatinha: across the line you're through, whatever comes after, and the first one wins", () => {
  let j = campo(["ana", "bia", "caio"])
  j = { ...j, corrida: j.corrida.map((p) => ({ ...p, andou: p.login === "caio" ? 0 : PISTA - 1000 })) }
  j = cantar(j, { ana: { andou: 1400, quando: 1700 }, bia: { andou: 1100, quando: 1300, mexeu: true }, caio: { andou: 300, mexeu: true } })
  assert.deepEqual(j.resultado, { fora: ["caio"], chegaram: ["bia", "ana"], tarde: [] })
  assert.ok(M.paraOPalco(j, 0).acabou)
  j = M.mostrar(j)
  assert.equal(j.fase, "fim")
  assert.deepEqual([j.podio, j.resto], [["bia", "ana"], ["caio"]])
})

test("batatinha: with the songs over, whoever is still on the field is out; nobody may win", () => {
  let j = campo(["ana", "bia"])
  for (let i = 1; i < CANTOS_MAX; i++) j = M.comecar(cantar(j, { ana: { andou: 100 } }), 0, semente(i))
  assert.equal(j.rodada, CANTOS_MAX)
  j = cantar(j)
  assert.deepEqual(j.resultado.tarde, ["ana", "bia"])
  j = M.comecar(j, 0, semente(1))
  assert.deepEqual([j.fase, j.podio, j.resto], ["fim", [], ["ana", "bia"]])
})

test("batatinha: the stream puts in, takes out and brings back; a login changes everywhere", () => {
  let j = cantar(campo(["ana", "bia"]), { ana: { andou: 1000 }, bia: { mexeu: true } })
  j = M.mexer(j, { faz: "vida", login: "bia" }, 0)
  assert.equal(de(j, "bia").fora, null)
  j = M.mexer(j, { faz: "por", login: "caio" }, 0)
  assert.equal(de(j, "caio").andou, 0)
  j = M.trocarLogin(j, "bia", "duda")
  assert.deepEqual(j.resultado.fora, ["duda"])
  j = M.mexer(j, { faz: "tirar", login: "duda" }, 0)
  assert.ok(!M.estaNoJogo(j, "duda"))
  // everybody gone in the middle of it: it still ends
  j = M.comecar(j, 0, semente(1))
  for (const l of ["ana", "caio"]) j = M.mexer(j, { faz: "tirar", login: l }, 0)
  assert.equal(M.comecar(cantar(j), 0).fase, "fim")
})

// ---------- STOP ----------
const PALAVRAS = ["um", "dois", "tres", "quatro", "cinco"]
const todas = (j, sufixo) => PALAVRAS.map((p) => `${j.letra}${p}${sufixo}`)
const escrever = (nomes, celular) => {
  let j = nomes.reduce((j, n) => r(j, n, { pronto: true, celular }), M.abrir({ id: "g", jogo: "stop" }, 0))
  return M.sinal(M.comecar(j, 0, semente(5)), 0)
}
const corrigir = (j) => M.fechar(j, j.fecha)

test("stop: a letter and five categories, kept from the phones while it's drawn", () => {
  const j = M.comecar(abrir("stop", ["ana", "bia"]), 0, semente(5))
  assert.equal(j.categorias.length, CATEGORIAS)
  assert.equal(new Set(j.categorias).size, CATEGORIAS)
  const v = M.paraOJogador(j, "ana", 0)
  assert.deepEqual([v.letra, v.categorias], [null, []])
  assert.equal(M.paraOPalco(j, 0).letra, j.letra)
  assert.equal(M.sinal(j, 0).fecha, TEMPO)
  assert.equal(escrever(["ana"], true).fecha, TEMPO + FOLGA_CELULAR)
})

test("stop: only with all five, all on the letter; then five seconds for the others", () => {
  let j = escrever(["ana", "bia"])
  assert.throws(() => r(j, "ana", { respostas: todas(j, "a").slice(1), stop: true }), recusa("falta"))
  assert.throws(() => r(j, "ana", { respostas: ["#", ...todas(j, "a").slice(1)], stop: true }), recusa("falta"))
  assert.throws(() => r(j, "zeca", { respostas: todas(j, "a") }), recusa("torcida"))
  j = r(j, "ana", { respostas: todas(j, "a"), stop: true }, 20_000)
  assert.deepEqual([j.fase, j.parou, j.fecha], ["parou", "ana", 20_000 + DEPOIS_DO_STOP])
  j = r(j, "bia", { respostas: todas(j, "b"), stop: true }, 22_000)
  assert.deepEqual([j.parou, j.respostas.bia.length], ["ana", 5])
  assert.throws(() => r(j, "bia", { respostas: [] }, 20_000 + DEPOIS_DO_STOP + 2000), recusa("fechou"))
})

test("stop: nobody hears what the others wrote until it's up; the screen only how much", () => {
  let j = escrever(["ana", "bia"])
  j = r(j, "ana", { respostas: [`${j.letra}segredo`] })
  for (const v of [M.paraOPalco(j, 0), M.paraOJogador(j, "bia", 0)]) assert.doesNotMatch(JSON.stringify(v), /segredo/)
  assert.deepEqual(M.paraOPalco(j, 0).feitas, { ana: 1, bia: 0 })
  assert.match(JSON.stringify(M.paraOJogador(j, "ana", 0)), /segredo/)
  j = corrigir(corrigir(j))
  assert.equal(j.fase, "correcao")
  assert.match(JSON.stringify(M.paraOJogador(j, "bia", 0)), /segredo/)
})

test("stop: 10 alone, 5 with others (accents and capitals aside), 0 on another letter", () => {
  let j = escrever(["ana", "bia", "caio", "duda"])
  const L = j.letra
  j = r(j, "ana", { respostas: [`${L}ção`] })
  j = r(j, "bia", { respostas: [`${L.toLowerCase()}CAO!`] })
  j = r(j, "caio", { respostas: [`${L}unico`] })
  j = r(j, "duda", { respostas: ["xxx"] })
  j = M.fechar(corrigir(corrigir(j)), 0)
  assert.equal(j.fase, "pontuada")
  assert.deepEqual(j.pontos, { ana: 5, bia: 5, caio: 10, duda: 0 })
  assert.deepEqual(j.unicas, { caio: 1 })
})

test("stop: more than half of the others put an answer out; the stream has the last word", () => {
  let j = escrever(["ana", "bia", "caio", "duda"])
  for (const l of j.mesa) j = r(j, l, { respostas: [`${j.letra}${l}`] })
  j = corrigir(corrigir(j))
  const ch = (l) => `${j.letra}${l}`.toLowerCase()
  const t = j.fecha - 1
  assert.throws(() => r(j, "ana", { cat: 0, contra: ch("ana") }, t), recusa("sua"))
  assert.throws(() => r(j, "ana", { cat: 1, contra: ch("bia") }, t), recusa("fechou"))
  for (const l of ["bia", "bia", "de_fora"]) j = r(j, l, { cat: 0, contra: ch("ana") }, t)
  assert.deepEqual([j.itens[0][0].contra, M.paraOPalco(j, t).itens[0].vale], [["bia", "de_fora"], false])
  j = r(j, "bia", { cat: 0, contra: ch("ana"), sim: false }, t)
  assert.equal(M.paraOPalco(j, t).itens[0].vale, true)
  assert.doesNotMatch(JSON.stringify(M.paraOJogador(j, "ana", t).itens[0]), /de_fora/)
  j = M.julgar(j, { cat: 0, chave: ch("bia"), sim: false })
  for (const l of ["ana", "bia", "duda"]) j = r(j, l, { cat: 0, contra: ch("caio") }, t)
  j = M.julgar(j, { cat: 0, chave: ch("caio"), sim: true })
  j = M.julgar(j, { cat: 0, chave: ch("duda"), esconder: true })
  assert.doesNotMatch(JSON.stringify(M.paraOPalco(j, t).itens.map((x) => x.texto)), /duda/)
  j = M.fechar(j, t)
  assert.deepEqual(j.pontos, { ana: 10, bia: 0, caio: 10, duda: 0 })
  assert.throws(() => M.julgar(j, { cat: 0, chave: ch("bia"), sim: true }), recusa("fase"))
})

test("stop: two people can't put each other out alone", () => {
  let j = escrever(["ana", "bia"])
  j = r(j, "ana", { respostas: [`${j.letra}oi`] })
  j = corrigir(corrigir(j))
  j = r(j, "bia", { cat: 0, contra: `${j.letra}oi`.toLowerCase() }, j.fecha)
  assert.equal(M.fechar(j, 0).pontos.ana, 10)
})

test("stop: to the end, no letter or category twice, and the best of it kept", () => {
  let j = abrir("stop", ["ana", "bia"])
  const vistas = []
  while (j.fase !== "fim") {
    j = M.sinal(M.comecar(j, 0, semente(j.rodada + 2)), 0)
    vistas.push(...j.categorias)
    j = corrigir(r(j, "ana", { respostas: todas(j, ""), stop: true }, 10))
    for (let i = 0; i < CATEGORIAS; i++) j = M.comecar(M.fechar(j, 0), 0)
  }
  assert.equal(j.rodada, RODADAS)
  assert.equal(new Set(j.letras).size, RODADAS)
  assert.equal(new Set(vistas).size, RODADAS * CATEGORIAS)
  assert.deepEqual([j.pontos.ana, j.paradas.ana, M.paraOPalco(j, 0).ranking[0].login], [RODADAS * 50, RODADAS, "ana"])
})

test("stop: someone taken out or renamed in the middle of the correction", () => {
  let j = escrever(["ana", "bia", "caio"])
  for (const l of j.mesa) j = r(j, l, { respostas: [`${j.letra}${l === "caio" ? "ana" : l}`] })
  j = corrigir(corrigir(j))
  j = M.mexer(M.trocarLogin(j, "ana", "aninha"), { faz: "tirar", login: "bia" }, 0)
  assert.deepEqual(j.itens[0].map((x) => x.donos), [["aninha", "caio"]])
  assert.deepEqual(M.fechar(j, 0).pontos, { aninha: 5, caio: 5 })
})

// ---------- the room ----------
function montar(nomes) {
  const recebeu = {}
  const relogio = { t: 1000 }
  const sala = criarSala({ loja: lojaNaMemoria(), enviar: async (id, m) => ((recebeu[id] ??= []).push(structuredClone(m)), true), usuario: async (t) => ({ login: t }), chave: (c) => c === "k", agora: () => relogio.t, sorte: semente(4) })
  const ultima = (id, t) => recebeu[id]?.findLast((m) => m.t === t)
  const acao = (acao, mais = {}) => sala.receber("tv", { t: "acao", acao, jogo: "g", rodada: ultima("tv", "jogo").jogo?.rodada, ...mais })
  return { sala, relogio, recebeu, ultima, acao, entrar: async () => { await sala.receber("tv", { t: "palco", chave: "k" }); for (const n of nomes) await sala.receber(n, { t: "entrar", token: n }) } }
}

test("the room: a step goes only to the screen, and who moved is nobody else's news yet", async () => {
  const { sala, recebeu, ultima, acao, entrar } = montar(["ana", "bia"])
  await entrar()
  await acao("abrir", { id: "g", jogo: "batatinha" })
  for (const n of ["ana", "bia"]) await sala.receber(n, { t: "resposta", jogo: "g", rodada: 0, pronto: true })
  await acao("comecar")
  await sala.receber("ana", { t: "passo", jogo: "g", rodada: 1, anda: true })
  assert.deepEqual([ultima("tv", "passo").login, ultima("tv", "passo").anda, ultima("bia", "passo")], ["ana", true, undefined])
  const antes = recebeu.bia.length
  await sala.receber("ana", { t: "resposta", jogo: "g", rodada: 1, mexeu: true })
  assert.equal(recebeu.bia.length, antes)
  assert.ok(ultima("ana", "jogo").jogo.minha.mexeu)
  assert.ok(!("mexeu" in M.paraOJogador({ ...campo(["ana", "bia"]) }, "bia", 0).corrida[0]))
})

test("the room: writing is between a phone and the screen, STOP is everyone's, and only the stream judges", async () => {
  const { sala, recebeu, ultima, acao, entrar } = montar(["ana", "bia", "fora"])
  await entrar()
  await acao("abrir", { id: "g", jogo: "stop" })
  for (const n of ["ana", "bia"]) await sala.receber(n, { t: "resposta", jogo: "g", rodada: 0, pronto: true })
  await acao("comecar")
  await acao("sinal")
  const { letra } = ultima("ana", "jogo").jogo
  const antes = recebeu.bia.length
  const respostas = PALAVRAS.map((p) => letra + p)
  await sala.receber("ana", { t: "resposta", jogo: "g", rodada: 1, respostas })
  assert.equal(recebeu.bia.length, antes)
  assert.equal(ultima("tv", "jogo").jogo.feitas.ana, 5)
  await sala.receber("ana", { t: "resposta", jogo: "g", rodada: 1, respostas, stop: true })
  assert.deepEqual([ultima("bia", "jogo").jogo.fase, ultima("bia", "jogo").jogo.parou], ["parou", "ana"])
  await acao("fechar")
  const chave = `${letra}um`.toLowerCase()
  await sala.receber("fora", { t: "julgar", jogo: "g", cat: 0, chave, sim: false })
  assert.equal(ultima("tv", "jogo").jogo.itens[0].juiz, null)
  await sala.receber("tv", { t: "julgar", jogo: "g", cat: 0, chave, sim: false })
  assert.equal(ultima("bia", "jogo").jogo.itens[0].vale, false)
})

test("stop: someone put in by the stream from a phone brings the phone's time with them", () => {
  const abre = (celular) => M.sinal(M.comecar(M.mexer(M.abrir({ id: "p", jogo: "stop", inscritos: ["ana"] }, 0), { faz: "por", login: "bia", celular }, 0), 0), 0)
  assert.equal(abre(true).prazo - abre(false).prazo, 20000)
})
