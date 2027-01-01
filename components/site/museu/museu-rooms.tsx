"use client"

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { JogosRoom, PREFIXO_DO_JOGO } from "@/components/site/jogos/jogos-room"
import { FanFigure, Name } from "@/components/site/minigames/shared"
import { CampeonatosRoom, Recordes, ULTIMO } from "@/components/site/museu/campeonatos-room"
import { MuseuWall, type Hung } from "@/components/site/museu/museu-wall"
import type { LiveClock } from "@/components/site/museu/placar"
import { TrophyRoom } from "@/components/site/museu/trophy-room"
import { EmptyState, ErrorLine, Ranking, Skeleton, TabPanel, Tabs } from "@/components/site/ui"
import { MUSEU } from "@/content/museu"
import { PREFIXO, tabular, type Tabuladas } from "@/lib/campeonatos"
import { loadDisputas, titulos as titulosDe, todos, type Disputa } from "@/lib/disputas"
import { keptMe, keptMeRaw, loadFans, onMeChange, type SavedFan } from "@/lib/profile"

type Room = "campeonatos" | "obras" | "titulos" | "jogos" | "ranking"
const ROOMS: Room[] = ["campeonatos", "obras", "titulos", "jogos", "ranking"]
type Board = "titulos" | "vitorias" | "gols" | "assistencias" | "defesas" | "mvps" | "participacoes"
const R = MUSEU.ranking

/**
 * The Museu's rooms, a tab each (the mural's way; #obras, #titulos, #jogos and #ranking open theirs, a work's anchor the
 * works', "#campeonato-<day>-<time>" a draw, "#ultimo" the latest, "#jogo-<id>" one of the phone's games): the draws with everyone's numbers, the works Luan
 * picked, the titles the chat's teams won, the phone's games
 * with their podiums' pictures (lib/jogos.ts) and the viewers' matches' ranking, all but the works from the Σ API (lib/disputas.ts), read in the browser so they follow the lives without a release.
 */
export function MuseuRooms({ obras, clock }: { obras: Hung[]; clock: LiveClock }) {
  const [room, setRoom] = useState<Room>("campeonatos")
  const [aberto, setAberto] = useState<string | null>(null)
  const [jogo, setJogo] = useState<string | null>(null)
  const [disputas, setDisputas] = useState<Disputa[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [fans, setFans] = useState<Record<string, SavedFan> | null>(null)

  useEffect(() => {
    const fromHash = () => {
      const hash = location.hash.slice(1)
      const jogo = hash.startsWith(PREFIXO_DO_JOGO)
      setJogo(jogo ? hash : null)
      const campeonato = hash === ULTIMO || hash.startsWith(PREFIXO)
      setAberto(campeonato ? hash : null)
      if (jogo) return setRoom("jogos")
      setRoom(ROOMS.includes(hash as Room) ? (hash as Room) : obras.some((o) => o.id === hash) ? "obras" : "campeonatos")
    }
    fromHash()
    addEventListener("hashchange", fromHash)
    return () => removeEventListener("hashchange", fromHash)
  }, [obras])

  const load = useCallback(() => {
    loadDisputas().then(
      (ds) => {
        setDisputas(ds)
        const logins = [...new Set(ds.flatMap((d) => [...d.inscritos, ...d.times.flatMap((t) => t.logins)]))]
        if (logins.length) loadFans(logins).then(setFans, () => setFans({}))
        else setFans({})
      },
      () => setFailed(true),
    )
  }, [])
  useEffect(load, [load])
  const retry = () => {
    setFailed(false)
    load()
  }

  const titulos = useMemo(() => (disputas ? titulosDe(disputas) : null), [disputas])
  const tabuladas = useMemo(() => (disputas ? tabular(disputas) : null), [disputas])
  function choose(next: Room) {
    setRoom(next)
    setJogo(null)
    setAberto(null)
    history.replaceState(null, "", next === "campeonatos" ? location.pathname + location.search : `#${next}`)
  }

  return (
    <div className="mt-12 space-y-10">
      <Tabs
        label="Salas do Museu"
        idPrefix="museu"
        value={room}
        onChange={choose}
        items={ROOMS.map((id) => ({ id, label: MUSEU.rooms[id], ...(id === "titulos" && titulos?.length ? { count: titulos.length } : {}) }))}
      />
      <TabPanel idPrefix="museu" id={room}>
        {room === "campeonatos" ? (
          <CampeonatosRoom tabuladas={tabuladas} fans={fans} clock={clock} aberto={aberto} failed={failed} onRetry={retry} />
        ) : room === "obras" ? (
          <MuseuWall obras={obras} />
        ) : room === "titulos" ? (
          <TrophyRoom titulos={titulos} fans={fans} obras={obras} clock={clock} failed={failed} onRetry={retry} />
        ) : room === "jogos" ? (
          <JogosRoom clock={clock} aberto={jogo} />
        ) : (
          <RankingRoom disputas={disputas} tabuladas={tabuladas} fans={fans} failed={failed} onRetry={retry} />
        )}
      </TabPanel>
    </div>
  )
}

/** The viewers' matches' records, a tab each (the site's one ranking), and the best single games under them. */
function RankingRoom({ disputas, tabuladas, fans, failed, onRetry }: { disputas: Disputa[] | null; tabuladas: Tabuladas | null; fans: Record<string, SavedFan> | null; failed: boolean; onRetry: () => void }) {
  const [board, setBoard] = useState<Board>("titulos")
  // Who this browser says is signed in (null on the server and before hydration), to mark their line.
  const raw = useSyncExternalStore(onMeChange, keptMeRaw, () => null)
  const me = raw ? (keptMe(raw)?.login ?? null) : null
  const people = useMemo(() => (disputas ? todos(disputas) : null), [disputas])
  if (failed) return <ErrorLine onRetry={onRetry}>{MUSEU.titulos.error}</ErrorLine>
  if (!people)
    return (
      <div className="space-y-3">
        <Skeleton className="cut h-[300px]" />
        <Skeleton className="cut h-[200px]" />
      </div>
    )
  const played = people.filter((p) => p.jogos > 0 || p.series > 0)
  if (!people.length) return <EmptyState>{R.none}</EmptyState>

  const by: Record<Board, (typeof people)[number][]> = {
    titulos: played.filter((p) => p.titulos.length).sort((x, y) => y.titulos.length - x.titulos.length || y.seriesVencidas - x.seriesVencidas || y.vitorias - x.vitorias),
    vitorias: played.filter((p) => p.vitorias).sort((x, y) => y.vitorias - x.vitorias || x.jogos - y.jogos),
    gols: played.filter((p) => p.gols).sort((x, y) => y.gols - x.gols || x.jogos - y.jogos),
    assistencias: played.filter((p) => p.assistencias).sort((x, y) => y.assistencias - x.assistencias || x.jogos - y.jogos),
    defesas: played.filter((p) => p.defesas).sort((x, y) => y.defesas - x.defesas || x.jogos - y.jogos),
    mvps: played.filter((p) => p.mvps).sort((x, y) => y.mvps - x.mvps || x.jogos - y.jogos),
    participacoes: [...people].sort((x, y) => y.participacoes - x.participacoes || y.sorteado - x.sorteado),
  }
  const porJogo = (n: number, jogos: number) => R.porJogo((jogos ? n / jogos : 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 }))
  const value = (p: (typeof people)[number]) =>
    board === "titulos" ? R.titulos(p.titulos.length) : board === "vitorias" ? R.vitorias(p.vitorias) : board === "gols" || board === "assistencias" || board === "defesas" || board === "mvps" ? R[board](p[board]) : R.participacoes(p.participacoes)
  const detail = (p: (typeof people)[number]) =>
    board === "titulos"
      ? `${R.series(p.series)} · ${R.vitorias(p.vitorias)}`
      : board === "vitorias"
        ? `${R.jogos(p.jogos)} · ${p.jogos ? Math.round((p.vitorias / p.jogos) * 100) : 0}%`
        : board === "gols"
          ? `${R.jogos(p.jogos)} · ${porJogo(p.gols, p.jogos)}`
          : board === "assistencias" || board === "defesas"
            ? `${R.jogos(p.jogos)} · ${porJogo(p[board], p.jogos)}`
            : board === "mvps"
              ? R.jogos(p.jogos)
          : R.sorteado(p.sorteado)
  const list = by[board]
  return (
    <div className="space-y-6">
      <Tabs
        label={R.label}
        idPrefix="museu-ranking"
        value={board}
        onChange={setBoard}
        items={(Object.keys(R.tabs) as Board[]).map((id) => ({ id, label: R.tabs[id] }))}
      />
      <TabPanel idPrefix="museu-ranking" id={board}>
        {list.length ? (
          <Ranking
            label={`${R.label}: ${R.tabs[board]}`}
            entries={list.map((p) => ({
              id: p.login,
              figure: <FanFigure fans={fans} login={p.login} />,
              name: <Name login={p.login}>{p.nome}</Name>,
              value: value(p),
              detail: detail(p),
              mine: p.login === me,
            }))}
          />
        ) : (
          <EmptyState>{R.none}</EmptyState>
        )}
      </TabPanel>
      <p className="text-[13px] text-muted">{R.note}</p>
      {tabuladas && <Recordes tabuladas={tabuladas} />}
    </div>
  )
}
