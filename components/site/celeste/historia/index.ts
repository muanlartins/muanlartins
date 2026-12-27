import { cidadeAbandonada } from "@/components/site/celeste/historia/cidade-abandonada"
import { cordilheiraDourada } from "@/components/site/celeste/historia/cordilheira-dourada"
import { oJogo } from "@/components/site/celeste/historia/o-jogo"
import { prologo } from "@/components/site/celeste/historia/prologo"
import { reflexao } from "@/components/site/celeste/historia/reflexao"
import { resortCelestial } from "@/components/site/celeste/historia/resort-celestial"
import type { Story } from "@/components/site/celeste/historia/story"
import { temploDoEspelho } from "@/components/site/celeste/historia/templo-do-espelho"
import { terrenoAntigo } from "@/components/site/celeste/historia/terreno-antigo"

/** A page of the story at /conteudo/diversos/celeste/<slug>: the game's, or a chapter's (`area`, its id in the save). */
export interface StoryPage {
  slug: string
  area?: number
  title: string
  story: () => Story
}

export const GAME_STORY: StoryPage = { slug: "o-jogo", title: "Como Celeste foi feito", story: oJogo }

/** Each chapter with a page, in the game's order. Every one is built, finished or not (Luan, 2026-12-06: an open guide). */
const CHAPTERS: StoryPage[] = [
  { slug: "prologo", area: 0, title: "Prólogo", story: prologo },
  { slug: "cidade-abandonada", area: 1, title: "Cidade Abandonada", story: cidadeAbandonada },
  { slug: "terreno-antigo", area: 2, title: "Terreno Antigo", story: terrenoAntigo },
  { slug: "resort-celestial", area: 3, title: "Resort Celestial", story: resortCelestial },
  { slug: "cordilheira-dourada", area: 4, title: "Cordilheira Dourada", story: cordilheiraDourada },
  { slug: "templo-do-espelho", area: 5, title: "Templo do Espelho", story: temploDoEspelho },
  { slug: "reflexao", area: 6, title: "Reflexão", story: reflexao },
]

/** The chapters with a page. */
export const chapterStories = () => CHAPTERS

/** Every page of the story the site builds: the game's first, then the chapters'. */
export const storyPages = () => [GAME_STORY, ...chapterStories()]

export const findStory = (slug: string | undefined) => storyPages().find((page) => page.slug === slug)
