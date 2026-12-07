import type { ReactNode } from "react"
import type { DocMeta } from "@/components/site/docs"
import type { Source } from "@/components/site/lore"

/**
 * A page of Terraria's guide (Luan, 2026-12-06: "um guia completamente aberto, com as páginas trabalhadas com as
 * curiosidades"): a stage of the trail (content/terraria.ts) or a page about the game. Everything shows; nothing waits
 * for his save. Every claim comes from a source opened (the official wiki, terraria.wiki.gg, for the game's numbers;
 * Re-Logic's own posts for its history), listed in `sources` and shown on the references page.
 */
export interface GuideSection {
  id: string
  title: string
  description?: ReactNode
  body: ReactNode
}

/** A thing to get, build or do, on a stage's summary: its icon by the English name (`en`, when the game has one). */
export interface SummaryItem {
  en?: string
  label: string
  /** What about it, in a few words. */
  note?: string
}

/** A branch of a stage's summary (what to prepare, the arena, how to summon…), in the order they're done. */
export interface SummaryGroup {
  title: string
  items: SummaryItem[]
}

export interface Guide {
  /** What the page is about, in a line, under the title. */
  lede: string
  /**
   * The stage at a glance, before its sections (Luan, 2026-12-07: "um diagrama por etapa, como se fosse um sumário
   * visual, um mapa mental"): its picture in the middle and, under it, everything it takes, branch by branch, in
   * order (`summary.tsx`). Three to five branches, two to six things each; every one of them is on the page below.
   */
  summary?: SummaryGroup[]
  meta?: DocMeta[]
  sections: GuideSection[]
  /** Every source the page was written from, each opened and found to say it. */
  sources: Source[]
}

/** A page of the guide at /conteudo/diversos/terraria/<slug>: a stage's (`stage`, its id) or the game's. */
export interface GuidePage {
  slug: string
  title: string
  stage?: string
  guide: () => Guide
}
