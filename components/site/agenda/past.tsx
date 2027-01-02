"use client"

import { ArrowRight } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { AgendaGameIcon } from "@/components/site/agenda/week"
import { signed } from "@/components/site/ranked/format"
import { ButtonLink, cardClass } from "@/components/site/ui"
import { channel } from "@/content/channel"
import { dataEm, horaEm } from "@/infra/comum/agenda.mjs"
import { AGENDA_URL, clock, longDay } from "@/lib/agenda"
import { livePath } from "@/lib/channel"
import { pastDays, type KeptAgenda, type LiveNumbers, type PastDay, type PastLives } from "@/lib/past-lives"
import { SIGMA_API } from "@/lib/profile"
import { localize } from "@/lib/site"
import { cn } from "@/lib/utils"

const T = localize(channel.agenda)

/**
 * The days gone by, by date: the build's lives at first, then with what the APIs add (the lives since the release, who
 * was there, what had been planned). `failed` when the lives since the release couldn't be asked.
 */
export function usePast(built: PastLives, now: Date | undefined) {
  const [kept, setKept] = useState<KeptAgenda>({ dates: {}, games: {} })
  const [numbers, setNumbers] = useState<LiveNumbers[]>([])
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    const ask = (url: string) => fetch(url).then((response) => (response.ok ? response.json() : Promise.reject()))
    // Without it the lives still show, only with no title: nothing worth an error.
    ask(`${AGENDA_URL}/passado`).then(
      (body: KeptAgenda) => live && setKept(body),
      () => {},
    )
    ask(`${SIGMA_API}/lives`).then(
      (body: { lives: LiveNumbers[] }) => live && setNumbers(body.lives),
      () => live && setFailed(true),
    )
    return () => {
      live = false
    }
  }, [attempt])

  const today = now ? dataEm(now) : ""
  const days = useMemo(() => pastDays({ built, kept, numbers, today, time: (at) => horaEm(new Date(at)) }), [built, kept, numbers, today])
  return { days, failed, retry: () => (setFailed(false), setAttempt((n) => n + 1)) }
}

/** The last day before today with a live. */
export const lastLive = (days: Record<string, PastDay>) =>
  Object.keys(days)
    .filter((date) => days[date].live)
    .sort()
    .at(-1)

/** A day gone by, opened under the calendar: when its live was, its games, what it was, and the way to its page. */
export function PastDayCard({ date, day }: { date: string; day: PastDay | undefined }) {
  const live = day?.live
  const titles = [...new Set(day?.planned?.lives.flatMap((l) => (l.title ? [l.title] : [])) ?? [])]
  const record = live?.record
  const played = record ? record.wins + record.losses : 0
  const facts = live
    ? [
        ...(record ? [`${played} ${played === 1 ? T.match : T.matches} (${record.wins}–${record.losses})${record.points ? `, ${signed(record.points)} ${Math.abs(record.points) === 1 ? T.point : T.points}` : ""}`] : []),
        ...(live.people ? [`${live.people} ${live.people === 1 ? T.person : T.people}`] : []),
      ]
    : []
  return (
    <section id="dia" aria-labelledby="dia-titulo" className={cn(cardClass, "mt-8 scroll-mt-20 border-klein p-4 sm:p-6")}>
      <div className="flex flex-col gap-5 sm:flex-row">
        {live?.page && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`https://i.ytimg.com/vi/${live.page.video}/mqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full shrink-0 self-start bg-klein object-cover sm:w-64" />
        )}
        <div className="min-w-0">
          <h3 id="dia-titulo" className="text-xl font-medium tracking-[-0.02em] text-ink first-letter:uppercase">
            {longDay(date)}
          </h3>
          {live ? (
            <>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-klein">
                {live.spans.length > 0 && <span className="font-medium tabular-nums">{live.spans.map((s) => `${clock(s.start)}–${clock(s.end)}`).join(", ")}</span>}
                {live.games.map((game) => (
                  <span key={game.id} className="inline-flex items-center gap-1.5">
                    <AgendaGameIcon game={game.id} size={14} />
                    {game.name}
                  </span>
                ))}
              </p>
              {titles.map((title) => (
                <p key={title} className="mt-3 text-[17px] leading-snug font-medium text-ink">
                  {title}
                </p>
              ))}
              {live.page && <p className="mt-3 max-w-[38rem] text-[15px] leading-[1.6] text-ink">{live.page.summary}</p>}
              {facts.length > 0 && <p className="mt-2 text-[13px] tabular-nums text-muted">{facts.join(" · ")}</p>}
              {live.page ? (
                <ButtonLink href={livePath(date)} size="sm" className="mt-4">
                  {T.seeLive}
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </ButtonLink>
              ) : (
                <p className="mt-3 text-[13px] text-muted">{T.noPage}</p>
              )}
            </>
          ) : (
            <p className="mt-1.5 text-[15px] text-muted">{T.noneThen}</p>
          )}
          {day?.planned?.note && <p className="mt-3 text-[15px] text-ink">{day.planned.note}</p>}
        </div>
      </div>
    </section>
  )
}
