// The live games' room on AWS: a WebSocket API (infra/sala.yml, SalaApi) whose three routes land here. The rules are
// motor.mjs, who hears what is sala.mjs; this is only the table and the sockets. CI deploys it like the other APIs.
//
// The table: pk "sala"; sk "jogo" (the one game, with `versao`, so two answers at once never overwrite each other) and
// "quiz#<id>" (a set of questions, quiz.mjs) and
// "traco#<game>#<round>#<n>" (a drawing's strokes, a batch each) and
// "anon#<device>" (someone without Twitch: nome, login, tirado) and
// "lobby" (the vote for the next game, lobby.mjs) and
// "con#<connection id>" (papel, login, quer, voto), which expire by themselves (`expira`) if a goodbye is ever lost.
//
// The viewer's Twitch token comes in the first message, never in the address, so no log keeps it.

import { ApiGatewayManagementApiClient, PostToConnectionCommand } from "@aws-sdk/client-apigatewaymanagementapi"
import { DynamoDBClient } from "@aws-sdk/client-dynamodb"
import { DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb"
import { igual } from "./comum/http.mjs"
import { usuario } from "./comum/twitch.mjs"
import { criarSala } from "./sala.mjs"

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } })
const T = process.env.TABLE
const SALA = "sala"
// API Gateway closes a socket after 2 h at most.
const EXPIRA = 3 * 3600
const DIA = 24 * 3600
const segundos = () => Math.floor(Date.now() / 1000)

async function todos(comeco) {
  const itens = []
  let ExclusiveStartKey
  do {
    const r = await db.send(
      new QueryCommand({ TableName: T, KeyConditionExpression: "pk = :p AND begins_with(sk, :c)", ExpressionAttributeValues: { ":p": SALA, ":c": comeco }, ConsistentRead: true, ExclusiveStartKey }),
    )
    itens.push(...(r.Items || []))
    ExclusiveStartKey = r.LastEvaluatedKey
  } while (ExclusiveStartKey)
  return itens
}

const loja = {
  async ler() {
    const { Item } = await db.send(new GetCommand({ TableName: T, Key: { pk: SALA, sk: "jogo" }, ConsistentRead: true }))
    return { jogo: Item?.jogo ?? null, versao: Item?.versao ?? 0 }
  },
  async gravar(jogo, lida) {
    try {
      await db.send(
        new PutCommand({
          TableName: T,
          Item: { pk: SALA, sk: "jogo", jogo, versao: lida + 1 },
          ConditionExpression: "attribute_not_exists(versao) OR versao = :v",
          ExpressionAttributeValues: { ":v": lida },
        }),
      )
      return true
    } catch (e) {
      if (e.name === "ConditionalCheckFailedException") return false
      throw e
    }
  },
  async lerLobby() {
    const { Item } = await db.send(new GetCommand({ TableName: T, Key: { pk: SALA, sk: "lobby" }, ConsistentRead: true }))
    return Item?.lobby ?? null
  },
  gravarLobby: (lobby) => db.send(new PutCommand({ TableName: T, Item: { pk: SALA, sk: "lobby", lobby } })),
  conexoes: async () => (await todos("con#")).map(({ sk, papel, login, aparelho, nome, celular, quer, assiste, voto }) => ({ id: sk.slice(4), papel, login, aparelho, nome, celular, quer, assiste, voto })),
  // (the table takes its time to drop what expired)
  anonimos: async () => (await todos("anon#")).filter((i) => i.expira > segundos()).map((i) => i.anonimo),
  // a name alone lasts the day; one linked to a login, two months
  salvarAnonimo: (a) => db.send(new PutCommand({ TableName: T, Item: { pk: SALA, sk: `anon#${a.aparelho}`, anonimo: a, expira: segundos() + (a.login !== a.proprio && !a.tirado ? 60 : 1) * DIA } })),
  // a drawing's batches, one item each: only the artist writes them, so they never wait for the game's own item
  tracos: async (jogo, rodada) => (await todos(`traco#${jogo}#${rodada}#`)).map((i) => i.lote),
  salvarTraco: (jogo, rodada, lote) => db.send(new PutCommand({ TableName: T, Item: { pk: SALA, sk: `traco#${jogo}#${rodada}#${String(lote.i).padStart(5, "0")}`, lote, expira: segundos() + EXPIRA } })),
  conjuntos: async () => (await todos("quiz#")).map((i) => i.conjunto),
  salvarConjunto: (conjunto) => db.send(new PutCommand({ TableName: T, Item: { pk: SALA, sk: `quiz#${conjunto.id}`, conjunto } })),
  apagarConjunto: (id) => db.send(new DeleteCommand({ TableName: T, Key: { pk: SALA, sk: `quiz#${id}` } })),
  conectar: ({ id, papel, login, aparelho, nome, celular, quer, assiste, voto }) => db.send(new PutCommand({ TableName: T, Item: { pk: SALA, sk: `con#${id}`, papel, login, aparelho, nome, celular, quer, assiste, voto, expira: segundos() + EXPIRA } })),
  desconectar: (id) => db.send(new DeleteCommand({ TableName: T, Key: { pk: SALA, sk: `con#${id}` } })),
}

let api = null
async function enviar(ConnectionId, mensagem) {
  try {
    await api.send(new PostToConnectionCommand({ ConnectionId, Data: JSON.stringify(mensagem) }))
    return true
  } catch (e) {
    if (e.name === "GoneException") return false
    // one phone's bad connection never stops the others' news
    console.warn("enviar", e.name)
    return true
  }
}

const sala = criarSala({
  loja,
  enviar,
  usuario: (token) => usuario({ authorization: `Bearer ${token}` }),
  chave: (texto) => igual(texto, process.env.CHAVE),
})

export const handler = async (event) => {
  const { routeKey, connectionId, domainName, stage } = event.requestContext
  api ??= new ApiGatewayManagementApiClient({ endpoint: `https://${domainName}/${stage}` })
  if (routeKey === "$disconnect") await sala.sair(connectionId)
  else if (routeKey !== "$connect") {
    let m = null
    try {
      m = JSON.parse(event.body || "")
    } catch {}
    await sala.receber(connectionId, m)
  }
  return { statusCode: 200 }
}
