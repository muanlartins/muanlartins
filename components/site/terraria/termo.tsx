"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"

const CARD_WIDTH = 340

export type Loaded = typeof import("@/components/site/terraria/termo-card") & typeof import("@/lib/terraria-glossario")
let loading: Promise<Loaded> | undefined
/** The card and the glossary's data, fetched once, on the first name the pointer rests on. */
export const loadGlossario = () =>
  (loading ??= Promise.all([import("@/components/site/terraria/termo-card"), import("@/lib/terraria-glossario")]).then(([card, data]) => ({ ...card, ...data })))

/**
 * A name of Terraria's guide that opens its card (Luan, 2026-12-07: "passar um hover em alguns itens e conseguir
 * informações sobre eles, ou abrir páginas específicas"): with a mouse, resting on it opens the card after 350 ms
 * (brand/interface.md, "Popover"), as focus does; a click or a tap opens its entry in the glossary's page. The dotted
 * line under it says it opens.
 */
export function TermoHover({ en, href, base, children, className }: { en: string; href: string; base: string; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false)
  const [mod, setMod] = useState<Loaded>()
  const [place, setPlace] = useState<{ left: number; top?: number; bottom?: number }>({ left: 0 })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const anchor = useRef<HTMLAnchorElement>(null)

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const escape = (e: KeyboardEvent) => e.key === "Escape" && close()
    addEventListener("scroll", close, { passive: true, once: true })
    addEventListener("keydown", escape)
    return () => {
      removeEventListener("scroll", close)
      removeEventListener("keydown", escape)
    }
  }, [open])

  const show = (now = false) => {
    clearTimeout(timer.current)
    loadGlossario().then(setMod)
    timer.current = setTimeout(
      () => {
        const box = anchor.current?.getBoundingClientRect()
        if (!box) return
        const width = Math.min(CARD_WIDTH, innerWidth - 16)
        const left = Math.max(8, Math.min(box.left, innerWidth - width - 8))
        // Room under the name for the card, or it opens above.
        setPlace(innerHeight - box.bottom > 420 || box.top < 420 ? { left, top: box.bottom } : { left, bottom: innerHeight - box.top })
        setOpen(true)
      },
      now ? 0 : 350,
    )
  }
  const hide = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(false), 180)
  }
  const termo = open ? mod?.termoDe(en) : undefined

  return (
    <>
      <Link
        ref={anchor}
        href={href}
        className={cn("underline decoration-klein/45 decoration-dotted decoration-[1.5px] underline-offset-[3px] transition-colors hover:text-klein hover:decoration-klein", className)}
        onPointerEnter={(e) => e.pointerType === "mouse" && show()}
        onPointerLeave={(e) => e.pointerType === "mouse" && hide()}
        onFocus={() => show(true)}
        onBlur={hide}
      >
        {children}
      </Link>
      {termo &&
        mod &&
        createPortal(
          <div
            role="dialog"
            aria-label={termo.pt}
            className={cn("fixed z-50 drop-shadow-float", place.top !== undefined ? "pt-2" : "pb-2")}
            style={{ left: place.left, top: place.top, bottom: place.bottom, width: Math.min(CARD_WIDTH, innerWidth - 16) }}
            onPointerEnter={() => clearTimeout(timer.current)}
            onPointerLeave={hide}
          >
            <mod.TermoCard termo={termo} base={base} className="cut max-h-[70vh] overflow-y-auto bg-paper p-4" />
          </div>,
          document.body,
        )}
    </>
  )
}
