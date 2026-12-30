import { Beer, Citrus, Fish, Martini, Moon, Popcorn, Ticket, Toilet, CupSoda, Hamburger, Pizza, Volleyball, type LucideIcon } from "lucide-react"
import { CommandName } from "@/components/site/channel/command-name"
import { cardClass } from "@/components/site/ui"
import type { Command } from "@/lib/commands"
import { cn } from "@/lib/utils"

/** Each snack or walk's picture, by the command. */
const ICONS: Record<string, LucideIcon> = {
  "!pipoca": Popcorn,
  "!hamburguer": Hamburger,
  "!refri": CupSoda,
  "!pizza": Pizza,
  "!sushi": Fish,
  "!suco": Citrus,
  "!cerveja": Beer,
  "!brinde": Martini,
  "!bola": Volleyball,
  "!banheiro": Toilet,
  "!soneca": Moon,
}

/**
 * Commands as cards with a picture each (the stand's snacks and walks): the sign, the command and what happens. One
 * column on phones, two from 640 px.
 */
export function CommandCards({ commands, also }: { commands: Command[]; also: string }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {commands.map((c) => {
        const Icon = ICONS[c.comando] ?? Ticket
        return (
          <li key={c.comando} className={cn(cardClass, "flex gap-4 p-4")}>
            <span className="cut-sm grid h-12 w-12 shrink-0 place-items-center bg-klein/[0.08] text-klein">
              <Icon aria-hidden className="h-6 w-6" />
            </span>
            <span className="min-w-0 space-y-1.5">
              <CommandName command={c} also={also} />
              <span className="block text-[15px] leading-[1.5] text-ink">{c.texto}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
