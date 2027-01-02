// The profile API's routes, apart from DynamoDB so a test can run them (index.test.mjs): index.mjs gives them the table.
//
// The table, keyed by login: aparencia (the fan for the stream's crowd, /perfil; with t3, their 3D fan, beside the 2D
// fields while the stand and the site still read those), id (their Twitch user id), em (when
// the fan was saved), loadout and loadoutEm (their dream Valorant loadout, the inventory's builder), duelo (their ball
// in the duel: its class and its weapon's material, /canal/minijogos), cartao (their card, the same everywhere on the
// site and on top of their page, /torcedor/<login>: its colours, a line about them and their game) and, on the
// channel's own login only, jogo (Luan's Valorant inventory as the game last had it, sent by scripts/valorant.py).
// imagens says which version of their banner and photo is current ({ banner, foto }, each an id); the pictures
// themselves are items of their own, "<login>#banner" and "<login>#foto" ("#" is never in a login), so the batch reads
// of the cards never carry them.
//
// Public:   GET /torcedores?logins=a,b   the fans of whoever is in the stand (the crowd, the mural, the roadmap)
//           GET /cartoes?logins=a,b      their cards: the fan, the card and the ball (a viewer's page, a name's card)
//           GET /duelistas?logins=a,b    the balls of whoever is in the duel (public/stream/duelo.html)
//           GET /loadout?login=a         someone's dream loadout; the channel's also brings its game reading
// Twitch:   GET /eu                      their fan, loadout, ball and card
//           PUT /eu, DELETE /eu          their fan (deleting it keeps the loadout). PUT's t3 is the 3D fan: a look
//                                        (at most T3_MAX bytes of JSON; send enxugar's), null to drop it, or left
//                                        out to keep the one saved, so the 2D editor never erases it. PUT's receita
//                                        is the character made in the creator: its "K1:" code (at most RECEITA_MAX
//                                        characters), kept as receita.js writes it again; null drops it, left out
//                                        keeps it
//           PUT /eu/loadout, DELETE /eu/loadout
//           PUT /eu/duelo, DELETE /eu/duelo
//           PUT /eu/cartao, DELETE /eu/cartao
//           PUT /eu/imagem/banner, PUT /eu/imagem/foto   a WebP or JPEG drawn by the site (banner 3:1, photo square)
//           DELETE /eu/imagem/banner, DELETE /eu/imagem/foto
// Public:   GET /imagem/<login>/<banner|foto>/<id>.<webp|jpg>   the picture, cached for good (a new one is a new id)
// Channel:  DELETE /canal/imagem/<login>/<banner|foto>         takes anyone's picture down
//
// A character Luan gives someone (made to measure, by the art's pipeline), in the place of whatever they had:
// Channel:  GET /canal/torcedor/<login>           their fan and the gift, if any
//           PUT /canal/torcedor/<login>           { personagem, origem? }: the roster id or K1 creator recipe set on their fan, everything
//                                                 else kept (the editor's look, team, line, stickers, celebration).
//                                                 origem "presente" (the default) shows "made by Luan" on their card
//                                                 and a note on /perfil; "migracao" (the classic fans moved to the new
//                                                 ones) shows neither
//           DELETE /canal/torcedor/<login>        undoes it: the character they had before, unless they changed it
//                                                 since (theirs to keep)
//           (the channel's Twitch, or x-chave from the stream PC: the pipeline gives it as it publishes)
// Twitch:   GET /eu brings `presente`; PUT /eu/presente { visto: true } once they've seen the note
// Public:   GET /cartoes brings `presente` ({ por, em }) while the character on their fan is still the one given
// The live: POST /canal/jogo with x-chave, from the stream PC: the channel's inventory read from the game
//
// The lives' calendar (comum/agenda.mjs), the one source of truth for when the lives are, kept in the item "#agenda"
// (not a login, so no viewer's):
// Public:   GET /agenda                  the agenda, when it was saved and the lives of the next two weeks (proximas)
//           GET /agenda/passado          the days gone by as they were planned, { dates, games }: kept since 2027-01-01
//           GET /agenda.ics              it for calendar apps (the site's "Adicionar à sua agenda")
//           GET /agenda.txt              the next live in a line of chat, as plain text: the chat bot's !agenda
//                                        (StreamElements' customapi shows the answer as it comes)
// Channel:  PUT /agenda                  the channel's Twitch only: the editor on /canal/agenda (and the Discord
//                                        server's events follow it)
//
// The Discord server (discord.mjs has the story; without the bot's token these answer 503):
// Twitch:   PUT /eu/discord              { token }: their Discord (its implicit grant's token) linked, in the server
//                                        with their Σ rank; DELETE /eu/discord unlinks it. GET /eu brings `discord`.
// Channel:  PUT /canal/discord/live      { inicio, titulo, jogo }: the stream opened (the Anúncios dock); the ping
//           PUT /canal/discord/sincronizar    the ranks and the events now (the hourly run does the same)
//           (PUT, not POST: the API's CORS lets browsers PUT, and the dock is a page of the site)
// Discord:  POST /discord/interacoes     the app's Interactions Endpoint URL: the server's /jogar, /sair, /time and
//                                        /cor (the viewers' matches), signed by Discord (401 when not)
// The live: POST /canal/discord/pareamento with x-chave, from the Σ API: { sorteio, sigmaVitoria }, a draw of the
//                                        viewers' matches, posted in #rocket-league (or its message edited)
//           GET /canal/discord/vinculos with x-chave, from the stream PC (scripts/voz/voz.mjs): { vinculos: { Discord
//                                        id: login } }, who is who in the voice call drawn on the live (never public:
//                                        it ties a Discord account to a Twitch one)
// The Σ API: POST /canal/renomear with x-chave: { de, para }, a viewer who changed their Twitch login (infra/sigma/
//           renomear.mjs): the old login's fields, pictures and Discord link go to the new one, which keeps its own,
//           and the old item keeps only `renomeado`.
// The birthdays (aniversarios.mjs has the story):
// Public:   GET /aniversario.txt?login=&nome=&texto=   the chat's !aniversario, in a line of text: theirs saved, changed
//                                        or erased ("apagar"); never says a date that wasn't just typed
// Twitch:   PUT /eu/aniversario          { dia, mes }; DELETE erases it. GET /eu brings `aniversario`.
// Channel:  GET /canal/aniversarios      everyone's, the nearest first: [{ login, dia, mes, faltam }] (the Festa dock)
//           PUT /canal/aniversarios      { login, dia, mes }, or { login, dia: null } to erase it
// The hourly run (EventBridge, { discord: "sincronizar" }): the ranks and the events.

import { FUSO, arquivar, dataEm, ics, limpar, noChat, ocorrencias } from "./comum/agenda.mjs"
import { corpo as corpoDe, daLive, json, LOGIN, out } from "./comum/http.mjs"
import { ANIVERSARIOS, campo as campoDoDia, data as dataDoDia, faltam, ler as lerDia, lista as listaDosDias, RESPOSTAS } from "./aniversarios.mjs"
import { filtrar } from "./filtro.mjs"
import { createHash } from "node:crypto"
import { codigo, enxugar, lerCodigo, normalizar } from "./torcedor3d.mjs"
// Who may use which character: public/stream/torcedor3d/elenco.js, the very rule the site and OBS draw by.
import { podeUsar } from "./elenco.mjs"
// A character made in the creator: public/stream/torcedor3d/receita.js, the very normalizar the overlays and the site run.
import { codigoDe, receitaDoCodigo } from "./receita.mjs"

export const CANAL = "muanlartins"

// Items that aren't viewers: "#" is never in a login.
const AGENDA = "#agenda"
// A short link's code, "#curto#<id>" (curto() below).
const CURTO = "#curto#"
// Celeste's learning as Luan set it by hand, over what his save and the lives' cuts say (lib/celeste.ts learningOf):
// the item "#celeste", { aprendizado: { <fundamental's id>: "vou" | "aprendendo" | "aprendi", <an extra's id>: "feito" }, em }.
//
// Public:   GET /celeste                 it
// Channel:  PUT /celeste                 the channel's Twitch only: { id, estado }, a null estado back to automatic
const CELESTE = "#celeste"
const APRENDIZADO = new Set(["vou", "aprendendo", "aprendi", "feito"])
const FUNDAMENTO = /^[a-z0-9][a-z0-9-]{0,39}$/
const FUNDAMENTOS_MAX = 120
const CALENDARIO = "Live do muanlartins"
const PAGINA_AGENDA = "https://muanlartins.com.br/canal/agenda"

const ID = /^[a-z0-9-]{1,16}$/
const COR = /^#[0-9a-f]{6}$/
const EMOJI = /^\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}‍️]*$/u
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const ARMA = /^[a-z]{2,16}$/
const ARMAS = 30 // Valorant has 21 weapons; room for new ones
const VARIANTES = 6
const POSSES = 5000
const NOME = /^[a-z-]{2,24}$/
// The card's text about them ("Sobre mim") and their pronouns: what the Pix's word filter lets through.
export const SOBRE_MAX = 300
export const PRONOMES_MAX = 24
// The pictures: an item holds 400 KB. The site draws them small enough (lib/viewer-images.ts): a banner of 1500×500
// and a photo of 320×320.
export const IMAGEM_MAX = { banner: 300_000, foto: 90_000 }
const IMAGEM = /^\/imagem\/([a-z0-9_]{1,25})\/(banner|foto)\/([a-z0-9]{6,20})\.(webp|jpg)$/
const CANAL_IMAGEM = /^\/canal\/imagem\/([a-z0-9_]{1,25})\/(banner|foto)$/
const CANAL_TORCEDOR = /^\/canal\/torcedor\/([a-z0-9_]{1,25})$/
const ORIGENS = new Set(["presente", "migracao"])

const linha = (s, max) => [...String(s).replace(/\s+/g, " ").trim()].slice(0, max).join("").trim()
// Text that may break lines: at most two in a row, spaces folded within each line.
const texto = (s, max) =>
  [...String(s).replace(/\r/g, "").split("\n").map((l) => l.replace(/\s+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim()]
    .slice(0, max)
    .join("")
    .trim()

// What a picture is, by its first bytes: a WebP ("RIFF", size, "WEBP") or a JPEG.
export function formato(b) {
  if (b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp"
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg"
  return null
}
const novoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
const uuid = (x) => (typeof x === "string" && UUID.test(x.toLowerCase()) ? x.toLowerCase() : null)
const uuids = (l, max) => [...new Set((Array.isArray(l) ? l : []).map(uuid).filter(Boolean))].slice(0, max)

// The fan: only the shape of each choice is checked; torcedor.js knows the options and drops the rest.
export function aparencia(a) {
  const o = {}
  if (!a || typeof a !== "object") return o
  for (const k of ["cabeca", "roupa", "acessorio", "comemoracao"]) if (ID.test(a[k])) o[k] = a[k]
  for (const k of ["cor", "detalhe", "terceira"]) if (typeof a[k] === "string" && COR.test(a[k].toLowerCase())) o[k] = a[k].toLowerCase()
  if (typeof a.time === "string") o.time = linha(a.time, 24)
  if (Number.isInteger(a.numero) && a.numero >= 0 && a.numero <= 99) o.numero = a.numero
  if (typeof a.frase === "string") o.frase = linha(a.frase, 30)
  // A made-to-measure character (public/personagens/<id>/) in the place of the drawn fan.
  if (typeof a.personagem === "string" && PERSONAGEM.test(a.personagem)) o.personagem = a.personagem
  const st = (l) => (Array.isArray(l) ? l.filter((e) => typeof e === "string" && e.length <= 16 && EMOJI.test(e)).slice(0, 3) : [])
  if (a.stickers && typeof a.stickers === "object") o.stickers = { gol: st(a.stickers.gol), contra: st(a.stickers.contra) }
  return o
}

// The 3D fan: public/stream/torcedor3d/esquema.js, linked here as ./torcedor3d.mjs, the very normalizar the overlays
// and the site run, so what's kept is what they draw: only what differs from the default (enxugar). Any object is a
// look (what it doesn't know falls back to the default); anything else isn't. The biggest look the schema allows is
// about 8.3 KB of JSON at the very most (every field and list maxed), so the cap only turns junk away.
export const T3_MAX = 10240
export const PERSONAGEM = /^[a-z0-9]{4,16}$/
/**
 * The longest creator's code kept: "K1:" and up to 6000 characters, as `REF_RECEITA` reads them (personagem.js, elenco.js,
 * fas3d-forno.js). The biggest recipe normalizar lets through was 4013 on 2026-12-10, so the 4000 of before refused it.
 */
export const RECEITA_MAX = 6003
/** A creator's code made canonical (normalized and written again), or null when it doesn't read. */
export function receita(x) {
  if (typeof x !== "string" || x.length > RECEITA_MAX) return null
  const r = receitaDoCodigo(x)
  return r ? codigoDe(r) : null
}

// Short links (/t/<id> on the site): a fan's code, a T1 look or a character's "P1:<id>", kept under an id made from
// the code itself, so the same fan always gets the same link and nobody can choose one. Only a code that reads is
// kept, as the schema writes it again: junk has nowhere to go.
export function curto(texto) {
  const t = String(texto ?? "").trim()
  const p = /^P1:([a-z0-9]{4,16})$/.exec(t)
  const c = p ? t : (() => {
    const look = lerCodigo(t)
    return look ? codigo(look) : null
  })()
  if (!c) return null
  const id = BigInt("0x" + createHash("sha256").update(c).digest("hex").slice(0, 16)).toString(36).slice(0, 8)
  return { id, codigo: c }
}
export function t3(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null
  return enxugar(normalizar(x))
}

// Their ball in the duel: { classe, material }, either left out for the default (a class drawn each duel; the material
// of their Σ rank). Only the shape is checked: duelo-motor.js knows the classes, and the overlay draws a material only
// once their Σ has unlocked it.
export function duelo(d) {
  const o = {}
  if (!d || typeof d !== "object") return o
  for (const k of ["classe", "material"]) if (typeof d[k] === "string" && NOME.test(d[k])) o[k] = d[k]
  return o
}

// Their card: { tema, cores, sobre, pronomes, jogo }, any left out for the default. tema is one of the site's themes
// (lib/viewer.ts) or "livre" with cores, any two colours of their own, whatever their Σ (Σ locks nothing, Luan,
// 2026-11-23); sobre is what they say about themselves and pronomes their pronouns, both through the word
// filter; jogo is their game, by the site's id. The banner and the photo aren't in it: they're saved apart (imagens).
export function cartao(c) {
  const o = {}
  if (!c || typeof c !== "object") return o
  if (typeof c.tema === "string" && NOME.test(c.tema)) o.tema = c.tema
  if (Array.isArray(c.cores)) {
    const cores = c.cores.filter((x) => typeof x === "string" && COR.test(x.toLowerCase())).map((x) => x.toLowerCase())
    if (cores.length === 2) o.cores = cores
  }
  if (typeof c.sobre === "string") {
    const sobre = filtrar(texto(c.sobre, SOBRE_MAX)).texto
    if (sobre) o.sobre = sobre
  }
  if (typeof c.pronomes === "string") {
    const pronomes = filtrar(linha(c.pronomes, PRONOMES_MAX)).texto
    if (pronomes) o.pronomes = pronomes
  }
  if (typeof c.jogo === "string" && NOME.test(c.jogo)) o.jogo = c.jogo
  return o
}

// A dream loadout: { armas: { vandal: { skin, chromas: [the preferred variant, then any alternatives] } } }, by Riot's
// ids; a weapon left out is open. Only the shape is checked: the site ignores ids its catalogue doesn't know.
export function loadout(l) {
  const armas = {}
  const dadas = l && typeof l.armas === "object" && !Array.isArray(l.armas) ? Object.entries(l.armas) : []
  for (const [arma, escolha] of dadas.slice(0, ARMAS)) {
    const skin = uuid(escolha?.skin)
    if (ARMA.test(arma) && skin) armas[arma] = { skin, chromas: uuids(escolha.chromas, VARIANTES) }
  }
  return { armas }
}

// The channel's inventory as the game has it: the skin and variant on each weapon, and every skin and variant owned.
export function jogo(j) {
  const equipado = {}
  const dadas = j && typeof j.equipado === "object" && !Array.isArray(j.equipado) ? Object.entries(j.equipado) : []
  for (const [arma, e] of dadas.slice(0, ARMAS)) {
    const skin = uuid(e?.skin)
    const chroma = uuid(e?.chroma)
    if (ARMA.test(arma) && skin && chroma) equipado[arma] = { skin, chroma }
  }
  const lido = typeof j?.lido === "string" && !Number.isNaN(Date.parse(j.lido)) ? new Date(j.lido).toISOString() : new Date().toISOString()
  return { lido, equipado, skins: uuids(j?.skins, POSSES), chromas: uuids(j?.chromas, POSSES) }
}

/**
 * The handler, given the table and how to know the caller:
 *   banco.ler(login) → the item or null; banco.varios(logins) → items; banco.definir(login, campos) sets fields;
 *   banco.remover(login, nomes) removes fields; usuario(headers) → { login, id } or null; chave is the stream's key;
 *   discord: discord.mjs's automacoes, or null while the bot has no token.
 */
export function rotas({ banco, usuario, chave, discord = null, agora = () => new Date() }) {
  const doCanal = async (event) => (await usuario(event.headers || {}))?.login === CANAL

  // The gift, while it's still the character on their fan (and a gift, not the migration): what the card shows.
  const modeloAtual = (i) => i?.aparencia?.personagem ?? i?.aparencia?.receita
  const selo = (i) =>
    i?.presente && i.presente.origem === "presente" && i.presente.personagem === modeloAtual(i) ? { por: i.presente.por, em: i.presente.em } : null

  const hojeAqui = () => dataEm(agora(), FUSO)
  const diaDe = async (login) => {
    const d = (await banco.ler(ANIVERSARIOS))?.[campoDoDia(login)]
    return d ? { dia: Number(d.slice(3)), mes: Number(d.slice(0, 2)) } : null
  }

  // the chat's !aniversario
  async function aniversarioTxt(event) {
    const q = event.queryStringParameters ?? {}
    const login = String(q.login ?? "").toLowerCase()
    const dito = (body) => ({ statusCode: 200, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body })
    if (!LOGIN.test(login)) return dito("Não achei quem mandou o comando.")
    const nome = linha(q.nome ?? "", 25).replace(/[^\p{L}\p{N}_]/gu, "") || login
    const lido = lerDia(q.texto)
    if (lido.data) {
      await banco.definir(ANIVERSARIOS, { [campoDoDia(login)]: lido.data })
      const n = faltam(lido.data, hojeAqui())
      return dito(n ? RESPOSTAS.anotado(nome, lido.data, n) : RESPOSTAS.hoje(nome))
    }
    if (lido.erro) return dito(RESPOSTAS.naoLeu(nome))
    const tem = await diaDe(login)
    if (lido.vazio) return dito(tem ? RESPOSTAS.jaTem(nome) : RESPOSTAS.exemplo(nome))
    if (tem) await banco.remover(ANIVERSARIOS, [campoDoDia(login)])
    return dito(tem ? RESPOSTAS.apagado(nome) : RESPOSTAS.naoTinha(nome))
  }

  /** A day from a request's body saved under `login` (null erases it): what's there now, or false when it's no day. */
  async function guardarDia(login, corpo) {
    if (corpo?.dia === null) {
      await banco.remover(ANIVERSARIOS, [campoDoDia(login)])
      return null
    }
    const d = dataDoDia(corpo?.dia, corpo?.mes)
    if (!d) return false
    await banco.definir(ANIVERSARIOS, { [campoDoDia(login)]: d })
    return { dia: corpo.dia, mes: corpo.mes }
  }

  // the dock's list, for the channel's eyes only
  async function aniversarios(event, metodo) {
    if (metodo !== "GET" && metodo !== "PUT") return out(405, {})
    if (!(daLive(event, chave) || (await doCanal(event)))) return out(403, { erro: "Só a conta do canal vê os aniversários." })
    if (metodo === "PUT") {
      const corpo = json(event)
      const login = String(corpo?.login ?? "").toLowerCase()
      if (!LOGIN.test(login)) return out(400, { erro: "Esse nome não é da Twitch." })
      if ((await guardarDia(login, corpo)) === false) return out(400, { erro: "Essa data não existe." })
    }
    const r = out(200, { hoje: hojeAqui(), aniversarios: listaDosDias(await banco.ler(ANIVERSARIOS), hojeAqui()) })
    return { ...r, headers: { ...r.headers, "cache-control": "no-store" } }
  }

  // a new login keeps the old one's birthday, unless it already said its own
  async function renomearDia(de, para) {
    const dias = (await banco.ler(ANIVERSARIOS)) ?? {}
    const d = dias[campoDoDia(de)]
    if (!d) return
    if (!dias[campoDoDia(para)]) await banco.definir(ANIVERSARIOS, { [campoDoDia(para)]: d })
    await banco.remover(ANIVERSARIOS, [campoDoDia(de)])
  }

  async function renomear(de, para) {
    await renomearDia(de, para)
    const velho = await banco.ler(de)
    const campos = Object.keys(velho ?? {}).filter((c) => c !== "login" && c !== "renomeado")
    if (!campos.length) return { movidos: [] }
    const novo = (await banco.ler(para)) ?? {}
    // Their pictures are items of their own, under the login.
    for (const tipo of ["banner", "foto"]) {
      if (!velho.imagens?.[tipo] || novo.imagens?.[tipo]) continue
      const img = await banco.ler(`${de}#${tipo}`)
      if (img) await banco.definir(`${para}#${tipo}`, Object.fromEntries(Object.entries(img).filter(([c]) => c !== "login")))
    }
    const movidos = campos.filter((c) => !(c in novo) || (c === "imagens" && !novo.imagens))
    const junto = Object.fromEntries(movidos.map((c) => [c, velho[c]]))
    if (velho.imagens && novo.imagens) junto.imagens = { ...velho.imagens, ...novo.imagens }
    if (Object.keys(junto).length) await banco.definir(para, junto)
    if (velho.discord?.id && (!novo.discord || novo.discord.id === velho.discord.id)) {
      const vinculos = (await banco.ler("#discord"))?.vinculos ?? {}
      if (vinculos[velho.discord.id] === de) await banco.definir("#discord", { vinculos: { ...vinculos, [velho.discord.id]: para } })
    }
    await banco.remover(de, campos)
    await banco.definir(de, { renomeado: para })
    for (const tipo of ["banner", "foto"]) await banco.remover(`${de}#${tipo}`, ["imagem", "ext", "id", "em"])
    return { movidos: Object.keys(junto) }
  }

  async function presente(event, metodo, login) {
    if (!(daLive(event, chave) || (await doCanal(event)))) return out(403, { erro: "Só a conta do canal dá personagens." })
    const i = (await banco.ler(login)) ?? {}
    if (metodo === "GET") return out(200, { login, aparencia: i.aparencia ?? null, presente: i.presente ?? null })
    if (metodo === "PUT") {
      const corpo = json(event)
      const origem = corpo?.origem ?? "presente"
      const codigo = corpo?.personagem
      const r = receita(codigo)
      if (typeof codigo !== "string" || !(r || PERSONAGEM.test(codigo)) || !ORIGENS.has(origem)) return out(400, { erro: "Esse código de personagem não abriu." })
      if (!r && !podeUsar(codigo, login)) return out(403, { erro: "Esse personagem é de outra pessoa." })
      const aparencia = { ...(i.aparencia ?? {}) }
      const anterior = i.presente?.personagem && i.presente.personagem === modeloAtual(i) ? i.presente : null
      const antes = anterior ? anterior.antes : (aparencia.personagem ?? null)
      const receitaAntes = anterior && "receitaAntes" in anterior ? anterior.receitaAntes : (aparencia.receita ?? null)
      if (r) {
        delete aparencia.personagem
        aparencia.receita = r
      } else {
        aparencia.personagem = codigo
        if (anterior && "receitaAntes" in anterior) {
          if (receitaAntes) aparencia.receita = receitaAntes
          else delete aparencia.receita
        }
      }
      const p = { personagem: r ?? codigo, origem, por: CANAL, em: agora().toISOString(), visto: origem !== "presente", antes }
      if (r) p.receitaAntes = receitaAntes
      if (!await banco.gravarPresente(login, i, aparencia, p)) return out(409, { erro: "O perfil mudou. Tenta de novo." })
      return out(200, { login, aparencia, presente: p })
    }
    if (metodo === "DELETE") {
      const p = i.presente
      if (!p) return out(404, { erro: "Essa pessoa não ganhou personagem." })
      const aparencia = { ...(i.aparencia ?? {}) }
      if (modeloAtual(i) === p.personagem) {
        if ("receitaAntes" in p) {
          if (p.receitaAntes) aparencia.receita = p.receitaAntes
          else delete aparencia.receita
        }
        if (p.antes) aparencia.personagem = p.antes
        else delete aparencia.personagem
      }
      if (!await banco.gravarPresente(login, i, Object.keys(aparencia).length ? aparencia : null, null))
        return out(409, { erro: "O perfil mudou. Tenta de novo." })
      return out(200, { login, aparencia: Object.keys(aparencia).length ? aparencia : null, presente: null })
    }
    return out(405, {})
  }

  // Takes someone's banner or photo down: the picture's item emptied, and the card back to its colours / Twitch photo.
  async function tirarImagem(login, tipo) {
    await banco.remover(`${login}#${tipo}`, ["imagem", "ext", "id", "em"])
    const i = await banco.ler(login)
    if (!i?.imagens?.[tipo]) return i?.imagens ?? null
    const resto = Object.fromEntries(Object.entries(i.imagens).filter(([k]) => k !== tipo))
    if (Object.keys(resto).length) await banco.definir(login, { imagens: resto })
    else await banco.remover(login, ["imagens"])
    return Object.keys(resto).length ? resto : null
  }

  async function imagem(event, metodo, caminho) {
    const doCanalPedido = CANAL_IMAGEM.exec(caminho)
    if (doCanalPedido) {
      if (metodo !== "DELETE") return out(405, {})
      if (!(await doCanal(event))) return out(403, {})
      return out(200, { login: doCanalPedido[1], imagens: await tirarImagem(doCanalPedido[1], doCanalPedido[2]) })
    }
    const pedido = IMAGEM.exec(caminho)
    if (metodo !== "GET" || !pedido) return out(404, {})
    const [, login, tipo, id, ext] = pedido
    const i = await banco.ler(`${login}#${tipo}`)
    if (!i?.imagem || i.id !== id || i.ext !== ext) return out(404, {})
    return {
      statusCode: 200,
      headers: { "content-type": ext === "webp" ? "image/webp" : "image/jpeg", "cache-control": "public, max-age=31536000, immutable" },
      body: Buffer.from(i.imagem).toString("base64"),
      isBase64Encoded: true,
    }
  }

  async function agenda(event, metodo, caminho) {
    if (metodo === "GET") {
      const i = await banco.ler(AGENDA)
      if (caminho === "/agenda/passado") {
        // With the days gone by since the last save, which only a save files away.
        const r = out(200, arquivar(i?.passado, i?.agenda, dataEm(agora(), FUSO)))
        return { ...r, headers: { ...r.headers, "cache-control": "public, max-age=300" } }
      }
      if (caminho === "/agenda.txt") {
        return {
          statusCode: 200,
          headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
          body: noChat(i?.agenda ?? { dates: {}, games: {} }, { url: PAGINA_AGENDA }),
        }
      }
      if (caminho === "/agenda.ics") {
        // The last week's lives stay in the calendar apps after a save too.
        const todos = { ...i?.agenda, dates: { ...i?.passado?.dates, ...i?.agenda?.dates }, games: { ...i?.passado?.games, ...i?.agenda?.games } }
        return {
          statusCode: 200,
          headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "public, max-age=300" },
          body: ics(todos, { nome: CALENDARIO, url: PAGINA_AGENDA }),
        }
      }
      const r = out(200, { agenda: i?.agenda ?? null, em: i?.em ?? null, proximas: i?.agenda ? ocorrencias(i.agenda, agora(), 14) : [] })
      return { ...r, headers: { ...r.headers, "cache-control": "public, max-age=30" } }
    }
    if (metodo !== "PUT" || caminho !== "/agenda") return out(405, {})
    if (!(await doCanal(event))) return out(403, { erro: "Só a conta do canal muda a agenda." })
    const hoje = dataEm(agora(), FUSO)
    const a = limpar(json(event), hoje)
    if (!a) return out(400, {})
    // The days gone by leave the agenda for its past, which no save changes or loses.
    const antes = await banco.ler(AGENDA)
    const passado = arquivar(antes?.passado, antes?.agenda, hoje)
    const em = new Date().toISOString()
    await banco.definir(AGENDA, { agenda: a, passado, em })
    // Discord's events follow; trouble there never fails the save (the hourly run tries again).
    if (discord) await discord.eventos(a).catch((e) => console.error("Discord, eventos:", e.message))
    return out(200, { agenda: a, em, proximas: ocorrencias(a, agora(), 14) })
  }

  async function celeste(event, metodo) {
    if (metodo === "GET") {
      const i = await banco.ler(CELESTE)
      const r = out(200, { aprendizado: i?.aprendizado ?? {}, em: i?.em ?? null })
      return { ...r, headers: { ...r.headers, "cache-control": "no-store" } }
    }
    if (metodo !== "PUT") return out(405, {})
    if (!(await doCanal(event))) return out(403, { erro: "Só a conta do canal marca o aprendizado." })
    const corpo = json(event)
    const { id, estado } = corpo ?? {}
    if (typeof id !== "string" || !FUNDAMENTO.test(id) || (estado !== null && !APRENDIZADO.has(estado))) return out(400, {})
    const aprendizado = { ...(await banco.ler(CELESTE))?.aprendizado }
    if (estado === null) delete aprendizado[id]
    else aprendizado[id] = estado
    if (Object.keys(aprendizado).length > FUNDAMENTOS_MAX) return out(400, {})
    const em = agora().toISOString()
    await banco.definir(CELESTE, { aprendizado, em })
    return out(200, { aprendizado, em })
  }

  /** The ranks and the events, now: the hourly run and the channel's button. */
  async function sincronizar() {
    const a = (await banco.ler(AGENDA))?.agenda
    const [eventos, ranks] = await Promise.allSettled([discord.eventos(a), discord.ranks()])
    const lido = (r) => (r.status === "fulfilled" ? r.value : { erro: r.reason?.message })
    return { eventos: lido(eventos), ranks: lido(ranks) }
  }

  async function doDiscord(event, metodo, caminho) {
    if (!discord) return out(503, { erro: "O Discord ainda não foi ligado." })
    if (caminho === "/discord/interacoes") {
      if (metodo !== "POST") return out(405, {})
      const texto = corpoDe(event)
      if (!discord.deDiscord(event.headers || {}, texto)) return out(401, { erro: "assinatura inválida" })
      const r = await discord.interacao(json(event))
      return r ? out(200, r) : out(400, {})
    }
    if (caminho === "/canal/discord/vinculos") {
      if (metodo !== "GET") return out(405, {})
      if (!daLive(event, chave)) return out(401, {})
      return out(200, { vinculos: await discord.vinculos() })
    }
    if (caminho === "/canal/discord/pareamento") {
      if (metodo !== "POST") return out(405, {})
      if (!daLive(event, chave)) return out(401, {})
      const corpo = json(event)
      if (!corpo) return out(400, {})
      return out(200, await discord.pareamento(corpo))
    }
    if (caminho === "/canal/discord/live" || caminho === "/canal/discord/sincronizar") {
      if (metodo !== "PUT") return out(405, {})
      if (!(await doCanal(event))) return out(403, {})
      if (caminho === "/canal/discord/sincronizar") return out(200, await sincronizar())
      const corpo = json(event)
      if (!corpo) return out(400, {})
      return out(200, await discord.aoVivo({ inicio: corpo.inicio, titulo: corpo.titulo, jogo: corpo.jogo }))
    }
    const v = await usuario(event.headers || {})
    if (!v) return out(401, { erro: "Entre com a Twitch de novo." })
    if (metodo === "DELETE") {
      await discord.desvincular(v.login)
      return out(200, { login: v.login, discord: null })
    }
    if (metodo !== "PUT") return out(405, {})
    const token = json(event)?.token
    if (typeof token !== "string" || !/^[\w.-]{10,200}$/.test(token)) return out(400, {})
    const r = await discord.vincular(v.login, token).catch((e) => {
      console.error("Discord, vincular:", e.message)
      return { erro: e.status === 403 && e.body?.code === 40007 ? "Você foi banido do servidor." : "O Discord não respondeu. Tente de novo." }
    })
    if (!r) return out(401, { erro: "O Discord não aceitou: conecte de novo." })
    if (r.erro) return out(502, r)
    return out(200, { login: v.login, ...r })
  }

  return async function handler(event) {
    if (event.discord === "sincronizar") return discord ? sincronizar() : null
    const metodo = event.requestContext.http.method
    const caminho = event.rawPath
    // The $default route takes the browser's preflight too; API Gateway adds the CORS headers.
    if (metodo === "OPTIONS") return { statusCode: 204 }

    if (metodo === "GET" && caminho === "/torcedores") {
      const logins = [...new Set((event.queryStringParameters?.logins || "").toLowerCase().split(","))].filter((l) => LOGIN.test(l)).slice(0, 100)
      if (!logins.length) return out(200, {})
      const itens = await banco.varios(logins)
      return out(200, Object.fromEntries(itens.filter((i) => i.aparencia).map((i) => [i.login, i.aparencia])))
    }

    if (metodo === "GET" && caminho === "/cartoes") {
      const logins = [...new Set((event.queryStringParameters?.logins || "").toLowerCase().split(","))].filter((l) => LOGIN.test(l)).slice(0, 100)
      if (!logins.length) return out(200, {})
      const itens = await banco.varios(logins)
      const r = out(
        200,
        Object.fromEntries(
          itens
            .filter((i) => i.aparencia || i.cartao || i.duelo || i.imagens)
            .map((i) => [
              i.login,
              { aparencia: i.aparencia ?? null, cartao: i.cartao ?? null, duelo: i.duelo && Object.keys(i.duelo).length ? i.duelo : null, imagens: i.imagens ?? null, presente: selo(i) },
            ]),
        ),
      )
      return { ...r, headers: { ...r.headers, "cache-control": "public, max-age=30" } }
    }

    if (metodo === "GET" && caminho === "/duelistas") {
      const logins = [...new Set((event.queryStringParameters?.logins || "").toLowerCase().split(","))].filter((l) => LOGIN.test(l)).slice(0, 100)
      if (!logins.length) return out(200, {})
      const itens = await banco.varios(logins)
      return out(200, Object.fromEntries(itens.filter((i) => i.duelo && Object.keys(i.duelo).length).map((i) => [i.login, i.duelo])))
    }

    if (metodo === "GET" && caminho === "/loadout") {
      const login = (event.queryStringParameters?.login || "").toLowerCase()
      if (!LOGIN.test(login)) return out(400, {})
      const i = (await banco.ler(login)) || {}
      return out(200, { login, loadout: i.loadout ?? null, em: i.loadoutEm ?? null, ...(login === CANAL ? { jogo: i.jogo ?? null } : {}) })
    }

    if (metodo === "POST" && caminho === "/canal/jogo") {
      if (!daLive(event, chave)) return out(401, {})
      const corpo = json(event)
      if (!corpo) return out(400, {})
      const lido = jogo(corpo)
      await banco.definir(CANAL, { jogo: lido })
      return out(200, { armas: Object.keys(lido.equipado).length, skins: lido.skins.length, chromas: lido.chromas.length })
    }

    if (caminho.startsWith("/imagem/") || caminho.startsWith("/canal/imagem/")) return imagem(event, metodo, caminho)
    const dado = CANAL_TORCEDOR.exec(caminho)
    if (dado) return presente(event, metodo, dado[1])
    if (caminho === "/agenda" || caminho === "/agenda/passado" || caminho === "/agenda.ics" || caminho === "/agenda.txt") return agenda(event, metodo, caminho)
    if (caminho === "/aniversario.txt") return metodo === "GET" ? aniversarioTxt(event) : out(405, {})
    if (caminho === "/canal/aniversarios") return aniversarios(event, metodo)
    if (caminho === "/celeste") return celeste(event, metodo)
    // Short links: PUT /curto { codigo } gives { id }; GET /curto/<id> gives { codigo }.
    if (caminho === "/curto") {
      if (metodo !== "PUT") return out(405, {})
      const c = curto(json(event)?.codigo)
      if (!c) return out(400, { erro: "Esse código não abriu." })
      if (!(await banco.ler(CURTO + c.id))) await banco.definir(CURTO + c.id, { codigo: c.codigo, em: new Date().toISOString() })
      return out(200, { id: c.id })
    }
    const link = /^\/curto\/([a-z0-9]{4,12})$/.exec(caminho)
    if (link && metodo === "GET") {
      const i = await banco.ler(CURTO + link[1])
      return i?.codigo ? { ...out(200, { codigo: i.codigo }), headers: { "content-type": "application/json", "cache-control": "public, max-age=31536000, immutable" } } : out(404, {})
    }
    // A viewer who changed their Twitch login (the Σ API found their id under another login, infra/sigma/renomear.mjs):
    // everything of the old login's goes to the new one, but what the new one already has, and their Discord link with it.
    if (caminho === "/canal/renomear") {
      if (metodo !== "POST") return out(405, {})
      if (!daLive(event, chave)) return out(401, {})
      const { de, para } = json(event) ?? {}
      if (!LOGIN.test(de ?? "") || !LOGIN.test(para ?? "") || de === para || de === CANAL || para === CANAL) return out(400, {})
      return out(200, await renomear(de, para))
    }
    if (caminho === "/eu/discord" || caminho === "/discord/interacoes" || caminho.startsWith("/canal/discord/")) return doDiscord(event, metodo, caminho)

    const minha = /^\/eu\/imagem\/(banner|foto)$/.exec(caminho)
    if (caminho !== "/eu" && caminho !== "/eu/loadout" && caminho !== "/eu/duelo" && caminho !== "/eu/cartao" && caminho !== "/eu/presente" && caminho !== "/eu/aniversario" && !minha) return out(404, {})
    const v = await usuario(event.headers || {})
    if (!v) return out(401, { erro: "Entre com a Twitch de novo." })
    const agora = new Date().toISOString()

    if (minha) {
      const tipo = minha[1]
      if (metodo === "PUT") {
        const bytes = Buffer.from(event.body || "", event.isBase64Encoded ? "base64" : "binary")
        const ext = formato(bytes)
        if (!ext || bytes.length < 200 || bytes.length > IMAGEM_MAX[tipo]) return out(400, { erro: "Imagem grande demais ou num formato que não dá." })
        const id = novoId()
        await banco.definir(`${v.login}#${tipo}`, { imagem: bytes, ext, id, em: agora })
        const imagens = { ...((await banco.ler(v.login))?.imagens ?? {}), [tipo]: `${id}.${ext}` }
        await banco.definir(v.login, { id: v.id, imagens })
        return out(200, { login: v.login, imagens })
      }
      if (metodo === "DELETE") return out(200, { login: v.login, imagens: await tirarImagem(v.login, tipo) })
      return out(405, {})
    }

    if (caminho === "/eu/presente") {
      if (metodo !== "PUT") return out(405, {})
      const i = await banco.ler(v.login)
      if (!i?.presente) return out(404, {})
      if (json(event)?.visto !== true) return out(400, {})
      const p = { ...i.presente, visto: true }
      await banco.definir(v.login, { presente: p })
      return out(200, { login: v.login, presente: p })
    }

    if (caminho === "/eu/aniversario") {
      if (metodo !== "PUT" && metodo !== "DELETE") return out(405, {})
      const r = await guardarDia(v.login, metodo === "DELETE" ? { dia: null } : json(event))
      return r === false ? out(400, { erro: "Essa data não existe." }) : out(200, { login: v.login, aniversario: r })
    }

    if (caminho === "/eu/duelo") {
      if (metodo === "PUT") {
        const corpo = json(event)
        if (!corpo) return out(400, {})
        const d = duelo(corpo)
        await banco.definir(v.login, { id: v.id, duelo: d })
        return out(200, { login: v.login, duelo: d })
      }
      if (metodo === "DELETE") {
        await banco.remover(v.login, ["duelo"])
        return out(200, { login: v.login, duelo: null })
      }
      return out(405, {})
    }

    if (caminho === "/eu/cartao") {
      if (metodo === "PUT") {
        const corpo = json(event)
        if (!corpo) return out(400, {})
        const c = cartao(corpo)
        await banco.definir(v.login, { id: v.id, cartao: c })
        return out(200, { login: v.login, cartao: c })
      }
      if (metodo === "DELETE") {
        await banco.remover(v.login, ["cartao"])
        return out(200, { login: v.login, cartao: null })
      }
      return out(405, {})
    }

    if (caminho === "/eu/loadout") {
      if (metodo === "PUT") {
        const corpo = json(event)
        if (!corpo) return out(400, {})
        const l = loadout(corpo)
        await banco.definir(v.login, { id: v.id, loadout: l, loadoutEm: agora })
        return out(200, { login: v.login, loadout: l, em: agora })
      }
      if (metodo === "DELETE") {
        await banco.remover(v.login, ["loadout", "loadoutEm"])
        return out(200, { login: v.login, loadout: null, em: null })
      }
      return out(405, {})
    }

    if (metodo === "GET") {
      const i = (await banco.ler(v.login)) || {}
      return out(200, { login: v.login, aparencia: i.aparencia ?? null, loadout: i.loadout ?? null, duelo: i.duelo ?? null, cartao: i.cartao ?? null, imagens: i.imagens ?? null, discord: i.discord ?? null, presente: i.presente ?? null, aniversario: await diaDe(v.login) })
    }
    if (metodo === "PUT") {
      const corpo = json(event)
      if (!corpo) return out(400, {})
      const a = aparencia(corpo)
      // A default, or their own special: someone else's (or one not published) is never saved.
      if (a.personagem && !podeUsar(a.personagem, v.login)) return out(403, { erro: "Esse personagem é de outra pessoa." })
      if (corpo.receita === undefined) {
        const antes = (await banco.ler(v.login))?.aparencia?.receita
        if (antes) a.receita = antes
      } else if (corpo.receita !== null) {
        const r = receita(corpo.receita)
        if (!r) return out(400, { erro: "Não deu pra ler esse personagem. Tenta de novo." })
        a.receita = r
      }
      if (corpo.t3 === undefined) {
        const antes = (await banco.ler(v.login))?.aparencia?.t3
        if (antes) a.t3 = antes
      } else if (corpo.t3 !== null) {
        if (Buffer.byteLength(JSON.stringify(corpo.t3)) > T3_MAX) return out(413, { erro: "Esse torcedor ficou grande demais pra salvar." })
        const look = t3(corpo.t3)
        if (!look) return out(400, { erro: "Não deu pra ler esse torcedor. Tenta de novo." })
        a.t3 = look
      }
      await banco.definir(v.login, { id: v.id, aparencia: a, em: agora })
      return out(200, { login: v.login, aparencia: a })
    }
    if (metodo === "DELETE") {
      await banco.remover(v.login, ["aparencia", "em"])
      return out(200, { login: v.login, aparencia: null })
    }
    return out(405, {})
  }
}
