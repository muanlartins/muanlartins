import type { Agenda, PlannedDay } from "@/lib/agenda"

/**
 * The days gone by on the agenda's calendar: the lives that happened, not the ones planned. The build knows each from
 * its page and OBS's own clock (lib/past-lives-build.ts); the Σ API adds the ones since the last release; the agenda's
 * past (the profile API's GET /agenda/passado) adds what was planned for each: its title, games and note.
 */

/** A live that happened. */
export interface PastLive {
  /** When it was on, "HH:MM" in the agenda's zone: more than one when it stopped for a while. Empty when unknown. */
  spans: { start: string; end: string }[]
  games: { id: string; name: string }[]
  /** Its page is up, with the video. */
  page?: { video: string; summary: string }
  /** Its ranked matches. */
  record?: { wins: number; losses: number; points: number }
}

export type PastLives = Record<string, PastLive>

/** A day gone by: the live it had, if any, and what the agenda kept of it. */
export interface PastDay {
  live?: PastLive & { people?: number }
  planned?: PlannedDay
}

/** The agenda's past, as the profile API keeps it. */
export type KeptAgenda = Pick<Agenda, "dates" | "games">

/** A kept live's numbers, from the Σ API's GET /lives. */
export interface LiveNumbers {
  dia: string
  pessoas: number
  inicio: number | null
  fim: number | null
}

/** Every day before `today` with something to show, by date. */
export function pastDays(
  { built, kept, numbers, today, time }: { built: PastLives; kept: KeptAgenda; numbers: LiveNumbers[]; today: string; time: (at: number) => string },
): Record<string, PastDay> {
  const days: Record<string, PastDay> = {}
  for (const [date, live] of Object.entries(built)) days[date] = { live }
  for (const n of numbers) {
    const live = days[n.dia]?.live ?? { spans: [], games: [] }
    const spans = live.spans.length || !n.inicio || !n.fim ? live.spans : [{ start: time(n.inicio), end: time(n.fim) }]
    days[n.dia] = { live: { ...live, spans, people: n.pessoas } }
  }
  for (const [date, planned] of Object.entries(kept.dates)) {
    const live = days[date]?.live
    // A page says every game its live had; without one, the planned ones count too.
    const extra = live && !live.page ? [...new Set(planned.lives.map((l) => l.game))].filter((id) => !live.games.some((g) => g.id === id)) : []
    days[date] = { planned, ...(live ? { live: { ...live, games: [...live.games, ...extra.map((id) => ({ id, name: kept.games[id]?.name ?? id }))] } } : {}) }
  }
  return Object.fromEntries(Object.entries(days).filter(([date, day]) => date < today && (day.live || day.planned?.note)))
}
