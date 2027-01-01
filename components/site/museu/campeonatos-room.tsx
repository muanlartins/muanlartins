"use client"

import { ArrowLeft, ArrowUpRight, ChevronDown, Trophy } from "lucide-react"
import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { FanFigure, Name, number } from "@/components/site/minigames/shared"
import { Placar, placarDe, type LiveClock } from "@/components/site/museu/placar"
import { longDate, shortDate } from "@/components/site/ranked/format"
import { Badge, Button, cardClass, EmptyState, ErrorLine, Section, Skeleton, StandStrip } from "@/components/site/ui"
import { MUSEU } from "@/content/museu"
import { acerto, ancora, destaques, ehTorneio, lugarDe, nomeDaDisputa, parouEm, recordes, resumoDe, tamanho, timesDe, type Atuacao, type Linha, type Tabuladas } from "@/lib/campeonatos"
import { livePath } from "@/lib/channel"
import { final, naLive, nomeDaPartida, nomeDe, type Disputa, type Partida } from "@/lib/disputas"
import { keptMe, keptMeRaw, onMeChange, type SavedFan } from "@/lib/profile"
import { cn } from "@/lib/utils"

const T = MUSEU.campeonatos
/** The latest draw's address, for a link that never changes (/canal/museu#ultimo). */
export const ULTIMO = "ultimo"
/** How many draws show before "Ver todos". */
const FIRST = 8
type Fans = Record<string, SavedFan> | null
type Filter = keyof typeof T.filters

function useMe() {
  const raw = useSyncExternalStore(onMeChange, keptMeRaw, () => null)
  return raw ? (keptMe(raw)?.login ?? null) : null
}

/** What a draw was: its size when its name doesn't say it, its teams, the series' length. */
function formatoDe(d: Disputa) {
  const times = timesDe(d)
  const md = Math.max(d.formato.melhorDe, ...d.partidas.map((p) => p.melhorDe))
  return [
    ...(ehTorneio(d) ? [times.every((t) => t.logins.length === 1) ? T.players(times.length) : T.teams(times.length)] : [tamanho(d)]),
    // A tournament whose series only get long at the end says so.
    ...(md > 1 ? [ehTorneio(d) && d.partidas.some((p) => p.melhorDe < md) ? T.finalSeries(md) : `MD${md}`] : []),
    ...(d.formato.descricao ? [d.formato.descricao] : []),
  ].join(" · ")
}

/**
 * The draws' room (Luan, 2027-01-01: "assim que acaba o campeonato o pessoal quer ver como foram seus números"): every
 * tournament and series, newest first, each opening its own page inside the room, at its own address.
 */
export function CampeonatosRoom({ tabuladas, fans, clock, aberto, failed, onRetry }: {
  tabuladas: Tabuladas | null
  fans: Fans
  clock: LiveClock
  /** The open draw's anchor, as the address has it: "campeonato-2026-12-31-1639", with "/<login>" to open someone's games. */
  aberto: string | null
  failed: boolean
  onRetry: () => void
}) {
  const me = useMe()
  const [filter, setFilter] = useState<Filter>("todos")
  const [all, setAll] = useState(false)
  if (failed) return <ErrorLine onRetry={onRetry}>{T.error}</ErrorLine>
  if (!tabuladas)
    return (
      <div className="space-y-3" aria-busy>
        <Skeleton className="cut h-[88px]" />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="cut h-[104px]" />
        ))}
      </div>
    )
  if (!tabuladas.length) return <EmptyState>{T.none}</EmptyState>

  if (aberto) {
    const [anchor, login] = aberto.split("/")
    const found = anchor === ULTIMO ? tabuladas[0] : tabuladas.find((t) => ancora(t.disputa) === anchor)
    return (
      <div className="space-y-6">
        <a href="#campeonatos" className="inline-flex items-center gap-1.5 text-[15px] font-medium text-klein hover:underline">
          <ArrowLeft aria-hidden className="h-4 w-4" />
          {T.back}
        </a>
        {found ? <Campeonato key={aberto} {...found} fans={fans} clock={clock} me={me} login={login ?? null} /> : <EmptyState>{T.missing}</EmptyState>}
      </div>
    )
  }

  const mine = ({ linhas }: Tabuladas[number]) => !!me && linhas.some((l) => l.login === me)
  const has: Record<Filter, (t: Tabuladas[number]) => boolean> = {
    todos: () => true,
    torneios: (t) => ehTorneio(t.disputa),
    series: (t) => !ehTorneio(t.disputa),
    meus: mine,
  }
  const filters = (Object.keys(T.filters) as Filter[]).filter((f) => f !== "meus" || tabuladas.some(mine))
  const list = tabuladas.filter(has[filter])
  const sums = tabuladas.map((t) => resumoDe(t.disputa))
  return (
    <div className="space-y-8">
      <Tiles
        tiles={[
          { label: T.totals.disputas, value: number(tabuladas.length) },
          { label: T.totals.jogos, value: number(sums.reduce((n, s) => n + s.jogos, 0)) },
          { label: T.totals.gols, value: number(sums.reduce((n, s) => n + s.gols, 0)) },
          { label: T.totals.pessoas, value: number(new Set(tabuladas.flatMap((t) => t.linhas.map((l) => l.id))).size) },
        ]}
      />
      <div className="space-y-4">
        <div role="group" aria-label={T.filter} className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn("cut-sm cut-edge relative border px-3 py-1.5 text-[14px] transition-colors", filter === f ? "border-klein bg-klein text-paper" : "border-line-strong text-ink hover:border-klein")}
            >
              {T.filters[f]}
            </button>
          ))}
        </div>
        <ul className="space-y-3">
          {(all ? list : list.slice(0, FIRST)).map((t) => (
            <li key={t.disputa.id}>
              <Row {...t} fans={fans} />
            </li>
          ))}
        </ul>
        {list.length > FIRST && (
          <Button variant="secondary" size="sm" onClick={() => setAll(!all)} aria-expanded={all}>
            {all ? T.less : `${T.all} (${list.length})`}
          </Button>
        )}
      </div>
    </div>
  )
}

function Tiles({ tiles }: { tiles: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="bg-paper px-4 py-3">
          <dt className="text-[13px] text-muted">{t.label}</dt>
          <dd className="text-xl font-semibold text-klein tabular-nums">{t.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A draw in the list: what and when it was, and its champions. */
function Row({ disputa: d, fans }: Tabuladas[number] & { fans: Fans }) {
  const { jogos, gols } = resumoDe(d)
  const champion = d.campeao === null ? null : d.times[d.campeao]
  return (
    <a href={`#${ancora(d)}`} className={cn(cardClass, "flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 transition-colors hover:border-klein")}>
      <span className="min-w-0 flex-1 basis-60 space-y-1">
        <span className="block text-[13px] text-muted tabular-nums">
          {shortDate(d.dia)} · {formatoDe(d)}
        </span>
        <span className="block text-[17px] leading-snug font-medium break-words text-klein">{nomeDaDisputa(d)}</span>
        <span className="block text-[13px] text-muted tabular-nums">
          {T.jogos(jogos)} · {T.gols(gols)}
        </span>
      </span>
      {champion ? (
        <span className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="flex shrink-0">
            {champion.logins.slice(0, 3).map((login) => (
              <span key={login} className="h-[54px] w-9">
                <FanFigure fans={fans} login={login} />
              </span>
            ))}
          </span>
          <span className="min-w-0 sm:w-40">
            <span className="flex items-center gap-1 text-[13px] text-muted">
              <Trophy aria-hidden className="h-3.5 w-3.5" />
              {T.champion}
            </span>
            <span className="block truncate text-[15px] font-medium text-ink">{champion.nome}</span>
          </span>
        </span>
      ) : (
        <span className="text-[13px] text-muted sm:w-40">{T.unfinished}</span>
      )}
    </a>
  )
}

/** A draw's page: the champions and the highlights, everyone's numbers, the bracket or the table, and every game. */
function Campeonato({ disputa: d, linhas, fans, clock, me, login }: Tabuladas[number] & { fans: Fans; clock: LiveClock; me: string | null; login: string | null }) {
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    top.current?.scrollIntoView()
  }, [])
  const { jogos, gols, goleada } = resumoDe(d)
  const champion = d.campeao === null ? null : d.times[d.campeao]
  const best = destaques(d, linhas)
  const first = d.partidas.flatMap((p) => p.jogos).filter((j) => j.em).sort((x, y) => x.em! - y.em!)[0]
  const moment = naLive(first?.em, clock.gravacoes, clock.lives, clock.edicoes, 120)
  const who = (ls: Linha[]) => ls.map((l, i) => <Fragment key={l.id}>{i > 0 && ", "}{l.login ? <Name login={l.login}>{l.nome}</Name> : l.nome}</Fragment>)
  const highlights = [
    best.mvp && { label: T.mvp, value: `${number(best.mvp.valor)} pts`, who: who(best.mvp.quem) },
    best.gols && { label: T.scorer, value: number(best.gols.valor), who: who(best.gols.quem) },
    best.assistencias && { label: T.assists, value: number(best.assistencias.valor), who: who(best.assistencias.quem) },
    best.defesas && { label: T.saves, value: number(best.defesas.valor), who: who(best.defesas.quem) },
  ].filter((x) => !!x)
  const partidas = [...d.partidas].filter((p) => p.jogos.length || p.vencedor !== null).sort((x, y) => y.rodada - x.rodada || Number(!!x.terceiro) - Number(!!y.terceiro) || x.id.localeCompare(y.id))
  const [match, setMatch] = useState<string | null>(null)
  const shown = partidas.find((p) => p.id === match) ?? partidas.find((p) => p === final(d)) ?? partidas[0]
  const goleadaDe = goleada && goleada.partida.a !== null && goleada.partida.b !== null ? goleada : null
  return (
    <div ref={top} className="scroll-mt-40 space-y-12">
      <div className="space-y-5">
        <div className="space-y-1">
          <p className="text-[13px] text-muted">
            {longDate(d.dia)} · {formatoDe(d)}
          </p>
          <h2 className="text-2xl font-medium tracking-[-0.02em] break-words text-klein">{nomeDaDisputa(d)}</h2>
          {moment && (
            <a href={`${livePath(moment.date)}#t=${moment.at}`} className="inline-flex items-center gap-1 text-[15px] font-medium text-klein hover:underline">
              {T.watch}
              <ArrowUpRight aria-hidden className="h-4 w-4" />
            </a>
          )}
        </div>
        <div className={cn("cut grid bg-navy text-paper", champion && "sm:grid-cols-2")}>
          {champion && (
            <div className="flex flex-col items-center justify-end px-5 pt-6 pb-5 text-center">
              <Trophy aria-hidden className="h-6 w-6 text-ouro" />
              <p className="mt-1 text-[12px] font-medium tracking-[0.12em] text-paper/75 uppercase">{T.champion}</p>
              <p className="text-xl font-medium tracking-[-0.02em] break-words">{champion.nome}</p>
              <div className="relative mt-4 flex w-full max-w-60 justify-center pb-2">
                <StandStrip height={10} />
                {champion.logins.slice(0, 4).map((l) => (
                  <span key={l} className="relative h-[96px] w-16">
                    <FanFigure fans={fans} login={l} />
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[13px] text-paper/80">
                {champion.logins.map((l, i) => (
                  <Fragment key={l}>
                    {i > 0 && ", "}
                    <Name login={l}>{nomeDe(d, l)}</Name>
                  </Fragment>
                ))}
              </p>
            </div>
          )}
          <dl aria-label={T.highlights} className="grid content-center divide-y divide-paper/15 px-5 py-3">
            {highlights.map((h) => (
              <div key={h.label} className="grid grid-cols-[1fr_auto] items-center gap-x-4 py-3">
                <dt className="text-[13px] text-paper/75">{h.label}</dt>
                <dd className="row-span-2 text-xl font-semibold tabular-nums">{h.value}</dd>
                <dd className="min-w-0 text-[15px] font-medium break-words">{h.who}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Tiles
          tiles={[
            { label: T.totals.jogos, value: number(jogos) },
            { label: T.totals.gols, value: number(gols) },
            { label: T.average, value: jogos ? (gols / jogos).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "–" },
            { label: T.widest, value: goleadaDe ? `${Math.max(goleadaDe.jogo.a, goleadaDe.jogo.b)}–${Math.min(goleadaDe.jogo.a, goleadaDe.jogo.b)}` : "–" },
          ]}
        />
      </div>

      {linhas.length > 0 && (
        <Section title={T.numbers} description={T.numbersNote}>
          <Numbers d={d} linhas={linhas} me={me} login={login} />
        </Section>
      )}
      {d.tabela?.length ? <Tables d={d} /> : null}
      {shown && (
        <Section title={T.matches}>
          <div className="space-y-5">
            {partidas.length > 1 && <Matches d={d} partidas={partidas} chosen={shown} onChoose={(p) => setMatch(p.id)} />}
            <Placar key={shown.id} d={d} p={shown} fans={fans} clock={clock} />
          </div>
        </Section>
      )}
    </div>
  )
}

const COLUMNS = ["jogos", "vitorias", "gols", "assistencias", "defesas", "chutes", "acerto", "pontos"] as const
type Column = (typeof COLUMNS)[number]
/** What a phone's width leaves out, so the goals and the rest fit without scrolling sideways. */
const WIDE = "hidden sm:table-cell"
const wideOnly = (c: Column) => (c === "jogos" || c === "acerto" ? WIDE : undefined)
const valueOf = (l: Linha, c: Column) => (c === "acerto" ? (acerto(l) ?? -1) : l[c])

/** Everyone's numbers in the draw: any column sorts, and a name opens their games one by one. */
function Numbers({ d, linhas, me, login }: { d: Disputa; linhas: Linha[]; me: string | null; login: string | null }) {
  const [by, setBy] = useState<Column>("pontos")
  const [open, setOpen] = useState<string | null>(login)
  const rows = useMemo(() => [...linhas].sort((x, y) => valueOf(y, by) - valueOf(x, by) || y.pontos - x.pontos), [linhas, by])
  const cell = "px-1 py-2.5 text-right sm:px-1.5"
  return (
    <div className={cn(cardClass, "overflow-x-auto")} tabIndex={0} role="region" aria-label={T.numbers}>
      <table className="w-full text-[14px] sm:min-w-[34rem] tabular-nums">
        <thead>
          <tr className="border-b border-line text-[13px] text-muted">
            <th scope="col" className="py-2.5 pr-2 pl-4 text-left font-medium">{T.columns.nome}</th>
            {COLUMNS.map((c) => (
              <th key={c} scope="col" aria-sort={by === c ? "descending" : undefined} className={cn("px-0 text-right font-medium last:pr-2 sm:last:pr-2.5", wideOnly(c))}>
                <button type="button" title={T.columnTitles[c]} aria-label={T.columnTitles[c]} onClick={() => setBy(c)} className={cn("w-full px-1 py-2.5 text-right hover:text-klein sm:px-1.5", by === c && "text-klein underline underline-offset-4")}>
                  {T.columns[c]}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        {rows.map((l) => {
          const expanded = open === (l.login ?? l.id)
          const place = lugarDe(d, l.time)
          const stopped = place === null && ehTorneio(d) && d.campeao !== null && !d.tabela?.length ? parouEm(d, l.time) : null
          return (
            <tbody key={l.id} className="border-b border-line last:border-0">
              <tr className={cn(l.login !== null && l.login === me && "bg-klein/[0.07]")}>
                <th scope="row" className="py-2.5 pr-1 pl-3 text-left font-normal sm:pr-2 sm:pl-4">
                  <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : (l.login ?? l.id))} className="group flex w-full max-w-[8.5rem] min-w-0 sm:max-w-52 items-center gap-1.5 text-left">
                    <ChevronDown aria-hidden className={cn("h-3.5 w-3.5 shrink-0 text-klein transition-transform", expanded && "rotate-180")} />
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-medium text-ink group-hover:text-klein">{l.nome}</span>
                      {(place !== null || stopped || l.time !== null) && (
                        <span className="block truncate text-[12px] text-muted">
                          {[place !== null ? T.place(place) : stopped, l.time !== null && d.times[l.time].nome !== l.nome ? d.times[l.time].nome : null].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </span>
                  </button>
                </th>
                {COLUMNS.map((c) => (
                  <td key={c} className={cn(cell, "last:pr-3 sm:last:pr-4", wideOnly(c), by === c ? "font-medium text-klein" : "text-ink")}>
                    {c === "acerto" ? (acerto(l) ?? "–") : number(l[c])}
                  </td>
                ))}
              </tr>
              {expanded && l.atuacoes.map((a, i) => <GameLine key={i} a={a} />)}
              {expanded && l.login && (
                <tr className="bg-paper/60 text-[13px]">
                  <td colSpan={COLUMNS.length + 1} className="pt-1 pr-4 pb-3 pl-9">
                    <Name login={l.login} className="font-medium text-klein underline underline-offset-4">{T.profile.replace("{nome}", l.nome)}</Name>
                  </td>
                </tr>
              )}
            </tbody>
          )
        })}
      </table>
    </div>
  )
}

/** One of someone's games, under their line, in the same columns. */
function GameLine({ a }: { a: Atuacao }) {
  const { disputa: d, partida: p, jogo: j, lado, numeros: n } = a
  const other = lado === "a" ? p.b : p.a
  const score = lado === "a" ? [j.a, j.b] : [j.b, j.a]
  const cell = "px-1 py-2 text-right text-muted sm:px-1.5"
  return (
    <tr className="bg-paper/60 text-[13px]">
      <th scope="row" className="py-2 pr-1 pl-5 text-left font-normal sm:pr-2 sm:pl-9">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Badge tone={a.venceu ? "win" : "loss"}>{score.join("–")}</Badge>
          <span className="text-ink">
            {d.partidas.length > 1 ? nomeDaPartida(d, p) : T.game.replace("{n}", String(a.n))}
            {d.partidas.length > 1 && p.jogos.length > 1 ? ` · ${T.game.replace("{n}", String(a.n)).toLowerCase()}` : ""}
          </span>
          {n?.mvp && <Badge tone="soft">{T.mvp}</Badge>}
          {other !== null && <span className="basis-full text-muted">{T.against.replace("{time}", d.times[other].nome)}</span>}
        </span>
      </th>
      <td className={WIDE} />
      <td />
      {(["gols", "assistencias", "defesas", "chutes"] as const).map((c) => (
        <td key={c} className={cell}>{n ? n[c] : "–"}</td>
      ))}
      <td className={cn(cell, WIDE)}>{(n && acerto(n)) ?? "–"}</td>
      <td className={cn(cell, "pr-3 sm:pr-4")}>{n ? number(n.pontos) : "–"}</td>
    </tr>
  )
}

/**
 * The draw's matches as what chooses the scoreboard under them: a bracket's in a column per round, any other format's in
 * a grid. The winner of each in Klein.
 */
function Matches({ d, partidas, chosen, onChoose }: { d: Disputa; partidas: Partida[]; chosen: Partida; onChoose: (p: Partida) => void }) {
  // A phone shows two rounds at a time: start at the end, where the final is.
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (strip.current) strip.current.scrollLeft = strip.current.scrollWidth
  }, [])
  const card = (p: Partida) => {
    const score = placarDe(p)
    const on = p === chosen
    return (
      <button
        key={p.id}
        type="button"
        aria-pressed={on}
        onClick={() => onChoose(p)}
        className={cn("cut cut-edge relative w-full border text-left transition-colors", on ? "border-klein bg-klein text-paper" : "border-line bg-paper/70 hover:border-klein")}
      >
        <span className={cn("block px-3 pt-2 text-[12px] font-medium tracking-[0.06em] uppercase", on ? "text-paper/80" : "text-muted")}>{nomeDaPartida(d, p)}</span>
        <span className="block px-3 pt-1 pb-2">
          {([p.a, p.b] as const).map((t, i) => {
            const won = t !== null && p.vencedor === t
            return (
              <span key={i} className={cn("flex items-baseline justify-between gap-3 py-0.5 text-[14px]", on ? (won ? "font-medium" : "text-paper/75") : won ? "font-medium text-klein" : "text-muted")}>
                <span className="min-w-0 truncate">{t === null ? "–" : d.times[t].nome}</span>
                <span className="tabular-nums">{p.jogos.length ? score[i] : "–"}</span>
              </span>
            )
          })}
        </span>
      </button>
    )
  }
  if (!ehTorneio(d) || d.tabela?.length)
    return (
      <div role="group" aria-label={T.choose} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[...partidas].reverse().map(card)}
      </div>
    )
  const rounds = [...new Set(partidas.map((p) => p.rodada))].sort((a, b) => a - b)
  return (
    <div ref={strip} role="group" aria-label={T.choose} className="-mx-6 overflow-x-auto px-6 pb-1">
      <div className="flex min-w-fit gap-3">
        {rounds.map((r) => (
          <div key={r} className="flex min-w-[10rem] flex-1 flex-col justify-around gap-3">
            {partidas
              .filter((p) => p.rodada === r)
              .sort((x, y) => Number(!!x.terceiro) - Number(!!y.terceiro) || x.id.localeCompare(y.id))
              .map(card)}
          </div>
        ))}
      </div>
    </div>
  )
}

/** The classification, in the formats with one (a table per group). */
function Tables({ d }: { d: Disputa }) {
  const cols = ["j", "v", "d", "gp", "gc"] as const
  return (
    <Section title={T.table}>
      <div className="space-y-6">
        {d.tabela!.map((t, i) => (
          <div key={t.grupo ?? i} className="space-y-2">
            {t.grupo && <h3 className="text-[15px] font-medium text-ink">{T.group.replace("{g}", t.grupo)}</h3>}
            <div className={cn(cardClass, "overflow-x-auto")}>
              <table className="w-full text-[14px] tabular-nums">
                <thead>
                  <tr className="border-b border-line text-[13px] text-muted">
                    <th scope="col" className="py-2.5 pr-2 pl-4 text-left font-medium">{T.tableColumns.time}</th>
                    {cols.map((c) => (
                      <th key={c} scope="col" className="px-2 py-2.5 text-right font-medium last:pr-4">
                        <abbr title={T.tableTitles[c]} className="no-underline">{T.tableColumns[c]}</abbr>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {t.linhas.map((l, n) => (
                    <tr key={l.time}>
                      <th scope="row" className={cn("py-2.5 pr-2 pl-4 text-left font-medium", l.time === d.campeao ? "text-klein" : "text-ink")}>
                        <span className="mr-2 text-muted">{n + 1}</span>
                        {d.times[l.time].nome}
                      </th>
                      {cols.map((c) => (
                        <td key={c} className="px-2 py-2.5 text-right last:pr-4">{l[c]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}

/** The most anyone did in a single game, each leading to its draw; a record many share names the first to reach it. */
export function Recordes({ tabuladas }: { tabuladas: Tabuladas }) {
  const list = useMemo(() => recordes(tabuladas), [tabuladas])
  if (!list.length) return null
  return (
    <Section title={MUSEU.recordes.title} className="pt-10">
      <ul className={cn(cardClass, "divide-y divide-line")}>
        {list.map(({ medida, valor, quem }) => {
          // The draws come newest first: the last is who reached it first.
          const first = quem[quem.length - 1]
          const others = new Set(quem.map((q) => q.linha.id)).size - 1
          return (
            <li key={medida} className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3">
              <span className="text-[13px] text-muted">{MUSEU.recordes.label[medida]}</span>
              <span className="row-span-2 text-xl font-semibold text-klein tabular-nums">{number(valor)}</span>
              <span className="min-w-0 text-[15px] text-ink">
                {first.linha.login ? <Name login={first.linha.login} className="font-medium">{first.linha.nome}</Name> : first.linha.nome}
                <span className="text-[13px] text-muted">
                  {" · "}
                  <a href={`#${ancora(first.atuacao.disputa)}/${first.linha.id}`} className="underline decoration-line-strong underline-offset-4 hover:text-klein">
                    {nomeDaDisputa(first.atuacao.disputa)}, {shortDate(first.atuacao.disputa.dia)}
                  </a>
                  {others > 0 && ` · ${MUSEU.recordes.more(others)}`}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
