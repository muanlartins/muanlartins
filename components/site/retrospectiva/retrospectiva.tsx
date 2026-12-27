"use client"

import { ArrowRight, ArrowUpRight, Download, RotateCcw, Share2, Trophy } from "lucide-react"
import Link from "next/link"
import Script from "next/script"
import { Fragment, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react"
import { useDecember } from "@/components/site/december"
import { Torcedor3D } from "@/components/site/fan/torcedor-3d"
import { PageIntro } from "@/components/site/page-intro"
import { fazerCartao, nomeDoArquivo, type Tile } from "@/components/site/retrospectiva/cartao"
import { Barra, Blocos, Caixa, Eyebrow, fill, Gigante, Linha, Num, Posicao, sobe, Torcida, Unidade } from "@/components/site/retrospectiva/pecas"
import { Story, type Slide, type Tom } from "@/components/site/retrospectiva/story"
import { dateBR, number } from "@/components/site/viewer/viewer-card"
import { Button, EmptyState, ErrorLine, Lattice, Skeleton, StandStrip } from "@/components/site/ui"
import { channel } from "@/content/channel"
import { ABERTA, ANO, CONGELADA, retrospectiva as T } from "@/content/retrospectiva"
import { loadDuelist, loadDuels, type Duelist } from "@/lib/duelo"
import { loadRacer, loadRaces, type Racer } from "@/lib/corrida"
import { keptMe, keptMeRaw, loadAudience, onMeChange, viewersOf, type RawViewer, type Sigma, type Viewer } from "@/lib/profile"
import { hoursOf, placeBy, RETRO_CANAL, topShare, type CanalAno } from "@/lib/retrospectiva"
import { localize } from "@/lib/site"
import { CHANNEL } from "@/lib/twitch"
import { cn } from "@/lib/utils"
import { isLogin, loadLook, loadPerson, loadViewerData, viewerPath, type Look, type Person, type ViewerData } from "@/lib/viewer"

const S = T.slides
const classes = localize(channel.minijogos).yours.classes as Record<string, { name: string }>
/** "1 lives" → "1 live", for the few lines where one is possible. */
const um = (n: number, plural: string, singular: string) => (n === 1 ? singular : plural)

/** `?previa` on the address: Luan's look before it's out. */
const lerPrevia = () => new URLSearchParams(location.search).has("previa")
const nada = () => () => {}

interface Dados {
  /** How many have fought a duel, run a race: the rankings' size. */
  duelistas: number | null
  corredores: number | null
  person: Person | null
  duels: Duelist | null
  races: Racer | null
  audience: Viewer[] | null
  duelsTotal: number | null
  racesTotal: number | null
  data: ViewerData
  look: Look | null
  /** The channel's year as it was kept, once the numbers are frozen. */
  canal?: CanalAno
}

/** How many dedications the Σ API keeps per viewer (infra/sigma/dedicatorias.mjs). */
const DEDICATORIAS_MAX = 60

const settled = <T,>(r: PromiseSettledResult<T>) => (r.status === "fulfilled" ? r.value : null)

/** What scripts/congelar_retrospectiva.mjs kept: everyone's in geral.json, one viewer's in <login>.json. */
interface Geral {
  pessoas: RawViewer[]
  duelos: { total: number; duelistas: number }
  corridas: { total: number; corredores: number }
  dados: ViewerData
  canal: CanalAno
}
async function carregarCongelada(login: string): Promise<Dados | null> {
  const ler = async <V,>(nome: string): Promise<V | null> => {
    const r = await fetch(`/retrospectiva-${ANO}/${nome}.json`)
    if (r.status === 404 || r.status === 403) return null
    if (!r.ok) throw new Error(String(r.status))
    return r.json()
  }
  const [geral, dela, look] = await Promise.all([
    ler<Geral>("geral").catch(() => null),
    ler<Pick<Dados, "person" | "duels" | "races">>(login).catch(() => undefined),
    loadLook(login).catch(() => null),
  ])
  if (!geral || dela === undefined) return null
  return {
    // Whoever has no file never watched that year.
    ...(dela ?? { person: { login, stats: null, primeira: null, dedicatorias: [] }, duels: null, races: null }),
    audience: viewersOf(geral.pessoas),
    duelsTotal: geral.duelos.total,
    racesTotal: geral.corridas.total,
    duelistas: geral.duelos.duelistas,
    corredores: geral.corridas.corredores,
    data: geral.dados,
    look,
    canal: geral.canal,
  }
}

async function carregar(login: string): Promise<Dados | null> {
  if (CONGELADA) return carregarCongelada(login)
  const [person, duels, races, audience, duelsAll, racesAll, data, look] = await Promise.allSettled([
    loadPerson(login),
    loadDuelist(login),
    loadRacer(login),
    loadAudience(),
    loadDuels(),
    loadRaces(),
    loadViewerData(),
    loadLook(login),
  ])
  // Without the Σ API there's no year to tell.
  const p = settled(person)
  if (!p) return null
  return {
    person: p,
    duels: settled(duels),
    races: settled(races),
    audience: settled(audience),
    duelsTotal: settled(duelsAll)?.total ?? null,
    racesTotal: settled(racesAll)?.total ?? null,
    duelistas: settled(duelsAll)?.duelistas ?? null,
    corredores: settled(racesAll)?.corredores ?? null,
    data: settled(data) ?? { ideias: {}, partidas: {} },
    look: settled(look),
  }
}

/**
 * Someone's Retrospectiva: the channel's year in a few slides, then theirs (since when, hours, their run, Σ, duels,
 * races, their moments), ending on the share image. Everything about them is read in the browser, as their page is,
 * so it follows the lives until the year ends; the channel's comes with the page (or /retrospectiva/canal.json).
 * Until it's out (ABERTA), it shows only with `?previa` or to the channel.
 */
export function Retrospectiva({ login: given, canal: dado }: { login: string; canal?: CanalAno }) {
  const login = given.toLowerCase()
  const previa = useSyncExternalStore(nada, lerPrevia, () => false)
  const eu = useSyncExternalStore(onMeChange, keptMeRaw, () => null)
  const canalLogado = keptMe(eu)?.login === CHANNEL
  const aberta = ABERTA || previa || canalLogado

  // The channel's year: null while it loads, false when it couldn't (its slides are left out).
  const [canal, setCanal] = useState<CanalAno | null | false>(dado ?? null)
  const [dados, setDados] = useState<Dados | null | undefined>(undefined)
  const [Sig, setSig] = useState<Sigma | null>(null)

  const buscar = useCallback(() => {
    setDados(undefined)
    carregar(login).then(setDados)
  }, [login])

  useEffect(() => {
    if (!aberta || !isLogin(login)) return
    carregar(login).then(setDados)
    if (!dado)
      fetch(RETRO_CANAL)
        .then((r): Promise<CanalAno | false> | false => (r.ok ? (r.json() as Promise<CanalAno>) : false))
        .then(setCanal, () => setCanal(false))
  }, [aberta, login, dado])

  if (!isLogin(login)) return <ErrorLine>{T.notLogin}</ErrorLine>
  if (!aberta)
    return (
      <div className="space-y-12">
        <PageIntro title={T.title} description={T.description} />
        <EmptyState>{T.soon}</EmptyState>
      </div>
    )

  return (
    <>
      {/* The page's title is the story's own: said to screen readers only. */}
      <h1 className="sr-only">{`${login} · ${T.title}`}</h1>
      <Script src="/stream/sigma.js" onReady={() => setSig(window.Sigma ?? null)} />
      {dados === undefined || canal === null ? (
        <Carregando />
      ) : dados === null ? (
        <ErrorLine onRetry={buscar}>{T.loadError}</ErrorLine>
      ) : (
        <Telas login={login} canal={dados.canal ?? canal} dados={dados} Sig={Sig} />
      )}
    </>
  )
}

function Carregando() {
  return (
    <div className="cut relative mx-auto aspect-[9/16] w-full max-w-[min(100%,calc((100svh-8rem)*9/16))] overflow-hidden bg-klein">
      <Lattice />
      <p role="status" className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[17px] text-paper">
        {T.loading}
      </p>
      <Skeleton className="absolute inset-x-6 top-4 h-1 bg-paper/30" />
    </div>
  )
}

/** Their fan at the slide's foot, on the stand's strip. */
function Fan({ login, look, ativa, tipo = "festa", className }: { login: string; look: Look | null; ativa: boolean; tipo?: "festa" | "pula" | "danca"; className?: string }) {
  return (
    <div className={cn("relative -mx-6 -mb-7 mt-auto h-[44%] shrink-0 sm:-mx-8", className)} aria-hidden>
      <Torcedor3D aparencia={look?.aparencia ?? null} login={login} momento={ativa ? { tipo, atraso: 400 } : null} className="h-full w-full" />
      <StandStrip height={20} className="bg-navy" />
    </div>
  )
}

/** A slide's body: its pieces spread down the card, the eyebrow on top. */
function Tela({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-1 flex-col justify-between gap-[4cqw]", className)}>{children}</div>
}
/** Pieces kept together inside a `Tela`. */
function Grupo({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-[2.5cqw]", className)}>{children}</div>
}

/** Where someone stands, if they're in the crowd at all and it's worth saying (the top half). */
type Lugar = { place: number; of: number }
const vale = (p: Lugar | null): p is Lugar => !!p && p.of > 1 && p.place <= Math.max(3, Math.ceil(p.of / 2))
/** Their chip on the last slide and the image: "1º em Σ", "Top 5% em horas"; only the strong ones. */
function selo(p: Lugar | null, em: string): string | null {
  if (!p || p.of < 4) return null
  if (p.place <= 3) return `${p.place}º ${em}`
  const share = topShare(p)
  return share && share <= 10 ? `${T.place.top} ${share}% ${em}` : null
}

function Telas({ login, canal, dados, Sig }: { login: string; canal: CanalAno | false; dados: Dados; Sig: Sigma | null }) {
  const { person, duels, races, audience, look, data } = dados
  const stats = person?.stats ?? null
  const ideas = data.ideias[login] ?? []
  const matches = (data.partidas[login] ?? []).filter((m) => m.date.startsWith(`${ANO}-`))
  const dedications = (person?.dedicatorias ?? []).filter((d) => d.em.startsWith(`${ANO}-`))
  const longest = (person?.assistidas ?? []).reduce<{ dia: string; minutos: number } | null>((best, w) => (!best || w.minutos > best.minutos ? w : best), null)
  const others = (audience ?? []).filter((v) => v.login !== CHANNEL)
  const hoursPlace = placeBy(others, login, (s) => s.minutos)
  const sigmaPlace = placeBy(others, login, (s) => s.sigma)
  const duelPlace = duels?.posicao && dados.duelistas ? { place: duels.posicao, of: dados.duelistas } : null
  const racePlace = races?.posicao && dados.corredores ? { place: races.posicao, of: dados.corredores } : null
  const rank = stats && Sig ? Sig.ranque(stats.sigma, "pt", "rocket-league") : null
  const favorite = duels ? Object.entries(duels.classes).sort((a, b) => b[1].partidas - a[1].partidas)[0] : undefined

  const selos = [
    selo(hoursPlace, S.end.in.hours),
    selo(sigmaPlace, S.end.in.sigma),
    selo(duelPlace, S.end.in.duels),
    selo(racePlace, S.end.in.races),
  ].filter((x): x is string => !!x)

  const tiles: Tile[] = useMemo(() => {
    if (!stats) return []
    const t: Tile[] = [
      { value: number(hoursOf(stats.minutos)), label: T.card.hours },
      { value: number(stats.lives), label: T.card.lives },
      { value: number(stats.sigma), label: T.card.sigma, icon: rank?.emblema },
      { value: number(stats.recorde), label: T.card.streak },
    ]
    if (duels?.partidas) t.push({ value: number(duels.vitorias), label: T.card.duels })
    if (races?.corridas) t.push({ value: number(races.corridas), label: T.card.races })
    return t
  }, [stats, duels, races, rank])

  const slides: Slide[] = []
  const add = (id: string, tom: Tom, render: Slide["render"], fica?: boolean) => slides.push({ id, tom, render, fica })

  add("intro", "klein", (ativa) => (
    <Tela className="justify-start">
      <Grupo>
        <Eyebrow>{S.intro.eyebrow}</Eyebrow>
        <Gigante texto={String(ANO)} ocupa={90} max={80}>
          {ANO}
        </Gigante>
        <h2 {...sobe(2)} className="retro-in mt-[2cqw] text-[clamp(24px,9cqw,44px)] leading-[1.02] font-semibold tracking-[-0.03em] break-words">
          {fill(S.intro.title, { login })}
        </h2>
        <Linha i={3}>{S.intro.line}</Linha>
      </Grupo>
      <Fan login={login} look={look} ativa={ativa} tipo="pula" />
    </Tela>
  ))

  if (canal) {
    const maisJogado = Math.max(1, ...canal.jogos.map((g) => g.lives))
    add("lives", "klein", (ativa) => (
      <Tela>
        <Eyebrow>{S.lives.eyebrow}</Eyebrow>
        <Grupo>
          <Gigante texto={number(canal.lives)}>
            <Num value={canal.lives} ativa={ativa} />
          </Gigante>
          <Unidade>{S.lives.unit}</Unidade>
          <Linha i={3}>{fill(S.lives.hours, { n: canal.horas })}</Linha>
        </Grupo>
        <Grupo>
          <Eyebrow i={4}>{S.lives.games}</Eyebrow>
          {canal.jogos.slice(0, 4).map((g, k) => (
            <Barra key={g.name} rotulo={g.name} valor={number(g.lives)} parte={g.lives} de={maisJogado} i={5 + k} />
          ))}
        </Grupo>
      </Tela>
    ))
  }

  if (canal && canal.ranqueadas) {
    const r = canal.ranqueadas
    const subiu = r.de?.points != null && r.ate?.points != null ? r.ate.points - r.de.points : null
    add("ranqueadas", "navy", (ativa) => (
      <Tela>
        <Eyebrow>{S.ranked.eyebrow}</Eyebrow>
        {r.de && r.ate && (
          <div {...sobe(1)} className="retro-in flex items-end justify-between gap-[2cqw]">
            {[r.de, r.ate].map((rank, k) => (
              <Fragment key={k}>
                {k === 1 && <ArrowUpRight aria-hidden className="mb-[12cqw] h-[12cqw] w-[12cqw] shrink-0 text-(--acc)" strokeWidth={2.25} />}
                <div className={cn("flex flex-col items-center text-center", k === 0 ? "w-[28%] opacity-60" : "w-[46%]")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={rank.icon} alt="" className={cn("w-full", k === 1 && "retro-stamp")} style={{ "--i": 3 } as CSSProperties} />
                  <span className={cn("mt-[2cqw] leading-tight font-semibold", k === 0 ? "text-[4.4cqw]" : "text-[6.4cqw]")}>{rank.name}</span>
                  {rank.points != null && <span className="text-[3.8cqw] text-(--acc)">{fill(S.ranked.points, { n: rank.points })}</span>}
                </div>
              </Fragment>
            ))}
          </div>
        )}
        {subiu != null && subiu > 0 && (
          <Grupo>
            <Gigante texto={`+${number(subiu)}`} i={2} max={40}>
              +<Num value={subiu} ativa={ativa} />
            </Gigante>
            <Unidade i={3}>{fill(S.ranked.climb, { mode: r.modo })}</Unidade>
          </Grupo>
        )}
        <Grupo>
          <div className="flex gap-[2cqw]">
            <Caixa i={4} valor={number(r.partidas)} rotulo={S.ranked.matches} />
            <Caixa i={5} valor={number(r.vitorias)} rotulo={S.ranked.wins} />
            <Caixa i={6} valor={`${Math.round((r.vitorias / Math.max(1, r.partidas)) * 100)}%`} rotulo={S.ranked.rate} />
          </div>
          <Linha i={7} className="text-[clamp(13px,4.2cqw,18px)]">
            {[r.pico != null && fill(S.ranked.peak, { n: r.pico }), canal.museu > 0 && fill(S.ranked.museum, { n: canal.museu })].filter(Boolean).join(" · ")}
          </Linha>
        </Grupo>
      </Tela>
    ))
  }

  if (others.length) {
    const meuLugar = hoursPlace ? hoursPlace.place - 1 : undefined
    const colunas = others.length > 160 ? 18 : others.length > 90 ? 13 : 10
    add("torcida", "klein", (ativa) => (
      <Tela>
        <Eyebrow>{S.crowd.eyebrow}</Eyebrow>
        <Grupo>
          <Gigante texto={number(others.length)} max={50}>
            <Num value={others.length} ativa={ativa} />
          </Gigante>
          <Unidade>{S.crowd.unit}</Unidade>
        </Grupo>
        <Grupo>
          <Blocos total={Math.min(others.length, colunas * 12)} colunas={colunas} destaque={meuLugar} i={3} />
          {meuLugar != null && meuLugar < colunas * 12 && <Linha i={4}>{S.crowd.you}</Linha>}
        </Grupo>
        {(dados.duelsTotal || dados.racesTotal) && (
          <div className="flex gap-[2cqw]">
            {dados.duelsTotal ? <Caixa i={5} valor={number(dados.duelsTotal)} rotulo={S.crowd.duels} /> : null}
            {dados.racesTotal ? <Caixa i={6} valor={number(dados.racesTotal)} rotulo={S.crowd.races} /> : null}
          </div>
        )}
      </Tela>
    ))
  }

  if (!stats || !stats.lives) {
    add(
      "nenhuma",
      "klein",
      (ativa) => (
        <Tela className="justify-start">
          <Grupo>
            <Eyebrow>{S.since.eyebrow}</Eyebrow>
            <h2 {...sobe(1)} className="retro-in text-[clamp(28px,11cqw,52px)] leading-[1.02] font-semibold tracking-[-0.03em]">
              {S.none.title}
            </h2>
            <Linha i={2}>{S.none.line}</Linha>
          </Grupo>
          <Fan login={login} look={look} ativa={ativa} />
        </Tela>
      ),
      true,
    )
    return <Story slides={slides} />
  }

  add("desde", "paper", (ativa) => (
    <Tela className="justify-start">
      <Grupo>
        <Eyebrow>{S.since.eyebrow}</Eyebrow>
        {person?.primeira ? (
          <>
            <Unidade i={1}>{S.since.title}</Unidade>
            <Gigante texto={dateBR(person.primeira)} i={2} max={52}>
              {dateBR(person.primeira)}
            </Gigante>
          </>
        ) : (
          <h2 {...sobe(1)} className="retro-in text-[clamp(28px,11cqw,52px)] leading-[1.02] font-semibold tracking-[-0.03em]">
            {S.since.start}
          </h2>
        )}
        <Linha i={3} className="mt-[2cqw]">
          {um(stats.lives, fill(S.since.lives, { n: stats.lives }), "1 live comigo")}
        </Linha>
      </Grupo>
      <Fan login={login} look={look} ativa={ativa} tipo="danca" />
    </Tela>
  ))

  const horas = hoursOf(stats.minutos)
  add("horas", "navy", (ativa) => (
    <Tela>
      <Eyebrow>{S.hours.eyebrow}</Eyebrow>
      <Grupo>
        <Gigante texto={number(horas)} max={56}>
          <Num value={horas} ativa={ativa} />
        </Gigante>
        <Unidade>{um(horas, S.hours.unit, "hora comigo")}</Unidade>
      </Grupo>
      {vale(hoursPlace) && (
        <Grupo>
          <Posicao {...hoursPlace} primeiro={S.hours.first} top={S.hours.top} i={3} />
          <Torcida valores={others.map((v) => v.minutos)} meu={stats.minutos} place={hoursPlace.place} i={4} />
        </Grupo>
      )}
      <Grupo>
        {longest && longest.minutos >= 30 && <Linha i={5}>{fill(S.hours.longest, { n: duracao(longest.minutos), date: dateBR(longest.dia) })}</Linha>}
        {stats.minutos >= 10 && <Linha i={6}>{fill(S.hours.matches, { n: Math.floor(stats.minutos / 5) })}</Linha>}
      </Grupo>
    </Tela>
  ))

  if (stats.recorde >= 2) {
    const mostrados = Math.min(stats.recorde, 60)
    add("sequencia", "klein", (ativa) => (
      <Tela>
        <Eyebrow>{S.streak.eyebrow}</Eyebrow>
        <Grupo>
          <Gigante texto={number(stats.recorde)}>
            <Num value={stats.recorde} ativa={ativa} />
          </Gigante>
          <Unidade>{S.streak.unit}</Unidade>
        </Grupo>
        <Blocos total={mostrados} colunas={mostrados <= 10 ? Math.max(5, mostrados) : 10} i={3} />
        <Grupo>
          <Linha i={4}>{S.streak.line}</Linha>
          {stats.sequencia >= 2 && stats.sequencia < stats.recorde && <Linha i={5}>{fill(S.streak.now, { n: stats.sequencia })}</Linha>}
        </Grupo>
      </Tela>
    ))
  }

  add("sigma", "navy", (ativa) => (
    <Tela>
      <Eyebrow>{S.sigma.eyebrow}</Eyebrow>
      <Grupo>
        {rank && (
          <div {...sobe(1)} className="retro-in flex items-center gap-[4cqw]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={rank.emblema} alt="" className="retro-stamp h-[24cqw] w-[24cqw]" style={{ "--i": 2 } as CSSProperties} />
            <span className="text-[clamp(22px,9cqw,42px)] leading-none font-semibold tracking-[-0.03em]">{rank.nome}</span>
          </div>
        )}
        <Gigante texto={`${number(stats.sigma)} Σ`} i={2} max={46}>
          <Num value={stats.sigma} ativa={ativa} />
          <span className="ml-[0.12em] text-[0.5em] text-(--acc)">Σ</span>
        </Gigante>
      </Grupo>
      {vale(sigmaPlace) && (
        <Grupo>
          <Posicao {...sigmaPlace} primeiro={S.sigma.first} top={S.sigma.top} i={3} />
          <Torcida valores={others.map((v) => v.sigma)} meu={stats.sigma} place={sigmaPlace.place} i={4} />
        </Grupo>
      )}
    </Tela>
  ))

  if (duels?.partidas) {
    const arma = favorite && classes[favorite[0]]?.name
    add("duelos", "klein", (ativa) => (
      <Tela>
        <Eyebrow>{S.duels.eyebrow}</Eyebrow>
        <Grupo>
          <Gigante texto={number(duels.vitorias)} max={56}>
            <Num value={duels.vitorias} ativa={ativa} />
          </Gigante>
          <Unidade>{um(duels.vitorias, S.duels.unit, "vitória")}</Unidade>
          <Linha i={3}>{fill(S.duels.line, { n: duels.partidas })}</Linha>
        </Grupo>
        <Grupo>
          <Barra rotulo={S.duels.won} valor={`${Math.round((duels.vitorias / duels.partidas) * 100)}%`} parte={duels.vitorias} de={duels.partidas} i={4} />
          {arma && (
            <div {...sobe(5)} className="retro-in flex items-baseline justify-between gap-[3cqw] border-t border-(--fio)/30 pt-[2.5cqw]">
              <span className="text-[clamp(13px,4.2cqw,18px)] font-medium opacity-85">{S.duels.weapon}</span>
              <span className="text-[clamp(22px,9cqw,40px)] leading-none font-semibold tracking-[-0.03em]">{arma}</span>
            </div>
          )}
        </Grupo>
        {vale(duelPlace) && <Posicao {...duelPlace} primeiro={S.duels.first} top={S.duels.top} i={6} />}
      </Tela>
    ))
  }

  if (races?.corridas) {
    add("corridas", "navy", (ativa) => (
      <Tela>
        <Eyebrow>{S.races.eyebrow}</Eyebrow>
        <Grupo>
          <Gigante texto={number(races.corridas)} max={56}>
            <Num value={races.corridas} ativa={ativa} />
          </Gigante>
          <Unidade>{um(races.corridas, S.races.unit, "corrida")}</Unidade>
        </Grupo>
        <div className="flex gap-[2cqw]">
          <Caixa i={3} valor={number(races.vitorias)} rotulo={um(races.vitorias, S.races.wins, "vitória")} destaque={races.vitorias > 0}>
            {races.vitorias > 0 && <Trophy aria-hidden className="h-[6cqw] w-[6cqw] text-ouro" />}
          </Caixa>
          <Caixa i={4} valor={number(races.podios)} rotulo={um(races.podios, S.races.podiums, "pódio")} />
          {races.melhor && <Caixa i={5} valor={`${races.melhor}º`} rotulo={S.races.best} />}
        </div>
        {vale(racePlace) && <Posicao {...racePlace} primeiro={S.races.first} top={S.races.top} i={6} />}
      </Tela>
    ))
  }

  // The Σ API keeps the latest DEDICATORIAS_MAX of each viewer's: at the cap, there were at least that many.
  const capped = (person?.dedicatorias.length ?? 0) >= DEDICATORIAS_MAX
  const moments = [
    [dedications.length, S.moments.dedications, capped],
    [ideas.length, S.moments.ideas, false],
    [matches.length, S.moments.matches, false],
  ].filter(([n]) => (n as number) > 0) as [number, string, boolean][]
  if (moments.length) {
    add("momentos", "paper", (ativa) => (
      <Tela>
        <Eyebrow>{S.moments.eyebrow}</Eyebrow>
        <div className="flex flex-1 flex-col justify-center gap-[4cqw]">
          {moments.map(([n, label, mais], k) => (
            <div key={label} {...sobe(1 + k * 2)} className="retro-in cut flex items-end justify-between gap-[4cqw] bg-klein px-[5cqw] py-[6cqw] text-paper">
              <span className="text-[clamp(16px,5.4cqw,24px)] leading-tight font-semibold">{label}</span>
              <span className="text-[clamp(44px,22cqw,104px)] leading-[0.8] font-semibold tracking-[-0.05em] tabular-nums">
                <Num value={n} ativa={ativa} atraso={300 + k * 220} />
                {mais && "+"}
              </span>
            </div>
          ))}
        </div>
      </Tela>
    ))
  }

  add("fim", "klein", (_, ir) => <Fim login={login} look={look} tiles={tiles} selos={selos} again={() => ir(0)} />, true)

  return <Story slides={slides} />
}

/** Minutes as "3h12" or "48 min". */
const duracao = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m} min`)

/** The end: their best places as chips, their year in tiles, the image to share, their page, and from the start again. */
function Fim({ login, look, tiles, selos, again }: { login: string; look: Look | null; tiles: Tile[]; selos: string[]; again: () => void }) {
  const natal = useDecember()
  const [estado, setEstado] = useState<"parado" | "fazendo" | "erro">("parado")
  const podeCompartilhar = typeof navigator !== "undefined" && "canShare" in navigator

  async function imagem(compartilhar: boolean) {
    setEstado("fazendo")
    try {
      const blob = await fazerCartao({ quem: { aparencia: look?.aparencia ?? null, login, natal }, login, tiles, selos })
      const arquivo = new File([blob], nomeDoArquivo(login), { type: "image/png" })
      if (compartilhar && navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: T.title }).catch(() => {})
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = arquivo.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 10_000)
      }
      setEstado("parado")
    } catch {
      setEstado("erro")
    }
  }

  const botao = "pointer-events-auto cut-sm inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[15px] font-medium transition-colors"
  return (
    <Tela>
      <Grupo>
        <Eyebrow>{S.end.eyebrow}</Eyebrow>
        <h2 {...sobe(1)} className="retro-in text-[clamp(26px,10cqw,48px)] leading-[1.02] font-semibold tracking-[-0.03em]">
          {S.end.thanks}
        </h2>
      </Grupo>
      {selos.length > 0 && (
        <ul className="flex flex-wrap gap-[2cqw]">
          {selos.map((t, k) => (
            <li
              key={t}
              {...sobe(2 + k)}
              className={cn("retro-in cut-sm px-[3cqw] py-[1.5cqw] text-[clamp(13px,4.4cqw,19px)] font-semibold", t.startsWith("1º") ? "bg-ouro text-navy" : "bg-paper text-klein")}
            >
              {t}
            </li>
          ))}
        </ul>
      )}
      <dl className="grid grid-cols-2 gap-[2cqw]">
        {tiles.map((t, k) => (
          <div key={t.label} {...sobe(3 + k)} className="retro-in cut bg-navy/55 px-[4cqw] py-[3cqw]">
            <dt className="text-[clamp(12px,3.6cqw,15px)] font-medium text-klein-claro">{t.label}</dt>
            <dd className="mt-[1cqw] flex items-center gap-[2cqw] text-[clamp(22px,9cqw,40px)] leading-none font-semibold tracking-[-0.03em] tabular-nums">
              {t.icon && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.icon} alt="" className="h-[8cqw] w-[8cqw]" />
              )}
              {t.value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="space-y-2">
        <button type="button" disabled={estado === "fazendo"} onClick={() => imagem(podeCompartilhar)} className={cn(botao, "w-full bg-paper text-navy hover:bg-paper/85 disabled:opacity-60")}>
          {podeCompartilhar ? <Share2 aria-hidden className="h-4 w-4" /> : <Download aria-hidden className="h-4 w-4" />}
          {estado === "fazendo" ? S.end.making : podeCompartilhar ? S.end.share : S.end.download}
        </button>
        {estado === "erro" && (
          <p role="alert" className="text-[13px] text-paper">
            {S.end.failed}
          </p>
        )}
        <div className="flex gap-2">
          {podeCompartilhar && (
            <button type="button" disabled={estado === "fazendo"} onClick={() => imagem(false)} className={cn(botao, "flex-1 bg-paper/10 ring-1 ring-paper/25 ring-inset hover:bg-paper/20")}>
              <Download aria-hidden className="h-4 w-4" />
              {S.end.download}
            </button>
          )}
          <Link href={viewerPath(login)} className={cn(botao, "flex-1 bg-paper/10 ring-1 ring-paper/25 ring-inset hover:bg-paper/20")}>
            {S.end.page}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </div>
        <Button variant="quiet" className="pointer-events-auto text-paper" onClick={again} icon={<RotateCcw aria-hidden className="h-4 w-4" />}>
          {S.end.again}
        </Button>
      </div>
    </Tela>
  )
}
