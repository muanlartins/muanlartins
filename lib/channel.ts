import { sectionPath } from "@/lib/site"

/**
 * The channel, the site's home page (and /canal, the same page): what it is
 * and where to watch it, what happens in the lives, the lives themselves at
 * /canal/lives (each at /canal/lives/<date>), when they are at /canal/agenda (which the channel's account edits
 * right there), every way to take part from the chat at /canal/comandos, Σ (the site's points) at /canal/sigma, the
 * minigames in the live's corner at
 * /canal/minijogos, the chat's tournaments and the channel's historic plays at /canal/museu, how it's all made at
 * /canal/backstage, and the roadmap with everything released so far at
 * /canal/roadmap. Game-agnostic: each game's pages stay in the content section.
 */
export const CHANNEL_PAGES = ["lives", "agenda", "comandos", "sigma", "museu", "minijogos", "backstage", "roadmap"] as const
export type ChannelPage = (typeof CHANNEL_PAGES)[number]

export function channelPath(page?: ChannelPage) {
  return page ? `${sectionPath("channel")}/${page}` : "/"
}

export function livePath(date: string) {
  return `${channelPath("lives")}/${date}`
}
