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

export interface Guide {
  /** What the page is about, in a line, under the title. */
  lede: string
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
