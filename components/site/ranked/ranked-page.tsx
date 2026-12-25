"use client"

import { useSyncExternalStore, type ReactNode } from "react"
import { PageIntro } from "@/components/site/page-intro"
import { RankedRecord } from "@/components/site/ranked/record"
import { BallBackdrop } from "@/components/site/roadmap/ball-backdrop"
import { EmptyState, TabPanel, Tabs } from "@/components/site/ui"
import type { RecordView } from "@/lib/ranked-view"
import { localize } from "@/lib/site"

const T = localize({ modes: { pt: "Modo", en: "Mode" }, seasons: { pt: "Temporada", en: "Season" }, current: { pt: "atual", en: "current" } })

/** One of a game's ranked modes (Rocket League's 1v1, 2v2, 3v3; Valorant has one), already drawn up by
 * lib/ranked-view.ts. */
export interface RankedMode {
  id: string
  label: string
  view: RecordView
}

/** A season of a game whose ranks reset (Rocket League's), with its own modes; the one being played first. */
export interface RankedSeason {
  id: string
  label: string
  modes: RankedMode[]
}

// The selected mode lives in the URL's hash (#3v3, or #temporada-24/3v3 for an earlier season, #temporada-todas/3v3 for all), so a link can open a tab.
function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange)
  return () => window.removeEventListener("hashchange", onChange)
}
const readHash = () => decodeURIComponent(window.location.hash.slice(1))

/**
 * Every game's ranked page: the title, a tab per mode when the game has more than one, and the record every game
 * shares (record.tsx). What's a game's own comes in its view; before its first match a mode says what will fill it,
 * with `before` under the line (Valorant: the ladder with where I am).
 */
export function RankedPage({
  game,
  title,
  description,
  credits,
  modes: current,
  seasons,
  before,
}: {
  game: string
  title: string
  description: string
  credits: string
  /** The season being played's modes (the game's only ones when its ranks never reset). */
  modes: RankedMode[]
  /** Every season with a match, newest first, then all of them together, when the game has seasons. */
  seasons?: RankedSeason[]
  before?: ReactNode
}) {
  const hash = useSyncExternalStore(subscribe, readHash, () => "")
  const [seasonPart, modePart] = hash.startsWith("temporada-") ? [hash.slice("temporada-".length).split("/")[0], hash.split("/")[1] ?? ""] : ["", hash]
  const season = seasons?.find((each) => each.id === seasonPart) ?? seasons?.[0]
  const modes = season?.modes ?? current
  // Without a hash, the mode of the latest match.
  const latest = modes.reduce<RankedMode | undefined>((best, mode) => ((mode.view.matches.at(-1)?.at ?? "") > (best?.view.matches.at(-1)?.at ?? "") ? mode : best), undefined)
  const mode = modes.find((each) => each.id === modePart) ?? latest ?? modes[0]

  function go(nextSeason: string | undefined, nextMode: string) {
    const earlier = nextSeason && seasons && nextSeason !== seasons[0].id
    history.replaceState(null, "", `#${earlier ? `temporada-${nextSeason}/` : ""}${nextMode}`)
    window.dispatchEvent(new HashChangeEvent("hashchange"))
  }
  const choose = (next: string) => go(season?.id, next)

  const record = mode.view.matches.length ? (
    <RankedRecord key={`${season?.id ?? ""}/${mode.id}`} view={mode.view} />
  ) : (
    <div className="space-y-8">
      <EmptyState>{mode.view.empty}</EmptyState>
      {before}
    </div>
  )

  return (
    <>
      {game === "rocket-league" && <BallBackdrop />}
      <PageIntro title={title} description={description} />

      {seasons && seasons.length > 1 && (
        <Tabs
          className="mt-10"
          label={T.seasons}
          idPrefix="temporada"
          items={seasons.map((each, i) => ({ id: each.id, label: i === 0 ? `${each.label} · ${T.current}` : each.label }))}
          value={season!.id}
          // the new season's mode played last, as without a hash
          onChange={(next) => go(next, "")}
        />
      )}

      {modes.length > 1 ? (
        <div className="mt-12">
          <Tabs label={T.modes} idPrefix="modo" items={modes.map((each) => ({ id: each.id, label: each.label, count: each.view.matches.length }))} value={mode.id} onChange={choose} />
          <TabPanel idPrefix="modo" id={mode.id} className="mt-10">
            {record}
          </TabPanel>
        </div>
      ) : (
        <div className="mt-12">{record}</div>
      )}

      <p className="mt-16 text-[13px] leading-[1.6] text-muted">{credits}</p>
    </>
  )
}
