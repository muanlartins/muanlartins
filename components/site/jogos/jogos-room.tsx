"use client"

import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { JogoDialog, PodiumPhoto } from "@/components/site/jogos/podium-photo"
import { FanFigure, Name } from "@/components/site/minigames/shared"
import type { LiveClock } from "@/components/site/museu/trophy-room"
import { Button, EmptyState, ErrorLine, Ranking, Skeleton } from "@/components/site/ui"
import { jogar } from "@/content/jogar"
import { MUSEU } from "@/content/museu"
import { livePath } from "@/lib/channel"
import { naLive } from "@/lib/disputas"
import { carreiras, loadJogos, type JogoGuardado, type NomeDoJogo } from "@/lib/jogos"
import { keptMe, keptMeRaw, loadFans, onMeChange, type SavedFan } from "@/lib/profile"
import { cn } from "@/lib/utils"

const T = MUSEU.jogos
/** A game's address in the Museu: /conteudo/rocket-league/museu#jogo-<id>. */
export const PREFIXO_DO_JOGO = "jogo-"
const FIRST = 9

/**
 * The Museu's Jogos room (Luan, 2027-01-01: the phone's games kept with who won and who played, "tipo como uma foto do
 * pódio"): every game's podium picture, newest first, each opening its whole result, and the ranking of who won most.
 * `clock` links a game to its second of the live.
 */
export function JogosRoom({ clock, aberto }: { clock?: LiveClock; aberto?: string | null }) {
  const [jogos, setJogos] = useState<JogoGuardado[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [fans, setFans] = useState<Record<string, SavedFan> | null>(null)
  const [filter, setFilter] = useState<NomeDoJogo | null>(null)
  const [all, setAll] = useState(false)
  const [open, setOpen] = useState<JogoGuardado>()
  const raw = useSyncExternalStore(onMeChange, keptMeRaw, () => null)
  const me = raw ? (keptMe(raw)?.login ?? null) : null

  const load = () =>
    loadJogos().then(
      (js) => {
        setJogos(js)
        setOpen(js.find((j) => aberto === PREFIXO_DO_JOGO + j.id))
        const logins = carreiras(js).map((c) => c.login)
        if (logins.length) loadFans(logins).then(setFans, () => setFans({}))
      },
      () => setFailed(true),
    )
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto])

  const list = useMemo(() => (jogos ?? []).filter((j) => !filter || j.jogo === filter), [jogos, filter])
  const people = useMemo(() => carreiras(list).filter((c) => c.vitorias), [list])

  if (failed)
    return (
      <ErrorLine
        onRetry={() => {
          setFailed(false)
          load()
        }}
      >
        {T.error}
      </ErrorLine>
    )
  if (!jogos)
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="cut aspect-[16/12]" />
        ))}
      </div>
    )
  if (!jogos.length) return <EmptyState>{T.none}</EmptyState>

  // (a little before the end: the podium takes its time)
  const moment = open && clock ? naLive(Date.parse(open.em), clock.gravacoes, clock.lives, clock.edicoes, 90) : null
  const kinds = (Object.keys(jogar.names) as NomeDoJogo[]).filter((n) => jogos.some((j) => j.jogo === n))
  const chip = (id: NomeDoJogo | null, label: string) => (
    <button
      key={label}
      type="button"
      aria-pressed={filter === id}
      onClick={() => setFilter(id)}
      className={cn("cut-sm cut-edge relative border px-3 py-1.5 text-[14px] transition-colors", filter === id ? "border-klein bg-klein text-paper" : "border-line-strong text-ink hover:border-klein")}
    >
      {label}
    </button>
  )
  return (
    <div className="space-y-12">
      <div className="space-y-5">
        {kinds.length > 1 && (
          <div role="group" aria-label={T.filter} className="flex flex-wrap gap-2">
            {chip(null, T.all)}
            {kinds.map((k) => chip(k, jogar.names[k]))}
          </div>
        )}
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(all ? list : list.slice(0, FIRST)).map((j) => (
            <li key={j.id}>
              <PodiumPhoto jogo={j} onOpen={() => setOpen(j)} />
            </li>
          ))}
        </ul>
        {list.length > FIRST && (
          <Button variant="secondary" size="sm" onClick={() => setAll(!all)} aria-expanded={all}>
            {all ? T.less : T.more(list.length)}
          </Button>
        )}
      </div>
      {people.length > 0 && (
        <section aria-labelledby="jogos-ranking" className="space-y-5">
          <h2 id="jogos-ranking" className="text-xl font-medium tracking-[-0.02em] text-klein">
            {T.ranking}
          </h2>
          <Ranking
            label={T.ranking}
            entries={people.map((c) => ({
              id: c.login,
              figure: <FanFigure fans={fans} login={c.login} />,
              name: <Name login={c.login}>{c.login}</Name>,
              value: T.wins(c.vitorias),
              detail: T.games(c.jogos),
              mine: c.login === me,
            }))}
          />
        </section>
      )}
      <JogoDialog jogo={open} onClose={() => setOpen(undefined)} live={moment && `${livePath(moment.date)}#t=${moment.at}`} />
    </div>
  )
}
