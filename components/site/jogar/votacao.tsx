"use client"

import { useEffect, useState } from "react"
import { abrirAudio } from "@/components/site/jogar/avisos"
import { vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { GameName, RoomState } from "@/lib/sala"
import { cn } from "@/lib/utils"

const T = jogar.nextGame
const DUELOS: GameName[] = ["jokenpo", "faroeste", "danca", "damas"]
// as the machines stand in the live's arcade (public/stream/jogos/fliperama/maquinas.js)
const ORDEM: GameName[] = ["quiz", "jokenpo", "bomba", "faroeste", "danca", "desenho", "stop", "ultimodepe", "damas", "maldade"]
const lugar = (g: GameName) => ORDEM.indexOf(g) + 1 || ORDEM.length + 1

/** The next game, voted on while none is on: a card each, and on the live your character walks to its machine. */
export function Votacao({ s, vote }: { s: RoomState; vote: (jogo: GameName) => void }) {
  const v = s.votacao
  const falta = useFalta(v?.fecha ?? null)
  if (!v) return null
  const jogos = [...v.opcoes, ...(v.descansa && !v.opcoes.includes(v.descansa) ? [v.descansa] : [])].sort((a, b) => lugar(a) - lugar(b))
  const fechou = v.fechou || falta === 0
  return (
    <section aria-labelledby="votacao">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="votacao" className="text-2xl font-medium tracking-[-0.02em] text-klein">
          {T.title}
        </h2>
        {falta !== null && !fechou && <p className="cut bg-navy px-4 py-1.5 text-[17px] font-medium text-paper tabular-nums">{T.closing.replace("{s}", `${falta} s`)}</p>}
      </div>
      <p className="mt-2 text-[15px] text-muted" role="status">
        {fechou ? T.closed : T.text}
      </p>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {jogos.map((g) => {
          const vale = v.opcoes.includes(g)
          const meu = v.meu === g
          const n = v.conta[g] ?? 0
          return (
            <li key={g} className="grid">
              <button
                type="button"
                aria-pressed={meu}
                disabled={!vale || fechou}
                onClick={() => {
                  abrirAudio()
                  vibrar(30)
                  vote(g)
                }}
                className={cn("cut relative flex touch-manipulation flex-col text-left transition-colors", meu ? "bg-klein text-paper" : "bg-paper text-navy", !vale && "opacity-55")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- a small still, the same file the live's machine plays */}
                <img src={`/stream/jogos/fliperama/${g}-capa.webp`} alt="" width={320} height={240} className={cn("block aspect-4/3 w-full bg-navy object-cover", !vale && "grayscale")} />
                <span className="flex flex-1 flex-col p-3">
                  <span className="text-[17px] leading-tight font-medium">{jogar.names[g] ?? g}</span>
                  <span className={cn("mt-1 text-[13px] leading-snug", meu ? "text-paper/85" : "text-muted")}>{T.about[g]}</span>
                  <span className={cn("mt-auto flex items-baseline justify-between gap-2 pt-3 text-[13px]", meu ? "text-paper/85" : "text-muted")}>
                    <span>{!vale ? T.rests : DUELOS.includes(g) ? T.two : T.everyone}</span>
                    {vale && n > 0 && (
                      <span className={cn("shrink-0 font-medium tabular-nums", meu ? "text-paper" : "text-navy")}>
                        {n} {T.votes[n === 1 ? 0 : 1]}
                      </span>
                    )}
                  </span>
                </span>
                {meu && <span className="absolute top-0 right-0 bg-ouro px-2.5 py-1 text-[13px] font-medium text-navy">{T.yours}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Whole seconds until `fecha` (performance.now()'s clock). */
function useFalta(fecha: number | null) {
  const [falta, setFalta] = useState<number | null>(null)
  useEffect(() => {
    const ver = () => setFalta(fecha === null ? null : Math.max(0, Math.ceil((fecha - performance.now()) / 1000)))
    ver()
    if (fecha === null) return
    const t = setInterval(ver, 200)
    return () => clearInterval(t)
  }, [fecha])
  return falta
}
