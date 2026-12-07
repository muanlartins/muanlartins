import { ArrowLeft, ArrowRight } from "lucide-react"
import Link from "next/link"
import { DocPage, DocSection } from "@/components/site/docs"
import { SourceLine } from "@/components/site/lore"
import { GUIDE_PAGES } from "@/components/site/terraria/guia"
import type { GuidePage, GuideSection } from "@/components/site/terraria/guia/guide"
import { StageSummary } from "@/components/site/terraria/guia/summary"
import { CREDITS, STAGES } from "@/content/terraria"
import { save, terrariaPath } from "@/lib/terraria"
import { UI } from "@/lib/site"

const T = {
  guide: "Guia",
  stage: "Etapa",
  of: (n: number) => `${n} de ${STAGES.length}`,
  steps: "Na minha run",
  summary: "Resumo da etapa",
  sources: "Fontes desta página",
  around: "Outras páginas do guia",
}

export const guidePath = (page: GuidePage) => terrariaPath(page.slug)

/**
 * A page of Terraria's guide (components/site/terraria/guia): numbered sections like the docs', its stage's place on
 * the trail and how far the run is in it, then its sources and the pages before and after it.
 */
export function GuidePageView({ page }: { page: GuidePage }) {
  const { lede, meta = [], summary, sections: own, sources } = page.guide()
  const index = GUIDE_PAGES.findIndex((each) => each.slug === page.slug)
  const [previous, next] = [GUIDE_PAGES[index - 1], GUIDE_PAGES[index + 1]]
  const stage = STAGES.findIndex((each) => each.id === page.stage)
  const run = stage >= 0 ? STAGES[stage].steps.filter((step) => save.done[step.key]).length : 0
  const facts = stage >= 0 ? [{ label: T.stage, value: T.of(stage + 1) }, { label: T.steps, value: `${run}/${STAGES[stage].steps.length} passos` }, ...meta] : meta
  // A stage's summary opens its page, as its first section.
  const sections: GuideSection[] = summary && stage >= 0 ? [{ id: "resumo", title: T.summary, body: <StageSummary stage={STAGES[stage]} number={stage + 1} groups={summary} /> }, ...own] : own
  const all = [...sections, { id: "fontes", title: T.sources }]

  return (
    <DocPage trail={[{ label: "Terraria", href: terrariaPath() }]} here={T.guide} title={page.title} description={lede} meta={facts} toc={all.map(({ id, title }) => ({ id, title }))}>
      {sections.map((section, n) => (
        <DocSection key={section.id} id={section.id} n={n + 1} title={section.title} description={section.description} className="terraria-guia">
          {section.body}
        </DocSection>
      ))}
      <DocSection id="fontes" n={sections.length + 1} title={T.sources}>
        <ul className="max-w-[38rem] space-y-1">
          {sources.map((source) => (
            <li key={source.label}>
              <SourceLine source={source} />
            </li>
          ))}
        </ul>
      </DocSection>

      <nav aria-label={T.around} className="mt-24 grid grid-cols-2 gap-6 border-t border-line pt-3">
        {previous ? <Neighbour page={previous} label={UI.previous} /> : <span />}
        {next && <Neighbour page={next} label={UI.next} forward />}
      </nav>
      <p className="mt-16 max-w-[38rem] text-[12px] leading-[1.6] text-muted">{CREDITS}</p>
    </DocPage>
  )
}

function Neighbour({ page, label, forward = false }: { page: GuidePage; label: string; forward?: boolean }) {
  const Arrow = forward ? ArrowRight : ArrowLeft
  return (
    <Link href={guidePath(page)} className={`group block py-3 ${forward ? "text-right" : ""}`}>
      <span className={`eyebrow flex items-center gap-1.5 text-muted ${forward ? "justify-end" : ""}`}>
        {!forward && <Arrow aria-hidden className="h-3.5 w-3.5" />}
        {label}
        {forward && <Arrow aria-hidden className="h-3.5 w-3.5" />}
      </span>
      <span className="mt-1 block text-[15px] font-medium text-ink transition-colors group-hover:text-klein">{page.title}</span>
    </Link>
  )
}
