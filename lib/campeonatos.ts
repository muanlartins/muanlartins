import { final, ladosDoJogo, nomeDaPartida, nomeDe, porTabela, type Disputa, type Jogador, type Jogo, type Partida } from "@/lib/disputas"
import { CHANNEL } from "@/lib/twitch"

/**
 * The viewers' matches in numbers (Luan, 2027-01-01: "assim que acaba o campeonato o pessoal quer ver como foram seus
 * números"): a draw's own address, how each one did in it, its highlights, and someone's numbers across all of them
 * against the crowd's. All of it computed in the browser from the kept draws (lib/disputas.ts).
 */

/** What the game counts for each player. */
export const MEDIDAS = ["gols", "assistencias", "defesas", "chutes", "pontos"] as const
export type Medida = (typeof MEDIDAS)[number]
export type Numeros = Record<Medida, number>
const zero = (): Numeros => ({ gols: 0, assistencias: 0, defesas: 0, chutes: 0, pontos: 0 })
const somar = (n: Numeros, x: Numeros) => {
  for (const m of MEDIDAS) n[m] += x[m]
}

/** A draw's place in the Museu's address: "campeonato-2026-12-31-1639", its day and time in Brasília (a rematch adds its number). */
export const PREFIXO = "campeonato-"
export function ancora(d: Disputa) {
  const em = new Date(d.em).toLocaleString("sv", { timeZone: "America/Sao_Paulo" })
  const revanche = Number(d.id.split("#").at(-1))
  return `${PREFIXO}${em.slice(0, 10)}-${em.slice(11, 13)}${em.slice(14, 16)}${revanche > 0 ? `-${revanche + 1}` : ""}`
}

/** A tournament, or one match between two teams. */
export const ehTorneio = (d: Disputa) => d.formato.tipo === "torneio"
/** The size of its teams: "2v2", or the two sides of an uneven match, "2v4". */
export const tamanho = (d: Disputa) => (d.formato.tamanhos?.length === 2 ? d.formato.tamanhos.join("v") : `${d.formato.tam}v${d.formato.tam}`)
/** Its teams, without the pairs a rodízio makes for its matches. */
export const timesDe = (d: Disputa) => d.times.filter((t) => !t.dupla)
/** Its name: a tournament by its size, a match by its teams. */
export const nomeDaDisputa = (d: Disputa) => (ehTorneio(d) ? `Torneio ${tamanho(d)}` : d.times.slice(0, 2).map((t) => t.nome).join(" × "))

/** One player in one game. */
export interface Atuacao {
  disputa: Disputa
  partida: Partida
  jogo: Jogo
  /** The game's number in its match, from 1. */
  n: number
  lado: "a" | "b"
  venceu: boolean
  /** Null when the game wasn't counted. */
  numeros: Jogador | null
}

/** A player in a draw. */
export interface Linha extends Numeros {
  /** Their login, or the in-game name of someone nobody knows. */
  id: string
  login: string | null
  nome: string
  /** Their team (index into `times`): the one they're listed in, or, coming in for someone, the one they played most for. */
  time: number | null
  jogos: number
  vitorias: number
  /** The games with numbers, what the averages divide by. */
  contados: number
  mvps: number
  atuacoes: Atuacao[]
}

/** Everyone who played in a draw with their numbers in it, most points first. */
export function linhasDe(d: Disputa): Linha[] {
  const linhas = new Map<string, Linha>()
  const porTime = new Map<string, Map<number, number>>()
  for (const p of d.partidas)
    p.jogos.forEach((j, i) => {
      const lados = ladosDoJogo(d, p, j)
      for (const lado of ["a", "b"] as const) {
        const semDono = (j.jogadores ?? []).filter((x) => !x.login && x.lado === lado)
        const todos = [...lados[lado].map((login) => ({ id: login, login, nome: nomeDe(d, login) })), ...semDono.map((x) => ({ id: `?${x.nome}`, login: null, nome: x.nome }))]
        for (const quem of todos) {
          const l = linhas.get(quem.id) ?? { ...quem, ...zero(), time: null, jogos: 0, vitorias: 0, contados: 0, mvps: 0, atuacoes: [] }
          linhas.set(quem.id, l)
          const numeros = (quem.login ? j.jogadores?.find((x) => x.login === quem.login) : semDono.find((x) => x.nome === quem.nome)) ?? null
          const venceu = lado === "a" ? j.a > j.b : j.b > j.a
          l.jogos++
          if (venceu) l.vitorias++
          if (numeros) {
            l.contados++
            somar(l, numeros)
            if (numeros.mvp) l.mvps++
          }
          l.atuacoes.push({ disputa: d, partida: p, jogo: j, n: i + 1, lado, venceu, numeros })
          const t = p[lado]
          if (t !== null) {
            const m = porTime.get(quem.id) ?? new Map<number, number>()
            porTime.set(quem.id, m.set(t, (m.get(t) ?? 0) + 1))
          }
        }
      }
    })
  for (const l of linhas.values()) {
    const listado = l.login ? d.times.findIndex((t) => t.logins.includes(l.login!)) : -1
    l.time = listado >= 0 ? listado : ([...(porTime.get(l.id) ?? [])].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null)
  }
  return [...linhas.values()].sort((x, y) => y.pontos - x.pontos || y.gols - x.gols || x.nome.localeCompare(y.nome))
}

/** The share of the shots that went in, in %; null without a shot. The game can count a goal with no shot. */
export const acerto = (n: Pick<Numeros, "gols" | "chutes">) => (n.chutes ? Math.min(100, Math.round((100 * n.gols) / n.chutes)) : null)

/**
 * The place a team took: 1 the champion, 2, 3 and 4 when something decided them. In a bracket the final and the 3rd place
 * match do; the other formats keep their podium. Null for whoever fell before, or while it isn't over.
 */
export function lugarDe(d: Disputa, time: number | null): number | null {
  if (time === null || d.campeao === null) return null
  if (d.campeao === time) return 1
  if (d.podio) {
    const i = d.podio.findIndex((ts) => ts.includes(time))
    return i < 0 ? null : i + 1
  }
  if (porTabela(d)) {
    const i = d.tabela?.[0]?.linhas.findIndex((l) => l.time === time) ?? -1
    return i < 0 ? null : i + 1
  }
  const f = final(d)
  if (f && (f.a === time || f.b === time)) return 2
  const t = d.partidas.find((p) => p.terceiro)
  if (t && t.vencedor !== null && (t.a === time || t.b === time)) return t.vencedor === time ? 3 : 4
  return null
}

/** Where a team without a place stopped: its last match's name ("Quartas"). */
export function parouEm(d: Disputa, time: number | null) {
  const p = [...d.partidas].filter((x) => x.a === time || x.b === time).sort((x, y) => y.rodada - x.rodada)[0]
  return time === null || !p ? null : nomeDaPartida(d, p)
}

/** The draw at a glance: games, goals, and its widest game. */
export function resumoDe(d: Disputa) {
  const jogos = d.partidas.flatMap((partida) => partida.jogos.map((jogo) => ({ partida, jogo })))
  const gols = jogos.reduce((t, { jogo }) => t + jogo.a + jogo.b, 0)
  const goleada = [...jogos].sort((x, y) => Math.abs(y.jogo.a - y.jogo.b) - Math.abs(x.jogo.a - x.jogo.b))[0] ?? null
  return { partidas: d.partidas.filter((p) => p.jogos.length || p.vencedor !== null).length, jogos: jogos.length, gols, goleada }
}

/** Who led in a measure, everyone tied included; none when nobody had any. */
function lideres(linhas: Linha[], valor: (l: Linha) => number) {
  const maior = Math.max(0, ...linhas.map(valor))
  return maior > 0 ? { valor: maior, quem: linhas.filter((l) => valor(l) === maior) } : null
}

/** A draw's highlights. The MVP as the game and the live's series screen choose it: the most points on the winning team. */
export function destaques(d: Disputa, linhas: Linha[]) {
  const doCampeao = d.campeao === null ? [] : linhas.filter((l) => l.time === d.campeao)
  return {
    mvp: lideres(doCampeao, (l) => l.pontos),
    gols: lideres(linhas, (l) => l.gols),
    assistencias: lideres(linhas, (l) => l.assistencias),
    defesas: lideres(linhas, (l) => l.defesas),
  }
}

/** Someone's run in a draw. */
export interface Passagem {
  disputa: Disputa
  linha: Linha
  lugar: number | null
}

/** Someone's numbers across the draws, whole or only in one team size. */
export interface Desempenho {
  total: Numeros
  /** Games with numbers. */
  contados: number
  porJogo: Numeros
  /**
   * The crowd's numbers per game, everyone's but theirs, each team size weighing what it weighs in their own games: a 1v1
   * has far more goals a player than a 3v3, so a plain average would compare who plays what. Null without anyone to
   * compare with in some size they played.
   */
  torcida: Numeros | null
  /** Their best in a single game, with that game. */
  recorde: Record<Medida, { valor: number; atuacao: Atuacao } | null>
}

export type Tabuladas = { disputa: Disputa; linhas: Linha[] }[]
/** Every draw with its players' numbers, computed once for a page. */
export const tabular = (ds: Disputa[]): Tabuladas => ds.map((disputa) => ({ disputa, linhas: linhasDe(disputa) }))

/** The draws someone played in, newest first. */
export const passagens = (ts: Tabuladas, login: string): Passagem[] =>
  ts.flatMap(({ disputa, linhas }) => {
    const linha = linhas.find((l) => l.login === login)
    return linha ? [{ disputa, linha, lugar: lugarDe(disputa, linha.time) }] : []
  })

export function desempenho(ts: Tabuladas, login: string, tam?: string): Desempenho {
  const d: Desempenho = { total: zero(), contados: 0, porJogo: zero(), torcida: zero(), recorde: { gols: null, assistencias: null, defesas: null, chutes: null, pontos: null } }
  const meus = new Map<string, number>()
  const deles = new Map<string, { n: Numeros; jogos: number }>()
  for (const { disputa, linhas } of ts) {
    const t = tamanho(disputa)
    if (tam && t !== tam) continue
    for (const l of linhas) {
      if (l.login !== login) {
        const x = deles.get(t) ?? { n: zero(), jogos: 0 }
        somar(x.n, l)
        x.jogos += l.contados
        deles.set(t, x)
        continue
      }
      meus.set(t, (meus.get(t) ?? 0) + l.contados)
      d.contados += l.contados
      somar(d.total, l)
      for (const atuacao of l.atuacoes)
        for (const m of MEDIDAS) {
          const valor = atuacao.numeros?.[m] ?? 0
          if (valor > (d.recorde[m]?.valor ?? 0)) d.recorde[m] = { valor, atuacao }
        }
    }
  }
  if (!d.contados) return { ...d, torcida: null }
  for (const m of MEDIDAS) d.porJogo[m] = d.total[m] / d.contados
  for (const [t, jogos] of meus) {
    if (!jogos) continue
    const x = deles.get(t)
    if (!x?.jogos) return { ...d, torcida: null }
    for (const m of MEDIDAS) d.torcida![m] += ((x.n[m] / x.jogos) * jogos) / d.contados
  }
  return d
}

/** The best single games of everyone but the channel: a measure's record, every game that reached it. */
export function recordes(ts: Tabuladas) {
  const todas = ts.flatMap(({ linhas }) => linhas.filter((l) => l.login !== CHANNEL).flatMap((linha) => linha.atuacoes.flatMap((atuacao) => (atuacao.numeros ? [{ linha, atuacao, numeros: atuacao.numeros }] : []))))
  return MEDIDAS.flatMap((medida) => {
    const valor = Math.max(0, ...todas.map((x) => x.numeros[medida]))
    return valor ? [{ medida, valor, quem: todas.filter((x) => x.numeros[medida] === valor) }] : []
  })
}
