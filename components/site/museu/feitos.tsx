import { Shield, Handshake, Volleyball, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

const FEITOS: { id: "gols" | "assistencias" | "defesas"; icon: LucideIcon; title: string }[] = [
  { id: "gols", icon: Volleyball, title: "Gols" },
  { id: "assistencias", icon: Handshake, title: "Assistências" },
  { id: "defesas", icon: Shield, title: "Defesas" },
]

/** Goals, assists and saves as an icon and a number each, where a line of words would repeat on every row. */
export function Feitos({ n, className }: { n: Record<"gols" | "assistencias" | "defesas", number>; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[14px] tabular-nums", className)}>
      {FEITOS.map(({ id, icon: Icon, title }) => (
        <span key={id} title={title} className={cn("inline-flex w-9 items-center gap-1", !n[id] && "opacity-60")}>
          <Icon aria-hidden className="h-3.5 w-3.5 shrink-0 opacity-80" />
          <span className="sr-only">{title}: </span>
          {n[id]}
        </span>
      ))}
    </span>
  )
}

/** Results in a row, oldest first: a full square for a win, a hollow one for a loss. */
export function Sequencia({ results, label, className }: { results: boolean[]; label: string; className?: string }) {
  return (
    <span role="img" aria-label={label} title={label} className={cn("inline-flex gap-1", className)}>
      {results.map((won, i) => (
        <span key={i} className={cn("h-3 w-3 border", won ? "border-win bg-win" : "border-loss/70 bg-loss/10")} />
      ))}
    </span>
  )
}
