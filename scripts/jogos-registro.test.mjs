// node --test scripts/jogos-registro.test.mjs: each of the live's games at its end, played by the room's own rules
// (infra/sala), as the screen sends it to be kept (public/stream/jogos/registro.js) and as the Σ API keeps it.
import assert from "node:assert/strict"
import { test } from "node:test"
import * as M from "../infra/sala/motor.mjs"
import { limpar } from "../infra/sigma/jogos.mjs"
import { resultado } from "../public/stream/jogos/registro.js"

const fim = (j) => limpar(resultado(M.paraOPalco(j, 0)))
const r = (j, l, d, em = 100) => M.responder(j, l, { jogo: j.id, rodada: j.rodada, ...d }, em, Math.random)

test("bomb: the last one standing first, the first one out last", () => {
  let j = ["ana", "bia", "caio"].reduce((j, l) => r(j, l, { pronto: true }), M.abrir({ id: "jogo-1", jogo: "bomba" }, 0))
  assert.equal(resultado(M.paraOPalco(j, 0)), null)
  j = M.comecar(j, 0)
  const saiu = []
  while (j.fase !== "fim") {
    j = M.mostrar(M.fechar(j, 0))
    if (j.resultado.vidas === 0) saiu.unshift(j.resultado.login)
    if (j.fase !== "fim") j = M.comecar(j, 0)
  }
  const k = fim(j)
  assert.deepEqual(k.gente.map((p) => p.lugar), [1, 2, 3])
  assert.deepEqual(k.gente.slice(1).map((p) => p.login), saiu)
})

test("draughts: who won and what each took, and a draw", () => {
  const meio = (casas) => ({ ...M.comecar(M.abrir({ id: "jogo-6", jogo: "damas", lutadores: ["ana", "bia"] }, 0), 0, () => 0), casas })
  const por = (o) => Array.from({ length: 64 }, (_, i) => o[i] ?? ".").join("")
  const j = r(meio(por({ 0: "a", 9: "b" })), "ana", { caminho: [0, 18], n: 0 })
  assert.equal(resultado(M.paraOPalco(j, 0)), null)
  assert.deepEqual(fim(M.mostrar(j)).gente, [{ login: "ana", lugar: 1, tomadas: 12 }, { login: "bia", lugar: 2, tomadas: 11 }])
  const k = fim({ ...j, fase: "fim", resultado: { vencedor: null, motivo: "lances" } })
  assert.deepEqual([k.empate, k.gente.map((p) => p.lugar)], [true, [1, 1]])
})

test("drawing: points and who only drew", () => {
  let j = M.comecar(M.abrir({ id: "jogo-2", jogo: "desenho", inscritos: ["ana", "bia", "caio", "duda"] }, 0), 0)
  while (j.fase !== "fim") {
    const artista = M.paraOPalco(j, 0).artista
    j = r(j, artista, { valor: 0 })
    if (j.rodada === 1) j = r(j, "zeca", { valor: j.palavra.texto }, 200)
    j = M.mostrar(M.fechar(j, 300))
    if (j.fase !== "fim") j = M.comecar(j, 400)
  }
  const k = fim(j)
  assert.equal(k.gente.length, 5)
  assert.equal(k.gente[0].login, "zeca")
  assert.equal(k.gente[0].desenhos, 0)
  assert.equal(k.gente.filter((p) => p.lugar === null).length, 3)
  assert.equal(k.total, 4)
})

test("quiz: everyone who answered; duels: the winner, or a tie", () => {
  const conjunto = { id: "q", titulo: "Canal", perguntas: [{ tipo: "vf", texto: "?", certa: 1, tempo: 20 }] }
  let j = M.sinal(M.comecar(M.abrir({ id: "jogo-3", jogo: "quiz", conjunto }, 0), 0), 0)
  for (const [l, valor] of [["ana", 0], ["bia", 1]]) j = r(j, l, { valor, tempo: 50 })
  assert.deepEqual(fim(M.mostrar(M.fechar(j, 200))).gente.map((p) => [p.login, p.lugar, p.certas]), [["bia", 1, 1], ["ana", 2, 0]])
  j = M.comecar(M.abrir({ id: "jogo-4", jogo: "jokenpo", lutadores: ["ana", "bia"], ate: 1 }, 0), 0)
  for (const [l, valor] of [["ana", "pedra"], ["bia", "papel"]]) j = r(j, l, { valor })
  assert.deepEqual(fim(M.mostrar(j)).gente, [{ login: "bia", lugar: 1, rodadas: 1 }, { login: "ana", lugar: 2, rodadas: 0 }])
  j = M.comecar(M.abrir({ id: "jogo-5", jogo: "danca", lutadores: ["ana", "bia"] }, 0), 0)
  const k = fim(M.mostrar(M.fechar(j, 1e6)))
  assert.deepEqual([k.empate, k.gente.map((p) => p.lugar)], [true, [1, 1]])
})

test("STOP: the points, the answers only theirs and who shouted", () => {
  let j = M.comecar(M.abrir({ id: "jogo-6", jogo: "stop", inscritos: ["ana", "bia", "caio"] }, 0), 0)
  while (j.fase !== "fim") {
    if (j.fase === "letra") {
      j = M.sinal(j, 0)
      const l = j.letra.toLowerCase()
      j = r(j, "ana", { respostas: [1, 2, 3, 4, 5].map((n) => `${l}a${n}`) })
      j = r(j, "bia", { respostas: [1, 2, 3, 4, 5].map((n) => `${l}${n === 1 ? "a1" : `b${n}`}`), stop: true })
      j = M.fechar(j, 200)
    } else j = j.fase === "correcao" ? M.fechar(j, 300) : M.comecar(j, 400)
  }
  const k = fim(j)
  assert.deepEqual(k.gente.map((p) => [p.login, p.lugar, p.pontos, p.unicas, p.paradas]), [["ana", 1, 180, 16, 0], ["bia", 1, 180, 16, 4]])
  assert.equal(k.total, 4)
})

test("ultimodepe: who is standing has a place, who fell has how many trials they got through", () => {
  const PASSO = { chamada: "comecar", prova: "comecar", tiros: "comecar", quebras: "comecar", balanco: "comecar", pulo: "comecar", anda: "fechar", parada: "fechar", recorta: "fechar", decora: "fechar", vez: "fechar" }
  let j = M.abrir({ id: "jogo-7", jogo: "ultimodepe", inscritos: ["ana", "bia", "caio", "duda"] }, 0)
  const de = (l) => j.corrida.find((p) => p.login === l)
  for (let t = 0; j.fase !== "fim"; t += 70_000) {
    // duda moves under the doll's eyes, caio breaks the biscuit, bia jumps onto the false pane
    if (j.fase === "anda") for (const p of j.corrida.filter((p) => !p.fora && p.chegou === null)) j = r(j, p.login, { andou: j.canto.dura, ...(p.login === "duda" && { mexeu: true }) }, j.fecha)
    if (j.fase === "recorta") for (const l of ["caio", "ana", "bia"]) if (!de(l).fora) j = r(j, l, l === "caio" ? { corte: 0.2, trincas: 3 } : { corte: 1, trincas: 0 }, j.fecha - (l === "ana" ? 9000 : 0))
    if (j.fase === "vez") j = r(j, M.paraOPalco(j, t).vez, { lado: 1 - j.ponte.certo[j.ponte.feitas.length] }, t)
    j = M[PASSO[j.fase]](j, t)
  }
  assert.deepEqual(fim(j).gente.map((p) => [p.login, p.lugar, p.provas]), [["ana", 1, 3], ["bia", null, 2], ["caio", null, 1], ["duda", null, 0]])
})

test("maldade: the runner has the rounds they got through, the others who they got and helped get", () => {
  let j = M.abrir({ id: "jogo-8", jogo: "maldade", inscritos: ["luan", "ana", "bia", "caio"], lutadores: ["luan"], vidas: 5 }, 0)
  j = M.fechar(M.comecar(j, 0), 0)
  for (const morte of [{ dono: "bia", ajuda: "caio" }, { dono: "bia" }, { dono: "ana" }, { dono: null }, { dono: "bia" }]) j = r(j, "luan", { morte, vida: j.vida, resta: 50_000 }, 0)
  const k = fim(M.mostrar(j))
  assert.deepEqual(k.gente.map((p) => [p.login, p.lugar, p.mortes, p.passes, p.passou]), [["bia", 1, 3, 0, undefined], ["ana", 2, 1, 0, undefined], ["caio", 3, 0, 1, undefined], ["luan", null, undefined, undefined, 0]])
})
