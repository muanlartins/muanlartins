// node --test infra/sala/index.test.mjs: the room's Lambda, over AWS's clients made up here (the table's conditions, the
// sockets, a connection that's gone) and a Twitch that knows two tokens.

import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { test } from "node:test"

const FALSO = `
  export const estado = (globalThis.__aws ??= { itens: new Map(), caixas: new Map(), mortas: new Set() })
  const erro = (name) => Object.assign(new Error(name), { name })
  const chave = (k) => k.pk + "|" + k.sk
  class C { constructor(input) { this.input = input } }
  export class GetCommand extends C {} ; export class PutCommand extends C {} ; export class DeleteCommand extends C {} ; export class QueryCommand extends C {} ; export class PostToConnectionCommand extends C {}
  export class DynamoDBClient {}
  export const DynamoDBDocumentClient = { from: () => ({ async send(c) {
    const i = c.input
    if (c instanceof GetCommand) return { Item: structuredClone(estado.itens.get(chave(i.Key))) }
    if (c instanceof DeleteCommand) return void estado.itens.delete(chave(i.Key))
    if (c instanceof QueryCommand) return { Items: [...estado.itens.values()].filter((x) => x.pk === i.ExpressionAttributeValues[":p"] && x.sk.startsWith(i.ExpressionAttributeValues[":c"])) }
    const antes = estado.itens.get(chave(i.Item))
    if (i.ConditionExpression && antes && antes.versao !== i.ExpressionAttributeValues[":v"]) throw erro("ConditionalCheckFailedException")
    estado.itens.set(chave(i.Item), structuredClone(i.Item))
  } }) }
  export class ApiGatewayManagementApiClient { async send({ input }) {
    if (estado.mortas.has(input.ConnectionId)) throw erro("GoneException")
    estado.caixas.set(input.ConnectionId, [...(estado.caixas.get(input.ConnectionId) ?? []), JSON.parse(input.Data)])
  } }
`
registerHooks({
  resolve: (nome, ctx, seguir) => (nome.startsWith("@aws-sdk/") ? { url: `data:text/javascript,${encodeURIComponent(FALSO)}`, shortCircuit: true } : seguir(nome, ctx)),
})
Object.assign(process.env, { TABLE: "t", CHAVE: "k", TWITCH_CLIENT_ID: "app" })
globalThis.fetch = async (_, { headers }) => {
  const login = /^OAuth tk-(\w+)$/.exec(headers.Authorization)?.[1]
  return login ? { ok: true, json: async () => ({ client_id: "app", login, user_id: login }) } : { ok: false }
}
const { handler } = await import("./index.mjs")
const { caixas, itens, mortas } = globalThis.__aws
const evento = (routeKey, connectionId, body) => handler({ body: body && JSON.stringify(body), requestContext: { routeKey, connectionId, domainName: "x", stage: "live" } })
const ultimo = (id) => caixas.get(id).at(-1)

test("a round through the Lambda", async () => {
  assert.deepEqual(await evento("$connect", "tv"), { statusCode: 200 })
  await evento("$default", "tv", { t: "palco", chave: "k" })
  for (const l of ["ana", "bia"]) await evento("$default", l, { t: "entrar", token: `tk-${l}` })
  await evento("$default", "tv", { t: "acao", acao: "abrir", id: "g", jogo: "jokenpo", lutadores: ["ana", "bia"] })
  await evento("$default", "tv", { t: "acao", acao: "comecar", jogo: "g", rodada: 0 })
  // both at the very same time: neither answer may be lost
  await Promise.all([["ana", "pedra"], ["bia", "papel"]].map(([l, valor]) => evento("$default", l, { t: "resposta", jogo: "g", rodada: 1, valor })))
  assert.deepEqual(ultimo("tv").jogo.resultado, { vencedor: 1, escolhas: ["pedra", "papel"], sorteadas: [false, false] })
})

test("a bad token, a bad key and a broken message are refused; a gone phone leaves the table", async () => {
  await evento("$default", "x", { t: "entrar", token: "nada" })
  assert.equal(ultimo("x").codigo, "token")
  await evento("$default", "x", { t: "palco", chave: "z" })
  assert.equal(ultimo("x").codigo, "chave")
  await handler({ body: "{", requestContext: { routeKey: "$default", connectionId: "x", domainName: "x", stage: "live" } })
  assert.equal(ultimo("x").codigo, "fora")
  mortas.add("bia")
  await evento("$default", "tv", { t: "acao", acao: "encerrar" })
  assert.ok(!itens.has("sala|con#bia"))
  await evento("$disconnect", "ana")
  assert.ok(!itens.has("sala|con#ana"))
})

test("the owner's quiz sets are kept and erased", async () => {
  await evento("$default", "dono", { t: "entrar", token: "tk-muanlartins" })
  await evento("$default", "dono", { t: "salvar", conjunto: { id: "q", titulo: "Q", perguntas: [{ tipo: "vf", texto: "?", certa: 1 }] } })
  assert.equal(itens.get("sala|quiz#q").conjunto.perguntas[0].certa, 1)
  assert.equal(ultimo("dono").salvo, "q")
  await evento("$default", "dono", { t: "apagar", id: "q" })
  assert.deepEqual(ultimo("dono").lista, [])
})

test("a vote for the next game is kept with its connection", async () => {
  for (const l of ["caio", "duda"]) await evento("$default", l, { t: "entrar", token: `tk-${l}` })
  const lobby = (id) => caixas.get(id).findLast((m) => m.t === "lobby")
  const { vez } = lobby("caio")
  await evento("$default", "caio", { t: "voto", jogo: "bomba", vez })
  await evento("$default", "duda", { t: "voto", jogo: "bomba", vez })
  assert.deepEqual(lobby("tv").votos, { caio: "bomba", duda: "bomba" })
  await evento("$default", "tv", { t: "votacao", faz: "fechar" })
  assert.ok(itens.get("sala|lobby").lobby.fecha)
})
