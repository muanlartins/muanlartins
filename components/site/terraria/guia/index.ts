import { colunas } from "@/components/site/terraria/guia/colunas"
import { cultista } from "@/components/site/terraria/guia/cultista"
import { esqueletron } from "@/components/site/terraria/guia/esqueletron"
import { golem } from "@/components/site/terraria/guia/golem"
import type { GuidePage } from "@/components/site/terraria/guia/guide"
import { hardmode } from "@/components/site/terraria/guia/hardmode"
import { malDoMundo } from "@/components/site/terraria/guia/mal-do-mundo"
import { mecanicos } from "@/components/site/terraria/guia/mecanicos"
import { oJogo } from "@/components/site/terraria/guia/o-jogo"
import { olhoDeCthulhu } from "@/components/site/terraria/guia/olho-de-cthulhu"
import { paredeDeCarne } from "@/components/site/terraria/guia/parede-de-carne"
import { plantera } from "@/components/site/terraria/guia/plantera"
import { primeirosDias } from "@/components/site/terraria/guia/primeiros-dias"
import { senhorDaLua } from "@/components/site/terraria/guia/senhor-da-lua"
import { STAGES } from "@/content/terraria"

const title = (stage: string) => STAGES.find((each) => each.id === stage)!.title

const stage = (id: string, guide: GuidePage["guide"]): GuidePage => ({ slug: id, stage: id, title: title(id), guide })

/**
 * The guide's pages, in the trail's order: the game's first, then each stage that has its file (a stage's page takes
 * its title and address from content/terraria.ts). A stage without one shows "Guia em breve" on the trail. Every page
 * is built, whatever his save says.
 */
export const GUIDE_PAGES: GuidePage[] = [
  { slug: "o-jogo", title: "Como Terraria foi feito", guide: oJogo },
  stage("primeiros-dias", primeirosDias),
  stage("olho-de-cthulhu", olhoDeCthulhu),
  stage("mal-do-mundo", malDoMundo),
  stage("esqueletron", esqueletron),
  stage("parede-de-carne", paredeDeCarne),
  stage("hardmode", hardmode),
  stage("mecanicos", mecanicos),
  stage("plantera", plantera),
  stage("golem", golem),
  stage("cultista", cultista),
  stage("colunas", colunas),
  stage("senhor-da-lua", senhorDaLua),
]

export const findGuide = (slug: string | undefined) => GUIDE_PAGES.find((page) => page.slug === slug)

/** Each stage's page. */
export const stageGuides = () => GUIDE_PAGES.filter((page) => page.stage)
