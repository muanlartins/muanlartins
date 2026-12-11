// node --test infra/sigma/renomear.test.mjs: a viewer is their Twitch id, not their login (renomear.mjs): the merge of
// two logins' items, the plan's writes, and the whole move through the real POST /presenca, GET /pessoa and POST
// /renomear of index.mjs over DynamoDB in memory (local/dynamo.mjs), with DecAPI and the other APIs faked.

import assert from "node:assert/strict"
import { register } from "node:module"
import { beforeEach, test } from "node:test"
import { juntarPessoa, planoDeRenomear, renomearValor } from "./renomear.mjs"

register("./local/ganchos.mjs", import.meta.url)
process.env.TABLE = "sigma"
process.env.CHAVE = "chave"

// DecAPI: login → id and back; every other call (the profile and Pix APIs) is noted.
let twitch = {}
let avisos = []
globalThis.fetch = async (url, op = {}) => {
  const u = String(url)
  let m = u.match(/decapi\.me\/twitch\/id\/(\w+)/)
  if (m) return twitch[m[1]] ? new Response(twitch[m[1]]) : new Response(`Invalid Twitch username specified: ${m[1]}`)
  m = u.match(/decapi\.me\/twitch\/username\/(\d+)/)
  if (m) {
    const login = Object.entries(twitch).find(([, id]) => id === m[1])?.[0]
    return new Response(login ?? "User not found", { status: login ? 200 : 404 })
  }
  avisos.push([u.replace(/^https:\/\/[^/]+/, ""), JSON.parse(op.body ?? "null")])
  return new Response("{}")
}
const { tabela } = await import("./local/dynamo.mjs")
const { handler } = await import("./index.mjs")

let agora = Date.UTC(2026, 11, 10, 17, 30)
Date.now = () => agora
const pedir = async (metodo, caminho, { corpo, query, chave = "chave" } = {}) => {
  const r = await handler({ requestContext: { http: { method: metodo } }, rawPath: caminho, headers: { "x-chave": chave }, body: corpo ? JSON.stringify(corpo) : undefined, queryStringParameters: query })
  return { status: r.statusCode, corpo: r.body ? JSON.parse(r.body) : null }
}
const presenca = (logins, ids) => pedir("POST", "/presenca", { corpo: { logins, ...(ids ? { ids } : {}) } })
const item = (login) => tabela.itens.get(login)

beforeEach(() => {
  tabela.itens.clear()
  twitch = {}
  avisos = []
  agora = Date.UTC(2026, 11, 10, 17, 30)
})

test("two logins' items as one: sums, the earlier first live, the later last, a live both watched counted once", () => {
  const velho = {
    login: "hartz_ws", sigma: 1231, minutos: 1111, lives: 8, primeira: "2026-11-24", ultimaLive: "2026-12-08", sequencia: 1, recorde: 4,
    minutosLive: 64, minuto: 100, assistidas: { "2026-12-04": 77, "2026-12-08": 64 }, sinais: new Set(["chat", "segue"]),
    corridas: { v: 6, p: 29, c: 69, melhor: 1, ultimas: [{ id: "a", em: "2026-12-04" }] },
    duelos: { v: 8, p: 15, classes: { arco: [3, 4] }, ultimas: [{ id: "d", em: "2026-12-03", logins: ["hartz_ws", "leila_m_30"] }] },
    dedicatorias: [{ id: 1, em: "2026-12-01" }],
  }
  const novo = {
    login: "hartzws", sigma: 111, minutos: 101, lives: 1, primeira: "2026-12-10", ultimaLive: "2026-12-10", sequencia: 1, recorde: 1,
    minutosLive: 101, minuto: 200, assistidas: { "2026-12-10": 101 }, sinais: new Set(["chat"]),
    corridas: { v: 2, p: 3, c: 6, melhor: 1, ultimas: [{ id: "b", em: "2026-12-10" }] }, dedicatorias: [{ id: 2, em: "2026-12-10" }],
  }
  const dias = ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-08", "2026-12-10"]
  const j = juntarPessoa(velho, novo, "hartzws", dias)
  assert.deepEqual(
    [j.login, j.sigma, j.minutos, j.lives, j.primeira, j.ultimaLive, j.minuto, j.minutosLive, j.sequencia, j.recorde],
    ["hartzws", 1342, 1212, 9, "2026-11-24", "2026-12-10", 200, 101, 2, 4],
  )
  assert.deepEqual(j.assistidas, { "2026-12-04": 77, "2026-12-08": 64, "2026-12-10": 101 })
  assert.deepEqual([...j.sinais].sort(), ["chat", "segue"])
  assert.deepEqual([j.corridas.v, j.corridas.p, j.corridas.c, j.corridas.melhor, j.corridas.ultimas.map((u) => u.id)], [8, 32, 75, 1, ["b", "a"]])
  assert.deepEqual(j.duelos.ultimas[0].logins, ["hartzws", "leila_m_30"], "their own fights name the new login")
  assert.deepEqual(j.dedicatorias.map((d) => d.id), [2, 1])
  // The same live under both logins (changed mid-live): one live, its minutes summed.
  const meio = juntarPessoa({ ...velho, ultimaLive: "2026-12-10", assistidas: { "2026-12-10": 30 }, minutosLive: 30 }, novo, "hartzws", dias)
  assert.deepEqual([meio.lives, meio.assistidas["2026-12-10"], meio.minutosLive], [8, 131, 131])
  // Someone from before 2026-11-07 (no `primeira`) stays so.
  assert.equal(juntarPessoa({ ...velho, primeira: undefined }, novo, "hartzws", dias).primeira, undefined)
})

test("a value exactly the old login changes, keys too; the rankings add up and the later rank stays", () => {
  const r = renomearValor(
    {
      placar: { velho: { v: 1, p: 2, nome: "velho" }, novo: { v: 3, p: 4, nome: "novo" } },
      ranks: { velho: { rank: "a", em: "2026-12-03" }, novo: { rank: "b", em: "2026-12-10" } },
      nicks: { "aero.": "velho" },
      times: [{ nome: "Time velho", logins: ["velho", "x"] }],
      inscritos: ["velho", "novo"],
    },
    "velho",
    "novo",
  )
  assert.deepEqual(r.placar, { novo: { v: 4, p: 6, nome: "novo" } })
  assert.deepEqual(r.ranks, { novo: { rank: "b", em: "2026-12-10" } })
  assert.deepEqual(r.nicks, { "aero.": "novo" })
  assert.deepEqual(r.times, [{ nome: "Time velho", logins: ["novo", "x"] }], "a team's name is what it was called")
  assert.deepEqual(r.inscritos, ["novo"])
})

test("the plan: the two items in one transaction, the live's people by ADD then DELETE, the locked items on their version", () => {
  const itens = [
    { login: "velho", sigma: 5, lives: 1, minuto: 1, ultimaLive: "2026-12-08" },
    { login: "#live/2026-12-08", pessoas: new Set(["velho", "x"]) },
    { login: "#pareamento", versao: 7, ranks: { velho: { rank: "a" } }, nicks: {} },
    { login: "#corridas", total: 3, placar: { velho: { v: 1, p: 1, c: 1 } } },
    { login: "x", minuto: 9, duelos: { ultimas: [{ logins: ["x", "velho"] }] } },
    { login: "y", sigma: 1 },
  ]
  const p = planoDeRenomear(itens, "velho", "novo", "42")
  assert.equal(p.pessoa.length, 2)
  assert.equal(p.pessoa[0].ConditionExpression, "attribute_not_exists(minuto)")
  assert.match(p.pessoa[1].ConditionExpression, /attribute_not_exists\(renomeado\)/)
  const por = Object.fromEntries(p.outros.map((o) => [o.Key.login, o]))
  assert.deepEqual(Object.keys(por).sort(), ["#corridas", "#live/2026-12-08", "#pareamento", "x"])
  assert.deepEqual(p.outros.filter((o) => o.Key.login.startsWith("#live/")).map((o) => o.UpdateExpression), ["ADD pessoas :para", "DELETE pessoas :de"])
  assert.equal(por["#pareamento"].ConditionExpression, "#trava = :trava")
  assert.equal(por["#pareamento"].ExpressionAttributeValues[":travaNova"], 8)
  assert.equal(por.x.ConditionExpression, "minuto = :m0")
  // Already moved: no person to join again.
  assert.equal(planoDeRenomear([{ login: "velho", renomeado: "novo" }], "velho", "novo", "42").pessoa, null)
})

test("a new login with an id another login had: everything moves before the minute, and the old page forwards", async () => {
  twitch = { velho: "42" }
  await presenca(["velho", "y"])
  assert.equal(item("velho").twitchId, "42")
  assert.equal(item("#id/42").de, "velho")
  agora += 60000
  await presenca(["velho"])
  tabela.itens.set("#corridas", { login: "#corridas", total: 1, placar: { velho: { v: 1, p: 1, c: 1, nome: "velho" } }, ultimas: [] })
  const antes = structuredClone({ sigma: item("velho").sigma, minutos: item("velho").minutos })

  // Two days on he's "novo" on Twitch; the chat's tags say so with the same id.
  twitch = { novo: "42" }
  agora = Date.UTC(2026, 11, 12, 17, 30)
  await presenca(["novo"], { novo: "42" })
  const n = item("novo")
  assert.equal(n.twitchId, "42")
  assert.equal(n.lives, 2)
  assert.equal(n.minutos, antes.minutos + 1)
  assert.ok(n.sigma > antes.sigma)
  assert.equal(n.primeira, "2026-12-10", "his first live is still his")
  assert.deepEqual(item("velho"), { login: "velho", renomeado: "novo", twitchId: "42", renomeadoEm: item("velho").renomeadoEm })
  assert.equal(item("#id/42").de, "novo")
  assert.deepEqual(item("#corridas").placar, { novo: { v: 1, p: 1, c: 1, nome: "novo" } })
  assert.deepEqual([...item("#live/2026-12-10").pessoas].sort(), ["novo", "y"])
  assert.deepEqual(avisos.map(([u, c]) => [u, c]), [["/canal/renomear", { de: "velho", para: "novo" }], ["/canal/renomear", { de: "velho", para: "novo" }]])
  assert.equal((await pedir("GET", "/pessoa", { query: { login: "velho" } })).corpo.renomeado, "novo")
  assert.equal((await pedir("GET", "/pessoa", { query: { login: "novo" } })).corpo.stats.lives, 2)

  // Months on, someone else takes "velho": the note goes and they start as themselves.
  twitch = { velho: "77", novo: "42" }
  await presenca(["velho"], { velho: "77" })
  assert.equal(item("velho").renomeado, undefined)
  assert.equal(item("velho").twitchId, "77")
  assert.equal(item("velho").lives, 1)
  assert.equal(item("novo").lives, 2)
})

test("a login taken by someone else before its owner came back: the owner's things go to their new name", async () => {
  twitch = { dono: "42" }
  await presenca(["dono"])
  // The owner became "outro"; a new person (id 77) took "dono" and speaks in the chat.
  twitch = { outro: "42", dono: "77" }
  agora = Date.UTC(2026, 11, 12, 17, 30)
  await presenca(["dono"], { dono: "77" })
  assert.equal(item("outro").lives, 1)
  assert.equal(item("outro").twitchId, "42")
  assert.equal(item("dono").twitchId, "77")
  assert.equal(item("dono").lives, 1)
  assert.equal(item("dono").renomeado, undefined)
})

test("by hand: POST /renomear with the key, the id from DecAPI", async () => {
  twitch = {}
  await presenca(["velho"])
  assert.equal((await pedir("POST", "/renomear", { corpo: { de: "velho", para: "novo" }, chave: "errada" })).status, 401)
  assert.equal((await pedir("POST", "/renomear", { corpo: { de: "velho", para: "novo" } })).status, 409)
  twitch = { novo: "42" }
  const r = await pedir("POST", "/renomear", { corpo: { de: "velho", para: "novo" } })
  assert.equal(r.status, 200)
  assert.equal(r.corpo.pessoa, true)
  assert.equal(item("novo").lives, 1)
  assert.equal(item("velho").renomeado, "novo")
  // Again: nothing to join twice.
  assert.equal((await pedir("POST", "/renomear", { corpo: { de: "velho", para: "novo" } })).corpo.pessoa, false)
  assert.equal(item("novo").lives, 1)
})
