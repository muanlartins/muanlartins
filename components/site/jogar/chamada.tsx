"use client"

import { useEffect } from "react"
import { abrirAudio, tocar, useTituloPiscando } from "@/components/site/jogar/avisos"
import { vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { Room } from "@/lib/sala"
import { cn } from "@/lib/utils"

const T = jogar.room

/** Calls the whole room to a game it's already in: the page rings once, and its tab says so until the game begins. */
export function useChamada(nome: string, on: boolean) {
  useTituloPiscando(on ? `${nome}!` : null)
  useEffect(() => {
    if (!on) return
    tocar("chamado")
    vibrar([150, 80, 150])
  }, [on])
}

/** Being on the page is being in: this is the way out, to only watch, and back. `leave` and `join` when watching has another name. */
export function SoAssistir({ dentro, cheia, room, leave = T.watch, join = T.play, baixa }: { dentro: boolean; cheia: boolean; room: Room; leave?: string; join?: string; baixa?: boolean }) {
  if (!dentro && cheia) return null
  return (
    <button
      type="button"
      onClick={(e) => {
        abrirAudio()
        room.watch(dentro)
        vibrar(40)
        // (the space bar plays from here on: it mustn't press this again)
        e.currentTarget.blur()
      }}
      className={cn("cut mx-auto font-medium", dentro ? "min-h-11 bg-navy px-6 py-3 text-[17px] text-paper" : cn("w-full bg-ouro px-6 text-2xl text-navy", baixa ? "py-3" : "py-6"))}
    >
      {dentro ? leave : join}
    </button>
  )
}
