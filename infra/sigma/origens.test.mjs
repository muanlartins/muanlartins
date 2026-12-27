// node --test infra/sigma/origens.test.mjs: where a viewer's Σ came from: sigma.js's `origens`, the chat bot's !origem and
// what index.mjs keeps for them, over DynamoDB in memory (local/dynamo.mjs). CI's zip leaves this file out.

import assert from "node:assert/strict"
import { register } from "node:module"
import { beforeEach, test } from "node:test"
import { vitoriasPorLogin } from "./disputas.mjs"
import { juntarPessoa } from "./renomear.mjs"
import { Sigma, textoOrigem } from "./texto.mjs"

register("./local/ganchos.mjs", import.meta.url)
process.env.TABLE = "sigma"
process.env.CHAVE = "chave"
globalThis.fetch = async () => new Response("", { status: 404 })
const { tabela } = await import("./local/dynamo.mjs")
const { handler } = await import("./index.mjs")
const INICIO = Date.UTC(2026, 11, 28, 17, 30)
let agora = INICIO
Date.now = () => agora

const pedir = async (metodo, caminho, { corpo, query } = {}) => {
  const r = await handler({ requestContext: { http: { method: metodo } }, rawPath: caminho, headers: { "x-chave": "chave" }, body: corpo && JSON.stringify(corpo), queryStringParameters: query })
  assert.equal(r.statusCode, 200, r.body)
  return r.headers["content-type"]?.startsWith("text/plain") ? r.body : JSON.parse(r.body)
}
const dock = (corpo) => pedir("POST", "/pareamento", { corpo })
const item = (l) => tabela.itens.get(l)
// Plain objects: sigma.js runs in a context of its own, whose arrays aren't this one's.
const partes = (...a) => Object.fromEntries(Array.from(Sigma.origens(...a), (p) => [p.id, p.sigma]))
const soma = (o) => Object.values(o).reduce((a, b) => a + b, 0)

beforeEach(() => {
  tabela.itens.clear()
  agora = INICIO
})

test("the parts add up to the total; in public what's left is one part", () => {
  const s = { sigma: 5333, minutos: 3665, lives: 32, vitorias: 20, bolao: 0 }
  assert.deepEqual(partes(s), { minutos: 3665, lives: 320, resto: 1328, vitorias: 20 })
  assert.deepEqual(partes(s, { pix: 100 }), { minutos: 3665, lives: 320, resto: 1228, vitorias: 20, pix: 100 })
  assert.equal(partes({ ...s, doado: 5000 }).pix, 500)
})

test("on one's own the runs go up to what that many lives can give, and the rest is apart", () => {
  const p = partes({ sigma: 5333, minutos: 3665, lives: 32, vitorias: 20, bolao: 0, doado: 0 })
  assert.deepEqual(p, { minutos: 3665, lives: 320, seguidas: 1325, vitorias: 20, outros: 3 })
  assert.equal(soma(p), 5333)
})

test("no Σ, or numbers that don't add up: no parts; a Pix never takes more than what's left", () => {
  assert.deepEqual(partes({}), {})
  assert.deepEqual(partes({ sigma: 10, minutos: 30, lives: 1 }), {})
  assert.deepEqual(partes({ sigma: 50, doado: 509 }), { pix: 50 })
  assert.deepEqual(partes({ sigma: 53, doado: 569 }), { pix: 53 })
})

test("a run of lives through POST /presenca gives exactly what the parts say", async () => {
  for (let d = 0; d < 13; d++) {
    agora = INICIO + d * 86400000
    await pedir("POST", "/presenca", { corpo: { logins: ["ana"] } })
  }
  const { stats } = await pedir("GET", "/pessoa", { query: { login: "ana" } })
  assert.equal("doado" in stats, false)
  assert.deepEqual(partes({ ...stats, doado: 0 }), { minutos: 13, lives: 130, seguidas: 375 })
})

test("a win and a prize are kept by where they came from, and taken back too", async () => {
  for (const login of ["ana", "bia", "caio", "duda"]) await dock({ acao: "adicionar", login })
  const e = await dock({ acao: "sortear", formato: { tam: 2, times: 2, tipo: "partida" } })
  const p = e.sorteio.partidas[0]
  const [l] = e.sorteio.times[p.a].logins
  await dock({ acao: "vencer", partida: p.id, lado: "a" })
  assert.deepEqual([item(l).sigma, item(l).deVitorias], [5, 5])
  await dock({ acao: "voltar" })
  assert.deepEqual([item(l).sigma, item(l).deVitorias], [0, 0])
  await pedir("POST", "/premio", { corpo: { login: l, sigma: 10, motivo: "bolão" } })
  assert.deepEqual([item(l).sigma, item(l).deVitorias, item(l).deBolao], [10, 0, 10])
})

const disputa = (id, extra = {}) => ({ id, times: [{ logins: ["ana", "bia"] }, { logins: ["caio", "muanlartins"] }], partidas: [{ vencedor: 0 }, { vencedor: null }], ...extra })

test("the wins of the draws kept, without the ones taken back", () => {
  assert.deepEqual(vitoriasPorLogin([disputa("x"), disputa("y", { refeito: true }), undefined]), { ana: 1, bia: 1 })
})

test("a live's first minute counts the earlier wins once, and never changes anyone's Σ", async () => {
  tabela.itens.set("ana", { login: "ana", sigma: 100, minutos: 60, lives: 3 })
  tabela.itens.set("#disputas", { login: "#disputas", ids: new Set(["x", "y"]) })
  tabela.itens.set("#disputa/x", { login: "#disputa/x", disputa: disputa("x") })
  tabela.itens.set("#disputa/y", { login: "#disputa/y", disputa: disputa("y", { partidas: [{ vencedor: 1 }, { vencedor: 0 }] }) })
  for (let d = 0; d < 2; d++) {
    agora = INICIO + d * 86400000
    await pedir("POST", "/presenca", { corpo: { logins: ["zeca"] } })
    assert.deepEqual([item("ana").sigma, item("ana").deVitorias], [100, 10])
  }
  // Nobody comes into the table for having played.
  assert.equal(item("bia"), undefined)
  assert.equal(item("muanlartins"), undefined)
})

test("a changed login keeps both logins' origins", () => {
  const j = juntarPessoa({ login: "velho", sigma: 20, deVitorias: 5, deBolao: 10 }, { login: "novo", sigma: 5, deVitorias: 5 }, "novo")
  assert.deepEqual([j.deVitorias, j.deBolao], [10, 10])
  assert.equal("deBolao" in juntarPessoa({ login: "velho", sigma: 1 }, null, "novo"), false)
})

test("!origem: the parts in a line that fits StreamElements' 400 bytes", async () => {
  tabela.itens.set("rafa", { login: "rafa", sigma: 150, minutos: 100, lives: 2, deVitorias: 5, doado: 1000 })
  assert.equal(await pedir("GET", "/origem.txt", { query: { login: "rafa", nome: "Rafa" } }), "Rafa: 150 Σ = 100 de minutos no chat + 20 de lives assistidas + 25 de lives seguidas e outros + 5 de vitórias nas partidas · muanlartins.com.br/torcedor/rafa")
  assert.match(await pedir("GET", "/origem.txt", { query: { login: "novo" } }), /^novo ainda não tem Σ/)
  assert.match(await pedir("GET", "/origem.txt", { query: {} }), /!origem/)
  const n = "a".repeat(25)
  assert.ok(Buffer.byteLength(textoOrigem(n, n, { sigma: 999999, minutos: 700000, lives: 9999, vitorias: 9999, bolao: 9999 })) < 400)
})
