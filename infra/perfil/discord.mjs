// The Discord server's automations, run by the profile API (infra/comum/discord.mjs has the server's story, and
// comum/discord.json the ids scripts/discord.mjs found or made):
//
// - Linking: a viewer signed in on /perfil connects their Discord (Discord's implicit grant with identify and
//   guilds.join, so the token stays in their browser like Twitch's and the API needs no client secret). The API asks
//   Discord who it is, puts them in the server if they aren't there yet, and gives them their Σ rank as a role. Each
//   viewer keeps `discord: { id, nome, em }`; the item "#discord" keeps every link, `vinculos` (Discord id → login).
// - Ranks: every linked member holds the role of their Σ tier (Rocket League's tiers, public/stream/sigma.js linked in
//   as ./sigma.js), and nobody else holds one. Kept on each link and on the hourly run.
// - Events: the agenda's lives of the next seven days are the server's events (external, at twitch.tv), so whoever
//   marks "Interessado" hears when one starts. Kept on every save of the agenda and on the hourly run. Only the
//   events the bot made are touched, and only those still to come.
// - The live's ping: when the stream opens, the Anúncios dock (abertura.js) says so (PUT /canal/discord/live) and the
//   bot posts it in #lives, pinging "Avisos de live". Once per stream start ("#discord".live).
// - The viewers' matches (infra/sigma/pareamento.mjs has the story): the server's /jogar, /sair, /time, /cor and /rank are the
//   chat's !jogar, !sair, !time and !rank, on the same list. Discord sends each use to POST /discord/interacoes (the
//   app's Interactions Endpoint URL, signed with the app's public key, `chavePublica` in comum/discord.json); a linked
//   member is their Twitch login, and the Σ API's chat routes answer (&de=discord). Whoever hasn't linked is told to.
//   Each draw, once its roulette is over on the live, is a message in #rocket-league, mentioning the drawn who linked,
//   which the bot edits as the teams get names and colours and the matches winners ("#discord".pareamento: the draw's
//   id, the message's and its text). The Σ API tells it (POST /canal/discord/pareamento, with the key).

import { createPublicKey, verify } from "node:crypto"
import { readFileSync } from "node:fs"
import vm from "node:vm"
import { roteiroEmLinhas, ocorrencias } from "./comum/agenda.mjs"
import { API, RANKS, tierDe } from "./comum/discord.mjs"
import { RANKS as RANKS_RL } from "./rank-rl.mjs"

const contexto = { window: {} }
vm.runInNewContext(readFileSync(new URL("./sigma.js", import.meta.url), "utf8"), contexto)
export const Sigma = contexto.window.Sigma

export const DISCORD = "#discord"
const TWITCH = "https://twitch.tv/muanlartins"
const AGENDA = "https://muanlartins.com.br/canal/agenda"
const DIAS = 7
const CANAL = "muanlartins"
const PERFIL = "https://muanlartins.com.br/perfil"

// The server's commands for the viewers' matches (scripts/discord.mjs registers them): name, description, options.
// (/cor, the team's colour, went on 2026-12-11: every screen is blue and orange.)
export const COMANDOS = [
  { name: "jogar", description: "Entra no sorteio das partidas da live (o mesmo do !jogar no chat)" },
  { name: "sair", description: "Sai do sorteio das partidas da live" },
  {
    name: "time",
    description: "Dá nome ao seu time, se você foi o primeiro sorteado dele",
    options: [{ type: 3, name: "nome", description: "O nome do time", required: true, max_length: 24 }],
  },
  {
    name: "rank",
    description: "Diz o seu rank de 2v2, pro sorteio equilibrar os times",
    // Rocket League's 23 (Bronze 1 … Lenda Supersônica, Sem rank): under Discord's 25 choices.
    options: [{ type: 3, name: "rank", description: "O seu rank de 2v2", required: true, choices: RANKS_RL.map((r) => ({ name: r.nome, value: r.id })) }],
  },
]
// A team's heart by its colour: the grid's column (pareamento.mjs's PALETA, "J4"), the greys by their row; the
// named colours of the draws from before by their name.
const CORACAO = { azul: "💙", laranja: "🧡", verde: "💚", roxo: "💜", amarelo: "💛", rosa: "🩷", vermelho: "❤️", ciano: "🩵" }
const POR_COLUNA = { B: "❤️", C: "🧡", D: "🧡", E: "💛", F: "💚", G: "💚", H: "💚", I: "🩵", J: "💙", K: "💙", L: "💜", M: "💜", N: "🩷", O: "❤️" }
const coracao = (cor) => {
  const c = String(cor ?? "")
  if (/^A[1-7]$/.test(c)) return Number(c[1]) <= 2 ? "🤍" : Number(c[1]) <= 4 ? "🩶" : "🖤"
  return POR_COLUNA[c.match(/^([B-O])[1-7]$/)?.[1]] ?? CORACAO[c] ?? "⚪"
}

// An Ed25519 public key as Discord gives it (64 hex digits), in the DER that node:crypto reads.
const SPKI = Buffer.from("302a300506032b6570032100", "hex")

/** Whether a request to the interactions endpoint was signed by Discord: the signature over timestamp + body. */
export function assinado(chavePublica, headers, corpo) {
  const assinatura = headers?.["x-signature-ed25519"] ?? ""
  const quando = headers?.["x-signature-timestamp"] ?? ""
  if (!/^[0-9a-f]{64}$/i.test(chavePublica ?? "") || !/^[0-9a-f]{128}$/i.test(assinatura) || !quando) return false
  try {
    const chave = createPublicKey({ key: Buffer.concat([SPKI, Buffer.from(chavePublica, "hex")]), format: "der", type: "spki" })
    return verify(null, Buffer.from(quando + corpo), chave, Buffer.from(assinatura, "hex"))
  } catch {
    return false
  }
}

/** The Σ API's chat routes for the viewers' matches: chat(comando, { login, nome, texto }) → the line it answers. */
export function chatDe(url, { buscar = fetch } = {}) {
  return async (comando, q) => {
    const r = await buscar(`${url}/${comando}.txt?${new URLSearchParams({ ...q, de: "discord" })}`, { signal: AbortSignal.timeout(2500) })
    if (!r.ok) throw new Error(`Σ API ${r.status}`)
    return (await r.text()).slice(0, 1900)
  }
}

/** Who a Discord token (a viewer's, from the implicit grant) belongs to; null when Discord says it's no good. */
export async function quemE(token, { buscar = fetch } = {}) {
  const r = await buscar(`${API}/users/@me`, { headers: { authorization: `Bearer ${token}` } })
  if (!r.ok) return null
  const u = await r.json()
  return u?.id ? { id: u.id, nome: u.global_name || u.username } : null
}

/** The Σ API's public totals for these logins: { login: { sigma, … } }. */
export function sigmasDe(url, { buscar = fetch } = {}) {
  return async (logins) => {
    const total = {}
    for (let i = 0; i < logins.length; i += 100) {
      const r = await buscar(`${url}/sigmas?logins=${logins.slice(i, i + 100).map(encodeURIComponent).join(",")}`)
      if (!r.ok) throw new Error(`Σ API ${r.status}`)
      Object.assign(total, await r.json())
    }
    return total
  }
}

/** The text a live's event carries: its game, its run of the show and the agenda. */
export function descricaoDe(o) {
  const linhas = [o.nome, ...roteiroEmLinhas(o.roteiro ?? []), "", `A agenda: ${AGENDA}`]
  return linhas.join("\n").slice(0, 1000)
}

/** A title Discord shows as it is: no @everyone, @here or mentions. */
const semMencao = (s) => String(s ?? "").replace(/@(everyone|here)/gi, "@​$1").replace(/<[@#][!&]?\d+>/g, "").slice(0, 300)
/** A name as plain text: no mentions, and nothing Discord would read as formatting. */
const simples = (s) => semMencao(s).replace(/[\\*_~`|>[\]]/g, "\\$&")

/**
 * The message of a draw in #rocket-league: the format, the teams (their colour, name and players, a linked one as a
 * mention: `mencoes`, login → Discord id), a tournament's matches as they go, the winner, and how to play the next.
 */
export function mensagemDoSorteio(s, mencoes = {}, sigmaVitoria = 5) {
  const tam = s.formato.tam
  const partida = s.formato.tipo === "partida"
  const time = (t) => `**${simples(s.times[t].nome)}**`
  const quem = (l) => (mencoes[l] ? `<@${mencoes[l]}>` : simples(s.nomes?.[l] ?? l))
  const linhas = [`🎲 **${s.formato.livre ? "Times" : "Sorteio"} da live: ${partida ? (s.formato.descricao ?? `${tam}v${tam}`) : (s.formato.descricao ?? `torneio de ${tam}v${tam}, ${s.times.length} times`)}**`, ""]
  s.times.forEach((t, i) => {
    // A rodízio's pairs, made for its matches: its people are the teams of one before them.
    if (t.dupla) return
    const gente = t.logins.length > 1 || (tam > 1 && s.formato.estilo !== "rodizio") || mencoes[t.logins[0]] ? `: ${t.logins.map(quem).join(", ")}` : ""
    linhas.push(`${coracao(t.cor)} ${time(i)}${gente}`)
  })
  const rodadas = Math.max(...s.partidas.map((p) => p.rodada)) + 1
  const etapa = (r) => ["Final", "Semifinal", "Quartas"][rodadas - 1 - r] ?? `Rodada ${r + 1}`
  const prontos = s.partidas.filter((p) => !p.bye && p.a !== null && p.b !== null)
  // A table's formats have more matches than fit a message: the classification, and only the latest and the next ones.
  const primeiro = prontos.findIndex((p) => p.vencedor === null)
  const desde = Math.max(0, Math.min((primeiro < 0 ? prontos.length : primeiro) - 3, prontos.length - 8))
  const jogos = prontos.length > 10 ? prontos.slice(desde, desde + 8) : prontos
  if (s.tabela && prontos.some((p) => p.vencedor !== null))
    for (const { grupo, linhas: ls } of s.tabela) {
      linhas.push("", `**${grupo ? `Grupo ${grupo}` : "Classificação"}**`)
      ls.forEach((x, i) => linhas.push(`${i + 1}º ${simples(s.times[x.time].nome)}: ${x.v} V, ${x.d} D`))
    }
  // The score (2026-12-04): a game's goals, or a series' games won, the winner's first once there's one.
  const placar = (p) => {
    const g = p.jogos ?? []
    if (!g.length) return ""
    const serie = (p.melhorDe ?? 1) > 1
    const [x, y] = serie ? g.reduce((v, j) => (j.a > j.b ? [v[0] + 1, v[1]] : [v[0], v[1] + 1]), [0, 0]) : [g.at(-1).a, g.at(-1).b]
    const [m, n] = p.vencedor === p.b ? [y, x] : [x, y]
    return ` ${p.vencedor === null ? "·" : "por"} ${m}–${n}${serie ? ` (MD${p.melhorDe})` : ""}`
  }
  if (jogos.length && (!partida || jogos[0].jogos?.length)) {
    linhas.push("", partida ? "**Placar**" : "**Partidas**")
    for (const p of jogos) {
      const perdeu = p.vencedor === p.a ? p.b : p.a
      const linha = p.vencedor === null ? `${time(p.a)} × ${time(p.b)}` : `${time(p.vencedor)} ✅ venceu ${simples(s.times[perdeu].nome)}`
      linhas.push(`${partida ? "" : `${p.terceiro ? "3º lugar" : (p.nome ?? etapa(p.rodada))}: `}${linha}${placar(p)}`)
    }
  }
  const campeao = s.campeao !== null && s.campeao !== undefined ? `\n\n🏆 ${time(s.campeao)} ${partida ? "venceu!" : "é campeão!"}` : ""
  const fim = `${campeao}\n\nCada vitória vale ${sigmaVitoria} Σ. Quer jogar a próxima? Manda /jogar aqui ou !jogar no chat da live.`
  // Whole lines within Discord's 2000 characters, the champion and the invitation always there.
  while (linhas.join("\n").length + fim.length > 2000) linhas.pop()
  return linhas.join("\n") + fim
}

/**
 * pedir: the bot's REST client (comum/discord.mjs's cliente); ids: comum/discord.json; banco: the profile table;
 * sigmas(logins): the Σ totals; quem(token): who a viewer's Discord token is.
 */
export function automacoes({ pedir, ids, banco, sigmas, chat = null, quem = quemE, agora = () => new Date() }) {
  const G = ids.servidor
  const rankDe = Object.fromEntries(RANKS.map((r) => [r.id, ids.cargos?.[`rank-${r.id}`]]))
  const cargosDeRank = new Set(Object.values(rankDe).filter(Boolean))
  const cargoPara = (sigma) => rankDe[tierDe(Sigma.ranque(sigma ?? 0).id)]

  const lerVinculos = async () => (await banco.ler(DISCORD))?.vinculos ?? {}

  /** One member's rank roles made right: `quer` (a role id, or null for none). */
  async function acertar(membro, quer) {
    let mudou = 0
    for (const r of membro.roles.filter((r) => cargosDeRank.has(r) && r !== quer)) {
      await pedir("DELETE", `/guilds/${G}/members/${membro.user.id}/roles/${r}`, undefined, { motivo: "Rank Σ" })
      mudou++
    }
    if (quer && !membro.roles.includes(quer)) {
      await pedir("PUT", `/guilds/${G}/members/${membro.user.id}/roles/${quer}`, undefined, { motivo: "Rank Σ" })
      mudou++
    }
    return mudou
  }

  const membro = (id) =>
    pedir("GET", `/guilds/${G}/members/${id}`).catch((e) => {
      if (e.status === 404) return null
      throw e
    })

  /** Links `login` to the Discord account of `token`: in the server, with their rank. */
  async function vincular(login, token) {
    const u = await quem(token)
    if (!u) return null
    const sigma = (await sigmas([login]))[login]?.sigma ?? 0
    const quer = cargoPara(sigma)
    const vinculos = await lerVinculos()
    const antes = (await banco.ler(login))?.discord
    // This Discord linked to someone else before, or this login to another Discord: those links go.
    const outro = vinculos[u.id] && vinculos[u.id] !== login ? vinculos[u.id] : null
    if (outro) await banco.remover(outro, ["discord"])
    if (antes?.id && antes.id !== u.id) {
      delete vinculos[antes.id]
      const velho = await membro(antes.id)
      if (velho) await acertar(velho, null)
    }
    // Into the server with the role, or (already there) the role set.
    const entrou = await pedir("PUT", `/guilds/${G}/members/${u.id}`, { access_token: token, ...(quer ? { roles: [quer] } : {}) }, { motivo: `Vinculado a ${login} no site` })
    if (!entrou) {
      const m = await membro(u.id)
      if (m) await acertar(m, quer)
    }
    vinculos[u.id] = login
    const discord = { id: u.id, nome: u.nome, em: agora().toISOString() }
    await banco.definir(login, { discord })
    await banco.definir(DISCORD, { vinculos })
    return { discord, novo: Boolean(entrou) }
  }

  async function desvincular(login) {
    const antes = (await banco.ler(login))?.discord
    if (!antes?.id) return
    const vinculos = await lerVinculos()
    if (vinculos[antes.id] === login) delete vinculos[antes.id]
    await banco.definir(DISCORD, { vinculos })
    await banco.remover(login, ["discord"])
    const m = await membro(antes.id)
    if (m) await acertar(m, null)
  }

  /** Every member's rank roles, from their Σ now. */
  async function ranks() {
    const vinculos = await lerVinculos()
    const totais = await sigmas([...new Set(Object.values(vinculos))])
    let depois = "0"
    let mudou = 0
    let membros = 0
    for (;;) {
      const pagina = await pedir("GET", `/guilds/${G}/members?limit=1000&after=${depois}`)
      for (const m of pagina) {
        if (m.user.bot) continue
        membros++
        const login = vinculos[m.user.id]
        mudou += await acertar(m, login ? cargoPara(totais[login]?.sigma ?? 0) : null)
      }
      if (pagina.length < 1000) break
      depois = pagina.at(-1).user.id
    }
    return { membros, vinculados: Object.keys(vinculos).length, mudou }
  }

  /** The server's events made to match the agenda's next seven days. */
  async function eventos(agenda) {
    const agoraMs = +agora()
    const quer = ocorrencias(agenda ?? { dates: {}, games: {} }, agora(), DIAS).filter((o) => Date.parse(o.inicio) > agoraMs + 60_000)
    const meus = (await pedir("GET", `/guilds/${G}/scheduled-events`)).filter((e) => e.creator_id === ids.bot && e.status === 1)
    const usados = new Set()
    let criados = 0
    let mudados = 0
    let apagados = 0
    for (const o of quer) {
      const corpo = {
        name: o.titulo.slice(0, 100),
        description: descricaoDe(o),
        scheduled_start_time: o.inicio,
        scheduled_end_time: o.fim,
        entity_type: 3,
        entity_metadata: { location: TWITCH },
        privacy_level: 2,
      }
      const e = meus.find((x) => !usados.has(x.id) && Date.parse(x.scheduled_start_time) === Date.parse(o.inicio))
      if (!e) {
        await pedir("POST", `/guilds/${G}/scheduled-events`, corpo, { motivo: "Agenda do site" })
        criados++
        continue
      }
      usados.add(e.id)
      const igual = e.name === corpo.name && (e.description ?? "") === corpo.description && Date.parse(e.scheduled_end_time) === Date.parse(o.fim) && e.entity_metadata?.location === TWITCH
      if (!igual) {
        const { name, description, scheduled_end_time, entity_metadata } = corpo
        await pedir("PATCH", `/guilds/${G}/scheduled-events/${e.id}`, { name, description, scheduled_end_time, entity_metadata }, { motivo: "Agenda do site" })
        mudados++
      }
    }
    for (const e of meus.filter((x) => !usados.has(x.id))) {
      await pedir("DELETE", `/guilds/${G}/scheduled-events/${e.id}`, undefined, { motivo: "Saiu da agenda do site" })
      apagados++
    }
    return { criados, mudados, apagados }
  }

  /** The live's ping in #lives, once per stream start. */
  async function aoVivo({ inicio, titulo, jogo }) {
    const comeco = Date.parse(inicio)
    if (!Number.isFinite(comeco) || comeco > +agora() + 5 * 60_000 || comeco < +agora() - 6 * 3_600_000) return { avisado: false, motivo: "início fora de hora" }
    const chave = new Date(comeco).toISOString()
    if ((await banco.ler(DISCORD))?.live === chave) return { avisado: false, motivo: "já avisado" }
    const cargo = ids.cargos?.avisos
    const linhas = [`${cargo ? `<@&${cargo}> ` : ""}🔴 **Ao vivo agora:** ${semMencao(titulo) || "live no ar"}`, `${jogo ? `${semMencao(jogo)} · ` : ""}${TWITCH}`]
    await pedir("POST", `/channels/${ids.canais.lives}/messages`, { content: linhas.join("\n"), allowed_mentions: { roles: cargo ? [cargo] : [] } })
    await banco.definir(DISCORD, { live: chave })
    return { avisado: true }
  }

  /** Whether this request to the interactions endpoint came from Discord. */
  const deDiscord = (headers, corpo) => assinado(ids.chavePublica, headers, corpo)

  const responder = (content, efemera) => ({ type: 4, data: { content, allowed_mentions: { parse: [] }, ...(efemera ? { flags: 64 } : {}) } })

  /** What Discord's interaction (already checked by deDiscord) is answered: a PING, or one of COMANDOS. */
  async function interacao(i) {
    if (i?.type === 1) return { type: 1 }
    if (i?.type !== 2) return null
    const nome = i.data?.name
    const usuario = i.member?.user ?? i.user
    if (!COMANDOS.some((c) => c.name === nome) || !usuario?.id) return responder("Não conheço esse comando.", true)
    if (i.guild_id !== G) return responder("Esse comando é do servidor do muanlartins.", true)
    const login = (await lerVinculos())[usuario.id]
    if (!login) return responder(`Pra entrar no sorteio pelo Discord, conecta o seu Discord no site: ${PERFIL}. Ou manda !jogar no chat da live.`, true)
    const texto = i.data.options?.find((o) => o.name === "nome" || o.name === "rank")?.value ?? ""
    try {
      return responder(await chat(nome, { login, nome: usuario.global_name || usuario.username || login, texto: String(texto) }), false)
    } catch (e) {
      console.error("Discord, comando:", e.message)
      return responder("O sorteio não respondeu agora. Tenta de novo daqui a pouco.", true)
    }
  }

  /** The draw's message in #rocket-league made to match it: posted for a new draw, edited for the same one. */
  async function pareamento({ sorteio, sigmaVitoria }) {
    const canal = ids.canais?.["rocket-league"]
    if (!canal || !sorteio?.id || !Array.isArray(sorteio.times) || !Array.isArray(sorteio.partidas)) return { mudou: false }
    const item = await banco.ler(DISCORD)
    const mencoes = Object.fromEntries(Object.entries(item?.vinculos ?? {}).filter(([, l]) => l !== CANAL).map(([id, l]) => [l, id]))
    const texto = mensagemDoSorteio(sorteio, mencoes, sigmaVitoria)
    const antes = item?.pareamento
    if (antes?.id === sorteio.id) {
      if (antes.texto === texto) return { mudou: false }
      const editada = await pedir("PATCH", `/channels/${canal}/messages/${antes.mensagem}`, { content: texto, allowed_mentions: { parse: [] } }).then(
        () => true,
        (e) => {
          if (e.status === 404) return false
          throw e
        },
      )
      if (editada) {
        await banco.definir(DISCORD, { pareamento: { ...antes, texto } })
        return { mudou: true }
      }
    }
    // A new draw (or its message deleted): a new message, pinging the drawn who linked.
    const usuarios = [...new Set((sorteio.ordem ?? []).map((l) => mencoes[l]).filter(Boolean))]
    const m = await pedir("POST", `/channels/${canal}/messages`, { content: texto, allowed_mentions: { users: usuarios } })
    await banco.definir(DISCORD, { pareamento: { id: sorteio.id, mensagem: m.id, texto } })
    return { mudou: true, nova: true }
  }

  return { vincular, desvincular, ranks, eventos, aoVivo, deDiscord, interacao, pareamento, vinculos: lerVinculos }
}
