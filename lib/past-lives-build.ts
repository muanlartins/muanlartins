import { games } from "@/content/projects"
import { horaEm } from "@/infra/comum/agenda.mjs"
import { otherGame } from "@/lib/diversos"
import { gamesOf } from "@/lib/lives"
import { lives } from "@/lib/lives-files"
import { sessions, valorantSessions } from "@/lib/matches"
import type { PastLive, PastLives } from "@/lib/past-lives"
import { dayOf, dayRecord, type Output } from "@/lib/ranked"
import { localize } from "@/lib/site"

const named = (id: string) => {
  const game = games.find((g) => g.id === id)
  return { id, name: game ? localize(game.title) : (otherGame(id)?.name ?? id) }
}

/** Two streams this close are one live that dropped and came back. */
const GAP = 20 * 60_000

/** Every live up to this build: the ones with a page, and the days OBS streamed (a page comes days later). */
export function pastLives(): PastLives {
  const ranked = sessions()
  const streams = new Map<string, { at: [number, number][]; games: Set<string> }>()
  const add = (game: string, outputs: Output[] | undefined) => {
    for (const o of outputs ?? []) {
      if (o.kind !== "stream" || !o.end) continue
      const date = dayOf(o.start)
      const day = streams.get(date) ?? { at: [], games: new Set<string>() }
      day.at.push([Date.parse(o.start), Date.parse(o.end)])
      day.games.add(game)
      streams.set(date, day)
    }
  }
  for (const s of ranked) add("rocket-league", s.outputs)
  for (const s of valorantSessions()) add("valorant", s.outputs as Output[] | undefined)

  const pages = new Map(lives().map((live) => [live.date, live]))
  return Object.fromEntries(
    [...new Set([...streams.keys(), ...pages.keys()])].sort().map((date): [string, PastLive] => {
      const page = pages.get(date)
      // Sessions of one stream repeat its outputs: overlapping or close stretches join.
      const spans: [number, number][] = []
      for (const [from, to] of (streams.get(date)?.at ?? []).sort((a, b) => a[0] - b[0])) {
        const last = spans.at(-1)
        if (last && from - last[1] < GAP) last[1] = Math.max(last[1], to)
        else spans.push([from, to])
      }
      const record = dayRecord(ranked, date)
      return [
        date,
        {
          spans: spans.map(([from, to]) => ({ start: horaEm(new Date(from)), end: horaEm(new Date(to)) })),
          games: (page ? gamesOf(page) : [...(streams.get(date)?.games ?? [])]).map(named),
          ...(page ? { page: { video: page.video, summary: localize(page.summary) } } : {}),
          ...(record.wins + record.losses ? { record: { ...record, points: Math.round(record.points) } } : {}),
        },
      ]
    }),
  )
}
