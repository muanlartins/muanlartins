// node --test infra/sala/rodas.test.mjs: the bomb's and the drawing's rules, and what of each the room tells whom.

import assert from "node:assert/strict"
import { test } from "node:test"
import { existe, LETRAS, prazoDa, RODA_MAX } from "./bomba.mjs"
import { artistaDe, CORTE, cortar, FOLGA_CELULAR, julgar, mascara, PISO, TEMPO_DESENHO } from "./desenho.mjs"
import { TEMAS } from "./desenho-palavras.mjs"
import * as M from "./motor.mjs"
import { criarSala, lojaNaMemoria } from "./sala.mjs"

const recusa = (codigo) => (e) => e instanceof M.Recusa && e.message === codigo
const semente = (s = 1) => () => ((s = (s * 16807) % 2147483647), s / 2147483647)
const r = (j, login, dado, em = 100, sorte = semente(3)) => M.responder(j, login, { jogo: "g", rodada: j.rodada, ...dado }, em, sorte)
const daVez = (j) => j.roda[j.vez].login
/** Any word of the examples with the syllable, or null. */
const resposta = (j) => j.exemplos.find((e) => !j.usadas.includes(e.normalize("NFD").replace(/\p{M}/gu, "")))

test("the dictionary: words with and without accents' help, plurals, and nothing made up", () => {
  for (const p of ["casa", "canções", "arraial", "jogadores", "correram", "zumbi", "abacaxis", "aba"]) assert.ok(existe(p.normalize("NFD").replace(/\p{M}/gu, "")), p)
  for (const p of ["xqzt", "muanlartins", "aaaaa", "zzzz", "casaa"]) assert.ok(!existe(p), p)
})

const roda = (nomes, sorte = semente(7)) => M.comecar(nomes.reduce((j, n) => r(j, n, { pronto: true }), M.abrir({ id: "g", jogo: "bomba" }, 0)), 0, sorte)

test("bomb: people come in and out only in the call, up to the ring's size", () => {
  let j = M.abrir({ id: "g", jogo: "bomba", inscritos: ["ana"] }, 0)
  j = r(r(j, "bia", { pronto: true }), "ana", { pronto: false })
  assert.deepEqual(j.roda.map((p) => p.login), ["bia"])
  for (let i = 0; i < RODA_MAX - 1; i++) j = r(j, `p${i}`, { pronto: true })
  assert.throws(() => r(j, "mais_um", { pronto: true }), recusa("lotada"))
  assert.throws(() => M.comecar(M.abrir({ id: "g", jogo: "bomba" }, 0), 0), recusa("vazia"))
  assert.throws(() => r(roda(["ana", "bia"]), "caio", { pronto: true }), recusa("comecou"))
})

test("bomb: a word passes it on; what doesn't count changes nothing", () => {
  let j = roda(["ana", "bia", "caio"])
  const eu = daVez(j)
  const outro = j.roda.find((p) => p.login !== eu).login
  assert.throws(() => r(j, outro, { valor: resposta(j) }), recusa("vez"))
  assert.throws(() => r(j, eu, { valor: "xx" }), recusa("palavra"))
  assert.throws(() => r(j, eu, { valor: `zz${j.silaba.s}zz` }), recusa("palavra"))
  assert.throws(() => r(j, eu, { valor: j.silaba.s === "ar" ? "bode" : "ar condicionado" }), (e) => e instanceof M.Recusa)
  const p = resposta(j)
  const era = j
  j = r(j, eu, { valor: ` ${p.toUpperCase()} ` }, era.fecha - 10)
  assert.notEqual(daVez(j), eu)
  assert.equal(j.rodada, era.rodada + 1)
  assert.equal(j.ultima.palavra, p)
  assert.equal(j.fecha, era.fecha - 10 + prazoDa(0), "a turn's time is whole, whatever the one before took")
  assert.deepEqual([0, 3, 6, 40].map((v) => prazoDa(v)), [12_000, 9_000, 6_000, 6_000])
  // the same word again, whoever says it
  const mesma = { ...j, silaba: era.silaba }
  assert.throws(() => r(mesma, daVez(mesma), { valor: p }), recusa("usada"))
})

test("bomb: it goes off, lives run out, the last one standing wins", () => {
  let j = roda(["ana", "bia"])
  const vidas = j.roda[0].vidas
  const perde = daVez(j)
  let estouros = 0
  for (let i = 0; i < 40 && j.fase !== "fim"; i++) {
    if (daVez(j) !== perde) {
      j = r(j, daVez(j), { valor: resposta(j) }, 100, semente(i + 1))
      continue
    }
    j = M.fechar(j, 100, () => 0)
    estouros++
    assert.equal(j.resultado.login, perde)
    assert.ok(j.resultado.exemplo.length > 2)
    j = M.mostrar(j)
    if (j.fase === "estouro") j = M.comecar(j, 100, semente(i + 9))
  }
  assert.equal(estouros, vidas)
  assert.equal(j.fase, "fim")
  assert.deepEqual(j.podio, [j.roda.find((p) => p.login !== perde).login, perde])
})

test("bomb: alone, it goes on until the lives are over; a big ring has one less", () => {
  let j = roda(["ana"])
  for (let i = 0; i < 3; i++) {
    j = M.mostrar(M.fechar(j, 0, () => 0))
    if (i < 2) j = M.comecar(j, 0)
  }
  assert.equal(j.fase, "fim")
  assert.equal(roda(["a", "b", "c", "d", "e", "f"]).roda[0].vidas, 2)
})

test("bomb: every letter used gives a life back", () => {
  let j = roda(["ana", "bia"])
  const i = j.vez
  const p = resposta(j)
  const letras = [...LETRAS].filter((c) => !p.normalize("NFD").includes(c)).join("")
  j = { ...j, roda: j.roda.map((x, k) => (k === i ? { ...x, vidas: 1, letras } : x)) }
  j = r(j, daVez(j), { valor: p })
  assert.deepEqual([j.roda[i].vidas, j.roda[i].letras, j.ultima.bonus], [2, "", true])
})

test("bomb: every syllable asked has a word in the dictionary, at every lap", () => {
  const sorte = semente(11)
  for (let v = 0; v < 12; v++)
    for (let n = 0; n < 40; n++) {
      const j = M.comecar({ ...roda(["ana", "bia"], sorte), fase: "estouro", voltas: v }, 0, sorte)
      const p = resposta(j).normalize("NFD").replace(/\p{M}/gu, "")
      assert.ok(p.includes(j.silaba.s) && existe(p), `${j.silaba.s}: ${p}`)
    }
})

const desenho = (nomes = ["ana", "bia"]) => M.comecar(M.abrir({ id: "g", jogo: "desenho", inscritos: nomes }, 0), 0, semente(5))
const desenhando = (nomes) => ((j) => r(j, artistaDe(j), { valor: 0 }, 1000))(desenho(nomes))

test("drawing: right, one letter away, wrong", () => {
  assert.equal(julgar("Pão de Açúcar", "pao de acucar"), "certo")
  assert.equal(julgar("cachorro-quente", "Cachorro quente"), "certo")
  assert.equal(julgar("pirâmide", "piramede"), "perto")
  assert.equal(julgar("rei", "lei"), "", "a short word's neighbours are other words")
  assert.equal(julgar("pirâmide", "castelo"), "")
})

test("drawing: only the artist picks and only the others guess; sooner is worth more", () => {
  let j = desenho(["ana", "bia", "caio", "duda"])
  const artista = artistaDe(j)
  const [a, b, c] = j.artistas.filter((x) => x !== artista)
  assert.throws(() => r(j, a, { valor: 0 }), recusa("vez"))
  j = r(j, artista, { valor: 1 }, 1000)
  assert.equal(j.palavra.texto, desenho(["ana", "bia", "caio", "duda"]).opcoes[1].texto)
  assert.throws(() => r(j, artista, { valor: j.palavra.texto }), recusa("vez"))
  assert.throws(() => r(j, a, { valor: "nada a ver" }, 1000), recusa("errado"))
  j = r(j, a, { valor: j.palavra.texto }, 5_000)
  assert.throws(() => r(j, a, { valor: j.palavra.texto }, 5_000), recusa("repetida"))
  j = r(j, b, { valor: j.palavra.texto }, 60_000)
  assert.throws(() => r(j, c, { valor: j.palavra.texto }, 90_000), recusa("fechou"))
  j = M.fechar(j, 81_000, semente(1))
  assert.ok(j.resultado.ganhos[a] > j.resultado.ganhos[b])
  assert.equal(j.resultado.ganhos[artista], 70)
  assert.equal(j.pontos[c], undefined)
})

test("drawing: nobody right, nobody's points; annulled, neither; few artists draw twice", () => {
  let j = desenhando()
  assert.equal(j.total, 4)
  assert.deepEqual(M.fechar(j, 0).pontos, {})
  j = r(j, j.artistas.find((a) => a !== artistaDe(j)), { valor: j.palavra.texto }, 2000)
  assert.deepEqual(M.anular(j, 0).pontos, {})
  const artistas = []
  j = M.mostrar(M.fechar(j, 0))
  while (j.fase === "placar") {
    j = M.comecar(j, 0, semente(j.rodada))
    artistas.push(artistaDe(j))
    j = M.mostrar(M.fechar(M.fechar(j, 0, semente(2)), 0))
  }
  assert.equal(j.fase, "fim")
  assert.equal(artistas.length, 3)
})

test("drawing: the letters given never tell a short word", () => {
  let j = { ...desenhando(), palavra: { texto: "rei", tema: "Gente" } }
  j = M.sinal(j, 0, semente(1))
  assert.equal(M.paraOPalco(j, 0).maisDicas, false)
  assert.throws(() => M.sinal(j, 0, semente(2)), recusa("dicas"), "asked again, it changes nothing and tells nobody")
  assert.equal(mascara(j).replace(/[^_]/g, "").length, 2)
  j = { ...j, dicas: [], palavra: { texto: "pão de queijo", tema: "Comida" } }
  assert.equal(mascara(j), "___ __ ______")
})

test("drawing: each hit takes ten seconds off the clock, never under the floor, and costs the others no points", () => {
  let j = desenhando(["ana", "bia", "caio", "duda", "edu"])
  const outros = j.artistas.filter((a) => a !== artistaDe(j))
  const acerta = (l, em) => (j = r(j, l, { valor: j.palavra.texto }, em))
  const inicio = j.sinal
  const fim = j.fecha
  acerta(outros[0], inicio + 20_000)
  assert.deepEqual([j.fecha, j.corte], [fim - CORTE, CORTE])
  // 17 s left: only two go
  acerta(outros[1], j.fecha - PISO - 2_000)
  assert.deepEqual([j.fecha, j.corte], [fim - CORTE - 2_000, 2_000])
  acerta(outros[2], j.fecha - 5_000)
  assert.deepEqual([j.fecha, j.corte], [fim - CORTE - 2_000, 0])
  assert.deepEqual(cortar(1_000, 1_800), { fecha: 1_000, corte: 0 }, "a guess on its way when the time ended")
  const aos = (l, em) => r(desenhando(["ana", "bia", "caio", "duda", "edu"]), l, { valor: j.palavra.texto }, em).respostas[l].ganho
  assert.equal(aos(outros[1], inicio + 40_000) - 10, r(r(desenhando(["ana", "bia", "caio", "duda", "edu"]), outros[0], { valor: j.palavra.texto }, inicio + 1_000), outros[1], { valor: j.palavra.texto }, inicio + 40_000).respostas[outros[1]].ganho, "only the first's bonus apart")
})

test("drawing: a theme picked for the game gives all its words; none is drawn twice", () => {
  for (const tema of Object.keys(TEMAS)) {
    const lista = TEMAS[tema].split(", ")
    assert.equal(new Set(lista).size, lista.length, tema)
    assert.ok(lista.every((p) => p.length <= 40), tema)
    const sorte = semente(tema.length + 2)
    let j = M.comecar(M.abrir({ id: "g", jogo: "desenho", tema, inscritos: Array.from({ length: 12 }, (_, i) => `p${i}`) }, 0), 0, sorte)
    const feitas = []
    for (;;) {
      assert.equal(new Set(j.opcoes.map((o) => o.texto)).size, 3)
      assert.ok(j.opcoes.every((o) => o.tema === tema && !feitas.includes(o.texto)))
      j = M.fechar(j, 0, sorte)
      feitas.push(j.palavra.texto)
      j = M.mostrar(M.fechar(j, 0, sorte))
      if (j.fase === "fim") break
      j = M.comecar(j, 0, sorte)
    }
    assert.equal(feitas.length, 12)
  }
  const mistura = M.comecar(M.abrir({ id: "g", jogo: "desenho", tema: "constructor", inscritos: ["ana"] }, 0), 0, semente(1))
  assert.equal(mistura.escolhido, null)
  assert.equal(new Set(mistura.opcoes.map((o) => o.tema)).size, 3)
})

test("whoever plays on a phone has more time: to draw, and in each turn of the bomb", async () => {
  const { sala, ultima, entrar } = montar(["ana"])
  await entrar()
  await sala.receber("tia", { t: "entrar", token: "tia", celular: true })
  await sala.receber("tia", { t: "quero", sim: true })
  await sala.receber("tv", { t: "acao", acao: "abrir", id: "g", jogo: "desenho", tema: "Fácil" })
  await sala.receber("tv", { t: "acao", acao: "comecar", jogo: "g", rodada: 0 })
  await sala.receber("tia", { t: "resposta", jogo: "g", rodada: 1, valor: 0 })
  assert.deepEqual([ultima("tv", "jogo").jogo.falta, ultima("tv", "jogo").jogo.escolhido], [TEMPO_DESENHO + FOLGA_CELULAR, "Fácil"])
  assert.ok(ultima("tv", "temas").lista.includes("Fácil"))
  await sala.receber("tv", { t: "acao", acao: "abrir", id: "g", jogo: "bomba" })
  for (const n of ["ana", "tia"]) await sala.receber(n, { t: "resposta", jogo: "g", rodada: 0, pronto: true })
  await sala.receber("tv", { t: "acao", acao: "comecar", jogo: "g", rodada: 0 })
  const { roda, vez, prazo } = ultima("tv", "jogo").jogo
  assert.equal(prazo, prazoDa(0, roda[vez].login === "tia"))
  assert.deepEqual([prazoDa(0, true), prazoDa(40, true)], [17_000, 11_000])
})

/** A room with its messages by connection. */
function montar(nomes) {
  const recebeu = {}
  const relogio = { t: 1000 }
  const loja = lojaNaMemoria()
  const sala = criarSala({ loja, enviar: async (id, m) => ((recebeu[id] ??= []).push(structuredClone(m)), true), usuario: async (t) => ({ login: t }), chave: (c) => c === "k", agora: () => relogio.t, sorte: semente(4) })
  const ultima = (id, t) => recebeu[id]?.findLast((m) => m.t === t)
  return { sala, relogio, recebeu, ultima, loja, entrar: async () => { await sala.receber("tv", { t: "palco", chave: "k" }); for (const n of nomes) await sala.receber(n, { t: "entrar", token: n }) } }
}

test("the room: the bomb's letters go round as they're typed, and everyone sees the turn's time", async () => {
  const { sala, recebeu, ultima, loja, entrar } = montar(["ana", "bia", "caio"])
  await entrar()
  await sala.receber("ana", { t: "quero", sim: true })
  await sala.receber("tv", { t: "acao", acao: "abrir", id: "g", jogo: "bomba" })
  assert.deepEqual(ultima("tv", "jogo").jogo.roda.map((p) => p.login), ["ana"], "who asked to play is in")
  assert.deepEqual(ultima("tv", "presentes").querem, [])
  await sala.receber("bia", { t: "resposta", jogo: "g", rodada: 0, pronto: true })
  await sala.receber("tv", { t: "acao", acao: "comecar", jogo: "g", rodada: 0 })
  const j = ultima("tv", "jogo").jogo
  assert.ok(j.falta > 5000)
  for (const n of ["ana", "caio"]) assert.deepEqual([ultima(n, "jogo").jogo.falta, ultima(n, "jogo").jogo.prazo], [j.falta, prazoDa(0)])
  assert.doesNotMatch(JSON.stringify(recebeu.ana), /exemplos|"fecha"/)
  const [eu, outro] = [j.roda[j.vez].login, j.roda[1 - j.vez].login]
  await sala.receber(eu, { t: "digita", jogo: "g", rodada: 1, texto: "arr4<" })
  assert.equal(ultima("tv", "digita").texto, "arr")
  assert.equal(ultima("caio", "digita").login, eu)
  assert.equal(ultima(eu, "digita"), undefined)
  await sala.receber(outro, { t: "digita", jogo: "g", rodada: 1, texto: "intruso" })
  assert.equal(ultima("tv", "digita").texto, "arr")
  await sala.receber(eu, { t: "resposta", jogo: "g", rodada: 1, valor: "xxqq" })
  assert.ok(["palavra", "silaba"].includes(ultima("tv", "digita").erro))
  assert.ok(ultima(eu, "erro"))
  const { jogo } = await loja.ler()
  await sala.receber(eu, { t: "resposta", jogo: "g", rodada: 1, valor: jogo.exemplos[0] })
  assert.equal(ultima("caio", "jogo").jogo.rodada, 2)
})

test("the room: the drawing's word is the artist's alone; strokes and guesses go to everyone", async () => {
  const { sala, recebeu, ultima, loja, entrar } = montar(["ana", "bia", "caio"])
  await entrar()
  await sala.receber("tv", { t: "acao", acao: "abrir", id: "g", jogo: "desenho" })
  await sala.receber("ana", { t: "resposta", jogo: "g", rodada: 0, pronto: true })
  await sala.receber("tv", { t: "acao", acao: "comecar", jogo: "g", rodada: 0 })
  assert.equal(ultima("ana", "jogo").jogo.opcoes.length, 3)
  assert.equal(ultima("bia", "jogo").jogo.opcoes, undefined)
  await sala.receber("ana", { t: "resposta", jogo: "g", rodada: 1, valor: 0 })
  const palavra = (await loja.ler()).jogo.palavra.texto
  assert.equal(ultima("ana", "jogo").jogo.palavra, palavra)
  const lote = (i) => ({ i, n: 0, c: 1, e: 1, p: [1, 2, 3, 4] })
  for (const i of [0, 2, 1]) await sala.receber("ana", { t: "traco", jogo: "g", rodada: 1, lote: lote(i) })
  await sala.receber("bia", { t: "traco", jogo: "g", rodada: 1, lote: lote(3) })
  assert.equal(ultima("bia", "erro").codigo, "fechou")
  assert.equal(ultima("tv", "traco").lote.i, 1)
  assert.equal(ultima("ana", "traco"), undefined)
  const chuta = (quem, valor) => sala.receber(quem, { t: "resposta", jogo: "g", rodada: 1, valor, palpite: true })
  await chuta("bia", "um chute qualquer")
  assert.equal(ultima("caio", "palpite").texto, "um chute qualquer")
  await chuta("bia", `${palavra}x`)
  assert.deepEqual([ultima("caio", "palpite").perto, ultima("caio", "palpite").texto], [true, ""])
  // until here nobody but the artist was told the word
  for (const id of ["tv", "bia", "caio"]) assert.ok(!JSON.stringify(recebeu[id]).includes(JSON.stringify(palavra)), id)
  await chuta("bia", palavra)
  assert.equal(ultima("bia", "jogo").jogo.palavra, palavra)
  assert.deepEqual(ultima("tv", "jogo").jogo.acertaram, ["bia"])
  await chuta("bia", "a palavra é essa")
  assert.equal(ultima("bia", "erro").codigo, "repetida", "who knows it says nothing more")
  // who arrives gets the drawing, in order
  await sala.receber("duda", { t: "entrar", token: "duda" })
  assert.deepEqual(ultima("duda", "tracos").lotes.map((l) => l.i), [0, 1, 2])
  await sala.receber("tv", { t: "acao", acao: "fechar", jogo: "g", rodada: 1 })
  assert.equal(ultima("tv", "jogo").jogo.resultado.palavra, palavra)
  assert.equal(ultima("caio", "jogo").jogo.palavra, null, "the phones wait for the screen")
  assert.ok(!JSON.stringify(ultima("caio", "jogo")).includes(palavra))
  await sala.receber("tv", { t: "acao", acao: "mostrar", jogo: "g", rodada: 1 })
  assert.equal(ultima("caio", "jogo").jogo.palavra, palavra)
})

// ---------- the stream's hand on who plays (Luan, 2027-01-01) ----------
const mexer = (j, faz, login, mais = {}) => M.mexer(j, { faz, login, ...mais }, 100, semente(3))

test("bomb: the stream puts people in, takes them out, gives a life and passes the turn", () => {
  let j = mexer(M.abrir({ id: "g", jogo: "bomba", inscritos: ["ana"] }, 0), "por", "bia")
  assert.deepEqual(mexer(j, "tirar", "ana").roda.map((p) => p.login), ["bia"])
  j = mexer(M.comecar(j, 0, semente(7)), "por", "caio")
  assert.equal(j.roda.length, 3)
  const eu = daVez(j)
  const pulou = mexer(j, "pular")
  assert.notEqual(daVez(pulou), eu)
  assert.deepEqual(pulou.roda.map((p) => p.vidas), j.roda.map((p) => p.vidas))
  // whoever has the bomb leaves: it goes on, nobody waits for it to go off
  j = mexer(j, "tirar", eu)
  assert.equal(j.fase, "vez")
  assert.notEqual(daVez(j), eu)
  assert.equal(mexer(mexer(j, "vida", eu), "tirar", eu).fora.filter((l) => l === eu).length, 1)
  assert.equal(mexer(j, "vida", eu).roda.find((p) => p.login === eu).vidas, 1)
  const outro = j.roda.find((p) => p.vidas > 0 && p.login !== daVez(j)).login
  const f = mexer(j, "tirar", outro)
  assert.equal(f.fase, "fim")
  assert.deepEqual(f.podio, [daVez(j), outro, eu])
})

test("bomb: taken out while it goes off, the next step ends it", () => {
  const j = M.fechar(roda(["ana", "bia"]), 0, () => 0)
  const outro = j.roda.find((p) => p.login !== j.resultado.login).login
  assert.equal(M.comecar(mexer(j, "tirar", outro), 0).fase, "fim")
})

test("drawing: an artist taken out loses their turns, one put in gets the last", () => {
  let j = desenho(["ana", "bia", "caio", "duda"])
  const eu = artistaDe(j)
  const fora = j.ordem.at(-1)
  j = mexer(mexer(j, "tirar", fora), "por", "zeca")
  assert.deepEqual([j.total, j.ordem.at(-1), artistaDe(j), j.ordem.includes(fora)], [4, "zeca", eu, false])
  const semEle = mexer(r(j, eu, { valor: 0 }), "tirar", eu)
  assert.deepEqual([semEle.fase, semEle.resultado.anulada], ["revelada", true])
  let k = M.mostrar(M.fechar(r(desenho(["ana", "bia"]), artistaDe(desenho(["ana", "bia"])), { valor: 0 }), 0))
  for (const l of ["ana", "bia"]) k = mexer(k, "tirar", l)
  assert.equal(M.comecar(k, 0).fase, "fim")
})

test("quem entra pela dock tem o tempo do celular, se estiver num", () => {
  const por = (j, login, celular) => M.mexer(j, { faz: "por", login, celular }, 0, semente())
  const b = por(M.abrir({ id: "g", jogo: "bomba", inscritos: ["ana", "bia"] }, 0), "caio", true)
  assert.deepEqual(b.roda.map((p) => p.celular), [false, false, true])
  const d = por(M.abrir({ id: "g", jogo: "desenho", inscritos: ["ana"], celulares: ["ana"] }, 0), "caio", true)
  assert.deepEqual(d.celulares, ["ana", "caio"])
  assert.deepEqual(M.trocarLogin(d, "caio", "duda").celulares, ["ana", "duda"])
  assert.deepEqual(por(d, "bia", false).celulares, ["ana", "caio"])
})
