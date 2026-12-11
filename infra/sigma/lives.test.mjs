// node --test infra/sigma/lives.test.mjs: each live kept (lives.mjs), through the real POST /presenca and the lives'
// routes of index.mjs, over DynamoDB in memory (local/dynamo.mjs).

import assert from "node:assert/strict"
import { register } from "node:module"
import { beforeEach, test } from "node:test"
import { livesDaPessoa, minutoDaLive, minutoNaHistoria, numerosDaLive } from "./lives.mjs"

register("./local/ganchos.mjs", import.meta.url)
process.env.TABLE = "sigma"
process.env.CHAVE = "chave"
// Nobody's Twitch id is known here (renomear.test.mjs covers that): DecAPI stays off the network.
globalThis.fetch = async () => new Response("", { status: 404 })
const { tabela } = await import("./local/dynamo.mjs")
const { handler } = await import("./index.mjs")

// 2026-12-01 14:30 in São Paulo (17:30 UTC), and a clock the tests move.
const INICIO = Date.UTC(2026, 11, 1, 17, 30)
let agora = INICIO
Date.now = () => agora
const minutos = (n) => (agora += n * 60000)

const pedir = async (metodo, caminho, { corpo, query, chave = "chave" } = {}) => {
  const r = await handler({
    requestContext: { http: { method: metodo } },
    rawPath: caminho,
    headers: { "x-chave": chave },
    body: corpo ? JSON.stringify(corpo) : undefined,
    queryStringParameters: query,
  })
  return { status: r.statusCode, corpo: r.body ? JSON.parse(r.body) : null }
}
const presenca = (logins, falaram) => pedir("POST", "/presenca", { corpo: { logins, ...(falaram ? { falaram } : {}) } })
const item = (login) => tabela.itens.get(login)

beforeEach(() => {
  tabela.itens.clear()
  tabela.falhar = null
  agora = INICIO
})

test("the history's update: a key in the map when there is one, the whole map when there isn't", () => {
  assert.deepEqual(minutoNaHistoria("2026-12-01", false).valores, { ":assistidas": { "2026-12-01": 1 } })
  const com = minutoNaHistoria("2026-12-01", true)
  assert.match(com.set, /^assistidas\.#dia = if_not_exists\(assistidas\.#dia, :zero\) \+ :um$/)
  assert.deepEqual(com.nomes, { "#dia": "2026-12-01" })
})

test("the live's minute: people only when someone was credited; the length once a minute; the peak only up", () => {
  const sem = minutoDaLive("2026-12-01", 5, 1, [], 0)
  assert.equal(sem.length, 1)
  assert.match(sem[0].ConditionExpression, /ultimoMinuto < :m/)
  const com = minutoDaLive("2026-12-01", 5, 1, ["ana", "bia"], 3)
  assert.equal(com.length, 3)
  assert.deepEqual(com[0].ExpressionAttributeValues[":pessoas"], new Set(["ana", "bia"]))
  assert.equal(com[2].ExpressionAttributeValues[":p"], 3)
})

test("someone's lives, oldest first, nothing but days with minutes", () => {
  assert.deepEqual(livesDaPessoa({ "2026-12-03": 4, "2026-12-01": 90, lixo: 3, "2026-12-02": 0 }), [
    { dia: "2026-12-01", minutos: 90 },
    { dia: "2026-12-03", minutos: 4 },
  ])
  assert.deepEqual(livesDaPessoa(undefined), [])
  assert.equal(numerosDaLive("2026-12-01", null), null)
})

test("a live is kept minute by minute: each viewer's minutes in it and the live's own numbers", async () => {
  // An old viewer, from before the history (no map yet), and a newcomer.
  tabela.itens.set("#canal", { login: "#canal", ultima: "2026-11-30", anterior: "2026-11-28" })
  tabela.itens.set("ana", { login: "ana", sigma: 500, minutos: 300, lives: 6, ultimaLive: "2026-11-30", sequencia: 2, minuto: 1 })
  assert.equal((await presenca(["ana", "bia", "muanlartins"])).corpo.creditados, 2)
  // The same minute again (a second overlay): nobody counted twice.
  assert.equal((await presenca(["ana", "bia"])).corpo.creditados, 0)
  minutos(1)
  await presenca(["ana", "bia", "caio"])
  minutos(1)
  await presenca(["ana"])

  assert.deepEqual(item("ana").assistidas, { "2026-12-01": 3 })
  assert.deepEqual(item("bia").assistidas, { "2026-12-01": 2 })
  assert.deepEqual(item("caio").assistidas, { "2026-12-01": 1 })
  // Their Σ as ever: ana's first minute of the live (11 + 5 for a run of 3) and two more.
  assert.equal(item("ana").sigma, 500 + 1 + 10 + 5 * 2 + 2)
  assert.equal(item("muanlartins"), undefined)

  const live = item("#live/2026-12-01")
  assert.deepEqual(live.pessoas, new Set(["ana", "bia", "caio"]))
  assert.equal(live.minutos, 6)
  assert.equal(live.duracao, 3)
  assert.equal(live.pico, 3)
  assert.equal(live.inicio, INICIO)
  assert.equal(live.fim, INICIO + 2 * 60000)
  assert.deepEqual(item("#canal").dias, new Set(["2026-12-01"]))

  // The next day's live adds a key to the map that's there now.
  minutos(24 * 60)
  await presenca(["ana"])
  assert.deepEqual(item("ana").assistidas, { "2026-12-01": 3, "2026-12-02": 1 })
})

test("the routes: someone's lives on /pessoa, a live's people and numbers on /live?dia=, every live on /lives", async () => {
  // Both spoke in the chat, so both show (reais.mjs; the next test has the ones who don't).
  await presenca(["ana", "bia"], ["ana", "bia"])
  minutos(1)
  await presenca(["ana"])

  const ana = await pedir("GET", "/pessoa", { query: { login: "ana" } })
  assert.deepEqual(ana.corpo.assistidas, [{ dia: "2026-12-01", minutos: 2 }])

  const live = await pedir("GET", "/live", { query: { dia: "2026-12-01" } })
  assert.equal(live.status, 200)
  assert.deepEqual(
    live.corpo.pessoas.map((p) => [p.login, p.minutosLive]),
    [
      ["ana", 2],
      ["bia", 1],
    ],
  )
  assert.deepEqual(live.corpo.numeros, { dia: "2026-12-01", pessoas: 2, minutos: 3, duracao: 2, pico: 2, inicio: INICIO, fim: INICIO + 60000 })
  assert.equal((await pedir("GET", "/live", { query: { dia: "2026-11-30" } })).status, 404)
  assert.equal((await pedir("GET", "/live", { query: { dia: "ontem" } })).status, 400)

  // The latest live, as the credits ask for it, now with its numbers.
  const ultima = await pedir("GET", "/live")
  assert.equal(ultima.corpo.dia, "2026-12-01")
  assert.equal(ultima.corpo.numeros.pessoas, 2)

  const lives = await pedir("GET", "/lives")
  assert.deepEqual(
    lives.corpo.lives.map((l) => [l.dia, l.pessoas]),
    [["2026-12-01", 2]],
  )
  // The live's item is nobody's: not in the audience.
  const audiencia = await pedir("GET", "/audiencia")
  assert.deepEqual(audiencia.corpo.pessoas.map((p) => p.login).sort(), ["ana", "bia"])
})

test("a month's crowd on /mes: everyone in one of its lives, most lives first, nobody from another month, only people", async () => {
  // Everyone speaks but the viewbot, which is left out (reais.mjs).
  await presenca(["ana", "bia", "ufduk43"], ["ana", "bia"])
  minutos(1)
  await presenca(["ana"])
  // The next day's live: bia twice as long as ana's two minutes, but in fewer lives.
  agora = Date.UTC(2026, 11, 2, 17, 30)
  await presenca(["bia", "caio"], ["caio"])
  for (let n = 0; n < 3; n++) {
    minutos(1)
    await presenca(["bia"])
  }
  agora = Date.UTC(2027, 0, 2, 17, 30)
  await presenca(["duda"], ["duda"])

  const dezembro = await pedir("GET", "/mes", { query: { mes: "2026-12" } })
  assert.equal(dezembro.status, 200)
  assert.equal(dezembro.corpo.lives, 2)
  assert.deepEqual(dezembro.corpo.pessoas, [
    { login: "bia", lives: 2, minutos: 5, primeira: "2026-12-01" },
    { login: "ana", lives: 1, minutos: 2, primeira: "2026-12-01" },
    { login: "caio", lives: 1, minutos: 1, primeira: "2026-12-02" },
  ])
  assert.deepEqual((await pedir("GET", "/mes", { query: { mes: "2027-01" } })).corpo.pessoas.map((p) => p.login), ["duda"])
  assert.equal((await pedir("GET", "/mes", { query: { mes: "dezembro" } })).status, 400)
  assert.equal((await pedir("GET", "/mes")).status, 400)
})

test("the history never costs anyone their minute: a refused history goes again without it, a broken live item is only logged", async () => {
  const erro = console.error
  console.error = () => {}
  try {
    // DynamoDB refuses the history part (any reason): the minute is still credited.
    tabela.falhar = (i) => {
      if (/assistidas/.test(i.UpdateExpression)) throw Object.assign(new Error("no"), { name: "ValidationException" })
      if (i.Key.login.startsWith("#live/")) throw Object.assign(new Error("no"), { name: "ProvisionedThroughputExceededException" })
    }
    const r = await presenca(["ana"])
    assert.equal(r.status, 200)
    assert.equal(r.corpo.creditados, 1)
    assert.equal(item("ana").minutos, 1)
    assert.equal(item("ana").assistidas, undefined)

    // An item whose history is not a map gets a new one, and its minute.
    tabela.falhar = null
    tabela.itens.set("bia", { login: "bia", minuto: 1, assistidas: "?" })
    minutos(1)
    assert.equal((await presenca(["bia"])).corpo.creditados, 1)
    assert.equal(item("bia").minutos, 1)
  } finally {
    console.error = erro
  }
})

test("only people show on the site: whoever spoke, follows, signed in or sent a Pix; the viewbots keep their Σ, unlisted", async () => {
  // ana speaks in the chat; bia only follows; caio only signed in on the site; dani sent a Pix; two viewbots lurk.
  tabela.itens.set("dani", { login: "dani", doado: 500 })
  await presenca(["ana", "bia", "caio", "dani", "ufduk43", "poupc37"], ["ana", "naoveio"])
  minutos(1)
  await presenca(["ana", "bia", "caio", "dani", "ufduk43", "poupc37"])
  assert.deepEqual(item("ana").sinais, new Set(["chat"]))
  // A sign only goes to someone who watched: no item for whoever spoke but was never credited.
  assert.equal(item("naoveio"), undefined)
  assert.equal(item("ufduk43").minutos, 2)

  assert.equal((await pedir("POST", "/sinais", { corpo: { sinal: "segue", logins: ["bia"] }, chave: "errada" })).status, 401)
  assert.equal((await pedir("POST", "/sinais", { corpo: { sinal: "outro", logins: ["bia"] } })).status, 400)
  assert.equal((await pedir("POST", "/sinais", { corpo: { sinal: "segue", logins: ["bia", "ninguem", "muanlartins"] } })).corpo.marcados, 1)
  assert.equal((await pedir("POST", "/sinais", { corpo: { sinal: "segue", logins: ["bia"] } })).corpo.marcados, 0)
  assert.equal(item("ninguem"), undefined)
  tabela.itens.get("caio").sinais = new Set(["site"])

  const reais = ["ana", "bia", "caio", "dani"]
  const audiencia = await pedir("GET", "/audiencia", { chave: "" })
  assert.deepEqual(audiencia.corpo.pessoas.map((p) => p.login).sort(), reais)
  const tudo = await pedir("GET", "/audiencia")
  assert.equal(tudo.corpo.pessoas.length, 6)
  assert.deepEqual(tudo.corpo.pessoas.find((p) => p.login === "ufduk43").sinais, [])
  assert.equal(tudo.corpo.pessoas.find((p) => p.login === "ufduk43").real, false)

  const ultima = await pedir("GET", "/live")
  assert.deepEqual(ultima.corpo.pessoas.map((p) => p.login).sort(), reais)
  assert.equal(ultima.corpo.numeros.pessoas, 4)
  assert.equal(ultima.corpo.numeros.minutos, 8)
  const dia = await pedir("GET", "/live", { query: { dia: "2026-12-01" } })
  assert.deepEqual(dia.corpo.pessoas.map((p) => p.login).sort(), reais)
  // The peak in the chat was 6; the fans' peak, kept from today, counted ana and dani then (caio and bia had no sign yet).
  assert.equal(item("#live/2026-12-01").pico, 6)
  assert.equal(item("#live/2026-12-01").picoTorcida, 2)
  assert.equal(dia.corpo.numeros.pico, 2)
  assert.deepEqual((await pedir("GET", "/lives")).corpo.lives.map((l) => [l.pessoas, l.minutos]), [[4, 8]])
  // A live from before the fans' peak: at most how many of them there were.
  delete tabela.itens.get("#live/2026-12-01").picoTorcida
  assert.equal((await pedir("GET", "/live", { query: { dia: "2026-12-01" } })).corpo.numeros.pico, 4)

  // The Christmas subs' draw: only people.
  assert.deepEqual((await pedir("GET", "/presentes")).corpo.pessoas.map((p) => p.login).sort(), reais)
})
