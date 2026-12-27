import { OBRAS } from "@/content/museu"
import { games } from "@/content/projects"
import rocketLeague from "@/content/rocket-league"
import { tierOf } from "@/components/site/ranked/format"
import { otherGame } from "@/lib/diversos"
import { gamesOf } from "@/lib/lives"
import { lengthOf, lives } from "@/lib/lives-files"
import { sessions, valorantSessions } from "@/lib/matches"
import { dayOf, MODES, summarize, type Output, type Standing } from "@/lib/ranked"
import type { CanalAno, RankShown } from "@/lib/retrospectiva"
import { localize } from "@/lib/site"

const nameOf = (id: string) => {
  const game = games.find((g) => g.id === id)
  return game ? localize(game.title) : (otherGame(id)?.name ?? id)
}

/**
 * Every live of the year by day, with its seconds and games: the lives with their page on the site, and the days OBS
 * streamed in a ranked session (a live whose page isn't up, or never will be), its stream's length and the session's
 * game. A page, when there is one, is what counts for its day.
 */
function livesDoAno(ano: number) {
  const dias = new Map<string, { segundos: number; jogos: Set<string>; pagina: boolean }>()
  for (const live of lives()) {
    if (live.date.startsWith(`${ano}-`)) dias.set(live.date, { segundos: lengthOf(live), jogos: new Set(gamesOf(live)), pagina: true })
  }
  const transmitiu = (jogo: string, outputs: Output[] | undefined) => {
    for (const o of outputs ?? []) {
      if (o.kind !== "stream" || !o.end) continue
      const dia = dayOf(o.start)
      if (!dia.startsWith(`${ano}-`)) continue
      const d = dias.get(dia) ?? { segundos: 0, jogos: new Set<string>(), pagina: false }
      if (d.pagina) continue
      d.segundos += Math.max(0, (Date.parse(o.end) - Date.parse(o.start)) / 1000)
      d.jogos.add(jogo)
      dias.set(dia, d)
    }
  }
  // A session can repeat the outputs of the one before (the same stream across two sessions): each stream once.
  const vistos = new Set<string>()
  const unicos = (outputs: Output[] | undefined) => (outputs ?? []).filter((o) => !vistos.has(o.start) && vistos.add(o.start))
  for (const s of sessions()) transmitiu("rocket-league", unicos(s.outputs))
  for (const s of valorantSessions()) transmitiu("valorant", unicos(s.outputs as Output[] | undefined))
  return [...dias].sort((a, b) => a[0].localeCompare(b[0]))
}

/**
 * The channel's year for the Retrospectiva's first slides, from what the build has: its lives (how many, their hours,
 * the games), Rocket League's ranked sessions (the mode played most, from its first rank to the latest, and the best
 * points in it) and the Museu's works.
 */
export function canalDoAno(ano: number): CanalAno {
  const doAno = livesDoAno(ano)
  const porJogo = new Map<string, number>()
  for (const [, d] of doAno) for (const id of d.jogos) porJogo.set(id, (porJogo.get(id) ?? 0) + 1)

  const daqui = sessions().map((s) => ({ ...s, matches: s.matches.filter((m) => m.at.startsWith(`${ano}-`)) }))
  const partidas = daqui.flatMap((s) => s.matches)
  const ranks = rocketLeague.ranks.map((rank) => ({ id: rank.id, name: localize(rank.name), color: rank.color }))
  const shown = (s: (Standing & { mmr?: number | null }) | undefined): RankShown | null => {
    if (!s) return null
    const tier = tierOf(s.tier, ranks)
    return { name: tier.name, icon: tier.icon, points: s.mmr ?? null }
  }
  const modo = [...MODES].sort((a, b) => partidas.filter((m) => m.mode === b).length - partidas.filter((m) => m.mode === a).length)[0]
  const resumo = summarize(daqui, modo)
  const pontos = resumo.standings.flatMap((s) => (s.mmr != null ? [s.mmr] : []))

  return {
    ano,
    lives: doAno.length,
    horas: Math.round(doAno.reduce((sum, [, d]) => sum + d.segundos, 0) / 3600),
    primeira: doAno[0]?.[0] ?? null,
    jogos: [...porJogo].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ name: nameOf(id), lives: n })),
    ranqueadas: partidas.length
      ? {
          partidas: partidas.length,
          vitorias: partidas.filter((m) => m.result === "win").length,
          modo,
          de: shown(resumo.standings[0]),
          ate: shown(resumo.standing),
          pico: pontos.length ? Math.max(...pontos) : null,
        }
      : null,
    museu: OBRAS.length,
  }
}
