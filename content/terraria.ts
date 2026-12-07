/**
 * Terraria's trail at /conteudo/diversos/terraria (Luan, 2026-12-06): his run, in Classic, up to the Moon Lord, as an
 * open guide ("um guia completamente aberto, com as páginas trabalhadas com as curiosidades"; his problem with
 * Terraria is that the game has no guide). Each stage is a page of the guide (components/site/terraria/guia/), and
 * its steps are facts his world and his character will tell (`key`, by scripts/terraria.py once it reads them;
 * content/terraria-save.json), never ticked by hand.
 *
 * The run is played on the channel's server with the viewers (Luan's call, 2026-12-06: "a ideia seria o #2"), so the
 * world is shared: the steps are the world's (bosses, events, hardmode), and only life and mana are his character's.
 *
 * Names are the game's own Brazilian Portuguese (its official translation, as the wiki keeps the game's text:
 * terraria.wiki.gg/wiki/Module:GameText/db-pt.json, PC 1.4.6.2): Geleia Rei, Cervoclope, Calabouço, Comerciante,
 * Coluna do Sol (the game's "Pilar" is the Pylon). `en` keeps the English the wiki and the community use.
 *
 * Portuguese only, as the channel is.
 */

/** What the run is: set before the first live. */
export const RUN = {
  version: "1.4.6",
  difficulty: "Clássico",
  /** The world's evil and size are the world's; none until it's made. */
  world: undefined as { evil: "corrupcao" | "carmim"; size: "pequeno" | "medio" | "grande" } | undefined,
}

export interface Step {
  /** The save's fact (scripts/terraria.py). */
  key: string
  text: string
}

export interface Stage {
  /** Its page's address, /conteudo/diversos/terraria/<id>. */
  id: string
  title: string
  /** Its picture on the trail and atop its page's summary: the English name of a sprite of content/terraria-arte.json (a boss's map head, an item). */
  art: string
  /** What it is, in a line. */
  summary: string
  /** What takes the run on. */
  steps: Step[]
  /** What's worth doing on the way and doesn't hold the run (a boss or an event that isn't on the way to the Moon Lord). */
  detours?: Step[]
}

/** The bosses and events by their fact, with their names. The steps and the guide's pages name them from here. */
export const BOSSES = {
  "chefe/geleia-rei": { name: "Geleia Rei", en: "King Slime" },
  "chefe/olho": { name: "Olho de Cthulhu", en: "Eye of Cthulhu" },
  "chefe/mal": { name: "Devorador de Mundos ou Cérebro de Cthulhu", en: "Eater of Worlds / Brain of Cthulhu" },
  "chefe/abelha": { name: "Abelha Rainha", en: "Queen Bee" },
  "chefe/esqueletron": { name: "Esqueletron", en: "Skeletron" },
  "chefe/cervoclope": { name: "Cervoclope", en: "Deerclops" },
  hardmode: { name: "Parede de Carne", en: "Wall of Flesh" },
  "chefe/geleia-rainha": { name: "Geleia Rainha", en: "Queen Slime" },
  "chefe/destruidor": { name: "O Destruidor", en: "The Destroyer" },
  "chefe/gemeos": { name: "Os Gêmeos", en: "The Twins" },
  "chefe/esqueletron-alfa": { name: "Esqueletron Alfa", en: "Skeletron Prime" },
  "chefe/plantera": { name: "Plantera", en: "Plantera" },
  "chefe/golem": { name: "Golem", en: "Golem" },
  "chefe/duque": { name: "Duque Peixe-dragão", en: "Duke Fishron" },
  "chefe/imperatriz": { name: "Imperatriz da Luz", en: "Empress of Light" },
  "chefe/cultista": { name: "Cultista Lunático", en: "Lunatic Cultist" },
  "coluna/sol": { name: "Coluna do Sol", en: "Solar Pillar" },
  "coluna/nebula": { name: "Coluna de Nébula", en: "Nebula Pillar" },
  "coluna/vortice": { name: "Coluna do Vórtice", en: "Vortex Pillar" },
  "coluna/po-das-estrelas": { name: "Coluna de Pó das Estrelas", en: "Stardust Pillar" },
  "chefe/senhor-da-lua": { name: "Senhor da Lua", en: "Moon Lord" },
} as const satisfies Record<string, { name: string; en: string }>

export type BossKey = keyof typeof BOSSES

const boss = (key: BossKey, text: string = BOSSES[key].name): Step => ({ key, text })

export const STAGES: Stage[] = [
  {
    id: "primeiros-dias",
    title: "Os primeiros dias",
    art: "Copper Pickaxe",
    summary: "Casa, picareta melhor, os primeiros moradores e mais vida antes de qualquer chefe.",
    steps: [
      { key: "npc/comerciante", text: "Comerciante" },
      { key: "npc/enfermeira", text: "Enfermeira" },
      { key: "vida/200", text: "200 de vida" },
    ],
    detours: [boss("chefe/geleia-rei")],
  },
  {
    id: "olho-de-cthulhu",
    title: "O Olho de Cthulhu",
    art: "Eye of Cthulhu",
    summary: "O primeiro chefe de verdade: uma arena simples, uma noite e muita corrida.",
    steps: [boss("chefe/olho")],
  },
  {
    id: "mal-do-mundo",
    title: "O mal do mundo",
    art: "Eater of Worlds",
    summary: "A Corrupção ou o Carmim, o chefe que mora lá e o minério que só ele abre.",
    steps: [boss("chefe/mal")],
    detours: [{ key: "evento/goblins", text: "Exército Goblin" }],
  },
  {
    id: "esqueletron",
    title: "Esqueletron e o Calabouço",
    art: "Skeletron",
    summary: "O Velho na porta do Calabouço, o chefe que ele esconde e o que tem lá dentro.",
    steps: [boss("chefe/esqueletron"), { key: "vida/400", text: "400 de vida" }],
    detours: [boss("chefe/abelha"), boss("chefe/cervoclope")],
  },
  {
    id: "parede-de-carne",
    title: "O Submundo e a Parede de Carne",
    art: "Wall of Flesh",
    summary: "O equipamento de fogo, a ponte no Submundo e o chefe que vira o mundo do avesso.",
    steps: [boss("hardmode")],
  },
  {
    id: "hardmode",
    title: "O começo do hardmode",
    art: "Pwnhammer",
    summary: "O mundo novo: os minérios dos altares, as asas e o Sagrado se espalhando.",
    steps: [{ key: "altares/3", text: "3 altares quebrados" }],
    detours: [boss("chefe/geleia-rainha")],
  },
  {
    id: "mecanicos",
    title: "Os chefes mecânicos",
    art: "Skeletron Prime",
    summary: "Os três chefes de metal, um por noite, e as barras sagradas que eles deixam.",
    steps: [boss("chefe/destruidor"), boss("chefe/gemeos"), boss("chefe/esqueletron-alfa")],
  },
  {
    id: "plantera",
    title: "Plantera",
    art: "Plantera",
    summary: "O bulbo rosa na Selva subterrânea, a arena grande e as chaves que ela abre.",
    steps: [boss("chefe/plantera"), { key: "vida/500", text: "500 de vida" }],
  },
  {
    id: "golem",
    title: "O Templo e o Golem",
    art: "Golem",
    summary: "O Templo dos Laghartos, as armadilhas dele e o chefe de pedra no fundo.",
    steps: [boss("chefe/golem")],
    detours: [boss("chefe/duque"), boss("chefe/imperatriz")],
  },
  {
    id: "cultista",
    title: "O Cultista Lunático",
    art: "Lunatic Cultist",
    summary: "Os cultistas na porta do Calabouço e o chefe que chama a Lua.",
    steps: [boss("chefe/cultista")],
  },
  {
    id: "colunas",
    title: "As colunas celestiais",
    art: "Celestial Pillars",
    summary: "Quatro colunas, cada uma com o seu escudo e os seus inimigos.",
    steps: [boss("coluna/sol", "Sol"), boss("coluna/nebula", "Nébula"), boss("coluna/vortice", "Vórtice"), boss("coluna/po-das-estrelas", "Pó das Estrelas")],
  },
  {
    id: "senhor-da-lua",
    title: "O Senhor da Lua",
    art: "Moon Lord",
    summary: "O último chefe e o fim da trilha.",
    steps: [boss("chefe/senhor-da-lua")],
  },
]

/** The classes the guide equips, in the game's order (the Guide's tips name them so). */
export const CLASSES = [
  { id: "guerreiro", name: "Guerreiro", en: "Melee" },
  { id: "atirador", name: "Atirador", en: "Ranged" },
  { id: "mago", name: "Mago", en: "Magic" },
  { id: "invocador", name: "Invocador", en: "Summoner" },
] as const

export type ClassId = (typeof CLASSES)[number]["id"]

/** Whose it is, plainly, as Celeste's. (A notice Re-Logic asks fan sites to show would replace it; none is known yet.) */
export const CREDITS =
  "Terraria, seus nomes e suas imagens são da Re-Logic. O site não é oficial. O guia segue a wiki oficial do Terraria (terraria.wiki.gg) e o próprio jogo, e cada fonte tem crédito nas referências."
