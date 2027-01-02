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

/**
 * The part of the page the phone's keyboard leaves: `estilo` for `Tela` (phones lay the keyboard over the page),
 * `aberto` whether it's up, `baixa` when there's little height for whatever reason and `deitada` on a phone on its side.
 */
export function useEspaco() {
  const [v, setV] = useState<{ estilo?: React.CSSProperties; aberto: boolean; baixa: boolean; deitada: boolean }>({ aberto: false, baixa: false, deitada: false })
  useEffect(() => {
    const tela = window.visualViewport
    if (!tela) return
    // some browsers shrink the page itself: what it had before the keyboard, at this width, tells
    let cheia = { w: 0, h: 0 }
    const medir = () => {
      const h = tela.height
      cheia = { w: innerWidth, h: cheia.w === innerWidth ? Math.max(cheia.h, innerHeight) : innerHeight }
      const aberto = h < cheia.h - 120
      setV({
        estilo: h < innerHeight - 80 ? { top: tela.offsetTop, height: h, bottom: "auto" } : undefined,
        aberto,
        baixa: h < 480,
        deitada: !aberto && innerWidth > h && h < 520,
      })
    }
    medir()
    for (const e of ["resize", "scroll"]) tela.addEventListener(e, medir)
    return () => {
      for (const e of ["resize", "scroll"]) tela.removeEventListener(e, medir)
    }
  }, [])
  return v
}
const DEDO = "(pointer: coarse)"
const ouvirDedo = (f: () => void) => {
  const m = matchMedia(DEDO)
  m.addEventListener("change", f)
  return () => m.removeEventListener("change", f)
}
/** Whether it's played by touch: there the keyboard only opens for a touch on a field. */
export const useDedo = () => useSyncExternalStore(ouvirDedo, () => matchMedia(DEDO).matches, () => false)
/** Opens the phone's keyboard, from inside a touch: a field already in focus without it has to let go first. */
export function abrirTeclado(campo: HTMLInputElement | null) {
  if (document.activeElement === campo) campo?.blur()
  campo?.focus({ preventScroll: true })
}

export const Aviso = ({ titulo, texto }: { titulo: string; texto?: string }) => (
  <div className="text-center">
    <p className="text-5xl font-medium tracking-[-0.03em]">{titulo}</p>
    {texto && <p className="mx-auto mt-4 max-w-[22rem] text-[17px] text-paper/85">{texto}</p>}
  </div>
)

/** What's left, by this page and not by the live, which shows it seconds late: a bar and the seconds. `total`: how long it
 *  had at first, for a bar that comes up in the middle of it; `corte`: seconds somebody has just taken off. */
export function Tempo({ fecha, className, claro, fim = 5, total, corte = 0, fino }: { fecha: number; className?: string; claro?: boolean; fim?: number; total?: number | null; corte?: number; fino?: boolean }) {
  // The bar runs in CSS: how much was left when it appeared, down to nothing.
  const [falta] = useState(() => Math.max(0, fecha - performance.now()))
  const [seg, setSeg] = useState(() => Math.ceil(falta / 1000))
  useEffect(() => {
    const volta = setInterval(() => setSeg(Math.max(0, Math.ceil((fecha - performance.now()) / 1000))), 100)
    return () => clearInterval(volta)
  }, [fecha])
  return (
    <div className={cn("relative mt-5 flex items-center gap-4", fino && "mt-1.5 gap-2.5", className)} aria-hidden="true">
      {corte > 0 && <span className="pointer-events-none absolute right-0 bottom-full z-10 bg-ouro px-2 text-2xl font-bold text-navy opacity-0 tabular-nums" style={{ animation: "jogar-corte 1.8s ease-out" }}>−{corte} s</span>}
      <div className="h-3 flex-1 overflow-hidden bg-navy">
        <div className={cn("h-full origin-left", seg <= fim && !claro ? "bg-ouro" : "bg-paper")} style={{ animation: `jogar-tempo ${falta}ms linear forwards`, "--de": total ? Math.min(1, falta / total) : 1 } as React.CSSProperties} />
        <style>{"@keyframes jogar-tempo { from { transform: scaleX(var(--de)) } to { transform: scaleX(0) } } @keyframes jogar-corte { 0% { opacity: 0; transform: translateY(14px) } 12%, 70% { opacity: 1; transform: none } 100% { opacity: 0; transform: translateY(-10px) } }"}</style>
      </div>
      <span className={cn("min-w-10 text-right text-3xl leading-none font-semibold tabular-nums", fino && "min-w-7 text-xl", seg <= fim && !claro && "text-ouro")}>{seg}</span>
    </div>
  )
}

export const Mao = ({ qual, className }: { qual: Option; className?: string }) => (
  <svg viewBox={MAOS[qual].viewBox} className={className} fill="currentColor" fillRule="evenodd" aria-hidden="true">
    <path d={MAOS[qual].d} />
  </svg>
)
