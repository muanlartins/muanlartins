"use client"

import { ArrowRight, Download, RotateCcw, Share2 } from "lucide-react"
import Link from "next/link"
import Script from "next/script"
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react"
import { useDecember } from "@/components/site/december"
import { Torcedor3D } from "@/components/site/fan/torcedor-3d"
import { PageIntro } from "@/components/site/page-intro"
import { fazerCartao, nomeDoArquivo, type Tile } from "@/components/site/retrospectiva/cartao"
import { Story, type Slide } from "@/components/site/retrospectiva/story"
import { dateBR, number } from "@/components/site/viewer/viewer-card"
import { Button, EmptyState, ErrorLine, Lattice, Skeleton, StandStrip } from "@/components/site/ui"
import { channel } from "@/content/channel"
import { ABERTA, ANO, retrospectiva as T } from "@/content/retrospectiva"
import { loadDuelist, loadDuels, type Duelist } from "@/lib/duelo"
import { loadRacer, loadRaces, type Racer } from "@/lib/corrida"
import { keptMe, keptMeRaw, loadAudience, onMeChange, type Sigma, type Viewer } from "@/lib/profile"
import { hoursOf, placeBy, RETRO_CANAL, topShare, type CanalAno } from "@/lib/retrospectiva"
import { localize } from "@/lib/site"
import { CHANNEL } from "@/lib/twitch"
import { cn } from "@/lib/utils"
import { isLogin, loadLook, loadPerson, loadViewerData, viewerPath, type Look, type Person, type ViewerData } from "@/lib/viewer"

const S = T.slides
const classes = localize(channel.minijogos).yours.classes as Record<string, { name: string }>
const fill = (line: string, values: Record<string, string | number>) =>
  line.replace(/\{(\w+)\}/g, (_, k: string) => (k in values ? (typeof values[k] === "number" ? number(values[k] as number) : String(values[k])) : `{${k}}`))
/** "1 lives" → "1 live", for the few lines where one is possible. */
const um = (n: number, plural: string, singular: string) => (n === 1 ? singular : plural)

/** `?previa` on the address: Luan's look before it's out. */
const lerPrevia = () => new URLSearchParams(location.search).has("previa")
const nada = () => () => {}

interface Dados {
  person: Person | null
  duels: Duelist | null
  races: Racer | null
  audience: Viewer[] | null
  duelsTotal: number | null
  racesTotal: number | null
  data: ViewerData
  look: Look | null
}

/** How many dedications the Σ API keeps per viewer (infra/sigma/dedicatorias.mjs). */
const DEDICATORIAS_MAX = 60

const settled = <T,>(r: PromiseSettledResult<T>) => (r.status === "fulfilled" ? r.value : null)

async function carregar(login: string): Promise<Dados | null> {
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
        <Telas login={login} canal={canal} dados={dados} Sig={Sig} />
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

/* The pieces every slide is made of: the eyebrow, a big number with its unit, a line. */
function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[12px] font-medium tracking-[0.12em] text-klein-claro uppercase">{children}</p>
}
function Big({ value, unit }: { value: string; unit?: string }) {
  return (
    <p className="mt-3 leading-none">
      <span className="block text-[clamp(3rem,26cqw,8rem)] font-semibold tracking-[-0.03em]">{value}</span>
      {unit && <span className="mt-2 block text-[clamp(1.25rem,7cqw,2rem)] font-medium tracking-[-0.02em]">{unit}</span>}
    </p>
  )
}
function Lines({ lines }: { lines: unknown[] }) {
  // Lines left out come as false, null, undefined or 0.
  const shown = lines.filter((l): l is string => typeof l === "string" && l !== "")
  if (!shown.length) return null
  return (
    <ul className="mt-6 space-y-2 text-[clamp(1rem,5cqw,1.25rem)] leading-snug text-paper/90">
      {shown.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  )
}
/** Their fan at the slide's foot, on the stand's strip. */
function Fan({ login, look, ativa, tipo = "festa" }: { login: string; look: Look | null; ativa: boolean; tipo?: "festa" | "pula" | "danca" }) {
  return (
    <div className="relative mt-auto -mx-6 h-[42%] sm:-mx-8" aria-hidden>
      <Torcedor3D aparencia={look?.aparencia ?? null} login={login} momento={ativa ? { tipo, atraso: 400 } : null} className="h-full w-full" />
      <StandStrip height={20} className="bg-navy" />
    </div>
  )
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
  const hoursTop = hoursPlace?.place === 1 ? null : topShare(hoursPlace)
  const sigmaPlace = placeBy(others, login, (s) => s.sigma)
  const rank = stats && Sig ? Sig.ranque(stats.sigma, "pt", "rocket-league") : null
  const favorite = duels ? Object.entries(duels.classes).sort((a, b) => b[1].partidas - a[1].partidas)[0] : undefined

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
  const add = (id: string, render: Slide["render"], fica?: boolean) => slides.push({ id, render, fica })

  add("intro", (ativa) => (
    <>
      <Eyebrow>{S.intro.eyebrow}</Eyebrow>
      <h2 className="mt-3 text-[clamp(2rem,11cqw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.03em] break-words">{fill(S.intro.title, { login })}</h2>
      <Lines lines={[S.intro.line]} />
      <Fan login={login} look={look} ativa={ativa} tipo="pula" />
    </>
  ))

  if (canal) add("lives", () => (
    <>
      <Eyebrow>{S.lives.eyebrow}</Eyebrow>
      <Big value={number(canal.lives)} unit={S.lives.unit} />
      <Lines lines={[fill(S.lives.hours, { n: canal.horas }), ...canal.jogos.map((g) => fill(S.lives.games, { game: g.name, n: g.lives }))]} />
    </>
  ))

  if (canal && canal.ranqueadas) {
    const r = canal.ranqueadas
    add("ranqueadas", () => (
      <>
        <Eyebrow>{S.ranked.eyebrow}</Eyebrow>
        {r.de && r.ate && (
          <div className="mt-6 flex items-center gap-3">
            {[r.de, r.ate].map((rank, i) => (
              <div key={i} className={cn("flex flex-1 flex-col items-center text-center", i === 0 && "opacity-70")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={rank.icon} alt="" className="h-[clamp(4rem,26cqw,7rem)] w-auto" />
                <span className="mt-2 text-[clamp(1rem,6cqw,1.5rem)] font-semibold">{rank.name}</span>
                {rank.points != null && <span className="text-[13px] text-klein-claro">{number(rank.points)} pontos</span>}
              </div>
            ))}
          </div>
        )}
        <Lines
          lines={[
            fill(S.ranked.line, { n: r.partidas, mode: r.modo, w: r.vitorias }),
            r.pico != null && fill(S.ranked.peak, { n: r.pico }),
            canal.museu > 0 && fill(S.ranked.museum, { n: canal.museu }),
          ]}
        />
      </>
    ))
  }

  if (others.length) {
    add("torcida", () => (
      <>
        <Eyebrow>{S.crowd.eyebrow}</Eyebrow>
        <Big value={number(others.length)} unit={S.crowd.unit} />
        <Lines lines={[dados.duelsTotal && fill(S.crowd.duels, { n: dados.duelsTotal }), dados.racesTotal && fill(S.crowd.races, { n: dados.racesTotal })]} />
      </>
    ))
  }

  if (!stats || !stats.lives) {
    add(
      "nenhuma",
      (ativa) => (
        <>
          <Eyebrow>{S.since.eyebrow}</Eyebrow>
          <h2 className="mt-3 text-[clamp(1.75rem,10cqw,3rem)] leading-[1.05] font-semibold tracking-[-0.03em]">{S.none.title}</h2>
          <Lines lines={[S.none.line]} />
          <Fan login={login} look={look} ativa={ativa} />
        </>
      ),
      true,
    )
    return <Story slides={slides} />
  }

  add("desde", (ativa) => (
    <>
      <Eyebrow>{S.since.eyebrow}</Eyebrow>
      <h2 className="mt-3 text-[clamp(1.75rem,10cqw,3rem)] leading-[1.05] font-semibold tracking-[-0.03em]">
        {person?.primeira ? fill(S.since.title, { date: dateBR(person.primeira) }) : S.since.start}
      </h2>
      <Lines lines={[um(stats.lives, fill(S.since.lives, { n: stats.lives }), "1 live comigo")]} />
      <Fan login={login} look={look} ativa={ativa} tipo="danca" />
    </>
  ))

  add("horas", () => (
    <>
      <Eyebrow>{S.hours.eyebrow}</Eyebrow>
      <Big value={number(hoursOf(stats.minutos))} unit={um(hoursOf(stats.minutos), S.hours.unit, "hora comigo")} />
      <Lines
        lines={[
          hoursPlace?.place === 1 && others.length > 1 ? S.hours.first : hoursTop && fill(S.hours.top, { n: hoursTop }),
          longest && longest.minutos >= 30 && fill(S.hours.longest, { n: duracao(longest.minutos), date: dateBR(longest.dia) }),
        ]}
      />
    </>
  ))

  if (stats.recorde >= 2) {
    add("sequencia", () => (
      <>
        <Eyebrow>{S.streak.eyebrow}</Eyebrow>
        <Big value={number(stats.recorde)} unit={S.streak.unit} />
        <Lines lines={[S.streak.line]} />
      </>
    ))
  }

  add("sigma", () => (
    <>
      <Eyebrow>{S.sigma.eyebrow}</Eyebrow>
      <Big value={number(stats.sigma)} unit={S.sigma.unit} />
      {rank && (
        <div className="mt-6 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={rank.emblema} alt="" className="h-16 w-16" />
          <span className="text-[clamp(1.25rem,7cqw,2rem)] font-semibold">{rank.nome}</span>
        </div>
      )}
      <Lines lines={[sigmaPlace && sigmaPlace.place <= 50 && fill(S.sigma.place, { n: sigmaPlace.place })]} />
    </>
  ))

  if (duels?.partidas) {
    add("duelos", () => (
      <>
        <Eyebrow>{S.duels.eyebrow}</Eyebrow>
        <Big value={number(duels.vitorias)} unit={um(duels.vitorias, "vitórias", "vitória")} />
        <Lines
          lines={[
            fill(S.duels.line, { w: duels.vitorias, n: duels.partidas }),
            favorite && classes[favorite[0]] && fill(S.duels.weapon, { class: classes[favorite[0]].name }),
            duels.posicao && fill(S.duels.place, { n: duels.posicao }),
          ]}
        />
      </>
    ))
  }

  if (races?.corridas) {
    add("corridas", () => (
      <>
        <Eyebrow>{S.races.eyebrow}</Eyebrow>
        <Big value={number(races.corridas)} unit={um(races.corridas, "corridas", "corrida")} />
        <Lines
          lines={[
            races.vitorias > 0 && fill(S.races.wins, { n: races.vitorias }),
            races.podios > 0 && fill(S.races.podiums, { n: races.podios }),
            !races.vitorias && races.melhor && fill(S.races.best, { n: races.melhor }),
          ]}
        />
      </>
    ))
  }

  // The Σ API keeps the latest DEDICATORIAS_MAX of each viewer's: at the cap, there were at least that many.
  const capped = (person?.dedicatorias.length ?? 0) >= DEDICATORIAS_MAX
  const moments = [
    [dedications.length, S.moments.dedications],
    [ideas.length, S.moments.ideas],
    [matches.length, S.moments.matches],
  ].filter(([n]) => (n as number) > 0) as [number, string][]
  if (moments.length) {
    add("momentos", () => (
      <>
        <Eyebrow>{S.moments.eyebrow}</Eyebrow>
        <ul className="mt-6 space-y-6">
          {moments.map(([n, label]) => (
            <li key={label} className="leading-none">
              <span className="block text-[clamp(2.5rem,18cqw,5rem)] font-semibold tracking-[-0.03em]">
                {number(n)}
                {capped && label === S.moments.dedications && "+"}
              </span>
              <span className="mt-1 block text-[clamp(1rem,5cqw,1.25rem)] text-paper/90">{label}</span>
            </li>
          ))}
        </ul>
      </>
    ))
  }

  add("fim", (_, ir) => <Fim login={login} look={look} tiles={tiles} again={() => ir(0)} />, true)

  return <Story slides={slides} />
}

/** Minutes as "3h12" or "48 min". */
const duracao = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m} min`)

/** The end: their year in tiles, the image to share, their page, and from the start again. */
function Fim({ login, look, tiles, again }: { login: string; look: Look | null; tiles: Tile[]; again: () => void }) {
  const natal = useDecember()
  const [estado, setEstado] = useState<"parado" | "fazendo" | "erro">("parado")
  const podeCompartilhar = typeof navigator !== "undefined" && "canShare" in navigator

  async function imagem(compartilhar: boolean) {
    setEstado("fazendo")
    try {
      const blob = await fazerCartao({ quem: { aparencia: look?.aparencia ?? null, login, natal }, login, tiles })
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
    <>
      <Eyebrow>{S.end.eyebrow}</Eyebrow>
      <h2 className="mt-3 text-[clamp(1.75rem,10cqw,3rem)] leading-[1.05] font-semibold tracking-[-0.03em]">{S.end.thanks}</h2>
      <dl className="mt-6 grid grid-cols-2 gap-2">
        {tiles.map((t) => (
          <div key={t.label} className="cut bg-navy/55 px-4 py-3">
            <dt className="text-[13px] text-klein-claro">{t.label}</dt>
            <dd className="flex items-center gap-2 text-[clamp(1.25rem,8cqw,2rem)] font-semibold tracking-[-0.02em]">
              {t.icon && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.icon} alt="" className="h-7 w-7" />
              )}
              {t.value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto space-y-2">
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
    </>
  )
}
