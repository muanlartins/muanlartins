import { notFound } from "next/navigation"
import { AimPage } from "@/components/site/aim/aim-page"
import { AgendaPage } from "@/components/site/agenda/agenda-page"
import { BackstagePage } from "@/components/site/channel/backstage-page"
import { DiversosGamePage, DiversosPage } from "@/components/site/diversos/diversos-page"
import { CELESTE_INTRO, CelestePage } from "@/components/site/celeste/celeste-page"
import { CelesteReferencesPage, REFERENCES_INTRO } from "@/components/site/celeste/references-page"
import { CelesteTopicPage } from "@/components/site/celeste/topic-page"
import { findStory, storyPages, type StoryPage } from "@/components/site/celeste/historia"
import { StoryPageView } from "@/components/site/celeste/story-page"
import { GuidePageView } from "@/components/site/terraria/guide-page"
import { findGuide, GUIDE_PAGES } from "@/components/site/terraria/guia"
import type { GuidePage } from "@/components/site/terraria/guia/guide"
import { TERRARIA_GLOSSARIO_INTRO, TerrariaGlossarioPage } from "@/components/site/terraria/glossario-page"
import { REFERENCES as TERRARIA_REFS, TERRARIA_REFERENCES_INTRO, TerrariaReferencesPage } from "@/components/site/terraria/references-page"
import { TERRARIA_INTRO, TerrariaPage } from "@/components/site/terraria/terraria-page"
import { ChangelogPage } from "@/components/site/channel/changelog-page"
import { CommandsPage } from "@/components/site/channel/commands-page"
import { GameHome } from "@/components/site/game/game-home"
import { InventoryPage } from "@/components/site/inventory/inventory-page"
import { LivePage } from "@/components/site/lives/live-page"
import { LivesPage } from "@/components/site/lives/lives-page"
import { MinigamesPage } from "@/components/site/minigames/minigames-page"
import { MuseuMoved } from "@/components/site/museu/museu-moved"
import { MuseuPage } from "@/components/site/museu/museu-page"
import { SigmaPage } from "@/components/site/channel/sigma-page"
import { fullDate } from "@/components/site/ranked/format"
import { Ladder } from "@/components/site/game/ladder"
import { RankedPage } from "@/components/site/ranked/ranked-page"
import { RoadmapPage } from "@/components/site/roadmap/roadmap-page"
import { TopicPage } from "@/components/site/roadmap/topic-page"
import { AgentePage } from "@/components/site/valorant/universo/agente-page"
import { HISTORIAS } from "@/components/site/valorant/universo/agentes"
import { REFERENCIAS_INTRO, ReferenciasPage } from "@/components/site/valorant/universo/referencias-page"
import { UNIVERSO_INTRO, UniversoPage } from "@/components/site/valorant/universo/universo-page"
import { FUNDAMENTALS, type Fundamental } from "@/content/celeste"
import { channel } from "@/content/channel"
import { games } from "@/content/projects"
import { CELESTE, findFundamental } from "@/lib/celeste"
import { TERRARIA } from "@/lib/terraria"
import { GLOSSARIO } from "@/lib/terraria-glossario"
import { REFERENCES } from "@/lib/celeste-fontes"
import { type ChannelPage } from "@/lib/channel"
import { DIVERSOS, diversos, lineOf, otherGame, playedOf, type OtherGame } from "@/lib/diversos"
import { fundamentals, GAME_PAGES, type GamePage } from "@/lib/game"
import { matchMoments } from "@/lib/lives"
import { CURRENT_SEASON, inSeason, MODES, seasonsIn } from "@/lib/ranked"
import { everySeasonView, rocketLeagueView, valorantView } from "@/lib/ranked-view"
import { lengthOf, lives, transcript } from "@/lib/lives-files"
import { miraDays, miraRankedDays, sessions, valorantSessions, voltaicDays } from "@/lib/matches"
import { sectionMetadata } from "@/lib/metadata"
import { editionSlug, entries, findTopic, type Roadmap } from "@/lib/roadmap"
import { hasSection, localize, sectionFromSlug, sectionPath } from "@/lib/site"
import { falasDe } from "@/lib/valorant-falas-files"
import { agente, REFERENCIAS as UNIVERSO_REFS, type Agente } from "@/lib/valorant-universo"

/** A Rocket League season's tab on the ranked page: "Temporada 25". */
const SEASON_LABEL = { pt: "Temporada", en: "Season" }
const EVERY_SEASON = { pt: "Todas", en: "All" }

/**
 * Pages under a section. In the content section, a game at
 * /conteudo/<project>: its home, its roadmap at /fundamentals (an older
 * edition at /fundamentals/v<n>), its ranked record at /ranked, its aim training at /aim, its weapon skins at /inventory, and each
 * topic, of any edition, at /<topic>. The other games ("Jogos diversos", lib/diversos.ts) at /conteudo/diversos, each at
 * /conteudo/diversos/<game> (Celeste's is its roadmap, each fundamental at /conteudo/diversos/celeste/<id>, its bibliography at /conteudo/diversos/celeste/referencias, its story's pages at /conteudo/diversos/celeste/<slug>: the game's and each chapter he finished). In the channel, its lives
 * at /canal/lives, each at /canal/lives/<date>, its agenda at /canal/agenda, the chat's commands at /canal/comandos, Σ at
 * /canal/sigma, its
 * minigames at /canal/minijogos, the Museu at /canal/museu, its backstage at
 * /canal/backstage and its roadmap at /canal/roadmap. One route for all, so a roadmap with no topics yet still
 * builds.
 */

export const dynamicParams = false

export function generateStaticParams() {
  // The English site has no games or channel (lib/site.ts). A static export must build at least one page here, so it
  // gets one that nothing links to and that is the "not found" page (`find` knows no "_").
  if (!hasSection("content")) return [{ section: "_", project: "_", topic: [] }]
  const content = sectionPath("content").slice(1)
  const inGames = games.flatMap((game) => {
    // Every edition's topics share the game's URLs, so an id can't repeat across them.
    const topics = game.roadmaps.flatMap((roadmap) => entries(roadmap).map(({ topic }) => topic.id))
    const taken = topics.find((id) => (GAME_PAGES as readonly string[]).includes(id))
    if (taken) throw new Error(`Topic "${taken}" has the id of one of ${game.id}'s pages; rename it.`)
    const twice = topics.find((id, index) => topics.indexOf(id) !== index)
    if (twice) throw new Error(`Topic "${twice}" is in two of ${game.id}'s editions; give the new one another id.`)
    const pages: string[] = ["fundamentals", ...(game.ranked ? ["ranked"] : []), ...(game.aim ? ["aim"] : []), ...(game.inventory ? ["inventory"] : []), ...(game.universo ? ["universo"] : []), ...(game.museu ? ["museu"] : [])]
    // Universo Valorant's agents with a page and its bibliography, under /universo.
    const universo = game.universo ? [...Object.keys(HISTORIAS), UNIVERSO_REFS].map((id) => ({ section: content, project: game.id, topic: ["universo", id] })) : []
    return [
      ...universo,
      { section: content, project: game.id, topic: [] },
      ...[...pages, ...topics].map((id) => ({ section: content, project: game.id, topic: [id] })),
      ...game.roadmaps.slice(1).map((roadmap) => ({ section: content, project: game.id, topic: ["fundamentals", editionSlug(roadmap)] })),
    ]
  })
  // A live's `game` names either kind, so the ids can't meet.
  const taken = diversos.games.find((other) => other.id === DIVERSOS || games.some((game) => game.id === other.id) || !/^[a-z0-9-]+$/.test(other.id))
  if (taken) throw new Error(`content/diversos.json: "${taken.id}" is taken or isn't a lowercase-and-dashes id; give it another.`)
  const inDiversos = [
    { section: content, project: DIVERSOS, topic: [] },
    ...diversos.games.map((other) => ({ section: content, project: DIVERSOS, topic: [other.id] })),
    { section: content, project: DIVERSOS, topic: [CELESTE, REFERENCES] },
    ...FUNDAMENTALS.map((each) => ({ section: content, project: DIVERSOS, topic: [CELESTE, each.id] })),
    ...storyPages().map((page) => ({ section: content, project: DIVERSOS, topic: [CELESTE, page.slug] })),
    { section: content, project: DIVERSOS, topic: [TERRARIA, TERRARIA_REFS] },
    { section: content, project: DIVERSOS, topic: [TERRARIA, GLOSSARIO] },
    ...GUIDE_PAGES.map((page) => ({ section: content, project: DIVERSOS, topic: [TERRARIA, page.slug] })),
  ]
  const clash = storyPages().find((page) => page.slug === REFERENCES || FUNDAMENTALS.some((each) => each.id === page.slug))
  if (clash) throw new Error(`Celeste's story page "${clash.slug}" has the address of another Celeste page; give it another slug.`)
  const twice = GUIDE_PAGES.find((page, index) => page.slug === TERRARIA_REFS || page.slug === GLOSSARIO || GUIDE_PAGES.findIndex((each) => each.slug === page.slug) !== index)
  if (twice) throw new Error(`Terraria's guide page "${twice.slug}" has the address of another Terraria page; give it another slug.`)
  const section = sectionPath("channel").slice(1)
  const inChannel = [
    { section, project: "lives", topic: [] },
    ...lives().map((live) => ({ section, project: "lives", topic: [live.date] })),
    { section, project: "agenda", topic: [] },
    { section, project: "comandos", topic: [] },
    { section, project: "sigma", topic: [] },
    { section, project: "museu", topic: [] },
    { section, project: "minijogos", topic: [] },
    { section, project: "backstage", topic: [] },
    { section, project: "roadmap", topic: [] },
  ]
  return [...inGames, ...inDiversos, ...inChannel]
}

type Props = PageProps<"/[section]/[project]/[[...topic]]">

type Found =
  | { channel: ChannelPage; live?: ReturnType<typeof lives>[number] }
  | { diversos: true; other?: OtherGame; fundamental?: Fundamental; references?: true; glossario?: true; story?: StoryPage; guide?: GuidePage }
  | { game: (typeof games)[number]; page?: GamePage; roadmap?: Roadmap; entry?: NonNullable<ReturnType<typeof findTopic>>; universo?: { agente?: Agente; referencias?: true } }

async function find(params: Props["params"]): Promise<Found | undefined> {
  const { section, project, topic: [id, ...rest] = [] } = await params
  if (sectionFromSlug(section) === "channel") {
    if ((project === "agenda" || project === "comandos" || project === "sigma" || project === "museu" || project === "minijogos" || project === "backstage" || project === "roadmap") && !id) return { channel: project }
    if (project !== "lives" || rest.length > 0) return undefined
    if (!id) return { channel: "lives" }
    const live = lives().find((live) => live.date === id)
    return live && { channel: "lives", live }
  }
  if (sectionFromSlug(section) === "content" && project === DIVERSOS) {
    if (!id) return { diversos: true }
    const other = otherGame(id)
    if (!other || rest.length === 0) return other && { diversos: true, other }
    if (other.id === CELESTE && rest.length === 1 && rest[0] === REFERENCES) return { diversos: true, other, references: true }
    if (other.id === TERRARIA) {
      if (rest.length !== 1) return undefined
      if (rest[0] === TERRARIA_REFS) return { diversos: true, other, references: true }
      if (rest[0] === GLOSSARIO) return { diversos: true, other, glossario: true }
      const guide = findGuide(rest[0])
      return guide && { diversos: true, other, guide }
    }
    const story = other.id === CELESTE && rest.length === 1 ? findStory(rest[0]) : undefined
    if (story) return { diversos: true, other, story }
    const fundamental = other.id === CELESTE && rest.length === 1 ? findFundamental(rest[0]) : undefined
    return fundamental && { diversos: true, other, fundamental }
  }
  const game = games.find((game) => game.id === project)
  if (sectionFromSlug(section) !== "content" || !game) return undefined
  if (id === "fundamentals" && rest.length === 1) {
    const roadmap = game.roadmaps.slice(1).find((roadmap) => editionSlug(roadmap) === rest[0])
    return roadmap && { game, page: "fundamentals", roadmap }
  }
  if (id === "universo" && game.universo && rest.length === 1) {
    if (rest[0] === UNIVERSO_REFS) return { game, page: "universo", universo: { referencias: true } }
    const found = agente(rest[0])
    return found && found.id in HISTORIAS ? { game, page: "universo", universo: { agente: found } } : undefined
  }
  if (rest.length > 0) return undefined
  if (!id) return { game }
  if ((GAME_PAGES as readonly string[]).includes(id)) {
    if (id === "ranked" && !game.ranked) return undefined
    if (id === "aim" && !game.aim) return undefined
    if (id === "inventory" && !game.inventory) return undefined
    if (id === "universo" && !game.universo) return undefined
    if (id === "museu" && !game.museu) return undefined
    return { game, page: id as GamePage, roadmap: id === "fundamentals" ? fundamentals(game) : undefined }
  }
  for (const roadmap of game.roadmaps) {
    const entry = findTopic(roadmap, id)
    if (entry) return { game, roadmap, entry }
  }
}

export async function generateMetadata({ params }: Props) {
  const found = await find(params)
  if (!found) return {}
  if ("channel" in found) {
    const { live } = found
    if (live) {
      const title = `${localize(channel.lives.title)} · ${fullDate(live.date)}`
      return sectionMetadata("channel", { title, description: live.summary }, `/lives/${live.date}`)
    }
    return sectionMetadata("channel", channel[found.channel], `/${found.channel}`)
  }
  if ("diversos" in found) {
    const { other, fundamental, story, guide } = found
    if (guide) {
      const about = { title: `${guide.title} · ${TERRARIA_INTRO.title}`, description: guide.guide().lede }
      return sectionMetadata("content", about, `/${DIVERSOS}/${TERRARIA}/${guide.slug}`)
    }
    if (found.glossario) {
      return sectionMetadata("content", { ...TERRARIA_GLOSSARIO_INTRO, title: `${TERRARIA_GLOSSARIO_INTRO.title} · ${TERRARIA_INTRO.title}` }, `/${DIVERSOS}/${TERRARIA}/${GLOSSARIO}`)
    }
    if (found.references && other?.id === TERRARIA) {
      return sectionMetadata("content", { ...TERRARIA_REFERENCES_INTRO, title: `${TERRARIA_REFERENCES_INTRO.title} · ${TERRARIA_INTRO.title}` }, `/${DIVERSOS}/${TERRARIA}/${TERRARIA_REFS}`)
    }
    if (story) {
      const about = { title: `${story.title} · ${CELESTE_INTRO.title}`, description: story.story().lede }
      return sectionMetadata("content", about, `/${DIVERSOS}/${CELESTE}/${story.slug}`)
    }
    if (found.references) return sectionMetadata("content", { ...REFERENCES_INTRO, title: `${REFERENCES_INTRO.title} · ${CELESTE_INTRO.title}` }, `/${DIVERSOS}/${CELESTE}/${REFERENCES}`)
    if (fundamental) {
      const about = { title: `${fundamental.title} · ${CELESTE_INTRO.title}`, description: fundamental.what }
      return sectionMetadata("content", about, `/${DIVERSOS}/${CELESTE}/${fundamental.id}`)
    }
    if (other?.id === CELESTE) return sectionMetadata("content", CELESTE_INTRO, `/${DIVERSOS}/${CELESTE}`)
    if (other?.id === TERRARIA) return sectionMetadata("content", TERRARIA_INTRO, `/${DIVERSOS}/${TERRARIA}`)
    if (!other) return sectionMetadata("content", diversos.page, `/${DIVERSOS}`)
    const goal = other.goal ? ` Meta: ${other.goal.title}.` : ""
    return sectionMetadata("content", { title: `${other.name} · ${diversos.page.title}`, description: lineOf(other) ?? `Minhas lives de ${other.name}.${goal}` }, `/${DIVERSOS}/${other.id}`)
  }
  const { game, page, roadmap, entry } = found
  if (page === "fundamentals" && roadmap) {
    const latest = roadmap === fundamentals(game)
    return sectionMetadata("content", roadmap, `/${game.id}/fundamentals${latest ? "" : `/${editionSlug(roadmap)}`}`)
  }
  if (page === "ranked" && game.ranked) {
    const title = `${localize(game.ranked.title)} · ${localize(game.title)}`
    return sectionMetadata("content", { title, description: game.ranked.description }, `/${game.id}/ranked`)
  }
  if (page === "aim" && game.aim) {
    const title = `${localize(game.aim.title)} · ${localize(game.title)}`
    return sectionMetadata("content", { title, description: game.aim.description }, `/${game.id}/aim`)
  }
  if (page === "inventory" && game.inventory) {
    const title = `${localize(game.inventory.title)} · ${localize(game.title)}`
    return sectionMetadata("content", { title, description: game.inventory.description }, `/${game.id}/inventory`)
  }
  if (page === "universo" && game.universo) {
    const { universo } = found
    if (universo?.agente) {
      const { lede } = HISTORIAS[universo.agente.id]({ agente: universo.agente, falas: falasDe(universo.agente.id)?.falas ?? [] })
      return sectionMetadata("content", { title: `${universo.agente.nome} · ${UNIVERSO_INTRO.title}`, description: lede }, `/${game.id}/universo/${universo.agente.id}`)
    }
    if (universo?.referencias) return sectionMetadata("content", { ...REFERENCIAS_INTRO, title: `${REFERENCIAS_INTRO.title} · ${UNIVERSO_INTRO.title}` }, `/${game.id}/universo/${UNIVERSO_REFS}`)
    return sectionMetadata("content", UNIVERSO_INTRO, `/${game.id}/universo`)
  }
  if (page === "museu" && game.museu) {
    const title = `${localize(game.museu.title)} · ${localize(game.title)}`
    // Its address until 2027-01-01: the page is the channel's now.
    return { ...sectionMetadata("channel", { title, description: channel.museu.description }, "/museu"), robots: { index: false } }
  }
  if (entry && roadmap) {
    return sectionMetadata(
      "content",
      { title: `${entry.title} · ${localize(roadmap.title)}`, description: entry.path },
      `/${game.id}/${entry.topic.id}`,
    )
  }
  return sectionMetadata("content", game, `/${game.id}`)
}

export default async function SectionSubpage({ params }: Props) {
  const found = await find(params)
  if (!found) notFound()
  if ("channel" in found) {
    if (found.live) return <LivePage live={found.live} lines={transcript(found.live.date)} sessions={sessions()} />
    if (found.channel === "lives") return <LivesPage lives={lives()} sessions={sessions()} />
    if (found.channel === "roadmap") return <ChangelogPage />
    if (found.channel === "agenda") return <AgendaPage />
    if (found.channel === "comandos") return <CommandsPage />
    if (found.channel === "sigma") return <SigmaPage />
    if (found.channel === "minijogos") return <MinigamesPage />
    if (found.channel === "museu") {
      const rocketLeague = games.find((game) => game.museu)
      return <MuseuPage title={localize(channel.museu.title)} description={localize(channel.museu.description)} credits={rocketLeague ? localize(rocketLeague.credits) : ""} lives={lives().map((live) => live.date)} edicoes={Object.fromEntries(lives().flatMap((live) => (live.edicao ? [[live.date, live.edicao]] : [])))} />
    }
    return <BackstagePage />
  }
  if ("diversos" in found) {
    const all = lives()
    if (found.guide) return <GuidePageView page={found.guide} />
    if (found.glossario) return <TerrariaGlossarioPage />
    if (found.references && found.other?.id === TERRARIA) return <TerrariaReferencesPage />
    if (found.references) return <CelesteReferencesPage />
    if (found.story) return <StoryPageView page={found.story} lives={all} />
    if (found.fundamental) return <CelesteTopicPage topic={found.fundamental} lives={all} />
    if (found.other?.id === TERRARIA) return <TerrariaPage game={found.other} played={playedOf(found.other, all, lengthOf)} />
    if (found.other?.id === CELESTE) return <CelestePage game={found.other} played={playedOf(found.other, all, lengthOf)} lives={all} />
    if (found.other) return <DiversosGamePage game={found.other} played={playedOf(found.other, all, lengthOf)} />
    return <DiversosPage played={new Map(diversos.games.map((other) => [other.id, playedOf(other, all, lengthOf)]))} />
  }
  const { game, page, roadmap, entry } = found
  if (entry && roadmap) return <TopicPage game={game} roadmap={roadmap} id={entry.topic.id} />
  if (page === "fundamentals" && roadmap) return <RoadmapPage game={game} roadmap={roadmap} />
  if (page === "aim" && game.aim) {
    return <AimPage title={localize(game.aim.title)} description={localize(game.aim.description)} days={voltaicDays()} mira={miraDays()} ranked={miraRankedDays()} credits={localize(game.credits)} />
  }
  if (page === "universo" && game.universo) {
    const { universo } = found
    if (universo?.agente) return <AgentePage agente={universo.agente} falas={falasDe(universo.agente.id)?.falas ?? []} />
    if (universo?.referencias) return <ReferenciasPage />
    return <UniversoPage />
  }
  if (page === "museu" && game.museu) {
    return <MuseuMoved />
  }
  if (page === "inventory" && game.inventory) {
    return <InventoryPage title={localize(game.inventory.title)} description={localize(game.inventory.description)} credits={localize(game.credits)} />
  }
  // The roadmap's ranks, for each emblem's name and colour.
  const ranks = fundamentals(game).ranks.map((rank) => ({ id: rank.id, name: localize(rank.name), color: rank.color }))
  if (page === "ranked" && game.ranked) {
    // Both games draw the same record (components/site/ranked/); each game's view is what's its own.
    const valorant = game.id === "valorant"
    const rocketLeague = valorant ? [] : sessions()
    const moments = valorant ? {} : matchMoments(lives().filter((live) => live.game === game.id))
    const modes = valorant
      ? [{ id: "competitivo", label: localize(game.ranked.title), view: valorantView(valorantSessions(), fundamentals(game).ranks) }]
      : MODES.map((mode) => ({ id: mode, label: mode, view: rocketLeagueView(inSeason(rocketLeague, CURRENT_SEASON), mode, ranks, moments, true) }))
    // Rocket League's record by season, the one being played first: a new season resets the ranks, so each keeps its own
    // chart, numbers and matches.
    const seasons = valorant
      ? undefined
      : seasonsIn(rocketLeague).map((season) => ({
          id: String(season),
          label: `${localize(SEASON_LABEL)} ${season}`,
          modes: MODES.map((mode) => ({ id: mode, label: mode, view: rocketLeagueView(inSeason(rocketLeague, season), mode, ranks, moments, season === CURRENT_SEASON) })),
        }))
    // And every season together, the resets marked on the chart, once there's more than one.
    if (seasons && seasons.length > 1) {
      const name = localize(SEASON_LABEL)
      const each = seasonsIn(rocketLeague)
        .reverse()
        .map((season) => ({ name: `${name} ${season}`, short: `${name[0]}${season}`, sessions: inSeason(rocketLeague, season), current: season === CURRENT_SEASON }))
      seasons.push({ id: "todas", label: localize(EVERY_SEASON), modes: MODES.map((mode) => ({ id: mode, label: mode, view: everySeasonView(each, mode, ranks, moments) })) })
    }
    return (
      <RankedPage
        game={game.id}
        title={localize(game.ranked.title)}
        description={localize(game.ranked.description)}
        credits={localize(game.credits)}
        modes={modes}
        seasons={seasons}
        before={valorant ? <Ladder ranks={fundamentals(game).ranks} current={game.rank} /> : undefined}
      />
    )
  }
  return <GameHome game={game} sessions={game.ranked && game.id === "rocket-league" ? sessions() : []} valorant={game.id === "valorant" ? valorantSessions() : []} voltaic={game.aim ? voltaicDays() : []} lives={lives().filter((live) => live.game === game.id)} ranks={ranks} />
}
