"use client"

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { Lattice } from "@/components/site/ui"
import { retrospectiva as T } from "@/content/retrospectiva"
import { cn } from "@/lib/utils"

/** How long a slide stays before the next, unless paused. */
const DURACAO = 7000

export interface Slide {
  id: string
  /** What it shows; `ativa` is true while it's the one on screen (its own moments play then); `ir` turns to a slide. */
  render: (ativa: boolean, ir: (n: number) => void) => ReactNode
  /** The last one waits: nothing after it. */
  fica?: boolean
}

const reduzido = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const assinarMovimento = (fn: () => void) => {
  const m = matchMedia("(prefers-reduced-motion: reduce)")
  m.addEventListener("change", fn)
  return () => m.removeEventListener("change", fn)
}

/**
 * Stories in Wrapped's manner, on a 9:16 Klein card with the lattice: a bar per slide on top, the current one filling
 * while it plays, then the next. Tapping the left third goes back, anywhere else forward; the arrow keys too, and the
 * space bar pauses. With less motion asked for, nothing moves on its own: each slide waits for the reader.
 */
export function Story({ slides, inicio = 0 }: { slides: Slide[]; inicio?: number }) {
  const [atual, setAtual] = useState(inicio)
  const [pausado, setPausado] = useState(false)
  const menos = useSyncExternalStore(assinarMovimento, reduzido, () => false)
  const caixa = useRef<HTMLDivElement>(null)
  const total = slides.length
  const slide = slides[Math.min(atual, total - 1)]
  const toca = !pausado && !menos && !slide.fica

  const ir = useCallback((n: number) => setAtual(Math.max(0, Math.min(total - 1, n))), [total])
  const anterior = useCallback(() => ir(atual - 1), [ir, atual])
  const proxima = useCallback(() => ir(atual + 1), [ir, atual])

  useEffect(() => {
    const el = caixa.current
    if (!el) return
    const tecla = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) {
        if (e.key === " ") return
      }
      if (e.key === "ArrowRight") proxima()
      else if (e.key === "ArrowLeft") anterior()
      else if (e.key === " ") setPausado((p) => !p)
      else return
      e.preventDefault()
    }
    el.addEventListener("keydown", tecla)
    return () => el.removeEventListener("keydown", tecla)
  }, [anterior, proxima])

  // A tab in the background pauses, as a story does.
  useEffect(() => {
    const ver = () => document.hidden && setPausado(true)
    document.addEventListener("visibilitychange", ver)
    return () => document.removeEventListener("visibilitychange", ver)
  }, [])

  return (
    <div
      ref={caixa}
      tabIndex={-1}
      role="region"
      aria-roledescription="stories"
      aria-label={T.title}
      className="cut @container relative mx-auto aspect-[9/16] w-full max-w-[min(100%,calc((100svh-8rem)*9/16))] overflow-hidden bg-klein text-paper outline-none select-none"
    >
      <Lattice />
      {/* The bars. */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-1.5 px-4 pt-4">
        <ol className="flex flex-1 gap-1">
          {slides.map((s, i) => (
            <li key={s.id} className="h-1 flex-1 overflow-hidden bg-paper/30">
              <span
                className={cn("block h-full origin-left bg-paper", i < atual || (i === atual && (menos || slide.fica)) ? "scale-x-100" : i > atual && "scale-x-0")}
                style={
                  i === atual && !menos && !slide.fica
                    ? { animation: `retro-bar ${DURACAO}ms linear forwards`, animationPlayState: toca ? "running" : "paused" }
                    : undefined
                }
                onAnimationEnd={i === atual ? proxima : undefined}
                key={i === atual ? `${atual}` : undefined}
              />
            </li>
          ))}
        </ol>
        {!menos && !slide.fica && (
          <button
            type="button"
            onClick={() => setPausado((p) => !p)}
            aria-label={pausado ? T.player.play : T.player.pause}
            className="grid h-8 w-8 place-items-center text-paper/85 hover:text-paper"
          >
            {pausado ? <Play aria-hidden className="h-4 w-4" /> : <Pause aria-hidden className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* The slides: only the current one is in the page's reading order. */}
      {slides.map((s, i) => (
        <section
          key={s.id}
          aria-hidden={i !== atual}
          inert={i !== atual}
          aria-label={T.player.step.replace("{n}", String(i + 1)).replace("{total}", String(total))}
          className={cn(
            // Taps go through to back and forward underneath; a slide's own buttons take them (`pointer-events-auto`). The
            // content sits in the middle; a slide's `mt-auto` (its fan, its buttons) takes the room below instead.
            "pointer-events-none absolute inset-0 z-10 flex flex-col justify-center px-6 pt-14 pb-8 transition-[opacity,translate] duration-500 ease-(--ease) sm:px-8",
            i === atual ? "translate-x-0 opacity-100" : i < atual ? "-translate-x-6 opacity-0" : "translate-x-6 opacity-0",
          )}
        >
          {Math.abs(i - atual) <= 1 && s.render(i === atual, ir)}
        </section>
      ))}

      {/* Back and forward: the left third and the rest, under the slide's own buttons. */}
      <button type="button" onClick={anterior} disabled={atual === 0} aria-label={T.player.previous} className="group absolute inset-y-0 left-0 z-0 w-1/3 cursor-w-resize disabled:cursor-default">
        <ChevronLeft aria-hidden className="absolute top-1/2 left-1 h-6 w-6 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-100" />
      </button>
      <button type="button" onClick={proxima} disabled={atual === total - 1} aria-label={T.player.next} className="group absolute inset-y-0 right-0 z-0 w-2/3 cursor-e-resize disabled:cursor-default">
        <ChevronRight aria-hidden className="absolute top-1/2 right-1 h-6 w-6 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-100" />
      </button>
    </div>
  )
}
