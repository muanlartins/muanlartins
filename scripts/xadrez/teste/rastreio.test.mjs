import assert from "node:assert/strict"
import test from "node:test"
import { Chess } from "chess.js"
import { Rastreio, daFen } from "../leitor/rastreio.js"
import { candidatos, desfecho, lancesDo, mesmaPartida } from "../chesscom.mjs"
import { faixas, lerNome, lerRelogio } from "../leitor/letras.js"

/** A perfect picture of a position; `ilegiveis` squares say nothing. */
const foto = (fen, ilegiveis = []) => daFen(fen).map((p, i) => Float32Array.from({ length: 13 }, (_, k) => (ilegiveis.includes(i) ? 60 : k === p ? 0.5 : 20)))
const depois = (...sans) => { const j = new Chess(); sans.forEach((s) => j.move(s)); return j.fen() }
const novo = () => { const r = new Rastreio(Chess); r.comecar(); return r }
/** The same picture held for a while. */
function segurar(r, fen, de, ms, ilegiveis) { let ultimo; for (let t = de; t <= de + ms; t += 40) { const x = r.ver(foto(fen, ilegiveis), t); if (!["igual", "esperando"].includes(x.tipo)) ultimo = x } return ultimo }
const sans = (r) => r.lances.map((l) => l.san)

test("follows one move, castling, en passant and a promotion", () => {
  const jogo = "e4 a6 e5 d5 exd6 Nf6 Nf3 g6 Be2 Bg7 O-O O-O dxc7 Nbd7 cxd8=N".split(" ")
  const r = novo()
  jogo.forEach((_, i) => segurar(r, depois(...jogo.slice(0, i + 1)), i * 1000, 200))
  assert.deepEqual(sans(r), jogo)
})
test("a picture that lasts one frame isn't a move", () => {
  const r = novo()
  assert.equal(r.ver(foto(depois("e4")), 0).tipo, "esperando")
  assert.equal(r.ver(foto(depois()), 40).tipo, "igual")
  assert.deepEqual(sans(r), [])
})
test("a piece in the air and an illegal premove are waited out", () => {
  const r = novo()
  const noAr = depois().replace("PPPPPPPP", "PPPP1PPP")
  assert.equal(segurar(r, noAr, 0, 1000), undefined)
  // Black's premove drawn before White moves
  assert.equal(segurar(r, depois().replace("pppppppp/8/8", "pppp1ppp/8/4p3"), 1000, 1000), undefined)
  segurar(r, depois("e4", "e5"), 2000, 200)
  assert.deepEqual(sans(r), ["e4", "e5"])
})
test("catches up with four moves missed", () => {
  const r = novo()
  segurar(r, depois("e4", "e5", "Nf3", "Nc6"), 0, 900)
  assert.equal(r.jogo.fen().split(" ")[0], depois("e4", "e5", "Nf3", "Nc6").split(" ")[0])
  assert.equal(r.lances.length, 4)
})
test("an arrow over other squares doesn't stop a move, over where it lands it does", () => {
  const r = novo()
  segurar(r, depois("e4"), 0, 200, [0, 9, 18])
  assert.deepEqual(sans(r), ["e4"])
  const s = novo()
  assert.equal(segurar(s, depois("e4"), 0, 300, [36]), undefined)
})
test("a hover read as a move is put right", () => {
  const r = novo()
  segurar(r, depois("e3"), 0, 200)
  segurar(r, depois("e4"), 300, 500)
  assert.deepEqual(sans(r), ["e4"])
  segurar(r, depois(), 1000, 1500)
  assert.deepEqual(sans(r), [])
})
test("takes a position halfway through a game", () => {
  const r = novo()
  const fen = depois("e4", "e5", "Nf3", "Nc6", "Bb5", "a6")
  assert.ok(r.adotar(foto(fen), "w"))
  assert.equal(r.jogo.fen().split(" ").slice(0, 3).join(" "), fen.split(" ").slice(0, 3).join(" "))
})
test("the clocks and the names out of the OCR", () => {
  assert.equal(lerRelogio("4:59"), 299000)
  assert.equal(lerRelogio("0:09.4"), 9400)
  assert.equal(lerRelogio("1:00:00"), 3600000)
  assert.equal(lerRelogio("459"), null)
  assert.deepEqual(lerNome("EN GothamChess (2908) ="), { nome: "GothamChess", rating: 2908 })
  assert.equal(lerNome("Oponente"), null)
})
test("a strip that doesn't fit the picture is left out", () => assert.equal(faixas({ x: 0, y: 0, lado: 800 }, 1, 800).relogioCima, null))
test("the spellings an OCR'd name may have", () => {
  assert.equal(candidatos("fulano")[0], "fulano")
  assert.ok(candidatos("Il_1").length <= 10)
  assert.ok(candidatos("muan1artins").includes("muanlartins"))
  assert.deepEqual(candidatos("muaniartins", "muanlartins"), ["muanlartins"])
})
test("knows its game among the finished ones", () => {
  const jogo = { end_time: 2000, pgn: '[White "Eu"]\n\n1. e4 {[%clk 0:04:59]} 1... e5 {[%clk 0:04:58]} 2. Nf3 {[%clk 0:04:57]} 2... Nc6 {[%clk 0:04:50]} 3. Bb5 {[%clk 0:04:50]} 1-0\n', white: { username: "Eu", result: "win", rating: 1500 }, black: { username: "Outro", result: "resigned", rating: 1490 } }
  const lido = (...s) => ({ partida: 1000000, minhaCor: "w", inicioFen: new Chess().fen(), lances: s.map((san) => ({ san })) })
  assert.ok(mesmaPartida(jogo, lido("e4", "e5", "Nf3", "Nc6"), "eu"))
  assert.ok(!mesmaPartida(jogo, lido("d4", "e5", "Nf3", "Nc6"), "eu"))
  assert.ok(!mesmaPartida(jogo, { ...lido("e4", "e5"), partida: 3000000 }, "eu"))
  assert.deepEqual(desfecho(jogo).resultado, { vencedor: "w", motivo: "desistência" })
  assert.equal(lancesDo(jogo.pgn, Chess).lances.length, 5)
})
test("a pawn seen halfway through its two steps isn't a move of one", () => {
  const r = novo()
  segurar(r, depois("d4"), 0, 200)
  segurar(r, depois("d4", "c6"), 1000, 200)
  segurar(r, depois("d4", "c5"), 1240, 200)
  assert.deepEqual(sans(r), ["d4", "c5"])
})
