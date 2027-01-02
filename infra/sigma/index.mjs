// Σ, the channel's points: one total per viewer, earned in the lives and never spent or lost (public/stream/sigma.js
// turns a total into ranks and badges). Deployed by CI (.github/workflows/deploy.yml) into the function
// infra/site.yml creates; the code there is the first version, kept only as what answers until CI's deploy.
//
// The table, keyed by login: sigma, minutos (watched), lives, sequencia (lives in a row, as of their last one),
// recorde (their longest run), ultimaLive, minutosLive (watched in ultimaLive), minuto (the last one credited), primeira (their first live; only
// viewers who arrived after 2026-11-07 have it, so whoever lacks it was there before) and doado (cents sent by
// Pix, added by infra/pix). "#canal" keeps the channel's last two lives, which is how a streak knows it wasn't broken.
//
// GET /sigmas?logins=a,b is public: each one's Σ, minutes, lives, current streak and record; not what they sent.
// GET /audiencia is public too: everyone who has watched a live, the same fields plus their first live, for the
// mural's audience (its milestones and the stand of whoever was there when one was reached).
// GET /live is public: who watched the channel's latest live (today's, while it's on), with their minutes in it, for
// the credits that roll at the end of the stream (public/stream/encerramento.html), and its numbers (`numeros`).
// GET /live?dia=2026-12-01 is any kept live's, the same way, and GET /lives every kept live's numbers, newest first.
// GET /mes?mes=2026-12 is a month's crowd: everyone in one of its lives, with how many and their minutes (lives.mjs).
// Kept since 2026-12-01 (lives.mjs): who was in each live and for how long, on their item (`assistidas`, which GET
// /pessoa sends) and in the live's own item.
// GET /eu with the viewer's Twitch token: their own, with what they sent. POST /presenca comes from the crowd
// overlay once a minute while the stream is on, with who's in the chat and the key: each gets 1 Σ a minute
// (once, however many calls), and on their first minute of a live 10 Σ plus 5 for each live in a row before
// it, up to 50. A live is a day, in Luan's time.
// GET /presentes, with the key, is who's in the chat right now (credited by POST /presenca in the last PRESENTE
// minutes) with their Σ: the Pix API draws the Christmas gift subs from them.
// GET /sigma.txt?login=a&nome=A is public, plain text: someone's Σ, rank and lives in a line of chat (texto.mjs), the
// chat bot's !sigma, which StreamElements asks with the login and display name of whoever typed it (or of who they
// named: !sigma @fulano) and shows as it comes, so every answer, even a wrong login, is a 200 with a line to say.
// GET /origem.txt, the same way, is !origem: where their Σ came from (public/stream/sigma.js, `origens`).
// Part of a total is also kept by where it came from, for that: `deVitorias` (the viewers' matches) and `deBolao` (the
// bolão and the prizes by hand), since 2026-12-27.
// The ball duel's records (duelo.mjs keeps the score): POST /duelo comes from the duel overlay with the key, once per
// fight shown while the stream is on; GET /duelos is public, the ranking and the latest fights, and GET
// /duelos?login=a someone's record and their latest fights; GET /duelo.txt?login=a&nome=A is the chat bot's !duelo,
// like !sigma.
// The marble race's records (corrida.mjs keeps the score): POST /corrida comes from the race overlay with the key, once
// per race that ends while the stream is on; GET /corridas is public, the ranking and the latest races, and GET
// /corridas?login=a someone's record.
// A viewer's page (/torcedor/<login>): POST /dedicatoria comes from the crowd overlay with the key, each goal (a win
// in Valorant) the stand dedicates to someone (dedicatorias.mjs), and GET /pessoa?login=a is public: their Σ and
// streak as /sigmas has them, their first live and the dedications.
// The viewers' matches (pareamento.mjs keeps the list, the ranks and the draw, in the item "#pareamento"): GET /jogar.txt,
// /sair.txt, /time.txt and /rank.txt (?login=&nome=&texto=) are the chat bot's !jogar, !sair, !time and !rank, like
// !sigma; GET /pareamento is public, the list, the formats it allows and the draw, for the "Sorteio" scene and the dock;
// POST /pareamento comes from the "Pareamento" dock with the key: draw, redraw, mark a match's winner (5 Σ to each of
// its viewers), name a team, end the draw, add or take someone off the list, tie an in-game nick to a login. Each change to the draw (and the chat's
// !time) is told to the profile API with the key (POST /canal/discord/pareamento), whose bot posts it in the
// Discord server's #rocket-league and keeps that message in step; its /jogar, /sair, /time and /cor come back here as
// the chat bot's routes with &de=discord.
// Who a viewer is, is their Twitch id, not their login (renomear.mjs): POST /presenca and GET /eu learn each one's id
// (`twitchId`, and "#id/<id>" for the login it has now) and, when a login comes with an id another login had, move
// everything of the old one to it, here and in the profile and Pix APIs; the old item keeps `renomeado`, which GET
// /pessoa sends. POST /renomear, with the key, does it by hand ({ de, para }).
// Every draw is also kept for good as it changes (disputas.mjs, items "#disputa/<id>" and "#disputas"): GET /disputas,
// public, sends every one that has a game or a result, newest first, for the Museu's titles and ranking and each
// viewer's page.
// The live's games (/jogar) are kept for good too, with a picture of each podium (jogos.mjs, items "#jogo/<id>" and
// "#jogos"): POST /jogo, /jogo/foto and /jogo/apagar come from the live's page with the key; GET /jogos is public.
// POST /palpite, with the key: { login, nome, texto }, the chat's !palpite on the viewers' matches (the bolão,
// pareamento.mjs's `palpitar`), sent by the stand (torcida.html), which reads the chat; { ok, texto } or { ok: false,
// erro }, a line for the screen. The bolão's prize (10 Σ to its leaders when a tournament ends) comes with the dock's
// actions, like a win's.
// POST /premio, with the key: { login, sigma (1–50), motivo }, a prize credited by hand from the stream PC (the RLCS
// co-stream's bolão, scripts/rlcs/rlcs.mjs).

import { DynamoDBClient } from "@aws-sdk/client-dynamodb"
import { BatchGetCommand, DynamoDBDocumentClient, ScanCommand, TransactWriteCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb"
import { daLive, json, LOGIN, out } from "./comum/http.mjs"
import { quem, usuario } from "./comum/twitch.mjs"
import * as Corridas from "./corrida.mjs"
import { anotarDedicatoria, dedicatoria } from "./dedicatorias.mjs"
import { anotar, cedo, deViewer, doViewer, Duelo, GERAL, luta, repetida, resumo, textoDuelo } from "./duelo.mjs"
import * as Disputas from "./disputas.mjs"
import * as Jogos from "./jogos.mjs"
import * as Pareamento from "./pareamento.mjs"
import { chaveDaLive, DIA, diasGuardados, livesDaPessoa, MES, minutoDaLive, minutoNaHistoria, numerosDaLive, quemAssistiu, torcidaDoMes } from "./lives.mjs"
import { marcar, real, SINAIS, temSinal } from "./reais.mjs"
import { chaveDoId, ID, planoDeRenomear } from "./renomear.mjs"
import { textoOrigem, textoSigma } from "./texto.mjs"

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}))
const T = process.env.TABLE
const CANAL = "#canal"
const DONO = "muanlartins" // the channel itself: in its own stand, but it neither earns Σ nor shows any
const PERFIL_API = process.env.PERFIL_API || "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
const PIX_API = process.env.PIX_API || "https://g2x6kdnhr0.execute-api.us-east-1.amazonaws.com"
// The Twitch ids asked of DecAPI in one minute's call at most (the chat's tags bring most of them for free).
const BUSCAS = 8
// The crowd overlay credits the chat once a minute: whoever got one of the last few is still there.
const PRESENTE = 2
const MINIJOGOS = "muanlartins.com.br/canal/minijogos"
// Where Σ that aren't a live's came from, kept beside the total: added in the same write as them. Minutes and lives have
// their own counts already, and a Pix's is `doado`.
const ORIGEM = { vitorias: "deVitorias", bolao: "deBolao" }
const darSigma = (login, n, origem) =>
  db.send(new UpdateCommand({ TableName: T, Key: { login }, UpdateExpression: `ADD sigma :n, ${ORIGEM[origem]} :n`, ExpressionAttributeValues: { ":n": n } }))
const lista = (l) => [...new Set(l.map((x) => String(x).toLowerCase()))].filter((x) => LOGIN.test(x)).slice(0, 100)
const diaDe = (t) => new Date(t).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" })

async function ler(logins) {
  const r = await db.send(new BatchGetCommand({ RequestItems: { [T]: { Keys: logins.map((login) => ({ login })) } } }))
  return Object.fromEntries((r.Responses?.[T] || []).map((i) => [i.login, i]))
}

// Their streak now: it holds while they were in the channel's last live, or in the one before it while today's
// is on (they may still come). Otherwise it broke.
function sequenciaAgora(i, canal, hoje) {
  if (!i.ultimaLive || !i.sequencia) return 0
  if (i.ultimaLive === canal.ultima) return i.sequencia
  if (canal.ultima === hoje && i.ultimaLive === canal.anterior) return i.sequencia
  return 0
}

async function todos() {
  const itens = []
  let ExclusiveStartKey
  do {
    const r = await db.send(new ScanCommand({ TableName: T, ExclusiveStartKey }))
    itens.push(...(r.Items || []))
    ExclusiveStartKey = r.LastEvaluatedKey
  } while (ExclusiveStartKey)
  return itens.filter((i) => i.login !== CANAL && i.login !== DONO && i.lives)
}
// Everyone who has watched and shows a sign of a person (reais.mjs): the public lists'.
const torcida = async () => (await todos()).filter(real)

// The audience. With the key, everyone who watched, each with their signs (for scripts/torcedores_reais.py).
async function audiencia(canal, hoje, tudo = false) {
  const pessoas = (tudo ? await todos() : await torcida()).map((i) => ({
    login: i.login,
    ...publico(i, canal, hoje),
    ...(i.primeira ? { primeira: i.primeira } : {}),
    ...(tudo ? { sinais: SINAIS.filter((s) => temSinal(i, s)), real: real(i) } : {}),
  }))
  return pessoas.sort((a, b) => b.minutos - a.minutos || b.lives - a.lives || (a.login < b.login ? -1 : 1))
}

// Who was in the channel's latest live, most minutes in it first, from the fans' items (`reais`). minutosLive started
// on 2026-11-10: whoever watched that day before it was deployed counts from then.
function live(canal, hoje, reais) {
  const dia = canal.ultima ?? null
  const pessoas = reais
    .filter((i) => dia && i.ultimaLive === dia)
    .map((i) => ({ login: i.login, ...publico(i, canal, hoje), minutosLive: i.minutosLive ?? 0, ...(i.primeira ? { primeira: i.primeira } : {}) }))
  return { dia, pessoas: pessoas.sort((a, b) => b.minutosLive - a.minutosLive || b.sigma - a.sigma || (a.login < b.login ? -1 : 1)) }
}

const publico = (i, canal, hoje) => ({
  sigma: i.sigma ?? 0,
  minutos: i.minutos ?? 0,
  lives: i.lives ?? 0,
  sequencia: sequenciaAgora(i, canal, hoje),
  recorde: Math.max(i.recorde ?? 0, i.sequencia ?? 0),
  // Where part of them came from, for sigma.js's `origens`; never a Pix (GET /eu's `doado`, theirs alone).
  vitorias: i.deVitorias ?? 0,
  bolao: i.deBolao ?? 0,
})

// Who is calling, with their Twitch token issued to this site's app.
async function presenca(event) {
  if (!daLive(event)) return out(401, {})
  let corpo = event.body || "{}"
  if (event.isBase64Encoded) corpo = Buffer.from(corpo, "base64").toString()
  let logins, falaram, idsDoChat
  try {
    const c = JSON.parse(corpo)
    // Each speaker's Twitch user id, from the chat's tags (renomear.mjs).
    idsDoChat = Object.fromEntries(Object.entries(c.ids && typeof c.ids === "object" ? c.ids : {}).filter(([l, id]) => LOGIN.test(l) && ID.test(String(id))).map(([l, id]) => [l, String(id)]))
    logins = lista(c.logins || []).filter((l) => l !== DONO)
    // Who spoke in the chat lately: a sign of a person (reais.mjs).
    falaram = lista(c.falaram || []).filter((l) => l !== DONO)
  } catch {
    return out(400, {})
  }
  const minuto = Math.floor(Date.now() / 60000)
  const hoje = diaDe(Date.now())
  const canal = (await ler([CANAL]))[CANAL] || {}
  if (canal.ultima !== hoje) {
    await db.send(
      new UpdateCommand({ TableName: T, Key: { login: CANAL }, UpdateExpression: "SET ultima = :h, anterior = :a", ExpressionAttributeValues: { ":h": hoje, ":a": canal.ultima ?? null } }),
    )
  }
  const anterior = canal.ultima !== hoje ? canal.ultima : canal.anterior
  let itens = logins.length || falaram.length ? await lerTodos([...new Set([...logins, ...falaram])]) : {}
  // Who each one is (their Twitch id), for whoever's item doesn't say yet: a login changed moves everything first.
  let ids = {}
  try {
    const r = await identificar(logins, itens, idsDoChat)
    ids = r.ids
    if (r.mudou) itens = await lerTodos([...new Set([...logins, ...falaram])])
  } catch (e) {
    console.error("identificar", e.name, e.message)
  }
  const creditados = []
  await Promise.all(
    logins.map(async (login) => {
      const i = itens[login] || {}
      const nova = i.ultimaLive !== hoje
      const sequencia = !nova ? i.sequencia || 1 : anterior && i.ultimaLive === anterior ? (i.sequencia || 0) + 1 : 1
      const ganho = 1 + (nova ? 10 + 5 * Math.min(sequencia - 1, 10) : 0)
      const minutoDeles = {
        TableName: T,
        Key: { login },
        ConditionExpression: "attribute_not_exists(minuto) OR minuto < :m",
        // minutosLive starts over on their first minute of a live.
        UpdateExpression: `SET minuto = :m, ultimaLive = :h, sequencia = :s, recorde = :r${ids[login] ? ", twitchId = :tid" : ""}${nova ? ", minutosLive = :um" : ""}${itens[login]?.lives ? "" : ", primeira = if_not_exists(primeira, :h)"} ADD sigma :g, minutos :um, lives :l${nova ? "" : ", minutosLive :um"}`,
        ExpressionAttributeValues: {
          ":m": minuto,
          ":h": hoje,
          ":s": sequencia,
          ":r": Math.max(i.recorde ?? 0, i.sequencia ?? 0, sequencia),
          ":g": ganho,
          ":um": 1,
          ":l": nova ? 1 : 0,
          ...(ids[login] ? { ":tid": ids[login] } : {}),
        },
      }
      // The same minute in their history of lives (lives.mjs), in the same write, so it counts exactly as their Σ does.
      const h = minutoNaHistoria(hoje, !!i.assistidas && typeof i.assistidas === "object")
      const comHistoria = {
        ...minutoDeles,
        UpdateExpression: minutoDeles.UpdateExpression.replace("SET ", `SET ${h.set}, `),
        ...(Object.keys(h.nomes).length ? { ExpressionAttributeNames: h.nomes } : {}),
        ExpressionAttributeValues: { ...minutoDeles.ExpressionAttributeValues, ...h.valores },
      }
      try {
        try {
          await db.send(new UpdateCommand(comHistoria))
        } catch (e) {
          // Their history must never cost them the minute: anything but "already credited" goes again without it.
          if (e.name === "ConditionalCheckFailedException") throw e
          console.error("assistidas", login, e.name, e.message)
          await db.send(new UpdateCommand(minutoDeles))
        }
        creditados.push(login)
      } catch (e) {
        if (e.name !== "ConditionalCheckFailedException") throw e
      }
    }),
  )
  // Whoever spoke gets their sign once, now that this minute made sure they have an item; trouble here is only logged.
  const falou = new Set(falaram)
  await Promise.all(
    falaram
      .filter((l) => !temSinal(itens[l], "chat"))
      .map((l) =>
        db.send(new UpdateCommand({ TableName: T, ...marcar(l, "chat") })).catch((e) => {
          if (e.name !== "ConditionalCheckFailedException") console.error("sinal", l, e.name, e.message)
        }),
      ),
  )
  // Each live's first minute counts the wins again from the draws kept: the ones from before `deVitorias` was.
  if (canal.ultima !== hoje) await contarVitorias().catch((e) => console.error("vitorias", e.name, e.message))
  const reais = logins.filter((l) => real(itens[l]) || falou.has(l)).length
  // The live's own numbers (lives.mjs), apart: whatever goes wrong there is only logged.
  try {
    for (const a of minutoDaLive(hoje, minuto, Date.now(), creditados, logins.length, reais)) {
      try {
        await db.send(new UpdateCommand({ TableName: T, ...a }))
      } catch (e) {
        if (e.name !== "ConditionalCheckFailedException") throw e
      }
    }
    if (!canal.dias?.has?.(hoje))
      await db.send(new UpdateCommand({ TableName: T, Key: { login: CANAL }, UpdateExpression: "ADD dias :d", ExpressionAttributeValues: { ":d": new Set([hoje]) } }))
  } catch (e) {
    console.error("live", hoje, e.name, e.message)
  }
  return out(200, { creditados: creditados.length })
}

/** Sets each viewer's `deVitorias` to what the draws kept for good say they won; their Σ don't change. */
async function contarVitorias() {
  const ids = [...((await ler([Disputas.INDICE]))[Disputas.INDICE]?.ids ?? [])]
  const disputas = Object.values(await lerTodos(ids.map(Disputas.chave))).map((i) => i.disputa)
  const vitorias = Object.entries(Disputas.vitoriasPorLogin(disputas)).filter(([l]) => l !== DONO)
  const itens = await lerTodos(vitorias.map(([l]) => l))
  await Promise.all(
    vitorias
      .map(([login, v]) => [login, v * Pareamento.SIGMA_VITORIA])
      .filter(([login, n]) => itens[login]?.sigma >= n && itens[login].deVitorias !== n)
      .map(([login, n]) => db.send(new UpdateCommand({ TableName: T, Key: { login }, UpdateExpression: "SET deVitorias = :n", ExpressionAttributeValues: { ":n": n } }))),
  )
}

// --- Who each viewer is: their Twitch id (renomear.mjs) ------------------------------------------------------------

const decapi = async (caminho) => {
  try {
    const r = await fetch(`https://decapi.me/twitch/${caminho}`, { headers: { "user-agent": "muanlartins" }, signal: AbortSignal.timeout(2500) })
    return r.ok ? (await r.text()).trim() : null
  } catch {
    return null
  }
}
const idPorLogin = async (login) => {
  const t = await decapi(`id/${login}`)
  return t && ID.test(t) ? t : null
}
const loginPorId = async (id) => {
  const t = (await decapi(`username/${id}?id=true`))?.toLowerCase()
  return t && LOGIN.test(t) ? t : null
}

// Every item of the table, viewers' and the rest.
async function tudo() {
  const itens = []
  let ExclusiveStartKey
  do {
    const r = await db.send(new ScanCommand({ TableName: T, ExclusiveStartKey }))
    itens.push(...(r.Items || []))
    ExclusiveStartKey = r.LastEvaluatedKey
  } while (ExclusiveStartKey)
  return itens
}

/** Tells the profile and Pix APIs that `de` is now `para` (their own items). Trouble there is only logged. */
async function avisarRenomeado(de, para) {
  for (const api of [PERFIL_API, PIX_API]) {
    try {
      const r = await fetch(`${api}/canal/renomear`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-chave": process.env.CHAVE },
        body: JSON.stringify({ de, para }),
        signal: AbortSignal.timeout(4000),
      })
      if (!r.ok) console.error("renomear", api, r.status, (await r.text()).slice(0, 200))
    } catch (e) {
      console.error("renomear", api, e.message)
    }
  }
}

/** Moves the login `de` to `para`, the same Twitch id: this table (planoDeRenomear), then the other APIs'. */
async function renomear(de, para, id) {
  let pessoa = false
  let outros = 0
  // A write refused because its item changed since the scan is planned again from a new one.
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const plano = planoDeRenomear(await tudo(), de, para, id)
    if (plano.pessoa) {
      await db.send(new TransactWriteCommand({ TransactItems: plano.pessoa.map((u) => ({ Update: { TableName: T, ...u } })) }))
      pessoa = true
    }
    let recusados = 0
    for (const u of plano.outros)
      await db
        .send(new UpdateCommand({ TableName: T, ...u }))
        .then(() => outros++)
        .catch((e) => {
          if (e.name !== "ConditionalCheckFailedException") throw e
          recusados++
        })
    if (!recusados) break
  }
  await db.send(new UpdateCommand({ TableName: T, Key: { login: chaveDoId(id) }, UpdateExpression: "SET de = :l, em = :em", ExpressionAttributeValues: { ":l": para, ":em": new Date().toISOString() } }))
  await avisarRenomeado(de, para)
  console.log("renomeado", de, "→", para, { pessoa, outros })
  return { de, para, id, pessoa, outros }
}

// A login whose note says it moved, or whose id is someone else's: Twitch gave it to a new person. The note goes; what
// stays is theirs from here on.
const limparNota = (login) =>
  db
    .send(new UpdateCommand({ TableName: T, Key: { login }, ConditionExpression: "attribute_exists(renomeado)", UpdateExpression: "REMOVE renomeado, renomeadoEm, twitchId" }))
    .catch((e) => {
      if (e.name !== "ConditionalCheckFailedException") throw e
    })

/**
 * Learns the Twitch id of each of `logins` whose item (in `itens`) doesn't have it, from the chat's tags (`doChat`) or
 * DecAPI, and moves a viewer who changed their login before anything is credited. Returns the ids to write on the
 * items (`ids`) and whether any item changed (`mudou`, to read them again).
 */
async function identificar(logins, itens, doChat = {}) {
  const ids = {}
  let mudou = false
  const pares = []
  const buscar = []
  for (const login of logins) {
    const i = itens[login]
    const doChatId = doChat[login]
    if (i?.twitchId && !i.renomeado) {
      // The chat says this login is someone else now: its owner changed their login and a new person took it. The
      // owner's things go to whatever their id is called now.
      if (doChatId && doChatId !== i.twitchId) {
        const atual = await loginPorId(i.twitchId)
        if (atual && atual !== login) await renomear(login, atual, i.twitchId)
        await limparNota(login)
        pares.push([login, doChatId])
        mudou = true
      }
      continue
    }
    if (doChatId) pares.push([login, doChatId])
    else if (buscar.length < BUSCAS) buscar.push(login)
  }
  for (const [login, id] of await Promise.all(buscar.map(async (l) => [l, await idPorLogin(l)]))) if (id) pares.push([login, id])
  if (!pares.length) return { ids, mudou }
  const donos = await lerTodos(pares.map(([, id]) => chaveDoId(id)))
  for (const [login, id] of pares) {
    if (itens[login]?.renomeado && itens[login].twitchId !== id) (await limparNota(login), (mudou = true))
    const antes = donos[chaveDoId(id)]?.de
    if (antes && antes !== login) {
      await renomear(antes, login, id)
      mudou = true
    } else if (antes !== login)
      await db.send(new UpdateCommand({ TableName: T, Key: { login: chaveDoId(id) }, UpdateExpression: "SET de = :l, em = :em", ExpressionAttributeValues: { ":l": login, ":em": new Date().toISOString() } }))
    ids[login] = id
  }
  return { ids, mudou }
}

// Items by key, a hundred at a time (BatchGet's most).
async function lerTodos(chaves) {
  const itens = {}
  for (let k = 0; k < chaves.length; k += 100) Object.assign(itens, await ler(chaves.slice(k, k + 100)))
  return itens
}

// A kept live: who was in it, most minutes first, and its numbers. Null for a day not kept.
async function liveDoDia(dia, canal, hoje) {
  const item = (await ler([chaveDaLive(dia)]))[chaveDaLive(dia)]
  if (!item) return null
  const reais = Object.values(await lerTodos([...(item.pessoas ?? [])])).filter(real)
  return { dia, pessoas: quemAssistiu(dia, reais, (i) => publico(i, canal, hoje)), numeros: numerosDaLive(dia, item, reais) }
}

// A race the overlay showed: run again here (corrida.mjs), counted in "#corridas" and on each viewer's item. Like the
// duel's, "#corridas" is written only if nobody wrote it since it was read.
async function correu(event) {
  if (!daLive(event)) return out(401, {})
  const corpo = json(event)
  if (!corpo) return out(400, {})
  if (corpo.versao !== Corridas.Corrida.VERSAO) return out(409, { versao: Corridas.Corrida.VERSAO })
  const c = Corridas.corrida(corpo)
  if (!c) return out(400, {})
  const itens = await ler([Corridas.GERAL, ...c.logins.filter((l) => l !== DONO)])
  const geral = itens[Corridas.GERAL]
  if (Corridas.repetida(geral, c)) return out(200, { repetida: true })
  if (Corridas.cedo(geral, c)) return out(429, {})
  const novo = Corridas.anotar(geral, c, DONO)
  try {
    await db.send(
      new UpdateCommand({
        TableName: T,
        Key: { login: Corridas.GERAL },
        ConditionExpression: "attribute_not_exists(#t) OR #t = :antes",
        UpdateExpression: "SET #t = :t, placar = :p, ultimas = :u",
        ExpressionAttributeNames: { "#t": "total" },
        ExpressionAttributeValues: { ":antes": geral?.total ?? 0, ":t": novo.total, ":p": novo.placar, ":u": novo.ultimas },
      }),
    )
  } catch (e) {
    if (e.name === "ConditionalCheckFailedException") return out(409, {})
    throw e
  }
  await Promise.all(
    c.logins.map((login, i) =>
      login === DONO
        ? null
        : db.send(new UpdateCommand({ TableName: T, Key: { login }, UpdateExpression: "SET corridas = :c", ExpressionAttributeValues: { ":c": Corridas.doViewer(itens[login]?.corridas, c, i) } })),
    ),
  )
  return out(200, { id: c.id, vencedor: c.logins[c.ordem[0]] })
}

// A goal the stand dedicated: kept on their item, once (each stand sends only its own game's).
async function dedicada(event) {
  if (!daLive(event)) return out(401, {})
  const d = dedicatoria(json(event))
  if (!d || d.login === DONO) return out(400, {})
  const i = (await ler([d.login]))[d.login]
  const lista = anotarDedicatoria(i?.dedicatorias, d)
  if (!lista) return out(200, { repetida: true })
  await db.send(new UpdateCommand({ TableName: T, Key: { login: d.login }, UpdateExpression: "SET dedicatorias = :d", ExpressionAttributeValues: { ":d": lista } }))
  return out(200, { guardadas: lista.length })
}

async function presentes(event) {
  if (!daLive(event)) return out(401, {})
  const desde = Math.floor(Date.now() / 60000) - PRESENTE
  const itens = []
  let ExclusiveStartKey
  do {
    const r = await db.send(new ScanCommand({ TableName: T, FilterExpression: "minuto >= :m", ExpressionAttributeValues: { ":m": desde }, ExclusiveStartKey }))
    itens.push(...(r.Items || []))
    ExclusiveStartKey = r.LastEvaluatedKey
  } while (ExclusiveStartKey)
  // Only people (reais.mjs): a sub never goes to a viewbot.
  return out(200, { pessoas: itens.filter((i) => i.login !== CANAL && i.login !== DONO && real(i)).map((i) => ({ login: i.login, sigma: i.sigma ?? 0 })) })
}

// A fight the duel overlay showed: played again here (duelo.mjs), counted in "#duelos" and on both viewers' items.
// "#duelos" is written only if nobody else wrote it since it was read; the overlay is the only writer, so a clash is
// a second copy of it, whose fight is dropped.
async function duelo(event) {
  if (!daLive(event)) return out(401, {})
  const corpo = json(event)
  if (!corpo) return out(400, {})
  if (corpo.versao !== Duelo.VERSAO) return out(409, { versao: Duelo.VERSAO })
  const l = luta(corpo)
  if (!l) return out(400, {})
  const itens = await ler([GERAL, ...l.logins])
  const geral = itens[GERAL]
  if (repetida(geral, l)) return out(200, { repetida: true })
  if (cedo(geral, l)) return out(429, {})
  const novo = anotar(geral, l)
  try {
    await db.send(
      new UpdateCommand({
        TableName: T,
        Key: { login: GERAL },
        ConditionExpression: "attribute_not_exists(#t) OR #t = :antes",
        UpdateExpression: "SET #t = :t, placar = :p, lutas = :l",
        ExpressionAttributeNames: { "#t": "total" },
        ExpressionAttributeValues: { ":antes": geral?.total ?? 0, ":t": novo.total, ":p": novo.placar, ":l": novo.lutas },
      }),
    )
  } catch (e) {
    if (e.name === "ConditionalCheckFailedException") return out(409, {})
    throw e
  }
  await Promise.all(
    l.logins.map((login, i) =>
      login === DONO
        ? null
        : db.send(new UpdateCommand({ TableName: T, Key: { login }, UpdateExpression: "SET duelos = :d", ExpressionAttributeValues: { ":d": doViewer(itens[login]?.duelos, l, i) } })),
    ),
  )
  return out(200, { id: l.id, vencedor: l.vencedor, motivo: l.motivo, segundos: l.segundos })
}

// Signs of a person (reais.mjs) for up to 100 logins: with the key (scripts/torcedores_reais.py), or with the channel's
// own Twitch token (the Efeitos dock: followers and supporters). Each is written once, only on someone who has watched.
async function sinais(event) {
  if (!daLive(event) && (await quem(event.headers || {})) !== DONO) return out(401, {})
  const corpo = json(event)
  const sinal = corpo?.sinal
  if (!SINAIS.includes(sinal) || !Array.isArray(corpo.logins)) return out(400, {})
  const logins = lista(corpo.logins).filter((l) => l !== DONO)
  if (!logins.length) return out(200, { marcados: 0 })
  const itens = await ler(logins)
  let marcados = 0
  await Promise.all(
    logins
      .filter((l) => itens[l]?.lives && !temSinal(itens[l], sinal))
      .map(async (l) => {
        try {
          await db.send(new UpdateCommand({ TableName: T, ...marcar(l, sinal) }))
          marcados++
        } catch (e) {
          if (e.name !== "ConditionalCheckFailedException") throw e
        }
      }),
  )
  return out(200, { marcados })
}

// The viewers' matches' item, for pareamento.mjs: written only on the version read; Σ added to (or taken from) logins.
const pareamento = {
  ler: async () => (await ler([Pareamento.ITEM]))[Pareamento.ITEM] ?? null,
  async gravar(estado, antes) {
    try {
      // UpdateItem, the one write the function may make (infra/site.yml), setting every field of the state.
      await db.send(
        new UpdateCommand({
          TableName: T,
          Key: { login: Pareamento.ITEM },
          ConditionExpression: antes === null ? "attribute_not_exists(versao)" : "versao = :antes",
          UpdateExpression: "SET versao = :v, dia = :d, inscritos = :i, sorteio = :s, anteriores = :a, ranks = :r, nicks = :n, historico = :h",
          ExpressionAttributeValues: {
            ":v": estado.versao,
            ":d": estado.dia,
            ":i": estado.inscritos,
            ":s": estado.sorteio,
            ":a": estado.anteriores,
            ":r": estado.ranks ?? {},
            ":n": estado.nicks ?? {},
            ":h": estado.historico ?? [],
            ...(antes === null ? {} : { ":antes": antes }),
          },
        }),
      )
      return true
    } catch (e) {
      if (e.name === "ConditionalCheckFailedException") return false
      throw e
    }
  },
  somar: (logins, n, origem) => Promise.all(logins.map((login) => darSigma(login, n, origem))),
  // A draw kept for good (disputas.mjs): its item, and its id in "#disputas". Trouble here never fails the dock.
  async arquivar(sorteio, extra) {
    try {
      const d = Disputas.registro(sorteio, extra)
      await db.send(new UpdateCommand({ TableName: T, Key: { login: Disputas.chave(d.id) }, UpdateExpression: "SET disputa = :d", ExpressionAttributeValues: { ":d": d } }))
      await db.send(new UpdateCommand({ TableName: T, Key: { login: Disputas.INDICE }, UpdateExpression: "ADD ids :i", ExpressionAttributeValues: { ":i": new Set([d.id]) } }))
    } catch (e) {
      console.error("disputa:", e.message)
    }
  },
}
const PAREAMENTO_TXT = { "/jogar.txt": "jogar", "/sair.txt": "sair", "/time.txt": "time", "/rank.txt": "rank" }

// The draw to the Discord server (pareamento.mjs's paraODiscord); trouble there never fails the dock or the chat.
async function avisarDiscord(acao, estado) {
  const corpo = Pareamento.paraODiscord(acao, estado)
  if (!corpo) return
  try {
    const r = await fetch(`${PERFIL_API}/canal/discord/pareamento`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-chave": process.env.CHAVE },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(2500),
    })
    if (!r.ok) console.error("Discord, pareamento:", r.status, (await r.text()).slice(0, 200))
  } catch (e) {
    console.error("Discord, pareamento:", e.message)
  }
}

// The live's games kept for good (jogos.mjs).
async function jogo(event, caminho) {
  if (!daLive(event)) return out(401, {})
  const c = json(event)
  if (!c) return out(400, {})
  const mudar = (id, resto) => db.send(new UpdateCommand({ TableName: T, Key: { login: Jogos.chave(id) }, ...resto }))
  if (caminho === "/jogo") {
    const r = Jogos.limpar(c.jogo)
    if (!r) return out(400, {})
    await mudar(r.id, { UpdateExpression: "SET jogo = :j, em = if_not_exists(em, :em)", ExpressionAttributeValues: { ":j": r, ":em": new Date().toISOString() } })
    await db.send(new UpdateCommand({ TableName: T, Key: { login: Jogos.INDICE }, UpdateExpression: "ADD ids :i", ExpressionAttributeValues: { ":i": new Set([r.id]) } }))
    return out(200, { id: r.id })
  }
  const id = String(c.id ?? "")
  if (!Jogos.ID_DO_JOGO.test(id)) return out(400, {})
  const foto = caminho === "/jogo/foto" ? Jogos.lerFoto(id, c.foto) : null
  if (caminho === "/jogo/foto" && !foto) return out(400, {})
  if (!(await ler([Jogos.chave(id)]))[Jogos.chave(id)]?.jogo) return out(404, {})
  if (!foto) {
    await mudar(id, { UpdateExpression: "SET apagado = :a", ExpressionAttributeValues: { ":a": c.apagado !== false } })
    return out(200, { id, apagado: c.apagado !== false })
  }
  if (!process.env.BUCKET) return out(503, {})
  const { PutObjectCommand, S3Client } = await import("@aws-sdk/client-s3")
  await new S3Client({}).send(new PutObjectCommand({ Bucket: process.env.BUCKET, Key: `pt/${Jogos.PASTA}/${foto.arquivo}`, Body: foto.corpo, ContentType: foto.tipo, CacheControl: "public, max-age=31536000, immutable" }))
  await mudar(id, { UpdateExpression: "SET foto = :f", ExpressionAttributeValues: { ":f": foto.arquivo } })
  return out(200, { id, foto: `/${Jogos.PASTA}/${foto.arquivo}` })
}

export async function handler(event) {
  const metodo = event.requestContext.http.method
  const caminho = event.rawPath
  // The $default route takes the browser's preflight too; API Gateway adds the CORS headers.
  if (metodo === "OPTIONS") return { statusCode: 204 }
  const hoje = diaDe(Date.now())
  if (metodo === "GET" && caminho === "/sigmas") {
    const logins = lista((event.queryStringParameters?.logins || "").split(",")).filter((l) => l !== DONO)
    if (!logins.length) return out(200, {})
    const itens = await ler([...logins, CANAL])
    const canal = itens[CANAL] || {}
    return out(200, Object.fromEntries(logins.filter((l) => itens[l]).map((l) => [l, publico(itens[l], canal, hoje)])))
  }
  if (metodo === "GET" && (caminho === "/sigma.txt" || caminho === "/origem.txt")) {
    const q = event.queryStringParameters || {}
    const login = String(q.login || "").trim().replace(/^@/, "").toLowerCase()
    const exibido = String(q.nome || "").trim().replace(/^@/, "")
    const texto = (body) => ({ statusCode: 200, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body })
    const origem = caminho === "/origem.txt"
    if (!LOGIN.test(login)) return texto(origem ? "Pra ver de onde vieram os seus Σ: !origem. Os de alguém: !origem @fulano." : "Pra ver os seus Σ: !sigma. Os de alguém: !sigma @fulano.")
    if (login === DONO) return texto("O muanlartins não junta Σ: eles são de quem assiste.")
    const itens = await ler([login, CANAL])
    const nome = exibido.toLowerCase() === login ? exibido : login
    const dados = itens[login] && publico(itens[login], itens[CANAL] || {}, hoje)
    return texto(origem ? textoOrigem(nome, login, dados) : textoSigma(nome, dados))
  }
  if (metodo === "GET" && caminho === "/pessoa") {
    const login = String(event.queryStringParameters?.login || "").trim().replace(/^@/, "").toLowerCase()
    if (!LOGIN.test(login)) return out(400, {})
    if (login === DONO) return out(200, { login, stats: null, primeira: null, dedicatorias: [] })
    const itens = await ler([login, CANAL])
    const i = itens[login]
    // A login that moved (renomear.mjs): the site sends its page to the new one.
    if (i?.renomeado) return out(200, { login, renomeado: i.renomeado, stats: null, primeira: null, dedicatorias: [], assistidas: [] })
    const r = out(200, {
      login,
      stats: i ? publico(i, itens[CANAL] || {}, hoje) : null,
      primeira: i?.primeira ?? null,
      dedicatorias: i?.dedicatorias ?? [],
      // The lives they were in, with their minutes in each, kept since 2026-12-01 (lives.mjs).
      assistidas: livesDaPessoa(i?.assistidas),
    })
    return { ...r, headers: { ...r.headers, "cache-control": "public, max-age=15" } }
  }
  if (metodo === "GET" && caminho === "/audiencia") {
    const canal = (await ler([CANAL]))[CANAL] || {}
    return out(200, { pessoas: await audiencia(canal, hoje, daLive(event)) })
  }
  if (metodo === "GET" && caminho === "/live") {
    const canal = (await ler([CANAL]))[CANAL] || {}
    const dia = event.queryStringParameters?.dia
    if (dia !== undefined) {
      if (!DIA.test(dia)) return out(400, {})
      const r = await liveDoDia(dia, canal, hoje)
      if (!r) return out(404, {})
      const resposta = out(200, r)
      return { ...resposta, headers: { ...resposta.headers, "cache-control": "public, max-age=60" } }
    }
    const reais = await torcida()
    const r = live(canal, hoje, reais)
    const item = r.dia ? (await ler([chaveDaLive(r.dia)]))[chaveDaLive(r.dia)] : null
    return out(200, { ...r, numeros: numerosDaLive(r.dia, item, reais) })
  }
  if (metodo === "GET" && caminho === "/lives") {
    const canal = (await ler([CANAL]))[CANAL] || {}
    const dias = diasGuardados(canal)
    const [itens, reais] = await Promise.all([lerTodos(dias.map(chaveDaLive)), torcida()])
    const r = out(200, { lives: dias.map((d) => numerosDaLive(d, itens[chaveDaLive(d)], reais)).filter(Boolean) })
    return { ...r, headers: { ...r.headers, "cache-control": "public, max-age=60" } }
  }
  if (metodo === "GET" && caminho === "/mes") {
    const mes = event.queryStringParameters?.mes ?? ""
    if (!MES.test(mes)) return out(400, {})
    const canal = (await ler([CANAL]))[CANAL] || {}
    const lives = diasGuardados(canal).filter((d) => d.startsWith(`${mes}-`)).length
    const r = out(200, { mes, lives, pessoas: torcidaDoMes(mes, await torcida()) })
    return { ...r, headers: { ...r.headers, "cache-control": "public, max-age=60" } }
  }
  if (metodo === "GET" && caminho === "/eu") {
    const u = await usuario(event.headers || {})
    const login = u?.login
    if (!login) return out(401, { erro: "Entre com a Twitch de novo." })
    let itens = await ler([login, CANAL])
    // Signed in, Twitch says who they are: a login changed since the last live moves everything now.
    if (login !== DONO && ID.test(String(u.id ?? "")) && (!itens[login]?.twitchId || itens[login]?.renomeado))
      try {
        const r = await identificar([login], itens, { [login]: String(u.id) })
        if (r.mudou) itens = await ler([login, CANAL])
        if (r.ids[login] && itens[login]?.lives && !itens[login].twitchId)
          await db.send(new UpdateCommand({ TableName: T, Key: { login }, ConditionExpression: "attribute_exists(lives)", UpdateExpression: "SET twitchId = :t", ExpressionAttributeValues: { ":t": r.ids[login] } }))
      } catch (e) {
        console.error("identificar", login, e.name, e.message)
      }
    const i = login === DONO ? null : itens[login]
    // Signed in on the site: a person (reais.mjs).
    if (i && !temSinal(i, "site")) await db.send(new UpdateCommand({ TableName: T, ...marcar(login, "site") })).catch((e) => console.error("sinal", login, e.name))
    return out(200, { login, stats: i ? { ...publico(i, itens[CANAL] || {}, hoje), doado: i.doado ?? 0 } : null })
  }
  if (metodo === "GET" && (caminho === "/duelos" || caminho === "/duelo.txt")) {
    const q = event.queryStringParameters || {}
    const login = String(q.login || "").trim().replace(/^@/, "").toLowerCase()
    if (caminho === "/duelo.txt") {
      const exibido = String(q.nome || "").trim().replace(/^@/, "")
      const texto = (body) => ({ statusCode: 200, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body })
      if (!LOGIN.test(login)) return texto(`Pra ver o seu duelo: !duelo. O de alguém: !duelo @fulano. Ranking: ${MINIJOGOS}`)
      const itens = await ler([GERAL, login])
      const nome = exibido.toLowerCase() === login ? exibido : login
      return texto(textoDuelo(nome, deViewer(login, itens[login]?.duelos, itens[GERAL], DONO), MINIJOGOS))
    }
    if (q.login !== undefined && !LOGIN.test(login)) return out(400, {})
    const itens = await ler(login ? [GERAL, login] : [GERAL])
    const r = out(200, login ? deViewer(login, itens[login]?.duelos, itens[GERAL], DONO) : resumo(itens[GERAL], DONO))
    return { ...r, headers: { ...r.headers, "cache-control": "public, max-age=15" } }
  }
  if (metodo === "GET" && caminho === "/corridas") {
    const login = String(event.queryStringParameters?.login ?? "").trim().replace(/^@/, "").toLowerCase()
    if (event.queryStringParameters?.login !== undefined && !LOGIN.test(login)) return out(400, {})
    const itens = await ler(login ? [Corridas.GERAL, login] : [Corridas.GERAL])
    const r = out(200, login ? Corridas.deViewer(login, itens[login]?.corridas, itens[Corridas.GERAL]) : Corridas.resumo(itens[Corridas.GERAL]))
    return { ...r, headers: { ...r.headers, "cache-control": "public, max-age=15" } }
  }
  if (metodo === "GET" && PAREAMENTO_TXT[caminho]) {
    const comando = PAREAMENTO_TXT[caminho]
    const linha = await Pareamento.comandoDoChat(pareamento, comando, event.queryStringParameters || {}, DONO)
    if (comando === "time") await avisarDiscord(comando, await pareamento.ler())
    return { statusCode: 200, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body: linha }
  }
  if (metodo === "GET" && caminho === "/pareamento") {
    const r = out(200, Pareamento.publico(await pareamento.ler()))
    return { ...r, headers: { ...r.headers, "cache-control": "no-store" } }
  }
  // Every viewers' draw kept for good that has something to show (disputas.mjs): the Museu's titles and ranking, and
  // each viewer's page.
  if (metodo === "GET" && caminho === "/disputas") {
    const ids = [...((await ler([Disputas.INDICE]))[Disputas.INDICE]?.ids ?? [])]
    const itens = await lerTodos(ids.map(Disputas.chave))
    const r = out(200, { disputas: Disputas.publicas(ids.map((id) => itens[Disputas.chave(id)]?.disputa)) })
    return { ...r, headers: { ...r.headers, "cache-control": "public, max-age=60" } }
  }
  if (metodo === "GET" && caminho === "/jogos") {
    const ids = [...((await ler([Jogos.INDICE]))[Jogos.INDICE]?.ids ?? [])]
    const r = out(200, { jogos: Jogos.publicos(Object.values(await lerTodos(ids.map(Jogos.chave)))) })
    return { ...r, headers: { ...r.headers, "cache-control": "public, max-age=30" } }
  }
  if (metodo === "POST" && ["/jogo", "/jogo/foto", "/jogo/apagar"].includes(caminho)) return jogo(event, caminho)
  if (metodo === "POST" && caminho === "/pareamento") {
    if (!daLive(event)) return out(401, {})
    const corpo = json(event)
    if (!corpo) return out(400, {})
    const [status, r] = await Pareamento.acaoDoDock(pareamento, corpo, DONO)
    if (status === 200) await avisarDiscord(corpo.acao, r)
    return out(status, r)
  }
  if (metodo === "POST" && caminho === "/palpite") {
    if (!daLive(event)) return out(401, {})
    const corpo = json(event)
    if (!corpo) return out(400, {})
    const [status, r] = await Pareamento.palpitar(pareamento, corpo, DONO)
    return out(status, r)
  }
  if (metodo === "POST" && caminho === "/corrida") return correu(event)
  if (metodo === "POST" && caminho === "/duelo") return duelo(event)
  if (metodo === "POST" && caminho === "/presenca") return presenca(event)
  // A prize, with the key: { login, sigma (1–50), motivo }, from the stream PC (scripts/rlcs/rlcs.mjs pays the RLCS
  // bolão's winners). Never the channel itself.
  if (metodo === "POST" && caminho === "/premio") {
    if (!daLive(event)) return out(401, {})
    const c = json(event)
    const login = String(c?.login ?? "").toLowerCase()
    const n = Math.round(Number(c?.sigma))
    if (!LOGIN.test(login) || login === DONO || login === CANAL || !(n >= 1 && n <= 50)) return out(400, {})
    await darSigma(login, n, "bolao")
    console.log("premio", login, n, String(c?.motivo ?? "").slice(0, 80))
    return out(200, { login, sigma: n })
  }
  // By hand, with the key: { de, para[, id] }, a login change nobody's minute found yet (the id from DecAPI otherwise).
  if (metodo === "POST" && caminho === "/renomear") {
    if (!daLive(event)) return out(401, {})
    const c = json(event)
    const de = String(c?.de ?? "").toLowerCase()
    const para = String(c?.para ?? "").toLowerCase()
    if (!LOGIN.test(de) || !LOGIN.test(para) || de === para || de === DONO || para === DONO) return out(400, {})
    const id = ID.test(String(c.id ?? "")) ? String(c.id) : await idPorLogin(para)
    if (!id) return out(409, { erro: `A Twitch não diz quem é ${para}.` })
    return out(200, await renomear(de, para, id))
  }
  if (metodo === "GET" && caminho === "/presentes") return presentes(event)
  if (metodo === "POST" && caminho === "/dedicatoria") return dedicada(event)
  if (metodo === "POST" && caminho === "/sinais") return sinais(event)
  return out(404, {})
}
