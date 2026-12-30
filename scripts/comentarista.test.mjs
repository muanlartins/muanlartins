// node --test scripts/comentarista.test.mjs
import assert from "node:assert/strict"
import test from "node:test"
import { contextoDoJogo } from "../public/stream/comentarista.js"
import * as R from "./comentarista/roteiro.mjs"
import { Comentarista, duracao, montarFolha } from "./comentarista/servidor.mjs"

const espera = (ms) => new Promise((r) => setTimeout(r, ms))
function wav(seg) {
  const b = Buffer.alloc(44 + seg * 16000)
  for (const [x, i] of [["RIFF", 0], ["WAVEfmt ", 8], ["data", 36]]) b.write(x, i)
  b.writeUInt32LE(16000, 28)
  b.writeUInt32LE(seg * 16000, 40)
  return b
}
function montar({ respostas = [], voz = async () => wav(0.05), demora = 0, sorte = () => 0.9 } = {}) {
  const ditas = []
  const turnos = []
  const cerebro = { gasto: {}, parar() {}, async pensar(t, folha) { turnos.push({ t, folha }); await espera(demora); return respostas.length ? respostas.shift() : "..." } }
  const c = new Comentarista({ cerebro, voz, sorte, emitir: (f) => ditas.push(f), folha: async (q) => (q.length ? Buffer.from("x") : null) })
  c.evento({ tipo: "jogo", partida: "p", times: ["A", "B"], jogadores: ["Duo"], contexto: "[Partida] final" })
  c.evento({ tipo: "estado", partida: "p", agora: "0 a 0", placar: [0, 0], bola: true, pode: true })
  return { c, ditas, turnos }
}

test("ler: silence, tones, clean text", () => {
  assert.equal(R.ler("...", false), null)
  assert.equal(R.ler("", true), null)
  assert.equal(R.ler(null, true), null)
  assert.deepEqual(R.ler("[grito] Que golaço! 🚀", true), { texto: "Que golaço!", tom: "grito" })
  assert.deepEqual(R.ler("[grito] Que golaço!", false), { texto: "Que golaço!", tom: null })
  assert.deepEqual(R.ler("Que golaço!", true), { texto: "Que golaço!", tom: "grito" })
  assert.ok(R.ler("palavra ".repeat(80), false).texto.length <= 220)
})
test("frases: the first plays alone, a short one goes with the next", () => {
  assert.deepEqual(R.frases("Mérito, Luan! Ele atravessou o campo todo. E meu palpite segue de pé!"), ["Mérito, Luan! Ele atravessou o campo todo.", "E meu palpite segue de pé!"])
  assert.deepEqual(R.frases("sem ponto"), ["sem ponto"])
})
test("chamou: his name, as whisper writes it", () => {
  for (const t of ["E aí, Galvão, foi falha?", "fala galvao", "Galvão"]) assert.ok(R.chamou(t), t)
  for (const t of ["que galera boa", "galvanizado"]) assert.ok(!R.chamou(t), t)
})
test("one line in every two or three is performed", () => {
  assert.ok(!R.deveSoltar(0, 0))
  assert.ok(R.deveSoltar(1, 0.1) && !R.deveSoltar(1, 0.9) && R.deveSoltar(2, 0.9))
})
test("podeTocar: waits for Luan's breath, never talks over him on its own, drops what's late", () => {
  const b = { pedidoEm: 0, prontaEm: 5000, luanFalouEm: 5000 }
  assert.equal(R.podeTocar({ ...b, motivo: "livre", agora: 6000 }), "toca")
  assert.equal(R.podeTocar({ ...b, motivo: "livre", agora: 5500 }), "espera")
  assert.equal(R.podeTocar({ ...b, motivo: "livre", luanFalouEm: 11000, agora: 11100 }), "larga")
  assert.equal(R.podeTocar({ ...b, motivo: "gol", luanFalouEm: 7000, agora: 7100 }), "toca")
  assert.equal(R.podeTocar({ ...b, motivo: "gol", agora: 19000 }), "larga")
})
test("a goal: the ready shout at once, then the comment, with frames, context once", async () => {
  const { c, ditas, turnos } = montar({ respostas: ["Que categoria nessa bola!", "Outra pintura dessas!"] })
  await espera(30) // the shouts are made
  c.quadro(Buffer.from("q"))
  c.evento({ tipo: "gol", nome: "Duo", texto: "GOL de Duo." })
  assert.equal(ditas[0].tom, "gol")
  await espera(400)
  assert.equal(ditas[1].texto, "Que categoria nessa bola!")
  assert.match(turnos[0].t, /\[Partida\] final[\s\S]*GOL de Duo/)
  assert.ok(turnos[0].folha)
  c.evento({ tipo: "gol", nome: "Duo", texto: "GOL de Duo." })
  await espera(400)
  assert.doesNotMatch(turnos[1].t, /\[Partida\]|Ninguém ouviu/)
  assert.notEqual(ditas[0].texto, ditas[2].texto)
})
test("called by name while thinking of something else: it's answered next", async () => {
  const { c, turnos } = montar({ demora: 60 })
  c.evento({ tipo: "lance", texto: "Bola na trave." })
  c.luan("E aí, Galvão, foi falha?", true)
  c.evento({ tipo: "lance", texto: "Outra." }) // lighter: doesn't take the answer's place
  await espera(120)
  assert.match(turnos[1].t, /foi falha[\s\S]*falou com você/)
  await espera(80)
})
test("near the plan's limit he only shouts; it comes back when the window turns", async () => {
  const { c, ditas, turnos } = montar()
  await espera(30)
  c.limite(0.9, Date.now() + 5000)
  c.evento({ tipo: "gol", nome: "Duo", texto: "GOL" })
  c.andar()
  assert.equal(ditas.length, 1)
  assert.equal(turnos.length, 0)
  c.limite(0.9, Date.now() - 1)
  c.andar()
  await espera(10)
  assert.equal(turnos.length, 1)
})
test("off the air, or in the podium: not a word", async () => {
  const { c, ditas, turnos } = montar({ respostas: ["Oi, minha gente querida!"] })
  await espera(30)
  c.evento({ tipo: "estado", partida: "p", bola: true, pode: false })
  c.evento({ tipo: "gol", nome: "Duo", texto: "GOL" })
  await espera(50)
  assert.equal(ditas.length + turnos.length, 0)
})
test("the end keeps the guess for the next games, and a voice that fails is only silence", async () => {
  let guardado = null
  const { c } = montar({ respostas: ["Vai dar azul, escreve aí!", "Eu avisei, minha gente!"] })
  c.guardar = (m) => (guardado = structuredClone(m))
  c.pedir("inicio")
  await espera(30)
  c.falaAte = 0
  c.evento({ tipo: "fim", placar: [3, 1], texto: "Fim." })
  await espera(400)
  assert.equal(guardado[0].jogo, "A 3 a 1 B")
  assert.match(R.contarLembrancas(guardado), /Vai dar azul/)
  const m = montar({ respostas: ["Uma fala qualquer aqui."], voz: async () => { throw new Error("fora") } })
  m.c.pedir("lance")
  await espera(30)
  assert.equal(m.ditas.length, 0)
})
test("duracao and montarFolha", async () => {
  assert.equal(duracao(wav(2)), 2)
  assert.equal(await montarFolha([]), null)
})
test("contextoDoJogo: names, ranks, debut", () => {
  const lados = [{ nome: "Time A", jogadores: [{ login: "duo", nome: "duo", nick: "Duolinggo" }] }, { nome: "Time B", jogadores: [{ login: null, nome: "Player 4", nick: "Player 4" }] }]
  const t = contextoDoJogo({ titulo: "Final", lados, ranks: { duo: "Ouro 1" }, ds: [] })
  assert.match(t, /duo \(azul, no jogo aparece como Duolinggo\); rank Ouro 1/)
  assert.match(t, /Player 4 \(laranja\)/)
})
test("a goal takes the place of the lighter line still being made", async () => {
  const { c, ditas } = montar({ respostas: ["Isso é conversa fiada.", "Agora sim, que pintura!"], voz: async (t) => { await espera(/fiada/.test(t) ? 400 : 5); return wav(0.05) } })
  await espera(40)
  c.pedir("livre")
  await espera(20)
  c.evento({ tipo: "gol", nome: "Duo", texto: "GOL de Duo." })
  await espera(600)
  assert.deepEqual(ditas.map((d) => d.texto).filter((t) => !/^(Gol|Olha o gol)/.test(t)), ["Agora sim, que pintura!"])
})

// ---------- his own matches ----------
function minha({ ajustes = {}, ...x } = {}) {
  const m = montar(x)
  m.c.desligar()
  m.c.ajustar({ bola: false, ...ajustes })
  m.c.evento({ tipo: "jogo", modo: "partidas", partida: "m", jogadores: ["Luan"], papeis: { xX_Zeca_Xx: "o adversário" }, contexto: "[Partida] 2v2" })
  m.estado = (y) => m.c.evento({ tipo: "estado", modo: "partidas", partida: "m", bola: true, pode: true, ...y })
  return m
}
test("his match: a goal waits for the ball to stop; if it rolls again it's kept for the next stop", async () => {
  const { c, ditas, turnos, estado } = minha({ respostas: ["Que beleza de gol, Luan!", "Agora sim eu falo!"], demora: 40 })
  await espera(30)
  estado()
  c.evento({ tipo: "lance", modo: "partidas", texto: "Defesa do Luan." })
  await espera(20)
  assert.equal(turnos.length, 0) // a save doesn't speak over the play
  c.evento({ tipo: "gol", modo: "partidas", de: "eu", nome: "Luan", texto: "GOL de Luan." })
  assert.equal(ditas[0].tom, "gol")
  assert.equal(ditas[0].modo, "partidas")
  await espera(10)
  assert.match(turnos[0].t, /Defesa do Luan[\s\S]*GOL de Luan/)
  estado() // the kickoff came before he was ready
  await espera(400)
  assert.equal(ditas.length, 1)
  c.evento({ tipo: "fim", modo: "partidas", placar: [1, 0], resumo: "vitória do Luan por 1 a 0", texto: "Fim." })
  await espera(400)
  assert.match(turnos[1].t, /Ninguém ouviu a sua última fala \("Que beleza de gol, Luan!"\)[\s\S]*GOL de Luan[\s\S]*Fim/)
  assert.equal(ditas.at(-1).texto, "Agora sim eu falo!")
  assert.equal(c.memoria.at(-1).jogo, "vitória do Luan por 1 a 0")
})
test("his match: called by name he answers with the ball rolling; what's switched off isn't said", async () => {
  const { c, turnos, estado, ditas } = minha({ respostas: ["Fala, meu craque de sofá!"], ajustes: { golDeles: false, gritos: false } })
  estado()
  c.evento({ tipo: "gol", modo: "partidas", de: "deles", texto: "GOL de o adversário." })
  await espera(20)
  assert.equal(turnos.length, 0)
  estado()
  c.luan("Galvão, tá vendo isso?", true)
  c.luanFalouEm = 0
  await espera(200)
  assert.equal(ditas.length, 1)
})
test("set to speak little, others' goals don't come one after the other; his own always does", async () => {
  const { c, turnos, estado } = minha({ respostas: ["Primeira fala dessa noite!", "Segunda fala dessa noite!"], ajustes: { gritos: false } })
  estado({ bola: false })
  c.evento({ tipo: "gol", modo: "partidas", de: "deles", texto: "GOL 1." })
  await espera(200)
  c.evento({ tipo: "gol", modo: "partidas", de: "nosso", texto: "GOL 2." })
  await espera(200)
  assert.equal(turnos.length, 1)
  c.evento({ tipo: "gol", modo: "partidas", de: "eu", texto: "GOL 3." })
  await espera(200)
  assert.equal(turnos.length, 2)
})
test("strangers' nicks never leave his mouth", async () => {
  assert.equal(R.semNicks("O xX_Zeca_Xx passeou, e xx_zeca_xx riu!", { xX_Zeca_Xx: "o adversário" }), "O adversário passeou, e o adversário riu!")
  assert.equal(R.semNicks("Zecaria não é ele.", { Zeca: "o parceiro", ab: "x" }), "Zecaria não é ele.")
  assert.equal(R.semNicks("Olha o a.b(c, gente!", { "a.b(c": "o parceiro" }), "Olha o parceiro, gente!")
})
test("quiet: stops at once, says nothing more, comes back when asked", async () => {
  const { c, ditas, turnos } = montar({ respostas: ["Essa não era pra sair!", "Voltei, minha gente!"], demora: 30 })
  await espera(30)
  c.pedir("lance")
  c.comando("calar")
  assert.deepEqual(ditas.at(-1), { calar: true })
  c.evento({ tipo: "gol", nome: "Duo", texto: "GOL" })
  await espera(150)
  assert.equal(ditas.length, 1)
  assert.equal(c.estado().fase, "mudo")
  c.comando("falar")
  await espera(200)
  assert.equal(ditas.at(-1).texto, "Voltei, minha gente!")
  assert.equal(turnos.length, 2)
})
test("settings: only what's valid is kept; off closes the match and isn't asked for again", () => {
  assert.deepEqual(R.ajustar({}, { partidas: "xx", volume: 9, bola: "sim", outro: 1 }), R.AJUSTES)
  let guardado
  const { c } = montar()
  c.guardarAjustes = (a) => (guardado = a)
  c.ajustar({ campeonato: "nao" })
  assert.equal(guardado.campeonato, "nao")
  assert.ok(!c.ligado)
  assert.equal(c.evento({ tipo: "estado", partida: "q" }), null)
  assert.deepEqual(c.evento({ tipo: "estado", modo: "partidas", partida: "m" }), { conte: true })
  assert.equal(c.evento({ tipo: "estado", modo: "partidas", partida: "m", acabou: true }), null)
})
test("what he promised comes back in the next match of the day, and only in his", () => {
  const { c } = minha()
  c.luan("Gente, essa é a última, prometo.", true)
  assert.match(R.contarLembrancas(c.memoria, "partidas"), /última, prometo/)
  assert.equal(R.contarLembrancas(c.memoria, "campeonato"), "")
  assert.equal(R.contarLembrancas(c.memoria, "partidas", Date.now() + 13 * 3600_000), "")
})
