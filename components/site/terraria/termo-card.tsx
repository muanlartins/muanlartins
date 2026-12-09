import { ExternalLink } from "lucide-react"
import { Icon, iconOf } from "@/components/site/terraria/arte"
import { estacaoDe, nomeDe, PAGINAS, tipoDe, type Receita, type Termo } from "@/lib/terraria-glossario"
import { cn } from "@/lib/utils"

/**
 * A name of Terraria's guide in a card: its picture, its name in Portuguese and English, what the game says of it,
 * the guide's note, how it's had (its recipes, who drops it, who sells it, chests) and the guide's pages that name it,
 * with the wiki a link away for the rest. The same card floats over a name in the guide (termo.tsx, loaded on the
 * first one) and stands in the glossary's page. No hooks: it renders on either side.
 */

const T = {
  game: "No jogo",
  get: "Como conseguir",
  made: "Fabricado",
  at: "em",
  drops: "Cai de",
  more: (n: number) => `e mais ${n}`,
  sells: "Vende",
  chests: "Encontrado em baús.",
  trail: "Na trilha",
  wiki: "Na wiki",
  // The script's "17 corpo a corpo": the number, then its class.
  damage: (v: string) => v.replace(/^(\d+)\s*(.*)$/, (_, n: string, kind: string) => `${n} de dano${kind ? ` ${kind}` : ""}`),
  defense: (v: string) => `${v} de defesa`,
}

const WIKI = "https://terraria.wiki.gg/wiki/"

/** A name a card shows, with its little picture when the game has one. */
function Thing({ en, n }: { en: string; n?: number }) {
  // A group ("Any Iron Bar") by its first member's picture, as scripts/terraria_arte.py draws it.
  const first = iconOf(en.split("|")[0]) ? en.split("|")[0] : en.split("|")[0].replace(/^Any /, "")
  const icon = iconOf(first)
  return (
    <span className="whitespace-nowrap">
      {n !== undefined && n > 1 && <span className="tabular-nums">{n} </span>}
      {icon && (
        <span className="mr-1 inline-grid h-5 w-5 place-items-center align-[-5px]">
          <Icon en={first} className="max-h-5 w-auto" />
        </span>
      )}
      <span className="whitespace-normal">{nomeDe(en)}</span>
    </span>
  )
}

/** What it is and its numbers, in a line: "Item · 17 de dano corpo a corpo". */
export const statsOf = (termo: Termo) => [tipoDe(termo), termo.dano && T.damage(termo.dano), termo.defesa && T.defense(termo.defesa)].filter(Boolean).join(" · ")

function Recipe({ recipe }: { recipe: Receita }) {
  return (
    <li>
      {recipe.itens.map(([en, n], index) => (
        <span key={en}>
          {index > 0 && <span className="text-muted"> + </span>}
          <Thing en={en} n={n} />
        </span>
      ))}
      {recipe.n !== undefined && <span className="text-muted"> (faz {recipe.n})</span>}
      <span className="text-muted">
        {" "}
        {recipe.estacao === "By Hand" ? "· à mão" : <>· {T.at} {recipe.estacao.split(" and ").map(estacaoDe).join(" + ")}</>}
      </span>
    </li>
  )
}

/** `bare` leaves its head out, for where the name is already over it (the glossary's rows). */
export function TermoCard({ termo, base, className, bare }: { termo: Termo; base: string; className?: string; bare?: boolean }) {
  const icon = iconOf(termo.en)
  const stats = statsOf(termo)
  const how = termo.receitas || termo.solta || termo.vende || termo.baus
  return (
    <div className={cn("space-y-3 text-left text-[14px] leading-[1.55] text-ink", className)}>
      {!bare && (
      <div className="flex items-start gap-3">
        {icon && (
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center bg-klein/[0.06]">
            <Icon en={termo.en} scale={Math.max(icon.w, icon.h) <= 22 ? 2 : 1} className="max-h-11 w-auto" />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-[16px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">{termo.pt}</p>
          <p className="text-[12px] text-muted">
            <span lang="en">{termo.en}</span> · {stats}
          </p>
        </div>
      </div>
      )}

      {termo.texto && (
        <div className="border-l-2 border-klein/30 pl-3">
          <p className="eyebrow text-muted">{T.game}</p>
          <p className="whitespace-pre-line">{termo.texto}</p>
        </div>
      )}
      {termo.nota && <p>{termo.nota}</p>}

      {how && (
        <div className="space-y-1.5">
          <p className="eyebrow text-muted">{T.get}</p>
          {termo.receitas && (
            <ul className="space-y-1">
              {termo.receitas.map((recipe, index) => (
                <Recipe key={index} recipe={recipe} />
              ))}
            </ul>
          )}
          {termo.solta && (
            <p>
              <span className="text-muted">{T.drops} </span>
              {termo.solta.map(([en, chance], index) => (
                <span key={en}>
                  {index > 0 && ", "}
                  <Thing en={en} /> <span className="tabular-nums text-muted">({chance})</span>
                </span>
              ))}
              {termo.maisFontes && <span className="text-muted"> {T.more(termo.maisFontes)}</span>}
            </p>
          )}
          {termo.vende && (
            <p>
              <span className="text-muted">{T.sells}: </span>
              {termo.vende.map((en, index) => (
                <span key={en}>
                  {index > 0 && ", "}
                  <Thing en={en} />
                </span>
              ))}
            </p>
          )}
          {termo.baus && !termo.solta && <p>{T.chests}</p>}
        </div>
      )}

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-line pt-2 text-[13px]">
        {termo.paginas.length > 0 && (
          <p className="min-w-0">
            <span className="text-muted">{T.trail}: </span>
            {termo.paginas
              .filter((slug) => PAGINAS[slug])
              .map((slug, index) => (
                <span key={slug}>
                  {index > 0 && " · "}
                  <a href={`${base}/${slug}`} className="text-klein hover:underline">
                    {PAGINAS[slug]}
                  </a>
                </span>
              ))}
          </p>
        )}
        <a href={WIKI + encodeURIComponent(termo.en.replace(/ /g, "_"))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-muted transition-colors hover:text-klein">
          {T.wiki}
          <ExternalLink aria-hidden className="h-3 w-3" />
        </a>
      </div>
    </div>
  )
}
