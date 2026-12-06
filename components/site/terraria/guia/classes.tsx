"use client"

import { useState, type ReactNode } from "react"
import { TabPanel, Tabs } from "@/components/site/ui"
import { CLASSES, type ClassId } from "@/content/terraria"

export interface Loadout {
  armor: ReactNode
  weapons: ReactNode
  accessories: ReactNode
  /** Potions, buffs, a note on how the class plays this stage. */
  extra?: ReactNode
}

const ROWS: { key: keyof Loadout; label: string }[] = [
  { key: "armor", label: "Armadura" },
  { key: "weapons", label: "Armas" },
  { key: "accessories", label: "Acessórios" },
  { key: "extra", label: "E mais" },
]

/** The stage's equipment by class, a tab each (the server plays every class at once). */
export function Classes({ id, sets }: { id: string; sets: Partial<Record<ClassId, Loadout>> }) {
  const tabs = CLASSES.filter((each) => sets[each.id])
  const [on, setOn] = useState<ClassId>(tabs[0]?.id ?? "guerreiro")
  const set = sets[on]
  if (!set) return null
  return (
    <div className="max-w-[38rem]">
      <Tabs label="Classe" idPrefix={`classe-${id}`} items={tabs.map((each) => ({ id: each.id, label: each.name }))} value={on} onChange={setOn} />
      <TabPanel idPrefix={`classe-${id}`} id={on} className="mt-2">
        <dl className="divide-y divide-line">
          {ROWS.filter((row) => set[row.key]).map((row) => (
            <div key={row.key} className="grid gap-x-4 gap-y-0.5 py-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
              <dt className="eyebrow pt-1 text-muted">{row.label}</dt>
              <dd className="space-y-1 text-[15px] leading-[1.6] text-ink">{set[row.key]}</dd>
            </div>
          ))}
        </dl>
      </TabPanel>
    </div>
  )
}
