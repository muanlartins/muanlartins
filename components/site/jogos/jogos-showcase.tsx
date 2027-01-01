"use client"

import { ArrowRight, Gamepad2 } from "lucide-react"
import Link from "next/link"
import { useState, type ReactNode } from "react"
import { JogoDialog, PodiumPhoto } from "@/components/site/jogos/podium-photo"
import { number } from "@/components/site/minigames/shared"
import { Button, EmptyState } from "@/components/site/ui"
import { Showcase } from "@/components/site/viewer/showcase"
import { MUSEU } from "@/content/museu"
import { gamePath } from "@/lib/game"
import { carreiras, type JogoGuardado } from "@/lib/jogos"

const T = MUSEU.jogos
const FIRST = 3

/** The games of /jogar someone was in, on their page: what they won, and each one's picture, newest first. */
export function JogosShowcase({ login, jogos, error, wide }: { login: string; jogos: JogoGuardado[]; error: ReactNode; wide?: boolean }) {
  const [open, setOpen] = useState<JogoGuardado>()
  const [all, setAll] = useState(false)
  const c = carreiras(jogos).find((x) => x.login === login)
  return (
    <Showcase
      id="jogos"
      wide={wide}
      title={T.profile}
      icon={<Gamepad2 />}
      meta={c ? `${T.games(c.jogos)} · ${T.wins(c.vitorias)}` : undefined}
      footer={
        <>
          {jogos.length > FIRST && (
            <Button variant="quiet" size="sm" onClick={() => setAll(!all)} aria-expanded={all}>
              {all ? T.less : T.more(jogos.length)}
            </Button>
          )}
          <Link href={`${gamePath({ id: "rocket-league" }, "museu")}#jogos`} className="inline-flex items-center gap-1.5 text-[15px] font-medium text-klein hover:underline">
            {T.see}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </>
      }
    >
      {error ??
        (!c ? (
          <EmptyState>{T.noneMine}</EmptyState>
        ) : (
          <>
            <dl className="grid grid-cols-3 gap-px border border-line bg-line">
              {[
                [T.tiles.wins, c.vitorias],
                [T.tiles.podiums, c.podios],
                [T.tiles.games, c.jogos],
              ].map(([label, n]) => (
                <div key={label} className="bg-paper px-4 py-3">
                  <dt className="text-[13px] text-muted">{label}</dt>
                  <dd className="text-xl font-semibold text-klein tabular-nums">{number(Number(n))}</dd>
                </div>
              ))}
            </dl>
            <ul className="grid gap-4 sm:grid-cols-3">
              {(all ? jogos : jogos.slice(0, FIRST)).map((j) => (
                <li key={j.id}>
                  <PodiumPhoto jogo={j} onOpen={() => setOpen(j)} mine={j.gente.find((p) => p.login === login)} />
                </li>
              ))}
            </ul>
          </>
        ))}
      <JogoDialog jogo={open} onClose={() => setOpen(undefined)} />
    </Showcase>
  )
}
