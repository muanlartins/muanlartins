// The viewers' tournament pre-show's numbers (public/stream/prejogo/estatisticas.js).
import assert from "node:assert/strict"
import { test } from "node:test"
import { campanha, comecando, confronto, destaque, doTime, ficha, manchete, partidaDoSorteio, porJogo, sequencia } from "../public/stream/prejogo/estatisticas.js"

const jog = (login, lado, pontos, extra = {}) => ({ login, nome: login, lado, gols: 1, assistencias: 0, defesas: 2, chutes: 3, pontos, ...extra })

// Day 1: a single MD3 ana+bia beat caio+davi 2–1. Day 2: a 4-team bracket; in the final, eva (drawn with caio) played
// for ana's team in place of bia, and ana's team won it.
const DIA1 = {
  id: "d1#0",
  em: "2026-12-04T20:00:00Z",
  dia: "2026-12-04",
  formato: { tam: 2, times: 2, tipo: "partida", melhorDe: 3, luan: false },
  times: [
    { nome: "Time ana", logins: ["ana", "bia"] },
    { nome: "Time caio", logins: ["caio", "davi"] },
  ],
  nomes: { ana: "Ana" },
  inscritos: ["ana", "bia", "caio", "davi", "fred"],
  partidas: [
    {
      id: "0-0", rodada: 0, a: 0, b: 1, vencedor: 0, melhorDe: 3,
      jogos: [
        { a: 3, b: 1, jogadores: [jog("ana", "a", 500, { mvp: true }), jog("bia", "a", 300), jog("caio", "b", 400), jog("davi", "b", 200)] },
        { a: 0, b: 2, jogadores: [jog("ana", "a", 200), jog("bia", "a", 100), jog("caio", "b", 600, { mvp: true }), jog("davi", "b", 300)] },
        { a: 4, b: 2, jogadores: [jog("ana", "a", 700, { mvp: true }), jog("bia", "a", 200), jog("caio", "b", 300), jog("davi", "b", 250)] },
      ],
    },
  ],
  campeao: 0,
}
const DIA2 = {
  id: "d2#0",
  em: "2026-12-05T20:00:00Z",
  dia: "2026-12-05",
  formato: { tam: 2, times: 2, tipo: "torneio", melhorDe: 1, luan: false },
  times: [
    { nome: "Time ana", logins: ["ana", "bia"] },
    { nome: "Time caio", logins: ["caio", "eva"] },
  ],
  nomes: {},
  inscritos: ["ana", "bia", "caio", "eva"],
  partidas: [
    { id: "0-0", rodada: 0, a: 0, b: 1, vencedor: 0, melhorDe: 1, jogos: [{ a: 2, b: 1, jogadores: [jog("ana", "a", 400), jog("eva", "a", 350), jog("caio", "b", 300), jog("bia", "b", 100)] }] },
  ],
  campeao: 0,
}
const DS = [DIA2, DIA1]

test("a campanha counts games, wins and the numbers", () => {
  const c = campanha(DS, "ana")
  assert.equal(c.jogos, 4)
  assert.equal(c.vitorias, 3)
  assert.equal(c.comNumeros, 4)
  assert.equal(c.pontos, 1800)
  assert.equal(c.mvps, 2)
  assert.equal(c.series, 2)
  assert.equal(c.seriesVencidas, 2)
  assert.equal(c.titulos.length, 2)
  assert.equal(c.estreia, "2026-12-04")
  assert.deepEqual(c.melhorJogo, { pontos: 700, gols: 1, dia: "2026-12-04" })
  assert.equal(porJogo(c, "pontos"), 450)
})

test("a substitute's series and title go to the team they played for, not the list's", () => {
  const eva = campanha(DS, "eva")
  assert.equal(eva.series, 1)
  assert.equal(eva.seriesVencidas, 1)
  assert.equal(eva.titulos.length, 1)
  // bia was on ana's list but played the final on the other side: she lost it and it isn't her title
  const bia = campanha(DS, "bia")
  assert.equal(bia.seriesVencidas, 1)
  assert.equal(bia.titulos.length, 1)
  assert.equal(bia.titulos[0].disputa.id, "d1#0")
})

test("a ficha names a partner, a nemesis or a victim, and a first-timer", () => {
  const caio = ficha(DS, "caio", ["ana", "bia"])
  assert.equal(caio.carrasco.login, "ana")
  assert.equal(caio.naPartida.length, 2)
  const ana = ficha(DS, "ana")
  assert.equal(ana.parceiro.login, "bia")
  assert.equal(ana.fregues.login, "caio")
  assert.equal(ana.carrasco, null)
  const fred = ficha(DS, "fred")
  assert.equal(fred.estreante, true)
  assert.equal(fred.participacoes, 1)
})

test("the confronto counts every game the two teams' players met", () => {
  const r = confronto(DS, ["ana", "bia"], ["caio", "davi"])
  assert.equal(r.jogos, 4)
  assert.equal(r.a, 3)
  assert.equal(r.b, 1)
  assert.equal(r.mesmosTimes, 3)
  assert.equal(r.duelos[0].jogos, 4)
})

test("the team's numbers and the player to watch", () => {
  const fs = ["ana", "bia"].map((l) => ficha(DS, l))
  const t = doTime(fs)
  assert.equal(t.titulos, 3)
  assert.equal(t.jogos, 8)
  assert.equal(destaque(fs).login, "ana")
  assert.equal(destaque([ficha(DS, "zeca")]), null)
})

test("the match to present, as the Campeonato scene picks it", () => {
  const s = {
    id: "s",
    formato: { tipo: "torneio", melhorDe: 3 },
    times: [{ nome: "A", logins: ["ana", "muanlartins"] }, { nome: "B", logins: ["caio"] }, { nome: "C", logins: ["x"] }, { nome: "D", logins: ["y"] }],
    nomes: {},
    agora: null,
    partidas: [
      { id: "0-0", rodada: 0, a: 0, b: 1, vencedor: null, jogos: [] },
      { id: "0-1", rodada: 0, a: 2, b: 3, vencedor: null, jogos: [] },
      { id: "1-0", rodada: 1, a: null, b: null, vencedor: null, jogos: [] },
    ],
  }
  const m = partidaDoSorteio(s)
  assert.equal(m.id, "0-0")
  assert.equal(m.rodada, "Semifinal")
  assert.equal(m.md, 3)
  assert.equal(m.a.nomes.muanlartins, "Luan")
  assert.equal(partidaDoSorteio({ ...s, agora: "0-1" }).id, "0-1")
  assert.equal(partidaDoSorteio(s, "0-1").id, "0-1")
  assert.equal(comecando(s), true)
  s.partidas[0].jogos.push({ a: 1, b: 0 })
  assert.equal(comecando(s), false)
})

test("a title made by the table (a rodízio): its champion's, with no final to look for", () => {
  const d = {
    id: "r", em: "2026-12-29T00:00:00Z", dia: "2026-12-29", formato: { tam: 2, times: 4, tipo: "torneio", melhorDe: 1, estilo: "rodizio" }, nomes: {}, inscritos: ["ana", "bia", "caio", "duda"],
    times: [...["ana", "bia", "caio", "duda"].map((l) => ({ nome: l, logins: [l] })), { nome: "ana + bia", logins: ["ana", "bia"], dupla: true }, { nome: "caio + duda", logins: ["caio", "duda"], dupla: true }],
    partidas: [{ id: "r-0", nome: "Partida 1 de 1", rodada: 0, a: 4, b: 5, vencedor: 4, melhorDe: 1, jogos: [{ a: 3, b: 1 }] }],
    campeao: 0,
  }
  assert.equal(campanha([d], "ana").titulos.length, 1)
  assert.equal(campanha([d], "bia").titulos.length, 0)
  assert.equal(campanha([d], "bia").seriesVencidas, 1)
  assert.equal(campanha([d], "caio").seriesVencidas, 0)
  assert.equal(partidaDoSorteio({ ...d, partidas: [{ ...d.partidas[0], vencedor: null, jogos: [] }] }).rodada, "Partida 1 de 1")
})

test("a run of wins counts back from the last game", () => {
  const jogo = (em, a, b) => ({ em, a, b })
  const d = { times: [{ logins: ["ana"] }, { logins: ["caio"] }], partidas: [{ a: 0, b: 1, jogos: [jogo(3, 2, 1), jogo(1, 0, 1), jogo(4, 5, 0), { a: 0, b: 9 }] }] }
  assert.equal(sequencia([d], "ana"), 2)
  assert.equal(sequencia([d], "caio"), 0)
  assert.equal(sequencia([d], "ninguem"), 0)
})

test("one headline a player, the strongest, without the match repeating itself", () => {
  const f = { estreante: false, jogos: 10, vitorias: 4, comNumeros: 10, gols: 20, assistencias: 0, defesas: 5, pontos: 3000, mvps: 1, melhorJogo: { pontos: 640 }, titulos: [{}], naPartida: [], parceiros: [] }
  assert.equal(manchete({ ...f, estreante: true }).tipo, "estreia")
  assert.deepEqual(manchete(f), { tipo: "gols", valor: "2,0", texto: "gols por jogo" })
  assert.equal(manchete(f, { usados: { gols: 1 } }).tipo, "titulos")
  assert.deepEqual(manchete(f, { seguidas: 4 }), { tipo: "sequencia", valor: "4", texto: "vitórias seguidas" })
  const contra = { ...f, naPartida: [{ login: "caio", jogos: 10, vitorias: 8 }, { login: "davi", jogos: 9, vitorias: 1 }] }
  assert.deepEqual(manchete(contra, { nome: () => "Caio" }), { tipo: "contra", valor: "8 de 10", texto: "vitórias contra Caio" })
  // few games and nothing won: their best game, never the losses
  assert.equal(manchete({ ...f, jogos: 2, comNumeros: 2, vitorias: 0, titulos: [] }).tipo, "melhor")
  assert.equal(manchete({ ...f, jogos: 2, comNumeros: 2, vitorias: 0, titulos: [] }, { usados: { melhor: 1 } }).tipo, "melhor")
  assert.equal(manchete({ ...f, jogos: 2, comNumeros: 0, melhorJogo: null, titulos: [] }).tipo, "jogos")
})
