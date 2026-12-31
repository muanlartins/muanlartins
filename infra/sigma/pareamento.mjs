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
// Each team's first drawn viewer names it (!time) and picks its colours (!cor), Rocket League's (PALETA: the Sorteio
// scene shows the grid with its codes, the dock picks from it); winning a match gives every
// viewer of the team SIGMA_VITORIA Σ. Once drawn, the teams are Luan's to change from the dock (2026-12-04): names,
// colours, a player swapped for someone else or for one of another team (`substituir`), and the same teams again once
// it's over (`revanche`).
//
// Who is who in the game (Luan, 2026-12-05, in an MD3: "o DirectLion5518 é o paulinhogc8, e eu não consegui adaptar
// o nome dele"): each game's in-game names are matched to the drawn logins by lados-do-jogo.js, loosely, and by
// aliados.json, which only a release changes. `nicks` ({ in-game name: login }) is the dock's own map, kept across
// days like `ranks` and set from the dock mid-live (the "nick" action): the dock and the Campeonato scene read it with
// the state (`publico`) and trust it over any loose match.
//
// The chat bets on the matches too (the bolão, 2026-12-11, the RLCS co-stream's brought over): `!palpite azul 2-1`,
// read by the stand and sent here (`palpitar`), kept in the draw; its leaders get PREMIO_BOLAO Σ when it's over.
//
// Anything the automatic gets wrong, Luan fixes by hand (2026-12-12, after the 12-11 tournament): players moved, taken
// out or put in, two teams' places in the bracket swapped, a game's score turned round, a missing game put in its place,
// a game moved to its match, a walkover mid-series; and every dock action that changes the draw can be taken back with
// its Σ (`historico`, `voltar`).
//
// Beyond the bracket (2026-12-29; Luan: "melhorar o chaveamento de torneios incompletos… mais liberdade pra fazer os
// pareamentos e mini torneios"): a draw has a style (torneio.js: knockout with or without the best losers back, everyone
// against everyone, groups, winner stays, the rodízio where each plays for themselves), may put whoever is left over in
// the teams as reserves and fix who goes in which team, and Luan changes it once drawn: another style with the same
// teams, one team more or less.
//
// Or no draw at all (2026-12-31; Luan: "montar um time manualmente do início ao fim, bem como colocar times
// desbalanceados (tipo 2v4)"): `montar` takes the teams as he made them, anyone in them (on the list or not), each of
// 1 to MAX_POR_TIME players, and everything after is as in a draw (`formato.livre`, its sizes in `tamanhos`).
//
// Everything lives in one item of the Σ table, ITEM, written only if nobody wrote it since it was read (`versao`), so two
// !jogar at once both land (`mudar` reads again and retries). The functions below are pure but `mudar` and the routes,
// which take the table as { ler, gravar, somar } (index.mjs gives them DynamoDB; the tests a Map).

import { randomInt } from "node:crypto"
import { LOGIN } from "./comum/http.mjs"
import { filtrar } from "./filtro.mjs"
import { idDe, jogadoresDoJogo } from "./disputas.mjs"
import { lerRank, rankDe, valorDe } from "./rank-rl.mjs"
import * as T from "./torneio.mjs"
import { ESTILOS, TERCEIRO, acima, apurar, chave, comecou, descrever, estiloDe, montarPartidas, pronta, vitorias } from "./torneio.mjs"

export { TERCEIRO, chave, vitorias }

export const ITEM = "#pareamento"
export const TAMANHOS = [1, 2, 3]
export const MAX_TIMES = 16
export const MAX_INSCRITOS = 64
// The fewest on the list for a private match: under it, casuals with Luan.
export const MINIMO = 3
export const SIGMA_VITORIA = 5
// A match can be a series, best of 1, 3, 5 or 7 games (Luan, 2026-12-04: "MD3 e MD5 (ou MDX)", for a single match
// too); Σ goes to the series' winner.
export const SERIES = [1, 3, 5, 7]
const serieDe = (n) => (SERIES.includes(Number(n)) ? Number(n) : 1)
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
// An in-game name, as Rocket League allows it (and as disputas.mjs keeps it); the map's ceiling, so the public state
// every overlay polls stays small (the oldest go first).
const NICK_MAX = 32
export const NICKS_MAX = 300
// The teams' colours are Rocket League's own (Luan, 2026-12-05: "tem que mimicar as cores do Rocket League", as he
// sets them by hand in the private match the captains chose them for): its pickers' swatches, sampled from his prints
// of the game, 15 columns (the greys, then the hues round the wheel) by 7 rows. The primary colour takes the top six
// rows, the accent all seven (the seventh, the darkest, has the black). A colour's id is its code on the grid, the
// column's letter and the row's number ("J4" is the blue), which the chat types (!cor J4, or J4 A7 for the accent too)
// and Luan finds in the game. Ids are kept in the draws: never change one. Each: { id, nome, hex, coluna, linha,
// primaria }.
const GRADE = [
  ["#e5e5e5", "#ff7f7f", "#ff9f7f", "#ffcf7f", "#efff7f", "#afff7f", "#7fff7f", "#7fffb2", "#7fe9ff", "#7fb0ff", "#7f88ff", "#ae7fff", "#e57fff", "#ff7fd0", "#ff7f94"],
  ["#bfbfbf", "#ff5959", "#ff8259", "#ffc059", "#eaff59", "#97ff59", "#59ff59", "#59ff9b", "#59e3ff", "#5998ff", "#5964ff", "#9659ff", "#dd59ff", "#ff59c2", "#ff5974"],
  ["#999999", "#ff3232", "#ff6532", "#ffb232", "#e5ff32", "#7fff32", "#32ff32", "#32ff84", "#32dcff", "#3281ff", "#3240ff", "#7d32ff", "#d632ff", "#ff32b4", "#ff3255"],
  ["#666666", "#ff0000", "#ff3f00", "#ff9f00", "#dfff00", "#5fff00", "#00ff00", "#00ff66", "#00d4ff", "#0061ff", "#0011ff", "#5d00ff", "#cc00ff", "#ff00a1", "#ff002a"],
  ["#3f3f3f", "#b20000", "#b22c00", "#b26f00", "#9cb200", "#42b200", "#00b200", "#00b247", "#0094b2", "#0044b2", "#000bb2", "#4100b2", "#8e00b2", "#b20071", "#b2001d"],
  ["#262626", "#660000", "#661900", "#663f00", "#596600", "#266600", "#006600", "#006628", "#005466", "#002766", "#000666", "#250066", "#510066", "#660040", "#660011"],
  ["#050505", "#330000", "#330c00", "#331f00", "#2c3300", "#133300", "#003300", "#003314", "#002a33", "#001333", "#000333", "#120033", "#280033", "#330020", "#330008"],
]
const LETRAS = "ABCDEFGHIJKLMNO"
const COLUNAS = [null, "vermelho", "tangerina", "laranja", "amarelo", "lima", "verde", "menta", "ciano", "azul", "anil", "roxo", "magenta", "rosa", "carmim"]
const CINZAS = ["branco", "cinza claro", "cinza", "cinza escuro", "grafite", "chumbo", "preto"]
const TONS = [" pastel", " bem claro", " claro", "", " escuro", " bem escuro", " quase preto"]
const LINHAS_PRIMARIA = 6
export const PALETA = GRADE.flatMap((cores, linha) =>
  cores.map((hex, coluna) => ({
    id: `${LETRAS[coluna]}${linha + 1}`,
    nome: coluna ? COLUNAS[coluna] + TONS[linha] : CINZAS[linha],
    hex,
    coluna,
    linha,
    primaria: linha < LINHAS_PRIMARIA,
  })),
)
// Until 2026-12-05 a team had one of eight named colours: the draws from then keep those ids, which read as these cells.
const ANTIGAS = { azul: "J4", laranja: "D4", verde: "G5", roxo: "L4", amarelo: "E4", rosa: "N4", vermelho: "B4", ciano: "I4" }
/** A colour by its id, an old one's too, or null. */
export const corPorId = (id) => PALETA.find((c) => c.id === (ANTIGAS[id] ?? id)) ?? null
// The eight a draw gives its teams in turn (the first two are the game's own sides, blue and orange), each with a
// darker accent of its own hue.
export const CORES = ["J4", "D4", "G5", "L4", "E4", "N4", "B4", "I4"].map(corPorId)
const detalheDe = (cor) => `${cor.id[0]}${Math.min(GRADE.length, cor.linha + 3)}`

// The most teams a draw is suggested with (more, only when Luan picks it).
const SUGERE_ATE = 8
const semAcento = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim()
const diaDe = (t) => new Date(t).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" })

/**
 * Every format `n` viewers allow (none under MINIMO): teams of `tam` (TAMANHOS), 2 to MAX_TIMES of them, and Luan in
 * or not; whoever the format doesn't take stays on the list, drawn out at random (Luan, 2026-12-04: "mesmo que tenham
 * se inscrito 7 pessoas, colocar pra fazer um time 3x3 e uma pessoa fica sorteada de fora"). Luan may play in a
 * single match or, since 2026-12-11 (he couldn't join a 2v2 bracket on the live), in a tournament, where he only
 * watches the matches he isn't in; formatos never suggests a tournament with him. Each: { tam, luan, times, jogadores
 * (viewers who play), sobram (left on the list), partidas, tipo: "partida" | "torneio" }.
 */
export function escolhas(n) {
  const opcoes = []
  if (!Number.isInteger(n) || n < MINIMO) return opcoes
  for (const tam of TAMANHOS)
    for (let times = 2; times <= MAX_TIMES; times++)
      for (const luan of [false, true]) {
        const jogadores = tam * times - (luan ? 1 : 0)
        if (jogadores > n) continue
        opcoes.push({ tam, luan, times, jogadores, sobram: n - jogadores, partidas: times - 1, tipo: times === 2 ? "partida" : "torneio" })
      }
  return opcoes
}

/**
 * The formats to suggest for `n` viewers, one per team size, the first the dock's default. What a format wastes is
 * whoever it leaves out and its bracket's byes; the least wasteful first, then a single match, then fewer left out,
 * Luan out, and 2v2 over 1v1 over 3v3. So 6 makes a 3v3, 7 a 3v3 with one drawn out, 8 a 2v2 bracket of four.
 */
export function formatos(n) {
  const todas = escolhas(n)
  const PREFERE = { 2: 0, 1: 1, 3: 2 }
  const perde = (o) => o.sobram + acima(o.times) - o.times
  const ordem = (a, b) => perde(a) - perde(b) || (a.times === 2 ? 0 : 1) - (b.times === 2 ? 0 : 1) || a.sobram - b.sobram || a.luan - b.luan
  // Luan in a tournament only when he picks it, never as the suggestion
  return TAMANHOS.map((tam) => todas.filter((o) => o.tam === tam && o.times <= SUGERE_ATE && !(o.luan && o.times > 2)).sort(ordem)[0])
    .filter(Boolean)
    .sort((a, b) => ordem(a, b) || PREFERE[a.tam] - PREFERE[b.tam])
}

/**
 * The format `pedido` ({ tam, times, luan }) names among the ones `n` viewers allow, or null. A bare { tam } (a dock from
 * before 2026-12-04) is that size's suggestion.
 */
export function formatoDe(n, pedido) {
  const tam = Number(pedido?.tam)
  if (pedido?.estilo && pedido.estilo !== "mata") return comEstilo(n, pedido)
  const f = formatoDaChave(n, pedido, tam)
  return f && pedido?.repescagem && T.repescados(f.times) ? { ...f, repescagem: true } : f
}
function formatoDaChave(n, pedido, tam) {
  if (pedido?.times === undefined) return formatos(n).find((o) => o.tam === tam) ?? null
  return escolhas(n).find((o) => o.tam === tam && o.times === Number(pedido.times) && o.luan === !!pedido.luan) ?? null
}

/** A format of another style (torneio.js's ESTILOS), or null: `times` are the teams, or the rodízio's people (Luan among them). */
function comEstilo(n, pedido) {
  const estilo = String(pedido.estilo)
  const [tam, times, luan] = [Number(pedido.tam), Number(pedido.times), !!pedido.luan]
  if (!Object.hasOwn(ESTILOS, estilo) || n < MINIMO || !Number.isInteger(times) || times < ESTILOS[estilo].min || times > ESTILOS[estilo].max) return null
  if (estilo === "rodizio") {
    const jogadores = times - (luan ? 1 : 0)
    const opcao = tam > 1 && TAMANHOS.includes(tam) && (T.opcoesDoRodizio(times, tam).find((o) => o.cadaUm === Number(pedido.cadaUm)) ?? T.rodizioPadrao(times, tam))
    if (!opcao || jogadores > n) return null
    return { estilo, tam, luan, times, jogadores, sobram: n - jogadores, partidas: opcao.partidas, cadaUm: opcao.cadaUm, tipo: "torneio" }
  }
  const base = escolhas(n).find((o) => o.tam === tam && o.times === times && o.luan === luan)
  if (!base) return null
  const f = { ...base, estilo, ...(estilo === "pontos" && pedido.final ? { final: true } : {}) }
  return { ...f, partidas: montarPartidas(f, times).length }
}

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

/**
 * The 3rd place match (Luan, 2026-12-11, on the live: "disputa de 3º lugar… meu time contra o time duolingo"): the
 * semifinals' losers, in the final's round but never leading anywhere; its winner gets the match's Σ, the champion
 * is still the final's. Added to an open bracket by the dock (`terceiro`), kept by a rematch.
 */
/** Whether the draw still has its 3rd place match to play. */
const terceiroPendente = (s) => !!s?.partidas?.some((p) => p.terceiro && p.vencedor === null)

/** `sorteio` with its 3rd place match (`ligado`) or without it (only before it has a game): { sorteio } or { erro }. */
export function terceiroLugar(sorteio, ligado) {
  const s = structuredClone(sorteio)
  const tem = s.partidas.find((p) => p.terceiro)
  if (!ligado) {
    if (!tem) return { sorteio }
    if (tem.vencedor !== null || tem.jogos?.length) return { erro: "A disputa de 3º lugar já tem jogo: desfaz antes." }
    s.partidas = s.partidas.filter((p) => !p.terceiro)
    apurar(s)
    s.agora = daVez(s)
    return { sorteio: s }
  }
  if (tem) return { sorteio }
  if (!T.porTerceiro(s)) return { erro: "Só tem disputa de 3º lugar com duas semifinais." }
  apurar(s)
  s.agora = daVez(s)
  return { sorteio: s }
}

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

/** `lista` shuffled but for the places in `presos` (a set of indexes), which stay. */
function embaralharSoltos(lista, presos, r) {
  const soltos = embaralhar(lista.filter((_, i) => !presos.has(i)), r)
  return lista.map((x, i) => (presos.has(i) ? x : soltos.shift()))
}

/** The players split into teams as evenly as the search finds (random restarts, swaps), one of the near-best at random. */
function equilibrar(jogadores, tam, times, v, r, primeira = chave(times).filter((p) => p.rodada === 0), presos = new Set()) {
  const custo = (a) => desequilibrio(a, tam, times, v, primeira)
  const achados = []
  for (let k = 0; k < TENTATIVAS; k++) {
    const a = presos.size ? embaralharSoltos(jogadores, presos, r) : embaralhar(jogadores, r)
    let c = custo(a)
    for (let melhorou = true; melhorou; ) {
      melhorou = false
      for (let i = 0; i < a.length; i++)
        for (let j = i + 1; j < a.length; j++) {
          if (Math.floor(i / tam) === Math.floor(j / tam) || presos.has(i) || presos.has(j)) continue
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
 * then the second…); whoever wasn't taken is in `fora`; `ranks` the players' known ranks. `fixos` ({ login: team index })
 * are the ones Luan put in a team by hand: they stay in it, and the balancing moves only the others.
 */
export function sortear(inscritos, formato, semente, dono, agora = new Date(), ranks = {}, equilibrar_ = true, fixos = null) {
  if (formato.estilo === "rodizio") return sortearRodizio(inscritos, formato, semente, dono, agora, ranks)
  const r = aleatorio(semente)
  const misturados = embaralhar(inscritos, r)
  const presos = new Map(Object.entries(fixos ?? {}))
  // Whoever Luan put in a team plays; the rest of the places are drawn.
  const naFrente = presos.size ? [...misturados.filter((i) => presos.has(i.login)), ...misturados.filter((i) => !presos.has(i.login))] : misturados
  const escolhidos = naFrente.slice(0, formato.jogadores)
  const fora = naFrente.slice(formato.jogadores)
  let lugares = escolhidos.map((i) => i.login)
  const parados = new Set() // the places set by hand
  if (presos.size) {
    const soltos = lugares.filter((l) => !presos.has(l))
    if (formato.luan && !presos.has(dono)) soltos.splice(Math.floor(r() * (soltos.length + 1)), 0, dono)
    lugares = Array(formato.tam * formato.times).fill(null)
    for (const [login, time] of presos) {
      let i = time * formato.tam
      while (lugares[i] !== null) i++
      lugares[i] = login
      parados.add(i)
    }
    lugares = lugares.map((l) => l ?? soltos.shift())
  } else if (formato.luan) lugares.splice(Math.floor(r() * (lugares.length + 1)), 0, dono)
  const base = {
    ...(formato.estilo && formato.estilo !== "mata" ? { estilo: formato.estilo } : {}),
    ...(formato.final ? { final: true } : {}),
    ...(formato.repescagem ? { repescagem: true } : {}),
    ...(SERIES.includes(formato.mdFinal) && formato.times > 2 ? { mdFinal: formato.mdFinal } : {}),
    melhorDe: serieDe(formato.melhorDe),
  }
  const partidas = montarPartidas(base, formato.times)
  const v = equilibrar_ ? valores(lugares, ranks) : null
  if (v) lugares = equilibrar(lugares, formato.tam, formato.times, v, r, partidas.filter((p) => p.rodada === 0 || p.grupo), parados)
  // With `reservas`, whoever was left over goes in the teams too, in turn, up to MAX_POR_TIME in each: they take turns.
  const extras = formato.reservas && formato.tam > 1 ? fora.splice(0, formato.times * (MAX_POR_TIME - formato.tam)) : []
  const nomes = Object.fromEntries([...[...escolhidos, ...extras].map((i) => [i.login, i.nome]), ...(formato.luan ? [[dono, "Luan"]] : [])])
  const times = []
  for (let i = 0; i < formato.times; i++) {
    const logins = [...lugares.slice(i * formato.tam, (i + 1) * formato.tam), ...extras.filter((_, k) => k % formato.times === i).map((x) => x.login)]
    const capitao = logins.find((l) => l !== dono) ?? logins[0]
    times.push({ nome: formato.tam === 1 ? nomes[capitao] : `Time ${nomes[capitao]}`, ...coresDe(i), logins, capitao })
  }
  const ordemDoSorteio = []
  for (let j = 0; j < MAX_POR_TIME; j++) for (const t of times) if (t.logins[j]) ordemDoSorteio.push(t.logins[j])
  const tudoAMao = parados.size === lugares.length && !extras.length
  return fechar({
    ...cabecalho(inscritos, semente, agora, tudoAMao ? 0 : ordemDoSorteio.length),
    formato: { tam: formato.tam, luan: formato.luan, times: formato.times, tipo: formato.times === 2 ? "partida" : "torneio", ...base, ...(extras.length ? { reservas: extras.length } : {}) },
    ordem: ordemDoSorteio,
    nomes,
    times,
    partidas,
    fora: fora.map((i) => i.login),
    ranks: ranksDe(ordemDoSorteio, ranks),
    equilibrado: !!v && !tudoAMao,
  })
}

const coresDe = (i) => ({ cor: CORES[i % CORES.length].id, detalhe: detalheDe(CORES[i % CORES.length]) })
const ranksDe = (logins, ranks) => Object.fromEntries(logins.map((l) => [l, ranks?.[l]?.rank]).filter(([, id]) => rankDe(id)))
/** A draw's id, seed and when its roulette is over (`n` people to draw; none, everything set by hand, has no roulette). */
const cabecalho = (inscritos, semente, agora, n) => ({
  id: `${agora.toISOString()}#${semente}`,
  em: agora.toISOString(),
  revela: new Date(+agora + (n ? revelacao(n) : 0)).toISOString(),
  ...(n ? {} : { semRoleta: true }),
  semente,
  inscritos: inscritos.map(({ login, nome }) => ({ login, nome })),
})
/** A draw's state worked out from its matches: the sides, the table, the champion, the match to play. */
function fechar(s) {
  const novo = { ...s, campeao: null, agora: null }
  // How the screens call a format beyond the plain bracket.
  if (estiloDe(novo.formato) !== "mata" || novo.formato.repescagem) novo.formato = { ...novo.formato, descricao: descrever(novo.formato) }
  apurar(novo)
  novo.agora = daVez(novo)
  return novo
}

/**
 * The teams as Luan made them, with no draw (2026-12-31): `times` ([{ nome, jogadores: [{ login, nome }] }], each of 1 to
 * MAX_POR_TIME, sizes as different as he likes), in the order the bracket takes them, and `pedido` the shape as
 * mudarFormato's. Returns { sorteio } or { erro }.
 */
export function montarNaMao(times, pedido, semente, dono, agora = new Date(), ranks = {}) {
  const n = times.length
  if (n < 2) return { erro: "Precisa de pelo menos 2 times." }
  // Two teams are one match, whatever the style.
  const estilo = n === 2 ? "mata" : (pedido?.estilo ?? "mata")
  if (!Object.hasOwn(ESTILOS, estilo) || estilo === "rodizio") return { erro: "Esse formato não dá pra times montados na mão." }
  if (n < ESTILOS[estilo].min || n > ESTILOS[estilo].max) return { erro: `${ESTILOS[estilo].nome} é de ${ESTILOS[estilo].min} a ${ESTILOS[estilo].max} times.` }
  const vazio = times.findIndex((t) => !t.jogadores.length)
  if (vazio >= 0) return { erro: `O time ${vazio + 1} está sem ninguém.` }
  if (times.some((t) => t.jogadores.length > MAX_POR_TIME)) return { erro: `Um time tem no máximo ${MAX_POR_TIME}.` }
  const todos = times.flatMap((t) => t.jogadores)
  if (todos.some((j) => j.login !== dono && !LOGIN.test(j.login))) return { erro: "Tem login que não vale." }
  const repetido = todos.find((j, i) => todos.findIndex((x) => x.login === j.login) !== i)
  if (repetido) return { erro: `${repetido.nome} está em dois times.` }
  const dados = times.map((t) => limparNome(t.nome))
  if (dados.some((x) => x && filtrar(x).sujo)) return { erro: "Tem nome de time que não passou no filtro." }
  const nomes = Object.fromEntries(todos.map((j) => [j.login, j.login === dono ? "Luan" : j.nome || j.login]))
  const tam = Math.max(...times.map((t) => t.jogadores.length))
  const mdFinal = Number(pedido?.mdFinal)
  const formato = {
    tam, luan: dono in nomes, times: n, tipo: n === 2 ? "partida" : "torneio", livre: true,
    ...(estilo !== "mata" ? { estilo } : {}),
    ...(estilo === "pontos" && pedido?.final ? { final: true } : {}),
    ...(estilo === "mata" && pedido?.repescagem && T.repescados(n) ? { repescagem: true } : {}),
    ...(SERIES.includes(mdFinal) && n > 2 ? { mdFinal } : {}),
    melhorDe: serieDe(pedido?.melhorDe),
  }
  const ordem = []
  for (let j = 0; j < tam; j++) for (const t of times) if (t.jogadores[j]) ordem.push(t.jogadores[j].login)
  const s = {
    // Nobody was drawn: no roulette.
    ...cabecalho(todos.filter((j) => j.login !== dono), semente, agora, 0),
    formato,
    ordem,
    nomes,
    times: times.map((t, i) => {
      const logins = t.jogadores.map((j) => j.login)
      const capitao = logins.find((l) => l !== dono) ?? dono
      return { nome: dados[i] || nomePadrao({ formato, nomes }, capitao), ...coresDe(i), logins, capitao }
    }),
    partidas: montarPartidas(formato, n),
    fora: [],
    ranks: ranksDe(ordem, ranks),
    equilibrado: false,
  }
  if (pedido?.terceiro) T.porTerceiro(s)
  return { sorteio: T.medir(fechar(s)) }
}

/** A rodízio's draw (torneio.js): who plays is drawn, then who plays with whom in each match. */
function sortearRodizio(inscritos, formato, semente, dono, agora, ranks) {
  const r = aleatorio(semente)
  const misturados = embaralhar(inscritos, r)
  const escolhidos = misturados.slice(0, formato.jogadores)
  const jogadores = escolhidos.map((i) => i.login)
  if (formato.luan) jogadores.splice(Math.floor(r() * (jogadores.length + 1)), 0, dono)
  const nomes = Object.fromEntries([...escolhidos.map((i) => [i.login, i.nome]), ...(formato.luan ? [[dono, "Luan"]] : [])])
  const s = {
    // With everyone in, there's nothing to draw on the air: straight to the matches.
    ...cabecalho(inscritos, semente, agora, misturados.length > escolhidos.length ? jogadores.length : 0),
    formato: { tam: formato.tam, luan: formato.luan, times: jogadores.length, tipo: "torneio", estilo: "rodizio", cadaUm: formato.cadaUm, melhorDe: serieDe(formato.melhorDe) },
    ordem: jogadores,
    nomes,
    times: jogadores.map((l, i) => ({ nome: nomes[l], ...coresDe(i), logins: [l], capitao: l })),
    partidas: [],
    fora: misturados.slice(formato.jogadores).map((i) => i.login),
    ranks: ranksDe(jogadores, ranks),
    equilibrado: false,
  }
  T.montarRodizio(s, r)
  return fechar(s)
}

/** The games a side needs to win the series. */
const precisa = (p) => Math.ceil((p.melhorDe ?? 1) / 2)
/** Who won the series by its games: "a", "b" or null. */
function ladoVencedor(p) {
  const [va, vb] = vitorias(p)
  return va >= precisa(p) ? "a" : vb >= precisa(p) ? "b" : null
}
/**
 * Who won the series: by its games, else by a walkover Luan gave (`wo`, "a" or "b": 2026-12-12, a team that can't go
 * on mid-series loses it with its games kept), else null.
 */
const resultado = (p) => ladoVencedor(p) ?? (p.wo === "a" || p.wo === "b" ? p.wo : null)

/**
 * Whether a series' games make sense: nobody had won it before its last game (a game after the series was over can't
 * have been played). Returns null, or the line to show.
 */
function serieInvalida(p) {
  const jogos = p.jogos ?? []
  for (let n = 1; n < jogos.length; n++)
    if (ladoVencedor({ ...p, jogos: jogos.slice(0, n) })) return `Assim a série já teria acabado no jogo ${n}: confere os placares ou a série (MD${p.melhorDe ?? 1}).`
  return null
}

/**
 * The match to play now: the one Luan picked (`agora`) while it's still to be decided, else the first undecided one
 * with both teams (by round, then the bracket's order); null when there's none.
 */
export function daVez(sorteio) {
  const ps = sorteio.partidas
  const escolhida = ps.find((p) => p.id === sorteio.agora)
  if (pronta(escolhida) && escolhida.vencedor === null) return escolhida.id
  const ordem = (p, q) => p.rodada - q.rodada || !!q.terceiro - !!p.terceiro || p.id.localeCompare(q.id, "pt", { numeric: true })
  return ps.filter((p) => pronta(p) && p.vencedor === null).sort(ordem)[0]?.id ?? null
}

/**
 * Sets `p`'s winner to `novo` (a team index or null) in `s` (a copy, changed in place): the matches after it start
 * over if the winner changed, the champion and the match to play follow. Returns the Σ to give and take back:
 * [{ time, n }].
 */
function decidir(s, p, novo) {
  const sigma = []
  if (p.vencedor !== novo) {
    if (p.vencedor !== null) sigma.push({ time: p.vencedor, n: -SIGMA_VITORIA })
    p.vencedor = novo
    if (novo !== null) sigma.push({ time: novo, n: SIGMA_VITORIA })
  }
  // Even with the same winner: a corrected score can change a table, and who comes from it.
  for (const t of apurar(s)) sigma.push({ time: t, n: -SIGMA_VITORIA })
  s.agora = daVez(s)
  return sigma
}

/** The Σ of `decidir` as logins: [{ logins, n }]. */
const sigmaDe = (s, mexer) => mexer.map(({ time, n }) => ({ logins: s.times[time].logins, n }))

/** The match `id` of a copy of `sorteio`, or { erro }. */
function achar(sorteio, id) {
  const s = structuredClone(sorteio)
  const p = s.partidas.find((x) => x.id === id)
  return p ? { s, p } : { erro: "Essa partida não existe." }
}

/**
 * The winner of a match without a score (a walkover, or one nobody kept): `lado` "a" or "b". Returns { sorteio,
 * sigma, ganhadores } or { erro }. The winner goes on to the next round; the final's is the champion. Since
 * 2026-12-12 also mid-series (a team that can't go on: `wo`, its games kept), and a walkover can be turned to the
 * other side or taken back (`lado` null), the series then back to its games.
 */
export function vencer(sorteio, id, lado) {
  const { s, p, erro } = achar(sorteio, id)
  if (erro) return { erro }
  if (!pronta(p)) return { erro: "Essa partida ainda não tem os dois times." }
  if (lado === null || lado === undefined) {
    if (!p.wo) return { erro: "Essa partida não tem W.O. pra tirar." }
    delete p.wo
    const volta = resultado(p)
    const sigma = decidir(s, p, volta ? p[volta] : null)
    return { sorteio: s, sigma: sigmaDe(s, sigma) }
  }
  if (lado !== "a" && lado !== "b") return { erro: "Diz qual time venceu." }
  if (p.vencedor !== null && !p.wo) return { erro: "Essa partida já tem vencedor." }
  if (p.jogos?.length) {
    if (ladoVencedor(p)) return { erro: "A série já acabou pelos jogos." }
    p.wo = lado
  }
  const sigma = decidir(s, p, p[lado])
  return { sorteio: s, sigma: sigmaDe(s, sigma), ganhadores: s.times[p.vencedor].logins }
}

/**
 * Takes a match's result back, its games too (Luan, 2026-12-04: a correction undoes what depended on it): the matches
 * it led to start over, their Σ back. Returns { sorteio, sigma } or { erro }.
 */
export function desfazer(sorteio, id) {
  const { s, p, erro } = achar(sorteio, id)
  if (erro || p.bye || (p.vencedor === null && !p.jogos?.length)) return { erro: "Essa partida não tem resultado pra desfazer." }
  p.jogos = []
  delete p.wo
  const sigma = decidir(s, p, null)
  return { sorteio: s, sigma: sigmaDe(s, sigma) }
}

const gols = (x) => (x !== "" && x !== null && x !== undefined && Number.isInteger(Number(x)) && Number(x) >= 0 && Number(x) <= 99 ? Number(x) : null)

/**
 * A game of a series, its goals for a and b (Rocket League has no draws); `origem` is the game's own match id when it
 * came from the game (the Partidas dock), so the same game never counts twice. Once a side has won enough games the
 * series is theirs. `extra`: `em`, when it ended (ms; now if not given), and `jogadores`, each player's numbers as
 * the game gave them (disputas.mjs keeps them for the site). Returns { sorteio, sigma } or { erro }.
 */
export function registrarJogo(sorteio, id, golsA, golsB, origem = null, extra = {}) {
  const { s, p, erro } = achar(sorteio, id)
  if (erro) return { erro }
  if (!pronta(p)) return { erro: "Essa partida ainda não tem os dois times." }
  if (p.vencedor !== null) return { erro: "Essa partida já acabou: edita um jogo dela pra mudar." }
  const [a, b] = [gols(golsA), gols(golsB)]
  if (a === null || b === null) return { erro: "Põe os gols dos dois times." }
  if (a === b) return { erro: "Não tem empate no Rocket League: confere o placar." }
  if (origem && s.partidas.some((x) => x.jogos?.some((j) => j.origem === String(origem)))) return { erro: "Esse jogo já foi anotado." }
  const logins = [...s.times[p.a].logins, ...s.times[p.b].logins]
  const jogadores = jogadoresDoJogo(extra.jogadores, logins, a > b ? "a" : "b")
  const em = Number.isFinite(extra.em) ? extra.em : Date.now()
  p.jogos = [...(p.jogos ?? []), { a, b, em, ...(origem ? { origem: String(origem).slice(0, 80) } : {}), ...(jogadores ? { jogadores } : {}) }]
  const lado = resultado(p)
  const sigma = decidir(s, p, lado ? p[lado] : null)
  return { sorteio: s, sigma: sigmaDe(s, sigma) }
}

/**
 * Changes game `n` of a match (its goals), or takes it out (`golsA` null). The series' result follows its games: a
 * winner who no longer has enough loses it, the other side may win it, and the matches after start over if that
 * changed. Returns { sorteio, sigma } or { erro }.
 */
export function editarJogo(sorteio, id, n, golsA, golsB) {
  const { s, p, erro } = achar(sorteio, id)
  if (erro || !p.jogos?.[n]) return { erro: "Esse jogo não existe." }
  if (golsA === null || golsA === undefined) p.jogos.splice(n, 1)
  else {
    const [a, b] = [gols(golsA), gols(golsB)]
    if (a === null || b === null) return { erro: "Põe os gols dos dois times." }
    if (a === b) return { erro: "Não tem empate no Rocket League: confere o placar." }
    p.jogos[n] = { ...p.jogos[n], a, b, ...comJogadores(s, p, p.jogos[n].jogadores, a > b ? "a" : "b") }
  }
  const invalida = serieInvalida(p)
  if (invalida) return { erro: invalida }
  const lado = resultado(p)
  const sigma = decidir(s, p, lado ? p[lado] : null)
  return { sorteio: s, sigma: sigmaDe(s, sigma) }
}

/**
 * A game's players again for match `p` of `s` (their logins kept only if they're in its teams, the MVP the winner's),
 * as the fields to spread into the game: none when there are none (DynamoDB refuses an undefined value).
 */
/** A game without its players (they come back through comJogadores). */
const semJogadores = (j) => Object.fromEntries(Object.entries(j).filter(([k]) => k !== "jogadores"))

function comJogadores(s, p, jogadores, vence) {
  if (!jogadores) return {}
  const j = jogadoresDoJogo(jogadores, [...s.times[p.a].logins, ...s.times[p.b].logins], vence)
  return j ? { jogadores: j } : {}
}

/**
 * Turns game `n` of a match round (Luan, 2026-12-12: the goals went to the wrong team): a's goals are b's, and each
 * player's side too. The series follows, as in editarJogo. Returns { sorteio, sigma } or { erro }.
 */
export function inverterJogo(sorteio, id, n) {
  const { s, p, erro } = achar(sorteio, id)
  if (erro || !p.jogos?.[n]) return { erro: "Esse jogo não existe." }
  const j = p.jogos[n]
  const lados = (j.jogadores ?? []).map((x) => ({ ...x, lado: x.lado === "a" ? "b" : "a" }))
  p.jogos[n] = { ...semJogadores(j), a: j.b, b: j.a, ...comJogadores(s, p, j.jogadores && lados, j.b > j.a ? "a" : "b") }
  const invalida = serieInvalida(p)
  if (invalida) return { erro: invalida }
  const lado = resultado(p)
  const sigma = decidir(s, p, lado ? p[lado] : null)
  return { sorteio: s, sigma: sigmaDe(s, sigma) }
}

/**
 * A game that went missing, put in its place (Luan, 2026-12-12; on 12-11 a semifinal's game 2 was lost and the record
 * read 2–0 for a 2–1): before game `n` (0 is the first; the games' count, the end), even in a series already decided,
 * as long as the series still makes sense. Returns { sorteio, sigma } or { erro }.
 */
export function inserirJogo(sorteio, id, n, golsA, golsB, agora = Date.now()) {
  const { s, p, erro } = achar(sorteio, id)
  if (erro) return { erro }
  if (!pronta(p)) return { erro: "Essa partida ainda não tem os dois times." }
  const [a, b] = [gols(golsA), gols(golsB)]
  if (a === null || b === null) return { erro: "Põe os gols dos dois times." }
  if (a === b) return { erro: "Não tem empate no Rocket League: confere o placar." }
  const jogos = [...(p.jogos ?? [])]
  const lugar = Math.max(0, Math.min(jogos.length, Number.isInteger(Number(n)) ? Number(n) : jogos.length))
  // When it ended, for the site: between its neighbours' ends when they have them.
  const antes = jogos[lugar - 1]?.em
  const depois = jogos[lugar]?.em
  const em = Number.isFinite(antes) && Number.isFinite(depois) ? Math.round((antes + depois) / 2) : Number.isFinite(depois) ? depois - 1 : Number.isFinite(antes) ? antes + 1 : agora
  jogos.splice(lugar, 0, { a, b, em })
  p.jogos = jogos
  const invalida = serieInvalida(p)
  if (invalida) return { erro: invalida }
  const lado = resultado(p)
  const sigma = decidir(s, p, lado ? p[lado] : null)
  return { sorteio: s, sigma: sigmaDe(s, sigma) }
}

/**
 * Moves game `n` of match `id` to match `para` (Luan, 2026-12-12: a game noted on the wrong match), at its end, as
 * the same blue and orange unless `inverter`; both series follow (and what came after them). Returns { sorteio,
 * sigma } or { erro }.
 */
export function moverJogo(sorteio, id, n, para, inverter = false) {
  const { s, p, erro } = achar(sorteio, id)
  if (erro || !p.jogos?.[n]) return { erro: "Esse jogo não existe." }
  const q = s.partidas.find((x) => x.id === para)
  if (!q || q === p) return { erro: "Escolhe outra partida." }
  if (!pronta(q)) return { erro: "Essa partida ainda não tem os dois times." }
  if (q.vencedor !== null && !q.wo) return { erro: "Essa partida já acabou: desfaz ela antes." }
  const [j] = p.jogos.splice(n, 1)
  let sigma = []
  const lado = resultado(p)
  sigma = sigma.concat(decidir(s, p, lado ? p[lado] : null))
  // The match it goes to may have changed teams just now (the one it left decided who plays there): read it again.
  const alvo = s.partidas.find((x) => x.id === para)
  if (!pronta(alvo)) return { erro: "Tirando esse jogo, essa partida fica sem os dois times." }
  const [a, b] = inverter ? [j.b, j.a] : [j.a, j.b]
  const lados = (j.jogadores ?? []).map((x) => ({ ...x, lado: inverter ? (x.lado === "a" ? "b" : "a") : x.lado }))
  alvo.jogos = [...(alvo.jogos ?? []), { ...semJogadores(j), a, b, ...comJogadores(s, alvo, j.jogadores && lados, a > b ? "a" : "b") }]
  const invalida = serieInvalida(alvo)
  if (invalida) return { erro: invalida }
  const ladoAlvo = resultado(alvo)
  sigma = sigma.concat(decidir(s, alvo, ladoAlvo ? alvo[ladoAlvo] : null))
  return { sorteio: s, sigma: sigmaDe(s, sigma) }
}

/**
 * How many games a match's series has (`id`), or every match still to be decided (`id` null, which also sets the
 * draw's default). A shorter series someone already won is theirs. Returns { sorteio, sigma } or { erro }.
 */
export function definirSerie(sorteio, id, melhorDe) {
  const n = Number(melhorDe)
  if (!SERIES.includes(n)) return { erro: "A série é de 1, 3, 5 ou 7 jogos." }
  const s = structuredClone(sorteio)
  const alvo = id ? s.partidas.filter((p) => p.id === id) : s.partidas.filter((p) => !p.bye && p.vencedor === null)
  if (id && !alvo.length) return { erro: "Essa partida não existe." }
  if (alvo.some((p) => p.bye || p.vencedor !== null)) return { erro: "Essa partida já acabou." }
  if (!id) s.formato = { ...s.formato, melhorDe: n }
  let sigma = []
  for (const p of alvo) {
    p.melhorDe = n
    const invalida = serieInvalida(p)
    if (invalida) return { erro: invalida }
    const lado = pronta(p) && resultado(p)
    if (lado) sigma = sigma.concat(decidir(s, p, p[lado]))
  }
  s.agora = daVez(s)
  return { sorteio: s, sigma: sigmaDe(s, sigma) }
}

/** Luan picks the match to play now (Luan, 2026-12-04: "eu escolho que partida vai acontecer"): { sorteio } or { erro }. */
export function jogarAgora(sorteio, id) {
  const p = sorteio.partidas.find((x) => x.id === id)
  if (!pronta(p)) return { erro: "Essa partida ainda não tem os dois times." }
  if (p.vencedor !== null) return { erro: "Essa partida já acabou." }
  return { sorteio: { ...sorteio, agora: id } }
}

/** A team's name as the draw gives it, from its first drawn viewer: "Time Fulano", or Fulano's own in a 1v1. */
const nomePadrao = (s, capitao) => (s.formato.tam === 1 || s.formato.estilo === "rodizio" ? s.nomes[capitao] : `Time ${s.nomes[capitao]}`)

/**
 * A substitution (Luan, 2026-12-04: "pra poder fazer substituições"): `sai` leaves their team and `entra` takes their
 * place, or, when `entra` plays in another team, the two swap. `nome` is how `entra` shows (the list's name when they
 * were on it); `rank` their known rank. Whoever takes the first drawn's place names and colours the team from then
 * on, and a team still under its drawn name takes theirs. Matches already decided stay (and their Σ). Returns
 * { sorteio } or { erro }.
 */
export function substituir(sorteio, sai, entra, nome, dono, rank) {
  const s = structuredClone(sorteio)
  const rodizio = estiloDe(s.formato) === "rodizio"
  const de = s.times.findIndex((t) => t.logins.includes(sai))
  if (de < 0) return { erro: "Quem sai não está em nenhum time." }
  if (!entra || entra === sai) return { erro: "Diz quem entra." }
  const para = s.times.findIndex((t) => t.logins.includes(entra))
  if (para === de) return { erro: "Esses dois já estão no mesmo time." }
  // In a rodízio both play it anyway: they change places in the match being played, and only there.
  if (rodizio && para >= 0) return trocarNaPartida(s, sai, entra)
  const antes = s.times.map((t) => ({ ...t, logins: [...t.logins] }))
  const trocar = (l) => (l === sai ? entra : para >= 0 && l === entra ? sai : l)
  for (const t of s.times) t.logins = t.logins.map(trocar)
  s.ordem = s.ordem.map(trocar)
  if (para < 0) {
    s.nomes[entra] = entra === dono ? "Luan" : nome || s.nomes[entra] || entra
    // Whoever left is no longer among the drawn: a redraw draws without them and with whoever came in.
    s.inscritos = s.inscritos.filter((i) => i.login !== sai && i.login !== entra)
    if (entra !== dono) s.inscritos.push({ login: entra, nome: s.nomes[entra] })
    s.fora = (s.fora ?? []).filter((l) => l !== entra)
    s.ranks = { ...s.ranks }
    delete s.ranks[sai]
    if (rank) s.ranks[entra] = rank
    else delete s.ranks[entra]
  }
  s.formato = { ...s.formato, luan: s.ordem.includes(dono) }
  s.times.forEach((t, i) => {
    const velho = antes[i]
    // A rodízio's pair is called by its players.
    if (t.dupla) t.nome = t.logins.map((l) => s.nomes[l] ?? l).join(" + ")
    // The captain's place, its new owner; Luan only when nobody else is in the team.
    let capitao = t.logins[velho.logins.indexOf(velho.capitao)]
    if (capitao === dono) capitao = t.logins.find((l) => l !== dono) ?? dono
    if (capitao !== velho.capitao && t.nome === nomePadrao(s, velho.capitao)) t.nome = nomePadrao(s, capitao)
    t.capitao = capitao
  })
  return { sorteio: s }
}

/** `entra` in the place of `sai` in the match being played of a rodízio, `s` a copy (someone missing for a game, or two who swapped sides). */
function trocarNaPartida(s, sai, entra) {
  const p = s.partidas.find((x) => x.id === s.agora)
  if (!p || ![p.a, p.b].some((t) => s.times[t].logins.includes(sai))) return { erro: "Quem sai não está na partida de agora." }
  if (p.jogos.length) return { erro: "Essa partida já tem jogo." }
  for (const l of ["a", "b"]) {
    const logins = s.times[p[l]].logins.map((x) => (x === sai ? entra : x === entra ? sai : x))
    const marca = [...logins].sort().join()
    let t = s.times.findIndex((x) => x.dupla && [...x.logins].sort().join() === marca)
    if (t < 0) t = s.times.push({ ...s.times[p[l]], nome: logins.map((x) => s.nomes[x] ?? x).join(" + "), logins, capitao: logins[0] }) - 1
    p[l] = t
  }
  return { sorteio: s }
}

// --- The teams by hand (2026-12-12) -------------------------------------------------------------------------------
// Luan, after the 12-11 tournament (Hartz dropped mid-series, Luffy came in, a bracket had to change on the air): "Tive
// bastante dificuldade de alterar as coisas manualmente, que é um recurso que eu tenho que ter no caso do automático
// não funcionar bem." Beside Substituir: a player moved to another team, taken out without anyone in their place, or
// put in; two teams' places in the bracket swapped. Like a substitution, the games already noted keep who played them.

const MAX_POR_TIME = 4
const SO_JOGADORES = "No rodízio as duplas mudam a cada partida: põe ou tira jogador, ou usa Trocar."

/** Each team's captain after its players changed: theirs if still in it, else its first who isn't Luan; a team still under its drawn name takes the new captain's. */
function recapitanear(s, dono) {
  for (const t of s.times) {
    if (t.logins.includes(t.capitao) && !(t.capitao === dono && t.logins.some((l) => l !== dono))) continue
    const novo = t.logins.find((l) => l !== dono) ?? t.logins[0]
    if (t.nome === nomePadrao(s, t.capitao)) t.nome = nomePadrao(s, novo)
    t.capitao = novo
  }
}

/** The order the roulette showed, with `login` out (or in, at the end). */
const semNaOrdem = (s, login) => s.ordem.filter((l) => l !== login)

/** `login` from their team to team `para` (an index), nobody coming back: { sorteio } or { erro }. */
export function moverJogador(sorteio, login, para, dono) {
  const s = structuredClone(sorteio)
  if (estiloDe(s.formato) === "rodizio") return { erro: SO_JOGADORES }
  const de = s.times.findIndex((t) => t.logins.includes(login))
  if (de < 0) return { erro: "Esse jogador não está em nenhum time." }
  if (!s.times[para]) return { erro: "Esse time não existe." }
  if (para === de) return { erro: "Ele já está nesse time." }
  if (s.times[de].logins.length < 2) return { erro: "O time ficaria vazio: troca em vez de mover." }
  if (s.times[para].logins.length >= MAX_POR_TIME) return { erro: `Um time tem no máximo ${MAX_POR_TIME}.` }
  s.times[de].logins = s.times[de].logins.filter((l) => l !== login)
  s.times[para].logins = [...s.times[para].logins, login]
  recapitanear(s, dono)
  return { sorteio: s }
}

/** `login` out of their team with nobody in their place (someone who left): { sorteio } or { erro }. */
export function tirarDoTime(sorteio, login, dono, agora = Date.now()) {
  if (estiloDe(sorteio.formato) === "rodizio") return tirarDoRodizio(sorteio, login, dono, agora)
  const s = structuredClone(sorteio)
  const de = s.times.findIndex((t) => t.logins.includes(login))
  if (de < 0) return { erro: "Esse jogador não está em nenhum time." }
  if (s.times[de].logins.length < 2) return { erro: "O time ficaria vazio: troca em vez de tirar." }
  s.times[de].logins = s.times[de].logins.filter((l) => l !== login)
  s.ordem = semNaOrdem(s, login)
  s.inscritos = s.inscritos.filter((i) => i.login !== login)
  s.ranks = { ...s.ranks }
  delete s.ranks[login]
  s.formato = { ...s.formato, luan: s.ordem.includes(dono) }
  recapitanear(s, dono)
  return { sorteio: s }
}

/** Someone not in any team into team `time` (one more there): { sorteio } or { erro }. `nome` and `rank` as substituir's. */
export function colocarNoTime(sorteio, time, login, nome, dono, rank) {
  const s = structuredClone(sorteio)
  if (estiloDe(s.formato) === "rodizio") return { erro: SO_JOGADORES }
  if (!s.times[time]) return { erro: "Esse time não existe." }
  if (s.times.some((t) => t.logins.includes(login))) return { erro: "Ele já está num time: usa Mover ou Trocar." }
  if (s.times[time].logins.length >= MAX_POR_TIME) return { erro: `Um time tem no máximo ${MAX_POR_TIME}.` }
  s.times[time].logins = [...s.times[time].logins, login]
  s.ordem = [...s.ordem, login]
  s.nomes = { ...s.nomes, [login]: login === dono ? "Luan" : nome || s.nomes[login] || login }
  if (login !== dono && !s.inscritos.some((i) => i.login === login)) s.inscritos = [...s.inscritos, { login, nome: s.nomes[login] }]
  s.fora = (s.fora ?? []).filter((l) => l !== login)
  s.ranks = { ...s.ranks }
  if (rank) s.ranks[login] = rank
  s.formato = { ...s.formato, luan: s.ordem.includes(dono) }
  recapitanear(s, dono)
  return { sorteio: s }
}

/**
 * Teams `x` and `y` swap places (Luan, 2026-12-12; on 12-11 he wanted his team to face Time Esponja, not who the
 * bracket said): in a bracket, their places; in a single match, blue and orange. Only while neither has played or
 * been decided (a bye aside). Returns { sorteio } or { erro }.
 */
export function trocarLugares(sorteio, x, y) {
  const s = structuredClone(sorteio)
  if (estiloDe(s.formato) === "rodizio") return { erro: SO_JOGADORES }
  if (!s.times[x] || !s.times[y] || x === y) return { erro: "Escolhe dois times." }
  const jogou = (t) => s.partidas.some((p) => !p.bye && (p.a === t || p.b === t) && (p.vencedor !== null || p.jogos?.length))
  if (jogou(x) || jogou(y)) return { erro: "Um desses times já jogou: desfaz a partida antes." }
  const troca = (t) => (t === x ? y : t === y ? x : t)
  for (const p of s.partidas) for (const l of ["a", "b"]) if (!T.fonte(p, l) && p[l] !== null) p[l] = troca(p[l])
  apurar(s)
  s.agora = daVez(s)
  return { sorteio: s }
}

/**
 * The same teams again (Luan, 2026-12-04: "uma vez dado o sorteio, eu quero que os times sejam estabelecidos"): the
 * draw's result goes to the earlier ones and its matches start over, with the same names, colours and players.
 */
export function revanche(sorteio) {
  const s = { ...sorteio, campeao: null, revanches: (sorteio.revanches ?? 0) + 1, agora: null }
  if (estiloDe(s.formato) === "rodizio") {
    s.partidas = []
    s.times = s.times.filter((t) => !t.dupla && !t.saiu)
    s.formato = { ...s.formato, times: s.times.length }
    s.formato.descricao = descrever(s.formato)
    T.montarRodizio(s, aleatorio(s.semente + s.revanches))
  } else s.partidas = montarPartidas({ ...s.formato, melhorDe: serieDe(s.formato.melhorDe) }, s.times.length)
  // A fresh bolão too: the earlier matches' palpites went with them.
  delete s.palpites
  delete s.palpitesFechados
  apurar(s)
  const com = sorteio.partidas.some((p) => p.terceiro) ? terceiroLugar(s, true).sorteio ?? s : s
  return { ...com, agora: daVez(com) }
}

// --- The shape by hand (2026-12-29) --------------------------------------------------------------------------------
// Luan: "ter melhor controle nas personalizações de colocar mais times pra disputar, configurar o chaveamento, escolher
// melhor como vai ser a cara do torneio". Each returns { sorteio, ids } (`ids`: the matches renamed, old → new, for the
// palpites) or { erro }.

/** The same teams in another shape (`pedido`: { estilo, final, repescagem, melhorDe, mdFinal, terceiro }), before any game. */
export function mudarFormato(sorteio, pedido) {
  if (comecou(sorteio)) return { erro: "Já tem partida jogada: desfaz ela antes de mudar o formato." }
  if (estiloDe(sorteio.formato) === "rodizio" || pedido?.estilo === "rodizio") return { erro: "O rodízio não tem times fixos: sorteia de novo com ele." }
  const n = sorteio.times.length
  const estilo = pedido?.estilo ?? estiloDe(sorteio.formato)
  if (!Object.hasOwn(ESTILOS, estilo)) return { erro: "Esse formato não existe." }
  if (n < ESTILOS[estilo].min || n > ESTILOS[estilo].max) return { erro: `${ESTILOS[estilo].nome} é de ${ESTILOS[estilo].min} a ${ESTILOS[estilo].max} times.` }
  const s = structuredClone(sorteio)
  const { tam, luan, times, tipo, reservas, livre, melhorDe, mdFinal } = s.formato
  const mdF = pedido?.mdFinal === undefined ? mdFinal : Number(pedido.mdFinal)
  s.formato = {
    tam, luan, times, tipo,
    ...(estilo !== "mata" ? { estilo } : {}),
    ...(estilo === "pontos" && pedido?.final ? { final: true } : {}),
    ...(estilo === "mata" && pedido?.repescagem && T.repescados(n) ? { repescagem: true } : {}),
    ...(SERIES.includes(mdF) && n > 2 ? { mdFinal: mdF } : {}),
    ...(reservas ? { reservas } : {}),
    ...(livre ? { livre } : {}),
    melhorDe: serieDe(pedido?.melhorDe ?? melhorDe),
  }
  const tinha = s.partidas.some((p) => p.terceiro)
  s.partidas = montarPartidas(s.formato, n)
  if (pedido?.terceiro ?? tinha) T.porTerceiro(s)
  return { sorteio: fechar(s) }
}

/** `s` after its teams changed: how many they are, how it's called, and everything worked out again. */
function refazerConta(s, dono) {
  const n = s.times.filter((t) => !t.dupla).length
  const formato = { ...s.formato }
  delete formato.descricao
  s.formato = { ...formato, times: n, tipo: n === 2 && estiloDe(formato) === "mata" ? "partida" : "torneio", luan: s.times.some((t) => t.logins.includes(dono)) }
  if (estiloDe(s.formato) !== "mata" || s.formato.repescagem) s.formato.descricao = descrever(s.formato)
  apurar(s)
  s.agora = daVez(s)
  return s
}

/** `quem` ([{ login, nome, rank }]) now among the drawn. */
function entrarNoSorteio(s, quem, dono) {
  for (const { login, nome, rank } of quem) {
    s.ordem = [...s.ordem, login]
    s.nomes = { ...s.nomes, [login]: login === dono ? "Luan" : nome || login }
    if (login !== dono && !s.inscritos.some((i) => i.login === login)) s.inscritos = [...s.inscritos, { login, nome: s.nomes[login] }]
    s.fora = (s.fora ?? []).filter((l) => l !== login)
    if (rank) s.ranks = { ...s.ranks, [login]: rank }
  }
}

/**
 * One more team, `quem` ([{ login, nome, rank }]), called `nome` or after its first: against `contra` (a team's index)
 * where the bracket lets Luan pick. In the rodízio, each of them is one more player. What was played stays.
 */
export function novoTime(sorteio, quem, nome, contra, dono, agora = Date.now()) {
  const s = structuredClone(sorteio)
  if (!quem.length) return { erro: "Escolhe quem joga no time novo." }
  if (new Set(quem.map((q) => q.login)).size < quem.length) return { erro: "Tem gente repetida." }
  const ja = quem.find((q) => s.times.some((t) => !t.saiu && t.logins.includes(q.login)))
  if (ja) return { erro: `${ja.nome || ja.login} já está num time.` }
  if (estiloDe(s.formato) === "rodizio") {
    const ativos = s.times.filter((t) => !t.dupla && !t.saiu).length
    if (ativos + quem.length > ESTILOS.rodizio.max) return { erro: `O rodízio vai até ${ESTILOS.rodizio.max} jogadores.` }
    entrarNoSorteio(s, quem.filter((q) => !s.ordem.includes(q.login)), dono)
    for (const q of quem) {
      // Someone who had left comes back to their own line of the table.
      const antigo = s.times.find((t) => !t.dupla && t.logins[0] === q.login)
      if (antigo) delete antigo.saiu
      else s.times = [...s.times, { nome: s.nomes[q.login], ...coresDe(s.times.filter((t) => !t.dupla).length), logins: [q.login], capitao: q.login }]
    }
    const ids = T.montarRodizio(s, aleatorio(s.semente + agora))
    return { sorteio: refazerConta(s, dono), ids }
  }
  if (quem.length > MAX_POR_TIME) return { erro: `Um time tem no máximo ${MAX_POR_TIME}.` }
  const n = s.times.length
  entrarNoSorteio(s, quem, dono)
  const capitao = quem.find((q) => q.login !== dono)?.login ?? dono
  const dado = limparNome(nome)
  if (dado && filtrar(dado).sujo) return { erro: "Esse nome não passou no filtro." }
  s.times = [...s.times, { nome: dado || nomePadrao(s, capitao), ...coresDe(n), logins: quem.map((q) => q.login), capitao }]
  const r = T.porTime(s, n, contra)
  if (r.erro) return r
  return { sorteio: refazerConta(s, dono), ids: r.mapa }
}

/** Team `time` out, before it plays: { sorteio, sairam (its players, back on the list) } or { erro }. */
export function tirarOTime(sorteio, time, dono) {
  const s = structuredClone(sorteio)
  if (estiloDe(s.formato) === "rodizio") return { erro: SO_JOGADORES }
  if (!s.times[time]) return { erro: "Esse time não existe." }
  const sairam = s.times[time].logins
  const r = T.tirarTime(s, time)
  if (r.erro) return r
  s.ordem = s.ordem.filter((l) => !sairam.includes(l))
  s.inscritos = s.inscritos.filter((i) => !sairam.includes(i.login))
  s.ranks = Object.fromEntries(Object.entries(s.ranks ?? {}).filter(([l]) => !sairam.includes(l)))
  return { sorteio: refazerConta(s, dono), sairam }
}

/** `login` out of a rodízio: their matches still to play are drawn again without them; what they played stays in the table. */
function tirarDoRodizio(sorteio, login, dono, agora) {
  const s = structuredClone(sorteio)
  const t = s.times.findIndex((x) => !x.dupla && x.logins[0] === login)
  if (t < 0 || s.times[t].saiu) return { erro: "Esse jogador não está no rodízio." }
  if (s.times.filter((x) => !x.dupla && !x.saiu).length <= 2 * s.formato.tam) return { erro: `O rodízio de ${s.formato.tam}v${s.formato.tam} precisa de ${2 * s.formato.tam} jogadores: troca em vez de tirar.` }
  if (s.partidas.some((p) => p.vencedor === null && p.jogos?.length)) return { erro: "Tem uma série pela metade: termina (ou dá W.O.) antes." }
  const jogou = s.partidas.some((p) => p.vencedor !== null && [p.a, p.b].some((x) => s.times[x].logins.includes(login)))
  if (jogou) s.times[t].saiu = true
  else {
    for (const p of s.partidas) for (const l of ["a", "b", "vencedor"]) if (p[l] !== null) p[l]--
    s.times.splice(t, 1)
    s.ordem = semNaOrdem(s, login)
    s.inscritos = s.inscritos.filter((i) => i.login !== login)
  }
  const ids = T.montarRodizio(s, aleatorio(s.semente + agora))
  return { sorteio: refazerConta(s, dono), ids }
}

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

/** The colour the chat names, by its code ("J4", "j4") or its name ("azul escuro", any case, with or without accents), or null. */
export const corDe = (texto) => {
  const t = semAcento(texto).replace(/\s+/g, " ")
  if (/^[a-o][1-7]$/.test(t)) return corPorId(t.toUpperCase())
  return PALETA.find((c) => semAcento(c.nome) === t) ?? corPorId(t) ?? null
}
/** "!cor J4 A7": the primary and the accent, by two codes; anything else is the primary alone. */

/** An empty state for `dia`. */
const vazio = (dia) => ({ versao: 0, dia, inscritos: [], sorteio: null, anteriores: [], ranks: {}, nicks: {}, historico: [] })

/** The state as of `agora`: a new day (Brasília's) starts with an empty list; the ranks and the nicks stay. */
export function hoje(estado, agora = new Date()) {
  const dia = diaDe(agora)
  if (!estado) return vazio(dia)
  const e = estado.ranks && estado.nicks && estado.historico ? estado : { ...estado, ranks: estado.ranks ?? {}, nicks: estado.nicks ?? {}, historico: estado.historico ?? [] }
  if (e.dia === dia) return e
  return { ...e, dia, inscritos: [] }
}

/**
 * Someone's rank (an id of rank-rl.mjs, or null to forget it), said in the chat (`de` "chat") or set in the dock. When
 * they're in the open draw, its copy of the ranks (which the scene and the dock show on the teams) changes too: the
 * teams stay as drawn (Luan, 2026-12-06: a !rank after the draw didn't show in the Sorteio).
 */
export function definirRank(estado, login, id, de, agora = new Date()) {
  const ranks = { ...estado.ranks }
  if (id === null) delete ranks[login]
  else ranks[login] = { rank: id, de, em: agora.toISOString() }
  let sorteio = estado.sorteio
  if (sorteio?.times?.some((t) => t.logins.includes(login))) {
    const doSorteio = { ...sorteio.ranks }
    if (id === null) delete doSorteio[login]
    else doSorteio[login] = id
    sorteio = { ...sorteio, ranks: doSorteio }
  }
  return { estado: { ...estado, ranks, sorteio } }
}

/** An in-game name as the game wrote it: no control characters, trimmed, at most NICK_MAX characters ("" if none). */
export const limparNick = (texto) => String(texto ?? "").replace(/[\p{C}]/gu, "").trim().slice(0, NICK_MAX).trim()

/**
 * Ties an in-game name to a login (Luan, 2026-12-05: a viewer's nick nobody could tie mid-live), or unties it
 * (`login` null or ""). The name is kept exact, as the game writes it; a name set again moves to the newest, and past
 * NICKS_MAX the oldest goes (an all-digits name sorts first in an object, so it would go before: harmless). Returns
 * { estado } or { erro }.
 */
export function definirNick(estado, nick, login) {
  const n = limparNick(nick)
  if (!n) return { erro: "Diz o nick do jogo." }
  const l = login === null || login === undefined ? "" : String(login).trim().replace(/^@/, "").toLowerCase()
  if (l && !LOGIN.test(l)) return { erro: "Esse login não vale." }
  const nicks = { ...estado.nicks }
  delete nicks[n]
  if (l) nicks[n] = l
  const nomes = Object.keys(nicks)
  for (const velho of nomes.slice(0, Math.max(0, nomes.length - NICKS_MAX))) delete nicks[velho]
  return { estado: { ...estado, nicks } }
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
const aberto = (estado) => (estado.sorteio && (estado.sorteio.campeao === null || terceiroPendente(estado.sorteio)) ? estado.sorteio : null)

/**
 * A team's name, by its first drawn viewer (`login`) or by Luan (`time`, its index): { estado, codigo, time }.
 * codigo: "ok" | "sem-sorteio" | "rodizio" | "nao-capitao" | "vazio" | "filtro".
 */
export function nomear(estado, { login, time }, texto) {
  const s = aberto(estado)
  if (!s) return { estado, codigo: "sem-sorteio" }
  if (estiloDe(s.formato) === "rodizio") return { estado, codigo: "rodizio" }
  const t = time ?? s.times.findIndex((x) => x.capitao === login)
  if (!s.times[t]) return { estado, codigo: "nao-capitao" }
  const nome = limparNome(texto)
  if (!nome) return { estado, codigo: "vazio", time: t }
  if (filtrar(nome).sujo) return { estado, codigo: "filtro", time: t }
  const times = s.times.map((x, i) => (i === t ? { ...x, nome } : x))
  return { estado: { ...estado, sorteio: { ...s, times } }, codigo: "ok", time: t }
}

// --- The bolão: the chat's palpites on the matches -----------------------------------------------------------------

// Luan, 2026-12-11: "Podemos trazer o Palpites do RLCS que a gente fez pra incorporar no campeonatos de viewers?" The
// chat's `!palpite azul 2-1` (scripts/rlcs/rlcs.mjs's bolão, on the viewers' matches): the stand reads the chat and
// sends it here (POST /palpite, `palpitar`). It goes on the match open for palpites (`partidaDoPalpite`); the side is
// azul (the match's team a, always blue on screen: Luan, 2026-12-11, "sempre vamos querer time azul / laranja por
// consistência"), laranja (b), a team's name or any of its players. An MD1's score is its game's goals, a series' its
// games won. Exact score 3 points, the winner 1. Kept in the draw: `palpites` ({ match id: { login: { nome, vence,
// a, b, em } } }) and `palpitesFechados` ({ match id: when it closed, ISO }); points are never stored, they follow the
// results. When the tournament is over, the bolão's leaders (at least a point; a tie splits it, rounded up, as the
// RLCS one) get PREMIO_BOLAO Σ, given and taken back like a win's (`sigmaDoBolao`).
export const PREMIO_BOLAO = 10
const GOLS_MAX = 20
const ULTIMOS = 12
const LADOS = { a: "azul", b: "laranja" }
const soLetras = (x) => semAcento(x).replace(/[^a-z0-9]/g, "")

/** Whether the draw is over: the champion known and nothing left to play (the 3rd place match included). */
const acabou = (s) => !!s && s.campeao !== null && s.campeao !== undefined && !terceiroPendente(s)

/** Whether match `p` takes palpites: both teams known, no game noted nor winner, and not closed. */
export const palpitesAbertos = (s, p) => pronta(p) && p.vencedor === null && !p.jogos?.length && !s.palpitesFechados?.[p.id]

/** The match the chat's palpites go to: the one to play now if it's open, else the next pending one that is. */
export function partidaDoPalpite(s) {
  if (!s || acabou(s)) return null
  const ordem = (p, q) => (q.id === s.agora) - (p.id === s.agora) || p.rodada - q.rodada || !!q.terceiro - !!p.terceiro || p.id.localeCompare(q.id, "pt", { numeric: true })
  return s.partidas.filter((p) => palpitesAbertos(s, p)).sort(ordem)[0] ?? null
}

/** The logins who play match `p`. */
const jogadoresDe = (s, p) => [p.a, p.b].flatMap((t) => (t === null ? [] : (s.times[t]?.logins ?? [])))

/** The score in a palpite: "2-1", "2x1", "2:1", "2 a 1", "2 1" (never a name's digits, "mukkal13 2-1"). */
const PLACAR = [/(?<![a-z0-9_])(\d{1,2})\s*[-x×:–]\s*(\d{1,2})(?![0-9])/, /(?<![a-z0-9_])(\d{1,2})\s+a\s+(\d{1,2})(?![0-9])/, /(?<![a-z0-9_])(\d{1,2})\s+(\d{1,2})(?![0-9])/]

/**
 * Reads a palpite (`texto`, what came after !palpite) for draw `s` by `login`: { partida, vence: "a" | "b", a, b,
 * texto } (a's and b's goals, or games in a series) or { erro }, a line for the screen. The side is "azul" (a),
 * "laranja" (b), a team's name ("Time exp0nja" or "exp0nja") or one of its players (login or chat name); a reversed
 * score means the side named wins ("azul 1-2" is azul 2-1), and two sides named take the numbers in their order
 * ("exp0nja 1-2 hartz": hartz wins). Never Luan (`dono`) nor a player of the match.
 */
export function lerPalpite(s, texto, login, dono = DONO_PADRAO) {
  const p = partidaDoPalpite(s)
  if (!p) return { erro: "Nenhuma partida aberta pra palpite agora." }
  if (login === dono) return { erro: "O bolão é da torcida: eu fico de fora." }
  if (jogadoresDe(s, p).includes(login)) return { erro: "Quem joga a partida não palpita nela." }
  const md = p.melhorDe ?? 1
  const exemplo = md > 1 ? `!palpite azul ${precisa(p)}-${precisa(p) - 1}` : "!palpite azul 3-1"
  const t = semAcento(texto).replace(/[@#]/g, " ")
  const achado = PLACAR.map((r) => t.match(r)).find(Boolean)
  const resto = achado ? [t.slice(0, achado.index), t.slice(achado.index + achado[0].length)] : [t, ""]
  // Each side's names: the colour, the team's name (with and without "Time"), each player's login and chat name.
  const nomes = { a: new Set(), b: new Set() }
  for (const lado of ["a", "b"]) {
    const time = s.times[p[lado]]
    nomes[lado].add(LADOS[lado])
    nomes[lado].add(soLetras(time.nome))
    nomes[lado].add(soLetras(String(time.nome).replace(/^\s*time\s+/i, "")))
    for (const l of time.logins) {
      nomes[lado].add(soLetras(l))
      nomes[lado].add(soLetras(l === dono ? "Luan" : s.nomes?.[l]))
    }
    nomes[lado].delete("")
  }
  // The sides named, in the text's order (before the score, then after it): any run of words naming one.
  const vistos = []
  resto.forEach((pedaco, onde) => {
    const palavras = pedaco.split(/\s+/).filter(Boolean)
    for (let i = 0; i < palavras.length; i++)
      for (let j = Math.min(palavras.length, i + 6); j > i; j--) {
        const w = soLetras(palavras.slice(i, j).join(""))
        const lado = nomes.a.has(w) ? "a" : nomes.b.has(w) ? "b" : null
        if (lado && !vistos.some((v) => v.lado === lado)) vistos.push({ lado, onde })
      }
  })
  if (!vistos.length) return { erro: `Qual time? Ex.: ${exemplo} ou !palpite laranja ${md > 1 ? `${precisa(p)}-0` : "2-0"}.` }
  if (!achado) return { erro: `Faltou o placar. Ex.: !palpite ${LADOS[vistos[0].lado]} ${md > 1 ? `${precisa(p)}-1` : "3-1"}.` }
  let [x, y] = [Number(achado[1]), Number(achado[2])]
  let vence = vistos[0].lado
  // Two sides named around the score: each takes its number ("exp0nja 1-2 hartz").
  if (vistos.length > 1 && vistos[0].onde === 0 && vistos[1].onde === 1 && x < y) vence = vistos[1].lado
  if (y > x) [x, y] = [y, x]
  if (x === y) return { erro: "Não tem empate no Rocket League: o vencedor faz mais." }
  if (md === 1 && x > GOLS_MAX) return { erro: `Placar de até ${GOLS_MAX} gols. Ex.: ${exemplo}.` }
  if (md > 1 && (x !== precisa(p) || y >= precisa(p))) return { erro: `MD${md}: quem vence faz ${precisa(p)} jogos. Ex.: ${exemplo}.` }
  const perde = vence === "a" ? "b" : "a"
  const [a, b] = vence === "a" ? [x, y] : [y, x]
  return { partida: p.id, vence, a, b, texto: `${s.times[p[vence]].nome} ${x}–${y} ${s.times[p[perde]].nome}` }
}

/** Whether a palpite counts: made before its match closed and before its first game ended, by someone not playing it. */
function vale(s, p, palpite, login) {
  const fechou = s.palpitesFechados?.[p.id]
  if (fechou && palpite.em > fechou) return false
  const primeiro = p.jogos?.[0]?.em
  if (Number.isFinite(primeiro) && Date.parse(palpite.em) > primeiro) return false
  return !jogadoresDe(s, p).includes(login)
}

/**
 * A palpite's points once its match is decided (null before): the winner and the exact score 3, the winner only 1,
 * else 0. The score is the one game's goals in an MD1, the games won in a series; a walkover (no game) has none.
 */
export function pontosDoPalpite(p, palpite) {
  if (p.vencedor === null || p.vencedor === undefined) return null
  const lado = p.vencedor === p.a ? "a" : "b"
  if (palpite.vence !== lado) return 0
  if (!p.jogos?.length) return 1
  const [ra, rb] = (p.melhorDe ?? 1) > 1 ? vitorias(p) : [p.jogos[0].a, p.jogos[0].b]
  return palpite.a === ra && palpite.b === rb ? 3 : 1
}

/** Each match's palpites that count, newest first: [{ partida, lista: [[login, palpite]] }]. */
function valendo(s) {
  return s.partidas
    .filter((p) => !p.bye && s.palpites?.[p.id])
    .map((p) => ({ partida: p, lista: Object.entries(s.palpites[p.id]).filter(([login, x]) => vale(s, p, x, login)).sort((x, y) => y[1].em.localeCompare(x[1].em)) }))
}

/** The bolão's ranking: [{ login, nome, pontos, exatos, acertos, palpites }], by points, exact scores, right winners, login. */
export function rankingDoBolao(s) {
  const pessoas = new Map()
  for (const { partida, lista } of valendo(s))
    for (const [login, x] of lista) {
      const r = pessoas.get(login) ?? { login, nome: x.nome, pontos: 0, exatos: 0, acertos: 0, palpites: 0 }
      r.palpites++
      const pts = pontosDoPalpite(partida, x)
      if (pts) {
        r.pontos += pts
        r.acertos++
        if (pts === 3) r.exatos++
      }
      pessoas.set(login, r)
    }
  return [...pessoas.values()].sort((a, b) => b.pontos - a.pontos || b.exatos - a.exatos || b.acertos - a.acertos || a.login.localeCompare(b.login))
}

/** Once the draw is over, the bolão's winners: [{ login, nome, sigma }] (none without a point), else null. */
export function ganhadoresDoBolao(s, ranking = rankingDoBolao(s)) {
  if (!acabou(s)) return null
  const topo = ranking[0]
  if (!topo || topo.pontos < 1) return []
  const lideres = ranking.filter((x) => x.pontos === topo.pontos && x.exatos === topo.exatos && x.acertos === topo.acertos)
  const cada = Math.ceil(PREMIO_BOLAO / lideres.length)
  return lideres.map(({ login, nome }) => ({ login, nome, sigma: cada }))
}

/** The bolão as the scenes see it (GET /pareamento's `bolao`). */
export function bolao(s) {
  const ranking = rankingDoBolao(s)
  const porPartida = new Map(valendo(s).map((x) => [x.partida.id, x.lista]))
  const partidas = {}
  for (const p of s.partidas) {
    if (p.bye || (!pronta(p) && !porPartida.has(p.id))) continue
    const lista = porPartida.get(p.id) ?? []
    const placares = new Map()
    for (const [, x] of lista) placares.set(`${x.a}-${x.b}`, (placares.get(`${x.a}-${x.b}`) ?? 0) + 1)
    partidas[p.id] = {
      aberto: palpitesAbertos(s, p) && !acabou(s),
      total: lista.length,
      a: lista.filter(([, x]) => x.vence === "a").length,
      b: lista.filter(([, x]) => x.vence === "b").length,
      placares: [...placares].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([placar, n]) => ({ placar, n })),
      ultimos: lista.slice(0, ULTIMOS).map(([login, x]) => ({ login, nome: x.nome, a: x.a, b: x.b, vence: x.vence, pontos: pontosDoPalpite(p, x) })),
    }
  }
  return { premio: PREMIO_BOLAO, vez: partidaDoPalpite(s)?.id ?? null, ranking, partidas, ganhadores: ganhadoresDoBolao(s, ranking) }
}

/**
 * A palpite into the draw of `estado`: { estado, palpite } or { erro }. A new one of the same person on the same match
 * replaces theirs (the same again changes nothing).
 */
export function anotarPalpite(estado, login, nome, texto, dono = DONO_PADRAO, agora = new Date()) {
  const s = estado.sorteio
  if (!s) return { erro: "Nenhuma partida aberta pra palpite agora." }
  const r = lerPalpite(s, texto, login, dono)
  if (r.erro) return r
  const antes = s.palpites?.[r.partida]?.[login]
  const palpite = { ...r, trocou: !!antes }
  if (antes && antes.vence === r.vence && antes.a === r.a && antes.b === r.b && antes.nome === nome) return { estado, palpite }
  const daPartida = { ...s.palpites?.[r.partida], [login]: { nome, vence: r.vence, a: r.a, b: r.b, em: agora.toISOString() } }
  return { estado: { ...estado, sorteio: { ...s, palpites: { ...s.palpites, [r.partida]: daPartida } } }, palpite }
}

/** The dock closes a match's palpites (`aberto` false) or opens them again: { sorteio } or { erro }. */
export function abrirPalpites(sorteio, id, aberto, agora = new Date()) {
  const p = sorteio.partidas.find((x) => x.id === id)
  if (!pronta(p)) return { erro: "Essa partida ainda não tem os dois times." }
  const fechados = { ...sorteio.palpitesFechados }
  if (aberto) {
    if (p.vencedor !== null || p.jogos?.length) return { erro: "Essa partida já tem jogo: os palpites ficam fechados." }
    if (!fechados[id]) return { sorteio }
    delete fechados[id]
  } else {
    if (fechados[id]) return { sorteio }
    fechados[id] = agora.toISOString()
  }
  return { sorteio: { ...sorteio, palpitesFechados: fechados } }
}

/**
 * The palpites after a dock action took draw `antes` to `depois` (the same draw): a match whose first game (or
 * winner) came now closes, as of that game's end; a match whose teams or series length changed loses its palpites
 * (they were about something else), and one no longer there too. Returns `depois`, changed only if needed.
 */
export function ajustarPalpites(antes, depois, agora = new Date()) {
  if (!antes || !depois || antes === depois || antes.id !== depois.id || (antes.revanches ?? 0) !== (depois.revanches ?? 0)) return depois
  let palpites = depois.palpites
  let fechados = depois.palpitesFechados
  const por = new Map(antes.partidas.map((p) => [p.id, p]))
  for (const q of depois.partidas) {
    const p = por.get(q.id)
    const jogou = q.vencedor !== null || q.jogos?.length
    if (!q.bye && pronta(q) && jogou && p && p.vencedor === null && !p.jogos?.length && !fechados?.[q.id]) {
      const fim = q.jogos?.[0]?.em
      fechados = { ...fechados, [q.id]: new Date(Number.isFinite(fim) ? Math.min(fim, +agora) : +agora).toISOString() }
    }
  }
  for (const id of Object.keys(depois.palpites ?? {})) {
    const q = depois.partidas.find((x) => x.id === id)
    const p = por.get(id)
    if (q && (!p || (p.a === q.a && p.b === q.b && (p.melhorDe ?? 1) === (q.melhorDe ?? 1)))) continue
    palpites = { ...palpites }
    delete palpites[id]
    if (fechados?.[id]) {
      fechados = { ...fechados }
      delete fechados[id]
    }
  }
  if (palpites === depois.palpites && fechados === depois.palpitesFechados) return depois
  return { ...depois, ...(palpites ? { palpites } : {}), ...(fechados ? { palpitesFechados: fechados } : {}) }
}

/**
 * The bolão's Σ to give or take back when draw `antes` became `depois` (the same draw and rematch): its winners'
 * prize as it is now against as it was. [{ logins, n }], like a win's.
 */
export function sigmaDoBolao(antes, depois) {
  if (!antes || !depois || antes.id !== depois.id || (antes.revanches ?? 0) !== (depois.revanches ?? 0)) return []
  const de = (s) => new Map((ganhadoresDoBolao(s) ?? []).map((x) => [x.login, x.sigma]))
  const [a, d] = [de(antes), de(depois)]
  const por = new Map()
  for (const l of new Set([...a.keys(), ...d.keys()])) {
    const n = (d.get(l) ?? 0) - (a.get(l) ?? 0)
    if (n) por.set(n, [...(por.get(n) ?? []), l])
  }
  return [...por].map(([n, logins]) => ({ logins, n, de: "bolao" }))
}

/**
 * The chat's !palpite, from the stand (POST /palpite with the key): { login, nome, texto }. Returns [status, body]:
 * { ok: true, texto, partida, vence, a, b, trocou } or { ok: false, erro } (a line for the screen).
 */
export async function palpitar(tabela, corpo, dono, agora = new Date()) {
  const login = String(corpo?.login ?? "").trim().replace(/^@/, "").toLowerCase()
  if (!LOGIN.test(login)) return [400, { ok: false, erro: "Não deu pra saber quem mandou." }]
  const nome = exibido(login, corpo.nome)
  const r = await mudar(tabela, (e) => anotarPalpite(e, login, nome, String(corpo.texto ?? "").slice(0, 200), dono, agora), agora)
  if (r.erro) return [200, { ok: false, erro: r.erro }]
  const { partida, vence, a, b, texto, trocou } = r.palpite
  return [200, { ok: true, texto, partida, vence, a, b, trocou }]
}

// --- Voltar: the dock's actions taken back (2026-12-12) ------------------------------------------------------------

// Luan, after the 12-11 tournament: changing things by hand has to work when the automatic doesn't. Whatever a dock
// action did to the draw and the list can be taken back, newest first: each one keeps the draw, the list's change and
// the earlier draws as they were before it, and the Σ it gave or took (`historico`, newest first, in the item; the
// public state names them only). Voltar puts them back and the Σ the other way. The chat's palpites made since stay.
const HISTORICO_MAX = 15
const HISTORICO_BYTES = 160_000
// What goes in it: whatever changes the draw, or the list the way a draw does. Not the list's own (!jogar, Adicionar,
// Tirar), the ranks, the nicks nor the palpites, which come from the chat all the time.
export const CORRIGIVEIS = new Set(["sortear", "montar", "refazer", "trazer", "limpar", "vencer", "desfazer", "jogo", "editar-jogo", "inverter-jogo", "inserir-jogo", "mover-jogo", "serie", "jogar", "terceiro", "substituir", "mover-jogador", "tirar-do-time", "colocar", "trocar-lugares", "formato", "novo-time", "tirar-time", "revanche", "nomear", "encerrar"])

/** A match by its teams, "Time A × Time B" ("a definir" for one still unknown). */
function nomeDaPartida(s, id) {
  const p = s?.partidas?.find((x) => x.id === id)
  if (!p) return "a partida"
  const t = (i) => (i === null || i === undefined ? "a definir" : (s.times[i]?.nome ?? "a definir"))
  return `${p.terceiro ? "3º lugar: " : ""}${t(p.a)} × ${t(p.b)}`
}

/** What a dock action did, in a line for the dock's history (`s` the draw before it, `d` after). */
export function rotular(acao, corpo, s, d, dono = DONO_PADRAO) {
  const quem = (l) => (l === dono ? "Luan" : (d?.nomes?.[l] ?? s?.nomes?.[l] ?? l))
  const time = (i) => d?.times?.[i]?.nome ?? s?.times?.[i]?.nome ?? "o time"
  const timeDe = (x, l) => x?.times?.find((t) => t.logins.includes(l))?.nome ?? "o time"
  const partida = nomeDaPartida(d ?? s, corpo.partida)
  const n = Number(corpo.jogo) + 1
  switch (acao) {
    case "sortear":
      return "Sorteio"
    case "montar":
      return `Times na mão: ${d?.formato.descricao ?? ""}`
    case "refazer":
      return "Sorteio de novo"
    case "trazer":
      return "Trouxe os do último sorteio pra lista"
    case "limpar":
      return "Limpou a lista"
    case "vencer": {
      if (corpo.lado !== "a" && corpo.lado !== "b") return `Tirou o W.O. de ${partida}`
      const p = s?.partidas?.find((x) => x.id === corpo.partida)
      return p?.jogos?.length ? `W.O. pro ${time(p?.[corpo.lado])} · ${partida}` : `${time(p?.[corpo.lado])} venceu sem placar · ${partida}`
    }
    case "desfazer":
      return `Desfez ${partida}`
    case "jogo":
      return `${partida}: ${corpo.a} × ${corpo.b}`
    case "editar-jogo":
      return corpo.a === null || corpo.a === undefined ? `Tirou o jogo ${n} de ${partida}` : `Corrigiu o jogo ${n} de ${partida}: ${corpo.a} × ${corpo.b}`
    case "inverter-jogo":
      return `Inverteu o placar do jogo ${n} de ${partida}`
    case "inserir-jogo":
      return `Pôs um jogo em ${partida}: ${corpo.a} × ${corpo.b}`
    case "mover-jogo":
      return `Moveu o jogo ${n} de ${nomeDaPartida(s, corpo.partida)} pra ${nomeDaPartida(d, corpo.para)}`
    case "serie":
      return corpo.partida ? `MD${corpo.melhorDe} em ${partida}` : `MD${corpo.melhorDe} em todas`
    case "jogar":
      return `Agora: ${partida}`
    case "terceiro":
      return corpo.ligado === false ? "Tirou a disputa de 3º lugar" : "Pôs a disputa de 3º lugar"
    case "substituir":
      return `${quem(String(corpo.entra ?? "").toLowerCase().replace(/^@/, ""))} no lugar de ${quem(corpo.sai)}`
    case "mover-jogador":
      return `${quem(corpo.login)} pro ${time(Number(corpo.time))}`
    case "tirar-do-time":
      return `Tirou ${quem(corpo.login)} do ${timeDe(s, corpo.login)}`
    case "colocar":
      return `Pôs ${quem(String(corpo.login ?? "").toLowerCase().replace(/^@/, ""))} no ${time(Number(corpo.time))}`
    case "trocar-lugares":
      return `Trocou ${time(Number(corpo.x))} e ${time(Number(corpo.y))} de lugar`
    case "formato":
      return `Formato: ${d?.formato.descricao ?? ESTILOS[estiloDe(d?.formato)].nome.toLowerCase()}`
    case "novo-time":
      return estiloDe(d?.formato) === "rodizio" ? "Pôs mais gente no rodízio" : `Time novo: ${d?.times.at(-1)?.nome ?? ""}`
    case "tirar-time":
      return `Tirou o ${s?.times?.[Number(corpo.time)]?.nome ?? "time"}`
    case "revanche":
      return "Jogar de novo com os mesmos times"
    case "nomear":
      return `Nome: ${time(Number(corpo.time))}`
    case "encerrar":
      return "Encerrou o sorteio"
    default:
      return acao
  }
}

/** `estado` after action `acao` from `antes` (the state before it) with its Σ `sigma`: one more step in its history. */
export function guardarPasso(antes, estado, acao, corpo, sigma, agora = new Date(), dono = DONO_PADRAO) {
  const logins = (l) => l.map((i) => i.login)
  const passo = {
    id: `${agora.toISOString()}#${acao}#${randomInt(1e6)}`,
    acao,
    rotulo: rotular(acao, corpo, antes.sorteio, estado.sorteio, dono).slice(0, 120),
    em: agora.toISOString(),
    ...(acao === "jogo" && corpo.origem ? { origem: String(corpo.origem).slice(0, 80) } : {}),
    antes: { sorteio: antes.sorteio, inscritos: antes.inscritos, depois: logins(estado.inscritos), anteriores: antes.anteriores },
    sigma,
  }
  const historico = [passo, ...(antes.historico ?? [])].slice(0, HISTORICO_MAX)
  // The item has a ceiling (DynamoDB's 400 KB): the oldest steps go first, never the newest.
  while (historico.length > 1 && JSON.stringify(historico).length > HISTORICO_BYTES) historico.pop()
  return { ...estado, historico }
}

/**
 * Takes the newest step back (`id`, so a second click, or another dock, never takes back two): the draw and the
 * earlier ones as they were, the list's change undone (whoever came in since stays), the Σ the other way. The chat's
 * palpites on the same draw stay, as do its closings. Returns { estado, sigma, passo } or { erro }.
 */
export function voltar(estado, id) {
  const [passo, ...resto] = estado.historico ?? []
  if (!passo) return { erro: "Nada pra voltar." }
  if (id && passo.id !== id) return { erro: "Isso já voltou (ou mudou outra coisa): olha o histórico de novo." }
  const { sorteio: velho, inscritos: lista, depois, anteriores } = passo.antes
  const agora = estado.sorteio
  let sorteio = velho ?? null
  if (sorteio && agora && sorteio.id === agora.id && (sorteio.revanches ?? 0) === (agora.revanches ?? 0)) {
    sorteio = { ...sorteio, palpites: agora.palpites, palpitesFechados: { ...sorteio.palpitesFechados, ...agora.palpitesFechados } }
    if (!sorteio.palpites) delete sorteio.palpites
    sorteio = ajustarPalpites(agora, sorteio)
  }
  // The list: whoever the step took off back, whoever it put on off again; any change since stays.
  const entrou = new Set(depois.filter((l) => !lista.some((i) => i.login === l)))
  const saiu = lista.filter((i) => !depois.includes(i.login) && !estado.inscritos.some((x) => x.login === i.login))
  const inscritos = [...estado.inscritos.filter((i) => !entrou.has(i.login)), ...saiu].slice(0, MAX_INSCRITOS)
  const sigma = (passo.sigma ?? []).map((x) => ({ ...x, n: -x.n }))
  return { estado: { ...estado, sorteio, inscritos, anteriores: anteriores ?? estado.anteriores, historico: resto }, sigma, passo }
}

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

/** What the scene, the dock and anyone may see: the list (its names), the formats it allows, the draw and the nicks. */
export function publico(estado, agora = new Date()) {
  const e = hoje(estado, agora)
  // The ranks of whoever is on the list or in the draw, and of Luan, who may play.
  const ultimos = ultimosJogadores(e)
  const quem = new Set([...e.inscritos.map((i) => i.login), ...(e.sorteio?.ordem ?? []), ...(e.sorteio?.inscritos ?? []).map((i) => i.login), ...ultimos.map((x) => x.login)])
  const ranks = Object.fromEntries(Object.entries(e.ranks).filter(([l]) => quem.has(l) || l === DONO_PADRAO).map(([l, x]) => [l, x.rank]))
  return {
    dia: e.dia,
    inscritos: e.inscritos.map(({ login, nome }) => ({ login, nome })),
    ranks,
    formatos: formatos(e.inscritos.length),
    minimo: MINIMO,
    escolhas: escolhas(e.inscritos.length),
    // The styles this API draws (torneio.js), so a dock newer than it doesn't offer what it can't.
    estilos: Object.keys(ESTILOS),
    // The most players a team made by hand takes; absent from an API that doesn't take them (`montar`).
    porTime: MAX_POR_TIME,
    sorteio: e.sorteio,
    // Who played the latest draw, for the dock's "Trazer os do último sorteio".
    ultimos,
    // Every in-game name tied to a login, for lados-do-jogo.js's definirNicks.
    nicks: e.nicks,
    // The dock's latest actions, newest first, for its Voltar (what each did; what it undoes stays in the item).
    historico: e.historico.map(({ id, acao, rotulo, em, origem }) => ({ id, acao, rotulo, em, ...(origem ? { origem } : {}) })),
    // The grid, and the old named colours as the cells they read as (the draws from before keep those ids).
    cores: [...PALETA, ...Object.entries(ANTIGAS).map(([id, codigo]) => ({ ...corPorId(codigo), id, codigo, antiga: true }))],
    sigmaVitoria: SIGMA_VITORIA,
    // The chat's palpites on the draw's matches, while there's a draw.
    ...(e.sorteio ? { bolao: bolao(e.sorteio) } : {}),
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
 * chat. `comando` is "jogar", "sair", "time" or "rank". The Discord server's /jogar, /sair, /time and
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
  // The teams' colours aren't picked any more (Luan, 2026-12-11: every screen is blue and orange): no !cor.
  if (comando !== "time") return ""
  const r = await mudar(tabela, (e) => nomear(e, { login }, texto), agora)
  const s = r.estado.sorteio
  if (r.codigo === "sem-sorteio") return "Nenhum time sorteado agora."
  if (r.codigo === "rodizio") return "No rodízio as duplas mudam a cada partida: os times não têm nome."
  if (r.codigo === "nao-capitao") return "Quem escolhe o nome é o primeiro sorteado de cada time."
  if (r.codigo === "vazio") return `Pra dar nome ao seu time: ${c}time e o nome.`
  if (r.codigo === "filtro") return "Esse nome não passou no filtro. Tenta outro."
  return `Agora o time de ${nome} é “${s.times[r.time].nome}”.`
}

/**
 * The dock's actions (POST /pareamento with the stream's key): { acao, ... }. Returns [status, body]; on success the
 * body is the public state. Winning a match gives its viewers SIGMA_VITORIA Σ (`tabela.somar`), taking it back takes
 * them back. `{ acao: "nick", nick, login }` ties an in-game name to a login (`definirNick`; login null unties it).
 */
export async function acaoDoDock(tabela, corpo, dono, agora = new Date(), semente = () => randomInt(2 ** 32)) {
  const acao = corpo?.acao
  let mexer = []
  let antes = null
  let desfeito = null // Voltar: the step taken back
  const fn = (e) => {
    mexer = []
    antes = e.sorteio
    desfeito = null
    // Voltar puts the draw back as it was, its bolão and Σ included (the step's own Σ, the other way).
    if (acao === "voltar") {
      const r = voltar(e, corpo.id ? String(corpo.id) : null)
      if (r.erro) return r
      mexer = r.sigma.map((x) => ({ ...x, logins: x.logins.filter((l) => l !== dono) }))
      desfeito = r.passo
      return r
    }
    let r = fazer(e)
    if (r.erro || !r.estado) return r
    // Teams made by hand have the sizes Luan leaves them with, whatever he changes.
    if (r.estado !== e && r.estado.sorteio?.formato.livre) r = { ...r, estado: { ...r.estado, sorteio: T.medir(structuredClone(r.estado.sorteio)) } }
    // The palpites follow the matches (closed by their first game, dropped when a match's teams change), and the
    // bolão's prize follows the draw's end, given or taken back.
    const como = antes && r.ids && Object.keys(r.ids).length ? T.trocarIds(structuredClone(antes), r.ids) : antes
    const ajustado = ajustarPalpites(como, r.estado.sorteio, agora)
    if (ajustado !== r.estado.sorteio) r = { ...r, estado: { ...r.estado, sorteio: ajustado } }
    mexer = mexer.concat(sigmaDoBolao(antes, r.estado.sorteio))
    // A step Voltar can take back.
    if (CORRIGIVEIS.has(acao) && r.estado !== e) r = { ...r, estado: guardarPasso(e, r.estado, acao, corpo, mexer, agora, dono) }
    return r
  }
  const fazer = (e) => {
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
      case "trazer": {
        // The latest draw's players back on the list, after whoever is on it, up to its size.
        const novos = ultimosJogadores(e, dono).filter((x) => !e.inscritos.some((i) => i.login === x.login))
        if (!novos.length) return { erro: ultimosJogadores(e, dono).length ? "Os jogadores do último sorteio já estão na lista." : "Não tem sorteio anterior." }
        const cabem = novos.slice(0, Math.max(0, MAX_INSCRITOS - e.inscritos.length)).map((x) => ({ ...x, em: agora.toISOString() }))
        if (!cabem.length) return { erro: "A lista está cheia." }
        return { estado: { ...e, inscritos: [...e.inscritos, ...cabem] } }
      }
      case "sortear":
      case "refazer": {
        const refazer = acao === "refazer"
        if (refazer && !s) return { erro: "Nenhum sorteio pra refazer." }
        if (refazer && s.formato.livre) return { erro: "Esses times foram montados na mão: muda neles direto." }
        if (refazer && comecou(s)) return { erro: "Esse sorteio já tem partida decidida: encerra ele e sorteia de novo." }
        if (!refazer && aberto(e)) return { erro: "Ainda tem um sorteio na tela: encerra ele antes." }
        const tirar = new Set(Array.isArray(corpo.tirar) ? corpo.tirar : [])
        // A redraw draws again from the same list, minus whoever Luan took out (someone who left).
        const lista = (refazer ? s.inscritos : e.inscritos).filter((i) => !tirar.has(i.login))
        // A redraw keeps the format when the shorter list still allows it, else its team size's suggestion, else the first.
        // (a rodízio with whoever is left)
        const comQuemFicou = refazer && corpo.formato?.estilo === "rodizio" ? { ...corpo.formato, times: lista.length + (corpo.formato.luan ? 1 : 0) } : null
        const formato = formatoDe(lista.length, corpo.formato) ?? (comQuemFicou && formatoDe(lista.length, comQuemFicou)) ?? (refazer ? (formatoDe(lista.length, { tam: corpo.formato?.tam }) ?? formatos(lista.length)[0]) : null)
        if (!formato && !refazer && lista.length < MINIMO) return { erro: `Com menos de ${MINIMO} na lista é casual: o sorteio começa com ${MINIMO}.` }
        if (!formato) return { erro: refazer ? "Sobrou gente de menos pra sortear." : "Esse formato não fecha com essa lista." }
        // The series: as asked, else a redraw's as it was.
        const melhorDe = corpo.formato?.melhorDe ?? (refazer ? s.formato.melhorDe : 1)
        const pedido = corpo.formato ?? {}
        const mdFinal = Number(pedido.mdFinal ?? (refazer ? s.formato.mdFinal : 0))
        const reservas = pedido.reservas === true || (refazer && pedido.reservas === undefined && !!s.formato.reservas)
        const presos = fixosDe(corpo.fixos, lista, formato, dono)
        if (presos?.erro) return presos
        const sorteado = sortear(lista, { ...formato, melhorDe, mdFinal, reservas }, semente(), dono, agora, e.ranks, corpo.equilibrar !== false, presos)
        // The 3rd place match as part of the format (2026-12-11): asked for, or a redraw's that had one; only where
        // the bracket has two real semifinals (terceiroLugar refuses the rest, and the draw goes on without it).
        const comTerceiro = corpo.terceiro === true || (refazer && corpo.terceiro !== false && s.partidas.some((p) => p.terceiro))
        const novo = comTerceiro ? (terceiroLugar(sorteado, true).sorteio ?? sorteado) : sorteado
        const tirados = new Set(novo.ordem)
        // Whoever was drawn is off the list; whoever wasn't (a list too long) stays for the next.
        const inscritos = e.inscritos.filter((i) => !tirados.has(i.login))
        // A redraw puts back on the list whoever the first draw had taken and this one doesn't.
        const devolvidos = refazer ? s.ordem.filter((l) => l !== dono && !tirados.has(l) && !tirar.has(l) && !inscritos.some((i) => i.login === l)) : []
        const voltam = devolvidos.map((l) => ({ login: l, nome: s.nomes[l] ?? l, em: agora.toISOString() }))
        const anteriores = !refazer && s ? [resumo(s), ...e.anteriores].slice(0, ANTERIORES) : e.anteriores
        return { estado: { ...e, inscritos: [...inscritos, ...voltam], sorteio: novo, anteriores } }
      }
      // The teams as Luan made them, no draw: { times: [{ nome, logins }], formato, terceiro }.
      case "montar": {
        if (aberto(e)) return { erro: "Ainda tem um sorteio na tela: encerra ele antes." }
        const conhecidos = Object.assign({}, ...[...e.anteriores].reverse().map((x) => x.nomes), s?.nomes, Object.fromEntries(e.inscritos.map((i) => [i.login, i.nome])))
        const times = (Array.isArray(corpo.times) ? corpo.times : []).slice(0, MAX_TIMES + 1).map((t) => ({
          nome: t?.nome,
          jogadores: (Array.isArray(t?.logins) ? t.logins : [])
            .slice(0, MAX_POR_TIME + 1)
            .map((l) => String(l ?? "").trim().replace(/^@/, "").toLowerCase())
            .map((login) => ({ login, nome: conhecidos[login] ?? login })),
        }))
        const r = montarNaMao(times, { ...corpo.formato, terceiro: corpo.terceiro === true }, semente(), dono, agora, e.ranks)
        if (r.erro) return r
        const jogam = new Set(r.sorteio.ordem)
        const anteriores = s ? [resumo(s), ...e.anteriores].slice(0, ANTERIORES) : e.anteriores
        return { estado: { ...e, inscritos: e.inscritos.filter((i) => !jogam.has(i.login)), sorteio: r.sorteio, anteriores } }
      }
      case "vencer":
      case "desfazer":
      case "jogo":
      case "editar-jogo":
      case "inverter-jogo":
      case "inserir-jogo":
      case "mover-jogo":
      case "serie":
      case "jogar": {
        if (!s) return { erro: "Nenhum sorteio agora." }
        const id = corpo.partida === null || corpo.partida === undefined ? null : String(corpo.partida)
        const POR = {
          vencer: () => vencer(s, id, corpo.lado ?? null),
          desfazer: () => desfazer(s, id),
          jogo: () => registrarJogo(s, id, corpo.a, corpo.b, corpo.origem ?? null, { jogadores: corpo.jogadores, em: quando(corpo.em, agora) }),
          "editar-jogo": () => editarJogo(s, id, Number(corpo.jogo), corpo.a, corpo.b),
          "inverter-jogo": () => inverterJogo(s, id, Number(corpo.jogo)),
          "inserir-jogo": () => inserirJogo(s, id, corpo.antesDe ?? null, corpo.a, corpo.b, +agora),
          "mover-jogo": () => moverJogo(s, id, Number(corpo.jogo), String(corpo.para ?? ""), corpo.inverter === true),
          serie: () => definirSerie(s, id, corpo.melhorDe),
          jogar: () => jogarAgora(s, id),
        }
        const r = POR[acao]()
        if (r.erro) return r
        mexer = (r.sigma ?? []).map((x) => ({ logins: x.logins.filter((l) => l !== dono), n: x.n }))
        return { estado: { ...e, sorteio: r.sorteio } }
      }
      // The bolão (`abrirPalpites`): { partida, aberto }. The dock closes a match as the Campeonato scene shows it live.
      case "palpites": {
        if (!s) return { erro: "Nenhum sorteio agora." }
        const r = abrirPalpites(s, String(corpo.partida ?? ""), corpo.aberto === true, agora)
        if (r.erro) return r
        return r.sorteio === s ? { estado: e } : { estado: { ...e, sorteio: r.sorteio } }
      }
      case "terceiro": {
        // Also once the final is over: the 3rd place match can come after it.
        if (!s) return { erro: "Nenhum sorteio aberto." }
        const r = terceiroLugar(s, corpo.ligado !== false)
        if (r.erro) return r
        return { estado: { ...e, sorteio: r.sorteio } }
      }
      case "substituir": {
        if (!aberto(e)) return { erro: "Nenhum sorteio aberto." }
        const sai = String(corpo.sai ?? "")
        const entra = String(corpo.entra ?? "").trim().replace(/^@/, "").toLowerCase()
        if (entra !== dono && !LOGIN.test(entra)) return { erro: "Esse login não vale." }
        const daLista = e.inscritos.find((i) => i.login === entra)
        const nome = daLista?.nome ?? (s.nomes[entra] || exibido(entra, corpo.nome))
        const r = substituir(s, sai, entra, nome, dono, e.ranks[entra]?.rank)
        if (r.erro) return r
        // Whoever comes in from the list is off it, like the drawn.
        return { estado: { ...e, inscritos: e.inscritos.filter((i) => i.login !== entra), sorteio: r.sorteio } }
      }
      // The teams by hand (2026-12-12): a player to another team, out of theirs, someone in; two teams' places.
      case "mover-jogador":
      case "tirar-do-time":
      case "colocar":
      case "trocar-lugares": {
        if (!aberto(e)) return { erro: "Nenhum sorteio aberto." }
        const login = String(corpo.login ?? "").trim().replace(/^@/, "").toLowerCase()
        let r
        if (acao === "trocar-lugares") r = trocarLugares(s, Number(corpo.x), Number(corpo.y))
        else if (login !== dono && !LOGIN.test(login)) return { erro: "Esse login não vale." }
        else if (acao === "mover-jogador") r = moverJogador(s, login, Number(corpo.time), dono)
        else if (acao === "tirar-do-time") r = tirarDoTime(s, login, dono, +agora)
        else {
          const daLista = e.inscritos.find((i) => i.login === login)
          r = colocarNoTime(s, Number(corpo.time), login, daLista?.nome ?? (s.nomes[login] || exibido(login, corpo.nome)), dono, e.ranks[login]?.rank)
        }
        if (r.erro) return r
        // Whoever comes in from the list is off it, like the drawn.
        const inscritos = acao === "colocar" ? e.inscritos.filter((i) => i.login !== login) : e.inscritos
        return { estado: { ...e, inscritos, sorteio: r.sorteio }, ids: r.ids }
      }
      // The shape by hand (2026-12-29): another style, a team more, a team less.
      case "formato": {
        if (!aberto(e)) return { erro: "Nenhum sorteio aberto." }
        const r = mudarFormato(s, corpo.formato)
        return r.erro ? r : { estado: { ...e, sorteio: r.sorteio } }
      }
      case "novo-time": {
        if (!aberto(e)) return { erro: "Nenhum sorteio aberto." }
        const logins = (Array.isArray(corpo.logins) ? corpo.logins : []).slice(0, ESTILOS.rodizio.max).map((l) => String(l ?? "").trim().replace(/^@/, "").toLowerCase()).filter(Boolean)
        if (logins.some((l) => l !== dono && !LOGIN.test(l))) return { erro: "Esse login não vale." }
        const quem = logins.map((login) => ({ login, nome: e.inscritos.find((i) => i.login === login)?.nome ?? s.nomes[login] ?? login, rank: e.ranks[login]?.rank }))
        const contra = corpo.contra === null || corpo.contra === undefined ? null : Number(corpo.contra)
        const r = novoTime(s, quem, corpo.nome, contra, dono, +agora)
        if (r.erro) return r
        return { estado: { ...e, inscritos: e.inscritos.filter((i) => !logins.includes(i.login)), sorteio: r.sorteio }, ids: r.ids }
      }
      case "tirar-time": {
        if (!aberto(e)) return { erro: "Nenhum sorteio aberto." }
        const r = tirarOTime(s, Number(corpo.time), dono)
        if (r.erro) return r
        // Its players go back to the list.
        const voltam = r.sairam.filter((l) => l !== dono && !e.inscritos.some((i) => i.login === l)).map((l) => ({ login: l, nome: s.nomes[l] ?? l, em: agora.toISOString() }))
        return { estado: { ...e, inscritos: [...e.inscritos, ...voltam].slice(0, MAX_INSCRITOS), sorteio: r.sorteio } }
      }
      case "revanche":
        if (!s) return { erro: "Nenhum sorteio pra repetir." }
        if (aberto(e)) return { erro: "Esse sorteio ainda não acabou." }
        return { estado: { ...e, sorteio: revanche(s), anteriores: [resumo(s), ...e.anteriores].slice(0, ANTERIORES) } }
      case "nomear": {
        const r = nomear(e, { time: Number(corpo.time) }, corpo.nome)
        if (r.codigo === "ok") return r
        return { erro: { "sem-sorteio": "Nenhum sorteio aberto.", rodizio: SO_JOGADORES, "nao-capitao": "Esse time não existe.", vazio: "Escreve um nome.", filtro: "Esse nome não passou no filtro." }[r.codigo] }
      }
      case "rank": {
        const login = String(corpo.login ?? "").trim().replace(/^@/, "").toLowerCase()
        if (!LOGIN.test(login)) return { erro: "Esse login não vale." }
        const id = corpo.rank === null || corpo.rank === "" ? null : String(corpo.rank)
        if (id !== null && !rankDe(id)) return { erro: "Esse rank não existe." }
        return definirRank(e, login, id, "painel", agora)
      }
      // Not news for the Discord server (not in AVISAM): only who's who in the game.
      case "nick":
        return definirNick(e, corpo.nick, corpo.login)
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
  for (const m of mexer) if (m.logins.length) await tabela.somar(m.logins, m.n, m.de ?? "vitorias")
  // Every draw kept for good as it changes (disputas.mjs): the one on screen, the one a redraw replaced (marked), and
  // the one a rematch or Encerrar put away.
  if (tabela.arquivar && acao !== "palpites") {
    const depois = r.estado.sorteio
    // Voltar from a draw that wasn't there before (a draw, a redraw, a rematch taken back): it's kept as a redraw, never shown.
    if (desfeito && antes && (!depois || idDe(antes) !== idDe(depois))) await tabela.arquivar(antes, { refeito: true })
    if (antes && acao === "refazer") await tabela.arquivar(antes, { refeito: true })
    else if (antes && antes !== depois && (acao === "revanche" || acao === "encerrar")) await tabela.arquivar(antes)
    if (depois && depois !== antes) await tabela.arquivar(depois)
  }
  return [200, publico(r.estado, agora)]
}

// --- The Discord server ------------------------------------------------------------------------------------------

// What may change the draw the Discord server shows: the dock's actions on it and the chat's !time and !cor.
export const AVISAM = new Set(["sortear", "montar", "refazer", "terceiro", "vencer", "desfazer", "jogo", "editar-jogo", "inverter-jogo", "inserir-jogo", "mover-jogo", "serie", "nomear", "substituir", "mover-jogador", "tirar-do-time", "colocar", "trocar-lugares", "formato", "novo-time", "tirar-time", "revanche", "voltar", "discord", "time"])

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

/** Who Luan put in a team by hand before the draw ({ login: team index }), checked against the list and the format: that, null, or { erro }. */
function fixosDe(fixos, lista, formato, dono) {
  const pares = Object.entries(fixos ?? {}).map(([l, t]) => [l, Number(t)])
  if (!pares.length || formato.estilo === "rodizio") return null
  const cheio = Array(formato.times).fill(0)
  for (const [login, time] of pares) {
    if (login === dono ? !formato.luan : !lista.some((i) => i.login === login)) return { erro: `${login === dono ? "Eu não estou" : `${login} não está`} entre quem joga: tira do time.` }
    if (!Number.isInteger(time) || !formato.times || time < 0 || time >= formato.times) return { erro: "Tem gente num time que esse formato não tem." }
    if (++cheio[time] > formato.tam) return { erro: `O Time ${time + 1} tem gente demais pra ${formato.tam}v${formato.tam}.` }
  }
  return Object.fromEntries(pares)
}

/** When a game noted by hand ended: `em` (ms) if it's within the two days before `agora`, else `agora`'s. */
const quando = (em, agora) => {
  const t = Number(em)
  return Number.isFinite(t) && t <= +agora && +agora - t <= 2 * 86_400_000 ? t : +agora
}

/** A draw as kept among the earlier ones: who played and who won. */
const resumo = (s) => ({ id: s.id, formato: s.formato, times: s.times.filter((t) => !t.dupla).map(({ nome, logins }) => ({ nome, logins })), nomes: s.nomes, campeao: s.campeao })

/**
 * Who played the latest draw (the one on screen, else the last put away), as its teams ended, substitutes in, Luan
 * out (he comes in by the format): { login, nome } each, for "trazer" (Luan, 2026-12-06: "reutilizar os jogadores do
 * último sorteio pra fazer um novo sorteio", without everyone typing !jogar again).
 */
export function ultimosJogadores(estado, dono = DONO_PADRAO) {
  const s = estado.sorteio ?? estado.anteriores?.[0]
  if (!s) return []
  return [...new Set(s.times.filter((t) => !t.saiu).flatMap((t) => (t.dupla ? [] : t.logins)))].filter((l) => l !== dono).map((login) => ({ login, nome: s.nomes?.[login] ?? login }))
}
