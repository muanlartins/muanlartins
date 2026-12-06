import saveData from "@/content/terraria-save.json"
import { BOSSES, STAGES, type Stage, type Step } from "@/content/terraria"
import { diversosPath } from "@/lib/diversos"

/**
 * Terraria's trail (content/terraria.ts) against his run (content/terraria-save.json, written by scripts/terraria.py
 * from the server's world and his character). Pure, so the browser can use it too.
 */

export const TERRARIA = "terraria"

/** A fact of the save: the day it turned true and that day's live. */
export interface Fact {
  date?: string
  live?: string
}

export interface Save {
  /** The day it was last read; none before the first live. */
  read: string | null
  start: string | null
  player: { life: number; mana: number; deaths: number; seconds: number } | null
  world: { evil: "corrupcao" | "carmim"; size: "pequeno" | "medio" | "grande"; hardmode: boolean } | null
  done: Record<string, Fact | undefined>
  history: { date: string; bosses: number; deaths: number; seconds: number }[]
}

export const save = saveData as unknown as Save

export const terrariaPath = (page?: string) => `${diversosPath({ id: TERRARIA })}${page ? `/${page}` : ""}`

export const TOTAL_STEPS = STAGES.reduce((sum, stage) => sum + stage.steps.length, 0)

export const doneIn = (stage: Stage, state: Save) => stage.steps.filter((step) => state.done[step.key]).length

export const fillsOf = (state: Save) => STAGES.map((stage) => doneIn(stage, state) / stage.steps.length)

/** Where the run is: the first step not done, in the trail's order. */
export function nextStep(state: Save): { stage: Stage; step: Step } | undefined {
  for (const stage of STAGES) {
    const step = stage.steps.find((each) => !state.done[each.key])
    if (step) return { stage, step }
  }
}

/** The bosses and pillars down, of all the trail and its detours names. */
export const bossesDown = (state: Save) => Object.keys(BOSSES).filter((key) => state.done[key]).length

/** The build refuses a trail that can't be right. */
export function checkTerraria(guides: readonly string[]) {
  const keys = STAGES.flatMap((stage) => [...stage.steps, ...(stage.detours ?? [])].map((step) => step.key))
  const twice = keys.find((key, index) => keys.indexOf(key) !== index)
  if (twice) throw new Error(`content/terraria.ts: the step "${twice}" is there twice.`)
  const ids = STAGES.map((stage) => stage.id)
  const stray = guides.find((id) => !ids.includes(id))
  if (stray) throw new Error(`components/site/terraria/guia: "${stray}" is no stage of content/terraria.ts.`)
}
