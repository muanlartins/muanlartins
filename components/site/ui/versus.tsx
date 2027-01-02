import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export interface VersusRow {
  id: string
  label: string
  left: number
  right: number | null
  /** The numbers as written, when they aren't plain. */
  show?: (n: number) => string
}

/**
 * Two sides against each other (brand/interface.md, "Components"): a row per measure, its name between the two
 * numbers and, under them, each side's bar growing outwards from the middle, the larger of the two at full strength. Each row has its own scale, so goals and
 * points read alike. `dark` is for navy and Klein grounds.
 */
export function Versus({ rows, left, right, dark = false, className }: { rows: VersusRow[]; left?: ReactNode; right?: ReactNode; dark?: boolean; className?: string }) {
  const bar = (wins: boolean) => (wins ? (dark ? "bg-klein-claro" : "bg-klein") : dark ? "bg-paper/25" : "bg-klein/30")
  const ink = (wins: boolean) => (wins ? (dark ? "font-semibold text-paper" : "font-semibold text-klein") : dark ? "text-paper/75" : "text-muted")
  return (
    <div className={cn("space-y-2.5", className)}>
      {(left || right) && (
        <div className={cn("flex items-end justify-between gap-4 text-[13px] font-medium", dark ? "text-paper" : "text-ink")}>
          <span className="min-w-0 truncate">{left}</span>
          <span className="min-w-0 truncate text-right">{right}</span>
        </div>
      )}
      <ul className="space-y-3">
        {rows.map((r) => {
          const top = Math.max(r.left, r.right ?? 0) || 1
          const write = r.show ?? String
          const tie = r.right !== null && write(r.left) === write(r.right)
          const [l, rt] = [r.left > 0 && (tie || r.left > (r.right ?? 0)), r.right !== null && r.right > 0 && (tie || r.right > r.left)]
          const width = (n: number) => ({ width: n ? `max(3px, ${(n / top) * 100}%)` : 0 })
          return (
            <li key={r.id} className="space-y-1">
              <span className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-3 text-[15px] tabular-nums">
                <span className={ink(l)}>{write(r.left)}</span>
                <span className={cn("text-[13px]", dark ? "text-paper/80" : "text-muted")}>{r.label}</span>
                <span className={cn("text-right", ink(rt))}>{r.right === null ? "–" : write(r.right)}</span>
              </span>
              <span aria-hidden className="grid h-2 grid-cols-2 gap-0.5">
                <span className={cn("flex justify-end", dark ? "bg-paper/10" : "bg-klein/[0.07]")}>
                  <span className={bar(l)} style={width(r.left)} />
                </span>
                <span className={cn("flex", dark ? "bg-paper/10" : "bg-klein/[0.07]")}>
                  <span className={bar(rt)} style={width(r.right ?? 0)} />
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
