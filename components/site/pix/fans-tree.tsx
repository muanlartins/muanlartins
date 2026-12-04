"use client"

import Script from "next/script"
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { MarbleDot, marbleKit, marbleSkin, type MarbleKit } from "@/components/site/minigames/marble"
import { EmptyState, ErrorLine, Lattice, Section, Skeleton } from "@/components/site/ui"
import { ViewerName } from "@/components/site/viewer/viewer-name"
import { mural as muralCopy } from "@/content/pix"
import { keptMe, keptMeRaw, loadMonth, onMeChange, type MonthFan, type SavedFan } from "@/lib/profile"
import { LOCALE, localize } from "@/lib/site"
import { normalizar2D } from "@/lib/torcedor2d"
import { cn } from "@/lib/utils"

const text = localize(muralCopy)
const LANG = LOCALE === "pt" ? "pt-BR" : "en"
const number = (n: number) => n.toLocaleString(LANG)
const plural = (n: number, forms: string) => forms.split("|")[n === 1 ? 0 : 1]
const fillText = (template: string, slots: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (_, k) => String(slots[k] ?? ""))

/** The month the tree is of (Exp0nja's idea, 2026-12-03: everyone who watched a live of December 2026). */
const MES = "2026-12"
/** Still growing: December isn't over in Brasília. */
const growing = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).format(new Date()) <= MES

// --- The tree's shape, in its own units (the box is W × H, drawn at any width) ----------------------------------------
const W = 600
const H = 720
const CX = W / 2
/** Three tiers, each a triangle with the identity's 45° sides (its half-width is its height): apex and base. */
const TIERS: [number, number][] = [
  [72, 272],
  [184, 452],
  [324, 640],
]
const TRUNK = { x: CX - 32, y: 636, w: 64, h: 42 }
/** The biggest a ball gets (a nearly empty tree), as the lattice's pitch. */
const MAX_PITCH = 40

/**
 * Where the balls hang: the lattice's crossings (a checkerboard of pitch p, so each ball's nearest neighbours sit at
 * 45°) inside the tiers, a ball's width in from their sides, top to bottom, the middle first in each row.
 */
function crossings(p: number) {
  const r = p * 0.62
  const out: { x: number; y: number }[] = []
  for (let j = 0; ; j++) {
    const y = TIERS[0][0] + 1.6 * r + j * p
    if (y + r > TIERS[2][1] - 6) break
    const row: { x: number; y: number }[] = []
    for (let i = -Math.ceil(CX / p); i <= Math.ceil(CX / p); i++) {
      if ((i + j) % 2 !== 0) continue
      const x = CX + i * p
      const inside = TIERS.some(([apex, base]) => y + r <= base - 6 && Math.abs(x - CX) + r * Math.SQRT2 <= y - apex)
      // Never over a tier's snowy edge, where it crosses the tier below.
      const onEdge = TIERS.some(([apex, base]) => Math.abs(y - base) < r + 8 && Math.abs(x - CX) < base - apex + r)
      if (inside && !onEdge) row.push({ x, y })
    }
    out.push(...row.sort((a, b) => Math.abs(a.x - CX) - Math.abs(b.x - CX) || a.x - b.x))
  }
  return out
}

/**
 * A ball for each of n people: the biggest pitch that has room for all of them; with room to spare, the people spread
 * evenly over the crossings, so a small crowd still decorates the whole tree. The first (the most lives) gets the top.
 */
function hang(n: number) {
  let p = MAX_PITCH
  let spots = crossings(p)
  while (spots.length < n && p > 6) {
    p -= 0.5
    spots = crossings(p)
  }
  const picked = spots.length <= n ? spots : Array.from({ length: n }, (_, k) => spots[Math.floor((k * spots.length) / n)])
  return { size: p * 1.2, spots: picked }
}

/** The tree itself: the tiers in navy with the lattice in them, snow on each tier's edge, the trunk and the star. */
function TreeArt() {
  const tiers = [...TIERS].reverse()
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <pattern id="arvore-trama" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V24M0 0H24" stroke="var(--color-klein-claro)" strokeOpacity="0.2" strokeWidth="1.5" />
        </pattern>
      </defs>
      {/* The snow the tree stands on, its ends cut at 45°. */}
      <polygon points={`${CX - 270},${H - 30} ${CX + 270},${H - 30} ${CX + 254},${H - 14} ${CX - 254},${H - 14}`} fill="var(--color-paper)" opacity="0.9" />
      <rect x={TRUNK.x} y={TRUNK.y} width={TRUNK.w} height={TRUNK.h} fill="var(--color-navy)" />
      {tiers.map(([apex, base]) => {
        const half = base - apex
        const points = `${CX},${apex} ${CX + half},${base} ${CX - half},${base}`
        return (
          <g key={apex}>
            <polygon points={points} fill="var(--color-navy)" />
            <polygon points={points} fill="url(#arvore-trama)" />
            <polygon points={`${CX - half},${base} ${CX + half},${base} ${CX + half - 10},${base - 10} ${CX - half + 10},${base - 10}`} fill="var(--color-paper)" opacity="0.9" />
          </g>
        )
      })}
      {/* The star: eight points, every 45°. */}
      <polygon
        transform={`translate(${CX} ${TIERS[0][0] - 10})`}
        points={Array.from({ length: 16 }, (_, k) => {
          const a = (k * Math.PI) / 8 - Math.PI / 2
          const r = k % 2 ? 13 : k % 4 ? 26 : 38
          return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`
        }).join(" ")}
        fill="var(--color-ouro)"
      />
    </svg>
  )
}

/** One ball: their minigames' ball (their fan's head made round, in the Santa hat), their card on hover. */
function Ball({ fan, spot, size, scale, kit, fans, mine }: { fan: MonthFan; spot: { x: number; y: number }; size: number; scale: number; kit: MarbleKit | null; fans: Record<string, SavedFan> | null; mine: boolean }) {
  const px = Math.max(8, Math.round(size * scale))
  const saved = fans?.[fan.login] ?? null
  const skin = useMemo(() => (kit && fans ? marbleSkin(kit, normalizar2D(saved, fan.login) as unknown as Record<string, unknown>) : null), [kit, fans, saved, fan.login])
  const label = fillText(text.treeBall, { login: fan.login, n: fan.lives, u: plural(fan.lives, text.livesUnit) })
  return (
    <div
      className={cn("absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 hover:z-20 hover:scale-125", mine && "z-10 scale-125")}
      style={{ left: `${(spot.x / W) * 100}%`, top: `${(spot.y / H) * 100}%` }}
      title={label}
    >
      <ViewerName login={fan.login} quiet className="block leading-none">
        <MarbleDot
          skin={skin}
          // Only once the profiles are in, so nobody's ball is baked from the wrong fan first.
          who={fans ? { aparencia: saved, login: fan.login, natal: true } : null}
          kit={kit}
          size={px}
          className={cn("block", mine && "ring-2 ring-ouro ring-offset-2 ring-offset-navy")}
        />
      </ViewerName>
    </div>
  )
}

type State = { state: "loading" } | { state: "error" } | { state: "ok"; lives: number; pessoas: MonthFan[] }

/**
 * The tree of December's crowd, a milestone on the crowd's tab (/mural#arvore): one ball for each one who watched a
 * live of December 2026, the ones with the most lives nearest the star, from the Σ API's GET /mes. It grows with every
 * live while December lasts and stays as it was from then on.
 */
export function FansTree({ fans }: { fans: Record<string, SavedFan> | null }) {
  const [data, setData] = useState<State>({ state: "loading" })
  const [attempt, setAttempt] = useState(0)
  const [kit, setKit] = useState<MarbleKit | null>(null)
  const [width, setWidth] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const me = keptMe(useSyncExternalStore(onMeChange, keptMeRaw, () => null))
  const open = useSyncExternalStore(never, growing, () => true)

  useEffect(() => {
    let live = true
    loadMonth(MES).then(
      (r) => live && setData({ state: "ok", ...r }),
      () => live && setData({ state: "error" }),
    )
    return () => {
      live = false
    }
  }, [attempt])

  const ready = data.state === "ok"
  useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ready])

  // /mural#arvore: once the tree is drawn, scroll to it.
  useEffect(() => {
    if (ready && location.hash.slice(1) === text.treeHash) document.getElementById(text.treeHash)?.scrollIntoView()
  }, [ready])

  const pessoas = data.state === "ok" ? data.pessoas : []
  const { size, spots } = useMemo(() => hang(pessoas.length), [pessoas.length])

  if (data.state === "loading") return <Skeleton className="cut h-[720px]" />
  if (data.state === "error")
    return (
      <Section title={text.treeTitle}>
        <ErrorLine onRetry={() => setAttempt((n) => n + 1)} retryLabel={text.retry}>
          {text.treeError}
        </ErrorLine>
      </Section>
    )
  if (!pessoas.length)
    return (
      <Section title={text.treeTitle}>
        <EmptyState>{text.treeEmpty}</EmptyState>
      </Section>
    )

  const mine = me ? pessoas.some((p) => p.login === me.login) : false
  return (
    <section id={text.treeHash} className="cut relative scroll-mt-24 overflow-hidden bg-klein pb-8 text-paper">
      <Lattice />
      <Script src="/stream/bolinha.js" onReady={() => setKit(marbleKit())} />
      <div className="relative space-y-3 px-5 pt-7 sm:px-8 sm:pt-9">
        <h2 className="text-2xl font-medium tracking-[-0.02em]">{text.treeTitle}</h2>
        <p className="max-w-[36rem] text-[17px] leading-[1.6] text-paper/90">
          {text.treeText}
          {open && ` ${text.treeGrowing}`}
        </p>
        <p className="text-[13px] text-paper/75 tabular-nums">
          {fillText(text.treeCount, { n: number(pessoas.length), t: plural(pessoas.length, text.fans), l: number(data.lives), u: plural(data.lives, text.livesUnit) })}
        </p>
      </div>
      <div className="relative mx-auto mt-4 max-w-[624px] px-3">
        <div ref={box} className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
          <TreeArt />
          {width > 0 &&
            pessoas.map((p, i) => <Ball key={p.login} fan={p} spot={spots[i]} size={size} scale={width / W} kit={kit} fans={fans} mine={p.login === me?.login} />)}
        </div>
      </div>
      {me && (mine || open) && <p className="relative mt-4 px-5 text-center text-[15px] font-medium sm:px-8">{mine ? text.treeYou : text.treeNotYet}</p>}
      <ul className="relative mx-auto mt-6 flex max-w-[44rem] flex-wrap justify-center gap-x-3 gap-y-1 px-5 text-[13px] text-paper/85 sm:px-8">
        {pessoas.map((p) => (
          <li key={p.login}>
            <ViewerName login={p.login} className={cn(p.login === me?.login && "font-semibold text-ouro")} />
          </li>
        ))}
      </ul>
    </section>
  )
}

const never = () => () => {}
