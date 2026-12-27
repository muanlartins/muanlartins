import { DocPage, DocSection } from "@/components/site/docs"
import { SourceLine, type Source } from "@/components/site/lore"
import { GUIDE_PAGES } from "@/components/site/terraria/guia"
import { CREDITS } from "@/content/terraria"
import { terrariaPath } from "@/lib/terraria"

/** Its address under Terraria's page; no stage or guide page can take it. */
export const REFERENCES = "referencias"

export const TERRARIA_REFERENCES_INTRO = {
  title: "Referências",
  description: "De onde saiu cada página do guia de Terraria.",
}

const T = {
  how: "Como a gente montou",
  method:
    "Os números do jogo (vida, dano, chances de drop, receitas) vêm da wiki oficial do Terraria, a terraria.wiki.gg, na versão 1.4.6. A história vem de quem fez: os posts e entrevistas da Re-Logic. Uma fonte só entra aqui depois de aberta e de dizer o que a página diz.",
  pages: "Por página",
}

/** Every source of the guide, by page, each listed once per page as the page lists it. */
export function TerrariaReferencesPage() {
  const pages = GUIDE_PAGES.map((page) => ({ page, sources: dedupe(page.guide().sources) }))
  return (
    <DocPage
      trail={[{ label: "Terraria", href: terrariaPath() }]}
      here={TERRARIA_REFERENCES_INTRO.title}
      title={TERRARIA_REFERENCES_INTRO.title}
      description={TERRARIA_REFERENCES_INTRO.description}
      toc={[{ id: "como", title: T.how }, ...pages.map(({ page }) => ({ id: page.slug, title: page.title }))]}
    >
      <DocSection id="como" n={1} title={T.how}>
        <p className="max-w-[38rem] text-[15px] leading-[1.7] text-ink">{T.method}</p>
      </DocSection>
      {pages.map(({ page, sources }, index) => (
        <DocSection key={page.slug} id={page.slug} n={index + 2} title={page.title}>
          <ul className="max-w-[38rem] space-y-1">
            {sources.map((source) => (
              <li key={source.label}>
                <SourceLine source={source} />
              </li>
            ))}
          </ul>
        </DocSection>
      ))}
      <p className="mt-16 max-w-[38rem] text-[12px] leading-[1.6] text-muted">{CREDITS}</p>
    </DocPage>
  )
}

function dedupe(sources: Source[]) {
  return sources.filter((source, index) => sources.findIndex((each) => each.label === source.label) === index)
}
