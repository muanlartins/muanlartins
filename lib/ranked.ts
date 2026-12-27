/**
 * Ranked matches as the stream's "Partidas" dock records them
 * (public/stream/partidas.html): one file per session in content/matches/,
 * published from the dock at the end of a stream. Points are the game's
 * MMR, typed in after each match; the rest comes from Rocket League's
 * Stats API. Teammates are kept without their names, but for the viewers who
 * agreed to be named (public/stream/aliados.json), kept by Twitch login.
 */

export const MODES = ["1v1", "2v2", "3v3"] as const
export type Mode = (typeof MODES)[number]

/** Days are counted in Luan's time, wherever the site is built. */
export const TIME_ZONE = "America/Sao_Paulo"

/** RLR, the replay player, on the site's own domain (/rlr/, GitHub Pages behind CloudFront), opening a replay the
 * site serves (`Match.replay`): same origin, so RLR fetches it without CORS. */
export const rlrHref = (replay: string) => `/rlr/?replay=${encodeURIComponent(replay)}`

/** A rank: `tier` is an emblem in public/ranks ("diamond-2"), `division` 1–4. */
export interface Standing {
  tier: string
  division?: number
  mmr?: number | null
}

export interface PlayerStats {
  score: number
  goals: number
  assists: number
  saves: number
  shots: number
  touches: number
  demos: number
}

/** Luan's own line: the Partidas dock adds these since 2026-11-21 (missing before). */
export interface MyStats extends PlayerStats {
  /** His touches in the air (the Stats API has none: the dock counts them). */
  aerials?: number
  /** The match's MVP. */
  mvp?: boolean
}

/** A teammate: their numbers, and their Twitch login when they're a viewer who agreed to be named. */
export interface Mate extends PlayerStats {
  login?: string
}

export interface Match {
  id: string
  /** The first countdown: where the match's chapter of the VOD begins. Missing on older matches. */
  start?: string | null
  /** The end. */
  at: string
  mode: string
  result: "win" | "loss"
  /** Left before the end: counted as a loss. */
  left?: boolean
  /** Goals, ours first. Missing on matches added by hand. */
  score?: [number, number]
  overtime?: boolean
  me?: MyStats
  mates?: Mate[]
  /** The rank going into the match. */
  rank?: Standing | null
  /** Points won or lost, and the total after. */
  points?: number | null
  mmr?: number | null
  /** Its replay on the site, "/replays/2026-11-20/2026-11-20-01.replay" (scripts/replays.py): RLR opens it. */
  replay?: string
}

export interface Session {
  id: string
  start: string
  end: string
  startRanks: Partial<Record<string, Standing>>
  matches: Match[]
  /** Every rank set in the dock during the session. */
  ranks: (Standing & { at: string; mode: string })[]
  /** The stream and the recording, as OBS started and stopped them. Missing on older sessions. */
  outputs?: Output[]
}

export interface Output {
  kind: "stream" | "record"
  start: string
  end?: string
  /** The recording's file name. */
  file?: string
}

export interface Summary {
  /** Oldest first. */
  matches: Match[]
  wins: number
  losses: number
  /** The latest rank and the first points on record. */
  standing?: Standing
  first?: { at: string; mmr: number }
  /** Every rank on record in the mode, in time order: set in the dock, read off the scoreboard, going into a match. */
  standings: (Standing & { at: string })[]
  /** Averages per match: mine, and one teammate's. */
  averages?: { me: PlayerStats; mates?: PlayerStats; matches: number }
  /** The viewers who played with me, most matches first. */
  allies: Ally[]
}

export interface Ally {
  login: string
  matches: number
  wins: number
  losses: number
  /** Net points from the matches together that have them. */
  points: number
  /** Their average per match with me. */
  averages: PlayerStats
}

/** The viewers among a match's teammates. */
export const viewersIn = (match: Match) => (match.mates ?? []).flatMap((mate) => (mate.login ? [mate.login] : []))

export const STATS: (keyof PlayerStats)[] = ["score", "goals", "assists", "saves", "shots", "touches", "demos"]

/**
 * Rocket League's competitive seasons with a match on record, each from the moment Psyonix opened it (its patch notes:
 * Season 24's v2.76, Season 25's v2.80) to the next one's. A new season soft-resets every rank: the game reads
 * "unranked" in each mode until its placement matches are played (`PLACEMENTS`). A new season is a line here.
 */
export const SEASONS = [
  { id: 24, start: "2026-09-23T16:00:00Z" },
  { id: 25, start: "2026-12-14T17:00:00Z" },
] as const
export type Season = (typeof SEASONS)[number]["id"]
/** The season being played. */
export const CURRENT_SEASON: Season = SEASONS[SEASONS.length - 1].id
/** Placement matches per mode at the start of a season. */
export const PLACEMENTS = 10

/** The season a moment falls in (before the first on record, the first). */
export function seasonOf(at: string): Season {
  return [...SEASONS].reverse().find((season) => at >= season.start)?.id ?? SEASONS[0].id
}

/**
 * The sessions cut to one season: only its matches and the ranks set or read during it (a session across the reset
 * keeps each side on its own season). A season starts every mode unranked, so in a season begun on record, a rank
 * read in a mode before its first "unranked" is the season before's, still in the game's or the dock's memory (on
 * 2026-12-14 the first session after the reset opened on 3v3's Campeão 1 and its first match said so too): left
 * out, or, a match's, read as unranked, its points kept.
 */
export function inSeason(sessions: Session[], season: Season): Session[] {
  const inIt = (at: string) => seasonOf(at) === season
  const cut = sessions.flatMap((session) => {
    const matches = session.matches.filter((match) => inIt(match.at))
    const ranks = session.ranks.filter((rank) => inIt(rank.at))
    const startRanks = inIt(session.start) ? session.startRanks : {}
    if (!matches.length && !ranks.length) return []
    return [{ ...session, matches, ranks, startRanks }]
  })
  if (season === SEASONS[0].id) return cut
  // when each mode was first read unranked this season
  const reset = new Map<string, string>()
  const saw = (mode: string, at: string, tier?: string) => {
    if (tier === "unranked" && (!reset.has(mode) || at < reset.get(mode)!)) reset.set(mode, at)
  }
  for (const session of cut) {
    for (const [mode, rank] of Object.entries(session.startRanks)) saw(mode, session.start, rank?.tier)
    for (const rank of session.ranks) saw(rank.mode, rank.at, rank.tier)
    for (const match of session.matches) saw(match.mode, match.at, match.rank?.tier)
  }
  const stale = (mode: string, at: string, tier?: string) => tier !== "unranked" && at < (reset.get(mode) ?? "~")
  return cut.map((session) => ({
    ...session,
    startRanks: Object.fromEntries(Object.entries(session.startRanks).filter(([mode, rank]) => !stale(mode, session.start, rank?.tier))),
    ranks: session.ranks.filter((rank) => !stale(rank.mode, rank.at, rank.tier)),
    matches: session.matches.map((match) =>
      match.rank && stale(match.mode, match.at, match.rank.tier) ? { ...match, rank: { tier: "unranked" } } : match,
    ),
  }))
}

/** The seasons with a match on record, newest first. */
export const seasonsIn = (sessions: Session[]): Season[] =>
  [...SEASONS].reverse().map((season) => season.id).filter((id) => inSeason(sessions, id).length > 0)

/**
 * The points of the matches nobody wrote them down for (the dock missed the scoreboard), estimated from what's around
 * them, by id: the points after the match before (or a rank read since) and before the match after (its points
 * after, less what it moved), the gap between them split over the matches missing in between, each won or lost by the
 * mode's usual step for that result (the median of the 10 nearest, in time, with points), nudged so they add up to the
 * gap; a match whose total was read ends its stretch there, only its points estimated. A gap no such matches make (a win
 * losing, or moving a third of the usual step or less: a season's reset, a stale reading, points moved off the record
 * before it), and an end that isn't known, take the usual steps alone, from a total read if there's one. With neither
 * end known, nothing. `matches` are one mode's, oldest first; `standings` its ranks on record (summarize's).
 */
export function estimatePoints(matches: Match[], standings: { at: string; mmr?: number | null }[]) {
  const known = (match?: Match): match is Match & { points: number; mmr: number } => match?.points != null && match.mmr != null
  const usual = (at: string, result: Match["result"]) => {
    const near = matches
      .filter((match) => known(match) && match.result === result)
      .sort((a, b) => Math.abs(Date.parse(a.at) - Date.parse(at)) - Math.abs(Date.parse(b.at) - Date.parse(at)))
      .slice(0, 10)
      .map((match) => Math.abs(match.points!))
      .sort((a, b) => a - b)
    const step = near.length ? near[Math.floor(near.length / 2)] : 10
    return result === "win" ? step : result === "loss" ? -step : 0
  }
  const fits = (result: Match["result"], points: number) => (result === "win" ? points > 0 : result === "loss" ? points < 0 : true)
  const found = new Map<string, { points: number; mmr: number }>()
  for (let i = 0; i < matches.length; i++) {
    if (known(matches[i])) continue
    let k = i
    while (matches[k].mmr == null && k + 1 < matches.length && !known(matches[k + 1])) k++
    const run = matches.slice(i, k + 1)
    // the points going in: the latest on record before the first of them
    let before = standings.filter((s) => s.at < run[0].at && s.mmr != null).at(-1)?.mmr ?? undefined
    // and coming out: what the next match started from, or a rank read after the last of them
    const next = matches[k + 1]
    const read = matches[k].mmr
    const after = read != null ? read : known(next) ? next.mmr - next.points : standings.find((s) => s.at > run.at(-1)!.at && s.mmr != null)?.mmr ?? undefined
    let steps = run.map((match) => usual(match.at, match.result))
    if (before != null && after != null) {
      const spread = (after - before - steps.reduce((sum, step) => sum + step, 0)) / run.length
      const nudged = steps.map((step) => Math.round(step + spread))
      nudged[nudged.length - 1] += after - before - nudged.reduce((sum, step) => sum + step, 0)
      const fair = nudged.every((step, j) => fits(run[j].result, step) && Math.abs(step) > Math.abs(steps[j]) / 3)
      if (fair) steps = nudged
      else if (read != null) before = undefined
    }
    if (before != null) {
      let mmr = before
      run.forEach((match, j) => found.set(match.id, { points: steps[j], mmr: (mmr += steps[j]) }))
    } else if (after != null) {
      let mmr = after
      for (let j = run.length - 1; j >= 0; j--) {
        found.set(run[j].id, { points: steps[j], mmr })
        mmr -= steps[j]
      }
    }
    i = k
  }
  return found
}

/** The day (YYYY-MM-DD) a moment falls on in Luan's time. */
export const dayOf = (at: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(at),
  )

export interface DayRecord {
  wins: number
  losses: number
  /** Net points from the matches that have them. */
  points: number
}

/** A day's ranked matches in every mode: wins, losses and net points. */
export function dayRecord(sessions: Session[], date: string): DayRecord {
  const matches = sessions.flatMap((session) => session.matches).filter((match) => dayOf(match.at) === date)
  return {
    wins: matches.filter((match) => match.result === "win").length,
    losses: matches.filter((match) => match.result === "loss").length,
    points: matches.reduce((total, match) => total + (match.points ?? 0), 0),
  }
}

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined)

function averageStats(lines: PlayerStats[]): PlayerStats | undefined {
  if (lines.length === 0) return undefined
  return Object.fromEntries(STATS.map((stat) => [stat, mean(lines.map((line) => line[stat]))])) as unknown as PlayerStats
}

export function summarize(sessions: Session[], mode: Mode): Summary {
  const matches = sessions
    .flatMap((session) => session.matches)
    .filter((match) => match.mode === mode)
    .sort((a, b) => a.at.localeCompare(b.at))

  // Ranks set in the dock, and the ones each match records, in time order.
  const standings = [
    ...sessions.flatMap((session) => {
      const start = session.startRanks[mode]
      return [
        ...(start ? [{ ...start, at: session.start }] : []),
        ...session.ranks.filter((rank) => rank.mode === mode),
      ]
    }),
    ...matches.flatMap((match) =>
      match.rank && match.mmr != null ? [{ ...match.rank, mmr: match.mmr, at: match.at }] : [],
    ),
  ].sort((a, b) => a.at.localeCompare(b.at))
  const last = standings.at(-1)
  const standing = last && { tier: last.tier, division: last.division, mmr: last.mmr }
  const firstPoints = standings.find((s) => s.mmr != null)

  const tracked = matches.filter((match) => match.me)
  const me = averageStats(tracked.map((match) => match.me!))

  const byLogin = new Map<string, { matches: Match[]; lines: PlayerStats[] }>()
  for (const match of matches) {
    for (const mate of match.mates ?? []) {
      if (!mate.login) continue
      const ally = byLogin.get(mate.login) ?? { matches: [], lines: [] }
      ally.matches.push(match)
      ally.lines.push(mate)
      byLogin.set(mate.login, ally)
    }
  }
  const allies: Ally[] = [...byLogin].map(([login, { matches: together, lines }]) => ({
    login,
    matches: together.length,
    wins: together.filter((match) => match.result === "win").length,
    losses: together.filter((match) => match.result === "loss").length,
    points: together.reduce((total, match) => total + (match.points ?? 0), 0),
    averages: averageStats(lines)!,
  }))
  allies.sort((a, b) => b.matches - a.matches || b.wins - a.wins || a.login.localeCompare(b.login))

  return {
    allies,
    matches,
    wins: matches.filter((match) => match.result === "win").length,
    losses: matches.filter((match) => match.result === "loss").length,
    standing,
    first: firstPoints && { at: firstPoints.at, mmr: firstPoints.mmr! },
    standings,
    averages: me && {
      me,
      mates: averageStats(tracked.flatMap((match) => match.mates ?? [])),
      matches: tracked.length,
    },
  }
}
