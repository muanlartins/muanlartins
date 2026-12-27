import dados from "@/content/terraria-glossario.json"
import { NOTAS } from "@/content/terraria-glossario"
import { STAGES } from "@/content/terraria"

/**
 * Terraria's glossary: every name the guide marks (a `Name`, a `Termo`), with the game's own text for it and how it's
 * had (content/terraria-glossario.json, written by scripts/terraria_glossario.py from the installed game and the
 * wiki's tables) and the guide's note where the game has none (content/terraria-glossario.ts). The cards over the
 * guide's names (components/site/terraria/termo.tsx) and the glossary's page read it. Pure, for the browser too.
 */

export interface Receita {
  estacao: string
  /** Each ingredient and how many; "A|B" is either. */
  itens: [string, number][]
  /** How many it makes, when more than one. */
  n?: number | string
}

export type Tipo = "item" | "npc" | "buff" | "lugar" | "evento" | "outro"

export interface Termo {
  en: string
  pt: string
  tipo: Tipo
  /** The game's own words: an item's tooltip, a creature's bestiary entry, a buff's or a biome's text. */
  texto?: string
  /** The guide's, where the game has none. */
  nota?: string
  receitas?: Receita[]
  /** Who drops it in Classic, and the chance. */
  solta?: [string, string][]
  maisFontes?: number
  vende?: string[]
  baus?: boolean
  dano?: string
  defesa?: string
  /** The guide's pages that name it (their slugs). */
  paginas: string[]
}

type Dados = { termos: Record<string, Omit<Termo, "en" | "nota">>; nomes: Record<string, string> }
const { termos, nomes } = dados as unknown as Dados

export function termoDe(en: string): Termo | undefined {
  const found = termos[en]
  if (!found) return undefined
  const nota = NOTAS[en]
  const order = Object.keys(PAGINAS)
  const paginas = [...found.paginas].sort((a, b) => order.indexOf(a) - order.indexOf(b))
  return { ...found, en, pt: nota?.pt ?? found.pt, nota: nota?.nota, paginas }
}

/** Any name a card shows (an ingredient, a station, a creature), in Portuguese; "A|B" as "A ou B". */
export const nomeDe = (en: string): string =>
  en
    .split("|")
    .map((part) => NOTAS[part]?.pt ?? termos[part]?.pt ?? nomes[part] ?? part)
    .join(" ou ")

/** A recipe's station: the wiki's "Demon Altar" is either altar, its "Iron Anvil" either anvil (the script's words). */
export const estacaoDe = (en: string): string => nomes[en] ?? nomeDe(en)

/** A term's anchor on the glossary's page. */
export const termoId = (en: string) =>
  en
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

/** Its address under Terraria's page. */
export const GLOSSARIO = "glossario"

/** The guide's pages by slug, for "Na trilha". */
export const PAGINAS: Record<string, string> = Object.fromEntries([["o-jogo", "Como Terraria foi feito"], ...STAGES.map((stage) => [stage.id, stage.title])])

const TIPOS: Record<Tipo, string> = { item: "Item", npc: "NPC", buff: "Efeito", lugar: "Lugar", evento: "Evento", outro: "Ideia" }
export const tipoDe = (termo: Termo) => TIPOS[termo.tipo]

/** Every term, in Portuguese alphabetical order. */
export const todosOsTermos = () =>
  Object.keys(termos)
    .map((en) => termoDe(en)!)
    .sort((a, b) => a.pt.localeCompare(b.pt, "pt-BR"))

/** The glossary's letter a name is filed under, accents aside; a number or a symbol under "#". */
export const letraDe = (pt: string) => {
  const first = pt.normalize("NFD").replace(/[^A-Za-z0-9]/g, "")[0]?.toUpperCase() ?? ""
  return /[A-Z]/.test(first) ? first : "#"
}
