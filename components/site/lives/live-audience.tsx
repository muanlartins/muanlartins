"use client"

import { useEffect, useState } from "react"
import { cardClass, ErrorLine, Section } from "@/components/site/ui"
import { number } from "@/components/site/viewer/viewer-card"
import { ViewerName } from "@/components/site/viewer/viewer-name"
import { SIGMA_API } from "@/lib/profile"
import { localize } from "@/lib/site"
import { cn } from "@/lib/utils"

const T = localize({
  title: { pt: "Quem assistiu", en: "Who watched" },
  hint: { pt: "Todo mundo que estava no chat, com quanto tempo ficou.", en: "Everyone who was in the chat, with how long they stayed." },
  people: { pt: "Pessoas", en: "People" },
  peak: { pt: "No chat ao mesmo tempo", en: "In the chat at once" },
  hours: { pt: "Horas assistidas", en: "Hours watched" },
  error: { pt: "Não deu pra carregar quem assistiu.", en: "Couldn't load who watched." },
})

interface Watcher {
  login: string
  minutosLive: number
}
interface Numbers {
  pessoas: number
  minutos: number
  pico: number
}
type State = { state: "loading" } | { state: "none" } | { state: "error" } | { state: "ok"; pessoas: Watcher[]; numeros: Numbers }

const duration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`)

/**
 * Who was in a live and its numbers, from the Σ API (GET /live?dia=): kept since 2026-12-01, so an older live, or one
 * the API doesn't know, shows nothing at all. Read in the browser, so it's there as soon as the live's page is.
 */
export function LiveAudience({ date }: { date: string }) {
  const [data, setData] = useState<State>({ state: "loading" })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    fetch(`${SIGMA_API}/live?dia=${date}`)
      .then(async (r) => {
        if (r.status === 404) return { state: "none" } as const
        if (!r.ok) throw new Error(String(r.status))
        const body = (await r.json()) as { dia?: string; pessoas: Watcher[]; numeros: Numbers }
        // An API from before 2026-12-01 ignores ?dia= and answers the latest live: never show that as this one's.
        if (body.dia !== date || !body.numeros) return { state: "none" } as const
        return body.pessoas.length ? ({ state: "ok", pessoas: body.pessoas, numeros: body.numeros } as const) : ({ state: "none" } as const)
      })
      .catch(() => ({ state: "error" }) as const)
      .then((s) => live && setData(s))
    return () => {
      live = false
    }
  }, [date, attempt])

  // Nothing until it's known there's someone to show: an older live has no list at all.
  if (data.state === "none" || data.state === "loading") return null
  const tiles =
    data.state === "ok"
      ? [
          { label: T.people, value: number(data.numeros.pessoas) },
          { label: T.peak, value: number(data.numeros.pico) },
          { label: T.hours, value: number(Math.round(data.numeros.minutos / 60)) },
        ]
      : []

  return (
    <Section title={T.title} description={T.hint} className="mt-16">
      {data.state === "error" && <ErrorLine onRetry={() => setAttempt((n) => n + 1)}>{T.error}</ErrorLine>}
      {data.state === "ok" && (
        <div className="space-y-6">
          <dl className="grid grid-cols-3 gap-3">
            {tiles.map((tile) => (
              <div key={tile.label} className={cn(cardClass, "flex flex-col justify-between gap-1 px-4 py-3")}>
                <dt className="text-[13px] leading-[1.35] text-muted">{tile.label}</dt>
                <dd className="text-xl font-semibold tabular-nums text-ink">{tile.value}</dd>
              </div>
            ))}
          </dl>
          <ul className="grid gap-x-6 border-y border-line sm:grid-cols-2 lg:grid-cols-3">
            {data.pessoas.map((p) => (
              <li key={p.login} className="flex items-center gap-3 border-b border-line/60 px-2 py-2.5 text-[15px] last:border-b-0">
                <ViewerName login={p.login} className="min-w-0 truncate font-medium" />
                <span className="ml-auto text-[13px] text-muted tabular-nums">{duration(p.minutosLive)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  )
}
