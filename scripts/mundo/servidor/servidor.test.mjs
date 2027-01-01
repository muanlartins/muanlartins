// node --test scripts/mundo/servidor/servidor.test.mjs: the world's rules over real sockets, and its limits.
import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, it } from "node:test"
import { Cliente, ORIGEM } from "./cliente.mjs"
import { Casas, cabe, limpar } from "./casas.mjs"
import { Contas } from "./contas.mjs"
import { CATALOGO, PRONTAS } from "../bancada/catalogo.js"
import { Registro } from "./disco.mjs"
import { Balde, Orcamento, chaveDoIp, ipDe } from "./guardas.mjs"
import { criarSigma, criarTwitch, fichaDeTeste } from "./identidade.mjs"
import { ASSENTOS, LUGARES, LUGARES_DO_TREM, PONTES, SALAS, lugarEm, noMundo } from "./lugares.js"
import * as P from "./protocolo.js"
import { ESPERA, PARADAS, Trens, dura } from "./trens.js"
import { criarServidor } from "./rede.mjs"
import { BINARIO, Leitor, TEXTO, quadro } from "./ws.mjs"

/** Most of a test is waiting, so they run side by side, a few at a time. */
const lista = [], test = (nome, corpo) => lista.push([nome, corpo])
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))
const mascara = () => randomBytes(4)
const moradores = JSON.parse(readFileSync(new URL("./moradores.exemplo.json", import.meta.url), "utf8"))

/** A server of its own for each test, all in memory. */
function prova(nome, opcoes, corpo) {
  test(nome, async () => {
    const erros = [], s = criarServidor({ identificar: fichaDeTeste, moradores, chaveAdmin: "chave", porIp: 20, esperandoPorIp: 10, avisar: (t) => erros.push(t), ...opcoes })
    const porta = await s.ouvir(0), abertos = []
    const entrar = async (quem, mais = {}) => { const c = await Cliente.entrar({ porta, ficha: quem && `dev:${quem}`, ...mais }); abertos.push(c); return c }
    try { await corpo({ s, porta, entrar, erros }); assert.deepEqual(erros.filter((e) => e.startsWith("Erro")), []) } finally { abertos.forEach((c) => c.sair()); await s.fechar() }
  })
}
const pessoaDe = (s, nome) => s.mundo.porConta.get(`dev:${nome}`)

// ---------------------------------------------------------------- the wire

test("what is written is what is read", () => {
  for (const [x, z] of [[0, 0], [-160, 160], [12.345, -0.005], [163.8, -163.8]]) for (const giro of [0, 1, 3.14, 6.2, -1.5]) {
    const m = P.lerMover(P.escreverMover({ epoca: 250, x, z, giro, estado: P.CORRENDO }))
    assert.equal(m.epoca, 250); assert.equal(m.estado, P.CORRENDO)
    assert.ok(Math.abs(m.x - x) <= 0.0026 && Math.abs(m.z - z) <= 0.0026)
    const d = m.giro - giro
    assert.ok(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) <= Math.PI / 256 + 1e-9)
  }
  const pessoas = [{ i: 1, x: 1, z: -2, giro: 0, estado: 0 }, { i: 65535, x: -9.5, z: 7.25, giro: Math.PI, estado: P.GESTO + 2 }]
  assert.deepEqual(P.lerDoServidor(P.escreverRetrato(7, pessoas)), { tipo: "retrato", tique: 7, pessoas })
  const b = P.escreverRetrato(7, pessoas)
  assert.deepEqual(P.lerDoServidor(b.buffer), P.lerDoServidor(Buffer.from(b))) // a browser gives an ArrayBuffer
  const c = { epoca: 3, x: 1.5, z: 2.5, giro: 0, estado: 0 }
  assert.deepEqual(P.lerDoServidor(P.escreverCorrecao(c)), { tipo: "correcao", ...c })
})
test("bytes that aren't ours are refused, never thrown at", () => {
  for (let n = 0; n < 40; n++) for (let k = 0; k < 20; k++) { const b = randomBytes(n); P.lerMover(b); P.lerDoServidor(b) }
  assert.equal(P.lerMover(new Uint8Array(0)), null)
  assert.equal(P.lerMover(P.escreverMover({ epoca: 0, x: 0, z: 0, giro: 0, estado: P.SENTADO })), null) // sitting is asked for, not declared
  assert.equal(P.lerMover(P.escreverMover({ epoca: 0, x: NaN, z: Infinity, giro: NaN, estado: 0 })).x, 0)
})
test("places and seats are inside their rooms and fit the wire", () => {
  for (const l of [...Object.values(LUGARES), ...ASSENTOS, ...moradores]) assert.ok(SALAS[l.sala].cabe(l.x, l.z) && Math.abs(l.x) < P.ALCANCE && Math.abs(l.z) < P.ALCANCE, JSON.stringify(l))
  for (let d = 0; d < 60; d += 0.5) { const a = Math.atan2(65.3, 21.2); assert.ok(SALAS.centro.cabe(Math.sin(a) * d, Math.cos(a) * d), `a hole in the bridge at ${d} m`) }
  for (const [a, b, c, d] of PONTES) for (let t = 0; t <= 1; t += 0.05) assert.ok(SALAS.centro.cabe(a + (c - a) * t, b + (d - b) * t), `a hole in the bridge to ${c}, ${d}`)
  for (const f of P.FRASES) assert.ok(f.gesto >= -1)
})
test("frames survive any cut, and too long a one is refused from its header", () => {
  const veio = [], erros = [], novo = () => new Leitor({ max: 512, mascarado: true, aoReceber: (op, d) => veio.push([op, d.toString()]), aoErrar: (c) => erros.push(c) })
  const tudo = Buffer.concat([quadro(TEXTO, Buffer.from("olá"), mascara()), quadro(BINARIO, Buffer.alloc(300, 65), mascara())])
  for (const passo of [1, 3, 7, 1000]) { const l = novo(); for (let o = 0; o < tudo.length; o += passo) l.receber(tudo.subarray(o, o + passo)) }
  assert.equal(veio.length, 8); assert.deepEqual(veio[6], [TEXTO, "olá"]); assert.equal(veio[7][1].length, 300)
  const pedacos = [quadro(TEXTO, Buffer.from("a"), mascara()), quadro(0, Buffer.from("b"), mascara())]
  pedacos[0][0] = TEXTO // not the last piece
  novo().receber(Buffer.concat(pedacos)); assert.deepEqual(veio.at(-1), [TEXTO, "ab"])
  const grande = Buffer.alloc(10); grande[0] = 0x82; grande[1] = 0xff; grande.writeBigUInt64BE(1n << 40n, 2)
  novo().receber(grande); novo().receber(quadro(TEXTO, Buffer.from("x"))); novo().receber(Buffer.from([0xf2, 0x80]))
  assert.deepEqual(erros, [1009, 1002, 1002])
})

// ---------------------------------------------------------------- the rules

prova("Node's own WebSocket client gets in, moves and is seen", {}, async ({ s, porta, entrar }) => {
  const outro = await entrar("bia")
  const ws = new WebSocket(`ws://127.0.0.1:${porta}/mundo`, { headers: { origin: ORIGEM } })
  ws.binaryType = "arraybuffer"
  const sala = new Promise((ok) => { ws.onmessage = (e) => { if (typeof e.data === "string") for (const m of JSON.parse(e.data)) if (m.t === "sala") ok(m) } })
  ws.onopen = () => ws.send(JSON.stringify({ t: "entrar", v: P.VERSAO, ficha: "dev:navegador", lugar: "praca" }))
  const m = await sala
  ws.send(P.escreverMover({ ...m, z: m.z - 0.2, estado: P.ANDANDO }))
  await dormir(250)
  const { i } = pessoaDe(s, "navegador")
  assert.ok(Math.abs(outro.pessoas.get(i).z - (m.z - 0.2)) < 0.01)
  const fim = new Promise((ok) => { ws.onclose = ok })
  ws.close(); await fim
  assert.equal(s.mundo.porConta.has("dev:navegador"), false)
})

prova("nobody goes faster than the limit, however they ask", {}, async ({ s, entrar }) => {
  const c = await entrar("apressado"), p = pessoaDe(s, "apressado")
  for (const [estado, limite] of [[P.ANDANDO, P.ANDAR], [P.CORRENDO, P.CORRER]]) {
    c.pedir({ t: "ir", lugar: "praca" }); await dormir(250)
    const inicio = { x: p.x, z: p.z }, t = performance.now()
    let tem = { ...inicio }, andou = 0
    while (performance.now() - t < 2000) { // asks for 8 m/s, down to the south
      c.mover(c.x, c.z - 0.8, Math.PI, estado); await dormir(100)
      andou += Math.hypot(p.x - tem.x, p.z - tem.z); tem = { x: p.x, z: p.z }
    }
    assert.ok(andou <= limite * 1.15 * 3.4 + 0.01, `${andou} m in 2 s at ${limite} m/s`) // 2 s, and the 1.2 s saved up
    assert.ok(andou > 0)
  }
  assert.ok(c.correcoes > 0)
})
prova("an honest walk is never corrected, and a jump is", {}, async ({ s, entrar }) => {
  const c = await entrar("calma"), p = pessoaDe(s, "calma"), z0 = c.z
  for (let k = 0; k < 15; k++) { c.mover(c.x, c.z - 0.22, Math.PI); await dormir(100) }
  assert.equal(c.correcoes, 0); assert.ok(Math.abs(p.z - (z0 - 3.3)) < 0.02)
  c.mover(c.x + 15, c.z, 0, P.CORRENDO); await dormir(60)
  assert.equal(c.correcoes, 1); assert.ok(Math.abs(c.z - p.z) < 0.01 && Math.abs(c.x - p.x) < 0.01)
})
prova("a trip only goes to known places, and moves from before it don't count", {}, async ({ s, entrar }) => {
  const c = await entrar("viajante"), ve = await entrar("vizinha"), p = pessoaDe(s, "viajante"), velha = c.epoca
  c.pedir({ t: "ir", lugar: "lua" }); assert.equal((await c.esperar("recusado")).motivo, "lugar")
  c.pedir({ t: "ir", lugar: "__proto__" })
  c.pedir({ t: "ir", lugar: "estacao" })
  const m = await c.esperar("chegou")
  assert.ok(Math.hypot(m.x - LUGARES.estacao.x, m.z - LUGARES.estacao.z) <= 1.01)
  await ve.esperar("viajou")
  c.epoca = velha; c.mover(0, 9, 0); await dormir(50)
  assert.ok(Math.abs(p.x - m.x) < 0.01); assert.equal(c.correcoes, 0)
  await dormir(3000)
  // the live's places stand in the same world: going to one is a trip like any other
  c.pedir({ t: "ir", lugar: "cinema" })
  await dormir(200); assert.equal(p.sala.id, "centro"); assert.ok(Math.hypot(p.x - LUGARES.cinema.x, p.z - LUGARES.cinema.z) <= 1.01)
})
prova("two people run for one seat and the first has it", {}, async ({ s, entrar }) => {
  const a = await entrar("um"), b = await entrar("dois")
  for (const c of [a, b]) Object.assign(pessoaDe(s, c === a ? "um" : "dois"), { x: ASSENTOS[0].x, z: ASSENTOS[0].z + 0.5 })
  a.pedir({ t: "sentar", a: 0 }); b.pedir({ t: "sentar", a: 0 })
  await dormir(250)
  const sentados = [a, b].filter((c) => c.mensagens.some((m) => m.t === "sentou" && m.i === c.eu.i)), outro = sentados[0] === a ? b : a
  assert.equal(sentados.length, 1)
  assert.equal(outro.mensagens.find((m) => m.t === "recusado").motivo, "ocupado")
  assert.equal(outro.pessoas.get(sentados[0].eu.i).estado, P.SENTADO)
  sentados[0].mover(0, 5); await dormir(50)
  assert.equal(s.mundo.assentos.size, 1) // seated people don't walk
  sentados[0].sair(); await dormir(100)
  outro.pedir({ t: "sentar", a: 0 }); await outro.esperar((m) => m.t === "sentou" && m.i === outro.eu.i)
  outro.pedir({ t: "levantar" }); await outro.esperar("levantou")
  assert.equal(s.mundo.assentos.size, 0)
})
prova("a seat across the plaza is too far, one that doesn't exist is nothing", {}, async ({ entrar }) => {
  const c = await entrar("longe")
  c.pedir({ t: "sentar", a: 7 }); assert.equal((await c.esperar("recusado")).motivo, "longe")
  c.mensagens.length = 0
  for (const a of [-1, 1.5, 999, "0", null, 12]) { c.pedir({ t: "sentar", a }); await dormir(400) }
  assert.ok(c.mensagens.filter((m) => m.t === "recusado").every((m) => ["assento", "calma", "longe"].includes(m.motivo)))
})
prova("the sky train is boarded at a station, one to a seat, and left by going somewhere", {}, async ({ s, entrar }) => {
  const a = await entrar("ana", { lugar: "estacao" }), b = await entrar("bia", { lugar: "estacao" }), longe = await entrar("leo", { lugar: "cinema" })
  longe.pedir({ t: "embarcar", l: 0 }); assert.equal((await longe.esperar("recusado")).motivo, "longe")
  a.pedir({ t: "embarcar", l: 3 }); await a.esperar("sentou")
  assert.equal((await b.esperar("sentou")).a, ASSENTOS.length + 3)
  b.pedir({ t: "embarcar", l: 3 }); assert.equal((await b.esperar("recusado")).motivo, "ocupado")
  for (const l of [-1, LUGARES_DO_TREM, 1.5, "0", null]) { b.pedir({ t: "embarcar", l }); await dormir(350) }
  assert.equal(pessoaDe(s, "bia").assento, -1)
  const { x, z } = pessoaDe(s, "ana"); a.mover(x + 0.1, z); await dormir(150)
  assert.equal(pessoaDe(s, "ana").x, x); assert.equal(pessoaDe(s, "ana").estado, P.NO_TREM) // the seat holds, however long the ride
  a.pedir({ t: "ir", lugar: "estacaoVizinhanca" }); await a.esperar("chegou"); await b.esperar("viajou")
  assert.equal(pessoaDe(s, "ana").assento, -1); assert.equal(s.mundo.assentos.size, 0)
})
test("a train waits at every station, leaves when told and another comes in its place", () => {
  const T = new Trens(), em = (p) => T.t.filter((t) => t?.em === p).length
  assert.deepEqual(PARADAS.map((_, p) => em(p)), [1, 1, 1])
  for (const q of [0, 3, -1, "1", 1.5, null, undefined]) assert.equal(T.partir(0, q, 0), "destino")
  assert.equal(T.partir(5, 1, 0), "foi"); assert.equal(T.partir(0, 1, 0), undefined); assert.equal(T.partir(0, 2, 1), "foi")
  const ditos = [], dentro = new Set([0])
  for (let s = 0; s < 40; s += 0.1) { ditos.push(...T.passo(s, (t) => dentro.has(t)).map((e) => [Math.round(s), Object.keys(e)[0], e.em])); if (s > ESPERA + dura(0, 1) + 1) dentro.clear() }
  assert.ok(ditos.some(([s, q, e]) => q === "partiu" && e === 0 && s <= 4)); assert.ok(ditos.some(([s, q, e]) => q === "chegou" && e === 1 && s <= 16))
  assert.deepEqual(PARADAS.map((_, p) => em(p)), [1, 1, 1])
})
test("whoever gets off before it leaves leaves no empty ride, and the wire tells the same trip on another clock", () => {
  const T = new Trens(); T.partir(0, 2, 10); T.passo(11, () => false); assert.deepEqual(T.t[0], { em: 0 })
  T.partir(0, 2, 20); T.passo(24, () => true); const O = new Trens(); O.ler(JSON.parse(JSON.stringify(T.lista(25))), 1025)
  assert.ok(Math.abs(O.t[0].chega - 1000 - T.t[0].chega) < 0.01); assert.equal(O.t[0].de, 0)
})
test("however people ride, no train is lost and no station is left without one", () => {
  const T = new Trens(), dentro = new Set(); let n = 7; const sorte = (k) => (n = (n * 16807) % 2147483647) % k
  for (let s = 0; s < 3000; s += 0.1) {
    for (const e of T.passo(s, (t) => dentro.has(t))) if (e.chegou !== undefined) dentro.delete(e.chegou)
    if (sorte(20) === 0) { const t = sorte(6); if (T.aberto(t) !== null && !dentro.has(t)) { dentro.add(t); T.partir(t, (T.aberto(t) + 1 + sorte(2)) % 3, s) } }
    for (const t of dentro) assert.ok(T.t[t], "a train vanished with people in it")
  }
  for (let s = 3000; s < 3060; s += 0.1) for (const e of T.passo(s, (t) => dentro.has(t))) if (e.chegou !== undefined) dentro.delete(e.chegou)
  for (const p of [0, 1, 2]) assert.ok(T.t.some((t) => t?.em === p))
})
prova("whoever is aboard picks where the train goes, and everyone in it arrives", {}, async ({ s, entrar }) => {
  const a = await entrar("ana", { lugar: "estacao" }), b = await entrar("bia", { lugar: "estacao" })
  a.pedir({ t: "partir", para: 1 }); assert.equal((await a.esperar("recusado")).motivo, "em_pe"); a.mensagens.length = 0
  a.pedir({ t: "embarcar", l: 8 }); assert.equal((await a.esperar("recusado")).motivo, "longe") // that one is up at the Mirante
  a.pedir({ t: "embarcar", l: 0 }); await a.esperar("sentou"); b.pedir({ t: "embarcar", l: 1 }); await b.esperar((m) => m.t === "sentou" && m.i === b.eu.i)
  a.pedir({ t: "partir", para: 0 }); await dormir(1100); a.pedir({ t: "partir", para: 1 })
  const m = await b.esperar((q) => q.t === "trens" && q.lista[0].para === 1); assert.ok(m.lista[0].parte > 2000)
  Object.assign(s.mundo.trens.t[0], { parte: 0 }); await b.esperar((q) => q.t === "trens" && q.lista[0].de === 0)
  b.mensagens.length = 0; b.pedir({ t: "levantar" }); assert.equal((await b.esperar("recusado")).motivo, "viagem")
  s.mundo.trens.t[0].chega = 0
  for (const c of [a, b]) assert.equal((await c.esperar("chegou")).lugar, "estacaoMirante")
  assert.equal(s.mundo.assentos.size, 0); assert.ok(Math.hypot(pessoaDe(s, "ana").x - LUGARES.estacaoMirante.x, pessoaDe(s, "ana").z - LUGARES.estacaoMirante.z) < 4)
})
prova("one may go to a spot of the same room, never off the islands", {}, async ({ s, entrar }) => {
  const c = await entrar("ana")
  c.pedir({ t: "ir", x: 3, z: 9, giro: 1 }); const m = await c.esperar("chegou")
  assert.deepEqual([m.x, m.z, m.giro], [3, 9, 1])
  for (const q of [{ x: 30, z: 30 }, { x: "3", z: 9 }, { x: 3 }]) { c.pedir({ t: "ir", ...q }); await dormir(30) }
  await dormir(100); assert.deepEqual([pessoaDe(s, "ana").x, pessoaDe(s, "ana").z], [3, 9])
  c.mover(3, 9, 1, P.DENTRO); await dormir(150); assert.equal(pessoaDe(s, "ana").estado, P.DENTRO)
})
prova("phrases and gestures go by number, never by text", {}, async ({ s, entrar }) => {
  const a = await entrar("fala"), b = await entrar("ouve")
  a.pedir({ t: "frase", f: 5, texto: "oi <b>" })
  assert.deepEqual(await b.esperar("frase"), { t: "frase", i: a.eu.i, f: 5 })
  await dormir(150)
  assert.equal(b.pessoas.get(a.eu.i).estado, P.GESTO + P.FRASES[5].gesto)
  a.pedir({ t: "frase", f: "oi" }); assert.equal((await a.esperar("recusado")).motivo, "frase")
  a.pedir({ t: "gesto", g: 99 }); await a.esperar((m) => m.motivo === "gesto")
  pessoaDe(s, "fala").gestoAte = 0; await dormir(250)
  assert.equal(b.pessoas.get(a.eu.i).estado, P.PARADO) // and it ends by itself
})
prova("someone who goes silent in the middle of a step stops walking", {}, async ({ entrar }) => {
  const a = await entrar("some"), b = await entrar("fica")
  a.mover(a.x, a.z - 0.2); await dormir(200)
  assert.equal(b.pessoas.get(a.eu.i).estado, P.ANDANDO)
  await dormir(1200); assert.equal(b.pessoas.get(a.eu.i).estado, P.PARADO)
})
prova("the nearer, the more often", {}, async ({ s, entrar }) => {
  const olha = await entrar("olha"), nomes = ["perto", "meio", "longe"], n = {}
  for (const [k, x] of [[0, 3], [1, 18], [2, 50]]) { await entrar(nomes[k]); Object.assign(pessoaDe(s, nomes[k]), { x, z: 0 }) }
  Object.assign(pessoaDe(s, "olha"), { x: 0, z: 0 })
  await dormir(150)
  olha.aoRetrato = (m) => m.pessoas.forEach((p) => { n[p.i] = (n[p.i] ?? 0) + 1 })
  const fim = s.mundo.tique + 30
  while (s.mundo.tique < fim) { for (const k of nomes) { const p = pessoaDe(s, k); p.z += 0.01; s.mundo.mudou(p) } await dormir(30) }
  const [a, b, c] = nomes.map((k) => n[pessoaDe(s, k).i])
  assert.ok(a >= 14 && a <= 16 && b >= 7 && b <= 8 && c >= 2 && c <= 4, `${a} ${b} ${c}`)
})

// ---------------------------------------------------------------- who one is

prova("an account is in one place: the newer connection stays", {}, async ({ s, entrar }) => {
  const a = await entrar("dupla"), b = await entrar("dupla")
  assert.equal(await a.fechado, 4005)
  assert.equal(s.mundo.membros.size, 1); assert.equal(pessoaDe(s, "dupla").i, b.eu.i)
})
prova("even when both are checked at the same time, or the world is full", { maxMembros: 1, identificar: async (f) => { await dormir(50); return fichaDeTeste(f) } }, async ({ s, entrar }) => {
  await Promise.all([entrar("dupla"), entrar("dupla")])
  assert.equal(s.mundo.membros.size, 1); assert.equal(s.conexoes.size, 1)
  assert.equal(await (await entrar("mais_uma")).fechado, 4010)
})
prova("a token that isn't valid gets nobody in, not even as a ghost", { identificar: async (f) => { if (f === "dev:fora") throw new Error("down"); return fichaDeTeste(f) } }, async ({ s, porta, entrar }) => {
  const c = await Cliente.entrar({ porta, ficha: "<script>" }); assert.equal(await c.fechado, 4001)
  assert.equal(await (await entrar("fora")).fechado, 4002)
  assert.equal(s.mundo.membros.size + s.mundo.fantasmas.size, 0)
})
test("Twitch says who it is, and only for our own tokens", async () => {
  const resposta = (status, d) => async (url, { headers }) => { assert.equal(url, "https://id.twitch.tv/oauth2/validate"); assert.equal(headers.authorization, "OAuth abcdefghij1234567890"); return { status, ok: status < 300, json: async () => d } }
  const ver = (status, d) => criarTwitch({ clientId: "nosso", buscar: resposta(status, d) })("abcdefghij1234567890")
  const { rever, ...lua } = await ver(200, { client_id: "nosso", login: "lua", user_id: "42" }); assert.equal(await rever(), true)
  assert.deepEqual(lua, { conta: "tw:42", nome: "lua", visual: "KP:lua", sigma: null })
  assert.equal(await ver(200, { client_id: "outro", login: "lua", user_id: "42" }), null)
  assert.equal(await ver(200, { client_id: "nosso" }), null) // an app's token has no person
  assert.equal(await ver(401, {}), null)
  await assert.rejects(ver(503, {}))
  assert.equal(await criarTwitch({ clientId: "x", buscar: () => assert.fail("asked Twitch") })("a\r\nb"), null)
})
prova("ghosts see and aren't seen, can't act, and have their own places", { maxMembros: 2, maxFantasmas: 2 }, async ({ s, entrar }) => {
  const a = await entrar("gente"), g = await entrar(null)
  assert.equal(g.eu.fantasma, true); assert.equal(g.sala.pessoas.length, 1)
  await entrar(null)
  const sobra = await entrar(null); assert.equal(await sobra.fechado, 4010)
  const b = await entrar("mais_gente") // the ghosts being full takes nothing from who has an account
  assert.equal(b.eu.fantasma, false); assert.equal(b.sala.fantasmas, 2); assert.equal(b.sala.pessoas.length, 1)
  for (const m of [{ t: "frase", f: 0 }, { t: "gesto", g: 0 }, { t: "sentar", a: 0 }, { t: "bloquear", i: a.eu.i }, { t: "denunciar", i: a.eu.i, motivo: 0 }]) g.pedir(m)
  g.mover(g.x, g.z - 0.2)
  await dormir(300)
  assert.equal(g.mensagens.filter((m) => m.motivo === "fantasma").length, 5)
  assert.ok(!a.mensagens.some((m) => m.t === "frase" || (m.t === "entrou" && !m.p.nome)))
  a.mover(a.x, a.z - 0.2); await dormir(300)
  assert.ok(g.retratos > 0)
  assert.equal(s.mundo.porConta.size, 2)
})
prova("one address can't hold all the ghosts", { fantasmasPorIp: 2 }, async ({ entrar }) => {
  await entrar(null); await entrar(null)
  assert.equal(await (await entrar(null)).fechado, 4010)
  assert.ok((await entrar(null, { ip: "127.0.0.9" })).sala)
  assert.ok((await entrar("com_conta")).sala)
})
prova("a neighbour shows as online only while in", {}, async ({ entrar }) => {
  const a = await entrar("zeca"), de = () => a.sala.moradores.find((m) => m.nome === "tavinho")
  assert.equal(de().online, false); assert.equal(de().conta, undefined)
  const t = await entrar("tavinho")
  assert.equal((await a.esperar("morador")).online, true)
  assert.equal(a.pessoas.get(t.eu.i).m, de().m)
  assert.ok(!t.sala.moradores.some((m) => m.nome === "tavinho")) // one isn't one's own neighbour
  t.sair(); await a.esperar((m) => m.t === "morador" && !m.online)
})

// ---------------------------------------------------------------- blocking, reporting, expelling

prova("who blocked and who was blocked no longer see or hear each other", {}, async ({ s, entrar }) => {
  const a = await entrar("ana"), b = await entrar("tavinho"), c = await entrar("caio")
  a.pedir({ t: "bloquear", i: b.eu.i })
  const item = await a.esperar("bloqueado"); assert.equal(item.nome, "tavinho"); assert.ok(!JSON.stringify(item).includes("dev:"))
  await a.esperar("saiu"); await b.esperar("saiu"); await a.esperar((m) => m.t === "morador" && m.fora)
  const r = [a.retratos, b.retratos]
  b.pedir({ t: "frase", f: 0 }); a.pedir({ t: "frase", f: 1 })
  await c.esperar((m) => m.t === "frase" && m.f === 0); await dormir(250)
  assert.ok(!a.mensagens.some((m) => m.t === "frase") && !b.mensagens.some((m) => m.t === "frase"))
  assert.deepEqual([a.retratos, b.retratos], r)
  // it holds after coming back
  a.sair(); await dormir(50)
  const a2 = await entrar("ana")
  assert.ok(!a2.pessoas.has(b.eu.i) && a2.pessoas.has(c.eu.i) && !a2.sala.moradores.some((m) => m.nome === "tavinho"))
  assert.deepEqual(a2.eu.bloqueados, [{ b: item.b, nome: "tavinho" }])
  await dormir(150); assert.equal(b.mensagens.filter((m) => m.t === "entrou" && m.p.nome === "ana").length, 0)
  b.pedir({ t: "desbloquear", b: item.b }); assert.equal((await b.esperar("recusado")).motivo, "pessoa") // only who blocked undoes it
  a2.pedir({ t: "desbloquear", b: item.b }); await a2.esperar((m) => m.t === "entrou" && m.p.nome === "tavinho")
  await b.esperar((m) => m.t === "entrou" && m.p.nome === "ana")
  assert.equal(s.registro.bloqueios.size, 0)
})
prova("a report keeps who, where and why, even if they just left", {}, async ({ s, entrar }) => {
  const a = await entrar("ana"), b = await entrar("bruto"), { i } = b.eu
  b.sair(); await a.esperar("saiu")
  a.pedir({ t: "denunciar", i, motivo: 1 }); await a.esperar("denunciado")
  const [d] = s.registro.denuncias
  assert.deepEqual([d.de, d.alvo, d.motivo, d.sala], ["dev:ana", "dev:bruto", "Assédio", "centro"])
  a.pedir({ t: "denunciar", i: 9999, motivo: 1 }); await a.esperar((m) => m.motivo === "pessoa")
})
prova("only the admin's key expels, and the door stays shut", {}, async ({ s, porta, entrar }) => {
  const a = await entrar("bagunca"), url = `http://127.0.0.1:${porta}/admin/expulsar`
  const mandar = (chave) => fetch(url, { method: "POST", headers: { "x-mundo-admin": chave }, body: JSON.stringify({ i: a.eu.i, horas: 1 }) })
  assert.equal((await mandar("errada")).status, 404)
  assert.deepEqual(await (await mandar("chave")).json(), { conta: "dev:bagunca", horas: 1, estava: true })
  assert.equal(await a.fechado, 4003)
  assert.equal(await (await entrar("bagunca")).fechado, 4003)
  assert.equal(s.mundo.membros.size, 0)
})
prova("nothing sent to others has an account or an address in it", {}, async ({ entrar }) => {
  const a = await entrar("ana"), visto = []
  a.aoReceber = (m) => visto.push(m)
  const b = await entrar("bia_no_gol", { ip: "127.3.3.3" }); b.pedir({ t: "frase", f: 0 }); b.pedir({ t: "ir", lugar: "torre" })
  await a.esperar("viajou"); b.sair(); await a.esperar("saiu")
  const texto = JSON.stringify([visto, b.eu, b.sala])
  assert.ok(!/dev:|127\.|conta|"ip"/.test(texto), texto)
})

// ---------------------------------------------------------------- limits

prova("flooding gets one out, and quickly", {}, async ({ s, entrar }) => {
  const a = await entrar("mangueira"), b = await entrar("falante")
  for (let k = 0; k < 400; k++) a.mover(a.x, a.z)
  assert.equal(await a.fechado, 4008)
  for (let k = 0; k < 10; k++) b.pedir({ t: "frase", f: 0 })
  await dormir(200)
  assert.equal(b.mensagens.filter((m) => m.motivo === "calma").length, 7)
  assert.equal(b.fecho, null); assert.equal(s.mundo.membros.size, 1)
})
prova("what isn't the protocol is shut out", { maxMensagem: 512 }, async ({ s, entrar }) => {
  const casos = [
    [quadro(TEXTO, Buffer.alloc(600, 32), mascara()), 1009], [quadro(TEXTO, Buffer.from("{}")), 1002], [quadro(TEXTO, Buffer.from("{nada"), mascara()), 1007],
    [quadro(TEXTO, Buffer.from([0xff, 0xfe]), mascara()), 1007], [quadro(TEXTO, Buffer.from('{"t":"constructor"}'), mascara()), 4007], [quadro(TEXTO, Buffer.from("null"), mascara()), 4007],
    [quadro(BINARIO, Buffer.alloc(3), mascara()), 4007], [quadro(3, Buffer.alloc(0), mascara()), 1002],
  ]
  for (const [k, [bytes, codigo]] of casos.entries()) { const c = await entrar(`torto${k}`); c.cru(bytes); assert.equal(await c.fechado, codigo, `case ${k}`) }
  assert.equal(s.mundo.membros.size, 0)
})
prova("the door: origin, path, addresses and how fast they come", { porIp: 3, esperandoPorIp: 2 }, async ({ s, porta, entrar }) => {
  const bate = async (o) => { const c = new Cliente({ porta, ...o }); await c.aberto; return c }
  assert.equal((await bate({ origem: "https://outro.site" })).recusa, 403)
  assert.equal((await bate({ origem: null })).recusa, 403)
  assert.equal((await bate({ caminho: "/" })).recusa, 404)
  const calados = [await bate({}), await bate({})]
  assert.equal((await bate({})).recusa, 429)
  calados.forEach((c) => c.sair()); await dormir(50)
  for (const n of ["a", "b", "c"]) assert.ok((await entrar(n)).sala)
  assert.equal((await entrar("d")).recusa, 429)
  assert.ok((await entrar("d", { ip: "127.0.0.2" })).sala)
  for (let k = 0; k < 25; k++) (await bate({ ip: "127.0.0.3", caminho: "/x" })).sair()
  assert.ok(s.numeros.recusas.ip_rapido_demais >= 4)
  await fetch(`http://127.0.0.1:${porta}//`).catch(() => {}) // an address that can't be parsed
  assert.equal((await (await fetch(`http://127.0.0.1:${porta}/estado`)).json()).pessoas, 4) // still standing
})
prova("who connects and says nothing is let go", { prazoEntrada: 200, varredura: 50 }, async ({ s, porta }) => {
  const c = new Cliente({ porta }); await c.aberto
  assert.equal(await c.fechado, 4011); assert.equal(s.conexoes.size, 0)
})
prova("when the waiting room is full, who says who they are still gets in", { maxEsperando: 4, esperandoPorIp: 4 }, async ({ s, porta, entrar }) => {
  for (let k = 0; k < 12; k++) { const c = new Cliente({ porta, ip: `127.0.1.${k + 1}` }); await c.aberto }
  assert.ok((await entrar("gente")).sala)
  assert.ok(s.numeros.fechos.espera_cheia >= 8)
})
prova("who doesn't read is dropped, and who is idle too", { pingCada: 200, pongAte: 300, varredura: 50, ociosoMembro: 1200 }, async ({ s, entrar }) => {
  const surda = await entrar("surda"), quieta = await entrar("quieta")
  surda.socket.pause()
  await dormir(800)
  assert.equal(s.mundo.porConta.has("dev:surda"), false); assert.equal(s.mundo.porConta.has("dev:quieta"), true)
  assert.equal(await quieta.fechado, 4004)
  surda.sair()
})
prova("a slow socket misses snapshots, then catches up, and a stuck one is cut", { filaCheiaPor: 300 }, async ({ s, entrar }) => {
  const lenta = await entrar("lenta"), outra = await entrar("outra"), con = pessoaDe(s, "lenta").con
  let preso = 20_000
  Object.defineProperty(con.socket, "writableLength", { get: () => preso, configurable: true })
  const antes = lenta.retratos
  outra.mover(outra.x, outra.z - 0.2); await dormir(200)
  assert.equal(lenta.retratos, antes)
  preso = 0; await dormir(150)
  assert.ok(Math.abs(lenta.pessoas.get(outra.eu.i).z - outra.z) < 0.01)
  preso = 20_000; await dormir(600)
  assert.equal(s.mundo.porConta.has("dev:lenta"), false); assert.equal(s.numeros.fechos.lenta, 1)
})
test("the address comes from the proxy's header only with its secret", () => {
  const req = (headers) => ({ headers, socket: { remoteAddress: "10.0.0.1" } }), proxy = { segredo: "s", cabecalho: "x-s", cabecalhoIp: "cloudfront-viewer-address" }
  assert.equal(ipDe(req({ "cloudfront-viewer-address": "1.1.1.1:5" }), null), "10.0.0.1")
  assert.equal(ipDe(req({ "cloudfront-viewer-address": "1.1.1.1:5" }), proxy), null)
  assert.equal(ipDe(req({ "x-s": "S", "cloudfront-viewer-address": "1.1.1.1:5" }), proxy), null)
  assert.equal(ipDe(req({ "x-s": "s", "cloudfront-viewer-address": "1.1.1.1:5" }), proxy), "1.1.1.1")
  assert.equal(ipDe(req({ "x-s": "s", "cloudfront-viewer-address": "2001:db8:0:0:0:0:0:1:443" }), proxy), "2001:db8:0:0:0:0:0:1")
  assert.equal(ipDe(req({ "x-s": "s" }), proxy), null)
  assert.equal(ipDe(req({ "x-s": "s", "x-forwarded-for": "9.9.9.9, 1.1.1.1" }), { ...proxy, cabecalhoIp: "x-forwarded-for" }), "1.1.1.1")
  assert.equal(chaveDoIp("::ffff:1.2.3.4"), chaveDoIp("1.2.3.4"))
  assert.equal(chaveDoIp("2001:db8:1:2::1"), chaveDoIp("2001:0db8:0001:0002:ffff::9")); assert.notEqual(chaveDoIp("2001:db8:1:2::1"), chaveDoIp("2001:db8:1:3::1"))
  assert.ok(!chaveDoIp("1.2.3.4").includes("1.2.3"))
})
test("a bucket gives what it holds and then only what drips", () => {
  const b = new Balde(3, 1, 0)
  assert.deepEqual([1, 2, 3, 4].map(() => b.tirar(0)), [true, true, true, false])
  assert.equal(b.tirar(1000), true); assert.equal(b.tirar(1000), false); assert.equal(b.cheio(5000), true)
})

// ---------------------------------------------------------------- the month's bytes

prova("70% of the month halves the rate, 90% closes the world to visits", { varredura: 50, limiteMes: 1e9 }, async ({ s, porta, entrar }) => {
  const a = await entrar("ana"), b = await entrar("bia"), g = await entrar(null)
  const medir = async () => { const r = b.retratos, t = s.mundo.tique; while (s.mundo.tique < t + 20) { a.mover(a.x, a.z + (s.mundo.tique % 2 ? 0.1 : -0.1)); await dormir(50) } return b.retratos - r }
  const cheio = await medir()
  s.orcamento.somar(7.1e8, 0); await b.esperar("ritmo")
  assert.equal(b.mensagens.find((m) => m.t === "ritmo").hz, 2.5)
  const metade = await medir()
  assert.ok(cheio >= 9 && metade >= 4 && metade <= 6, `${cheio} → ${metade}`)
  s.orcamento.somar(0, 2e8)
  assert.deepEqual(await Promise.all([a, b, g].map((c) => c.fechado)), [4009, 4009, 4009])
  for (const c of [a, b, g]) assert.equal(c.mensagens.filter((m) => m.t === "visita").length, 1)
  assert.equal((await entrar("ana")).recusa, 503)
  assert.equal((await (await fetch(`http://127.0.0.1:${porta}/estado`)).json()).modo, "visita")
  s.orcamento.agora = () => Date.now() + 32 * 864e5; await dormir(120) // next month
  assert.ok((await entrar("ana")).sala); assert.equal(s.mundo.lento, 1)
})
prova("every byte on the sockets is counted, refused ones too", { varredura: 50, pingCada: 1e6 }, async ({ s, porta, entrar }) => {
  const a = await entrar("ana"), c = new Cliente({ porta, origem: "https://x.y" }); await c.fechado
  await dormir(200)
  a.sair(); await dormir(150)
  assert.equal(s.orcamento.entrada, a.socket.bytesWritten + c.socket.bytesWritten)
  assert.equal(s.orcamento.saida, a.socket.bytesRead + c.socket.bytesRead)
  assert.ok(s.orcamento.extra > 2 * 364)
})
test("the count survives a restart, turns with the month and refuses a broken file", () => {
  const arquivo = join(mkdtempSync(join(tmpdir(), "mundo-teste-")), "bytes.json")
  let hoje = Date.UTC(2027, 0, 31, 23, 59)
  const abrir = () => new Orcamento({ limite: 1000, arquivo, agora: () => hoje })
  const a = abrir(); a.somar(300, 450); a.salvar()
  const b = abrir(); assert.equal(b.total, 750); assert.equal(b.modo, "calmo")
  hoje += 120e3; b.conferir(); assert.equal(b.total, 0); assert.equal(b.modo, "normal"); assert.deepEqual(b.antes, { "2027-01": 750 })
  b.salvar(); assert.deepEqual(JSON.parse(readFileSync(arquivo, "utf8")).antes, { "2027-01": 750 })
  writeFileSync(arquivo, '{"mes":"2027-'); assert.throws(abrir)
  writeFileSync(arquivo, '{"mes":"2027-02","entrada":null}'); assert.throws(abrir, /estragada/)
})
test("blocks and expulsions survive a restart", () => {
  const pasta = mkdtempSync(join(tmpdir(), "mundo-teste-"))
  const r = new Registro(pasta); r.bloquear("dev:a", "dev:b", "b"); r.expulsar("dev:c", 1); r.denunciar({ de: "dev:a", alvo: "dev:b" }); r.salvar()
  const de_novo = new Registro(pasta)
  assert.ok(de_novo.separados("dev:b", "dev:a")); assert.ok(de_novo.expulso("dev:c")); assert.ok(!de_novo.expulso("dev:a"))
  assert.ok(JSON.parse(readFileSync(join(pasta, "denuncias.jsonl"), "utf8")).quando)
})

// ---------------------------------------------------------------- houses

test("a house only holds what its owner's Σ covers", () => {
  const casa = (...ids) => ({ parede: 0, piso: 0, pecas: ids.map((id) => [id, 0, 0, 0, 0]) }), caro = Object.keys(CATALOGO).sort((a, b) => CATALOGO[b].abre - CATALOGO[a].abre)[0], k = CATALOGO[caro]
  assert.ok(cabe(casa("cama", "mesa"), 0)); assert.ok(cabe(casa("cama"), null)) // everybody's first things
  assert.ok(!cabe(casa(caro), k.abre - 1)); assert.ok(!cabe(casa(caro), null)); assert.ok(cabe(casa(caro), Math.max(k.abre, k.vale)))
  assert.ok(!cabe(casa(...Array(60).fill(caro)), k.vale * 60 - 1)) // the sum, not each
  assert.ok(cabe(casa(caro, "cama"), 0, casa("cama", caro))); assert.ok(!cabe(casa(caro, caro), 0, casa(caro))) // moving is free, one more isn't
})
prova("the server refuses a house over one's Σ, whatever the page says", {}, async ({ s, entrar }) => {
  const ana = await entrar("ana"); pessoaDe(s, "ana").sigma = 10
  ana.pedir({ t: "decorar", planta: PLANTA }); assert.equal((await ana.esperar("recusado")).motivo, "sigma"); assert.equal(s.mundo.casas.de(pessoaDe(s, "ana").conta).planta, PRONTAS[0])
})
test("Σ from the site's API", async () => {
  const de = (d, ok = true) => criarSigma({ api: "x", buscar: async () => ({ ok, status: 500, json: async () => d }) })("lua")
  assert.equal(await de({ lua: { sigma: 120 } }), 120); assert.equal(await de({}), 0); await assert.rejects(de({}, false))
})

const PLANTA = { parede: 2, piso: 1, pecas: [["cama", -2.95, -1.75, 0, 1], ["sofa", 0, 0, 2, 3], ["relogio", "n", 0.4, 1.75, 0]] }
test("a house's plan is only what the catalogue has", () => {
  assert.deepEqual(limpar({ ...PLANTA, recado: "oi" }), PLANTA)
  for (const ruim of [null, {}, [], { ...PLANTA, parede: 99 }, { ...PLANTA, piso: 1.5 }, { ...PLANTA, pecas: "x" }, { ...PLANTA, pecas: Array(61).fill(PLANTA.pecas[0]) },
    ...[["constructor", 0, 0, 0, 0], ["cama", 9, 0, 0, 0], ["cama", null, 0, 0, 0], ["cama", 0, 0, 8, 0], ["cama", 0, 0, 0, 99], ["cama", "n", 0, 1, 0], ["relogio", 0, 0, 0, 0], ["relogio", "toString", 0, 1, 0], ["relogio", "n", 9, 1, 0], ["relogio", "n", 0, "1e9", 0], ["cama", 0, 0, 0], [{}, 0, 0, 0, 0]].map((p) => ({ ...PLANTA, pecas: [p] }))]) assert.equal(limpar(ruim), null, JSON.stringify(ruim))
  for (const p of PRONTAS) assert.deepEqual(limpar(p), p) // the ready-made ones pass their own rule
  const cheia = { parede: 0, piso: 0, pecas: Array(60).fill(["caixa_brinquedos", -3.95, -3.15, 7, 7]) }
  assert.ok(limpar(cheia) && JSON.stringify({ t: "decorar", planta: cheia }).length < 3072)
})
prova("visiting: in, the same seats for both, and back to the same doorstep", {}, async ({ s, entrar }) => {
  const ana = await entrar("ana"), bia = await entrar("bia"), rua = { x: bia.x, z: bia.z }
  ana.pedir({ t: "decorar", planta: PLANTA }); ana.pedir({ t: "casa" })
  const dela = await ana.esperar((m) => m.t === "sala" && m.casa)
  assert.deepEqual([dela.casa.minha, dela.casa.aberta, dela.casa.dono], [true, true, "ana"]); assert.deepEqual(dela.casa.planta, PLANTA)
  assert.deepEqual(await bia.esperar("emcasa"), { t: "emcasa", i: ana.eu.i, sim: true, nome: "ana" })
  const cau = await entrar("cau"); assert.ok((await cau.esperar("emcasa")).sim) // who comes later knows too
  bia.pedir({ t: "visitar", i: ana.eu.i })
  const vista = await bia.esperar((m) => m.t === "sala" && m.casa)
  assert.deepEqual(vista.casa, { dono: "ana", minha: false, planta: PLANTA }) // whether it locks is the owner's
  assert.equal(vista.pessoas[0].nome, "ana"); await ana.esperar((m) => m.t === "entrou" && m.p.nome === "bia")
  const lugar = pessoaDe(s, "bia").sala.assentos.findIndex((a) => !a.deita); pessoaDe(s, "bia").x = pessoaDe(s, "ana").x = 0; pessoaDe(s, "bia").z = pessoaDe(s, "ana").z = 0.5
  bia.pedir({ t: "sentar", a: lugar }); await ana.esperar((m) => m.t === "sentou" && m.a === lugar)
  ana.pedir({ t: "sentar", a: lugar }); assert.equal((await ana.esperar("recusado")).motivo, "ocupado")
  ana.pedir({ t: "decorar", planta: { ...PLANTA, pecas: [] } }) // the sofa goes: whoever sat is up
  await bia.esperar("planta"); await bia.esperar("levantou"); assert.equal(pessoaDe(s, "bia").assento, -1); assert.equal(s.mundo.assentos.size, 0)
  bia.pedir({ t: "ir", ...rua, giro: 0 }); await bia.esperar((m) => m.t === "sala" && m.sala === "centro" && m.epoca > 1)
  assert.ok(Math.hypot(bia.x - rua.x, bia.z - rua.z) < 0.01)
  ana.pedir({ t: "porta", aberta: false }); await cau.esperar((m) => m.t === "emcasa" && !m.sim)
})
prova("a locked door, a block and a full house keep people out; a ghost never comes in", {}, async ({ s, entrar }) => {
  const ana = await entrar("ana"), bia = await entrar("bia"), luz = await entrar(null)
  bia.pedir({ t: "visitar", i: ana.eu.i }); await bia.esperar((m) => m.t === "sala" && m.casa)
  const rua = s.mundo.salas.centro
  ana.pedir({ t: "porta", aberta: false }); await bia.esperar("trancou"); assert.equal(pessoaDe(s, "bia").sala, rua); assert.equal(s.mundo.abertas.size, 0)
  bia.pedir({ t: "visitar", i: ana.eu.i }); assert.equal((await bia.esperar("recusado")).motivo, "trancada")
  ana.pedir({ t: "porta", aberta: true }); await ana.esperar((m) => m.t === "porta" && m.aberta)
  s.mundo.entrarEmCasa(pessoaDe(s, "bia"), "dev:ana", "ana"); assert.equal(pessoaDe(s, "bia").sala.casa, "dev:ana")
  s.mundo.entrarEmCasa(pessoaDe(s, "ana"), "dev:ana", "ana"); await ana.esperar((m) => m.t === "sala" && m.casa)
  ana.pedir({ t: "bloquear", i: bia.eu.i }); await ana.esperar("bloqueado"); assert.equal(pessoaDe(s, "bia").sala, rua)
  assert.equal(s.mundo.entrarEmCasa(pessoaDe(s, "bia"), "dev:ana", "ana"), "pessoa")
  for (const t of ["casa", "visitar", "porta", "decorar"]) luz.pedir({ t })
  await dormir(150); assert.equal(luz.mensagens.filter((m) => m.t === "recusado" && m.motivo === "fantasma").length, 4)
  for (let k = 0; k < 12; k++) { const c = await entrar(`v${k}`); assert.equal(s.mundo.entrarEmCasa(pessoaDe(s, `v${k}`), "dev:ana", "ana"), k < 11 ? undefined : "cheio"); void c }
})
prova("only a house may be a long message, and only from someone who came in", {}, async ({ porta, entrar }) => {
  const longa = { t: "frase", f: 1, x: "y".repeat(700) }
  const ana = await entrar("ana"); ana.pedir(longa); assert.equal(await ana.fechado, 1009)
  const c = new Cliente({ porta }); await c.aberto; c.pedir({ t: "decorar", x: "y".repeat(700) }); assert.equal(await c.fechado, 1009)
  const bia = await entrar("bia"); bia.pedir({ t: "decorar", planta: { ...PLANTA, pecas: Array(50).fill(PLANTA.pecas[0]) } }); bia.pedir({ t: "casa" })
  assert.equal((await bia.esperar((m) => m.t === "sala" && m.casa)).casa.planta.pecas.length, 50)
})
test("houses are on disk when the world comes back", () => {
  const pasta = mkdtempSync(join(tmpdir(), "mundo-")), contas = new Contas(pasta), a = new Casas(contas)
  a.mudar("dev:ana", { planta: PLANTA }); a.mudar("dev:ana", { aberta: false }); contas.fechar()
  assert.deepEqual(new Casas(new Contas(pasta)).de("dev:ana"), { aberta: false, planta: PLANTA })
})

test("the party's house: its 56 seats are inside it and on low furniture", () => {
  const sofa = ASSENTOS.findIndex((a) => a.lugar === "festa" && Math.abs(a.x - noMundo("festa", 5.02, 0)[0]) < 0.01 && Math.abs(a.z - noMundo("festa", 0, 10.42)[1]) < 0.01)
  assert.ok(sofa > 0)
  assert.equal(ASSENTOS.filter((a) => a.lugar === "festa").length, 56)
  assert.equal(ASSENTOS.filter((a) => a.lugar === "ginasio").length, 29)
  assert.ok(ASSENTOS.every((a) => !a.lugar || lugarEm(a.x, a.z) === a.lugar)); assert.ok(ASSENTOS.every((a) => a.lugar !== "festa" || a.y < 0.4))
})

test("the residents' day only uses the seats out of doors", async () => {
  const { assentos } = await import("../bancada/rotina.js"), dentro = new Set(ASSENTOS.filter((a) => a.lugar).map((a) => a.x + "," + a.z))
  assert.equal(assentos().filter((a) => dentro.has(a.x + "," + a.z)).length, 0)
})

describe("o servidor do mundo", { concurrency: 6 }, () => { for (const [nome, corpo] of lista) it(nome, { timeout: 15e3 }, corpo) })
