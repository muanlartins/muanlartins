"use client"

import { ArrowUpRight, Car, ChevronDown, Clapperboard, Gamepad2, Gift, Globe, Lightbulb, Play, Sigma, Sparkles, Trophy, UsersRound, Volleyball, type LucideIcon } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { LifelinePhotoCard } from "@/components/lifeline/lifeline-photos"
import { TwitchIcon, YouTubeIcon } from "@/components/site/brand-icons"
import { DocPage, DocSection, docsLinks } from "@/components/site/docs"
import { Badge, buttonClass, cardClass, EmptyState } from "@/components/site/ui"
import { Torcedor3D } from "@/components/site/fan/torcedor-3d"
import {
  FRONTS,
  PEOPLE,
  SHIPPED,
  STATUSES,
  UPCOMING,
  type Credit,
  type Front,
  type Person,
  type PersonId,
  type Shipped,
  type Status,
  type Upcoming,
} from "@/content/changelog"
import { channel } from "@/content/channel"
import { channelPath } from "@/lib/channel"
import { loadFans, type SavedFan } from "@/lib/profile"
import { localize } from "@/lib/site"
import { cn } from "@/lib/utils"
import { ViewerName } from "@/components/site/viewer/viewer-name"
import { viewerPath } from "@/lib/viewer"

const T = localize(channel)
const R = T.roadmap

const FRONT_ICONS: Record<Front, LucideIcon> = {
  cenas: Clapperboard,
  campeonato: Trophy,
  camera: Sparkles,
  torcida: UsersRound,
  comunidade: Sigma,
  pix: Gift,
  "rocket-league": Volleyball,
  rlr: Car,
  jogos: Gamepad2,
  canal: Globe,
}
const FRONT_ORDER = Object.keys(FRONTS) as Front[]
const STATUS_ORDER = Object.keys(STATUSES) as Status[]

const person = (id: PersonId): Person => PEOPLE[id]

/** Newest first; within a day, as written. */
const ENTRIES = SHIPPED.map((entry, index) => ({ entry, index }))
  .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || a.index - b.index)
  .map(({ entry }) => entry)
/** The latest day anything of an entry came out: itself or its last improvement. */
const latestOf = (entry: Shipped) => [entry.date, ...(entry.news ?? []).map((item) => item.date)].sort().at(-1)!

/** What came out in a front, newest first: each feature the day it was released, and each improvement the day it was. */
interface Release {
  key: string
  entry: Shipped
  date: string
  /** The improvement's line; the feature's own release has none. */
  text?: string
}
const FRONT_LIST = FRONT_ORDER.map((front) => {
  const entries = ENTRIES.filter((entry) => entry.front === front)
  const releases = entries
    .flatMap((entry): Release[] => [
      { key: entry.id, entry, date: entry.date },
      ...(entry.news ?? []).map((item, index) => ({ key: `${entry.id}-${index}`, entry, date: item.date, text: item.text })),
    ])
    .sort((a, b) => b.date.localeCompare(a.date))
  return { front, entries, releases }
}).filter(({ entries }) => entries.length > 0)
const LATEST = FRONT_LIST.map(({ releases }) => releases[0].date).sort().at(-1)!
const frontOf = (id: string) => ENTRIES.find((entry) => entry.id === id)?.front

const ENTRY_IDS = new Set<string>(ENTRIES.map((entry) => entry.id))

/** Who suggested (or told about) what, in the order of PEOPLE, with everything of theirs (released or coming) and
 * their credit on it. */
const SUGGESTIONS = (Object.keys(PEOPLE) as PersonId[])
  .map((id) => ({
    id,
    items: [...ENTRIES, ...UPCOMING].flatMap((item) => (item.credits ?? []).filter((credit) => credit.by === id).map((credit) => ({ item, credit }))),
  }))
  .filter((suggestion) => suggestion.items.length > 0)

const LOGINS = SUGGESTIONS.flatMap(({ id }) => {
  const login = person(id).login
  return login ? [login] : []
})

/** The year shows only once the list spans more than one (brand/voz.md, "Formats"). */
const YEARS = new Set(ENTRIES.map((entry) => latestOf(entry).slice(0, 4))).size > 1
/** "21/11". */
const shortDate = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}${YEARS ? `/${day.slice(2, 4)}` : ""}`

/** Seeded by the entry, so the server's tilt matches the browser's; neighbours lean apart. */
function tilt(seed: string, index: number) {
  let h = 0
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0
  const r = Math.abs(Math.sin(h + index * 78.233))
  // Rounded, so the server's style string and the browser's agree.
  return Math.round((index % 2 === 0 ? -1 : 1) * (h % 2 === 0 ? 1 : -1) * (2 + ((r * 1000) % 1) * 4) * 100) / 100
}

interface Fans {
  fans: Record<string, SavedFan> | null
}

/**
 * /canal/roadmap: who had the ideas (their fans on a strip of the stand), what comes next by how sure it is, and the
 * what's out by front: each with its latest news, and everything in it a click away, with pictures and clips that open.
 */
export function ChangelogPage() {
  const [look, setLook] = useState<Fans>({ fans: null })
  // The fronts showing everything they have.
  const [open, setOpen] = useState<ReadonlySet<Front>>(new Set())

  useEffect(() => {
    if (!LOGINS.length) return
    loadFans(LOGINS).then(
      (fans) => setLook({ fans }),
      () => setLook({ fans: {} }),
    )
  }, [])

  // A link to an entry opens its front.
  useEffect(() => {
    const show = () => {
      const id = decodeURIComponent(location.hash.slice(1))
      if (!ENTRY_IDS.has(id)) return
      const front = frontOf(id)
      if (!front) return
      setOpen((now) => new Set(now).add(front))
      // It only exists once its front is open: go to it after that render.
      requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView()))
    }
    show()
    addEventListener("hashchange", show)
    return () => removeEventListener("hashchange", show)
  }, [])

  return (
    <>
      <DocPage
        trail={[{ label: T.title, href: channelPath() }]}
        title={R.title}
        description={R.description}
        meta={[
          { label: R.meta.shipped, value: R.meta.count.replace("{n}", `${ENTRIES.length}`) },
          { label: R.meta.latest, value: shortDate(LATEST) },
          { label: R.meta.ideas, value: CREDITED },
        ]}
        toc={TOC}
        more={docsLinks(channelPath("roadmap"))}
      >
        <Community look={look} />
        <Next look={look} />
        <Fronts
          look={look}
          open={open}
          toggle={(front) =>
            setOpen((now) => {
              const next = new Set(now)
              if (!next.delete(front)) next.add(front)
              return next
            })
          }
        />
      </DocPage>
    </>
  )
}

/** The page's sections, as its index numbers them. Their ids aren't any entry's. */
const TOC = [
  { id: "torcida", title: R.community.title },
  { id: "proximos-passos", title: R.next.title },
  { id: "ja-saiu", title: R.shipped.title },
]
const n = (id: string) => TOC.findIndex((section) => section.id === id) + 1
/** How many releases came from the crowd's ideas. */
const CREDITED = ENTRIES.filter((entry) => entry.credits?.length).length

/** The narrowest place on the community's stand: room for a name, or, on a phone, for the fan alone (names then go at two heights). */
const SLOT = 120
const SLOT_COMPACT = 56
/** A step of the stand, the stream's band cut at a true 45° on its ends (as tall as they're cut). */
const STEP = { clipPath: "polygon(20px 0, calc(100% - 20px) 0, 100% 100%, 0 100%)" }

/**
 * The people who suggested something, standing on the stream's stand, each celebrating in turn. As many to a row as
 * fit, the rows as even as they can be (six in rows of five stand three and three), each on its own step.
 */
function Community({ look }: { look: Fans }) {
  // Whose turn it is to celebrate, and how many turns so far (a turn back to the same fan plays it again).
  const [moving, setMoving] = useState({ at: -1, turn: 0 })
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const inner = (width || 720) - 24
  const compact = inner < 560
  const most = Math.max(1, Math.floor(inner / (compact ? SLOT_COMPACT : SLOT)))
  const perRow = Math.ceil(SUGGESTIONS.length / Math.ceil(SUGGESTIONS.length / most))
  const slot = inner / perRow
  // When a name won't fit its place, every other one goes a step higher, so each can take two places.
  const stagger = slot < 112
  const rows: (typeof SUGGESTIONS)[] = []
  for (let i = 0; i < SUGGESTIONS.length; i += perRow) rows.push(SUGGESTIONS.slice(i, i + perRow))

  useEffect(() => {
    if (SUGGESTIONS.length < 1 || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let turn = 0
    const timer = setInterval(() => {
      turn++
      setMoving({ at: (turn - 1) % SUGGESTIONS.length, turn })
    }, 2400)
    return () => clearInterval(timer)
  }, [])

  return (
    <DocSection id="torcida" n={n("torcida")} title={R.community.title} description={R.community.text}>
      <div ref={box} className={cn(cardClass, "overflow-hidden")}>
        {rows.map((row, r) => (
          <div key={r} className="relative px-3 pb-3" style={{ paddingTop: stagger ? 64 : 44 }}>
            <div className="absolute inset-x-0 bottom-0 h-5 bg-klein" style={STEP} />
            <ul className="relative flex justify-center">
              {row.map(({ id, items }, j) => {
                const p = person(id)
                return (
                  <li key={id} className="flex justify-center" style={{ width: slot }}>
                    <a href={`#${items[0].item.id}`} className={cn("group relative block", compact ? "h-[72px] w-12" : "h-[96px] w-16")} aria-label={p.name}>
                      <span
                        className={cn(
                          "absolute flex items-center gap-1 whitespace-nowrap bg-navy/80 px-1 py-px text-[12px] font-semibold text-paper transition-colors group-hover:bg-klein sm:px-1.5",
                          stagger && j % 2 ? "bottom-[calc(100%+32px)]" : "bottom-[calc(100%+12px)]",
                          // At two heights the names run wider than their place: the ends' lean inwards, off the edge.
                          stagger && row.length > 1 && j === 0 ? "left-0" : stagger && row.length > 1 && j === row.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2",
                        )}
                        style={{ maxWidth: (stagger ? 2 * slot : slot) - 8 }}
                      >
                        <PlatformIcon where={p.where} className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{p.name}</span>
                      </span>
                      <Torcedor3D
                        aparencia={p.login ? (look.fans?.[p.login] ?? null) : null}
                        login={p.login ?? p.name.toLowerCase()}
                        aguardando={Boolean(p.login) && !look.fans}
                        acoes={["festa"]}
                        momento={r * perRow + j === moving.at ? { tipo: "festa", vez: moving.turn } : null}
                        className="h-full w-full"
                      />
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {SUGGESTIONS.map(({ id, items }) => {
          const p = person(id)
          return (
            // An odd card out takes the whole last row (brand/interface.md: no orphan tile).
            <li key={id} className={cn(cardClass, "px-4 py-3 sm:[&:last-child:nth-child(odd)]:col-span-2")}>
              {p.login ? (
                <span className="inline-flex items-center gap-1.5 text-[15px] font-medium text-ink">
                  <PlatformIcon where={p.where} className="h-3.5 w-3.5 text-klein" />
                  <ViewerName login={p.login} className="hover:text-klein">
                    {p.name}
                  </ViewerName>
                </span>
              ) : (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1.5 text-[15px] font-medium text-ink hover:text-klein"
                >
                  <PlatformIcon where={p.where} className="h-3.5 w-3.5 text-klein" />
                  {p.name}
                  <ArrowUpRight aria-hidden className="h-3.5 w-3.5 text-muted group-hover:text-klein" />
                </a>
              )}
              {p.note && <span className="ml-1.5 text-[13px] text-muted">{p.note}</span>}
              {[
                { label: R.community.suggested, list: items.filter(({ credit }) => credit.as !== "report") },
                { label: R.community.reported, list: items.filter(({ credit }) => credit.as === "report") },
              ].map(
                ({ label, list }) =>
                  list.length > 0 && (
                    <div key={label}>
                      <p className="eyebrow mt-2 text-muted">{label}</p>
                      <ul className="mt-1 space-y-0.5">
                        {list.map(({ item, credit }) => (
                          <li key={item.id}>
                            <a href={`#${item.id}`} className="text-[14px] leading-[1.5] text-klein underline decoration-line underline-offset-4 hover:decoration-klein">
                              {credit.about ?? item.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ),
              )}
            </li>
          )
        })}
      </ul>
    </DocSection>
  )
}

/** What comes next, by how sure it is: what's being made now, what's decided, and ideas; or, with nothing queued, what will be. */
function Next({ look }: { look: Fans }) {
  return (
    <DocSection id="proximos-passos" n={n("proximos-passos")} title={R.next.title}>
      {UPCOMING.length === 0 && <EmptyState className="max-w-[38rem]">{R.next.empty}</EmptyState>}
      <div className="space-y-8">
        {STATUS_ORDER.map((status) => {
          const items = UPCOMING.filter((item) => item.status === status)
          if (!items.length) return null
          return (
            <div key={status}>
              <div className="flex items-center gap-2.5">
                <StatusDot status={status} />
                <h3 className="eyebrow text-klein">{STATUSES[status].title}</h3>
                <span className="text-[13px] text-muted">{STATUSES[status].text}</span>
              </div>
              <ul className={cn("mt-3 grid gap-3", status !== "agora" && items.length > 1 && "sm:grid-cols-2")}>
                {items.map((item) => (
                  <UpcomingCard key={item.id} item={item} look={look} />
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </DocSection>
  )
}

function StatusDot({ status }: { status: Status }) {
  if (status === "agora") {
    return (
      <span className="relative flex h-2.5 w-2.5" aria-hidden>
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-klein opacity-60 motion-reduce:hidden" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-klein" />
      </span>
    )
  }
  return <span aria-hidden className={cn("h-2.5 w-2.5 rounded-full", status === "proximo" ? "bg-line-strong" : "border border-dashed border-klein")} />
}

function UpcomingCard({ item, look }: { item: Upcoming; look: Fans }) {
  const now = item.status === "agora"
  return (
    <li
      id={item.id}
      className={cn(
        "cut relative scroll-mt-32 p-5",
        now && "bg-klein text-paper",
        item.status === "proximo" && "cut-edge border border-line bg-paper/70",
        item.status === "ideia" && "border border-dashed border-line-strong",
      )}
    >
      <FrontChip front={item.front} inverted={now} />
      <p className={cn("mt-2 font-medium tracking-[-0.01em]", now ? "text-[20px]" : "text-[16px] text-ink")}>{item.title}</p>
      <p className={cn("mt-1 text-[14px] leading-[1.55]", now ? "text-paper/80" : "text-muted")}>{item.text}</p>
      <Credits credits={item.credits} look={look} inverted={now} />
    </li>
  )
}

/** An upcoming item's front, as a square badge with its icon. */
function FrontChip({ front, inverted }: { front: Front; inverted?: boolean }) {
  const Icon = FRONT_ICONS[front]
  return (
    <Badge tone="soft" className={cn(inverted && "bg-paper/15 text-paper")}>
      <Icon aria-hidden className="h-3 w-3" />
      {FRONTS[front].title}
    </Badge>
  )
}

function PlatformIcon({ where, className }: { where: Person["where"]; className?: string }) {
  return where === "twitch" ? <TwitchIcon className={className} /> : <YouTubeIcon className={className} />
}

/** An entry's credits, one line each: whoever had the idea, then whoever suggested a part of it. */
function Credits({ credits, look, inverted }: { credits?: Credit[]; look: Fans; inverted?: boolean }) {
  if (!credits?.length) return null
  return (
    <div className="mt-3 space-y-1">
      {credits.map((credit) => (
        <CreditLine key={credit.by} credit={credit} look={look} inverted={inverted} />
      ))}
    </div>
  )
}

/** "Ideia de <fan> Woody_fdp" ("Avisado por" for a bug they told about), and what part was theirs when it's a part:
 * their fan on a sliver of the stand, a link to their channel or to where they said it. */
function CreditLine({ credit, look, inverted }: { credit: Credit; look: Fans; inverted?: boolean }) {
  const p = person(credit.by)
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px]", inverted ? "text-paper/85" : "text-muted")}>
      <Lightbulb aria-hidden className={cn("h-4 w-4", inverted ? "text-paper" : "text-klein")} />
      {credit.as === "report" ? R.shipped.reported : R.shipped.idea}
      {/* A viewer's name leads to their page on the site; a YouTube commenter's to their channel. */}
      <a
        href={p.login ? viewerPath(p.login) : p.url}
        {...(p.login ? {} : { target: "_blank", rel: "noreferrer" })}
        className={cn("inline-flex items-center gap-1.5 font-medium", inverted ? "text-paper hover:underline" : "text-ink hover:text-klein")}
      >
        <span aria-hidden className={cn("relative inline-block h-[30px] w-[24px] overflow-hidden", inverted ? "bg-paper/15" : "bg-klein/[0.08]")}>
          {/* Head and shoulders: at this size a whole bust would leave a face of a few pixels. */}
          <Torcedor3D
            aparencia={p.login ? (look.fans?.[p.login] ?? null) : null}
            login={p.login ?? p.name.toLowerCase()}
            aguardando={Boolean(p.login) && !look.fans}
            quadro="alto"
            className="absolute inset-x-0 bottom-1 top-0"
          />
          <span className="absolute inset-x-0 bottom-0 h-1 bg-klein" />
        </span>
        {p.name}
        <PlatformIcon where={p.where} className="h-3.5 w-3.5 opacity-70" />
      </a>
      {p.note && <span>({p.note})</span>}
      {credit.about && <span>· {credit.about}</span>}
      {credit.link && (
        <a href={credit.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 underline decoration-current/30 underline-offset-4 hover:decoration-current">
          {R.community.comment}
          <ArrowUpRight aria-hidden className="h-3 w-3" />
        </a>
      )}
    </div>
  )
}

/** How many of a front's latest releases show before it's opened. */
const RECENT = 4

/** What's out, a front at a time: what it is, its latest releases by date, and all of it once opened. */
function Fronts({ look, open, toggle }: { look: Fans; open: ReadonlySet<Front>; toggle: (front: Front) => void }) {
  return (
    <DocSection id="ja-saiu" n={n("ja-saiu")} title={R.shipped.title} description={R.shipped.summary.replace("{n}", `${ENTRIES.length}`).replace("{f}", `${FRONT_LIST.length}`)}>
      <div className="space-y-4">
        {FRONT_LIST.map(({ front, entries, releases }) => {
          const Icon = FRONT_ICONS[front]
          const aberta = open.has(front)
          const cover = releases.find(({ entry }) => entry.media?.length && !entry.retired)?.entry.media?.[0]
          return (
            <section key={front} aria-labelledby={`frente-${front}`} className={cn(cardClass, "p-5")}>
              <div className="flex flex-col gap-5 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <h3 id={`frente-${front}`} className="flex items-center gap-2 text-[19px] font-medium tracking-[-0.02em] text-ink">
                    <Icon aria-hidden className="h-4 w-4 shrink-0 text-klein" />
                    {FRONTS[front].title}
                  </h3>
                  <p className="mt-1 text-[15px] leading-[1.6] text-muted">{FRONTS[front].text}</p>
                  <ul className="mt-4 space-y-2">
                    {releases.slice(0, RECENT).map(({ key, entry, date, text }) => (
                      <li key={key} className="grid grid-cols-[3rem_1fr] gap-x-2 text-[14px] leading-[1.5]">
                        <time dateTime={date} className="tabular-nums text-muted">
                          {shortDate(date)}
                        </time>
                        <span className="text-muted">
                          <a href={`#${entry.id}`} className="font-medium text-ink underline decoration-line underline-offset-4 hover:text-klein hover:decoration-klein">
                            {entry.title}
                          </a>
                          {text && <> · {text}</>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
                {cover && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover.src} alt={cover.alt} loading="lazy" className="cut aspect-video w-full self-start object-cover sm:w-[44%]" />
                )}
              </div>
              <button
                type="button"
                aria-expanded={aberta}
                aria-controls={`frente-${front}-tudo`}
                onClick={() => toggle(front)}
                className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-medium text-klein hover:underline"
              >
                {aberta ? R.shipped.less : R.shipped.more.replace("{n}", `${entries.length}`)}
                <ChevronDown aria-hidden className={cn("h-4 w-4 transition-transform motion-reduce:transition-none", aberta && "rotate-180")} />
              </button>
              <ul id={`frente-${front}-tudo`} hidden={!aberta} className="mt-4 space-y-8 border-t border-line pt-6">
                {aberta && entries.map((entry) => <ShippedEntry key={entry.id} entry={entry} look={look} />)}
              </ul>
            </section>
          )
        })}
      </div>
    </DocSection>
  )
}

function ShippedEntry({ entry, look }: { entry: Shipped; look: Fans }) {
  const away = entry.href?.startsWith("/rlr")
  return (
    <li>
      <article id={entry.id} className="group relative isolate min-w-0 scroll-mt-32 py-1">
        {/* The highlight when it's linked to, behind the entry so the tilted pictures aren't clipped by the cut. */}
        <span aria-hidden className="cut absolute -inset-x-3 -inset-y-3 -z-10 transition-colors duration-700 group-target:bg-klein/[0.08]" />
        <p className="flex flex-wrap items-center gap-2 text-[13px] tabular-nums text-muted">
          <time dateTime={entry.date}>{shortDate(entry.date)}</time>
          {entry.retired && <Badge>{R.shipped.retired.replace("{d}", shortDate(entry.retired))}</Badge>}
        </p>
        <h4 className="mt-1 text-[17px] font-medium leading-snug tracking-[-0.02em] text-ink">{entry.title}</h4>
        <p className="mt-1 max-w-[38rem] text-[15px] leading-[1.6] text-muted">{entry.text}</p>
        {entry.news && (
          <ul className="mt-3 space-y-1">
            {entry.news.map((item) => (
              <li key={item.date + item.text} className="grid grid-cols-[3rem_1fr] gap-x-2 text-[14px] leading-[1.5]">
                <time dateTime={item.date} className="tabular-nums text-muted">
                  {shortDate(item.date)}
                </time>
                <span className="text-ink">{item.text}</span>
              </li>
            ))}
          </ul>
        )}
        <Credits credits={entry.credits} look={look} />

        {(entry.href || entry.video) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {entry.href &&
              (away ? (
                <a href={entry.href} className={LINK}>
                  {R.shipped.see}
                  <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
                </a>
              ) : (
                <Link href={entry.href} className={LINK}>
                  {R.shipped.see}
                  <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
                </Link>
              ))}
            {entry.video && (
              <a href={`https://www.youtube.com/watch?v=${entry.video}`} target="_blank" rel="noreferrer" className={LINK}>
                <Play aria-hidden className="h-3.5 w-3.5 fill-current" />
                {R.shipped.watch}
              </a>
            )}
          </div>
        )}

        {entry.media && entry.media.length > 0 && (
          // A pile's cards all step back by the overlap, so a row that wraps starts in line with the text, not over the rail.
          <div className={cn("mt-6 flex flex-wrap items-start", entry.media.length > 1 ? "pl-9" : "pl-1")}>
            {entry.media.map((media, index) => (
              <LifelinePhotoCard
                key={media.src}
                photo={media}
                rotate={tilt(entry.id, index)}
                width={media.portrait ? 136 : 208}
                className={cn("relative", entry.media!.length > 1 ? "-ml-8 max-w-[calc(100%+2rem)]" : "max-w-full", index > 0 && "mt-6")}
              />
            ))}
          </div>
        )}
      </article>
    </li>
  )
}

const LINK = buttonClass({ variant: "secondary", size: "sm" })
