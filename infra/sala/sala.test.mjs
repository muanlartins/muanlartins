// node --test infra/sala/sala.test.mjs: the live games' rules and room. CI's zip leaves this file out.

import assert from "node:assert/strict"
import { test } from "node:test"
import * as D from "./danca-notas.mjs"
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

test("faroeste: shooting before the yellow loses; after it, however fast, counts", () => {
  assert.equal(r(novo("faroeste"), "ana", { antes: true }).resultado.vencedor, 1)
  const rapida = r(M.sinal(novo("faroeste"), 0), "ana", { tempo: 0 }, 50)
  assert.deepEqual([rapida.fase, rapida.respostas.ana], ["sinal", 1])
  assert.deepEqual(r(rapida, "bia", { tempo: 300 }, 350).resultado, { vencedor: 0, tempos: [1, 300] })
  // the screen had it already, this phone hadn't
  assert.deepEqual(r(M.sinal(novo("faroeste"), 0), "ana", { antes: true }, 50).resultado, { vencedor: 1, tempos: ["queimou", null] })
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

// ---------- the dance ----------
const musica = D.musicaDe("g")
const notas = D.notasDe(musica)
const FIM = M.tempoDaDanca("g")
/** Every note tapped `dt` ms off, held whole. */
const tudo = (dt, quais = () => true) => Object.fromEntries(notas.map((_, i) => [i, [dt, 1]]).filter(([i]) => quais(i)))

test("the songs: notes in order, in lanes, none on top of another", () => {
  for (const m of D.MUSICAS) {
    const ns = D.notasDe(m)
    const ate = [-1, -1, -1, -1]
    ns.forEach((n, i) => {
      assert.ok(n.faixa >= 0 && n.faixa < 4 && n.t >= 0 && n.t + n.dur < D.duracaoDe(m), `${m.id} ${i}`)
      assert.ok(!i || n.t >= ns[i - 1].t, `${m.id} ${i} out of order`)
      assert.ok(n.t - ate[n.faixa] > 0.15, `${m.id} ${i}: too close in its lane`)
      ate[n.faixa] = n.t + n.dur
    })
    assert.ok(ns.filter((n, i) => ns.some((o, k) => k !== i && Math.abs(o.t - n.t) < 1e-6)).every((n) => n.dupla))
    assert.ok(ns.every((n) => ns.filter((o) => o.t <= n.t && o.t + Math.max(o.dur, 0.05) > n.t).length <= 2), "two thumbs are enough")
  }
})

test("dança: the crowd votes and may change, the dancers don't, and the vote doesn't decide", () => {
  let j = novo("danca")
  assert.equal(j.fase, "tocando")
  j = r(j, "caio", { valor: 0 })
  j = r(j, "caio", { valor: 1 })
  j = r(j, "duda", { valor: 1 })
  j = r(j, "ana", { toques: tudo(20), ate: notas.length }, FIM)
  assert.equal(M.paraOPalco(j, 0).votos, 2)
  assert.equal(M.paraOPalco(j, 0).resultado, null)
  const { vencedor, votos, favorito, placar } = M.fechar(j, FIM).resultado
  assert.deepEqual([vencedor, votos, favorito], [0, [0, 2], 1])
  assert.equal(placar[0].maior, notas.length)
  assert.equal(placar[1].pontos, 0)
  assert.equal(M.mostrar(M.fechar(novo("danca"), FIM)).fase, "fim")
})

test("dança: the room counts the score; a miss breaks the combo and off time is worth less", () => {
  const com = (toques) => M.fechar(r(novo("danca"), "ana", { toques, ate: notas.length }, FIM), FIM).resultado.placar[0]
  const certo = com(tudo(0))
  assert.ok(certo.pontos > com(tudo(90)).pontos)
  assert.equal(com(tudo(500)).errou, notas.length)
  const furado = com(tudo(0, (i) => i !== 30))
  assert.deepEqual([furado.errou, furado.maior], [1, notas.length - 31])
})

test("dança: no note before its time, none changed later, and a hold only grows", () => {
  let j = r(novo("danca"), "ana", { toques: tudo(0), ate: 999 }, D.CONTAGEM + notas[3].t * 1000)
  assert.ok(j.respostas.ana.ate < 10)
  const antes = j.respostas.ana.ate
  j = r(j, "ana", { toques: { 0: [50, 1], [antes]: [10, 0] }, ate: antes }, FIM)
  assert.deepEqual(j.respostas.ana.toques[0], [0, 1])
  j = r(j, "ana", { toques: { [antes]: [-40, 0.5] }, ate: antes + 3 }, FIM)
  assert.deepEqual(j.respostas.ana.toques[antes], [10, 0.5])
  j = r(j, "ana", { toques: { [antes + 1]: [0, 1] }, ate: antes + 3 }, FIM)
  assert.equal(j.respostas.ana.toques[antes + 1], undefined, "it was already skipped")
  assert.doesNotThrow(() => r(j, "ana", { toques: { x: 1, 2: "a" }, ate: "b" }, FIM))
})

test("dança: ready before the song, and the phone that comes back gets its notes", () => {
  let j = M.abrir({ id: "g", jogo: "danca", lutadores: ["ana", "bia"] }, 0)
  j = r(j, "bia", { pronto: true })
  assert.throws(() => r(j, "caio", { pronto: true }), recusa("torcida"))
  assert.deepEqual(M.paraOPalco(j, 0).prontos, [false, true])
  j = r(M.comecar(j, 0), "ana", { toques: { 0: [5, 0] }, ate: 1 }, FIM)
  assert.deepEqual(M.paraOJogador(j, "ana", 0).minha, { ate: 1, toques: { 0: [5, 0] } })
  assert.equal(M.paraOJogador(j, "bia", 0).minha, null)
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

test("room: who asked to play, in order, until they're called; and the two say they're there", async () => {
  const { sala, ultima } = montar()
  await sala.receber("tv", { t: "palco", chave: "k" })
  for (const g of ["ana", "bia", "caio"]) await sala.receber(g, { t: "entrar", token: g })
  assert.deepEqual(ultima("ana", "sala"), { t: "sala", gente: ["ana", "bia", "caio"], querem: [] })
  await sala.receber("caio", { t: "quero", sim: true, ha: 1000 })
  await sala.receber("ana", { t: "quero", sim: true, ha: 500 })
  await sala.receber("caio", { t: "quero", sim: true })
  await sala.receber("bia", { t: "quero", sim: true, ha: 9000 })
  await sala.receber("bia", { t: "quero", sim: false })
  for (const [id, t] of [["tv", "presentes"], ["bia", "sala"]]) assert.deepEqual(ultima(id, t).querem, ["caio", "ana"])
  await sala.receber("tv", { t: "acao", acao: "abrir", id: "g", jogo: "faroeste", lutadores: ["caio", "bia"] })
  assert.deepEqual(ultima("tv", "presentes").querem, ["ana"])
  await sala.receber("bia", { t: "resposta", jogo: "g", rodada: 0, pronto: true })
  await sala.receber("ana", { t: "resposta", jogo: "g", rodada: 0, pronto: true })
  assert.equal(ultima("ana", "erro").codigo, "torcida")
  assert.deepEqual(ultima("tv", "jogo").jogo.prontos, [false, true])
  await sala.receber("tv", { t: "acao", acao: "comecar", jogo: "g", rodada: 0 })
  assert.deepEqual([ultima("tv", "jogo").jogo.fase, ultima("tv", "jogo").jogo.prontos], ["espera", [false, false]])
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

test("the room's clock on a page's: the quickest ping is trusted, and a late notice doesn't move the song", async () => {
  const { criarAcerto } = await import("../../public/stream/jogos/acerto.js")
  const a = criarAcerto(() => {})
  const p = performance.now()
  assert.ok(Math.abs(a.fecha({ fechaEm: 9e12, falta: 500 }) - p - 500) < 50, "no ping yet: what was left")
  a.pong({ eu: p - 400, agora: 1000 }) // a slow one
  a.pong({ eu: performance.now() - 2, agora: 5000 })
  const certo = a.fecha({ fechaEm: 8000, falta: 3000 })
  assert.ok(Math.abs(certo - performance.now() - 3000) < 50)
  a.pong({ eu: performance.now() - 300, agora: 5000 })
  assert.equal(a.fecha({ fechaEm: 8000, falta: 4000 }), certo, "told a second late")
  assert.ok(Math.abs(a.fecha({ fechaEm: 8000, falta: 1000 }) - performance.now() - 1000) < 50, "a phone that slept never shows more time than the room has")
  assert.equal(a.fecha({ fechaEm: null, falta: null }), null)
})

const APARELHO = (n) => `aparelho-de-teste-${n}`
const semConta = (sala, id, nome, n = id) => sala.receber(id, { t: "entrar", nome, aparelho: APARELHO(n) })
const QUIZ = { id: "q", titulo: "Q", perguntas: [{ tipo: "vf", texto: "É?", certa: 0, tempo: 20 }, { tipo: "vf", texto: "E agora?", certa: 0, tempo: 20 }] }

test("without Twitch: only a name, never a login's, and the same person when they come back", async () => {
  const { sala, ultima } = montar()
  await sala.receber("tv", { t: "palco", chave: "k" })
  await semConta(sala, "a", "  João  P. ")
  assert.equal(ultima("a", "voce").login, "joão p. (anon)")
  await semConta(sala, "b", "JOÃO P.")
  assert.equal(ultima("b", "voce").login, "joão p. 2 (anon)")
  await sala.sair("a")
  await semConta(sala, "a2", "joão p.", "a")
  assert.equal(ultima("a2", "voce").login, "joão p. (anon)")
  assert.doesNotMatch(JSON.stringify(ultima("tv", "presentes")), /aparelho/)
  for (const ruim of ["", "<b>oi</b>", "x".repeat(17), "...", "ana (anon)"]) {
    await semConta(sala, "z", ruim)
    assert.equal(ultima("z", "erro").codigo, "nome", ruim)
  }
  await semConta(sala, "c", "muanlartins")
  await sala.receber("tv", { t: "vincular", de: "muanlartins (anon)", para: "muanlartins" })
  await sala.receber("c", { t: "conjuntos" })
  assert.equal(ultima("c", "erro").codigo, "mensagem", "linked isn't signed in")
})

test("without Twitch: linked in the middle of a quiz, the points go along; undone; put out", async () => {
  const { sala, loja, ultima } = montar({ conjuntos: [QUIZ] })
  await sala.receber("tv", { t: "palco", chave: "k" })
  await sala.receber("ana", { t: "entrar", token: "ana" })
  await semConta(sala, "x", "zé")
  const acao = (acao, rodada) => sala.receber("tv", { t: "acao", acao, jogo: "g", rodada })
  await sala.receber("tv", { t: "acao", acao: "abrir", id: "g", jogo: "quiz", conjunto: "q" })
  await acao("comecar", 0)
  await acao("sinal", 1)
  await sala.receber("x", { t: "resposta", jogo: "g", rodada: 1, valor: 0 })
  await acao("fechar", 1)
  await acao("mostrar", 1)
  const { pontos } = ultima("x", "jogo").jogo
  assert.ok(pontos > 0)
  const liga = async (de, para) => (await sala.receber("tv", { t: "vincular", de, para }), ultima("tv", "vinculo").erro)
  assert.equal(await liga("zé (anon)", "ana"), "ocupado")
  assert.equal(await liga("zé (anon)", "não vale"), "login")
  assert.equal(await liga("ana", "bia"), "saiu", "only who has no account")
  assert.equal(await liga("zé (anon)", "@Ze_Real"), undefined)
  assert.equal(ultima("x", "voce").login, "ze_real")
  assert.equal(ultima("x", "jogo").jogo.pontos, pontos)
  assert.equal(ultima("x", "jogo").jogo.resultado.acertou, true)
  assert.deepEqual(ultima("tv", "presentes"), { t: "presentes", gente: ["ana", "ze_real"], querem: [], anonimos: [{ nome: "zé", login: "ze_real" }] })
  assert.deepEqual(ultima("tv", "jogo").jogo.ranking.map((r) => r.login), ["ze_real"])
  await sala.sair("x")
  await semConta(sala, "x2", "zé", "x")
  assert.equal(ultima("x2", "voce").login, "ze_real", "the link stays")
  assert.equal(await liga("ze_real", ""), undefined)
  assert.equal(ultima("x2", "voce").login, "zé (anon)")
  await sala.receber("tv", { t: "tirar", de: "zé (anon)" })
  assert.equal(ultima("x2", "erro").codigo, "tirado")
  assert.deepEqual((await loja.conexoes()).map((c) => c.id), ["tv", "ana"])
  assert.deepEqual(ultima("tv", "jogo").jogo.ranking, [])
  await semConta(sala, "x3", "outro nome", "x")
  assert.equal(ultima("x3", "erro").codigo, "tirado")
  await sala.receber("ana", { t: "tirar", de: "ana" })
  assert.equal(ultima("ana", "erro").codigo, "mensagem")
})

test("without Twitch: in a duel, and not swapped while it's on", async () => {
  const { sala, ultima } = montar()
  await sala.receber("tv", { t: "palco", chave: "k" })
  await sala.receber("ana", { t: "entrar", token: "ana" })
  await semConta(sala, "x", "zé")
  await sala.receber("tv", { t: "acao", acao: "abrir", id: "g", jogo: "jokenpo", lutadores: ["ana", "zé (anon)"] })
  assert.equal(ultima("x", "jogo").jogo.eu, 1)
  await sala.receber("tv", { t: "vincular", de: "zé (anon)", para: "ze" })
  assert.equal(ultima("tv", "vinculo").erro, "jogando")
})

test("the stream swaps who was called, lowers a hand, and puts anyone out of the room until forgiven", async () => {
  const caixas = new Map()
  const loja = lojaNaMemoria()
  const sala = criarSala({ loja, enviar: async (id, m) => (caixas.set(id, [...(caixas.get(id) ?? []), m]), true), usuario: async (t) => ({ login: t }), chave: (c) => c === "k" })
  const ultima = (id, t) => caixas.get(id)?.findLast((m) => m.t === t)
  await sala.receber("tv", { t: "palco", chave: "k" })
  for (const l of ["ana", "bia", "caio"]) await sala.receber(l, { t: "entrar", token: l })
  for (const l of ["caio", "bia"]) await sala.receber(l, { t: "quero", sim: true })
  await sala.receber("tv", { t: "baixar", login: "bia" })
  assert.deepEqual(ultima("tv", "presentes").querem, ["caio"])
  await sala.receber("tv", { t: "acao", acao: "abrir", id: "g", jogo: "jokenpo", lutadores: ["ana", "bia"] })
  await sala.receber("bia", { t: "resposta", jogo: "g", rodada: 0, pronto: true })
  const trocar = (login, para, de = "tv") => sala.receber(de, { t: "jogador", jogo: "g", faz: "trocar", login, para })
  await trocar("ana", "ninguem")
  await trocar("ana", "caio", "bia") // (a phone can't)
  assert.deepEqual(ultima("tv", "jogo").jogo.lutadores, ["ana", "bia"])
  await trocar("ana", "caio")
  assert.deepEqual([ultima("tv", "jogo").jogo.lutadores, ultima("tv", "jogo").jogo.prontos], [["caio", "bia"], [false, true]])
  assert.deepEqual(ultima("tv", "presentes").querem, [], "called, the hand comes down")
  await sala.receber("tv", { t: "tirar", de: "ana" })
  assert.equal(ultima("ana", "erro").codigo, "tirado")
  assert.deepEqual([ultima("tv", "presentes").gente, ultima("tv", "tirados").lista], [["bia", "caio"], ["ana"]])
  await sala.receber("ana2", { t: "entrar", token: "ana" })
  assert.equal(ultima("ana2", "erro").codigo, "tirado")
  await sala.receber("tv", { t: "perdoar", de: "ana" })
  await sala.receber("ana2", { t: "entrar", token: "ana" })
  assert.deepEqual([ultima("tv", "presentes").gente, ultima("tv", "tirados").lista], [["ana", "bia", "caio"], []])
})
