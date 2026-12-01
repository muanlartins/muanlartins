// The viewers' matches (Luan, 2026-11-28): when the stand is full, the chat plays Rocket League among itself in a
// private match Luan makes by hand, and this draws who plays with whom. The chat's !jogar puts someone on the list (and
// !sair takes them off); in the "Pareamento" dock (public/stream/pareamento.html) Luan picks the format among the ones
// the list allows (`formatos`) and draws; the "Sorteio" scene (public/stream/sorteio.html) plays the draw as a roulette
// and then shows the teams, or the tournament's bracket, as Luan marks each match's winner in the dock. Each draw takes
// the people it drew off the list: for the next one, everyone types !jogar again (Luan's call).
//
// Under MINIMO on the list there's no draw: Luan plays casuals with them, in his party (Luan, 2026-12-01: "se tivermos
// 2 pessoas ou menos além de mim, aí a gente joga casuais"). From there, the rule that makes it always work: when one
// more player closes the teams, Luan plays (an odd list for 1v1 and 2v2); otherwise he narrates. Teams of 1, 2 or 3; two teams are one match, more are a single-elimination bracket (at most
// MAX_TIMES teams, byes for the first drawn when the count isn't a power of two). A list too long for that draws a
// bracket's worth and leaves the rest on the list.
//
// Who plays is random; with whom, balanced by rank (Luan, 2026-12-01: "colocar o rank dos jogadores no sorteio pro
// pareamento ficar equilibrado"). Rocket League has no public rank API and the in-game ways are off limits, so each
// one says theirs in the chat (!rank ouro 2, rank-rl.mjs reads it) or Luan sets it in the dock; it's kept across days
// (`ranks`). The teams are then the most even split the search finds, picked at random among the near-best ones, so
// the same list doesn't always make the same teams; whoever has no rank counts as the middle of the ones known.
//
// Each team's first drawn viewer names it (!time) and picks its colour (!cor), from CORES; winning a match gives every
// viewer of the team SIGMA_VITORIA Σ.
//
// Everything lives in one item of the Σ table, ITEM, written only if nobody wrote it since it was read (`versao`), so two
// !jogar at once both land (`mudar` reads again and retries). The functions below are pure but `mudar` and the routes,
// which take the table as { ler, gravar, somar } (index.mjs gives them DynamoDB; the tests a Map).

import { randomInt } from "node:crypto"
import { LOGIN } from "./comum/http.mjs"
import { filtrar } from "./filtro.mjs"
import { lerRank, rankDe, valorDe } from "./rank-rl.mjs"

export const ITEM = "#pareamento"
export const TAMANHOS = [1, 2, 3]
export const MAX_TIMES = 8
export const MAX_INSCRITOS = 64
// The fewest on the list for a private match: under it, casuals with Luan.
export const MINIMO = 3
export const SIGMA_VITORIA = 5
// The channel's login, whose rank the dock shows even when he isn't on the list (he plays when one more closes teams).
const DONO_PADRAO = "muanlartins"
const ANTERIORES = 10
// How long the scene's roulette takes for a draw of n players, a little over (sorteio.html: the balls baked and 1.6 s to start, then
// each pick's spin, pause and flight, 3 s at the end, and the 3 s the page may take to see it): the Discord server
// hears of a draw only after that (`revela`), so the live keeps its suspense.
export const revelacao = (n) => 9000 + n * (n <= 6 ? 5600 : n <= 12 ? 4500 : 3300)
// How far from the most even split the search found a split may be and still be drawn: one rank step (Ouro 1 → Ouro 2).
const FOLGA = 1
const TENTATIVAS = 40
const NOME_MAX = 24
// Colours that read on the live's navy and tell teams apart; the first two are the game's own sides.
export const CORES = [
  { id: "azul", nome: "azul", hex: "#3d7bff" },
  { id: "laranja", nome: "laranja", hex: "#ff8a1f" },
  { id: "verde", nome: "verde", hex: "#2fbf5b" },
  { id: "roxo", nome: "roxo", hex: "#a46bff" },
  { id: "amarelo", nome: "amarelo", hex: "#ffd23f" },
  { id: "rosa", nome: "rosa", hex: "#ff5fa2" },
  { id: "vermelho", nome: "vermelho", hex: "#e5484d" },
  { id: "ciano", nome: "ciano", hex: "#22c7d6" },
]

const potencia = (n) => n >= 1 && (n & (n - 1)) === 0
const acima = (n) => 2 ** Math.ceil(Math.log2(Math.max(1, n)))
const semAcento = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim()
const diaDe = (t) => new Date(t).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" })

/**
 * The formats `n` viewers allow (none under MINIMO), the one to suggest first (one match; then everyone playing; then no byes; 2v2 over 1v1
 * over 3v3): one per team size, with Luan in when one more player is what
 * closes the teams or spares the bracket its byes. Each: { tam, luan, times, jogadores (viewers who play), sobram
 * (left on the list), partidas, tipo: "partida" | "torneio" }.
 */
export function formatos(n) {
  const opcoes = []
  if (!Number.isInteger(n) || n < MINIMO) return opcoes
  for (const tam of TAMANHOS) {
    const candidatos = []
    for (const luan of [false, true]) {
      const p = n + (luan ? 1 : 0)
      const times = p / tam
      if (Number.isInteger(times) && times >= 2 && times <= MAX_TIMES) candidatos.push({ tam, luan, times, jogadores: n, sobram: 0 })
    }
    // An even number of teams (Luan's rule: an odd list, he plays), then no byes, then Luan out.
    candidatos.sort((a, b) => (a.times % 2) - (b.times % 2) || potencia(b.times) - potencia(a.times) || a.luan - b.luan)
    if (candidatos[0]) opcoes.push(candidatos[0])
    else if (n > MAX_TIMES * tam) opcoes.push({ tam, luan: false, times: MAX_TIMES, jogadores: MAX_TIMES * tam, sobram: n - MAX_TIMES * tam })
  }
  const PREFERE = { 2: 0, 1: 1, 3: 2 }
  return opcoes
    .map((o) => ({ ...o, partidas: o.times - 1, tipo: o.times === 2 ? "partida" : "torneio" }))
    .sort((a, b) => (a.times === 2 ? 0 : 1) - (b.times === 2 ? 0 : 1) || a.sobram - b.sobram || potencia(b.times) - potencia(a.times) || PREFERE[a.tam] - PREFERE[b.tam])
}

/** The format `pedido` ({ tam }) names among the ones `n` viewers allow, or null. */
export const formatoDe = (n, pedido) => formatos(n).find((o) => o.tam === Number(pedido?.tam)) ?? null

/** A 32-bit seed's numbers in [0, 1) (mulberry32). */
export function aleatorio(semente) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function embaralhar(lista, r) {
  const l = [...lista]
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[l[i], l[j]] = [l[j], l[i]]
  }
  return l
}

/** The bracket's first-round order for `s` slots (a power of two): 0 v s−1, so the first drawn meet the byes. */
function ordem(s) {
  let l = [0]
  while (l.length < s) l = l.flatMap((x) => [x, l.length * 2 - 1 - x])
  return l
}

/**
 * The matches for `t` teams: { id "r-k", rodada, a, b (team indexes, null while unknown), vencedor (a team index or
 * null), bye }. Two teams are one match; more, a bracket where the first round's byes are already decided.
 */
export function chave(t) {
  const s = acima(t)
  const seeds = ordem(s)
  const partidas = []
  for (let k = 0; k < s / 2; k++) {
    const a = seeds[2 * k] < t ? seeds[2 * k] : null
    const b = seeds[2 * k + 1] < t ? seeds[2 * k + 1] : null
    partidas.push({ id: `0-${k}`, rodada: 0, a, b, vencedor: b === null ? a : a === null ? b : null, bye: a === null || b === null })
  }
  for (let r = 1, n = s / 4; n >= 1; r++, n /= 2) for (let k = 0; k < n; k++) partidas.push({ id: `${r}-${k}`, rodada: r, a: null, b: null, vencedor: null, bye: false })
  return levar(partidas)
}

// Each decided match's winner into its place in the next round (and an undecided one's place emptied).
function levar(partidas) {
  const por = new Map(partidas.map((p) => [p.id, p]))
  for (const p of partidas) {
    if (p.rodada === 0) continue
    const [r, k] = [p.rodada, Number(p.id.split("-")[1])]
    p.a = por.get(`${r - 1}-${2 * k}`)?.vencedor ?? null
    p.b = por.get(`${r - 1}-${2 * k + 1}`)?.vencedor ?? null
  }
  return partidas
}

/** The match a match's winner goes to, or null for the final. */
function seguinte(partidas, id) {
  const [r, k] = id.split("-").map(Number)
  return partidas.find((p) => p.id === `${r + 1}-${Math.floor(k / 2)}`) ?? null
}

/** The final, the match no other feeds. */
const final = (partidas) => partidas.reduce((f, p) => (p.rodada > f.rodada ? p : f), partidas[0])

/** Each player's value for balancing (their rank's, the known ones' median for whoever has none), or null under two known. */
export function valores(logins, ranks) {
  const de = (l) => valorDe(ranks?.[l]?.rank ?? ranks?.[l])
  const conhecidos = logins.map(de).filter((v) => v !== null).sort((a, b) => a - b)
  if (conhecidos.length < 2) return null
  const m = conhecidos.length
  const mediana = m % 2 ? conhecidos[(m - 1) / 2] : (conhecidos[m / 2 - 1] + conhecidos[m / 2]) / 2
  return Object.fromEntries(logins.map((l) => [l, de(l) ?? mediana]))
}

/**
 * How uneven teams are, for `lugares` (logins, team t in places t·tam … t·tam+tam−1): the rank gap of each first-round
 * match, and for a bracket of teams of 2 or 3 also the gap between the strongest and the weakest team.
 */
export function desequilibrio(lugares, tam, times, v, primeira = chave(times).filter((p) => p.rodada === 0)) {
  const soma = []
  for (let t = 0; t < times; t++) {
    let x = 0
    for (let j = 0; j < tam; j++) x += v[lugares[t * tam + j]]
    soma.push(x)
  }
  let c = 0
  for (const p of primeira) if (p.a !== null && p.b !== null) c += Math.abs(soma[p.a] - soma[p.b])
  if (tam > 1 && times > 2) c += Math.max(...soma) - Math.min(...soma)
  return c
}

/** The players split into teams as evenly as the search finds (random restarts, swaps), one of the near-best at random. */
function equilibrar(jogadores, tam, times, v, r) {
  const primeira = chave(times).filter((p) => p.rodada === 0)
  const custo = (a) => desequilibrio(a, tam, times, v, primeira)
  const achados = []
  for (let k = 0; k < TENTATIVAS; k++) {
    const a = embaralhar(jogadores, r)
    let c = custo(a)
    for (let melhorou = true; melhorou; ) {
      melhorou = false
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++) {
          if (Math.floor(i / tam) === Math.floor(j / tam)) continue
          ;[a[i], a[j]] = [a[j], a[i]]
          const n = custo(a)
          if (n < c - 1e-9) {
            c = n
            melhorou = true
          } else [a[i], a[j]] = [a[j], a[i]]
        }
    }
    achados.push({ a, c })
  }
  const melhor = Math.min(...achados.map((x) => x.c))
  const bons = achados.filter((x) => x.c <= melhor + FOLGA + 1e-9)
  return bons[Math.floor(r() * bons.length)].a
}

/**
 * A draw: `inscritos` ({ login, nome }) shuffled by `semente` and the format's players taken (Luan, `dono`, among them
 * when he plays); then the teams, balanced by `ranks` ({ login: { rank } }) unless `equilibrar` is false or under two
 * ranks are known, else in the order drawn; each named after its first viewer and coloured in CORES' order; and the
 * matches. `ordem` is the order the roulette shows them in, a place of each team in turn (the first of every team,
 * then the second…); whoever wasn't taken is in `fora`; `ranks` the players' known ranks.
 */
export function sortear(inscritos, formato, semente, dono, agora = new Date(), ranks = {}, equilibrar_ = true) {
  const r = aleatorio(semente)
  const misturados = embaralhar(inscritos, r)
  const escolhidos = misturados.slice(0, formato.jogadores)
  const fora = misturados.slice(formato.jogadores)
  let lugares = escolhidos.map((i) => i.login)
  if (formato.luan) lugares.splice(Math.floor(r() * (lugares.length + 1)), 0, dono)
  const v = equilibrar_ ? valores(lugares, ranks) : null
  if (v) lugares = equilibrar(lugares, formato.tam, formato.times, v, r)
  const nomes = Object.fromEntries([...escolhidos.map((i) => [i.login, i.nome]), ...(formato.luan ? [[dono, "Luan"]] : [])])
  const times = []
  for (let i = 0; i < formato.times; i++) {
    const logins = lugares.slice(i * formato.tam, (i + 1) * formato.tam)
    const capitao = logins.find((l) => l !== dono) ?? logins[0]
    times.push({ nome: formato.tam === 1 ? nomes[capitao] : `Time ${nomes[capitao]}`, cor: CORES[i % CORES.length].id, logins, capitao })
  }
  const ordemDoSorteio = []
  for (let j = 0; j < formato.tam; j++) for (const t of times) ordemDoSorteio.push(t.logins[j])
  const conhecidos = Object.fromEntries(lugares.map((l) => [l, ranks?.[l]?.rank]).filter(([, id]) => rankDe(id)))
  return {
    id: `${agora.toISOString()}#${semente}`,
    em: agora.toISOString(),
    revela: new Date(+agora + revelacao(ordemDoSorteio.length)).toISOString(),
    semente,
    formato: { tam: formato.tam, luan: formato.luan, times: formato.times, tipo: formato.times === 2 ? "partida" : "torneio" },
    inscritos: inscritos.map(({ login, nome }) => ({ login, nome })),
    ordem: ordemDoSorteio,
    nomes,
    times,
    partidas: chave(formato.times),
    fora: fora.map((i) => i.login),
    ranks: conhecidos,
    equilibrado: !!v,
    campeao: null,
  }
}

/**
 * The winner of a match: `lado` "a" or "b". Returns { sorteio, ganhadores } (the winning team's logins) or { erro }.
 * The winner goes on to the next round; the final's is the champion.
 */
export function vencer(sorteio, id, lado) {
  const partidas = structuredClone(sorteio.partidas)
  const p = partidas.find((x) => x.id === id)
  if (!p) return { erro: "Essa partida não existe." }
  if (p.a === null || p.b === null) return { erro: "Essa partida ainda não tem os dois times." }
  if (p.vencedor !== null) return { erro: "Essa partida já tem vencedor." }
  if (lado !== "a" && lado !== "b") return { erro: "Diz qual time venceu." }
  p.vencedor = p[lado]
  levar(partidas)
  const campeao = final(partidas).vencedor
  return { sorteio: { ...sorteio, partidas, campeao }, ganhadores: sorteio.times[p.vencedor].logins }
}

/**
 * Takes a match's winner back (a click on the wrong team), while the match after it hasn't been decided. Returns
 * { sorteio, ganhadores } (whose Σ go back) or { erro }.
 */
export function desfazer(sorteio, id) {
  const partidas = structuredClone(sorteio.partidas)
  const p = partidas.find((x) => x.id === id)
  if (!p || p.vencedor === null || p.bye) return { erro: "Essa partida não tem vencedor pra desfazer." }
  if (seguinte(partidas, id)?.vencedor != null) return { erro: "A partida seguinte já tem vencedor: desfaz ela primeiro." }
  const ganhadores = sorteio.times[p.vencedor].logins
  p.vencedor = null
  levar(partidas)
  return { sorteio: { ...sorteio, partidas, campeao: null }, ganhadores }
}

/** Whether any real match of the draw has been decided (a redraw is fair only before that). */
const comecou = (sorteio) => sorteio.partidas.some((p) => !p.bye && p.vencedor !== null)

/** A name as typed in the chat: one line, no @ in front, at most NOME_MAX characters. */
export function limparNome(texto) {
  return String(texto ?? "")
    .replace(/[\p{C}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^@+/, "")
    .slice(0, NOME_MAX)
    .trim()
}

/** The colour a word in the chat names (any case, with or without accents), or null. */
export const corDe = (texto) => CORES.find((c) => semAcento(texto) === c.id) ?? null

/** An empty state for `dia`. */
const vazio = (dia) => ({ versao: 0, dia, inscritos: [], sorteio: null, anteriores: [], ranks: {} })

/** The state as of `agora`: a new day (Brasília's) starts with an empty list; the ranks stay. */
export function hoje(estado, agora = new Date()) {
  const dia = diaDe(agora)
  if (!estado) return vazio(dia)
  const e = estado.ranks ? estado : { ...estado, ranks: {} }
  if (e.dia === dia) return e
  return { ...e, dia, inscritos: [] }
}

/** Someone's rank (an id of rank-rl.mjs, or null to forget it), said in the chat (`de` "chat") or set in the dock. */
export function definirRank(estado, login, id, de, agora = new Date()) {
  const ranks = { ...estado.ranks }
  if (id === null) delete ranks[login]
  else ranks[login] = { rank: id, de, em: agora.toISOString() }
  return { estado: { ...estado, ranks } }
}

/** Someone onto the list: { estado, codigo: "entrou" | "ja" | "cheia" }. */
export function inscrever(estado, login, nome, agora = new Date()) {
  if (estado.inscritos.some((i) => i.login === login)) return { estado, codigo: "ja" }
  if (estado.inscritos.length >= MAX_INSCRITOS) return { estado, codigo: "cheia" }
  return { estado: { ...estado, inscritos: [...estado.inscritos, { login, nome, em: agora.toISOString() }] }, codigo: "entrou" }
}

/** Someone off the list: { estado, codigo: "saiu" | "nao" }. */
export function desinscrever(estado, login) {
  if (!estado.inscritos.some((i) => i.login === login)) return { estado, codigo: "nao" }
  return { estado: { ...estado, inscritos: estado.inscritos.filter((i) => i.login !== login) }, codigo: "saiu" }
}

/** The draw on screen and its teams, unless it's over. */
const aberto = (estado) => (estado.sorteio && estado.sorteio.campeao === null ? estado.sorteio : null)

/**
 * A team's name, by its first drawn viewer (`login`) or by Luan (`time`, its index): { estado, codigo, time }.
 * codigo: "ok" | "sem-sorteio" | "nao-capitao" | "vazio" | "filtro".
 */
export function nomear(estado, { login, time }, texto) {
  const s = aberto(estado)
  if (!s) return { estado, codigo: "sem-sorteio" }
  const t = time ?? s.times.findIndex((x) => x.capitao === login)
  if (!s.times[t]) return { estado, codigo: "nao-capitao" }
  const nome = limparNome(texto)
  if (!nome) return { estado, codigo: "vazio", time: t }
  if (filtrar(nome).sujo) return { estado, codigo: "filtro", time: t }
  const times = s.times.map((x, i) => (i === t ? { ...x, nome } : x))
  return { estado: { ...estado, sorteio: { ...s, times } }, codigo: "ok", time: t }
}

/**
 * A team's colour, like `nomear`: { estado, codigo, time, cor, de }. codigo: "ok" | "sem-sorteio" | "nao-capitao" |
 * "vazio" (no colour named, or one not in CORES) | "ocupada" (another team's: `de` is its index).
 */
export function colorir(estado, { login, time }, texto) {
  const s = aberto(estado)
  if (!s) return { estado, codigo: "sem-sorteio" }
  const t = time ?? s.times.findIndex((x) => x.capitao === login)
  if (!s.times[t]) return { estado, codigo: "nao-capitao" }
  const cor = corDe(texto)
  if (!cor) return { estado, codigo: "vazio", time: t }
  const de = s.times.findIndex((x, i) => i !== t && x.cor === cor.id)
  if (de >= 0) return { estado, codigo: "ocupada", time: t, cor, de }
  const times = s.times.map((x, i) => (i === t ? { ...x, cor: cor.id } : x))
  return { estado: { ...estado, sorteio: { ...s, times } }, codigo: "ok", time: t, cor }
}

/** The colours no other team has, as a list for the chat. */
const livres = (s, t) => CORES.filter((c) => !s.times.some((x, i) => i !== t && x.cor === c.id)).map((c) => c.nome)

// --- The table ----------------------------------------------------------------------------------------------------

/**
 * Reads the state, changes it with `fn` (which returns { estado, ... } or { erro }) and writes it if nobody wrote it
 * since; a clash reads again, up to five times. Returns what `fn` returned, with the state as written.
 */
export async function mudar(tabela, fn, agora = new Date()) {
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const lido = await tabela.ler()
    const antes = lido?.versao ?? null
    const r = fn(hoje(lido, agora))
    if (r.erro || r.estado === undefined) return r
    if (r.estado === lido) return r
    const estado = { ...r.estado, versao: (antes ?? 0) + 1 }
    if (await tabela.gravar(estado, antes)) return { ...r, estado }
  }
  throw new Error("pareamento: muitas escritas ao mesmo tempo")
}

/** What the scene, the dock and anyone may see: the list (its names), the formats it allows and the draw. */
export function publico(estado, agora = new Date()) {
  const e = hoje(estado, agora)
  // The ranks of whoever is on the list or in the draw, and of Luan, who may play.
  const quem = new Set([...e.inscritos.map((i) => i.login), ...(e.sorteio?.ordem ?? []), ...(e.sorteio?.inscritos ?? []).map((i) => i.login)])
  const ranks = Object.fromEntries(Object.entries(e.ranks).filter(([l]) => quem.has(l) || l === DONO_PADRAO).map(([l, x]) => [l, x.rank]))
  return {
    dia: e.dia,
    inscritos: e.inscritos.map(({ login, nome }) => ({ login, nome })),
    ranks,
    formatos: formatos(e.inscritos.length),
    minimo: MINIMO,
    sorteio: e.sorteio,
    cores: CORES,
    sigmaVitoria: SIGMA_VITORIA,
  }
}

const exibido = (login, nome) => {
  const n = String(nome ?? "").trim().replace(/^@/, "")
  return n.toLowerCase() === login ? n : login
}
// "do Time Fulano", but "de Fulano" for a 1v1's team, which is a person.
const doTime = (s, t) => (s.formato.tam === 1 ? `de ${s.times[t].nome}` : `do ${s.times[t].nome}`)

/**
 * The chat bot's commands (StreamElements' customapi, GET /<comando>.txt?login=&nome=&texto=): the answer, a line of
 * chat. `comando` is "jogar", "sair", "time", "cor" or "rank". The Discord server's /jogar, /sair, /time, /cor and
 * /rank come the same way (the profile API calls these routes with &de=discord).
 */
export async function comandoDoChat(tabela, comando, q, dono, agora = new Date()) {
  const login = String(q.login ?? "").trim().replace(/^@/, "").toLowerCase()
  if (!LOGIN.test(login)) return "Não deu pra saber quem mandou. Tenta de novo."
  const nome = exibido(login, q.nome)
  // The hints name the command as typed where it came from: "!time" in Twitch's chat, "/time" on Discord.
  const c = q.de === "discord" ? "/" : "!"
  if (comando === "jogar") {
    if (login === dono) return "Eu entro quando precisar pra fechar os times."
    const r = await mudar(tabela, (e) => inscrever(e, login, nome, agora), agora)
    const n = r.estado.inscritos.length
    if (r.codigo === "cheia") return `A lista do sorteio está cheia (${MAX_INSCRITOS}).`
    const falta = n < MINIMO ? ` Com ${MINIMO} sai partida privada; até lá, a gente joga casual.` : ""
    return (r.codigo === "ja" ? `${nome} já está no sorteio. Na lista: ${n}.` : `${nome} entrou no sorteio. Na lista: ${n}.`) + falta
  }
  if (comando === "sair") {
    const r = await mudar(tabela, (e) => desinscrever(e, login), agora)
    return r.codigo === "nao" ? `${nome} não estava no sorteio.` : `${nome} saiu do sorteio. Na lista: ${r.estado.inscritos.length}.`
  }
  const texto = q.texto ?? ""
  if (comando === "rank") {
    const exemplo = `${c}rank ouro 2, ${c}rank diamante 3, ${c}rank gc 1 ou ${c}rank ssl`
    const lido = lerRank(texto)
    if (lido.erro === "vazio") {
      const atual = rankDe(hoje(await tabela.ler(), agora).ranks[login]?.rank)
      return atual ? `${nome} está como ${atual.nome} no sorteio. Pra mudar: ${c}rank e o seu rank de 2v2.` : `Manda o seu rank de 2v2 pro sorteio equilibrar os times: ${exemplo}.`
    }
    if (lido.erro === "numero") return `${lido.tier} quanto? Manda o número também: ${c}rank ${lido.atalho} 2.`
    if (lido.erro) return `Não entendi esse rank. Manda assim: ${exemplo}.`
    await mudar(tabela, (e) => definirRank(e, login, lido.id, q.de === "discord" ? "discord" : "chat", agora), agora)
    return `${nome}: ${rankDe(lido.id).nome}, anotado pro sorteio.`
  }
  const r = await mudar(tabela, (e) => (comando === "time" ? nomear(e, { login }, texto) : colorir(e, { login }, texto)), agora)
  const s = r.estado.sorteio
  if (r.codigo === "sem-sorteio") return "Nenhum time sorteado agora."
  if (r.codigo === "nao-capitao") return comando === "time" ? "Quem escolhe o nome é o primeiro sorteado de cada time." : "Quem escolhe a cor é o primeiro sorteado de cada time."
  if (comando === "time") {
    if (r.codigo === "vazio") return `Pra dar nome ao seu time: ${c}time e o nome.`
    if (r.codigo === "filtro") return "Esse nome não passou no filtro. Tenta outro."
    return `Agora o time de ${nome} é “${s.times[r.time].nome}”.`
  }
  if (r.codigo === "vazio") return `Pra escolher a cor do seu time: ${c}cor e uma destas: ${livres(s, r.time).join(", ")}.`
  if (r.codigo === "ocupada") return `${r.cor.nome[0].toUpperCase() + r.cor.nome.slice(1)} já é ${doTime(s, r.de)}. Livres: ${livres(s, r.time).join(", ")}.`
  return `${s.times[r.time].nome} agora joga de ${r.cor.nome}.`
}

/**
 * The dock's actions (POST /pareamento with the stream's key): { acao, ... }. Returns [status, body]; on success the
 * body is the public state. Winning a match gives its viewers SIGMA_VITORIA Σ (`tabela.somar`), taking it back takes
 * them back.
 */
export async function acaoDoDock(tabela, corpo, dono, agora = new Date(), semente = () => randomInt(2 ** 32)) {
  const acao = corpo?.acao
  let mexer = null
  const fn = (e) => {
    const s = e.sorteio
    switch (acao) {
      case "adicionar": {
        const login = String(corpo.login ?? "").trim().replace(/^@/, "").toLowerCase()
        if (!LOGIN.test(login) || login === dono) return { erro: "Esse login não vale." }
        const r = inscrever(e, login, exibido(login, corpo.nome) || login, agora)
        return r.codigo === "cheia" ? { erro: "A lista está cheia." } : r
      }
      case "tirar":
        return desinscrever(e, String(corpo.login ?? ""))
      case "limpar":
        return { estado: { ...e, inscritos: [] } }
      case "sortear":
      case "refazer": {
        const refazer = acao === "refazer"
        if (refazer && !s) return { erro: "Nenhum sorteio pra refazer." }
        if (refazer && comecou(s)) return { erro: "Esse sorteio já tem partida decidida: encerra ele e sorteia de novo." }
        if (!refazer && aberto(e)) return { erro: "Ainda tem um sorteio na tela: encerra ele antes." }
        const tirar = new Set(Array.isArray(corpo.tirar) ? corpo.tirar : [])
        // A redraw draws again from the same list, minus whoever Luan took out (someone who left).
        const lista = (refazer ? s.inscritos : e.inscritos).filter((i) => !tirar.has(i.login))
        // A redraw keeps the team size when the shorter list still allows it, else takes the suggestion.
        const formato = formatoDe(lista.length, corpo.formato) ?? (refazer ? formatos(lista.length)[0] : null)
        if (!formato && !refazer && lista.length < MINIMO) return { erro: `Com menos de ${MINIMO} na lista é casual: o sorteio começa com ${MINIMO}.` }
        if (!formato) return { erro: refazer ? "Sobrou gente de menos pra sortear." : "Esse formato não fecha com essa lista." }
        const novo = sortear(lista, formato, semente(), dono, agora, e.ranks, corpo.equilibrar !== false)
        const tirados = new Set(novo.ordem)
        // Whoever was drawn is off the list; whoever wasn't (a list too long) stays for the next.
        const inscritos = e.inscritos.filter((i) => !tirados.has(i.login))
        // A redraw puts back on the list whoever the first draw had taken and this one doesn't.
        const devolvidos = refazer ? s.ordem.filter((l) => l !== dono && !tirados.has(l) && !tirar.has(l) && !inscritos.some((i) => i.login === l)) : []
        const voltam = devolvidos.map((l) => ({ login: l, nome: s.nomes[l] ?? l, em: agora.toISOString() }))
        const anteriores = !refazer && s ? [resumo(s), ...e.anteriores].slice(0, ANTERIORES) : e.anteriores
        return { estado: { ...e, inscritos: [...inscritos, ...voltam], sorteio: novo, anteriores } }
      }
      case "vencer":
      case "desfazer": {
        if (!s) return { erro: "Nenhum sorteio agora." }
        const r = acao === "vencer" ? vencer(s, String(corpo.partida), corpo.lado) : desfazer(s, String(corpo.partida))
        if (r.erro) return r
        mexer = { logins: r.ganhadores.filter((l) => l !== dono), n: acao === "vencer" ? SIGMA_VITORIA : -SIGMA_VITORIA }
        return { estado: { ...e, sorteio: r.sorteio } }
      }
      case "nomear":
      case "colorir": {
        const t = Number(corpo.time)
        const r = acao === "nomear" ? nomear(e, { time: t }, corpo.nome) : colorir(e, { time: t }, corpo.cor)
        if (r.codigo === "ok") return r
        return { erro: { "sem-sorteio": "Nenhum sorteio aberto.", "nao-capitao": "Esse time não existe.", vazio: acao === "nomear" ? "Escreve um nome." : "Escolhe uma das cores.", filtro: "Esse nome não passou no filtro.", ocupada: "Essa cor já é de outro time." }[r.codigo] }
      }
      case "rank": {
        const login = String(corpo.login ?? "").trim().replace(/^@/, "").toLowerCase()
        if (!LOGIN.test(login)) return { erro: "Esse login não vale." }
        const id = corpo.rank === null || corpo.rank === "" ? null : String(corpo.rank)
        if (id !== null && !rankDe(id)) return { erro: "Esse rank não existe." }
        return definirRank(e, login, id, "painel", agora)
      }
      // Nothing changes: the dock asks for the draw to go to the Discord server once its roulette is over (index.mjs).
      case "discord":
        return { estado: e }
      case "encerrar":
        if (!s) return { erro: "Nenhum sorteio pra encerrar." }
        return { estado: { ...e, sorteio: null, anteriores: [resumo(s), ...e.anteriores].slice(0, ANTERIORES) } }
      default:
        return { erro: "Ação desconhecida." }
    }
  }
  const r = await mudar(tabela, fn, agora)
  if (r.erro) return [400, { erro: r.erro }]
  if (mexer?.logins.length) await tabela.somar(mexer.logins, mexer.n)
  return [200, publico(r.estado, agora)]
}

// --- The Discord server ------------------------------------------------------------------------------------------

// What may change the draw the Discord server shows: the dock's actions on it and the chat's !time and !cor.
export const AVISAM = new Set(["sortear", "refazer", "vencer", "desfazer", "nomear", "colorir", "discord", "time", "cor"])

/**
 * What the profile API is told after `acao` (POST /canal/discord/pareamento, which posts the draw in #rocket-league
 * and keeps that message in step): { sorteio, sigmaVitoria }, or null when there's nothing to say yet: no draw open,
 * or its roulette still playing on the live (the dock asks again when it's over, the "discord" action).
 */
export function paraODiscord(acao, estado, agora = new Date()) {
  const s = estado?.sorteio
  if (!AVISAM.has(acao) || !s || +agora < Date.parse(s.revela ?? s.em)) return null
  return { sorteio: s, sigmaVitoria: SIGMA_VITORIA }
}

/** A draw as kept among the earlier ones: who played and who won. */
const resumo = (s) => ({ id: s.id, formato: s.formato, times: s.times.map(({ nome, logins }) => ({ nome, logins })), campeao: s.campeao })
