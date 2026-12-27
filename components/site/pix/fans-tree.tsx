"use client"

import Script from "next/script"
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { BULBS } from "@/components/site/december"
import { MarbleDot, marbleKit, marbleSkin, useMarbleMap, type MarbleKit } from "@/components/site/minigames/marble"
import { setTreeOnScreen, spinBall } from "@/components/site/pix/ball-spin"
import { Button, EmptyState, ErrorLine, Lattice, Section, Skeleton } from "@/components/site/ui"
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
const H = 730
const CX = W / 2
/** Three tiers, each a triangle with the identity's 45° sides (its half-width is its height): apex and base. */
const TIERS: [number, number][] = [
  [88, 288],
  [196, 466],
  [350, 650],
]
/** Each tier's lower edge is branch tips, teeth at 45° about this wide. */
const TOOTH = 26
const TRUNK = { x: CX - 30, y: 640, w: 60, h: 54 }
const GROUND = 706
/** The biggest a ball gets (a nearly empty tree), as the lattice's pitch. */
const MAX_PITCH = 40

/** A tier's lower edge: an even number of teeth, from its right corner to its left. */
function teeth(apex: number, base: number) {
  const half = base - apex
  const n = Math.max(2, 2 * Math.round(half / TOOTH))
  const step = (2 * half) / n
  return { depth: step / 2, points: Array.from({ length: n + 1 }, (_, k) => [CX + half - k * step, k % 2 ? base - step / 2 : base] as const) }
}

/**
 * Where the balls hang: the lattice's crossings (a checkerboard of pitch p, so each ball's nearest neighbours sit at
 * 45°) inside the tiers, a ball's width in from their sides, top to bottom, the middle first in each row.
 */
function crossings(p: number) {
  const r = p * 0.62
  const out: { x: number; y: number }[] = []
  for (let j = 0; ; j++) {
    const y = TIERS[0][0] + 2.2 * r + j * p
    if (y + r > TIERS[2][1]) break
    const row: { x: number; y: number }[] = []
    for (let i = -Math.ceil(CX / p); i <= Math.ceil(CX / p); i++) {
      if ((i + j) % 2 !== 0) continue
      const x = CX + i * p
      const inside = TIERS.some(([apex, base]) => y + r <= base - teeth(apex, base).depth - 4 && Math.abs(x - CX) + r * Math.SQRT2 <= y - apex)
      // Never over a tier's snowy tips, where they cross the tier below.
      const onEdge = TIERS.some(([apex, base]) => Math.abs(y - base) < r + 10 && Math.abs(x - CX) < base - apex + r)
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
  return { size: p * 1.1, spots: picked }
}

/** A string of lights wound round a tier: from one side to the other, sagging, a bulb every so often. */
function garland(apex: number, base: number, from: number, to: number) {
  const h = base - apex
  const y1 = apex + from * h
  const y2 = apex + to * h
  const a = { x: CX - (y1 - apex) + 6, y: y1 }
  const b = { x: CX + (y2 - apex) - 6, y: y2 }
  const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 26 }
  const at = (t: number) => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y })
  const n = Math.max(4, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 34))
  return { d: `M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`, bulbs: Array.from({ length: n }, (_, k) => at((k + 0.5) / n)) }
}
const GARLANDS = [garland(...TIERS[0], 0.42, 0.78), garland(...TIERS[1], 0.72, 0.38), garland(...TIERS[2], 0.4, 0.78)]

/** A present under the tree: a box, its lid, a ribbon both ways and a bow of two triangles at 45°. */
function Present({ x, w, h, body, ribbon }: { x: number; w: number; h: number; body: string; ribbon: string }) {
  const top = GROUND - h
  const mid = x + w / 2
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={body} />
      <rect x={mid} y={top} width={w / 2} height={h} fill="var(--color-navy)" opacity="0.12" />
      <rect x={x - 3} y={top - 2} width={w + 6} height={9} fill={body} />
      <rect x={x - 3} y={top - 2} width={w + 6} height={9} fill="var(--color-navy)" opacity="0.18" />
      <rect x={mid - 3.5} y={top - 2} width={7} height={h + 2} fill={ribbon} />
      <polygon points={`${mid},${top - 2} ${mid - 13},${top - 15} ${mid - 13},${top - 2}`} fill={ribbon} />
      <polygon points={`${mid},${top - 2} ${mid + 13},${top - 15} ${mid + 13},${top - 2}`} fill={ribbon} />
    </g>
  )
}

const TWINKLE = ["", "[animation-delay:-0.9s]", "[animation-delay:-1.8s]"]

/**
 * The tree itself: three tiers in green (the site's `win`, darker towards the bottom, its shady side darker still) with
 * the lattice in them, their lower edges branch tips with snow on them, a string of lights wound round each one, the
 * star glowing at the top, the trunk, and presents on the snow.
 */
function TreeArt() {
  const tiers = TIERS.map(([apex, base], k) => ({ apex, base, k, edge: teeth(apex, base) })).reverse()
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="arvore-verde" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--color-win) 82%, var(--color-paper))" }} />
          <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--color-win) 62%, var(--color-navy))" }} />
        </linearGradient>
        <pattern id="arvore-trama" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V24M0 0H24" stroke="var(--color-paper)" strokeOpacity="0.1" strokeWidth="1.5" />
        </pattern>
        <radialGradient id="arvore-estrela">
          <stop offset="0" style={{ stopColor: "var(--color-ouro)" }} stopOpacity="0.75" />
          <stop offset="1" style={{ stopColor: "var(--color-ouro)" }} stopOpacity="0" />
        </radialGradient>
        {BULBS.map((c, i) => (
          <radialGradient key={c} id={`arvore-luz-${i}`}>
            <stop offset="0" stopColor={c} stopOpacity="0.7" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      {/* The snow the tree stands on, its ends cut at 45°. */}
      <polygon points={`${CX - 290},${GROUND - 6} ${CX + 290},${GROUND - 6} ${CX + 272},${GROUND + 12} ${CX - 272},${GROUND + 12}`} fill="var(--color-paper)" />
      <rect x={TRUNK.x} y={TRUNK.y} width={TRUNK.w} height={TRUNK.h} style={{ fill: "color-mix(in oklab, color-mix(in oklab, var(--color-loss) 55%, var(--color-ouro)) 55%, var(--color-navy))" }} />
      {tiers.map(({ apex, base, k, edge }) => {
        const half = base - apex
        const outline = [[CX, apex], ...edge.points].map(([x, y]) => `${x},${y}`).join(" ")
        const { d, bulbs } = GARLANDS[k]
        return (
          <g key={apex}>
            <clipPath id={`arvore-andar-${k}`}>
              <polygon points={outline} />
            </clipPath>
            <g clipPath={`url(#arvore-andar-${k})`}>
              <rect x={CX - half} y={apex} width={2 * half} height={half} fill="url(#arvore-verde)" />
              <rect x={CX - half} y={apex} width={2 * half} height={half} fill="url(#arvore-trama)" />
              {/* The shady side, away from the light at the top left. */}
              <polygon points={`${CX},${apex} ${CX + half},${base} ${CX},${base}`} fill="var(--color-navy)" opacity="0.22" />
              {/* The shadow of the tier above on this one's top. */}
              {k > 0 && <rect x={CX - half} y={apex} width={2 * half} height={TIERS[k - 1][1] - apex + 22} fill="var(--color-navy)" opacity="0.18" />}
            </g>
            <polyline points={edge.points.map(([x, y]) => `${x},${y - 3}`).join(" ")} fill="none" stroke="var(--color-paper)" strokeWidth="6" strokeLinejoin="miter" />
            <path d={d} fill="none" stroke="var(--color-navy)" strokeWidth="2" />
            {bulbs.map(({ x, y }, i) => {
              const c = (i + k * 2) % BULBS.length
              return (
                <g key={i} className={cn("motion-safe:animate-[piscar_2.7s_ease-in-out_infinite]", TWINKLE[(i + k) % 3])}>
                  <circle cx={x} cy={y + 7} r={16} fill={`url(#arvore-luz-${c})`} />
                  <rect x={x - 2.8} y={y - 1} width={5.6} height={4.2} fill="var(--color-navy)" />
                  <ellipse cx={x} cy={y + 7.4} rx={4.8} ry={6.6} fill={BULBS[c]} />
                  <ellipse cx={x - 1.5} cy={y + 5.2} rx={1.3} ry={2} fill="#fff" fillOpacity="0.75" />
                </g>
              )
            })}
          </g>
        )
      })}
      <Present x={CX - 168} w={64} h={46} body="var(--color-klein-claro)" ribbon="var(--color-paper)" />
      <Present x={CX - 96} w={44} h={30} body="var(--color-loss)" ribbon="var(--color-ouro)" />
      <Present x={CX + 50} w={50} h={38} body="var(--color-ouro)" ribbon="var(--color-loss)" />
      <Present x={CX + 112} w={58} h={52} body="var(--color-paper)" ribbon="var(--color-klein)" />
      {/* The star: eight points, every 45°, glowing. */}
      <g transform={`translate(${CX} ${TIERS[0][0] - 12})`}>
        <circle r="62" fill="url(#arvore-estrela)" className="motion-safe:animate-[arvore-brilho_3.2s_ease-in-out_infinite]" style={{ transformBox: "fill-box", transformOrigin: "center" }} />
        <polygon
          points={Array.from({ length: 16 }, (_, k) => {
            const a = (k * Math.PI) / 8 - Math.PI / 2
            const r = k % 2 ? 13 : k % 4 ? 26 : 40
            return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`
          }).join(" ")}
          fill="var(--color-ouro)"
        />
        <polygon points="0,-40 13,-5 0,0" fill="var(--color-paper)" opacity="0.45" />
      </g>
    </svg>
  )
}

/** Snow falling over the tree's block, flake by flake, each from its own place and pace (the index makes them). */
function Snow() {
  const flakes = Array.from({ length: 34 }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1
    return { left: r(1) * 100, size: 2 + r(2) * 4, duration: 9 + r(3) * 10, delay: -r(4) * 19, drift: (r(5) - 0.5) * 80, opacity: 0.35 + r(6) * 0.5 }
  })
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="absolute top-0 rounded-full bg-paper opacity-0 motion-safe:animate-[arvore-neve_linear_infinite]"
          style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDuration: `${f.duration}s`, animationDelay: `${f.delay}s`, ["--deriva" as string]: `${f.drift}px`, ["--queda" as string]: "1400px", ["--neve" as string]: f.opacity }}
        />
      ))}
    </div>
  )
}

/**
 * One ball: their minigames' ball (their fan's head made round, in the Santa hat) on a string, swaying, turning round
 * now and then and once more when the pointer finds it, their name under it and their card a moment later.
 */
function Ball({ fan, spot, size, scale, kit, fans, mine, flash, index }: { fan: MonthFan; spot: { x: number; y: number }; size: number; scale: number; kit: MarbleKit | null; fans: Record<string, SavedFan> | null; mine: boolean; flash: number; index: number }) {
  const px = Math.max(8, Math.round(size * scale))
  const string = size * 0.5
  const saved = fans?.[fan.login] ?? null
  // Only once the profiles are in, so nobody's ball is baked from the wrong fan first.
  const map = useMarbleMap(fans ? { aparencia: saved, login: fan.login, natal: true } : null, 64)
  const skin = useMemo(() => (kit && fans ? marbleSkin(kit, normalizar2D(saved, fan.login) as unknown as Record<string, unknown>) : null), [kit, fans, saved, fan.login])
  const canvas = useRef<HTMLCanvasElement>(null)
  const spin = useRef<() => void>(() => {})
  useEffect(() => {
    if (!map || !canvas.current) return
    const ball = spinBall(canvas.current, map, Math.min(128, Math.round(px * Math.min(2, devicePixelRatio || 1))))
    spin.current = ball.spin
    return ball.stop
  }, [map, px])
  // "Achar a minha bolinha": a turn for the one found.
  useEffect(() => {
    if (flash) spin.current()
  }, [flash])
  const label = fillText(text.treeBall, { login: fan.login, n: fan.lives, u: plural(fan.lives, text.livesUnit) })
  return (
    <div
      className="group absolute hover:z-20 motion-safe:animate-[arvore-balanco_ease-in-out_infinite]"
      data-bolinha={fan.login}
      style={{
        left: `${((spot.x - size / 2) / W) * 100}%`,
        top: `${((spot.y - size / 2 - string) / H) * 100}%`,
        width: `${(size / W) * 100}%`,
        transformOrigin: "50% 0",
        zIndex: mine ? 10 : undefined,
        animationDuration: `${3.6 + (index % 5) * 0.45}s`,
        animationDelay: `${-(index * 0.73) % 4}s`,
        ["--balanco" as string]: `${2 + (index % 3)}deg`,
      }}
      onPointerEnter={() => spin.current()}
    >
      <span aria-hidden className="mx-auto block w-px bg-ouro/70" style={{ height: string * scale - px * 0.08 }} />
      <span aria-hidden className="mx-auto block bg-ouro" style={{ width: px * 0.26, height: Math.max(2, px * 0.1) }} />
      <ViewerName login={fan.login} quiet className="block leading-none">
        <span
          className={cn(
            "relative block rounded-full transition-transform duration-150 group-hover:scale-125",
            mine && "shadow-[0_0_0_2px_var(--color-ouro),0_0_18px_4px_color-mix(in_oklab,var(--color-ouro)_70%,transparent)]",
            flash > 0 && mine && "scale-125",
          )}
          style={{ width: px, height: px, marginTop: -px * 0.04 }}
        >
          {map ? <canvas ref={canvas} className="block h-full w-full rounded-full" /> : <MarbleDot skin={skin} kit={kit} size={px} className="block" />}
        </span>
      </ViewerName>
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 bg-paper px-1.5 py-0.5 text-[12px] font-medium whitespace-nowrap text-navy opacity-0 transition-opacity duration-150 group-hover:opacity-100",
          flash > 0 && mine && "opacity-100",
        )}
      >
        {fan.login}
      </span>
      <span className="sr-only">{label}</span>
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
  const [flash, setFlash] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const section = useRef<HTMLElement>(null)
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

  // The balls turn only while the tree is on screen.
  useEffect(() => {
    const el = section.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setTreeOnScreen(entry.isIntersecting))
    observer.observe(el)
    return () => {
      observer.disconnect()
      setTreeOnScreen(false)
    }
  }, [ready])

  // /mural#arvore: once the tree is drawn, scroll to it.
  useEffect(() => {
    if (ready && location.hash.slice(1) === text.treeHash) document.getElementById(text.treeHash)?.scrollIntoView()
  }, [ready])

  const pessoas = data.state === "ok" ? data.pessoas : []
  const { size, spots } = useMemo(() => hang(pessoas.length), [pessoas.length])

  if (data.state === "loading") return <Skeleton className="cut h-[860px]" />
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
  const find = () => {
    document.querySelector(`[data-bolinha="${me?.login}"]`)?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
    setFlash((n) => n + 1)
  }
  return (
    <section ref={section} id={text.treeHash} className="cut relative scroll-mt-24 overflow-hidden bg-klein pb-8 text-paper">
      <Lattice />
      <Snow />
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
            pessoas.map((p, i) => (
              <Ball key={p.login} fan={p} spot={spots[i]} size={size} scale={width / W} kit={kit} fans={fans} mine={p.login === me?.login} flash={p.login === me?.login ? flash : 0} index={i} />
            ))}
        </div>
      </div>
      {me && (mine || open) && (
        <div className="relative mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-5 text-center sm:px-8">
          <p className="text-[15px] font-medium">{mine ? text.treeYou : text.treeNotYet}</p>
          {mine && (
            <Button size="sm" variant="secondary" onClick={find} className="border-paper/60 bg-transparent text-paper hover:border-ouro hover:text-ouro">
              {text.treeFind}
            </Button>
          )}
        </div>
      )}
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
