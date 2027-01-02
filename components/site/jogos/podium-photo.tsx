"use client"

import { Camera, Play } from "lucide-react"
import Link from "next/link"
import { Name, number } from "@/components/site/minigames/shared"
import { dayMonth } from "@/components/site/museu/museu-wall"
import { longDate } from "@/components/site/ranked/format"
import { Dialog } from "@/components/site/ui"
import { MUSEU } from "@/content/museu"
import { fotoDe, nomeDe, tituloDe, vencedores, type JogoGuardado, type Participante } from "@/lib/jogos"
import { cn } from "@/lib/utils"

const T = MUSEU.jogos

/** What they did in it, in a line. */
function feitos(j: JogoGuardado, p: Participante) {
  return [
    p.pontos !== undefined && T.pontos(number(p.pontos), p.pontos),
    p.certas !== undefined && T.certas(p.certas, j.total ?? p.certas),
    p.palavras !== undefined && T.palavras(p.palavras),
    p.maior && T.maior(p.maior),
    p.desenhos !== undefined && T.desenhos(p.desenhos),
    p.tomadas !== undefined && T.tomadas(p.tomadas),
    p.rodadas !== undefined && T.rodadas(p.rodadas),
    p.votos !== undefined && T.votos(p.votos),
    Boolean(p.unicas) && T.unicas(p.unicas!),
    Boolean(p.paradas) && T.paradas(p.paradas!),
    p.passou !== undefined && T.passou(p.passou, j.total ?? p.passou),
    Boolean(p.mortes) && T.mortes(p.mortes!),
    Boolean(p.passes) && T.passes(p.passes!),
    p.provas !== undefined && (p.lugar ? T.dePe : T.caiu[p.provas]),
  ]
    .filter(Boolean)
    .join(" · ")
}

const ganhou = (j: JogoGuardado) => {
  const v = vencedores(j)
  return v.length ? v.map(nomeDe).join(", ") : j.jogo === "maldade" ? T.crowd : j.jogo === "ultimodepe" ? T.nobody : T.draw
}

/** A kept game as its picture with who won under it; it opens the whole game. `mine` adds someone's own place. */
export function PodiumPhoto({ jogo: j, onOpen, mine }: { jogo: JogoGuardado; onOpen: () => void; mine?: Participante }) {
  const foto = fotoDe(j)
  return (
    <button type="button" onClick={onOpen} className="group cut flex h-full w-full flex-col justify-start bg-navy text-left text-paper">
      <span className="relative block w-full shrink-0 aspect-[1600/900] overflow-hidden bg-klein/40">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt={T.alt(tituloDe(j), ganhou(j))} loading="lazy" className="absolute inset-x-0 top-0 w-full transition-transform duration-300 group-hover:scale-[1.03]" />
        ) : (
          <span className="absolute inset-0 grid place-items-center">
            <Camera aria-hidden className="h-8 w-8 text-paper/50" />
            <span className="sr-only">{T.noPhoto}</span>
          </span>
        )}
      </span>
      <span className="block w-full px-4 py-3">
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate text-[17px] font-medium text-ouro">{ganhou(j)}</span>
          {mine && <span className="shrink-0 text-[13px] text-paper/80">{j.empate ? T.draw : mine.lugar ? T.place(mine.lugar) : T.took}</span>}
        </span>
        <span className="block text-[13px] text-paper/80">
          {tituloDe(j)} · {dayMonth(j.dia)} · {T.people(j.gente.length)}
        </span>
      </span>
    </button>
  )
}

/** The whole game: its picture, big, and everyone who played with what they did. */
export function JogoDialog({ jogo: j, onClose, live }: { jogo?: JogoGuardado; onClose: () => void; live?: string | null }) {
  const foto = j && fotoDe(j)
  return (
    <Dialog open={j !== undefined} onClose={onClose} title={j ? tituloDe(j) : ""} width={56} flush>
      {j && (
        <div className="min-h-0 overflow-y-auto">
          {foto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={foto} alt={T.alt(tituloDe(j), ganhou(j))} width={1600} height={976} className="h-auto w-full" />
          )}
          <div className="space-y-4 px-5 py-5">
            <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-muted">
              {longDate(j.dia)}
              {live && (
                <Link href={live} className="inline-flex items-center gap-1.5 font-medium text-klein hover:underline">
                  <Play aria-hidden className="h-4 w-4" />
                  {T.watch}
                </Link>
              )}
            </p>
            <ol className="divide-y divide-line border border-line">
              {j.gente.map((p) => (
                <li key={p.login ?? `${p.nome} (anon)`} className={cn("flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-2.5 text-[15px]", p.lugar === 1 && !j.empate && "bg-klein/[0.06]")}>
                  <span className="w-8 shrink-0 font-semibold text-klein tabular-nums">{j.empate || !p.lugar ? "" : `${p.lugar}º`}</span>
                  {p.login ? (
                    <Name login={p.login} className="font-medium">
                      {p.login}
                    </Name>
                  ) : (
                    <span className="font-medium text-ink">
                      {p.nome} <span className="text-[13px] font-normal text-muted">{T.noAccount}</span>
                    </span>
                  )}
                  <span className="ml-auto text-right text-[13px] text-muted tabular-nums">{feitos(j, p)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </Dialog>
  )
}
