import type { ReactNode } from "react"
import { BossSprite, Icon, iconOf } from "@/components/site/terraria/arte"
import { TermoHover } from "@/components/site/terraria/termo"
import { terrariaPath } from "@/lib/terraria"
import { GLOSSARIO, termoDe, termoId } from "@/lib/terraria-glossario"
import { cn } from "@/lib/utils"

/** The guide's pieces, on top of the reference pages' (components/site/lore) and the docs' callout. */
export { Callout } from "@/components/site/docs/parts"
export { Beside, Facts, Figures, Milestones, Quote, Reading, SourceLine, Text, type Source } from "@/components/site/lore"
export { Classes } from "@/components/site/terraria/guia/classes"
export { Clip, Photo } from "@/components/site/terraria/cena"

/** What to do, in order: a numbered list, each step with its title and what it takes. */
export function Steps({ items, className }: { items: { title: ReactNode; children?: ReactNode }[]; className?: string }) {
  return (
    <ol className={cn("max-w-[38rem] divide-y divide-line border-y border-line", className)}>
      {items.map((item, index) => (
        <li key={index} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 py-4">
          <span aria-hidden className="text-[15px] font-semibold tabular-nums text-klein">
            {index + 1}
          </span>
          <div className="space-y-1">
            <p className="text-[15px] font-medium text-ink">{item.title}</p>
            {item.children && <div className="space-y-2 text-[15px] leading-[1.7] text-ink">{item.children}</div>}
          </div>
        </li>
      ))}
    </ol>
  )
}

/**
 * A boss's sheet: the boss as the game draws it (its frames play under the pointer), its name in the game's Portuguese
 * with the English under it, then its numbers (Classic's) and how it's met, as a ruled list.
 */
export function Boss({ name, en, rows, className }: { name: string; en: string; rows: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <div className={cn("cut group max-w-[38rem] bg-klein/[0.06] p-5", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <p className="text-xl font-semibold tracking-[-0.02em] text-ink">{name}</p>
          <p lang="en" className="text-[13px] text-muted">
            {en}
          </p>
        </div>
        <BossSprite en={en} />
      </div>
      <dl className="mt-4 divide-y divide-line border-y border-line">
        {rows.map((row) => (
          <div key={row.label} className="grid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <dt className="eyebrow pt-0.5 text-muted">{row.label}</dt>
            <dd className="text-[15px] leading-[1.6] text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** A glossary term's link and card around what names it, when the glossary has it. */
export function Hover({ en, children, className }: { en: string; children: ReactNode; className?: string }) {
  if (!termoDe(en)) return <span className={className}>{children}</span>
  return (
    <TermoHover en={en} href={`${terrariaPath(GLOSSARIO)}#${termoId(en)}`} base={terrariaPath()} className={className}>
      {children}
    </TermoHover>
  )
}

/**
 * An item, NPC or place named in the game's Portuguese, with its icon from the game before it (when the game has one)
 * and the English the wiki uses after it, quieter. The line it's on opens up to hold the icon (`terraria-icone`,
 * app/globals.css). Resting on it opens its card, a click its glossary entry (components/site/terraria/termo.tsx).
 */
export function Name({ children, en }: { children: ReactNode; en: string }) {
  return (
    <>
      <Hover en={en} className="font-medium">
        {iconOf(en) && (
          <span className="terraria-icone mr-1.5">
            <Icon en={en} />
          </span>
        )}
        {children}
      </Hover>{" "}
      <span lang="en" className="text-muted">
        ({en})
      </span>
    </>
  )
}

/**
 * An idea or a place the text names in its own words (a "altar do mal do mundo", the "hardmode"): no icon and no
 * English, only the card, at its first mention on a page.
 */
export function Termo({ children, en }: { children: ReactNode; en: string }) {
  return <Hover en={en}>{children}</Hover>
}
