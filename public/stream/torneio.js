// A viewers' tournament's shape (2026-12-29; Luan: "melhorar o chaveamento de torneios incompletos… ter melhor controle
// nas personalizações… 5 jogadores disputam 2v2 com todas as possíveis combinações, e ganha quem tiver melhor
// desempenho absoluto"): which matches each style has, who goes where as they're decided, the table, the champion and
// the podium. Pure, no DOM and no table: the Σ API runs it (infra/sigma/torneio.mjs is a link to this file) and the
// Pareamento dock too, to say what a format costs before it's drawn. infra/sigma/torneio.test.mjs tests it.
//
// Every style is a list of matches between two teams (`partidas`: { id "round-n", rodada, a, b, vencedor, bye,
// melhorDe, jogos }), so whatever plays, scores or shows a match works the same in all of them. What a style adds:
//   de       where a side comes from: { a: { v: id } (that match's winner) | { d: id } (its loser) | { pos: 1, grupo }
//            (that place in a group's table, once the group is over) }; a plain bracket's is implied by the ids
//   grupo    the table the match counts for
//   nome     how the screens call it ("Grupo A", "Desafio 2", "Partida 3 de 5"); a plain bracket's comes from its round
//   repescagem  a bye whose team is the first round's n-th best loser
//
// The styles:
//   mata     knockout. With a count that isn't a power of two the first drawn go straight on, or, with `repescagem`,
//            the best losers of the first round fill the places
//   pontos   everyone plays everyone, the table decides; with `final`, its first two play for the title
//   grupos   two groups, then semifinals (1st × the other's 2nd) and final
//   escada   the winner stays: each team, in turn, challenges whoever won the last match; the last one standing wins
//   rodizio  each for themselves: the partner changes every match, a win counts for each of the pair, the table is by
//            person (padel's "americano", beach tennis' "Super 8"). Its `times` are the players first, one team each (the
//            table, the champion and the podium), then the pairs that play the matches (`dupla`)

export const ESTILOS = {
  mata: { nome: "Mata-mata", min: 2, max: 16, resumo: "Perdeu, saiu. O mais rápido por time." },
  pontos: { nome: "Todos contra todos", min: 3, max: 8, resumo: "Cada time enfrenta todos os outros e a tabela decide. Bom pra 3 a 5 times." },
  grupos: { nome: "Grupos e semifinal", min: 5, max: 12, resumo: "Dois grupos; os dois primeiros de cada vão pra semifinal." },
  escada: { nome: "Quem ganha fica", min: 3, max: 10, resumo: "O vencedor segue na quadra e o próximo time desafia. Ganha quem vencer o último desafio." },
  rodizio: { nome: "Rodízio", min: 4, max: 12, resumo: "Cada um por si: o parceiro muda toda partida e ganha quem somar mais vitórias." },
}
export const TERCEIRO = "terceiro"
// A game with its lobby, from the 2026-12-11 tournament (about ten games in an hour and a half).
export const MINUTOS_POR_JOGO = 9
// How many games a series takes on average.
const JOGOS_POR_SERIE = { 1: 1, 3: 2.5, 5: 4, 7: 5.5 }

export const acima = (n) => 2 ** Math.ceil(Math.log2(Math.max(1, n)))
export const estiloDe = (formato) => formato?.estilo ?? "mata"
/** A match both teams are in, not a bye. */
export const pronta = (p) => !!p && !p.bye && p.a !== null && p.b !== null
/** A series' games won by each side, [a's, b's]. */
export const vitorias = (p) => (p.jogos ?? []).reduce((v, j) => (j.a > j.b ? [v[0] + 1, v[1]] : [v[0], v[1] + 1]), [0, 0])

const nova = (rodada, k, a, b, melhorDe, extra = {}) => ({ id: `${rodada}-${k}`, rodada, a, b, vencedor: null, bye: false, melhorDe, jogos: [], ...extra })

// --- The styles' matches -------------------------------------------------------------------------------------------

/** The bracket's first-round order for `s` slots (a power of two): 0 v s−1, so the first drawn meet the byes. */
function ordem(s) {
  let l = [0]
  while (l.length < s) l = l.flatMap((x) => [x, l.length * 2 - 1 - x])
  return l
}

/**
 * A knockout's matches for `t` teams: { id "r-k", rodada, a, b (team indexes, null while unknown), vencedor (a team
 * index or null), bye, melhorDe (a series of games: 1, 3, 5 or 7), jogos ([{ a, b }]: each game's goals, a's and b's) }.
 * Two teams are one match; more, a bracket where the first round's byes are already decided.
 */
export function chave(t, melhorDe = 1) {
  const s = acima(t)
  const seeds = ordem(s)
  const partidas = []
  for (let k = 0; k < s / 2; k++) {
    const a = seeds[2 * k] < t ? seeds[2 * k] : null
    const b = seeds[2 * k + 1] < t ? seeds[2 * k + 1] : null
    partidas.push({ ...nova(0, k, a, b, melhorDe), vencedor: b === null ? a : a === null ? b : null, bye: a === null || b === null })
  }
  for (let r = 1, n = s / 4; n >= 1; r++, n /= 2) for (let k = 0; k < n; k++) partidas.push(nova(r, k, null, null, melhorDe))
  levar(partidas)
  return partidas
}

/** How many of the first round's losers a knockout of `t` teams brings back (0: it needs none; three teams' is its own). */
export const repescados = (t) => (t === 3 ? 1 : t < 5 ? 0 : acima(Math.ceil(t / 2)) - Math.ceil(t / 2))

/** A knockout where everyone plays the first round (one bye at most, with an odd count) and its best losers fill the next. */
function chaveComRepescagem(t, melhorDe) {
  // Three teams: the loser of the first match has another go, against the one who waited.
  if (t === 3) return [nova(0, 0, 0, 1, melhorDe, { nome: "1ª partida" }), nova(1, 0, null, 2, melhorDe, { nome: "Repescagem", de: { a: { d: "0-0" } } }), nova(2, 0, null, null, melhorDe, { nome: "Final", de: { a: { v: "0-0" }, b: { v: "1-0" } } })]
  const lugares = acima(Math.ceil(t / 2))
  const voltam = repescados(t)
  const partidas = []
  // Each best loser meets a winner or whoever had the bye, never another loser.
  let time = 0
  for (let k = 0, i = 0; k < lugares; k++) {
    if (k % 2 && i < voltam) partidas.push(nova(0, k, null, null, melhorDe, { bye: true, repescagem: i++ }))
    else if (k === 0 && t % 2) partidas.push({ ...nova(0, k, time++, null, melhorDe), bye: true })
    else partidas.push(nova(0, k, time++, time++, melhorDe, { nome: "1ª rodada" }))
  }
  for (let r = 1, n = lugares / 2; n >= 1; r++, n /= 2) for (let k = 0; k < n; k++) partidas.push(nova(r, k, null, null, melhorDe))
  return partidas
}

/** Everyone against everyone among `times` (indexes), by rounds where nobody plays twice, the sides taken in turn: [[[a, b], …], …]. */
function rodadasDe(times) {
  const l = times.length % 2 ? [...times, null] : [...times]
  const rodadas = []
  for (let r = 0; r < l.length - 1; r++) {
    const desta = []
    for (let i = 0; i < l.length / 2; i++) {
      const par = [l[i], l[l.length - 1 - i]]
      if (par.includes(null)) continue
      desta.push((r + i) % 2 ? par.reverse() : par)
    }
    rodadas.push(desta)
    l.splice(1, 0, l.pop())
  }
  return rodadas
}

const GERAL = "geral"

function pontos(t, melhorDe, comFinal) {
  const rodadas = rodadasDe([...Array(t).keys()])
  const partidas = rodadas.flatMap((desta, r) => desta.map(([a, b], k) => nova(r, k, a, b, melhorDe, { grupo: GERAL, nome: `${r + 1}ª rodada`, de: {} })))
  if (comFinal) partidas.push(nova(rodadas.length, 0, null, null, melhorDe, { nome: "Final", de: { a: { pos: 1, grupo: GERAL }, b: { pos: 2, grupo: GERAL } } }))
  return partidas
}

function grupos(t, melhorDe) {
  const meio = Math.ceil(t / 2)
  const times = [...Array(t).keys()]
  const porGrupo = { A: rodadasDe(times.slice(0, meio)), B: rodadasDe(times.slice(meio)) }
  const total = Math.max(porGrupo.A.length, porGrupo.B.length)
  const partidas = []
  for (let r = 0; r < total; r++) {
    let k = 0
    for (const g of ["A", "B"]) for (const [a, b] of porGrupo[g][r] ?? []) partidas.push(nova(r, k++, a, b, melhorDe, { grupo: g, nome: `Grupo ${g}`, de: {} }))
  }
  const semi = (k, x, y) => nova(total, k, null, null, melhorDe, { nome: "Semifinal", de: { a: { pos: 1, grupo: x }, b: { pos: 2, grupo: y } } })
  partidas.push(semi(0, "A", "B"), semi(1, "B", "A"))
  partidas.push(nova(total + 1, 0, null, null, melhorDe, { nome: "Final", de: { a: { v: `${total}-0` }, b: { v: `${total}-1` } } }))
  return partidas
}

const nomeDoDesafio = (k, total) => (k === total - 1 ? "Último desafio" : k === 0 ? "Abertura" : `Desafio ${k}`)
function escada(t, melhorDe) {
  const partidas = [nova(0, 0, 0, 1, melhorDe, { de: {} })]
  for (let k = 1; k < t - 1; k++) partidas.push(nova(k, 0, null, k + 1, melhorDe, { de: { a: { v: `${k - 1}-0` } } }))
  return nomearDesafios(partidas)
}
function nomearDesafios(partidas) {
  partidas.forEach((p, k) => (p.nome = nomeDoDesafio(k, partidas.length)))
  return partidas
}

/** The matches of `formato` ({ estilo, melhorDe, mdFinal, final, repescagem }) for `t` teams, but the rodízio's (it draws pairs: `rodizio`). */
export function montarPartidas(formato, t) {
  const md = formato.melhorDe ?? 1
  const estilo = estiloDe(formato)
  const partidas =
    estilo === "pontos" ? pontos(t, md, !!formato.final) : estilo === "grupos" ? grupos(t, md) : estilo === "escada" ? escada(t, md) : formato.repescagem && repescados(t) ? chaveComRepescagem(t, md) : chave(t, md)
  // A longer series for the deciding match, where there's one.
  const f = decisiva({ formato, partidas })
  if (formato.mdFinal && f && partidas.length > 1) f.melhorDe = formato.mdFinal
  return partidas
}

// --- Who goes where ------------------------------------------------------------------------------------------------

/** Where side `l` of match `p` comes from (`de`, or what a bracket's ids imply), or null for a team set in it. */
export function fonte(p, l) {
  if (p.de) return p.de[l] ?? null
  if (p.terceiro) return { d: `${p.rodada - 1}-${l === "a" ? 0 : 1}` }
  if (p.rodada === 0) return null
  return { v: `${p.rodada - 1}-${2 * Number(p.id.split("-")[1]) + (l === "a" ? 0 : 1)}` }
}

const perdedorDe = (p) => (!p || p.bye || p.vencedor === null || p.vencedor === undefined ? null : p.vencedor === p.a ? p.b : p.a)

/**
 * Every side that comes from other matches filled in (or emptied) after a change, in place. A match whose teams changed
 * loses its games and its result, as they were played by a team that may not be there any more. Returns the winners
 * taken away that way (team indexes), whose Σ go back.
 */
export function levar(partidas) {
  const por = new Map(partidas.map((p) => [p.id, p]))
  const tirados = []
  const primeira = partidas.filter((p) => p.rodada === 0 && !p.bye)
  const voltam = partidas.some((p) => p.repescagem !== undefined) && primeira.every((p) => p.vencedor !== null) ? classificar(primeira, primeira.map(perdedorDe)).map((x) => x.time) : []
  const mesas = new Map()
  const mesa = (g) => {
    if (!mesas.has(g)) {
      const dela = partidas.filter((p) => p.grupo === g)
      mesas.set(g, dela.length && dela.every((p) => p.vencedor !== null) ? classificar(dela) : null)
    }
    return mesas.get(g)
  }
  const resolver = (f) => (f.v !== undefined ? (por.get(f.v)?.vencedor ?? null) : f.d !== undefined ? perdedorDe(por.get(f.d)) : (mesa(f.grupo)?.[f.pos - 1]?.time ?? null))
  for (const p of [...partidas].sort((x, y) => x.rodada - y.rodada || !!x.terceiro - !!y.terceiro)) {
    const lados = p.repescagem !== undefined ? { a: voltam[p.repescagem] ?? null, b: null } : { a: p.a, b: p.b }
    for (const l of ["a", "b"]) {
      const f = fonte(p, l)
      if (f) lados[l] = resolver(f)
    }
    if (lados.a !== p.a || lados.b !== p.b) {
      if (!p.bye && (p.vencedor !== null || p.jogos?.length)) {
        if (p.vencedor !== null) tirados.push(p.vencedor)
        p.vencedor = null
        p.jogos = []
        delete p.wo
      }
      p.a = lados.a
      p.b = lados.b
    }
    if (p.bye) p.vencedor = p.a ?? p.b
  }
  return tirados
}

// --- The table -----------------------------------------------------------------------------------------------------

/**
 * The table of `partidas` (only the decided ones count): [{ time, j, v, d, js (games' balance in series), gp, gc,
 * pts }], best first. `quem` are the ones in it (every team of the matches, if not given) and `daLinha(team)` which of
 * them a team's result counts for (itself; in the rodízio, each player of the pair). By wins, then the balance of
 * games (series), the balance of goals, goals scored, the match between them, the game's own points (the rodízio's) and
 * the order drawn, so there's always a first.
 */
export function classificar(partidas, quem = null, daLinha = (t) => [t], pontosDe = null) {
  const lista = quem ?? [...new Set(partidas.flatMap((p) => [p.a, p.b]))].filter((t) => t !== null).sort((x, y) => x - y)
  const linhas = new Map(lista.map((time) => [time, { time, j: 0, v: 0, d: 0, js: 0, gp: 0, gc: 0, pts: 0 }]))
  const venceu = new Map()
  for (const p of partidas) {
    if (!pronta(p) || p.vencedor === null) continue
    const [va, vb] = vitorias(p)
    const ga = (p.jogos ?? []).reduce((n, j) => n + j.a, 0)
    const gb = (p.jogos ?? []).reduce((n, j) => n + j.b, 0)
    for (const [t, outro, js, gp, gc] of [[p.a, p.b, va - vb, ga, gb], [p.b, p.a, vb - va, gb, ga]])
      for (const time of daLinha(t)) {
        const x = linhas.get(time)
        if (!x) continue
        x.j++
        if (p.vencedor === t) x.v++
        else x.d++
        if ((p.melhorDe ?? 1) > 1) x.js += js
        x.gp += gp
        x.gc += gc
        if (pontosDe) x.pts += pontosDe(p, time)
        if (p.vencedor === t) venceu.set(`${t}|${outro}`, (venceu.get(`${t}|${outro}`) ?? 0) + 1)
      }
  }
  const direto = (x, y) => (venceu.get(`${y.time}|${x.time}`) ?? 0) - (venceu.get(`${x.time}|${y.time}`) ?? 0)
  return [...linhas.values()].sort((x, y) => y.v - x.v || y.js - x.js || y.gp - y.gc - (x.gp - x.gc) || y.gp - x.gp || (pontosDe ? 0 : direto(x, y)) || y.pts - x.pts || x.time - y.time)
}

/** A rodízio's player's points in a match, as the game gave them (0 when the games weren't read from it). */
const pontosNoJogo = (s) => (p, time) => (p.jogos ?? []).reduce((n, j) => n + ((j.jogadores ?? []).find((x) => x.login === s.times[time].logins[0])?.pontos ?? 0), 0)

/** The draw's tables: [{ grupo ("A", or null for the only one), linhas }], or null for a style without one. */
export function tabelas(s) {
  const estilo = estiloDe(s.formato)
  if (estilo === "rodizio") {
    const jogadores = s.times.map((_, t) => t).filter((t) => !s.times[t].dupla)
    const daLinha = (t) => jogadores.filter((x) => s.times[t].logins.includes(s.times[x].logins[0]))
    return [{ grupo: null, linhas: classificar(s.partidas, jogadores, daLinha, pontosNoJogo(s)) }]
  }
  const nomes = [...new Set(s.partidas.map((p) => p.grupo).filter(Boolean))].sort()
  if (!nomes.length) return null
  return nomes.map((g) => ({ grupo: g === GERAL ? null : g, linhas: classificar(s.partidas.filter((p) => p.grupo === g)) }))
}

/** The match that decides the title (a bracket's final, the last challenge), or null when the table does. */
export function decisiva(s) {
  const estilo = estiloDe(s.formato)
  if (estilo === "rodizio" || (estilo === "pontos" && !s.formato.final)) return null
  return s.partidas.filter((p) => !p.terceiro).reduce((f, p) => (!f || p.rodada > f.rodada ? p : f), null)
}

/**
 * What follows from the results, in `s` itself: the sides filled in (`levar`), the champion, and for a style beyond the
 * bracket its `tabela` (`tabelas`) and, once it's over, its `podio` ([[1st], [2nd], [3rd…]], team indexes). Returns the
 * winners taken away (team indexes).
 */
export function apurar(s) {
  const tirados = levar(s.partidas)
  const estilo = estiloDe(s.formato)
  const f = decisiva(s)
  const mesas = tabelas(s)
  if (mesas) s.tabela = mesas
  else delete s.tabela
  const todas = s.partidas.every((p) => p.bye || p.vencedor !== null)
  s.campeao = f ? f.vencedor : todas && mesas ? mesas[0].linhas[0].time : null
  delete s.podio
  if (s.campeao !== null && estilo !== "mata") s.podio = podio(s, f, mesas)
  return tirados
}

function podio(s, f, mesas) {
  if (!f) return [0, 1, 2].map((n) => mesas[0].linhas.slice(n, n + 1).map((x) => x.time))
  const vice = perdedorDe(f)
  // Everyone against everyone and a final: the third is the table's next.
  if (estiloDe(s.formato) === "pontos") return [[s.campeao], [vice], mesas[0].linhas.map((x) => x.time).filter((t) => t !== s.campeao && t !== vice).slice(0, 1)]
  const terceiro = s.partidas.find((p) => p.terceiro)
  if (terceiro) return [[s.campeao], [vice], terceiro.vencedor === null ? [] : [terceiro.vencedor]]
  return [[s.campeao], [vice], s.partidas.filter((p) => p.rodada === f.rodada - 1 && pronta(p)).map(perdedorDe).filter((t) => t !== null)]
}

// --- The rodízio ---------------------------------------------------------------------------------------------------

/** Every way of `n` taken `k` by `k`. */
function combinacoes(lista, k) {
  if (!k) return [[]]
  return lista.flatMap((x, i) => combinacoes(lista.slice(i + 1), k - 1).map((c) => [x, ...c]))
}
const quantas = (n, k) => {
  let x = 1
  for (let i = 0; i < k; i++) x = (x * (n - i)) / (i + 1)
  return Math.round(x)
}
/** Every different match `n` people can make in teams of `tam`: who's in, and how they split. */
export const partidasPossiveis = (n, tam) => (quantas(n, 2 * tam) * quantas(2 * tam, tam)) / 2
const PARTIDAS_MAX = 21

/** How many matches each of `n` may play so all play the same: [{ cadaUm, partidas, todas (every combination) }]. */
export function opcoesDoRodizio(n, tam) {
  const opcoes = []
  if (n < 2 * tam) return opcoes
  const max = Math.min(PARTIDAS_MAX, partidasPossiveis(n, tam))
  for (let g = 1; (n * g) / (2 * tam) <= max; g++) if ((n * g) % (2 * tam) === 0 && (n * g) / (2 * tam) > 1) opcoes.push({ cadaUm: g, partidas: (n * g) / (2 * tam), todas: (n * g) / (2 * tam) === partidasPossiveis(n, tam) })
  return opcoes
}
/** The one to start from: about four matches each. */
export const rodizioPadrao = (n, tam) => [...opcoesDoRodizio(n, tam)].sort((x, y) => Math.abs(x.cadaUm - 4) - Math.abs(y.cadaUm - 4) || x.partidas - y.partidas)[0] ?? null

/**
 * A rodízio's matches still to play: [[side a, side b], …] of `quem` (any ids), after `feitas` (the same shape), so
 * each plays `cadaUm` in all. Partners repeat as little as possible, then rivals; whoever waited longer plays first.
 * `r` is a random source in [0, 1).
 */
export function sortearRodizio(quem, tam, cadaUm, r, feitas = []) {
  const n = quem.length
  const porPartida = 2 * tam
  if (n < porPartida) return []
  const jogou = quem.map((q) => feitas.filter((m) => m.flat().includes(q)).length)
  const falta = jogou.map((j) => Math.max(0, cadaUm - j))
  const total = Math.max(Math.ceil(falta.reduce((x, y) => x + y, 0) / porPartida), ...falta)
  if (!total) return []
  // The places left over go to whoever played the least.
  const cota = [...falta]
  for (let sobra = total * porPartida - falta.reduce((x, y) => x + y, 0); sobra > 0; sobra--) {
    const i = [...cota.keys()].filter((x) => cota[x] < total).sort((x, y) => jogou[x] + cota[x] - (jogou[y] + cota[y]) || x - y)[0]
    cota[i]++
  }
  const indice = new Map(quem.map((q, i) => [q, i]))
  const parceiros0 = new Int16Array(n * n)
  const rivais0 = new Int16Array(n * n)
  const contar = (m, parceiros, rivais) => {
    for (let i = 0; i < porPartida; i++)
      for (let j = i + 1; j < porPartida; j++) {
        const [x, y] = m[i] < m[j] ? [m[i], m[j]] : [m[j], m[i]]
        ;(i < tam === j < tam ? parceiros : rivais)[x * n + y]++
      }
  }
  for (const m of feitas) {
    const ids = m.flat().map((q) => indice.get(q))
    if (ids.every((x) => x !== undefined)) contar(ids, parceiros0, rivais0)
  }
  const marca = (m) => [m.slice(0, tam), m.slice(tam)].map((l) => [...l].sort((x, y) => x - y).join(",")).sort().join("|")
  const custo = (ms) => {
    const parceiros = parceiros0.slice()
    const rivais = rivais0.slice()
    for (const m of ms) contar(m, parceiros, rivais)
    let c = 50 * (ms.length - new Set(ms.map(marca)).size)
    for (let i = 0; i < parceiros.length; i++) c += 10 * parceiros[i] ** 2 + 3 * rivais[i] ** 2
    return c
  }
  let melhor = null
  // Every combination, when that's what was asked for: no search.
  if (!feitas.length && total === partidasPossiveis(n, tam)) {
    const ids = [...quem.keys()]
    melhor = { ms: combinacoes(ids, porPartida).flatMap((g) => combinacoes(g.slice(1), tam - 1).map((c) => [g[0], ...c, ...g.filter((x) => x !== g[0] && !c.includes(x))])), c: 0 }
  }
  // Fewer tries for a long one: the Lambda is slow, and one try already spreads the partners.
  const tentativas = total <= 7 ? 14 : total <= 12 ? 5 : 2
  for (let tentativa = 0; tentativa < tentativas && melhor?.c !== 0; tentativa++) {
    const resta = [...cota]
    const ms = []
    for (let k = 0; k < total; k++) {
      const m = [...resta.keys()].map((i) => [i, resta[i] + r() * 0.9]).sort((x, y) => y[1] - x[1]).slice(0, porPartida).map(([i]) => i)
      for (const i of m) resta[i]--
      for (let i = m.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1))
        ;[m[i], m[j]] = [m[j], m[i]]
      }
      ms.push(m)
    }
    let c = custo(ms)
    for (let mudou = true, voltas = 0; mudou && voltas < 12; voltas++) {
      mudou = false
      for (let x = 0; x < total * porPartida; x++)
        for (let y = x + 1; y < total * porPartida; y++) {
          const [p, q] = [ms[Math.floor(x / porPartida)], ms[Math.floor(y / porPartida)]]
          const [i, j] = [x % porPartida, y % porPartida]
          // In one match, a change of sides; between two, only whoever isn't already in the other.
          if (p === q ? i < tam === j < tam : p.includes(q[j]) || q.includes(p[i])) continue
          ;[p[i], q[j]] = [q[j], p[i]]
          const novo = custo(ms)
          if (novo < c) {
            c = novo
            mudou = true
          } else [p[i], q[j]] = [q[j], p[i]]
        }
    }
    if (!melhor || c < melhor.c) melhor = { ms: ms.map((m) => [...m]), c }
  }
  // The order: whoever waited the longest comes next.
  const ultima = quem.map((q) => feitas.findLastIndex((m) => m.flat().includes(q)))
  const resto = [...melhor.ms]
  const saida = []
  while (resto.length) {
    const agora = feitas.length + saida.length
    const espera = (m) => m.reduce((x, i) => x + (agora - ultima[i]) ** 2, 0)
    let k = 0
    for (let i = 1; i < resto.length; i++) if (espera(resto[i]) > espera(resto[k])) k = i
    const [m] = resto.splice(k, 1)
    for (const i of m) ultima[i] = agora
    // The blue side in turn.
    const lados = [m.slice(0, tam).map((i) => quem[i]), m.slice(tam).map((i) => quem[i])]
    saida.push(agora % 2 ? lados.reverse() : lados)
  }
  return saida
}

/**
 * A rodízio's teams and matches in `s`, in place: its players (`s.times` without `dupla`) as they are, the pairs of the
 * matches already played kept, and the rest drawn for whoever hasn't left (`saiu`), up to `formato.cadaUm` each.
 */
export function montarRodizio(s, r) {
  const jogadores = s.times.filter((t) => !t.dupla)
  const feitas = s.partidas.filter((p) => p.vencedor !== null || p.jogos?.length)
  const ladosDe = (p) => [s.times[p.a].logins, s.times[p.b].logins]
  const jogadas = feitas.map(ladosDe)
  const ativos = jogadores.filter((t) => !t.saiu).map((t) => t.logins[0])
  const faltam = sortearRodizio(ativos, s.formato.tam, s.formato.cadaUm, r, jogadas)
  const nomeDe = new Map(jogadores.map((t) => [t.logins[0], t.nome]))
  const times = [...jogadores]
  const indices = new Map()
  const dupla = (logins, antiga) => {
    const k = [...logins].sort().join("|")
    if (!indices.has(k)) {
      indices.set(k, times.length)
      times.push(antiga ?? { nome: logins.map((l) => nomeDe.get(l) ?? l).join(" + "), cor: jogadores[0].cor, detalhe: jogadores[0].detalhe, logins: [...logins], capitao: logins[0], dupla: true })
    }
    return indices.get(k)
  }
  const total = feitas.length + faltam.length
  const md = s.formato.melhorDe ?? 1
  const partidas = feitas.map((p, i) => {
    const [a, b] = [dupla(s.times[p.a].logins, s.times[p.a]), dupla(s.times[p.b].logins, s.times[p.b])]
    return { ...p, id: `${i}-0`, rodada: i, a, b, vencedor: p.vencedor === null ? null : p.vencedor === p.a ? a : b, nome: `Partida ${i + 1} de ${total}` }
  })
  for (const [a, b] of faltam) {
    const i = partidas.length
    partidas.push(nova(i, 0, dupla(a), dupla(b), md, { de: {}, nome: `Partida ${i + 1} de ${total}` }))
  }
  // What each match's id became, for whatever is kept by it (the palpites).
  const mapa = Object.fromEntries(feitas.map((p, i) => [p.id, `${i}-0`]))
  s.times = times
  s.partidas = partidas
  return mapa
}

// --- A team more, a team less --------------------------------------------------------------------------------------

/** Renames matches in place by `mapa` (old id → new): their ids, what comes from them, the one played now and the palpites. */
export function trocarIds(s, mapa) {
  const de = (id) => mapa[id] ?? id
  for (const p of s.partidas) {
    p.id = de(p.id)
    if (p.de) p.de = Object.fromEntries(Object.entries(p.de).map(([l, f]) => [l, f.v !== undefined ? { v: de(f.v) } : f.d !== undefined ? { d: de(f.d) } : f]))
  }
  if (s.agora) s.agora = de(s.agora)
  for (const k of ["palpites", "palpitesFechados"]) if (s[k]) s[k] = Object.fromEntries(Object.entries(s[k]).map(([id, x]) => [de(id), x]))
  return s
}

const jogada = (p) => !p.bye && (p.vencedor !== null || !!p.jogos?.length)
export const comecou = (s) => s.partidas.some(jogada)
export const timeJogou = (s, t) => s.partidas.some((p) => jogada(p) && (p.a === t || p.b === t))

/**
 * Team `t` (already the last of `s.times`) into the matches of `s`, in place, keeping what was played: a bracket gives
 * it an empty place, or a match against a team that hasn't played (`contra`, else the last one); a table, a match
 * against each; the escada, the last challenge. Returns { mapa } (the matches renamed) or { erro }.
 */
export function porTime(s, t, contra = null) {
  const estilo = estiloDe(s.formato)
  const md = s.formato.melhorDe ?? 1
  const quantos = t + 1
  if (quantos > ESTILOS[estilo].max) return { erro: `${ESTILOS[estilo].nome} vai até ${ESTILOS[estilo].max} times.` }
  const refazer = () => {
    const tinha = s.partidas.find((p) => p.terceiro)
    s.partidas = montarPartidas(s.formato, quantos)
    if (tinha) porTerceiro(s)
    return { mapa: {} }
  }
  if (estilo === "mata" && !s.partidas.some((p) => p.repescagem !== undefined || p.de)) return naChave(s, t, contra, md)
  if (!comecou(s)) return refazer()
  if (estilo === "mata") return { erro: "Com repescagem, time novo só entra antes da primeira partida." }
  if (estilo === "escada") {
    const n = s.partidas.length
    s.partidas.push(nova(n, 0, null, t, md, { de: { a: { v: `${n - 1}-0` } } }))
    nomearDesafios(s.partidas)
    return { mapa: {} }
  }
  // A table: a match against each one in it, after its rounds and before what comes from it.
  const depois = s.partidas.filter((p) => !p.grupo)
  if (depois.some(jogada)) return { erro: "A fase final já começou: time novo não entra mais." }
  const nomes = [...new Set(s.partidas.map((p) => p.grupo).filter(Boolean))]
  const doGrupo = (g) => [...new Set(s.partidas.filter((p) => p.grupo === g).flatMap((p) => [p.a, p.b]))]
  const grupo = nomes.sort((x, y) => doGrupo(x).length - doGrupo(y).length)[0]
  const rivais = doGrupo(grupo)
  const fim = Math.max(...s.partidas.filter((p) => p.grupo).map((p) => p.rodada)) + 1
  const mapa = {}
  for (const p of depois) {
    const id = p.id
    p.rodada += rivais.length
    if (!p.terceiro) mapa[id] = `${p.rodada}-${id.split("-")[1]}`
  }
  trocarIds(s, mapa)
  const novas = rivais.map((x, i) => nova(fim + i, 0, ...(i % 2 ? [t, x] : [x, t]), md, { grupo, nome: grupo === GERAL ? `${fim + i + 1}ª rodada` : `Grupo ${grupo}`, de: {} }))
  s.partidas = [...s.partidas.filter((p) => p.grupo), ...novas, ...depois]
  return { mapa }
}

function naChave(s, t, contra, md) {
  const depoisDe = (p) => s.partidas.find((q) => q.id === `${p.rodada + 1}-${Math.floor(Number(p.id.split("-")[1]) / 2)}`)
  const livres = s.partidas.filter((p) => p.bye && p.rodada === 0 && (p.a ?? p.b) !== null && !(depoisDe(p) && jogada(depoisDe(p))))
  const ocupar = (p) => {
    if (p.a === null) p.a = t
    else p.b = t
    p.bye = false
    p.vencedor = null
    p.jogos = []
    p.melhorDe = md
    return true
  }
  const pedido = (p) => contra === null || (p.a ?? p.b) === contra
  const vaga = livres.find(pedido)
  if (vaga) return ocupar(vaga), { mapa: {} }
  if (livres.length && contra === null) return ocupar(livres.at(-1)), { mapa: {} }
  // No empty place: a round more before the first, everyone through it but one, who meets the new team.
  const abertas = s.partidas.filter((p) => p.rodada === 0 && !p.bye && !jogada(p))
  const alvo = contra ?? abertas.at(-1)?.b ?? null
  if (alvo === null || !abertas.some((p) => p.a === alvo || p.b === alvo)) return { erro: contra === null ? "Todo mundo já jogou a primeira rodada: não tem mais onde encaixar um time." : "Esse time já jogou: escolhe outro adversário." }
  const mapa = Object.fromEntries(s.partidas.filter((p) => !p.terceiro).map((p) => [p.id, `${p.rodada + 1}-${p.id.split("-")[1]}`]))
  const primeira = s.partidas.filter((p) => p.rodada === 0).sort((x, y) => Number(x.id.split("-")[1]) - Number(y.id.split("-")[1]))
  const novas = primeira.flatMap((p, k) => [p.a, p.b].map((x, i) => (x === alvo ? nova(0, 2 * k + i, x, t, md) : { ...nova(0, 2 * k + i, x, null, md), bye: true, vencedor: x })))
  for (const p of s.partidas) p.rodada++
  trocarIds(s, mapa)
  s.partidas = [...novas, ...s.partidas]
  return { mapa }
}

/**
 * Team `t` out of `s`, in place, when it hasn't played (whoever played and left loses by W.O.): `s.times` without it
 * and every index after it one less. Returns { mapa } or { erro }.
 */
export function tirarTime(s, t) {
  const estilo = estiloDe(s.formato)
  if (timeJogou(s, t)) return { erro: "Esse time já jogou: dá W.O. nas partidas que faltam." }
  if (s.times.length - 1 < Math.max(2, ESTILOS[estilo].min)) return { erro: `${ESTILOS[estilo].nome} precisa de pelo menos ${Math.max(2, ESTILOS[estilo].min)} times.` }
  const antes = (x) => (x === null ? null : x > t ? x - 1 : x)
  if (!comecou(s)) {
    const tinha = s.partidas.some((p) => p.terceiro)
    s.times = s.times.filter((_, i) => i !== t)
    s.partidas = montarPartidas(s.formato, s.times.length)
    if (tinha) porTerceiro(s)
    return { mapa: {} }
  }
  if (estilo === "escada") return { erro: "Já começou: dá W.O. pro time que estiver na quadra." }
  if (estilo === "mata") {
    const p = s.partidas.find((x) => x.rodada === 0 && !x.bye && (x.a === t || x.b === t))
    if (!p) return { erro: "Esse time espera na próxima rodada: dá W.O. pro adversário." }
    if (p.a === t) p.a = null
    else p.b = null
    p.bye = true
  } else {
    const g = s.partidas.find((p) => p.grupo && (p.a === t || p.b === t))?.grupo
    if (new Set(s.partidas.filter((p) => p.grupo === g).flatMap((p) => [p.a, p.b])).size < 3) return { erro: "O grupo ficaria com um time só." }
    s.partidas = s.partidas.filter((p) => !p.grupo || (p.a !== t && p.b !== t))
  }
  s.times = s.times.filter((_, i) => i !== t)
  for (const p of s.partidas) for (const l of ["a", "b", "vencedor"]) p[l] = antes(p[l])
  return { mapa: {} }
}

/** Whether the draw can have a 3rd place match: two real semifinals behind the final. */
export function cabeTerceiro(s) {
  const f = decisiva(s)
  if (!f || f.rodada < 1 || !["mata", "grupos"].includes(estiloDe(s.formato))) return false
  return [0, 1].every((k) => {
    const q = s.partidas.find((p) => p.id === `${f.rodada - 1}-${k}`)
    return q && !q.bye && (!f.de || estiloDe(s.formato) === "grupos")
  })
}
/** The 3rd place match (the semifinals' losers) into `s`, in place; whether it could. */
export function porTerceiro(s) {
  if (!cabeTerceiro(s)) return false
  const f = decisiva(s)
  s.partidas.push({ id: TERCEIRO, rodada: f.rodada, terceiro: true, a: null, b: null, vencedor: null, bye: false, melhorDe: s.formato.melhorDe ?? f.melhorDe ?? 1, jogos: [] })
  levar(s.partidas)
  return true
}

// --- What a format costs -------------------------------------------------------------------------------------------

/**
 * What `formato` ({ estilo, tam, times (people, in the rodízio), melhorDe, mdFinal, final, repescagem, terceiro, cadaUm })
 * takes: { partidas, minutos, garante (matches everyone plays at least), diretos (teams through the first round without
 * playing), voltam (losers brought back) }, or null when the style doesn't take that many.
 */
export function plano(formato) {
  const estilo = estiloDe(formato)
  const t = formato.times
  const { min, max } = ESTILOS[estilo]
  if (!(t >= min && t <= max)) return null
  const md = formato.melhorDe ?? 1
  const conta = (n, m = md) => n * JOGOS_POR_SERIE[m] * MINUTOS_POR_JOGO
  if (estilo === "rodizio") {
    const o = opcoesDoRodizio(t, formato.tam).find((x) => x.cadaUm === formato.cadaUm) ?? rodizioPadrao(t, formato.tam)
    return o && { partidas: o.partidas, minutos: Math.round(conta(o.partidas)), garante: o.cadaUm, diretos: 0, voltam: 0, todas: o.todas }
  }
  const s = { formato, times: [], partidas: montarPartidas(formato, t) }
  if (formato.terceiro) porTerceiro(s)
  const reais = s.partidas.filter((p) => !p.bye)
  const fixas = [...Array(t).keys()].map((x) => reais.filter((p) => p.a === x || p.b === x).length)
  const volta = formato.repescagem && estilo === "mata" ? repescados(t) : 0
  return {
    partidas: reais.length,
    minutos: Math.round(reais.reduce((n, p) => n + conta(1, p.melhorDe), 0)),
    garante: Math.max(1, Math.min(...fixas)),
    diretos: estilo === "mata" ? s.partidas.filter((p) => p.bye && p.repescagem === undefined && (p.a ?? p.b) !== null).length : 0,
    voltam: volta,
  }
}

/**
 * How a format's sides are called: "2v2", or, for teams put together by hand with different sizes (`tamanhos`, blue's and
 * orange's), "2v4"; "" for a tournament of them, where each match has its own.
 */
export function ladosDe(formato) {
  if (!formato.tamanhos) return `${formato.tam}v${formato.tam}`
  return formato.tipo === "partida" ? formato.tamanhos.join("v") : ""
}

/**
 * The sizes of a draw put together by hand (`formato.livre`), from its teams as they are now: `tam` the biggest one's,
 * `tamanhos` only when they differ (a match's as its sides are, a tournament's smallest and biggest). In place.
 */
export function medir(s) {
  const n = s.times.map((t) => t.logins.length)
  const [menor, maior] = [Math.min(...n), Math.max(...n)]
  const formato = { ...s.formato, tam: maior }
  delete formato.tamanhos
  if (menor !== maior) {
    const p = s.partidas[0]
    formato.tamanhos = formato.tipo === "partida" ? [n[p.a], n[p.b]] : [menor, maior]
  }
  s.formato = { ...formato, descricao: descrever(formato) }
  return s
}

/** A format in a line, as the screens say it: "torneio de 2v2, 5 times", "rodízio de 2v2, 5 jogadores", "2v4". */
export function descrever(formato) {
  const tam = ladosDe(formato)
  if (formato.tipo === "partida") return tam
  const estilo = estiloDe(formato)
  const n = formato.times
  if (estilo === "rodizio") return `rodízio de ${tam}, ${n} jogadores`
  const quem = tam ? `${n} ${formato.tam === 1 ? "jogadores" : "times"}` : `${n} times de ${formato.tamanhos.join(" a ")}`
  const de = tam ? ` de ${tam}` : ""
  if (estilo === "pontos") return `todos contra todos${formato.final ? " e final" : ""}${de}, ${quem}`
  if (estilo === "grupos") return `grupos e semifinal${de}, ${quem}`
  if (estilo === "escada") return `quem ganha fica, ${tam ? `${tam}, ` : ""}${quem}`
  return `torneio${de}, ${quem}${formato.repescagem ? ", com repescagem" : ""}`
}

/**
 * Ways to put (almost) everyone of `n` on the list to play, one of each kind, the ones that leave fewer people out and
 * take about an hour first: [{ formato, titulo, plano, jogam, sobram }]. `formato` is what the dock draws (`reservas`
 * when a team has someone to take turns with).
 */
export function ideias(n, max = 5) {
  const saida = []
  const por = (formato, titulo) => {
    const p = plano({ ...formato, melhorDe: 1 })
    if (!p) return
    const cabem = formato.tam * formato.times - (formato.luan ? 1 : 0)
    const lugares = formato.estilo === "rodizio" ? formato.times - (formato.luan ? 1 : 0) : formato.reservas ? formato.times * 4 : cabem
    const jogam = Math.min(n, lugares)
    saida.push({ formato: { luan: false, ...formato }, titulo, plano: p, jogam, sobram: n - jogam })
  }
  if (n < 3) return saida
  if (n === 3) por({ estilo: "rodizio", tam: 2, times: 4, luan: true }, "Rodízio de 2v2 comigo")
  if (n >= 4) por({ estilo: "rodizio", tam: 2, times: Math.min(n, 12) }, "Rodízio de 2v2")
  if (n >= 6) por({ estilo: "rodizio", tam: 3, times: Math.min(n, 12) }, "Rodízio de 3v3")
  for (const tam of [1, 2, 3]) {
    const t = Math.min(16, Math.floor(n / tam))
    if (t < 2) continue
    const sobra = n - t * tam
    const base = { tam, times: t, ...(sobra && tam > 1 ? { reservas: true } : {}) }
    const nome = `${tam}v${tam}`
    if (t === 2) por({ ...base, estilo: "mata" }, `Uma partida de ${nome}`)
    if (t >= 3 && t <= 5) por({ ...base, estilo: "pontos" }, `Todos contra todos de ${nome}`)
    if (t >= 6 && t <= 10) por({ ...base, estilo: "grupos" }, `Grupos e semifinal de ${nome}`)
    if (t >= 4) por({ ...base, estilo: "mata", ...(repescados(t) ? { repescagem: true } : {}) }, `Mata-mata de ${nome}${repescados(t) ? " com repescagem" : ""}`)
    if (t >= 3 && t <= 8) por({ ...base, estilo: "escada" }, `Quem ganha fica, ${nome}`)
  }
  // Out: someone left aside; long: past an hour and a quarter; few: a single match each.
  const custo = (x) => 3 * x.sobram + Math.max(0, x.plano.minutos - 75) / 15 + Math.max(0, 2 - x.plano.garante) + (x.formato.reservas ? 0.5 : 0) + (x.formato.tam === 2 ? 0 : 0.4)
  saida.sort((x, y) => custo(x) - custo(y))
  // One of each style, then the next best.
  const vistos = new Set()
  const variadas = saida.filter((x) => !vistos.has(x.formato.estilo) && vistos.add(x.formato.estilo))
  return [...variadas, ...saida.filter((x) => !variadas.includes(x))].slice(0, max)
}
