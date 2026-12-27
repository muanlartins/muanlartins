"use client"

import Script from "next/script"
import { useEffect, useState } from "react"
import { BarList, ErrorLine, Skeleton } from "@/components/site/ui"
import { profile } from "@/content/profile"
import { loadAudience, type Sigma, type SigmaStats } from "@/lib/profile"
import { LOCALE, localize } from "@/lib/site"

const text = localize(profile.sigma.origins)
const lang = LOCALE === "pt" ? "pt-BR" : "en"
const number = (n: number) => n.toLocaleString(lang)
const share = (n: number) => (n > 0 && n < 0.01 ? `<${(0.01).toLocaleString(lang, { style: "percent" })}` : n.toLocaleString(lang, { style: "percent", maximumFractionDigits: 0 }))

/**
 * Where a total of Σ came from, a bar per source (sigma.js's `origens`; Exp0nja's idea, 2026-12-27). `pix`: the Σ of the
 * Pix they have on the mural, for the public stats, which never say what else someone sent. Nothing when the numbers
 * don't add up.
 */
export function SigmaOrigins({ S, stats, pix = 0 }: { S: Sigma; stats: Partial<SigmaStats>; pix?: number }) {
  const parts = S.origens(stats, { pix }, LOCALE)
  if (!parts.length) return null
  // The numbers all as wide, so every bar has the same track.
  const has = (id: string) => parts.some((p) => p.id === id)
  return (
    <div className="space-y-3">
      <BarList track max={1} bars={parts.map((p) => ({ id: p.id, label: p.nome, value: p.parte, display: <span className="inline-block min-w-[7.25rem]">{`${number(p.sigma)} Σ · ${share(p.parte)}`}</span> }))} />
      {has("resto") && <p className="max-w-[38rem] text-[13px] leading-[1.5] text-muted">{text.rest}</p>}
      {stats.doado !== undefined && (has("seguidas") || has("outros")) && <p className="max-w-[38rem] text-[13px] leading-[1.5] text-muted">{text.own}</p>}
    </div>
  )
}

/** Everyone's stats as one, for the whole channel's Σ. */
export function channelStats(people: SigmaStats[]): Partial<SigmaStats> {
  const sum = (of: (p: SigmaStats) => number | undefined) => people.reduce((total, p) => total + (of(p) ?? 0), 0)
  return { sigma: sum((p) => p.sigma), minutos: sum((p) => p.minutos), lives: sum((p) => p.lives), vitorias: sum((p) => p.vitorias), bolao: sum((p) => p.bolao) }
}

/** Where all the channel's Σ came from, read in the browser: /canal/sigma's. */
export function ChannelOrigins() {
  const [S, setS] = useState<Sigma | null>(null)
  const [people, setPeople] = useState<SigmaStats[] | null | undefined>(undefined)
  const load = () => loadAudience().then(setPeople, () => setPeople(null))
  useEffect(() => void load(), [])
  const stats = people ? channelStats(people) : null
  return (
    <>
      <Script src="/stream/sigma.js" onReady={() => setS(window.Sigma ?? null)} />
      {people === null ? (
        <ErrorLine onRetry={load}>{text.error}</ErrorLine>
      ) : !S || !stats ? (
        <Skeleton className="h-36 w-full" />
      ) : (
        <div className="space-y-4">
          <p className="text-[17px] leading-[1.6] text-ink">{text.channel.replace("{n}", number(stats.sigma ?? 0)).replace("{p}", number(people!.length))}</p>
          <SigmaOrigins S={S} stats={stats} />
        </div>
      )}
    </>
  )
}
