"use client"

import { Play, Star, Trophy } from "lucide-react"
import { useState } from "react"
import { FanFigure, Name, number } from "@/components/site/minigames/shared"
import { Feitos } from "@/components/site/museu/feitos"
import { Versus } from "@/components/site/ui"
import { MUSEU } from "@/content/museu"
import { livePath } from "@/lib/channel"
import { naLive, nomeDaPartida, nomeDe, serie, type Disputa, type Jogador, type Partida } from "@/lib/disputas"
import type { SavedFan } from "@/lib/profile"
import { cn } from "@/lib/utils"

const T = MUSEU.campeonatos

/** Where the games are in their lives' videos (lib/disputas.ts, naLive). */
export interface LiveClock {
  gravacoes: Record<string, number>
  lives: string[]
  /** The co-stream days' VOD edits, by day (Live.edicao). */
  edicoes?: Record<string, [number, number][]>
}

/** A match's score: a single game's goals, a series' games won. */
export const placarDe = (p: Partida): [number, number] => (p.jogos.length === 1 && p.melhorDe === 1 ? [p.jogos[0].a, p.jogos[0].b] : serie(p))

/**
 * A match as a scoreboard (Luan, 2027-01-01: "menos texto mais visual"): both teams' fans with the score between them,
 * a block per game of the series, and the chosen game as one team's bars against the other's, then each player's.
 */
export function Placar({ d, p, fans, clock }: { d: Disputa; p: Partida; fans: Record<string, SavedFan> | null; clock: LiveClock }) {
  const [chosen, setChosen] = useState(p.jogos.length - 1)
  if (p.a === null || p.b === null) return null
  const teams = [d.times[p.a], d.times[p.b]] as const
  const score = placarDe(p)
  const j = p.jogos[chosen]
  const moment = j && naLive(j.em, clock.gravacoes, clock.lives, clock.edicoes)
  const side = (l: "a" | "b") => (j?.jogadores ?? []).filter((x) => x.lado === l).sort((x, y) => y.pontos - x.pontos)
  const [as, bs] = [side("a"), side("b")]
  const sum = (ps: Jogador[], k: "chutes" | "defesas" | "assistencias" | "pontos") => ps.reduce((n, x) => n + x[k], 0)
  const best = Math.max(1, ...[...as, ...bs].map((x) => x.pontos))
  // Who stood on each side: the last game's players, so a substitute shows; the team as drawn without them.
  const last = p.jogos[p.jogos.length - 1]?.jogadores ?? []
  const standing = (l: "a" | "b", i: 0 | 1) => {
    const played = last.filter((x) => x.lado === l && x.login).map((x) => x.login!)
    return (played.length ? played : teams[i].logins).slice(0, 4)
  }
  const team = (i: 0 | 1) => {
    const won = p.vencedor !== null && p.vencedor === (i ? p.b : p.a)
    return (
      <div className="flex min-w-0 flex-col items-center gap-2 text-center">
        <span aria-hidden className={cn("flex h-[76px] justify-center", p.vencedor !== null && !won && "opacity-60")}>
          {standing(i ? "b" : "a", i).map((login) => (
            <span key={login} className="-mx-1 h-[76px] w-[52px]">
              <FanFigure fans={fans} login={login} />
            </span>
          ))}
        </span>
        <p className={cn("flex max-w-full items-center gap-1.5 text-[15px] font-medium", won ? "text-paper" : "text-paper/75")}>
          {won && <Trophy aria-label={T.winner} className="h-4 w-4 shrink-0 text-ouro" />}
          <span className="min-w-0 truncate">{teams[i].nome}</span>
        </p>
      </div>
    )
  }
  const player = (x: Jogador, i: number) => (
    <li key={`${x.nome}-${i}`} className="space-y-1.5">
      <p className="flex items-center gap-1.5 text-[15px] font-medium">
        <span className="min-w-0 truncate">{x.login ? <Name login={x.login}>{nomeDe(d, x.login)}</Name> : x.nome}</span>
        {x.mvp && <Star aria-label={T.mvp} className="h-3.5 w-3.5 shrink-0 fill-ouro text-ouro" />}
        <span className="ml-auto shrink-0 text-[13px] font-normal text-paper/80 tabular-nums">{number(x.pontos)} pts</span>
      </p>
      <span aria-hidden className="block h-1.5 bg-paper/15">
        <span className={cn("block h-full", x.mvp ? "bg-ouro" : "bg-klein-claro")} style={{ width: `${(100 * x.pontos) / best}%` }} />
      </span>
      <Feitos n={x} className="text-paper/90" />
    </li>
  )
  return (
    <section aria-label={`${nomeDaPartida(d, p)}: ${teams[0].nome} ${score.join("–")} ${teams[1].nome}`} className="cut space-y-5 bg-navy px-4 pt-5 pb-6 text-paper sm:px-6">
      <p className="text-center text-[12px] font-medium tracking-[0.12em] text-paper/75 uppercase">{nomeDaPartida(d, p)}</p>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-6">
        {team(0)}
        <p className="text-4xl font-medium tracking-[-0.03em] tabular-nums sm:text-5xl">{score.join("–")}</p>
        {team(1)}
      </div>
      {p.jogos.length > 1 && (
        <div role="group" aria-label={T.series} className="flex flex-wrap justify-center gap-2">
          {p.jogos.map((g, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === chosen}
              aria-label={`${T.game.replace("{n}", String(i + 1))}: ${g.a}–${g.b}`}
              onClick={() => setChosen(i)}
              className={cn("cut-sm px-3.5 py-2 text-[15px] font-medium tabular-nums transition-colors focus-visible:outline-paper", i === chosen ? "bg-paper text-navy" : "bg-paper/12 text-paper hover:bg-paper/20")}
            >
              {g.a}–{g.b}
            </button>
          ))}
        </div>
      )}
      {as.length + bs.length > 0 && (
        <div className="space-y-6 border-t border-paper/15 pt-5">
          <Versus
            dark
            rows={(["chutes", "defesas", "assistencias", "pontos"] as const)
              .map((k) => ({ id: k, label: T.columnTitles[k], left: sum(as, k), right: sum(bs, k), show: number }))
              .filter((r) => r.left + r.right > 0)}
          />
          {as.length + bs.length > 2 && (
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {[as, bs].map((ps, i) => (
                <ul key={i} aria-label={teams[i].nome} className="space-y-4">
                  {ps.map(player)}
                </ul>
              ))}
            </div>
          )}
        </div>
      )}
      {moment && (
        <p className="text-center">
          <a href={`${livePath(moment.date)}#t=${moment.at}`} className="inline-flex items-center gap-1.5 text-[15px] font-medium underline-offset-4 hover:underline">
            <Play aria-hidden className="h-4 w-4" />
            {T.watch}
          </a>
        </p>
      )}
    </section>
  )
}
