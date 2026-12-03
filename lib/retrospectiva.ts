/**
 * The Retrospectiva (/retrospectiva/<login>): a viewer's year in the crowd as stories, in Wrapped's manner, after a
 * few of the channel's own. What's here is safe for the browser; the channel's year is worked out when the site is
 * built (lib/retrospectiva-build.ts) and served as /retrospectiva/canal.json for the pages drawn in the browser.
 */
import type { SigmaStats, Viewer } from "@/lib/profile"

export const RETRO_SLUG = "retrospectiva"
export const retroPath = (login?: string) => (login ? `/${RETRO_SLUG}/${login.toLowerCase()}` : `/${RETRO_SLUG}`)
export const RETRO_CANAL = `/${RETRO_SLUG}/canal.json`

/** A rank as drawn: its name and emblem. */
export interface RankShown {
  name: string
  icon: string
  points: number | null
}

/** The channel's year, from what the build has: the lives with their page, the ranked sessions, the Museu. */
export interface CanalAno {
  ano: number
  lives: number
  horas: number
  /** The first live on the site that year (YYYY-MM-DD). */
  primeira: string | null
  /** Lives by game, most first: the game's name and how many. */
  jogos: { name: string; lives: number }[]
  ranqueadas: {
    partidas: number
    vitorias: number
    /** The mode played most, its first and latest rank, and the best points in it. */
    modo: string
    de: RankShown | null
    ate: RankShown | null
    pico: number | null
  } | null
  museu: number
}

/** Someone's place among everyone, by a number: 1 is the most. Ties share the best place. */
export function placeBy(everyone: Viewer[], login: string, of: (s: SigmaStats) => number): { place: number; of: number } | null {
  const me = everyone.find((v) => v.login === login)
  if (!me) return null
  const mine = of(me)
  return { place: 1 + everyone.filter((v) => of(v) > mine).length, of: everyone.length }
}

/**
 * "Top X%": the smallest round share that holds their place (1, 5, 10, 25, 50), or null below the middle, where a
 * percentage says nothing worth a slide.
 */
export function topShare(place: { place: number; of: number } | null): number | null {
  if (!place || place.of < 4) return null
  const share = (place.place / place.of) * 100
  return [1, 5, 10, 25, 50].find((cut) => share <= cut) ?? null
}

/** Minutes as whole hours (rounded down below 10, so "1 hora" is earned). */
export const hoursOf = (minutes: number) => (minutes >= 600 ? Math.round(minutes / 60) : Math.floor(minutes / 60))
