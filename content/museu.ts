/**
 * O Museu (/conteudo/rocket-league/museu): the channel's historic moments, each one hung on the wall as a painting
 * (Exponja's idea, on the live of 2026-11-27, after Mukkal13's goal: "um mural de gols históricos do canal").
 * Goals first, but any moment fits (Luan, 2026-11-28: "além de gols queiramos registrar outros momentos épicos").
 *
 * A work's videos and poster are `scripts/museu.py`'s, from its roteiro in scripts/roteiros/museu/<id>.json, in
 * public/museu/: <id>-quadro.mp4 (the painting: the play alone, muted, looping in its frame), <id>-momento.mp4 (the
 * moment as it happened, with the live's sound) and <id>.webp. Newest first. The titles come from what Luan said on
 * the live (brand/voz.md: "his over ours").
 */
export interface Obra {
  /** Its files in public/museu/ and its anchor on the page: never renamed. */
  id: string
  /** The plaque's title, in Luan's words from the live. */
  title: string
  /** Who made it: their name as it shows in the game, for a viewer who agreed to it. */
  artist: string
  /** What it is, the plaque's "technique" line. */
  technique: string
  /** The live it happened in (content/lives/<date>.json) and the second of its video where it starts. */
  live: string
  at: number
  /** The painting's proportions (its crop in the roteiro), so the frame has its shape before the video loads. */
  width: number
  height: number
  /** What Luan said, as the live's transcript has it. */
  quote: string
}

export const OBRAS: Obra[] = [
  {
    id: "this-is-rocket",
    title: "This is Rocket",
    artist: "Mukkal13",
    technique: "Double tap com leitura de bounce",
    live: "2026-11-27",
    at: 2848,
    width: 1240,
    height: 1000,
    quote: "Meu Deus, que que é isso? This is Rocket, olha isso. Leitura de bounce, dois com a parede.",
  },
  {
    id: "girada-puramente-estetica",
    title: "Girada puramente estética",
    artist: "muanlartins",
    technique: "Gol aéreo saindo da parede",
    live: "2026-11-26",
    at: 9252,
    width: 1200,
    height: 900,
    quote: "E golaço! Meu Deus. Aquela girada foi puramente estética.",
  },
]
