// The profile API: each viewer's things on the site, under their Twitch login. The routes and the table's fields are in
// rotas.mjs; this file only gives them DynamoDB. Deployed by CI (.github/workflows/deploy.yml) into the function
// infra/site.yml creates; the code there is the first version, kept only as what answered before CI's deploy.

import { DynamoDBClient } from "@aws-sdk/client-dynamodb"
import { BatchGetCommand, DynamoDBDocumentClient, GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb"
import { readFileSync } from "node:fs"
import { cliente } from "./comum/discord.mjs"
import { usuario } from "./comum/twitch.mjs"
import { automacoes, chatDe, sigmasDe } from "./discord.mjs"
import { rotas } from "./rotas.mjs"

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } })
const T = process.env.TABLE

const banco = {
  async ler(login) {
    return (await db.send(new GetCommand({ TableName: T, Key: { login } }))).Item ?? null
  },
  async varios(logins) {
    const r = await db.send(new BatchGetCommand({ RequestItems: { [T]: { Keys: logins.map((login) => ({ login })) } } }))
    return r.Responses?.[T] || []
  },
  // Each field on its own, so saving the fan never erases the loadout and the other way round.
  async definir(login, campos) {
    const nomes = Object.keys(campos)
    await db.send(
      new UpdateCommand({
        TableName: T,
        Key: { login },
        UpdateExpression: "SET " + nomes.map((_, n) => `#c${n} = :v${n}`).join(", "),
        ExpressionAttributeNames: Object.fromEntries(nomes.map((nome, n) => [`#c${n}`, nome])),
        ExpressionAttributeValues: Object.fromEntries(nomes.map((nome, n) => [`:v${n}`, campos[nome]])),
      }),
    )
  },
  // A grant/undo changes the look and its undo record together. A concurrent save wins over a stale read.
  async gravarPresente(login, antes, aparencia, presente) {
    const valores = {}, condicoes = [], definir = [], remover = []
    for (const [campo, novo] of Object.entries({ aparencia, presente })) {
      if (Object.hasOwn(antes, campo)) {
        valores[":antes_" + campo] = antes[campo]
        condicoes.push("#" + campo + " = :antes_" + campo)
      } else condicoes.push("attribute_not_exists(#" + campo + ")")
      if (novo === null) remover.push("#" + campo)
      else { definir.push("#" + campo + " = :" + campo); valores[":" + campo] = novo }
    }
    try {
      await db.send(new UpdateCommand({
        TableName: T, Key: { login }, ConditionExpression: condicoes.join(" AND "),
        UpdateExpression: [definir.length && "SET " + definir.join(", "), remover.length && "REMOVE " + remover.join(", ")].filter(Boolean).join(" "),
        ExpressionAttributeNames: { "#aparencia": "aparencia", "#presente": "presente" },
        ExpressionAttributeValues: valores,
      }))
      return true
    } catch (erro) {
      if (erro.name === "ConditionalCheckFailedException") return false
      throw erro
    }
  },
  async remover(login, nomes) {
    await db.send(
      new UpdateCommand({
        TableName: T,
        Key: { login },
        ConditionExpression: "attribute_exists(login)",
        UpdateExpression: "REMOVE " + nomes.map((_, n) => `#c${n}`).join(", "),
        ExpressionAttributeNames: Object.fromEntries(nomes.map((nome, n) => [`#c${n}`, nome])),
      }),
    ).catch((e) => {
      if (e.name !== "ConditionalCheckFailedException") throw e
    })
  },
}

// The Discord server's automations, once there's the bot's token and the setup script has written the server's ids
// (comum/discord.json). The token is the stack's DISCORD_BOT, or else discord-bot.txt, which CI writes into the
// function's zip from the repository's secret DISCORD_BOT (so turning the bot on needs no visit to AWS's console).
const SIGMA_API = process.env.SIGMA_API || "https://p1rblei1o9.execute-api.us-east-1.amazonaws.com"
const ids = (() => {
  try {
    return JSON.parse(readFileSync(new URL("./comum/discord.json", import.meta.url), "utf8"))
  } catch {
    return null
  }
})()
const token = (() => {
  if (process.env.DISCORD_BOT) return process.env.DISCORD_BOT
  try {
    return readFileSync(new URL("./discord-bot.txt", import.meta.url), "utf8").trim()
  } catch {
    return ""
  }
})()
const discord = token && ids?.servidor ? automacoes({ pedir: cliente(token), ids, banco, sigmas: sigmasDe(SIGMA_API), chat: chatDe(SIGMA_API) }) : null

export const handler = rotas({ banco, usuario, chave: process.env.CHAVE, discord })
