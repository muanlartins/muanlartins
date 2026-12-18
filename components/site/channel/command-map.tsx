import type { LucideIcon } from "lucide-react"
import { CodeChip } from "@/components/site/docs"
import { Lattice } from "@/components/site/ui"
import type { CommandGroup } from "@/lib/commands"

/**
 * The commands page's map, over its sections: a Klein block on the lattice, like a game's menu, with a row per place
 * or moment (always on the stand, the snacks, the viewers' matches, the Aula…): its sign, its name and the commands
 * that work there as chips, so "what can I type here" is a glance. Each row goes to its section. On phones the chips
 * go under the name.
 */
export function CommandMap({ groups, icons, label }: { groups: CommandGroup[]; icons: Record<CommandGroup["id"], LucideIcon>; label: string }) {
  return (
    <nav aria-label={label} className="cut relative overflow-hidden bg-klein px-5 pb-3 pt-5 text-paper">
      <Lattice fade="left" />
      <p className="eyebrow relative text-klein-claro">{label}</p>
      <ul className="relative mt-3 divide-y divide-paper/15">
        {groups.map((group) => {
          const Icon = icons[group.id]
          return (
            <li key={group.id}>
              <a
                href={`#${group.id}`}
                className="group -mx-2 grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-2 py-3 transition-colors hover:bg-paper/[0.07] focus-visible:outline-paper sm:grid-cols-[2.25rem_12rem_minmax(0,1fr)]"
              >
                <span className="cut-sm grid h-9 w-9 place-items-center bg-paper/[0.12] transition-colors group-hover:bg-paper group-hover:text-klein">
                  <Icon aria-hidden className="h-5 w-5" />
                </span>
                <span className="text-[15px] font-medium leading-tight">{group.titulo}</span>
                <span className="col-start-2 flex flex-wrap gap-1 sm:col-start-3">
                  {group.comandos.map((c) => (
                    <CodeChip key={c.comando} className="bg-paper/[0.12] text-[13px] text-paper">
                      {c.comando}
                    </CodeChip>
                  ))}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
