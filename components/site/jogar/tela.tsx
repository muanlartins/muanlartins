"use client"

import { useState } from "react"
import { MAOS } from "@/components/site/jogar/maos"
import { Lattice } from "@/components/site/ui"
import type { Option } from "@/lib/sala"
import { cn } from "@/lib/utils"

/* What every game's screen on the phone shares. */

export const vibrar = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p)
  } catch {}
}

/** Over the whole screen: nothing else to touch by mistake. */
export const Tela = ({ children, className, ...rest }: React.ComponentProps<"div">) => (
  <div className={cn("fixed inset-0 z-[100] flex touch-manipulation flex-col bg-klein p-5 text-paper select-none", className)} {...rest}>
    <Lattice />
    <div className="relative mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col">{children}</div>
  </div>
)

export const Aviso = ({ titulo, texto }: { titulo: string; texto?: string }) => (
  <div className="text-center">
    <p className="text-5xl font-medium tracking-[-0.03em]">{titulo}</p>
    {texto && <p className="mx-auto mt-4 max-w-[22rem] text-[17px] text-paper/85">{texto}</p>}
  </div>
)

export function Tempo({ fecha }: { fecha: number }) {
  // The bar runs in CSS: how much was left when it appeared, down to nothing.
  const [falta] = useState(() => Math.max(0, fecha - performance.now()))
  return (
    <div className="mt-5 h-2 overflow-hidden bg-navy" aria-hidden="true">
      <div className="h-full origin-left bg-paper" style={{ animation: `jogar-tempo ${falta}ms linear forwards` }} />
      <style>{"@keyframes jogar-tempo { to { transform: scaleX(0) } }"}</style>
    </div>
  )
}

export const Mao = ({ qual, className }: { qual: Option; className?: string }) => (
  <svg viewBox={MAOS[qual].viewBox} className={className} fill="currentColor" fillRule="evenodd" aria-hidden="true">
    <path d={MAOS[qual].d} />
  </svg>
)
