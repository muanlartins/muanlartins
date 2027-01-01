// node --test infra/sigma/jogos.test.mjs: the live's games kept for good (jogos.mjs), through index.mjs's own routes over
// DynamoDB in memory (local/dynamo.mjs).
import assert from "node:assert/strict"
import { register } from "node:module"
import { beforeEach, test } from "node:test"
import { lerFoto, limpar } from "./jogos.mjs"
import { planoDeRenomear } from "./renomear.mjs"

register("./local/ganchos.mjs", import.meta.url)
Object.assign(process.env, { TABLE: "sigma", CHAVE: "chave", BUCKET: "balde" })
globalThis.fetch = async () => new Response("", { status: 404 })
const { tabela } = await import("./local/dynamo.mjs")
const { handler } = await import("./index.mjs")
const pedir = async (metodo, caminho, corpo, chave = "chave") => {
  const r = await handler({ requestContext: { http: { method: metodo } }, rawPath: caminho, headers: { "x-chave": chave }, body: corpo && JSON.stringify(corpo) })
  return { status: r.statusCode, corpo: JSON.parse(r.body) }
}
const jogo = (id = "jogo-um", mais = {}) => ({ id, jogo: "bomba", gente: [{ login: "bia", lugar: 2, palavras: 3 }, { login: "ana", lugar: 1, palavras: 5, maior: "abacaxi" }], ...mais })
const WEBP = Buffer.concat([Buffer.from("RIFF0000WEBP"), Buffer.alloc(40, 1)]).toString("base64")
beforeEach(() => (tabela.itens.clear(), (globalThis.__s3 = [])))

test("a record: people by place, names without Twitch told apart, nothing it doesn't know", () => {
  const r = limpar(jogo("jogo-um", { lixo: 1, gente: [{ login: "zé da silva (anon)", lugar: 2, palavras: -1, x: 1 }, { login: "ana", lugar: 1 }, { login: "ana", lugar: 3 }, { login: "NÃO!" }, null] }))
  assert.deepEqual(r, { id: "jogo-um", jogo: "bomba", gente: [{ login: "ana", lugar: 1 }, { nome: "zé da silva", lugar: 2 }] })
  for (const ruim of [null, {}, jogo("x"), jogo("jogo-um", { jogo: "outro" }), jogo("jogo-um", { gente: [{ login: "ana", lugar: 1 }] })]) assert.equal(limpar(ruim), null)
})

test("kept once however many times it's sent, and public without the key", async () => {
  assert.equal((await pedir("POST", "/jogo", { jogo: jogo() }, "errada")).status, 401)
  assert.equal((await pedir("POST", "/jogo", { jogo: {} })).status, 400)
  await pedir("POST", "/jogo", { jogo: jogo() })
  const { em } = tabela.itens.get("#jogo/jogo-um")
  await new Promise((ok) => setTimeout(ok, 5))
  await pedir("POST", "/jogo", { jogo: jogo("jogo-um", { gente: [{ login: "ana", lugar: 1 }, { login: "caio", lugar: 2 }] }) })
  await pedir("POST", "/jogo", { jogo: jogo("jogo-dois") })
  const { corpo } = await pedir("GET", "/jogos", null, "")
  assert.deepEqual(corpo.jogos.map((j) => j.id), ["jogo-dois", "jogo-um"])
  assert.equal(corpo.jogos[1].em, em)
  assert.deepEqual(corpo.jogos[1].gente.map((p) => p.login), ["ana", "caio"])
  assert.equal(corpo.jogos[1].foto, null)
})

test("the picture goes to the bucket and the record points to it", async () => {
  assert.equal((await pedir("POST", "/jogo/foto", { id: "jogo-um", foto: WEBP })).status, 404)
  await pedir("POST", "/jogo", { jogo: jogo() })
  assert.equal((await pedir("POST", "/jogo/foto", { id: "jogo-um", foto: Buffer.from("<svg onload=x>").toString("base64") })).status, 400)
  const { corpo } = await pedir("POST", "/jogo/foto", { id: "jogo-um", foto: WEBP })
  assert.match(corpo.foto, /^\/fotos-jogos\/jogo-um-[0-9a-f]{8}\.webp$/)
  assert.equal(globalThis.__s3[0].Key, `pt${corpo.foto}`)
  assert.equal((await pedir("GET", "/jogos")).corpo.jogos[0].foto, corpo.foto)
  assert.equal(lerFoto("../../x", WEBP), null)
})

test("taken out of the record and back, its picture with it", async () => {
  await pedir("POST", "/jogo", { jogo: jogo() })
  await pedir("POST", "/jogo/apagar", { id: "jogo-um" })
  assert.deepEqual((await pedir("GET", "/jogos")).corpo.jogos, [])
  await pedir("POST", "/jogo", { jogo: jogo() })
  assert.deepEqual((await pedir("GET", "/jogos")).corpo.jogos, [], "sent again, it stays out")
  await pedir("POST", "/jogo/apagar", { id: "jogo-um", apagado: false })
  assert.equal((await pedir("GET", "/jogos")).corpo.jogos.length, 1)
})

test("a login that changes takes its games along", async () => {
  await pedir("POST", "/jogo", { jogo: jogo() })
  const { outros } = planoDeRenomear([...tabela.itens.values()], "ana", "ana_nova", "1")
  assert.equal(Object.values(outros[0].ExpressionAttributeValues)[0].gente[0].login, "ana_nova")
})
