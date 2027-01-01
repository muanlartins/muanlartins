"use client"

import { ArrowRight } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { Badge, Button } from "@/components/site/ui"
import { rowClass, ShowcaseList } from "@/components/site/viewer/showcase"
import { dateBR, number } from "@/components/site/viewer/viewer-card"
import { channel } from "@/content/channel"
import { MUSEU } from "@/content/museu"
import { acerto, ancora, desempenho, MEDIDAS, nomeDaDisputa, passagens, tabular, tamanho, type Medida } from "@/lib/campeonatos"
import { channelPath } from "@/lib/channel"
import type { Disputa } from "@/lib/disputas"
import { HTML_LANG, LOCALE, localize } from "@/lib/site"
import { cn } from "@/lib/utils"

const M = localize(channel).viewer.matches
/** How many tournaments show before "Ver todos". */
const FIRST = 5

/** "2,2" a game; the score, in hundreds, whole. */
const average = (n: number, m: Medida) => n.toLocaleString(HTML_LANG[LOCALE], { maximumFractionDigits: m === "pontos" ? 0 : 1, minimumFractionDigits: m === "pontos" ? 0 : 1 })

/**
 * Someone's numbers in the viewers' matches: the total, per game, the rest of the crowd's per game in the same team
 * sizes and their best game, for all of them or one size; then each draw they played, with their place and numbers,
 * leading to its page in the Museu with their games open.
 */
export function TorcidaNumbers({ disputas, login }: { disputas: Disputa[]; login: string }) {
  const [size, setSize] = useState<string>()
  const [open, setOpen] = useState(false)
  const tabuladas = useMemo(() => tabular(disputas), [disputas])
  const runs = useMemo(() => passagens(tabuladas, login), [tabuladas, login])
  const d = useMemo(() => desempenho(tabuladas, login, size), [tabuladas, login, size])
  const sizes = [...new Set(runs.map((r) => tamanho(r.disputa)))].sort()
  const address = (disputa: Disputa) => `${channelPath("museu")}#${ancora(disputa)}/${login}`
  const accuracy = acerto(d.total)
  const th = "px-2 py-2 text-right font-medium last:pr-4"
  const td = "px-2 py-2 text-right last:pr-4"
  return (
    <>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h4 className="text-[13px] font-medium tracking-[0.06em] text-muted uppercase">{M.numbers}</h4>
          {sizes.length > 1 && (
            <div role="group" aria-label={M.sizes} className="flex flex-wrap gap-1.5">
              {[undefined, ...sizes].map((s) => (
                <button
                  key={s ?? "todos"}
                  type="button"
                  aria-pressed={size === s}
                  onClick={() => setSize(s)}
                  className={cn("cut-sm cut-edge relative border px-2.5 py-1 text-[13px] transition-colors", size === s ? "border-klein bg-klein text-paper" : "border-line-strong text-ink hover:border-klein")}
                >
                  {s ?? M.everySize}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="overflow-x-auto border border-line bg-paper/60">
          <table className="w-full text-[14px] tabular-nums">
            <thead>
              <tr className="border-b border-line text-[13px] text-muted">
                <td />
                <th scope="col" className={th}>{M.total}</th>
                <th scope="col" className={th}>{M.perGame}</th>
                <th scope="col" className={th}><abbr title={M.crowdTitle} className="no-underline">{M.crowd}</abbr></th>
                <th scope="col" className={th}><abbr title={M.recordTitle} className="no-underline">{M.record}</abbr></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {MEDIDAS.map((m) => {
                const best = d.recorde[m]
                return (
                  <tr key={m}>
                    <th scope="row" className="py-2 pr-2 pl-4 text-left font-normal text-ink">{M.measures[m]}</th>
                    <td className={td}>{number(d.total[m])}</td>
                    <td className={cn(td, "font-medium text-klein")}>{d.contados ? average(d.porJogo[m], m) : "–"}</td>
                    <td className={cn(td, "text-muted")}>{d.torcida ? average(d.torcida[m], m) : "–"}</td>
                    <td className={td}>
                      {best ? (
                        <Link href={address(best.atuacao.disputa)} title={`${nomeDaDisputa(best.atuacao.disputa)}, ${dateBR(best.atuacao.disputa.dia)}`} className="underline decoration-line-strong underline-offset-4 hover:text-klein">
                          {number(best.valor)}
                        </Link>
                      ) : (
                        "–"
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[13px] text-muted">
          {accuracy !== null && `${M.accuracy.replace("{p}", String(accuracy))}. `}
          {`${M.crowd}: ${M.crowdTitle[0].toLowerCase()}${M.crowdTitle.slice(1)}.`}
        </p>
      </div>
      <div className="space-y-2">
        <h4 className="text-[13px] font-medium tracking-[0.06em] text-muted uppercase">{M.tournaments}</h4>
        <ShowcaseList>
          {runs.slice(0, open ? undefined : FIRST).map(({ disputa, linha, lugar }) => (
            <li key={disputa.id}>
              <Link href={address(disputa)} className={cn(rowClass, "group transition-colors hover:bg-paper")}>
                <span className="min-w-0 flex-1 basis-52">
                  <span className="block truncate font-medium text-klein">{nomeDaDisputa(disputa)}</span>
                  <span className="block text-[13px] text-muted tabular-nums">
                    {[
                      dateBR(disputa.dia),
                      `${linha.vitorias}–${linha.jogos - linha.vitorias}`,
                      MUSEU.ranking.gols(linha.gols),
                      MUSEU.ranking.assistencias(linha.assistencias),
                      MUSEU.ranking.defesas(linha.defesas),
                    ].join(" · ")}
                  </span>
                </span>
                {lugar !== null && <Badge tone={lugar === 1 ? "klein" : "soft"}>{MUSEU.campeonatos.place(lugar)}</Badge>}
                <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-klein" />
              </Link>
            </li>
          ))}
        </ShowcaseList>
        {runs.length > FIRST && (
          <Button variant="quiet" size="sm" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? MUSEU.campeonatos.less : `${MUSEU.campeonatos.all} (${number(runs.length)})`}
          </Button>
        )}
      </div>
    </>
  )
}
