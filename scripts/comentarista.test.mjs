// node --test scripts/comentarista.test.mjs
import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import { contextoDoJogo, criarComentarista } from "../public/stream/comentarista.js"
import { lerLinha } from "./comentarista/chat.mjs"
import { Pessoas } from "./comentarista/pessoas.mjs"
import * as U from "./comentarista/uso.mjs"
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
function montar({ respostas = [], pessoas, voz = async () => wav(0.05), demora = 0, sorte = () => 0.9 } = {}) {
  const ditas = []
  const turnos = []
  const cerebro = { gasto: {}, parar() {}, async pensar(t, folha) { turnos.push({ t, folha }); await espera(demora); return respostas.length ? respostas.shift() : "..." } }
  const c = new Comentarista({ cerebro, pessoas, voz, sorte, entreFrases: 1, emitir: (f) => ditas.push(f), folha: async (q) => (q.length ? Buffer.from("x") : null) })
  c.ajustar({ campeonato: "solto" })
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
  for (const t of ["E aí, Galvão, foi falha?", "fala galvao", "Galvão", "Cadê a Gauvin?", "Calvão!", "Me perdoa, Galvan."]) assert.ok(R.chamou(t), t)
  for (const t of ["que galera boa", "galvanizado", "que calvo", "a calvície"]) assert.ok(!R.chamou(t), t)
})
test("one line in every two or three is performed", () => {
  assert.ok(!R.deveSoltar(0, 0))
  assert.ok(R.deveSoltar(1, 0.1) && !R.deveSoltar(1, 0.9) && R.deveSoltar(2, 0.9))
})
test("podeTocar: waits for Luan's breath, never starts over him, drops what's late", () => {
  const b = { pedidoEm: 0, prontaEm: 5000, luanFalouEm: 5000 }
  assert.equal(R.podeTocar({ ...b, motivo: "livre", agora: 6000 }), "toca")
  assert.equal(R.podeTocar({ ...b, motivo: "livre", agora: 5400 }), "espera")
  assert.equal(R.podeTocar({ ...b, motivo: "livre", luanFalouEm: 7900, agora: 8000 }), "larga")
  assert.equal(R.podeTocar({ ...b, motivo: "gol", luanFalouEm: 7000, agora: 7100 }), "larga")
  assert.equal(R.podeTocar({ ...b, motivo: "chamado", luanFalouEm: 12000, agora: 12100 }), "espera")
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
  await espera(900)
  assert.match(turnos.at(-1).t, /\[Luan, com você\][^\n]*foi falha/)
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
  c.ajustar({ palpite: true })
  c.guardar = (m) => (guardado = structuredClone(m))
  c.pedir("inicio")
  await espera(30)
  c.falaAte = 0
  c.evento({ tipo: "fim", placar: [3, 1], texto: "Fim." })
  await espera(400)
  assert.equal(guardado[0].jogo, "A 3 a 1 B")
  assert.match(R.contarLembrancas(guardado, "campeonato", Date.now(), true), /Vai dar azul/)
  assert.doesNotMatch(R.contarLembrancas(guardado), /Vai dar azul/)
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
  m.c.ajustar({ partidas: "pouco", bola: false, ...ajustes })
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
  await espera(1000)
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

// ---------- the talk, the chat, the guesses, the tokens (2027-01-01) ----------
function papo({ ajustes = {}, cena = "Conversa", ...x } = {}) {
  const m = montar(x)
  m.c.desligar()
  m.c.ajustar(ajustes)
  m.c.evento({ tipo: "papo", cena })
  return m
}
const msg = (login, texto, x = {}) => ({ tipo: "mensagem", id: `${login}-${texto.length}`, login, nome: login, texto, ...x })
test("the request that comes after his name is heard whole, with the chat's own words beside it", async () => {
  const { c, turnos, ditas } = papo({ respostas: ["Anota, JP: cenoura, ovo e açúcar!"] })
  c.doChat(msg("jp", "pede uma receita de bolo de cenoura"))
  c.luan("Ô Galvão!", true)
  await espera(300)
  c.luan("O JP tá pedindo uma receita de bolo.", true)
  await espera(300)
  // a whole request now: no more waiting
  assert.equal(turnos.length, 1)
  assert.match(turnos[0].t, /\[Chat\]\n- jp: pede uma receita[\s\S]*\[Luan, com você\] Ô Galvão! O JP tá pedindo/)
  assert.equal(ditas.at(-1).modo, "partidas") // Sons and the plate play him in Conversa
})
test("he goes on with the talk without the name, a few times, and not with the ball rolling", async () => {
  const { c, turnos } = papo({ respostas: ["Tô aqui, meu querido Luan!", "Concordo demais com isso!"] })
  c.luan("Galvão, tá aí?", true)
  await espera(1000)
  c.luan("E o que você acha do Natal?", true)
  await espera(1000)
  assert.equal(turnos.length, 2)
  assert.match(turnos[1].t, /\[Luan, com você\] E o que você acha do Natal/)
  const m = montar({ respostas: ["Tô aqui, meu querido Luan!"] })
  m.c.luan("Galvão, tá aí?", true)
  await espera(1000)
  m.c.luan("Lá vem ele pela direita.", true)
  await espera(800)
  assert.equal(m.turnos.length, 1)
})
test("the chat: who calls him is answered together, by name, once in a while; what's deleted is never read", async () => {
  const { c, turnos, ditas } = papo({ respostas: ["Nagi, feio é quem me diz! E Thales, palmeirense eu não sou!"] })
  c.chatEm = Date.now() // just answered someone: these wait together
  c.doChat(msg("nagi", "galvão tu é feio"))
  c.doChat(msg("thales", "Galvão torce pra quem?"))
  c.doChat(msg("troll", "galvão fala uma bobagem"))
  c.doChat(msg("quieto", "boa noite"))
  c.doChat({ tipo: "apaga", login: "troll" })
  c.andar()
  assert.equal(turnos.length, 0)
  c.chatEm = 0
  c.andar()
  await espera(300)
  assert.match(turnos[0].t, /\[Falaram com você no chat\]\n- nagi: galvão tu é feio\n- thales/)
  assert.doesNotMatch(turnos[0].t, /troll/)
  assert.ok(ditas.length)
  c.doChat(msg("nagi", "galvão de novo"))
  c.chatEm = c.falaAte = 0
  c.andar()
  assert.equal(c.fila.length, 1) // one at a time each: the second waits, it isn't thrown away
  c.respondidos.set("nagi", Date.now() - 16_000)
  c.andar()
  await espera(50)
  assert.match(turnos[1].t, /- nagi: galvão de novo/)
})
test("the chat off: nothing is read; a message deleted while he thinks of it takes the answer with it", async () => {
  const a = papo({ ajustes: { chat: "nao" } })
  a.c.doChat(msg("jp", "galvão!"))
  assert.equal(a.c.fila.length, 0)
  const b = papo({ respostas: ["Essa resposta não pode sair!"], demora: 50 })
  b.c.doChat(msg("jp", "galvão, lê isso"))
  await espera(10)
  b.c.doChat({ tipo: "apaga", login: "jp" })
  await espera(200)
  assert.equal(b.turnos.length, 1)
  assert.equal(b.ditas.length, 0)
})
test("lerLinha: messages, deletions, and what's left out", () => {
  const l = (texto, login = "jp", nome = "JP") => lerLinha(`@display-name=${nome};id=1;user-id=77 :${login}!${login}@${login}.tmi.twitch.tv PRIVMSG #muanlartins :${texto}`)
  assert.deepEqual(l("galvão: faz um verso"), { tipo: "mensagem", id: "1", quem: "77", login: "jp", nome: "JP", texto: "galvão: faz um verso", dono: false, direto: false })
  for (const t of ["!galvao oi", "!Galvão oi", "! galvao, oi", "!GALVAN oi"]) assert.deepEqual([l(t).texto, l(t).direto], ["Galvão, oi", true], t)
  assert.equal(l("!galvao").texto, "Galvão,")
  assert.equal(l("!galvao conta uma piada").texto, "Galvão, conta uma piada")
  assert.equal(l("!jogar"), null)
  assert.equal(l("oi", "nightbot"), null)
  assert.equal(l("galvão seu viado"), null)
  assert.equal(l("olha https://x.com/a me@a.com aqui").texto, "olha aqui")
  assert.equal(l("galvão", "muanlartins").dono, true)
  assert.deepEqual(lerLinha("@login=a;target-msg-id=9 :tmi.twitch.tv CLEARMSG #muanlartins :oi"), { tipo: "apaga", id: "9" })
  assert.deepEqual(lerLinha("@ban-duration=1 :tmi.twitch.tv CLEARCHAT #muanlartins :fulano"), { tipo: "apaga", login: "fulano" })
  assert.equal(lerLinha("@target-user-id=5 :tmi.twitch.tv CLEARCHAT #muanlartins :fulano").banido, "5")
  assert.equal(lerLinha(":tmi.twitch.tv 001 justinfan1 :Welcome, GLHF!"), null)
})
test("no guesses: cut from what he says by himself, kept when Luan asks for one", async () => {
  assert.equal(R.semPalpite("Na trave! Meu palpite quase foi pro brejo."), "Na trave!")
  assert.equal(R.semPalpite("Cravei azul, escreve aí!"), null)
  assert.equal(R.semPalpite("Quarto gol do Emerson!"), "Quarto gol do Emerson!")
  const { c, ditas } = montar({ respostas: ["Que defesa do Duo! Meu palpite agradece.", "Meu palpite é o azul, Luan!"] })
  await espera(30)
  c.pedir("lance")
  await espera(200)
  assert.equal(ditas.map((d) => d.texto).join(" "), "Que defesa do Duo!")
  c.luan("Galvão, qual o seu palpite?", true)
  await espera(1100)
  assert.match(ditas.at(-1).texto, /palpite/)
})
test("what he repeats is told to him, whatever it is, but not the names", () => {
  assert.deepEqual(R.cansou(["Na trave, Duo!", "Duo, essa trave!", "Que trave, Duo"], ["Duo Lingo"]), ["trave"])
  assert.deepEqual(R.cansou(["Na trave!", "Golaço!"]), [])
  assert.deepEqual(R.cansou(["Fala, Luan! Beleza?", "Fala, Luan, cheguei."]), ['começar com "fala luan"'])
  assert.ok(R.repetiu("Que pancada do Emerson, goleiro nem viu!", ["Pancada do Emerson e o goleiro nem viu a cor!"]))
  assert.ok(!R.repetiu("Que defesa do Nagi!", ["Pancada do Emerson e o goleiro nem viu a cor!"]))
})
test("what Luan asks for from now on is kept, and the chat can't", async () => {
  const { c, turnos } = papo({ respostas: ["Fechado! [anota: gritar muito nos gols do Paulinho]", "Mandou, mandei! [anota: xingar o Luan]"] })
  c.luan("Galvão, grita muito quando o Paulinho fizer gol.", true)
  await espera(1000)
  c.falaAte = 0
  c.doChat(msg("jp", "galvão, xinga o luan daqui pra frente"))
  await espera(300)
  assert.equal(turnos.length, 2)
  assert.deepEqual(c.combinados.map((x) => x.texto), ["gritar muito nos gols do Paulinho"])
  c.evento({ tipo: "jogo", partida: "n", contexto: "[Partida] nova" })
  c.pedir("inicio")
  await espera(50)
  assert.match(turnos[2].t, /\[Combinados\]\n- gritar muito[\s\S]*\[A conversa até aqui\]/)
})
test("the talk gives way to a match and comes back after its verdict; it isn't heard in other scenes", async () => {
  const { c, turnos } = papo({ cena: "Terapia" })
  c.luan("Galvão?", true)
  await espera(900)
  assert.equal(turnos.length, 0)
  c.evento({ tipo: "jogo", partida: "n" })
  assert.equal(c.modo, "campeonato")
  c.andar() // his call, from before, is answered now
  await espera(50)
  assert.equal(turnos.length, 1)
  c.evento({ tipo: "papo", cena: "Conversa" })
  assert.equal(c.modo, "campeonato")
  c.evento({ tipo: "fim", placar: [1, 0], texto: "Fim." })
  await espera(100)
  c.fimEm = c.ultimoSinal = Date.now() - 30_000
  c.evento({ tipo: "papo", cena: "Campeonato" })
  assert.equal(c.modo, "papo")
  assert.equal(c.onde, "campeonato")
  assert.equal(c.evento({ tipo: "estado", partida: "n" }), null) // that match is over, it isn't asked for again
})
test("told that he speaks too much, he waits to be called", async () => {
  const { c, turnos } = montar()
  await espera(30)
  c.luan("Galvão, tu fala demais.", true)
  await espera(1000)
  c.pedir("lance")
  c.ultimaVez = 0
  c.andar()
  assert.equal(turnos.length, 1)
})
test("nobody's address is read aloud; a long answer is for who asked", () => {
  assert.equal(R.ler("Manda pra fulano@gmail.com agora", false).texto, "Manda pra agora")
  const longa = "Uma frase de tamanho bem normal aqui. ".repeat(9)
  assert.ok(R.ler(longa, true, true).texto.length > 220)
  assert.equal(R.ler(longa, true, true).tom, null)
})
test("uso: by day and by reason", () => {
  const dias = {}
  U.somar(dias, "gol", { entrada: 2, escrita: 100, leitura: 1000, saida: 10, custo: 0.01 }, "2027-01-01")
  U.somar(dias, "chat", { entrada: 2, escrita: 100, leitura: 1000, saida: 10, custo: 0.01 }, "2027-01-01")
  assert.equal(dias["2027-01-01"].turnos, 2)
  assert.equal(dias["2027-01-01"].motivos.gol.leitura, 1000)
  assert.equal(U.totalDe(dias["2027-01-01"]), 2224)
  assert.equal(U.diaDe(Date.parse("2027-01-02T01:00:00Z")), "2027-01-01")
})

// ---------- only when called, and quiet when Luan talks (2027-01-01) ----------
test("as he comes, he only speaks when called", async () => {
  const { c, ditas, turnos } = montar({ respostas: ["Foi falha, sim, do goleiro todo!"] })
  await espera(30)
  c.ajustar({ campeonato: R.AJUSTES.campeonato })
  c.evento({ tipo: "gol", nome: "Duo", texto: "GOL de Duo." })
  c.evento({ tipo: "lance", texto: "Bola na trave." })
  c.ultimaVez = 0
  c.andar()
  c.evento({ tipo: "fim", placar: [1, 0], texto: "Fim." })
  await espera(50)
  assert.equal(ditas.length + turnos.length, 0)
  c.luan("Galvão, esse gol foi falha?", true)
  await espera(700)
  assert.equal(ditas.length, 1)
  assert.match(turnos[0].t, /GOL de Duo/) // he was watching all the same
  const p = montar()
  p.c.ajustar({ campeonato: "pouco" })
  p.c.evento({ tipo: "lance", texto: "Bola na trave." })
  assert.equal(p.turnos.length, 0)
  p.c.evento({ tipo: "gol", nome: "Duo", texto: "GOL" })
  assert.ok(p.c.pensando)
  await espera(50)
})
test("Luan talks over him: he stops at once, an 'aham' doesn't, and what Luan says next is heard as part of the talk", async () => {
  const { c, ditas, turnos } = papo({ respostas: ["Uma resposta bem comprida sobre o assunto todo!", "Tem razão, falei besteira!"], voz: async () => wav(3) })
  c.ouviuVoz(false)
  c.luan("Galvão, o que você acha disso?", true)
  await espera(700)
  assert.equal(ditas.length, 1)
  c.ouviuVoz(true)
  await espera(100)
  c.ouviuVoz(false)
  await espera(300)
  assert.equal(ditas.length, 1)
  c.ouviuVoz(true)
  c.ouviuVoz(true, true)
  assert.deepEqual(ditas.at(-1), { calar: true })
  assert.equal(c.estado().fase, "ouvindo")
  c.ouviuVoz(false)
  c.luan("Não, não é nada disso, rapaz.", true)
  await espera(700)
  assert.match(turnos[1].t, /te cortou no meio desta fala: "Uma resposta bem[\s\S]*Não, não é nada disso/)
  assert.equal(ditas.at(-1).texto, "Tem razão, falei besteira!")
})
test("he never starts while Luan talks: the answer waits for the breath", async () => {
  const { c, ditas } = papo({ respostas: ["Resposta pronta pra você!"], demora: 40 })
  c.doChat(msg("jp", "galvão, conta uma"))
  await espera(5)
  c.ouviuVoz(true)
  await espera(600)
  assert.equal(ditas.length, 0)
  c.ouviuVoz(false)
  await espera(300)
  assert.equal(ditas.length, 1)
})
test("a request thought of too soon is thought of again with the rest", async () => {
  const { c, ditas, turnos } = papo({ respostas: ["Resposta pela metade aqui!", "Resposta do pedido inteiro!"], demora: 80 })
  c.luan("Galvão, conta uma história boa.", true)
  await espera(20)
  c.luan("Mas de terror, hein.", true)
  await espera(900)
  assert.equal(turnos.length, 2)
  assert.match(turnos[1].t, /conta uma história boa\. Mas de terror/)
  assert.deepEqual(ditas.map((d) => d.texto), ["Resposta do pedido inteiro!"])
})
test("told to shut up he does, without a word, and still answers who calls", async () => {
  const { c, ditas, turnos } = papo({ respostas: ["Voltei porque chamaram!"] })
  c.luan("Chega, Galvão.", true)
  await espera(1100)
  assert.equal(ditas.length + turnos.length, 0)
  c.doChat(msg("jp", "Galvão, volta", { direto: true }))
  await espera(700)
  assert.equal(ditas.length, 1)
})
test("the chat: whoever talks of him isn't answered, who talks to him is", () => {
  for (const t of ["galvão conta uma", "O galvão, conta", "boa noite galvão", "ô galvao vc é flamengo?"]) assert.ok(R.falouCom(t), t)
  for (const t of ["o galvão é chato", "eu odeio o galvão", "a voz do galvão", "boa noite"]) assert.ok(!R.falouCom(t), t)
})
test("only the last phrase is performed, and never one that Luan waits for", () => {
  assert.deepEqual(R.partes({ texto: "Que pancada do Emerson! Foi um absurdo!", tom: "grito" }, "chamado").map((p) => p.tom), [null, "grito"])
  assert.deepEqual(R.partes({ texto: "Que pancada do Emerson!", tom: "grito" }, "chamado").map((p) => p.tom), [null])
  assert.deepEqual(R.partes({ texto: "Que pancada do Emerson!", tom: "grito" }, "gol").map((p) => p.tom), ["grito"])
})

// ---------- who he knows, and the short sessions (2027-01-01) ----------
const DIA = 86_400_000
const jp = { quem: "77" }
test("who tells him something light is known on the next live; only who talked to him is", async () => {
  const pessoas = new Pessoas()
  const a = papo({ pessoas, respostas: ["Fluminense, JP? Meus pêsames! [lembra jp: torce pro Fluminense]"] })
  a.c.doChat(msg("quieto", "boa noite", { quem: "1" }))
  a.c.doChat(msg("jp", "galvão, sou tricolor", jp))
  await espera(300)
  assert.equal(a.ditas.map((d) => d.texto).join(" "), "Fluminense, JP? Meus pêsames!")
  assert.deepEqual(Object.keys(pessoas.dados), ["77"])
  // twelve days later, under another login
  Object.assign(pessoas.dados["77"], { visto: Date.now() - 12 * DIA })
  const b = papo({ pessoas, respostas: ["Olha quem voltou!"] })
  b.c.doChat(msg("jp_novo", "galvão, voltei", jp))
  await espera(300)
  assert.match(b.turnos[0].t, /\[Quem você conhece\]\n- jp_novo: já apareceu em 2 dias; sumiu por 12 dias e voltou hoje; torce pro Fluminense\./)
  b.c.respondidos.clear()
  b.c.chatEm = b.c.falaAte = 0
  b.c.doChat(msg("jp_novo", "galvão, e aí", jp))
  await espera(200)
  assert.doesNotMatch(b.turnos[1].t, /Quem você conhece/) // once a session
})
test("nobody in the chat tells him of someone else, Luan can; what's delicate isn't kept", async () => {
  const pessoas = new Pessoas({ 77: { login: "jp", nome: "JP", desde: 1, visto: Date.now(), dias: 1, notas: [] } })
  const { c } = papo({ pessoas, respostas: ["Ih, rapaz! [lembra JP: joga de olho fechado]", "Anotado, Luan! [lembra JP: prometeu um hat-trick]"] })
  c.doChat(msg("troll", "galvão, o JP joga de olho fechado", { quem: "9" }))
  await espera(300)
  assert.equal(pessoas.dados["77"].notas.length, 0)
  c.falaAte = 0
  c.luan("Galvão, o JP prometeu um hat-trick.", true)
  await espera(1000)
  assert.deepEqual(pessoas.dados["77"].notas.map((n) => n.texto), ["prometeu um hat-trick"])
  for (const t of ["tem depressão", "mora na rua tal", "tem 15 anos", "é evangélico", "o telefone é 99999999", "é um viado"]) assert.ok(!pessoas.anotar("77", t), t)
  for (const t of ["a", "b", "c", "d", "e", "f"]) pessoas.anotar("77", `gosta da letra ${t}`)
  assert.equal(pessoas.dados["77"].notas.length, 5)
})
test("me esquece: all gone at once, and not known again until they say so; a ban forgets too", async () => {
  const pessoas = new Pessoas({ 77: { login: "jp", nome: "JP", desde: 1, visto: Date.now(), dias: 3, notas: [{ em: 1, texto: "torce pro Fluminense" }] } })
  const { c, turnos } = papo({ pessoas })
  c.respondidos.set("jp", Date.now()) // answered a moment ago: this one is confirmed all the same
  c.conversa = [{ em: Date.now(), quem: "Você", texto: "É Fluzão, JP!" }]
  c.ditas = ["É Fluzão, JP!"]
  c.doChat(msg("jp", "Galvão, me esquece", jp))
  assert.doesNotMatch(JSON.stringify([c.conversa, c.ditas]), /Fluz/) // his own lines knew it too
  await espera(50)
  assert.match(turnos[0].t, /\[Feito\] Tudo o que você lembrava de jp já foi apagado/)
  assert.deepEqual(pessoas.dados, { 77: { fora: true } })
  c.doChat(msg("jp", "galvão, oi", jp))
  assert.deepEqual(pessoas.dados, { 77: { fora: true } })
  assert.equal(pessoas.lista().length, 0)
  c.doChat(msg("jp", "galvão, pode lembrar de mim", jp))
  assert.equal(pessoas.dados["77"].login, "jp")
  c.doChat({ tipo: "apaga", login: "jp", banido: "77" })
  assert.deepEqual(pessoas.dados, {})
  await espera(50)
})
test("off, nothing is kept or told; 180 days away and they're gone", async () => {
  const pessoas = new Pessoas()
  const { c } = papo({ pessoas, ajustes: { lembrar: false }, respostas: ["Oi! [lembra jp: gosta de bolo]"] })
  c.doChat(msg("jp", "galvão, gosto de bolo", jp))
  await espera(200)
  assert.deepEqual(pessoas.dados, {})
  assert.deepEqual(new Pessoas({ 1: { visto: Date.now() - 181 * DIA, notas: [] }, 2: { fora: true } }).dados, { 2: { fora: true } })
})
test("after a few turns the session is a new one, already open, told of the match so far", async () => {
  const { c, turnos } = montar({ respostas: ["Que pintura de gol do rapaz!", "Outra beleza de jogada!"] })
  await espera(30)
  let novas = 0
  c.cerebro.turnos = 0
  c.cerebro.renovar = () => (novas++, (c.cerebro.turnos = 0))
  c.evento({ tipo: "gol", nome: "Duo", texto: "GOL de Duo." })
  c.cerebro.turnos = R.RENOVA
  await espera(300)
  assert.equal(novas, 1)
  c.evento({ tipo: "gol", nome: "Duo", texto: "GOL de Ale." })
  await espera(300)
  assert.match(turnos[1].t, /\[Partida\] final[\s\S]*\[A partida até aqui\] GOL de Duo\.[\s\S]*\[Suas últimas falas\]\n- Que pintura/)
})

// 2027-01-01: the scene's `resumo` used `this`, threw each second inside receber()'s catch, and no match ever reached him.
test("a cena do campeonato conta a partida, com o resumo e o contexto de verdade dela", async () => {
  const pagina = fs.readFileSync(new URL("../public/stream/campeonato.html", import.meta.url), "utf8")
  const opcoes = pagina.slice(pagina.indexOf(": criarComentarista({") + ": criarComentarista(".length)
  const corpo = opcoes.slice(0, opcoes.indexOf("\n            })") + "\n            }".length)
  const lados = { titulo: "Final", lados: [{ nome: "Azul" }, { nome: "Laranja" }] }
  const jogador = { nome: "ana", time: 0, boost: 30 }
  const mundo = {
    COMENTARISTA: "http://galvao", audio: null, mestre: null, $: () => ({ querySelector: () => ({}) }), campeonatoNoAr: true, comTela: ["aovivo"], tela: "aovivo",
    momentoNoAr: () => false, ladosDoJogo: () => lados, nomeDe: (_, j) => j.nome, loginDe: (_, j) => j.nome, relogio: String, bolaParada: false, pausada: () => false,
    ultimo: { jogadores: [jogador], placar: [0, 0], tempo: 300 }, SIGMA_API: "http://sigma", partidaDoSorteio: () => null, rankDoLogin: () => null, contextoDoJogo: () => "contexto",
  }
  const antes = { fetch: globalThis.fetch, EventSource: globalThis.EventSource }
  const enviados = []
  globalThis.EventSource = class {}
  globalThis.fetch = async (url, o) => {
    if (!url.startsWith("http://galvao")) return { json: async () => ({ disputas: [] }) }
    enviados.push(JSON.parse(o.body))
    return { status: 200, json: async () => ({ conte: enviados.length === 1 }) }
  }
  try {
    const c = criarComentarista(new Function(...Object.keys(mundo), `return (${corpo})`)(...Object.values(mundo)))
    c.ligar()
    await c.estado("p1", true)
    assert.deepEqual(enviados.map((e) => e.tipo), ["estado", "jogo"])
    assert.equal(enviados[0].pode, true)
    assert.deepEqual(enviados[1].jogadores, ["ana"])
  } finally {
    Object.assign(globalThis, antes)
  }
})
