"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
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

const MOUSE = "(hover: hover) and (pointer: fine)"
const ouvirMouse = (f: () => void) => {
  const m = matchMedia(MOUSE)
  m.addEventListener("change", f)
  return () => m.removeEventListener("change", f)
}
/** On a computer: the screens say which keys play. */
export const useTeclado = () => useSyncExternalStore(ouvirMouse, () => matchMedia(MOUSE).matches, () => false)

/** The keys that pick an option: `teclas[i]` are option i's; `null` while there's nothing to pick. */
export function useTeclas(teclas: string[][] | null, escolher: (i: number, quando: number) => void) {
  const agora = useRef({ teclas, escolher })
  useEffect(() => {
    agora.current = { teclas, escolher }
  })
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const i = agora.current.teclas?.findIndex((t) => t.includes(e.key.toLowerCase())) ?? -1
      if (i < 0) return
      e.preventDefault()
      agora.current.escolher(i, e.timeStamp)
    }
    addEventListener("keydown", tecla)
    return () => removeEventListener("keydown", tecla)
  }, [])
}

/** A key's cap, on what it picks. */
export const Tecla = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <kbd aria-hidden="true" className={cn("grid h-9 min-w-9 shrink-0 place-items-center border-2 border-current px-2 font-sans text-[17px] font-semibold", className)}>
    {children}
  </kbd>
)

/** Over the whole screen: nothing else to touch by mistake. */
export const Tela = ({ children, className, largo, ...rest }: React.ComponentProps<"div"> & { largo?: boolean }) => (
  <div className={cn("fixed inset-0 z-[100] flex touch-manipulation flex-col bg-klein p-5 text-paper select-none", className)} {...rest}>
    <Lattice />
    <div className={cn("relative mx-auto flex min-h-0 w-full flex-1 flex-col", largo ? "max-w-3xl" : "max-w-lg")}>{children}</div>
  </div>
)

/** The part of the page the phone's keyboard leaves, as a style for `Tela`: iPhones lay the keyboard over the page. */
export function useAlturaVisivel() {
  const [v, setV] = useState<{ top: number; height: number; bottom: "auto" } | undefined>(undefined)
  useEffect(() => {
    const tela = window.visualViewport
    if (!tela) return
    const medir = () => setV(tela.height < innerHeight - 80 ? { top: tela.offsetTop, height: tela.height, bottom: "auto" } : undefined)
    for (const e of ["resize", "scroll"]) tela.addEventListener(e, medir)
    return () => {
      for (const e of ["resize", "scroll"]) tela.removeEventListener(e, medir)
    }
  }, [])
  return v
}

export const Aviso = ({ titulo, texto }: { titulo: string; texto?: string }) => (
  <div className="text-center">
    <p className="text-5xl font-medium tracking-[-0.03em]">{titulo}</p>
    {texto && <p className="mx-auto mt-4 max-w-[22rem] text-[17px] text-paper/85">{texto}</p>}
  </div>
)

/** What's left, by this page and not by the live, which shows it seconds late: a bar and the seconds. */
export function Tempo({ fecha, className, claro, fim = 5 }: { fecha: number; className?: string; claro?: boolean; fim?: number }) {
  // The bar runs in CSS: how much was left when it appeared, down to nothing.
  const [falta] = useState(() => Math.max(0, fecha - performance.now()))
  const [seg, setSeg] = useState(() => Math.ceil(falta / 1000))
  useEffect(() => {
    const volta = setInterval(() => setSeg(Math.max(0, Math.ceil((fecha - performance.now()) / 1000))), 100)
    return () => clearInterval(volta)
  }, [fecha])
  return (
    <div className={cn("mt-5 flex items-center gap-4", className)} aria-hidden="true">
      <div className="h-3 flex-1 overflow-hidden bg-navy">
        <div className={cn("h-full origin-left", seg <= fim && !claro ? "bg-ouro" : "bg-paper")} style={{ animation: `jogar-tempo ${falta}ms linear forwards` }} />
        <style>{"@keyframes jogar-tempo { to { transform: scaleX(0) } }"}</style>
      </div>
      <span className={cn("min-w-10 text-right text-3xl leading-none font-semibold tabular-nums", seg <= fim && !claro && "text-ouro")}>{seg}</span>
    </div>
  )
}

export const Mao = ({ qual, className }: { qual: Option; className?: string }) => (
  <svg viewBox={MAOS[qual].viewBox} className={className} fill="currentColor" fillRule="evenodd" aria-hidden="true">
    <path d={MAOS[qual].d} />
  </svg>
)
