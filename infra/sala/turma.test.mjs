// node --test infra/sala/turma.test.mjs: STOP's and Último de Pé's rules, and what of each the room tells whom.

import assert from "node:assert/strict"
import { test } from "node:test"
import { CANTOS_MAX, CORREDORES_MAX, filasPara, GRACA, PISTA, SILABAS, sortearCanto } from "./ultimodepe.mjs"
import * as M from "./motor.mjs"
import { criarSala, lojaNaMemoria } from "./sala.mjs"
import { CATEGORIAS, DEPOIS_DO_STOP, FOLGA_CELULAR, RODADAS, TEMPO } from "./stop.mjs"

const recusa = (codigo) => (e) => e instanceof M.Recusa && e.message === codigo
const semente = (s = 1) => () => ((s = (s * 16807) % 2147483647), s / 2147483647)
const r = (j, login, dado, em = 100) => M.responder(j, login, { jogo: "g", rodada: j.rodada, ...dado }, em, semente(3))
const abrir = (jogo, nomes) => nomes.reduce((j, n) => r(j, n, { pronto: true }), M.abrir({ id: "g", jogo }, 0))

// ---------- Último de Pé ----------
/** Called, told about the first trial, and the first song on. */
const campo = (nomes) => M.comecar(M.comecar(abrir("ultimodepe", nomes), 0), 0, semente(7))
const de = (j, l) => j.corrida.find((p) => p.login === l)
const vivos = (j) => j.corrida.filter((p) => p.fora === null).map((p) => p.login)
/** A whole song: what each says at its end, then the cat's look and who goes down. */
function cantar(j, falas = {}) {
  const t = j.fecha
  for (const [l, d] of Object.entries(falas)) j = r(j, l, d, t)
  j = M.fechar(j, t, semente(2))
  assert.equal(j.fase, "parada")
  return M.fechar(j, j.fecha, semente(2))
}
/** Past the batatinha with these through, up to the biscuits. */
function biscoitos(nomes, passam = nomes) {
  let j = campo(nomes)
  j = { ...j, corrida: j.corrida.map((p) => ({ ...p, andou: passam.includes(p.login) ? PISTA - 100 : 0 })) }
  j = cantar(j, Object.fromEntries(nomes.map((l) => [l, passam.includes(l) ? { andou: 500 } : { mexeu: true }])))
  j = M.comecar(j, 0)
  assert.equal(j.fase, "balanco")
  return M.comecar(M.comecar(j, 0), 0, semente(4))
}
/** The bridge, its way lighting up: the first of `nomes` is the slowest with the biscuit, so the first to jump. */
function decorando(nomes) {
  let j = biscoitos(nomes)
  nomes.forEach((l, i) => (j = r(j, l, { corte: 1, trincas: 0 }, 35_000 - i * 1000)))
  assert.equal(j.fase, "quebras")
  return M.comecar(M.comecar(M.comecar(j, 0), 0), 0, semente(9))
}
/** On to the jumps. */
const ponte = (nomes) => ((j) => M.fechar(j, j.fecha))(decorando(nomes))
const certo = (j) => j.ponte.certo[j.ponte.feitas.length]
const saltar = (j, acerta) => M.comecar(r(j, M.paraOPalco(j, 0).vez, { lado: acerta ? certo(j) : 1 - certo(j) }), 0)

test("ultimodepe: the songs are never one pace, always nine syllables, and she turns on the last", () => {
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

test("ultimodepe: in and out in the call, each with a number of their own, up to the field's size", () => {
  let j = abrir("ultimodepe", ["ana", "bia"])
  assert.equal(new Set(j.corrida.map((p) => p.numero)).size, 2)
  j = r(j, "ana", { pronto: false })
  assert.deepEqual(j.corrida.map((p) => p.login), ["bia"])
  const cheia = abrir("ultimodepe", Array.from({ length: CORREDORES_MAX }, (_, i) => `p${i}`))
  assert.equal(new Set(cheia.corrida.map((p) => p.numero)).size, CORREDORES_MAX)
  assert.throws(() => r(cheia, "ana", { pronto: true }), recusa("lotada"))
  assert.throws(() => M.comecar(M.abrir({ id: "g", jogo: "ultimodepe" }, 0), 0), recusa("vazia"))
})

test("batatinha: who walks advances, who moves under her eyes is out and stays out", () => {
  let j = cantar(campo(["ana", "bia", "caio"]), { ana: { andou: 1500 }, bia: { andou: 2000, mexeu: true } })
  assert.equal(j.fase, "tiros")
  assert.deepEqual(j.resultado, { fora: ["bia"], chegaram: [], tarde: [] })
  assert.deepEqual([de(j, "ana").andou, de(j, "bia").fora.prova, de(j, "caio").andou], [1500, "batatinha", 0])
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

test("batatinha: across the line you're through, whatever comes after", () => {
  let j = campo(["ana", "bia", "caio"])
  j = { ...j, corrida: j.corrida.map((p) => ({ ...p, andou: p.login === "caio" ? 0 : PISTA - 1000 })) }
  j = cantar(j, { ana: { andou: 1400, quando: 1700 }, bia: { andou: 1100, quando: 1300, mexeu: true }, caio: { andou: 300, mexeu: true } })
  assert.deepEqual(j.resultado, { fora: ["caio"], chegaram: ["bia", "ana"], tarde: [] })
  j = M.comecar(j, 0)
  assert.deepEqual([j.fase, vivos(j), j.voltaram], ["balanco", ["ana", "bia"], []])
  j = M.comecar(j, 0)
  assert.deepEqual([j.fase, j.prova, de(j, "ana").chegou], ["prova", "biscoito", null])
})

test("batatinha: with the songs over whoever is on the field falls, and the two who got furthest come back", () => {
  let j = campo(["ana", "bia", "caio"])
  for (let i = 1; i < CANTOS_MAX; i++) j = M.comecar(cantar(j, { ana: { andou: 100 }, caio: { andou: 200 } }), 0, semente(i))
  assert.equal(j.musica, CANTOS_MAX)
  j = cantar(j)
  assert.deepEqual(j.resultado.tarde, ["ana", "bia", "caio"])
  j = M.comecar(j, 0, semente(1))
  assert.deepEqual([j.fase, j.voltaram, vivos(j)], ["balanco", ["caio", "ana"], ["ana", "caio"]])
})

test("biscoito: a shape each, cut whole you're through, the third crack breaks it, and it closes with the last one", () => {
  let j = biscoitos(["ana", "bia", "caio", "duda"])
  assert.equal(j.fase, "recorta")
  assert.equal(new Set(Object.values(j.formas)).size, 4)
  assert.equal(M.paraOJogador(j, "ana", 0).forma, j.formas.ana)
  // nobody is done in a second
  assert.ok(de(r(j, "ana", { corte: 1, trincas: 0 }, 1000), "ana").corte < 0.5)
  j = r(j, "ana", { corte: 0.4, trincas: 1 }, 20_000)
  j = r(j, "ana", { corte: 0.3, trincas: 0 }, 21_000)
  assert.deepEqual([de(j, "ana").corte, de(j, "ana").trincas], [0.4, 1])
  j = r(j, "bia", { corte: 1, trincas: 2 }, 22_000)
  assert.throws(() => r(j, "bia", { corte: 1, trincas: 3 }, 23_000), recusa("fechou"))
  j = r(j, "ana", { corte: 0.5, trincas: 3 }, 24_000)
  j = r(j, "duda", { corte: 1, trincas: 0 }, 25_000)
  assert.equal(j.fase, "recorta")
  j = M.fechar(j, j.fecha)
  assert.deepEqual(j.resultado, { fora: ["ana"], chegaram: ["bia", "duda"], tarde: ["caio"] })
  assert.deepEqual(vivos(j), ["bia", "duda"])
})

test("vidro: the slowest with the biscuit goes ahead, who picks wrong falls, and the rest know that row", () => {
  let j = ponte(["ana", "bia", "caio", "duda"])
  let v = M.paraOPalco(j, 0)
  assert.deepEqual([j.fase, v.vez, v.ponte.filas], ["vez", "ana", 9])
  assert.doesNotMatch(JSON.stringify([v, M.paraOJogador(j, "ana", 0)]), /certo/)
  j = saltar(j, true)
  assert.equal(M.paraOPalco(j, 0).vez, "ana")
  j = r(j, "ana", { lado: 1 - certo(j) })
  // the phones don't hear how it went before the screen has shown it
  for (const l of ["ana", "bia"]) assert.ok(!("caiu" in M.paraOJogador(j, l, 0).resultado))
  assert.equal(M.paraOPalco(j, 0).resultado.caiu, true)
  assert.equal(de(j, "ana").fora, null)
  j = M.comecar(j, 0)
  v = M.paraOPalco(j, 0)
  assert.deepEqual([v.vez, v.ponte.feitas.length, de(j, "ana").fora.prova], ["bia", 2, "vidro"])
})

test("vidro: the last one standing wins without crossing; the podium and the others come in order", () => {
  let j = ponte(["ana", "bia", "caio"])
  j = saltar(saltar(j, false), false)
  assert.deepEqual([j.fase, j.podio, j.resto], ["fim", ["caio"], ["bia", "ana"]])
  let k = ponte(["ana", "bia", "caio"])
  k = saltar(k, false)
  while (k.fase !== "fim") k = saltar(k, true)
  assert.deepEqual([k.podio, k.resto], [["bia", "caio"], ["ana"]])
})

test("vidro: the way lights up once, only for who has to walk it; who crosses wins, then the best with the biscuit", () => {
  const j = decorando(["ana", "bia", "caio", "duda"])
  assert.equal(j.fase, "decora")
  assert.deepEqual(M.paraOJogador(j, "ana", 0).luzes.certo, j.ponte.certo)
  for (const v of [M.paraOPalco(j, 0), M.paraOJogador(j, "zeca", 0), M.paraOJogador({ ...j, corrida: j.corrida.map((p) => (p.login === "ana" ? { ...p, fora: { prova: "biscoito", vez: 1, quanto: 0 } } : p)) }, "ana", 0)]) {
    assert.ok(!v.luzes)
    assert.doesNotMatch(JSON.stringify(v), /certo/)
  }
  assert.throws(() => r(j, "ana", { lado: 0 }), recusa("fechou"))
  let k = M.fechar(j, j.fecha)
  assert.equal(M.paraOJogador(k, "ana", 0).luzes, null)
  k = saltar(k, false)
  while (k.fase !== "fim") k = saltar(k, true)
  assert.deepEqual([k.podio, k.resto], [["bia", "duda", "caio"], ["ana"]])
  // someone leaves while they learn it, and one is left
  assert.equal(M.mexer(decorando(["ana", "bia"]), { faz: "tirar", login: "ana" }, 0).fase, "fim")
})

test("vidro: whoever is out votes, and the vote pushes whoever lets the time go by", () => {
  let j = ponte(["ana", "bia", "caio"])
  for (const [l, lado] of [["rosa", 1], ["davi", 1], ["zeca", 0], ["zeca", 1]]) j = r(j, l, { lado })
  assert.deepEqual([M.paraOJogador(j, "ana", 0).votos, M.paraOJogador(j, "rosa", 0).votos, M.paraOJogador(j, "rosa", 0).voto], [[0, 3], null, 1])
  // who is standing has seen the way: a vote of theirs would give it away
  assert.throws(() => r(j, "bia", { lado: 1 }), recusa("espera"))
  j = M.fechar(j, j.fecha, semente(1))
  assert.deepEqual([j.resultado.lado, j.resultado.empurrao], [1, "torcida"])
  assert.equal(M.fechar(ponte(["ana", "bia"]), 0, semente(1)).resultado.empurrao, "sorte")
})

test("ultimodepe: alone it can be played to the end, and the bridge has to be crossed", () => {
  let j = ponte(["ana"])
  assert.equal(j.ponte.filas, filasPara(1))
  for (let i = 1; i < filasPara(1); i++) j = saltar(j, true)
  assert.deepEqual([saltar(j, true).podio, saltar(j, false).podio], [["ana"], []])
})

test("ultimodepe: the stream puts in, takes out and brings back; a login changes everywhere", () => {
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
  assert.equal(M.comecar(M.comecar(cantar(j), 0), 0).fase, "fim")
  // whoever was about to jump leaves: it's the next one's turn, with all the time
  let k = M.mexer(ponte(["ana", "bia", "caio"]), { faz: "tirar", login: "ana" }, 9000)
  assert.deepEqual([k.fase, M.paraOPalco(k, 0).vez, k.fecha > 15_000], ["vez", "bia", true])
  k = M.trocarLogin(saltar(k, true), "bia", "rosa")
  assert.deepEqual([M.paraOPalco(k, 0).vez, k.ponte.feitas[0].login], ["rosa", "rosa"])
  assert.equal(M.mexer(k, { faz: "tirar", login: "rosa" }, 0).fase, "fim")
  // back on their feet on the bridge: behind everyone
  k = M.mexer(saltar(ponte(["ana", "bia", "caio"]), false), { faz: "vida", login: "ana" }, 0)
  assert.deepEqual(k.ponte.ordem, ["bia", "caio", "ana"])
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
  await acao("abrir", { id: "g", jogo: "ultimodepe" })
  await acao("comecar")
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

test("the room: whoever is on the page is in the game, whoever arrives during the call too, and who only watches stays out", async () => {
  const { sala, ultima, acao, entrar } = montar(["ana", "bia", "caio", "duda"])
  const joga = () => ultima("tv", "jogo").jogo.corrida.map((p) => p.login)
  await entrar()
  await sala.receber("bia", { t: "assisto", sim: true })
  await sala.receber("duda", { t: "quero", sim: true })
  await acao("abrir", { id: "g", jogo: "ultimodepe" })
  assert.deepEqual(joga(), ["duda", "ana", "caio"])
  await sala.receber("eva", { t: "entrar", token: "eva" })
  await sala.receber("gil", { t: "entrar", token: "gil", assiste: true })
  assert.deepEqual(joga(), ["duda", "ana", "caio", "eva"])
  // out by choice, and back
  await sala.receber("ana", { t: "assisto", sim: true })
  await sala.receber("bia", { t: "assisto", sim: false })
  assert.deepEqual(joga(), ["duda", "caio", "eva", "bia"])
  assert.equal(ultima("ana", "jogo").jogo.eu, -1)
  await acao("comecar")
  await sala.receber("rita", { t: "entrar", token: "rita" })
  assert.equal(joga().length, 4)
})

test("the room: on the bridge a vote is between its owner, the screen and who's about to jump", async () => {
  const { sala, recebeu, ultima, acao, entrar } = montar(["ana", "bia", "caio"])
  await entrar()
  await acao("abrir", { id: "g", jogo: "ultimodepe" })
  for (let i = 0; i < 60 && ultima("tv", "jogo").jogo.fase !== "vez"; i++) await acao(["anda", "parada", "recorta", "decora"].includes(ultima("tv", "jogo").jogo.fase) ? "fechar" : "comecar")
  for (const l of ["duda", "rosa"]) await sala.receber(l, { t: "entrar", token: l, assiste: true })
  const { vez, rodada } = ultima("tv", "jogo").jogo
  const [vota, outro] = ["duda", "rosa"]
  const antes = recebeu[outro].length
  await sala.receber(vota, { t: "resposta", jogo: "g", rodada, lado: 1 })
  assert.deepEqual([ultima("tv", "jogo").jogo.votos, ultima(vez, "jogo").jogo.votos, ultima(vota, "jogo").jogo.voto, recebeu[outro].length], [[0, 1], [0, 1], 1, antes])
})

test("whoever the stream takes out while it's being called stays out, until it puts them back", () => {
  for (const jogo of ["stop", "ultimodepe", "bomba", "desenho"]) {
    const quem = (j) => ["ana", "bia", "caio"].filter((l) => M.estaNoJogo(j, l))
    let j = abrir(jogo, ["ana", "bia", "caio"])
    j = M.mexer(j, { faz: "tirar", login: "ana" }, 0)
    assert.deepEqual(quem(j), ["bia", "caio"], jogo)
    assert.deepEqual(quem(M.chegar(j, "ana", true)), ["bia", "caio"], jogo) // the phone reconnected
    assert.deepEqual(quem(r(j, "ana", { pronto: true })), ["bia", "caio"], jogo)
    j = M.mexer(j, { faz: "por", login: "ana" }, 0)
    assert.deepEqual(quem(j), ["ana", "bia", "caio"], jogo)
    j = r(j, "ana", { pronto: false })
    assert.deepEqual(quem(M.chegar(j, "ana", true)), ["ana", "bia", "caio"], jogo) // left on their own: they may come back
  }
})
