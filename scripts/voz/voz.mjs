// Who's talking in the Discord call, for the live (leila_m_30's idea, 2026-12-11: "um overlay customizado sobre quem
// está falando no discord pra aparecer na live"): the voice overlay over the game and Conversa (public/stream/voz.html)
// and the Podcast scene (public/stream/podcast.html) read it.
//
// The bot "muanlartins" (the community server's, infra/comum/discord.mjs) runs here, on the stream PC, never on AWS:
// it follows Luan (the server's owner; --anfitriao <id> for someone else) into whichever of the server's voice channels
// he's in, and leaves when he does. In the call it's a member with its mic off; it has to hear to know who speaks.
// Each voice is decoded only to measure how loud it is, 20 times a second, for the characters' mouths: no audio is
// kept, written or sent anywhere. The call's members are tied to their Twitch login by the links the site made
// (/perfil, "Contas": the profile API's GET /canal/discord/vinculos with the stream's key) and by a list kept by hand
// (discord-vinculos.json, see lerVinculos), so a linked member is drawn as their own character; the others as a plain
// default under their Discord name.
//
// It serves server-sent events on 127.0.0.1:8799 (Windows reaches it through WSL's port forwarding, as the narrator's
// and the captions'), only to the site's pages and localhost's, like teclas.ps1:
//   event "estado": { canal: { id, nome } | null, membros: [{ id, nome, avatar, login, mudo, surdo, anfitriao }] },
//                   at once and on every change (the members in the order they came in; bots never)
//   event "nivel":  { n: { id: 0..1 } }, while anyone's level isn't 0: each voice's loudness over the last 50 ms
// GET /estado answers the same snapshot as JSON (for curl).
// GET /vinculos and POST /vinculos { id, login | null } are the Sala dock's Call tab (public/stream/voz-painel.js), where
// Luan ties someone to their Twitch login himself: the hand-kept list is written and the call redrawn at once. The
// answer also says how loud each one has been talking (`db`, their raw voice's average, and `diferenca` from the
// others'), for him to even them out. POST /membros { id, acao: "silenciar" | "devolver" | "tirar" } cuts someone's mic
// for the whole call (the server's mute), gives it back, or disconnects them; only who's in his call, never him.
//
// When someone starts and stops talking goes to ~/.cache/muanlartins/voz/<date>.jsonl (São Paulo's date), one line
// each: { em, id, login, nome, fala } and the comings and goings ({ em, id, entrou | saiu }): who said what in a live's
// recording, for its cuts and captions, without a guess from the nick. Only times, never sound.
//
// Started at Windows login by "Voz muanlartins.vbs" in Startup (a copy of the one beside this file), hidden (log
// ~/.cache/muanlartins/voz.log), which installs the packages when package-lock.json is newer than them; by hand:
//   cd scripts/voz && npm install      (once, and after a pull that changes package.json)
//   node scripts/voz/voz.mjs [--anfitriao <discord id>] [--canal <voice channel id>]
// A second copy finds the port taken and quits.
import { Client, Events, GatewayIntentBits } from "discord.js"
import { EndBehaviorType, VoiceConnectionStatus, entersState, joinVoiceChannel } from "@discordjs/voice"
import OpusScript from "opusscript"
import http from "node:http"
import { appendFileSync, mkdirSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { ehId, gravarVinculo, lerArquivo, lerRecentes, limparLogin, soVinculos } from "./vinculos.mjs"
import { criarMedidor } from "./medidor.mjs"

const CONFIG = process.env.MUANLARTINS_CONFIG ?? "/mnt/c/Users/muanl/.config/muanlartins"
const PORTA = Number(process.env.VOZ_PORTA ?? 8799)
const PERFIL_API = "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
const IDS = JSON.parse(readFileSync(new URL("../../infra/comum/discord.json", import.meta.url), "utf8"))
const REGISTRO = join(homedir(), ".cache", "muanlartins", "voz")
const ORIGENS = /^(https:\/\/muanlartins\.com\.br|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/

const arg = (nome) => {
  const i = process.argv.indexOf(`--${nome}`)
  return i > 0 ? process.argv[i + 1] : null
}
const log = (...a) => console.log(new Date().toISOString(), ...a)
const ler = (arquivo) => readFileSync(join(CONFIG, arquivo), "utf8").trim()

// ---- the pages' side: server-sent events ----------------------------------------------------------------------------

const ouvintes = new Set()
let estado = { canal: null, membros: [] }

function enviar(res, evento, dados) {
  res.write(`event: ${evento}\ndata: ${JSON.stringify(dados)}\n\n`)
}
function difundir(evento, dados) {
  for (const res of ouvintes) enviar(res, evento, dados)
}

const servidor = http.createServer((req, res) => {
  const origem = req.headers.origin
  if (origem && !ORIGENS.test(origem)) {
    res.writeHead(403).end()
    return
  }
  const cors = origem ? { "access-control-allow-origin": origem, "access-control-allow-private-network": "true", vary: "Origin" } : {}
  if (req.method === "OPTIONS") {
    res.writeHead(204, { ...cors, "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "*" }).end()
    return
  }
  const caminho = new URL(req.url, "http://x").pathname
  if (req.method === "GET" && caminho === "/estado") {
    res.writeHead(200, { ...cors, "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(estado))
    return
  }
  if ((caminho === "/vinculos" && (req.method === "GET" || req.method === "POST")) || (caminho === "/membros" && req.method === "POST")) {
    const responder = (status, corpo) => res.writeHead(status, { ...cors, "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(corpo))
    if (req.method === "GET") {
      // someone may have just linked on the site: asked again, at most every 30 s, while the tab is open
      if (Date.now() - lidoEm > 30000) lerVinculos().then(atualizar)
      responder(200, quemEhQuem())
      return
    }
    let corpo = ""
    req.setEncoding("utf8")
    req.on("data", (parte) => {
      corpo += parte
      if (corpo.length > 2000) req.destroy()
    })
    req.on("end", () => {
      let pedido
      try {
        pedido = JSON.parse(corpo)
      } catch {}
      if (caminho === "/membros") {
        mexer(pedido?.id, pedido?.acao).then(
          () => responder(200, quemEhQuem()),
          (e) => {
            log("membro:", e.message)
            responder(e.pedido ? 400 : 502, { erro: e.pedido ? e.message : `O Discord recusou (${e.message})` })
          },
        )
        return
      }
      const login = pedido?.login === null ? null : limparLogin(pedido?.login)
      if (!ehId(pedido?.id)) return responder(400, { erro: "Quem é essa pessoa no Discord?" })
      if (pedido.login !== null && !login) return responder(400, { erro: "Isso não é um login da Twitch" })
      try {
        aMao = gravarVinculo(MANUAIS, pedido.id, login)
      } catch (e) {
        log("discord-vinculos.json:", e.message)
        return responder(500, { erro: `Não deu para gravar o vínculo (${e.message})` })
      }
      log(`vínculo à mão: ${pedido.id} → ${login ?? "nenhum"}`)
      vinculos = { ...aMao, ...doSite }
      atualizar()
      responder(200, quemEhQuem())
    })
    return
  }
  if (req.method !== "GET" || (caminho !== "/" && caminho !== "/eventos")) {
    res.writeHead(404, cors).end()
    return
  }
  res.writeHead(200, { ...cors, "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" })
  res.write("retry: 2000\n\n")
  enviar(res, "estado", estado)
  ouvintes.add(res)
  req.on("close", () => ouvintes.delete(res))
})
servidor.on("error", (e) => {
  if (e.code === "EADDRINUSE") {
    log(`a porta ${PORTA} já está em uso: outra cópia rodando; saindo`)
    process.exit(0)
  }
  throw e
})
// a comment every 20 s keeps the connection open through anything that closes idle ones
setInterval(() => { for (const res of ouvintes) res.write(": oi\n\n") }, 20000).unref()

// ---- who is who: Discord id → Twitch login --------------------------------------------------------------------------

// Besides the site's links, a hand-kept list for the live only (Luan, 2026-12-14: people in the calls who never linked
// on /perfil): discord-vinculos.json in the config folder, { "<Discord id>": "<Twitch login>" } (keys starting with "_"
// are notes), made in the Sala dock's Call tab. It never reaches the site: no Σ role, nothing on their profile. A link made on the site wins over it.
const MANUAIS = join(CONFIG, "discord-vinculos.json")
let vinculos = {}
let doSite = {}
let aMao = {}
let lidoEm = 0
function manuais() {
  try {
    aMao = soVinculos(lerArquivo(MANUAIS))
  } catch (e) {
    log("discord-vinculos.json:", e.message)
  }
  return aMao
}
async function lerVinculos() {
  lidoEm = Date.now()
  try {
    const r = await fetch(`${PERFIL_API}/canal/discord/vinculos`, { headers: { "x-chave": ler("sigma-chave.txt") }, signal: AbortSignal.timeout(8000) })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    doSite = (await r.json()).vinculos ?? {}
  } catch (e) {
    log("vínculos do site:", e.message)
  }
  // the hand-kept list is read again each time, so an edit in the file itself counts on the next reread (≤10 min, or someone new in the call)
  vinculos = { ...manuais(), ...doSite }
  return true
}

// Everyone who has been in the calls lately, those in it now first: the dock's list. `fonte` is where the link comes
// from: "site" (/perfil, which wins) or "mao" (this list).
const recentes = lerRecentes(REGISTRO)
function quemEhQuem() {
  const agora = new Map(estado.membros.map((m) => [m.id, m]))
  const pessoa = ({ id, nome, visto = null }) => ({
    id,
    nome: agora.get(id)?.nome ?? nome,
    avatar: agora.get(id)?.avatar ?? null,
    login: vinculos[id] ?? null,
    fonte: doSite[id] ? "site" : aMao[id] ? "mao" : null,
    naCall: agora.has(id),
    mudo: agora.get(id)?.mudo ?? false,
    cortado: agora.get(id)?.cortado ?? false,
    ...(agora.has(id) ? medidor.de(id, agora.keys()) : {}),
    visto,
  })
  const outros = [...recentes.values()].filter((p) => !agora.has(p.id)).sort((a, b) => (a.visto < b.visto ? 1 : -1))
  return { canal: estado.canal, pessoas: [...estado.membros, ...outros].filter((p) => p.id !== anfitriao).map(pessoa) }
}

/** Cuts someone's mic for the whole call, gives it back or disconnects them. */
async function mexer(id, acao) {
  const recusa = (texto) => Object.assign(new Error(texto), { pedido: true })
  if (!["silenciar", "devolver", "tirar"].includes(acao)) throw recusa("Ação desconhecida")
  if (id === anfitriao) throw recusa("Esse é você")
  const canal = canalId ? cliente.guilds.cache.get(IDS.servidor)?.channels.cache.get(canalId) : null
  const membro = canal?.members.get(id)
  if (!membro || membro.user.bot) throw recusa("Essa pessoa não está mais na call")
  if (acao === "tirar") await membro.voice.disconnect("pelo painel da live")
  else await membro.voice.setMute(acao === "silenciar", "pelo painel da live")
  log(`${acao}: ${id}`)
  // Discord's own event says it changed; a moment for it, so the answer has it already
  await new Promise((r) => setTimeout(r, 300))
  atualizar()
}

// ---- the call --------------------------------------------------------------------------------------------------------

const cliente = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates] })
let anfitriao = arg("anfitriao")
const canalFixo = arg("canal")
let conexao = null
let canalId = null
const chegou = new Map() // member id → when they came into the call (the order the pages draw them)
const decod = new Map() // member id → { stream, opus }
const pico = new Map() // member id → the loudest frame since the last tick (0..1)
const enviado = new Map() // member id → the level last sent
const falando = new Set()
const medidor = criarMedidor()

function registrar(linha) {
  try {
    mkdirSync(REGISTRO, { recursive: true })
    const dia = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" })
    appendFileSync(join(REGISTRO, `${dia}.jsonl`), JSON.stringify({ em: new Date().toISOString(), ...linha }) + "\n")
  } catch (e) {
    log("registro:", e.message)
  }
}

function montarEstado() {
  const guild = cliente.guilds.cache.get(IDS.servidor)
  const canal = canalId ? guild?.channels.cache.get(canalId) : null
  if (!canal) return { canal: null, membros: [] }
  const membros = [...canal.members.values()]
    .filter((m) => !m.user.bot)
    .map((m) => {
      if (!chegou.has(m.id)) chegou.set(m.id, Date.now())
      const v = m.voice
      return {
        id: m.id,
        nome: m.displayName,
        avatar: m.displayAvatarURL({ extension: "png", size: 128 }),
        login: vinculos[m.id] ?? null,
        mudo: Boolean(v.selfMute || v.serverMute),
        cortado: Boolean(v.serverMute),
        surdo: Boolean(v.selfDeaf || v.serverDeaf),
        anfitriao: m.id === anfitriao,
      }
    })
    .sort((a, b) => chegou.get(a.id) - chegou.get(b.id))
  return { canal: { id: canal.id, nome: canal.name }, membros }
}

let antes = new Set()
function atualizar() {
  const novo = montarEstado()
  const agora = new Set(novo.membros.map((m) => m.id))
  for (const m of novo.membros) if (!antes.has(m.id)) {
    registrar({ id: m.id, login: m.login, nome: m.nome, entrou: novo.canal.nome })
    recentes.set(m.id, { id: m.id, nome: m.nome, visto: new Date().toISOString() })
  }
  for (const id of antes) if (!agora.has(id)) { registrar({ id, saiu: true }); chegou.delete(id) }
  antes = agora
  // someone new without a link: the links again (they may have just linked), at most every 30 s
  if (novo.membros.some((m) => !m.login) && Date.now() - lidoEm > 30000) lerVinculos().then((ok) => ok && atualizar())
  const texto = JSON.stringify(novo)
  if (texto === JSON.stringify(estado)) return
  estado = novo
  difundir("estado", estado)
}

/** One voice's Opus frames → its loudness: the frame's RMS in dBFS, -55 dB as 0 and -15 dB as 1. */
function ouvir(id) {
  if (decod.has(id) || !conexao) return
  const stream = conexao.receiver.subscribe(id, { end: { behavior: EndBehaviorType.AfterSilence, duration: 1500 } })
  const opus = new OpusScript(48000, 2, OpusScript.Application.VOIP)
  decod.set(id, { stream, opus })
  stream.on("data", (pacote) => {
    let pcm
    try {
      pcm = opus.decode(pacote)
    } catch {
      return
    }
    const s = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.byteLength >> 1)
    let soma = 0
    for (let i = 0; i < s.length; i++) soma += s[i] * s[i]
    const rms = Math.sqrt(soma / Math.max(1, s.length)) / 32768
    const db = 20 * Math.log10(rms + 1e-9)
    medidor.ouvir(id, db)
    const n = Math.max(0, Math.min(1, (db + 55) / 40))
    pico.set(id, Math.max(pico.get(id) ?? 0, n))
  })
  const fim = () => {
    if (decod.get(id)?.stream !== stream) return
    decod.delete(id)
    try { opus.delete() } catch {}
  }
  stream.on("end", fim)
  stream.on("close", fim)
  stream.on("error", fim)
}

// 20 times a second: each voice's loudest frame, while anyone's isn't 0 (and once more as it falls to 0)
setInterval(() => {
  const n = {}
  let algum = false
  for (const id of new Set([...pico.keys(), ...enviado.keys()])) {
    const v = Math.round((pico.get(id) ?? 0) * 100) / 100
    if (v === 0 && !enviado.get(id)) continue
    n[id] = v
    algum = true
    if (v) enviado.set(id, v)
    else enviado.delete(id)
  }
  pico.clear()
  if (algum) difundir("nivel", { n })
}, 50).unref()

function sair() {
  if (!conexao) return
  log("saindo da call")
  for (const { stream, opus } of decod.values()) {
    stream.destroy()
    try { opus.delete() } catch {}
  }
  decod.clear()
  falando.clear()
  conexao.destroy()
  conexao = null
  canalId = null
  atualizar()
}

async function entrar(id) {
  if (canalId === id && conexao) return
  sair()
  const guild = cliente.guilds.cache.get(IDS.servidor)
  const canal = guild?.channels.cache.get(id)
  if (!canal?.isVoiceBased()) return
  log(`entrando em #${canal.name}`)
  canalId = id
  const c = joinVoiceChannel({ channelId: id, guildId: guild.id, adapterCreator: guild.voiceAdapterCreator, selfDeaf: false, selfMute: true })
  conexao = c
  c.receiver.speaking.on("start", (quem) => {
    if (cliente.users.cache.get(quem)?.bot) return
    ouvir(quem)
    if (!falando.has(quem)) {
      falando.add(quem)
      const m = estado.membros.find((x) => x.id === quem)
      registrar({ id: quem, login: m?.login ?? vinculos[quem] ?? null, nome: m?.nome ?? null, fala: true })
    }
  })
  c.receiver.speaking.on("end", (quem) => {
    if (falando.delete(quem)) registrar({ id: quem, fala: false })
  })
  c.on("stateChange", async (velho, novo) => {
    if (c !== conexao) return
    if (velho.status !== novo.status) log(`voz: ${velho.status} → ${novo.status}`)
    if (novo.status === VoiceConnectionStatus.Disconnected) {
      // moved or a network blip: it comes back on its own in a few seconds; else, out (and in again if he's there)
      try {
        await Promise.race([entersState(c, VoiceConnectionStatus.Signalling, 5000), entersState(c, VoiceConnectionStatus.Connecting, 5000)])
      } catch {
        if (c === conexao) {
          sair()
          setTimeout(seguir, 3000)
        }
      }
    }
  })
  c.on("error", (e) => log("voz:", e.message))
  atualizar()
}

/** Into the channel he's in (or the fixed one), out when he leaves. */
function seguir() {
  const guild = cliente.guilds.cache.get(IDS.servidor)
  if (!guild) return
  const alvo = canalFixo ?? guild.voiceStates.cache.get(anfitriao)?.channelId ?? null
  if (alvo) entrar(alvo)
  else sair()
}

cliente.once(Events.ClientReady, async () => {
  const guild = await cliente.guilds.fetch(IDS.servidor)
  anfitriao ??= guild.ownerId
  log(`conectado como ${cliente.user.tag}; seguindo ${anfitriao}${canalFixo ? `, canal fixo ${canalFixo}` : ""}`)
  await lerVinculos()
  setInterval(() => lerVinculos().then((ok) => ok && atualizar()), 10 * 60 * 1000).unref()
  seguir()
})
cliente.on(Events.VoiceStateUpdate, (velho, novo) => {
  if (novo.guild.id !== IDS.servidor) return
  if (novo.id === anfitriao || (novo.id === cliente.user.id && !novo.channelId)) seguir()
  if (canalId && (velho.channelId === canalId || novo.channelId === canalId)) atualizar()
})
cliente.on(Events.GuildMemberUpdate, () => canalId && atualizar())
cliente.on(Events.Error, (e) => log("discord:", e.message))

servidor.listen(PORTA, "127.0.0.1", () => {
  log(`servindo em http://127.0.0.1:${PORTA}`)
  cliente.login(ler("discord-bot.txt")).catch((e) => {
    log("login:", e.message)
    process.exit(1)
  })
})
process.on("SIGTERM", () => { sair(); process.exit(0) })
process.on("SIGINT", () => { sair(); process.exit(0) })
