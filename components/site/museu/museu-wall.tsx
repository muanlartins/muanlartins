"use client"

import { ArrowUpRight, Play } from "lucide-react"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { Name } from "@/components/site/minigames/shared"
import { Dialog } from "@/components/site/ui"
import type { Obra } from "@/content/museu"
import { cn } from "@/lib/utils"

export type Hung = Obra & { href?: string }

export const dayMonth = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`

/**
 * The wall: a navy island (brand/interface.md, "dark islands"), each work under its own light, hung on one line.
 * The frames are gold (`ouro`, a reward on a dark ground), their four sides lit from above so the corners meet at
 * 45°, like a real frame's miters and the identity's cut.
 */
export function MuseuWall({ obras }: { obras: Hung[] }) {
  const [open, setOpen] = useState<Hung>()
  return (
    <>
      <section aria-label="Obras" className="cut relative -mx-6 overflow-hidden bg-navy px-6 pb-16 pt-14 sm:px-10">
        {/* the floor, under the wall's baseboard */}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-10 border-t border-klein-claro/25 bg-[color-mix(in_oklab,var(--color-navy)_70%,var(--color-klein))]" />
        <ul className="relative flex flex-wrap items-center justify-center gap-x-10 gap-y-14">
          {obras.map((obra) => (
            <li key={obra.id} id={obra.id} className="w-full scroll-mt-28 sm:w-[calc(50%-1.25rem)]">
              <Painting obra={obra} paused={open !== undefined} onOpen={() => setOpen(obra)} />
            </li>
          ))}
        </ul>
      </section>

      <Dialog open={open !== undefined} onClose={() => setOpen(undefined)} title={open?.title ?? ""} width={56} flush>
        {open && <Moment obra={open} />}
      </Dialog>
    </>
  )
}

/** The frame's four sides, lit from above: the top catches the light, the bottom sits in shadow. */
const FRAME: CSSProperties = {
  borderTopColor: "color-mix(in oklab, var(--color-ouro) 72%, var(--color-paper))",
  borderLeftColor: "var(--color-ouro)",
  borderRightColor: "color-mix(in oklab, var(--color-ouro) 74%, var(--color-navy))",
  borderBottomColor: "color-mix(in oklab, var(--color-ouro) 52%, var(--color-navy))",
}

function Painting({ obra, paused, onOpen }: { obra: Hung; paused: boolean; onOpen: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [seen, setSeen] = useState(false)
  const [hover, setHover] = useState(false)
  const [still, setStill] = useState(false)
  const [playing, setPlaying] = useState(false)

  // It plays only while on screen, and under reduced motion only while pointed at or focused (a roadmap clip's way).
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)")
    const follow = () => setStill(query.matches)
    follow()
    query.addEventListener("change", follow)
    const element = video.current
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.35 })
    if (element) watch.observe(element)
    return () => {
      query.removeEventListener("change", follow)
      watch.disconnect()
    }
  }, [])
  useEffect(() => {
    const element = video.current
    if (!element) return
    const play = seen && !paused && (!still || hover)
    if (play) element.play().catch(() => {}) // refused (a browser saving data): the poster stays
    else element.pause()
  }, [seen, paused, still, hover])

  return (
    <figure className="relative">
      {/* its light: a beam from the ceiling and the wall lit round the frame */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-14 left-1/2 h-[calc(50%+3.5rem)] w-[130%] -translate-x-1/2"
        style={{
          clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)",
          background: "linear-gradient(to bottom, color-mix(in oklab, var(--color-klein-claro) 22%, transparent), transparent)",
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-x-8 -top-8 bottom-16"
        style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--color-klein) 55%, transparent), transparent)" }}
      />
      <button
        type="button"
        onClick={onOpen}
        onPointerEnter={(event) => event.pointerType === "mouse" && setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        aria-label={`Ver o momento: ${obra.title}, de ${obra.artist}`}
        className="group relative mx-auto block w-full max-w-[26rem] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-paper"
      >
        <span className="block border-[14px] p-0 shadow-[0_22px_36px_-12px_var(--color-navy)] sm:border-[16px]" style={FRAME}>
          {/* the fillet inside the frame, then the mat */}
          <span className="block border border-[color-mix(in_oklab,var(--color-ouro)_45%,var(--color-navy))] bg-paper p-2.5 sm:p-3">
            <span className="relative block overflow-hidden bg-navy shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-navy)_30%,transparent)]" style={{ aspectRatio: `${obra.width} / ${obra.height}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/museu/${obra.id}.webp`} alt="" width={obra.width} height={obra.height} className="absolute inset-0 h-full w-full object-cover" />
              <video
                ref={video}
                src={`/museu/${obra.id}-quadro.mp4`}
                muted
                loop
                playsInline
                preload="none"
                aria-hidden
                onPlaying={() => setPlaying(true)}
                className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-300", playing ? "opacity-100" : "opacity-0")}
              />
              {still && !hover && (
                <span aria-hidden className="cut-sm absolute bottom-2 right-2 grid h-8 w-8 place-items-center bg-navy/70 text-paper">
                  <Play className="h-4 w-4" />
                </span>
              )}
            </span>
          </span>
        </span>
      </button>
      <figcaption className="cut-sm relative mx-auto mt-7 w-fit max-w-[19rem] bg-paper px-4 py-3 text-center">
        <h2 className="text-xl font-medium tracking-[-0.02em] text-klein">{obra.title}</h2>
        <p className="mt-1 text-[15px] text-ink">
          <Artist obra={obra} /> · {dayMonth(obra.live)}
        </p>
        <p className="text-[13px] text-muted">{obra.technique}</p>
        {/* the frame is the button for the keyboard; this one is for whoever looks for words to click */}
        <button type="button" tabIndex={-1} onClick={onOpen} className="mt-2 text-[13px] font-medium text-klein underline decoration-line-strong underline-offset-4 hover:decoration-klein">
          Ver o momento
        </button>
      </figcaption>
    </figure>
  )
}

/** Who made it: a link to their page when the work names their login. */
function Artist({ obra }: { obra: Hung }) {
  const login = obra.autores?.[0]
  return login ? <Name login={login}>{obra.artist}</Name> : <>{obra.artist}</>
}

/** The moment as it happened, with the live's sound: opened by a click, so it may play at once. */
export function Moment({ obra }: { obra: Hung }) {
  return (
    <div className="flex min-h-0 flex-col overflow-y-auto">
      <video src={`/museu/${obra.id}-momento.mp4`} poster={`/museu/${obra.id}.webp`} controls autoPlay playsInline className="aspect-video w-full bg-navy" />
      <div className="space-y-3 px-5 py-4">
        <p className="text-[15px] text-ink">
          <span className="font-medium">
            <Artist obra={obra} />
          </span>{" "}
          · {obra.technique} · live de {dayMonth(obra.live)}
        </p>
        <blockquote className="max-w-[38rem] border-l-2 border-klein pl-3 text-[15px] leading-[1.6] text-ink">
          “{obra.quote}”
          <span className="mt-1 block text-[13px] text-muted">Eu, na live</span>
        </blockquote>
        {obra.href && (
          <a href={obra.href} className="inline-flex items-center gap-1 text-[13px] font-medium text-klein underline decoration-line-strong underline-offset-4 hover:decoration-klein">
            Ver na live
            <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </div>
  )
}
