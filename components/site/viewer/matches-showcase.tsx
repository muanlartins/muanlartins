"use client"

import { Landmark, Play } from "lucide-react"
import Link from "next/link"
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { GameIcon } from "@/components/site/game/game-icon"
import { FanFigure } from "@/components/site/minigames/shared"
import { Feitos, Sequencia } from "@/components/site/museu/feitos"
import { Trophy } from "@/components/site/museu/trophy-room"
import { Badge, Button, EmptyState, TabPanel, Tabs, Versus } from "@/components/site/ui"
import { rowClass, Showcase, ShowcaseList } from "@/components/site/viewer/showcase"
import { dateBR, number } from "@/components/site/viewer/viewer-card"
import { ViewerName } from "@/components/site/viewer/viewer-name"
import { channel } from "@/content/channel"
import { MUSEU } from "@/content/museu"
import type { OBRAS } from "@/content/museu"
import { ancora, desempenho, MEDIDAS, nomeDaDisputa, passagens, tabular, tamanho } from "@/lib/campeonatos"
import { channelPath, livePath } from "@/lib/channel"
import type { Campanha, Confronto, Disputa } from "@/lib/disputas"
import { loadFans, type SavedFan } from "@/lib/profile"
import type { PlayerStats } from "@/lib/ranked"
import { HTML_LANG, LOCALE, localize } from "@/lib/site"
import { CHANNEL } from "@/lib/twitch"
import { cn } from "@/lib/utils"
import type { PlayedMatch } from "@/lib/viewer"

const M = localize(channel).viewer.matches
const museu = channelPath("museu")
/** How many rows a list shows before "Ver todos", and how many results the run of squares has. */
const FIRST = 5
const RUN = 12
type Fans = Record<string, SavedFan> | null

const decimal = (n: number) => n.toLocaleString(HTML_LANG[LOCALE], { maximumFractionDigits: n >= 100 ? 0 : 1, minimumFractionDigits: n >= 100 ? 0 : 1 })

/**
 * Their matches, in two tabs drawn the same way (Luan, 2027-01-01: "menos texto mais visual"): the viewers' matches
 * (their titles as a shelf of trophies, how much they win, their average against the crowd's, the draws they played and
 * whom with) and the ranked ones with Luan (the same, against his own numbers in the same matches).
 */
export function MatchesShowcase({ wide, login, disputas, matches, torcida, obras }: { wide: boolean; login: string; disputas: Disputa[]; matches: PlayedMatch[]; torcida: Campanha | null; obras: typeof OBRAS }) {
  const crowd = !!torcida?.participacoes || obras.length > 0
  const [tab, setTab] = useState<"torcida" | "ranqueadas">()
  const value = tab ?? (crowd ? "torcida" : "ranqueadas")
  const both = crowd && matches.length > 0
  const content =
    value === "torcida" && crowd ? (
      <Torcida login={login} disputas={disputas} c={torcida} obras={obras} />
    ) : matches.length ? (
      <Ranqueadas login={login} matches={matches} />
    ) : (
      <EmptyState>{M.none}</EmptyState>
    )
  return (
    <Showcase id="partidas" wide={wide} title={M.title} icon={<GameIcon game={matches[0]?.game ?? "rocket-league"} size={20} />}>
      {both ? (
        <>
          <Tabs
            label={M.title}
            idPrefix="partidas"
            value={value}
            onChange={setTab}
            items={[
              { id: "torcida", label: M.torcida },
              { id: "ranqueadas", label: M.ranked },
            ]}
          />
          <TabPanel idPrefix="partidas" id={value}>
            {content}
          </TabPanel>
        </>
      ) : (
        content
      )}
    </Showcase>
  )
}

const eyebrow = "text-[13px] font-medium tracking-[0.06em] text-muted uppercase"

/** How much they win: the share, big, over wins against losses, and their latest results as squares. */
function Aproveitamento({ wins, total, latest, children }: { wins: number; total: number; latest: boolean[]; children?: ReactNode }) {
  const share = total ? Math.round((100 * wins) / total) : 0
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <p className="text-[13px] text-muted">
          <span className="mr-2 text-4xl leading-none font-medium tracking-[-0.03em] text-klein tabular-nums">{share}%</span>
          {M.winShare}
        </p>
        {children}
      </div>
      <div aria-hidden className="flex h-3 gap-0.5">
        <span className="bg-win" style={{ width: `${share}%` }} />
        <span className="flex-1 bg-loss/30" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[14px] tabular-nums">
        <span className="font-medium text-win">{M.winsN.replace("{n}", number(wins))}</span>
        <Sequencia results={latest} label={M.latest.replace("{n}", String(latest.length)).replace("{w}", String(latest.filter(Boolean).length))} />
        <span className="text-muted">{M.lossesN.replace("{n}", number(total - wins))}</span>
      </div>
    </div>
  )
}

/** A number that stands beside the share: what it is under it. */
function Fact({ n, label }: { n: string; label: string }) {
  return (
    <span className="flex flex-col">
      <span className="text-xl font-semibold text-ink tabular-nums">{n}</span>
      <span className="text-[13px] text-muted">{label}</span>
    </span>
  )
}

function Sizes({ sizes, value, onChange }: { sizes: string[]; value: string | undefined; onChange: (s: string | undefined) => void }) {
  if (sizes.length < 2) return null
  return (
    <div role="group" aria-label={M.sizes} className="flex flex-wrap gap-1.5">
      {[undefined, ...sizes].map((s) => (
        <button
          key={s ?? "todos"}
          type="button"
          aria-pressed={value === s}
          onClick={() => onChange(s)}
          className={cn("cut-sm cut-edge relative border px-2.5 py-1 text-[13px] transition-colors", value === s ? "border-klein bg-klein text-paper" : "border-line-strong text-ink hover:border-klein")}
        >
          {s ?? M.everySize}
        </button>
      ))}
    </div>
  )
}

function More({ total, open, onToggle }: { total: number; open: boolean; onToggle: () => void }) {
  if (total <= FIRST) return null
  return (
    <Button variant="quiet" size="sm" onClick={onToggle} aria-expanded={open}>
      {open ? MUSEU.campeonatos.less : `${MUSEU.campeonatos.all} (${number(total)})`}
    </Button>
  )
}

function Torcida({ login, disputas, c, obras }: { login: string; disputas: Disputa[]; c: Campanha | null; obras: typeof OBRAS }) {
  const [size, setSize] = useState<string>()
  const [open, setOpen] = useState(false)
  const tabuladas = useMemo(() => tabular(disputas), [disputas])
  const all = useMemo(() => passagens(tabuladas, login), [tabuladas, login])
  const d = useMemo(() => desempenho(tabuladas, login, size), [tabuladas, login, size])
  const sizes = [...new Set(all.map((r) => tamanho(r.disputa)))].sort()
  const runs = size ? all.filter((r) => tamanho(r.disputa) === size) : all
  const games = runs.flatMap((r) => r.linha.atuacoes).sort((x, y) => (x.jogo.em ?? 0) - (y.jogo.em ?? 0))
  const wins = games.filter((g) => g.venceu).length
  const address = (disputa: Disputa) => `${museu}#${ancora(disputa)}/${login}`
  const people = useMemo(() => [...(c?.parceiros ?? []).slice(0, 3), ...(c?.rivais ?? []).slice(0, 3)].map((x) => x.login), [c])
  const [fans, setFans] = useState<Fans>(null)
  useEffect(() => {
    if (people.length) loadFans(people).then(setFans, () => setFans({}))
  }, [people])
  return (
    <div className="space-y-8">
      {c && c.titulos.length > 0 && (
        <ul aria-label={M.titlesCount} className="cut flex flex-wrap justify-center gap-x-3 gap-y-3 bg-navy px-4 py-4">
          {c.titulos.map((t) => (
            <li key={t.disputa.id}>
              <Link
                href={address(t.disputa)}
                title={`${t.time.nome} · ${t.resumo}`}
                aria-label={`${M.champion}: ${t.time.nome}, ${t.resumo}, ${dateBR(t.disputa.dia)}`}
                className="flex w-10 flex-col items-center gap-1 text-[12px] text-paper/80 tabular-nums transition-transform hover:-translate-y-0.5 hover:text-paper focus-visible:outline-paper"
              >
                <Trophy className="h-10 w-[30px]" />
                {dateBR(t.disputa.dia)}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {games.length > 0 ? (
        <>
          <div className="space-y-5">
            <Sizes sizes={sizes} value={size} onChange={setSize} />
            <Aproveitamento wins={wins} total={games.length} latest={games.slice(-RUN).map((g) => g.venceu)}>
              <span className="flex gap-6">
                <Fact n={number(runs.length)} label={M.tournaments} />
                <Fact n={number(runs.filter((r) => r.lugar === 1).length)} label={M.titlesCount} />
                <Fact n={number(runs.reduce((n, r) => n + r.linha.mvps, 0))} label={M.mvps} />
              </span>
            </Aproveitamento>
          </div>
          {d.contados > 0 && (
            <div className="space-y-3">
              <h3 className={eyebrow}>{M.perGame}</h3>
              <Versus
                left={login}
                right={<span title={M.crowdTitle}>{M.crowd}</span>}
                rows={MEDIDAS.map((m) => ({ id: m, label: M.measures[m], left: d.porJogo[m], right: d.torcida?.[m] ?? null, show: decimal }))}
              />
            </div>
          )}
          <div className="space-y-3">
            <h3 className={eyebrow}>{M.recordTitle}</h3>
            <ul className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
              {(["gols", "assistencias", "defesas", "pontos"] as const).map((m) => {
                const best = d.recorde[m]
                const inner = (
                  <>
                    <span className="block text-xl font-semibold text-klein tabular-nums">{best ? number(best.valor) : "–"}</span>
                    <span className="block text-[13px] text-muted">{M.measures[m]}</span>
                  </>
                )
                return (
                  <li key={m} className="bg-paper">
                    {best ? (
                      <Link href={address(best.atuacao.disputa)} title={`${nomeDaDisputa(best.atuacao.disputa)}, ${dateBR(best.atuacao.disputa.dia)}`} className="block px-4 py-3 transition-colors hover:bg-klein/[0.06]">
                        {inner}
                      </Link>
                    ) : (
                      <span className="block px-4 py-3">{inner}</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
          <div className="space-y-3">
            <h3 className={eyebrow}>{M.tournaments}</h3>
            <ShowcaseList>
              {runs.slice(0, open ? undefined : FIRST).map(({ disputa, linha, lugar }) => (
                <li key={disputa.id}>
                  <Link href={address(disputa)} className={cn(rowClass, "transition-colors hover:bg-paper")}>
                    <Lugar n={lugar} />
                    <span className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-40">
                      <span className="block truncate font-medium text-klein">{nomeDaDisputa(disputa)}</span>
                      <span className="block text-[13px] text-muted tabular-nums">{dateBR(disputa.dia)}</span>
                    </span>
                    <Sequencia results={linha.atuacoes.map((a) => a.venceu)} label={`${linha.vitorias}–${linha.jogos - linha.vitorias}`} />
                    <Feitos n={linha} className="ml-auto text-ink sm:ml-2" />
                  </Link>
                </li>
              ))}
            </ShowcaseList>
            <More total={runs.length} open={open} onToggle={() => setOpen(!open)} />
          </div>
        </>
      ) : c?.participacoes ? (
        <p className="text-[15px] text-muted">{MUSEU.ranking.participacoes(c.participacoes)}</p>
      ) : null}
      {c && (c.rivais.length > 0 || c.parceiros.length > 0) && (
        <div className="grid gap-6 sm:grid-cols-2">
          <People title={M.partners} list={c.parceiros} fans={fans} />
          <People title={M.rivals} list={c.rivais} fans={fans} />
        </div>
      )}
      {obras.length > 0 && (
        <div className="space-y-3">
          <h3 className={eyebrow}>{M.museum}</h3>
          <ul className="flex flex-wrap gap-2">
            {obras.map((o) => (
              <li key={o.id}>
                <Link href={`${museu}#${o.id}`} className="cut-sm inline-flex items-center gap-2 border border-line px-3 py-1.5 text-[14px] font-medium text-klein hover:bg-klein/[0.05]">
                  <Landmark aria-hidden className="h-4 w-4" />
                  {o.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/** The place they took, as a medal's block: the champion's gold on navy; a dash when nothing decided one. */
function Lugar({ n }: { n: number | null }) {
  const label = n === null ? undefined : MUSEU.campeonatos.place(n)
  return (
    <span title={label} className={cn("cut-sm grid h-9 w-9 shrink-0 place-items-center text-[15px] font-medium tabular-nums", n === 1 ? "bg-navy" : n !== null && n <= 3 ? "bg-klein/15 text-klein" : "bg-klein/[0.06] text-muted")}>
      {n === 1 ? <Trophy className="h-6 w-[18px]" /> : <span aria-hidden>{n === null ? "–" : `${n}º`}</span>}
      {label && <span className="sr-only">{label}</span>}
    </span>
  )
}

/** Whom they played with or against most: their fan, and how many of those games they won as a bar. */
function People({ title, list, fans }: { title: string; list: Confronto[]; fans: Fans }) {
  if (!list.length) return null
  return (
    <div className="min-w-0 space-y-3">
      <h3 className={eyebrow}>{title}</h3>
      <ul className="space-y-3">
        {list.slice(0, 3).map((x) => (
          <li key={x.login} className="flex items-center gap-3">
            <span aria-hidden className="h-12 w-9 shrink-0">
              <FanFigure fans={fans} login={x.login} />
            </span>
            <span className="min-w-0 flex-1 space-y-1.5">
              <span className="flex items-baseline justify-between gap-2 text-[15px]">
                <span className="min-w-0 truncate font-medium">{x.login === CHANNEL ? "Luan" : <ViewerName login={x.login}>{x.nome}</ViewerName>}</span>
                <span className="shrink-0 text-[13px] text-muted tabular-nums" title={M.against.replace("{w}", number(x.vitorias)).replace("{n}", number(x.jogos))}>
                  {x.vitorias}–{x.jogos - x.vitorias}
                </span>
              </span>
              <span aria-hidden className="flex h-1.5 gap-0.5">
                <span className="bg-win" style={{ width: `${(100 * x.vitorias) / x.jogos}%` }} />
                <span className="flex-1 bg-loss/30" />
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const RANKED: (keyof PlayerStats)[] = ["goals", "assists", "saves", "shots", "touches", "demos", "score"]
const mean = (list: PlayerStats[], k: keyof PlayerStats) => (list.length ? list.reduce((n, s) => n + s[k], 0) / list.length : 0)

/** The ranked matches with Luan: how much they win together, the points it gave, and each one's average in the same matches. */
function Ranqueadas({ login, matches }: { login: string; matches: PlayedMatch[] }) {
  const [mode, setMode] = useState<string>()
  const [open, setOpen] = useState(false)
  // Valorant's are archived and have no numbers of theirs: they stay in the list alone.
  const rl = matches.filter((m) => m.game === "rocket-league")
  const modes = [...new Set(rl.map((m) => m.label))].sort()
  const list = mode ? rl.filter((m) => m.label === mode) : matches
  const counted = mode ? list : rl
  const pairs = counted.filter((m) => m.deles && m.meus)
  const points = counted.reduce((n, m) => n + (m.points ?? 0), 0)
  return (
    <div className="space-y-8">
      {counted.length > 0 && (
        <div className="space-y-5">
          <Sizes sizes={modes} value={mode} onChange={setMode} />
          <Aproveitamento wins={counted.filter((m) => m.result === "win").length} total={counted.length} latest={counted.slice(0, RUN).reverse().map((m) => m.result === "win")}>
            <span className="flex gap-6">
              <Fact n={number(counted.length)} label={M.title} />
              <Fact n={`${points > 0 ? "+" : points < 0 ? "−" : ""}${number(Math.abs(points))}`} label={M.pointsTogether} />
            </span>
          </Aproveitamento>
        </div>
      )}
      {pairs.length > 0 && (
        <div className="space-y-3">
          <h3 className={eyebrow}>{M.perMatch}</h3>
          <Versus
            left={login}
            right={M.me}
            rows={RANKED.map((k) => ({ id: k, label: M.rankedMeasures[k], left: mean(pairs.map((m) => m.deles!), k), right: mean(pairs.map((m) => m.meus!), k), show: decimal }))}
          />
        </div>
      )}
      <div className="space-y-3">
        <ShowcaseList>
          {list.slice(0, open ? undefined : FIRST).map((m) => (
            <li key={`${m.game}-${m.id}`} className={cn(rowClass, "flex-nowrap")}>
              <Badge tone={m.result === "win" ? "win" : m.result === "loss" ? "loss" : "soft"} className="min-w-10 shrink-0 justify-center py-1 text-[13px] tabular-nums">
                {m.score ? m.score.join("–") : m.result === "win" ? M.win : m.result === "loss" ? M.loss : M.draw}
              </Badge>
              <span className="min-w-0 flex-1 truncate text-[13px] text-muted tabular-nums">
                <span className="block text-ink sm:inline">{m.label}</span>
                <span className="hidden sm:inline"> · </span>
                <span className="block sm:inline">{dateBR(m.date)}</span>
              </span>
              {m.deles && <Feitos n={{ gols: m.deles.goals, assistencias: m.deles.assists, defesas: m.deles.saves }} className="text-ink" />}
              {m.live ? (
                <Link href={`${livePath(m.live.date)}#t=${m.live.at}`} aria-label={`${M.watch}: ${m.label} · ${dateBR(m.date)}`} title={M.watch} className="cut-sm grid h-8 w-8 shrink-0 place-items-center text-klein transition-colors hover:bg-klein hover:text-paper">
                  <Play aria-hidden className="h-4 w-4" />
                </Link>
              ) : (
                <span aria-hidden className="w-8 shrink-0" />
              )}
            </li>
          ))}
        </ShowcaseList>
        <More total={list.length} open={open} onToggle={() => setOpen(!open)} />
      </div>
    </div>
  )
}
