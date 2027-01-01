import { SIGMA_API } from "@/lib/profile"
import { naEdicao } from "@/lib/lives"
import { CHANNEL } from "@/lib/twitch"

/**
 * The viewers' matches (the draws of `!jogar`: infra/sigma/pareamento.mjs), kept for good by the Σ API since
 * 2026-12-05 (infra/sigma/disputas.mjs, GET /disputas): every draw with its teams, the list it drew from, each match's
 * games with their goals and, when they came from the game, each player's numbers, and the champion. A series won is
 * a title (Luan, 2026-12-05: "uma série também conta"). The Museu's Títulos and Ranking and each viewer's page read
 * them in the browser, so they follow the lives without a release.
 */
export interface Jogador {
  /** Their Twitch login, when the dock found whose in-game name it was. */
  login: string | null
  nome: string
  lado: "a" | "b"
  gols: number
  assistencias: number
  defesas: number
  chutes: number
  pontos: number
  mvp?: boolean
}
export interface Jogo {
  /** The goals of the match's team a and team b. */
  a: number
  b: number
  /** When it ended (ms). */
  em?: number
  jogadores?: Jogador[]
}
export interface Partida {
  id: string
  /** 0 the first round; a bracket's final is its last. */
  rodada: number
  /** The teams (indexes into `times`), null while unknown. */
  a: number | null
  b: number | null
  vencedor: number | null
  melhorDe: number
  jogos: Jogo[]
  /** The 3rd place match (the semifinals' losers), in the final's round. */
  terceiro?: boolean
  /** What it's called in a format beyond the plain bracket (public/stream/torneio.js): "Grupo A", "Desafio 2". */
  nome?: string
}
export interface Time {
  nome: string
  cor?: string
  /** The accent, a code of the same grid (since 2026-12-05). */
  detalhe?: string
  logins: string[]
  /** A rodízio's pair, made for its matches; its players are teams of one before the pairs. */
  dupla?: boolean
}
/** A team's line in a table: played, won, lost, the games' balance, goals for and against. */
export interface Linha {
  time: number
  j: number
  v: number
  d: number
  gp: number
  gc: number
}
export interface Disputa {
  id: string
  em: string
  /** Its day, in Brasília. */
  dia: string
  /** `tamanhos`: teams of different sizes, put together by hand (torneio.js's ladosDe). */
  formato: { tam: number; tamanhos?: number[]; times: number; tipo: string; melhorDe: number; luan: boolean; estilo?: string; final?: boolean; descricao?: string }
  times: Time[]
  /** Each one's name as the chat shows it. */
  nomes: Record<string, string>
  /** Who took part: the list it drew from and whoever came in later. */
  inscritos: string[]
  partidas: Partida[]
  campeao: number | null
  /** The formats with a table: the classification, one per group. */
  tabela?: { grupo: string | null; linhas: Linha[] }[]
  /** The same formats once over: who took each place ([[1st], [2nd], [3rd…]], team indexes). */
  podio?: number[][]
}

/**
 * The draws with every in-game name that has an owner given to them: a game played before the dock knew whose name it
 * was kept no login, and its numbers counted for no one. A name that belonged to one login in every other game is theirs
 * here too, unless they're already in that game.
 */
export function comDonos(ds: Disputa[]): Disputa[] {
  const donos = new Map<string, Set<string>>()
  const jogos = ds.flatMap((d) => d.partidas.flatMap((p) => p.jogos))
  for (const j of jogos) for (const x of j.jogadores ?? []) if (x.login) donos.set(x.nome, (donos.get(x.nome) ?? new Set()).add(x.login))
  const dono = (j: Jogo, x: Jogador) => {
    const [login, outro] = donos.get(x.nome) ?? []
    return x.login || !login || outro || j.jogadores?.some((y) => y.login === login) ? x : { ...x, login }
  }
  return ds.map((d) => ({
    ...d,
    partidas: d.partidas.map((p) => ({ ...p, jogos: p.jogos.map((j) => (j.jogadores?.some((x) => !x.login) ? { ...j, jogadores: j.jogadores.map((x) => dono(j, x)) } : j)) })),
  }))
}

let pending: Promise<Disputa[]> | undefined
/** Every draw with something to show, newest first (asked once per page). */
export function loadDisputas(): Promise<Disputa[]> {
  pending ??= fetch(`${SIGMA_API}/disputas`)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status))
      return r.json() as Promise<{ disputas: Disputa[] }>
    })
    .then((r) => comDonos(r.disputas))
    .catch((error) => {
      pending = undefined
      throw error
    })
  return pending
}

/** A match's games won by its team a and its team b. */
export const serie = (p: Partida): [number, number] => [p.jogos.filter((j) => j.a > j.b).length, p.jogos.filter((j) => j.b > j.a).length]

/** Whether the table makes the champion, with no final: the rodízio, everyone against everyone. */
export const porTabela = (d: Disputa) => d.formato.estilo === "rodizio" || (d.formato.estilo === "pontos" && !d.formato.final)

/** The draw's last match: a single match's only one, a bracket's final; none when the table decides. */
export const final = (d: Disputa): Partida | undefined => porTabela(d) ? undefined : [...d.partidas].filter((p) => !p.terceiro).sort((x, y) => y.rodada - x.rodada)[0]

/** A match's name in the draw: "Final", "Semifinal", "Quartas", or the one match's. */
export function nomeDaPartida(d: Disputa, p: Partida) {
  const ultima = Math.max(...d.partidas.map((x) => x.rodada))
  if (d.partidas.length === 1) return d.formato.melhorDe > 1 || p.melhorDe > 1 ? `MD${p.melhorDe}` : "Partida"
  if (p.terceiro) return "3º lugar"
  if (p.nome) return p.nome
  return ["Final", "Semifinal", "Quartas"][ultima - p.rodada] ?? `Rodada ${p.rodada + 1}`
}

/** Someone's name as the chat shows it. */
export const nomeDe = (d: Disputa, login: string) => (login === CHANNEL ? "Luan" : (d.nomes[login] ?? login))

export interface Titulo {
  disputa: Disputa
  time: Time
  /** The decisive match (the final) and its rival; none when the table made the champion. */
  partida: Partida | null
  rival: Time | null
  /** How it was won: the final's score from the champion's side ("2–1"), or the table's wins ("4 vitórias em 5"). */
  resumo: string
}

/** Every title, newest first: each draw's champion. */
export function titulos(ds: Disputa[]): Titulo[] {
  return ds.flatMap((d): Titulo[] => {
    if (d.campeao === null) return []
    const time = d.times[d.campeao]
    if (porTabela(d)) {
      const x = d.tabela?.[0]?.linhas.find((l) => l.time === d.campeao)
      return [{ disputa: d, time, partida: null, rival: null, resumo: x ? `${x.v} ${x.v === 1 ? "vitória" : "vitórias"} em ${x.j}` : "" }]
    }
    const p = final(d)
    if (!p) return []
    const [a, b] = serie(p)
    const deA = p.a === d.campeao
    const rival = deA ? p.b : p.a
    return [{ disputa: d, time, partida: p, rival: rival === null ? null : d.times[rival], resumo: (deA ? [a, b] : [b, a]).join("–") }]
  })
}

/**
 * Who played a game on each side. With every player's login known (from the game), them; otherwise the team as kept,
 * plus whoever the game named. Luan is the one the dock always knows, so a game with players but not him on a side he
 * was drawn to (a substitute played for him) leaves him out.
 */
export function ladosDoJogo(d: Disputa, p: Partida, j: Jogo): { a: string[]; b: string[] } {
  const jogadores = j.jogadores ?? []
  const lado = (l: "a" | "b", t: number | null) => {
    const deles = jogadores.filter((x) => x.lado === l)
    const conhecidos = deles.flatMap((x) => (x.login ? [x.login] : []))
    if (deles.length && conhecidos.length === deles.length) return conhecidos
    const time = (t === null ? [] : d.times[t].logins).filter((x) => x !== CHANNEL || !jogadores.length || conhecidos.includes(x))
    return [...new Set([...time, ...conhecidos])]
  }
  return { a: lado("a", p.a), b: lado("b", p.b) }
}

export interface Confronto {
  login: string
  nome: string
  jogos: number
  vitorias: number
}

export interface Campanha {
  /** Draws they took part in (on the list or in a team). */
  participacoes: number
  /** Draws they played in. */
  sorteado: number
  series: number
  seriesVencidas: number
  jogos: number
  vitorias: number
  gols: number
  assistencias: number
  defesas: number
  chutes: number
  mvps: number
  titulos: Titulo[]
  /** Who they played against and with, most games first. */
  rivais: Confronto[]
  parceiros: Confronto[]
}

/** Someone's record in the viewers' matches. */
export function campanha(ds: Disputa[], login: string): Campanha {
  const c: Campanha = { participacoes: 0, sorteado: 0, series: 0, seriesVencidas: 0, jogos: 0, vitorias: 0, gols: 0, assistencias: 0, defesas: 0, chutes: 0, mvps: 0, titulos: [], rivais: [], parceiros: [] }
  const rivais = new Map<string, Confronto>()
  const parceiros = new Map<string, Confronto>()
  const contar = (m: Map<string, Confronto>, d: Disputa, outro: string, venceu: boolean) => {
    const x = m.get(outro) ?? { login: outro, nome: nomeDe(d, outro), jogos: 0, vitorias: 0 }
    x.jogos++
    if (venceu) x.vitorias++
    m.set(outro, x)
  }
  for (const d of ds) {
    const time = d.times.findIndex((t) => t.logins.includes(login))
    if (d.inscritos.includes(login) || time >= 0) c.participacoes++
    if (time >= 0) c.sorteado++
    for (const p of d.partidas) {
      let jogou = false
      // The side they played on: a substitute's, or a rodízio's pair, isn't the team they're listed in.
      const nosLados = { a: 0, b: 0 }
      for (const j of p.jogos) {
        const lados = ladosDoJogo(d, p, j)
        const lado = lados.a.includes(login) ? "a" : lados.b.includes(login) ? "b" : null
        if (!lado) continue
        jogou = true
        nosLados[lado]++
        const venceu = lado === "a" ? j.a > j.b : j.b > j.a
        c.jogos++
        if (venceu) c.vitorias++
        for (const outro of lado === "a" ? lados.b : lados.a) contar(rivais, d, outro, venceu)
        for (const outro of lado === "a" ? lados.a : lados.b) if (outro !== login) contar(parceiros, d, outro, venceu)
        const n = j.jogadores?.find((x) => x.login === login)
        if (n) {
          c.gols += n.gols
          c.assistencias += n.assistencias
          c.defesas += n.defesas
          c.chutes += n.chutes
          if (n.mvp) c.mvps++
        }
      }
      if (jogou || (p.vencedor !== null && [p.a, p.b].includes(time) && time >= 0)) {
        c.series++
        if (p.vencedor === (jogou ? (nosLados.a >= nosLados.b ? p.a : p.b) : time)) c.seriesVencidas++
      }
    }
  }
  c.titulos = titulos(ds).filter((t) => t.time.logins.includes(login))
  const ordem = (x: Confronto, y: Confronto) => y.jogos - x.jogos || y.vitorias - x.vitorias || x.nome.localeCompare(y.nome)
  c.rivais = [...rivais.values()].sort(ordem)
  c.parceiros = [...parceiros.values()].sort(ordem)
  return c
}

/** Everyone who took part (not the channel), with their record, for the rankings. */
export function todos(ds: Disputa[]): (Campanha & { login: string; nome: string })[] {
  const logins = new Set(ds.flatMap((d) => [...d.inscritos, ...d.times.flatMap((t) => t.logins)]))
  logins.delete(CHANNEL)
  return [...logins].map((login) => {
    const d = ds.find((x) => x.nomes[login])
    return { login, nome: d ? nomeDe(d, login) : login, ...campanha(ds, login) }
  })
}

/**
 * Where a game is in its live's video: `gravacoes` is each day's recording start (ms, the ranked sessions' `outputs`:
 * a VOD second is wall clock minus it) and `lives` the days whose live has its page. A game is kept by when it ended,
 * so this goes a little before (`antes` seconds). A co-stream day's VOD is an edit (`edicoes`, the page's `edicao`):
 * the second goes onto its clock, and a game the edit left out has none. Null when that live has no page.
 */
export function naLive(
  em: number | undefined,
  gravacoes: Record<string, number>,
  lives: string[],
  edicoes: Record<string, [number, number][]> = {},
  antes = 30,
) {
  if (!em) return null
  const dia = new Date(em).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" })
  const inicio = gravacoes[dia]
  if (!inicio || !lives.includes(dia) || em < inicio) return null
  const at = Math.max(0, Math.round((em - inicio) / 1000) - antes)
  if (!edicoes[dia]) return { date: dia, at }
  const editado = naEdicao(edicoes[dia], at)
  return editado === null ? null : { date: dia, at: editado }
}
