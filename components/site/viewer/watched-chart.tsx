"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { longDate, shortDate } from "@/components/site/ranked/format"
import { channel } from "@/content/channel"
import { livePath } from "@/lib/channel"
import { localize } from "@/lib/site"
import { cn } from "@/lib/utils"
import type { LiveSlot } from "@/lib/viewer"

const text = localize(channel.viewer.watched)

const HEIGHT = 200
const PAD = { left: 44, right: 8, top: 12, bottom: 26 }
/** At most this many columns, and none narrower than this: past them, the latest lives. */
const MOST = 40
const SLOT_MIN = 10

/** "2h05", "2h" or "45 min" (an axis's ticks drop a round hour's minutes). */
export const duration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, "0") : ""}` : `${min} min`)

/** Ticks on round stretches of time, at most about four. */
function ticks(max: number) {
  const step = [15, 30, 60, 120, 180, 240, 360].find((s) => max / s <= 4) ?? 480
  const top = Math.max(step, Math.ceil(max / step) * step)
  return Array.from({ length: top / step + 1 }, (_, i) => i * step)
}

/** A column rising from the baseline, its data end rounded (4 px), square at the base. */
function column(x: number, width: number, base: number, height: number) {
  if (height <= 0) return ""
  const r = Math.min(4, width / 2, height)
  const top = base - height
  return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${base}Z`
}

const percent = (slot: LiveSlot) => (slot.duracao ? Math.round((100 * slot.minutos) / slot.duracao) : null)

/** What a column says, in the tooltip and to a screen reader. */
export function slotWords(slot: LiveSlot) {
  if (!slot.minutos) return text.missed
  return slot.duracao ? text.of.replace("{t}", duration(slot.minutos)).replace("{total}", duration(slot.duracao)) : duration(slot.minutos)
}

/**
 * Someone's time in each live, a column per live from their first on, the ones they missed too: the live's length as a
 * pale column behind (when known) and the time they stayed in Klein over it. Hovering, a tap or the arrow keys read a
 * live; a click (or Enter) opens its page when it has one. The list under it says the same, without hovering.
 */
export function WatchedChart({ slots, pages }: { slots: LiveSlot[]; pages: Set<string> }) {
  const router = useRouter()
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<number>()

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  const plot = Math.max(0, width - PAD.left - PAD.right)
  const shown = slots.slice(-Math.max(1, Math.min(MOST, Math.floor(plot / SLOT_MIN) || MOST)))
  const n = shown.length
  const lengths = shown.some((s) => s.duracao !== null)
  const axis = ticks(Math.max(1, ...shown.map((s) => Math.max(s.minutos, s.duracao ?? 0))))
  const top = axis.at(-1)!
  const base = HEIGHT - PAD.bottom
  const h = (min: number) => (min / top) * (base - PAD.top)
  const slot = n ? plot / n : 0
  const bar = Math.max(2, Math.min(24, slot * 0.62))
  const center = (i: number) => PAD.left + slot * (i + 0.5)

  // Dates under the columns: the first and the last, and between them wherever there's room.
  const labels: number[] = []
  shown.forEach((_, i) => {
    const room = !labels.length || center(i) - center(labels.at(-1)!) >= 52
    if (i === n - 1 && labels.length && center(i) - center(labels.at(-1)!) < 52) labels.pop()
    if (room || i === n - 1) labels.push(i)
  })

  function pick(event: PointerEvent) {
    const left = event.clientX - box.current!.getBoundingClientRect().left
    setActive(Math.min(n - 1, Math.max(0, Math.floor((left - PAD.left) / (slot || 1)))))
  }
  function open(i: number | undefined) {
    if (i !== undefined && pages.has(shown[i].dia)) router.push(livePath(shown[i].dia))
  }
  function step(event: KeyboardEvent) {
    if (event.key === "Enter") return open(active)
    const move = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n }[event.key]
    if (move === undefined) return
    event.preventDefault()
    setActive((i) => Math.min(n - 1, Math.max(0, (i ?? n) + move)))
  }

  const live = active !== undefined ? shown[active] : undefined
  const share = live && live.minutos ? percent(live) : null
  const said = live && `${longDate(live.dia)}: ${slotWords(live)}${share !== null ? `, ${text.share.replace("{p}", String(share))}` : ""}`

  return (
    <figure className="space-y-2">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] text-muted">
        <span className="font-medium text-ink">
          {text.chart}
          {slots.length > n && <span className="font-normal text-muted"> · {text.latest.replace("{n}", String(n))}</span>}
        </span>
        {lengths && (
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 bg-klein" />
              {text.stayed}
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 bg-klein/15" />
              {text.length}
            </span>
          </span>
        )}
      </figcaption>
      <div
        ref={box}
        tabIndex={0}
        role="img"
        aria-label={`${text.chart}: ${shown.map((s) => `${shortDate(s.dia)} ${slotWords(s)}`).join("; ")}`}
        onKeyDown={step}
        onBlur={() => setActive(undefined)}
        className="relative w-full touch-pan-y border border-line bg-paper/60"
        style={{ height: HEIGHT }}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} className="block" aria-hidden>
            {axis.map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={width - PAD.right} y1={base - h(v)} y2={base - h(v)} className="stroke-line" strokeWidth={1} />
                <text x={PAD.left - 8} y={base - h(v)} dy="0.32em" textAnchor="end" className="fill-muted text-[12px] tabular-nums">
                  {duration(v)}
                </text>
              </g>
            ))}

            {shown.map((s, i) => {
              const x = center(i) - bar / 2
              const dim = active !== undefined && i !== active
              return (
                <g key={s.dia} opacity={dim ? 0.55 : 1}>
                  {s.duracao !== null && <path d={column(x, bar, base, h(s.duracao))} className="fill-klein/15" />}
                  <path d={column(x, bar, base, h(s.minutos))} className="fill-klein" />
                </g>
              )
            })}

            {labels.map((i) => (
              <text
                key={i}
                x={center(i)}
                y={HEIGHT - 8}
                textAnchor={n === 1 ? "middle" : i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
                dx={n === 1 ? 0 : i === 0 ? -bar / 2 : i === n - 1 ? bar / 2 : 0}
                className="fill-muted text-[12px] tabular-nums"
              >
                {shortDate(shown[i].dia)}
              </text>
            ))}

            <rect
              x={PAD.left}
              y={0}
              width={plot}
              height={HEIGHT}
              fill="transparent"
              className={cn(live && pages.has(live.dia) && "cursor-pointer")}
              onPointerMove={pick}
              onPointerDown={pick}
              onPointerLeave={() => setActive(undefined)}
              onClick={() => open(active)}
            />
          </svg>
        )}

        <p className="sr-only" aria-live="polite">
          {said}
        </p>

        {live && (
          <div
            className="pointer-events-none absolute top-2 z-10 drop-shadow-[0_8px_24px_rgb(0_20_71/0.16)]"
            style={{ left: Math.min(Math.max(center(active!) - 96, 4), width - 196) }}
          >
            <div className="cut w-48 bg-paper px-3 py-2 text-[13px] leading-[1.45] text-muted">
              <span className={cn("block text-[15px] font-semibold tabular-nums", live.minutos ? "text-ink" : "font-medium text-muted")}>{slotWords(live)}</span>
              {share !== null && <span className="block text-ink tabular-nums">{text.share.replace("{p}", String(share))}</span>}
              <span className="block tabular-nums">{longDate(live.dia)}</span>
            </div>
          </div>
        )}
      </div>
    </figure>
  )
}
