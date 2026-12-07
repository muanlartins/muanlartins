import { DocPage, DocSection } from "@/components/site/docs"
import { GlossarioBusca } from "@/components/site/terraria/glossario-busca"
import { GlossarioLetra } from "@/components/site/terraria/glossario-letra"
import { CREDITS } from "@/content/terraria"
import { terrariaPath } from "@/lib/terraria"
import { letraDe, todosOsTermos } from "@/lib/terraria-glossario"

export const TERRARIA_GLOSSARIO_INTRO = {
  title: "Glossário",
  description: "Tudo que o guia de Terraria cita, do jeito que o jogo descreve, com como conseguir e onde aparece na trilha.",
}

const T = {
  how: "Como ler",
  method:
    "Cada nome do guia está aqui, em ordem alfabética. O texto “No jogo” é o que o próprio Terraria mostra (a dica do item, o bestiário, a descrição do efeito). Receitas, drops e lojas vêm das tabelas da wiki oficial, no Clássico. Onde o jogo não diz nada, como um lugar ou uma ideia, quem explica é o guia. Pra tudo além disso, cada um tem o link da wiki.",
}

/**
 * Every name Terraria's guide marks, one page (Luan, 2026-12-07: "abrir páginas específicas" without the site turning
 * into the wiki): by letter, each name a row that opens into its card, the one that floats over it in the guide
 * (termo-card.tsx). The rows are drawn in the browser from the cards' data (glossario-letra.tsx): with every card in
 * the page's own HTML it weighed 6 MB. A name's link in the guide lands on its row, opened. A search on top filters.
 */
export function TerrariaGlossarioPage() {
  const base = terrariaPath()
  const termos = todosOsTermos()
  const letters = [...new Set(termos.map((termo) => letraDe(termo.pt)))]
  const idOf = (letter: string) => `letra-${letter === "#" ? "outros" : letter.toLowerCase()}`
  return (
    <DocPage
      trail={[{ label: "Terraria", href: base }]}
      here={TERRARIA_GLOSSARIO_INTRO.title}
      title={TERRARIA_GLOSSARIO_INTRO.title}
      description={TERRARIA_GLOSSARIO_INTRO.description}
      meta={[{ label: "Nomes", value: termos.length.toLocaleString("pt-BR") }]}
      toc={[{ id: "como", title: T.how }, ...letters.map((letter) => ({ id: idOf(letter), title: letter }))]}
    >
      <DocSection id="como" n={1} title={T.how}>
        <p className="max-w-[38rem] text-[15px] leading-[1.7] text-ink">{T.method}</p>
        <GlossarioBusca className="mt-6 max-w-[38rem]" />
      </DocSection>
      {letters.map((letter, index) => (
        <DocSection key={letter} id={idOf(letter)} n={index + 2} title={letter} className="glossario-letra">
          <GlossarioLetra letra={letter} base={base} />
        </DocSection>
      ))}
      <p className="mt-16 max-w-[38rem] text-[12px] leading-[1.6] text-muted">{CREDITS}</p>
    </DocPage>
  )
}
