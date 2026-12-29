// node --test infra/perfil/discord.test.mjs: the Discord server's automations (discord.mjs) against a Discord and a
// table in memory, and their routes. CI's zip leaves this file out.

import assert from "node:assert/strict"
import { generateKeyPairSync, sign } from "node:crypto"
import { test } from "node:test"
import { RANKS } from "./comum/discord.mjs"
import { assinado, automacoes, descricaoDe, DISCORD, mensagemDoSorteio } from "./discord.mjs"
import { CANAL, rotas } from "./rotas.mjs"

// The app's key pair: Discord signs with the private one; the API checks with the public one.
const PAR = generateKeyPairSync("ed25519")
const CHAVE_PUBLICA = PAR.publicKey.export({ format: "der", type: "spki" }).subarray(12).toString("hex")
const assinar = (corpo, quando = "1764000000") => ({ "x-signature-ed25519": sign(null, Buffer.from(quando + corpo), PAR.privateKey).toString("hex"), "x-signature-timestamp": quando })

const IDS = {
  servidor: "g1",
  bot: "b1",
  chavePublica: CHAVE_PUBLICA,
  canais: { lives: "c-lives", "rocket-league": "c-rl" },
  cargos: { avisos: "r-avisos", ...Object.fromEntries(RANKS.map((r) => [`rank-${r.id}`, `r-${r.id}`])) },
}

function montar({ sigmas = {}, membros = {}, eventos = [], agora = "2026-11-19T12:00:00Z", vinculos = null } = {}) {
  const itens = new Map()
  const banco = {
    ler: async (k) => (itens.has(k) ? structuredClone(itens.get(k)) : null),
    varios: async (ks) => ks.filter((k) => itens.has(k)).map((k) => structuredClone(itens.get(k))),
    definir: async (k, campos) => itens.set(k, { ...(itens.get(k) || { login: k }), ...structuredClone(campos) }),
    remover: async (k, nomes) => {
      const i = itens.get(k)
      if (i) for (const n of nomes) delete i[n]
    },
  }
  if (vinculos) itens.set(DISCORD, { login: DISCORD, vinculos })
  // Discord: members (id → roles), events, messages (#rocket-league's by id); every request is logged.
  const d = { membros: structuredClone(membros), eventos: structuredClone(eventos), mensagens: [], rl: new Map(), log: [], proximo: 1 }
  const pedir = async (metodo, caminho, corpo) => {
    d.log.push(`${metodo} ${caminho}`)
    let m
    if ((m = /^\/guilds\/g1\/members\/([\w-]+)$/.exec(caminho))) {
      if (metodo === "GET") {
        if (!d.membros[m[1]]) throw Object.assign(new Error("404"), { status: 404 })
        return { user: { id: m[1] }, roles: [...d.membros[m[1]]] }
      }
      if (metodo === "PUT") {
        if (d.membros[m[1]]) return null
        d.membros[m[1]] = [...(corpo.roles ?? [])]
        return { user: { id: m[1] }, roles: d.membros[m[1]] }
      }
    }
    if ((m = /^\/guilds\/g1\/members\/([\w-]+)\/roles\/([\w-]+)$/.exec(caminho))) {
      const roles = d.membros[m[1]]
      if (metodo === "PUT" && !roles.includes(m[2])) roles.push(m[2])
      if (metodo === "DELETE") d.membros[m[1]] = roles.filter((r) => r !== m[2])
      return null
    }
    if (caminho.startsWith("/guilds/g1/members?")) {
      return Object.entries(d.membros).map(([id, roles]) => ({ user: { id, bot: id === "b1" }, roles: [...roles] }))
    }
    if (caminho === "/guilds/g1/scheduled-events") {
      if (metodo === "GET") return structuredClone(d.eventos)
      const e = { id: `e${d.proximo++}`, creator_id: "b1", status: 1, ...corpo }
      d.eventos.push(e)
      return e
    }
    if ((m = /^\/guilds\/g1\/scheduled-events\/(\w+)$/.exec(caminho))) {
      if (metodo === "DELETE") d.eventos = d.eventos.filter((e) => e.id !== m[1])
      if (metodo === "PATCH") Object.assign(d.eventos.find((e) => e.id === m[1]), corpo)
      return null
    }
    if (caminho === "/channels/c-rl/messages") {
      const id = `m${d.proximo++}`
      d.rl.set(id, corpo)
      return { id }
    }
    if ((m = /^\/channels\/c-rl\/messages\/(\w+)$/.exec(caminho))) {
      if (!d.rl.has(m[1])) throw Object.assign(new Error("404"), { status: 404 })
      d.rl.set(m[1], corpo)
      return {}
    }
    if (caminho === "/channels/c-lives/messages") {
      d.mensagens.push(corpo)
      return { id: "m1" }
    }
    throw new Error(`não esperado: ${metodo} ${caminho}`)
  }
  const quem = async (token) => ({ "tok-ana-123456": { id: "u-ana", nome: "Ana" }, "tok-bia-123456": { id: "u-bia", nome: "Bia" } })[token] ?? null
  // The Σ API's chat routes: each call kept, answered with a line that says what came.
  const chamadas = []
  const chat = async (comando, q) => {
    chamadas.push({ comando, ...q })
    if (q.login === "caiu") throw new Error("Σ API 502")
    return `${comando}: ${q.login}`
  }
  const discord = automacoes({ pedir, ids: IDS, banco, sigmas: async (ls) => Object.fromEntries(ls.filter((l) => sigmas[l] !== undefined).map((l) => [l, { sigma: sigmas[l] }])), chat, quem, agora: () => new Date(agora) })
  const usuario = async (h) => ({ "Bearer fulano": { login: "fulano", id: "42" }, "Bearer outro": { login: "outro", id: "43" }, "Bearer canal": { login: CANAL, id: "1" } })[h.authorization] ?? null
  // The routes on the same clock as the automations, so the agenda's past days are the test's, not today's.
  const handler = rotas({ banco, usuario, chave: "k", discord, agora: () => new Date(agora) })
  const chamar = async (metodo, caminho, { token, corpo, headers = {} } = {}) => {
    const body = typeof corpo === "string" || corpo === undefined ? corpo : JSON.stringify(corpo)
    const r = await handler({ requestContext: { http: { method: metodo } }, rawPath: caminho, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body })
    return { status: r.statusCode, body: r.body ? JSON.parse(r.body) : undefined }
  }
  // Discord's interaction, signed as Discord signs it.
  const interagir = (i) => {
    const corpo = JSON.stringify(i)
    return chamar("POST", "/discord/interacoes", { corpo, headers: assinar(corpo) })
  }
  return { d, itens, discord, chamar, handler, chamadas, interagir }
}

test("linking puts the viewer in the server with their Σ rank", async () => {
  const { d, itens, chamar } = montar({ sigmas: { fulano: 400 } })
  const r = await chamar("PUT", "/eu/discord", { token: "fulano", corpo: { token: "tok-ana-123456" } })
  assert.equal(r.status, 200)
  assert.equal(r.body.novo, true)
  assert.deepEqual(d.membros["u-ana"], ["r-gold"])
  assert.equal(itens.get(DISCORD).vinculos["u-ana"], "fulano")
  const eu = await chamar("GET", "/eu", { token: "fulano" })
  assert.equal(eu.body.discord.nome, "Ana")
})

test("someone already in the server gets their rank and loses the old one", async () => {
  const { d, chamar } = montar({ sigmas: { fulano: 2100 }, membros: { "u-ana": ["r-bronze", "r-avisos", "outro"] } })
  const r = await chamar("PUT", "/eu/discord", { token: "fulano", corpo: { token: "tok-ana-123456" } })
  assert.equal(r.body.novo, false)
  assert.deepEqual(d.membros["u-ana"].sort(), ["outro", "r-avisos", "r-diamond"])
})

test("a Discord token Discord refuses links nothing", async () => {
  const { itens, chamar } = montar()
  const r = await chamar("PUT", "/eu/discord", { token: "fulano", corpo: { token: "tok-ninguem-123" } })
  assert.equal(r.status, 401)
  assert.equal(itens.has(DISCORD), false)
})

test("one Discord, one login: linking it again elsewhere moves it, and unlinking takes the rank", async () => {
  const { d, itens, chamar } = montar({ sigmas: { fulano: 10, outro: 1000 } })
  await chamar("PUT", "/eu/discord", { token: "fulano", corpo: { token: "tok-ana-123456" } })
  await chamar("PUT", "/eu/discord", { token: "outro", corpo: { token: "tok-ana-123456" } })
  assert.equal(itens.get("fulano").discord, undefined)
  assert.equal(itens.get(DISCORD).vinculos["u-ana"], "outro")
  assert.deepEqual(d.membros["u-ana"], ["r-platinum"])
  await chamar("DELETE", "/eu/discord", { token: "outro" })
  assert.deepEqual(d.membros["u-ana"], [])
  assert.deepEqual(itens.get(DISCORD).vinculos, {})
})

test("the hourly run: linked members hold their tier, nobody else holds one", async () => {
  const { d, discord, itens } = montar({ sigmas: { fulano: 25000 }, membros: { "u-ana": ["r-bronze"], "u-bia": ["r-gold", "r-avisos"], b1: [] } })
  itens.set(DISCORD, { login: DISCORD, vinculos: { "u-ana": "fulano" } })
  const r = await discord.ranks()
  assert.deepEqual(d.membros["u-ana"], ["r-supersonic-legend"])
  assert.deepEqual(d.membros["u-bia"], ["r-avisos"])
  assert.deepEqual(r, { membros: 2, vinculados: 1, mudou: 3 })
  assert.equal((await discord.ranks()).mudou, 0)
})

const AGENDA = {
  games: { rl: { name: "Rocket League", category: "30921", title: "Ranqueadas de Rocket League" } },
  dates: {
    "2026-11-19": { lives: [{ start: "15:00", end: "18:00", game: "rl" }] },
    "2026-11-20": { lives: [{ start: "15:00", end: "18:00", game: "rl", title: "Inhouse com os viewers", plan: [{ at: "16:00", text: "inhouse" }] }] },
    "2026-11-30": { lives: [{ start: "15:00", end: "18:00", game: "rl" }] },
  },
}

test("the events follow the agenda's next seven days, and only the bot's", async () => {
  const alheio = { id: "x1", creator_id: "luan", status: 1, scheduled_start_time: "2026-11-21T18:00:00.000Z", name: "Do Luan" }
  const velho = { id: "x2", creator_id: "b1", status: 1, scheduled_start_time: "2026-11-22T18:00:00.000Z", name: "Saiu" }
  const noAr = { id: "x3", creator_id: "b1", status: 2, scheduled_start_time: "2026-11-19T11:00:00.000Z", name: "No ar" }
  const { d, discord } = montar({ eventos: [alheio, velho, noAr] })
  assert.deepEqual(await discord.eventos(AGENDA), { criados: 2, mudados: 0, apagados: 1 })
  const nomes = d.eventos.map((e) => e.name)
  assert.deepEqual(nomes, ["Do Luan", "No ar", "Ranqueadas de Rocket League", "Inhouse com os viewers"])
  const inhouse = d.eventos.find((e) => e.name === "Inhouse com os viewers")
  assert.equal(inhouse.scheduled_start_time, "2026-11-20T18:00:00.000Z")
  assert.equal(inhouse.entity_metadata.location, "https://twitch.tv/muanlartins")
  assert.match(inhouse.description, /^Rocket League\n16h · inhouse\n\nA agenda: /)
  // Again: nothing to do. A new title: one change.
  assert.deepEqual(await discord.eventos(AGENDA), { criados: 0, mudados: 0, apagados: 0 })
  const mudada = structuredClone(AGENDA)
  mudada.dates["2026-11-20"].lives[0].title = "Inhouse!"
  assert.deepEqual(await discord.eventos(mudada), { criados: 0, mudados: 1, apagados: 0 })
})

test("the live's ping goes once per stream start, pinging only its role", async () => {
  const { d, chamar } = montar({ agora: "2026-11-19T18:02:00Z" })
  const corpo = { inicio: "2026-11-19T18:01:30Z", titulo: "Ranqueadas @everyone", jogo: "Rocket League" }
  assert.equal((await chamar("PUT", "/canal/discord/live", { token: "fulano", corpo })).status, 403)
  const r = await chamar("PUT", "/canal/discord/live", { token: "canal", corpo })
  assert.equal(r.body.avisado, true)
  assert.equal((await chamar("PUT", "/canal/discord/live", { token: "canal", corpo })).body.avisado, false)
  assert.equal(d.mensagens.length, 1)
  const [m] = d.mensagens
  assert.match(m.content, /^<@&r-avisos> 🔴 \*\*Ao vivo agora:\*\* Ranqueadas @​everyone\nRocket League · https:\/\/twitch\.tv\/muanlartins$/)
  assert.deepEqual(m.allowed_mentions, { roles: ["r-avisos"] })
  // A start from yesterday (a dock left open) pings nobody.
  const velho = await chamar("PUT", "/canal/discord/live", { token: "canal", corpo: { ...corpo, inicio: "2026-11-18T18:00:00Z" } })
  assert.equal(velho.body.avisado, false)
})

test("saving the agenda moves the events; the hourly run does both", async () => {
  const { d, chamar, handler, itens } = montar({ sigmas: { fulano: 400 }, membros: { "u-ana": [] } })
  await chamar("PUT", "/agenda", { token: "canal", corpo: AGENDA })
  assert.equal(d.eventos.length, 2)
  itens.set(DISCORD, { login: DISCORD, vinculos: { "u-ana": "fulano" } })
  const r = await handler({ discord: "sincronizar" })
  assert.deepEqual(r.eventos, { criados: 0, mudados: 0, apagados: 0 })
  assert.equal(r.ranks.mudou, 1)
})

test("without the bot's token the routes say so", async () => {
  const handler = rotas({ banco: { ler: async () => null }, usuario: async () => null, chave: "k" })
  const r = await handler({ requestContext: { http: { method: "PUT" } }, rawPath: "/eu/discord", headers: {} })
  assert.equal(r.statusCode, 503)
  assert.equal(await handler({ discord: "sincronizar" }), null)
})

test("an event's text: the game, the run of the show, the agenda", () => {
  assert.equal(descricaoDe({ nome: "Valorant", roteiro: [] }), "Valorant\n\nA agenda: https://muanlartins.com.br/canal/agenda")
})

// --- The viewers' matches -----------------------------------------------------------------------------------------

const comando = (name, { id = "u-ana", options, guild = "g1" } = {}) => ({ type: 2, guild_id: guild, member: { user: { id, username: "ana_d", global_name: "Ana" } }, data: { name, ...(options ? { options } : {}) } })

test("Discord's signature: the right key over timestamp and body, nothing else", () => {
  const corpo = JSON.stringify({ type: 1 })
  assert.equal(assinado(CHAVE_PUBLICA, assinar(corpo), corpo), true)
  assert.equal(assinado(CHAVE_PUBLICA, assinar(corpo), corpo + " "), false)
  assert.equal(assinado(CHAVE_PUBLICA, { ...assinar(corpo), "x-signature-timestamp": "1764000001" }, corpo), false)
  assert.equal(assinado(CHAVE_PUBLICA, {}, corpo), false)
  assert.equal(assinado(undefined, assinar(corpo), corpo), false)
})

test("the interactions endpoint answers Discord's PING and refuses an unsigned request", async () => {
  const { interagir, chamar } = montar()
  assert.deepEqual((await interagir({ type: 1 })).body, { type: 1 })
  const corpo = JSON.stringify({ type: 1 })
  assert.equal((await chamar("POST", "/discord/interacoes", { corpo })).status, 401)
  assert.equal((await chamar("POST", "/discord/interacoes", { corpo, headers: assinar(JSON.stringify({ type: 2 })) })).status, 401)
})

test("/jogar from a linked member goes to the Σ API as their Twitch login, and its answer is public", async () => {
  const { interagir, chamadas } = montar({ vinculos: { "u-ana": "ana_twitch" } })
  const r = await interagir(comando("jogar"))
  assert.equal(r.body.type, 4)
  assert.equal(r.body.data.content, "jogar: ana_twitch")
  assert.equal(r.body.data.flags, undefined)
  assert.deepEqual(r.body.data.allowed_mentions, { parse: [] })
  assert.deepEqual(chamadas, [{ comando: "jogar", login: "ana_twitch", nome: "Ana", texto: "" }])
  await interagir(comando("time", { options: [{ type: 3, name: "nome", value: "Os Brabos" }] }))
  assert.deepEqual(chamadas.slice(1).map((c) => [c.comando, c.texto]), [["time", "Os Brabos"]])
})

test("/jogar without a link says how to link, only to them; other servers and the Σ API down too", async () => {
  const { interagir, chamadas } = montar({ vinculos: { "u-caiu": "caiu" } })
  const r = await interagir(comando("jogar", { id: "u-ninguem" }))
  assert.equal(r.body.data.flags, 64)
  assert.match(r.body.data.content, /muanlartins\.com\.br\/perfil/)
  assert.equal(chamadas.length, 0)
  assert.equal((await interagir(comando("jogar", { guild: "g2" }))).body.data.flags, 64)
  assert.equal((await interagir(comando("dancar"))).body.data.flags, 64)
  const caiu = await interagir(comando("sair", { id: "u-caiu" }))
  assert.equal(caiu.body.data.flags, 64)
  assert.match(caiu.body.data.content, /não respondeu/)
})

// A 2v2 tournament of four teams, Luan in the second.
const SORTEIO = {
  id: "2026-11-28T22:00:00.000Z#7",
  formato: { tam: 2, luan: true, times: 4, tipo: "torneio" },
  ordem: ["ana_twitch", "bia", "caio", "muanlartins", "edu", "fe", "gabi", "hugo"],
  nomes: { ana_twitch: "Ana", bia: "Bia", caio: "Caio", muanlartins: "Luan", edu: "Edu", fe: "Fê", gabi: "Gabi", hugo: "Hugo" },
  times: [
    { nome: "Time Ana", cor: "azul", logins: ["ana_twitch", "bia"], capitao: "ana_twitch" },
    { nome: "Time Caio", cor: "laranja", logins: ["caio", "muanlartins"], capitao: "caio" },
    { nome: "Time Edu", cor: "verde", logins: ["edu", "fe"], capitao: "edu" },
    { nome: "Time Gabi", cor: "roxo", logins: ["gabi", "hugo"], capitao: "gabi" },
  ],
  partidas: [
    { id: "0-0", rodada: 0, a: 0, b: 3, vencedor: null, bye: false },
    { id: "0-1", rodada: 0, a: 1, b: 2, vencedor: null, bye: false },
    { id: "1-0", rodada: 1, a: null, b: null, vencedor: null, bye: false },
  ],
  campeao: null,
}

test("a draw's message: the teams with the linked as mentions, the matches as they go, the champion", () => {
  const m = mensagemDoSorteio(SORTEIO, { ana_twitch: "u-ana" })
  assert.match(m, /torneio de 2v2, 4 times/)
  assert.match(m, /💙 \*\*Time Ana\*\*: <@u-ana>, Bia/)
  assert.match(m, /🧡 \*\*Time Caio\*\*: Caio, Luan/)
  assert.match(m, /Semifinal: \*\*Time Ana\*\* × \*\*Time Gabi\*\*/)
  assert.doesNotMatch(m, /Final:/)
  const fim = structuredClone(SORTEIO)
  fim.partidas = [
    { ...fim.partidas[0], vencedor: 0 },
    { ...fim.partidas[1], vencedor: 1 },
    { ...fim.partidas[2], a: 0, b: 1, vencedor: 0 },
  ]
  fim.campeao = 0
  fim.times[0].nome = "Os *Brabos* @everyone"
  const f = mensagemDoSorteio(fim, {})
  assert.match(f, /Final: \*\*Os \\\*Brabos\\\* @​everyone\*\* ✅ venceu Time Caio/)
  assert.match(f, /🏆 \*\*Os .*\*\* é campeão!/)
  const um = mensagemDoSorteio({ ...SORTEIO, formato: { tam: 1, luan: false, times: 2, tipo: "partida" }, times: [{ nome: "Ana", cor: "azul", logins: ["ana_twitch"] }, { nome: "Bia", cor: "laranja", logins: ["bia"] }], partidas: [{ id: "0-0", rodada: 0, a: 0, b: 1, vencedor: 1, bye: false }], campeao: 1 }, { ana_twitch: "u-ana" })
  assert.match(um, /Sorteio da live: 1v1\*\*/)
  assert.match(um, /💙 \*\*Ana\*\*: <@u-ana>\n🧡 \*\*Bia\*\*\n/)
  assert.match(um, /🏆 \*\*Bia\*\* venceu!/)
  assert.doesNotMatch(um, /Partidas/)
})

test("a rodízio's message: its people once, the table, the latest matches, always within Discord's limit", () => {
  const nomes = ["Ana", "Bia", "Caio", "Duda", "Edu"]
  const times = [...nomes.map((nome) => ({ nome, cor: "azul", logins: [nome.toLowerCase()] })), { nome: "Ana + Bia", cor: "azul", logins: ["ana", "bia"], dupla: true }, { nome: "Caio + Duda", cor: "laranja", logins: ["caio", "duda"], dupla: true }]
  const s = {
    ...SORTEIO,
    formato: { tam: 2, luan: false, times: 5, tipo: "torneio", estilo: "rodizio", descricao: "rodízio de 2v2, 5 jogadores" },
    times,
    partidas: Array.from({ length: 30 }, (_, i) => ({ id: `r-${i}`, nome: `Partida ${i + 1} de 30`, rodada: i, a: 5, b: 6, vencedor: i < 12 ? 5 : null, jogos: i < 12 ? [{ a: 3, b: 1 }] : [] })),
    tabela: [{ grupo: null, linhas: [0, 1, 4, 2, 3].map((time) => ({ time, j: 1, v: time < 2 ? 1 : 0, d: time > 1 ? 1 : 0, js: 0, gp: 0, gc: 0, pts: 0 })) }],
    campeao: null,
  }
  const m = mensagemDoSorteio(s, { ana: "u-ana" })
  assert.match(m, /Sorteio da live: rodízio de 2v2, 5 jogadores\*\*/)
  assert.match(m, /💙 \*\*Ana\*\*: <@u-ana>\n💙 \*\*Bia\*\*\n/)
  assert.doesNotMatch(m, /💙 \*\*Ana \+ Bia/)
  assert.match(m, /\*\*Classificação\*\*\n1º Ana: 1 V, 0 D/)
  assert.match(m, /Partida 13 de 30: \*\*Ana \+ Bia\*\* × \*\*Caio \+ Duda\*\*/)
  assert.doesNotMatch(m, /Partida 30 de 30/)
  const longo = mensagemDoSorteio({ ...s, times: times.map((t) => ({ ...t, nome: t.nome.repeat(20) })), campeao: 0 }, {})
  assert.ok(longo.length <= 2000)
  assert.match(longo, /é campeão!\n\nCada vitória/)
})

test("the Σ API's draw: posted once in #rocket-league pinging the linked drawn, then edited, never posted twice", async () => {
  const { d, itens, chamar } = montar({ vinculos: { "u-ana": "ana_twitch", "u-luan": CANAL, "u-zé": "ze" } })
  const corpo = { sorteio: SORTEIO, sigmaVitoria: 5 }
  assert.equal((await chamar("POST", "/canal/discord/pareamento", { corpo })).status, 401)
  assert.equal((await chamar("POST", "/canal/discord/pareamento", { corpo, headers: { "x-chave": "errada" } })).status, 401)
  const r = await chamar("POST", "/canal/discord/pareamento", { corpo, headers: { "x-chave": "k" } })
  assert.deepEqual(r.body, { mudou: true, nova: true })
  assert.equal(d.rl.size, 1)
  const [id, msg] = [...d.rl][0]
  assert.deepEqual(msg.allowed_mentions, { users: ["u-ana"] })
  assert.doesNotMatch(msg.content, /u-luan/)
  // The same draw again: nothing; renamed: the same message edited, pinging nobody new.
  assert.deepEqual((await chamar("POST", "/canal/discord/pareamento", { corpo, headers: { "x-chave": "k" } })).body, { mudou: false })
  const renomeado = structuredClone(SORTEIO)
  renomeado.times[2].nome = "Os Brabos"
  assert.deepEqual((await chamar("POST", "/canal/discord/pareamento", { corpo: { sorteio: renomeado, sigmaVitoria: 5 }, headers: { "x-chave": "k" } })).body, { mudou: true })
  assert.equal(d.rl.size, 1)
  assert.match(d.rl.get(id).content, /Os Brabos/)
  assert.deepEqual(d.rl.get(id).allowed_mentions, { parse: [] })
  assert.equal(itens.get(DISCORD).pareamento.id, SORTEIO.id)
  // Its message deleted in Discord: a new one. A new draw: a new one.
  d.rl.delete(id)
  renomeado.times[2].nome = "Outro"
  assert.equal((await chamar("POST", "/canal/discord/pareamento", { corpo: { sorteio: renomeado, sigmaVitoria: 5 }, headers: { "x-chave": "k" } })).body.nova, true)
  await chamar("POST", "/canal/discord/pareamento", { corpo: { sorteio: { ...SORTEIO, id: "outro#1" }, sigmaVitoria: 5 }, headers: { "x-chave": "k" } })
  assert.equal(d.rl.size, 2)
  assert.deepEqual((await chamar("POST", "/canal/discord/pareamento", { corpo: { sorteio: null }, headers: { "x-chave": "k" } })).body, { mudou: false })
})

test("the voice call's who-is-who: the links, only with the stream's key", async () => {
  const { chamar } = montar({ vinculos: { "u-ana": "ana_twitch", "u-luan": CANAL } })
  assert.equal((await chamar("GET", "/canal/discord/vinculos")).status, 401)
  assert.equal((await chamar("GET", "/canal/discord/vinculos", { headers: { "x-chave": "errada" } })).status, 401)
  const r = await chamar("GET", "/canal/discord/vinculos", { headers: { "x-chave": "k" } })
  assert.deepEqual(r.body, { vinculos: { "u-ana": "ana_twitch", "u-luan": CANAL } })
})
