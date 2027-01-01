"use client"

import { useEffect, useState } from "react"
import { tocar, useTituloPiscando } from "@/components/site/jogar/avisos"
import { com } from "@/components/site/jogar/ultimodepe-texto"
import { Tecla, Tela, Tempo, useTeclado, useTeclas, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { Room, UltimoDePeGame } from "@/lib/sala"
import { cn } from "@/lib/utils"

const T = jogar.ultimodepe.glass

/**
 * The glass bridge: two panes, and a side to pick. Whoever is ahead jumps with the first touch; everybody else, playing or
 * not, votes, and the one about to jump sees the votes. How it went only the live tells.
 */
export function Ponte({ jogo, room, login }: { jogo: UltimoDePeGame; room: Room; login: string | null }) {
  const { fase, rodada, vez, resultado: r } = jogo
  const ponte = jogo.ponte!
  const minha = vez === login && login !== null
  const teclado = useTeclado()
  const [tocou, setTocou] = useState<{ rodada: number; lado: 0 | 1 } | null>(null)
  const pula = minha && fase === "vez"
  useTituloPiscando(pula ? T.yoursTab : null)
  useEffect(() => {
    if (!pula) return
    tocar("vale")
    vibrar([120, 60, 120])
  }, [pula, rodada])
  const meu = tocou?.rodada === rodada ? tocou.lado : jogo.voto
  const feito = minha && tocou?.rodada === rodada
  function escolher(i: number) {
    const lado = i as 0 | 1
    if (fase !== "vez" || feito || !room.answer({ lado })) return
    setTocou({ rodada, lado })
    vibrar(minha ? 90 : 40)
  }
  useTeclas(fase === "vez" && !feito ? [["arrowleft", "a", "1"], ["arrowright", "d", "2"]] : null, escolher)

  // who goes just before you, while you're still to jump
  const naFila = ponte.ordem.filter((l) => jogo.corrida.some((p) => p.login === l && p.fora === null))
  const antes = login === null ? -1 : naFila.indexOf(login) - 1
  const pulou = fase === "pulo" ? r!.lado! : null
  return (
    <Tela className={pula && !feito ? "bg-ouro text-navy" : undefined}>
      <div className="flex items-center justify-between gap-4 text-[15px] font-medium tabular-nums">
        <span>{com(T.row, { n: Math.min(ponte.filas, ponte.feitas.length + 1), total: ponte.filas })}</span>
        <Mapa jogo={jogo} />
      </div>
      <p className="mt-5 min-h-[2.4em] text-center text-4xl leading-[1.15] font-semibold tracking-[-0.03em] text-balance break-words" role="status">
        {pulou !== null ? com(T.jumped, { lado: T.sides[pulou].toLowerCase() }) : minha ? T.yours : com(T.vote, { nome: vez ?? "" })}
      </p>
      <div className="mt-4 grid min-h-0 flex-1 grid-cols-2 gap-3">
        {T.sides.map((nome, i) => (
          <button
            key={nome}
            type="button"
            aria-pressed={(pulou ?? meu) === i}
            disabled={fase !== "vez" || feito}
            onClick={() => escolher(i)}
            className={cn(
              "cut flex max-h-[26rem] flex-col items-center justify-center gap-3 px-3 text-2xl font-medium transition-colors",
              (pulou ?? meu) === i ? (pula ? "bg-navy text-paper" : "bg-ouro text-navy") : pula ? "bg-paper text-klein" : "bg-paper/90 text-klein",
              (pulou !== null ? pulou !== i : feito && meu !== i) && "opacity-35",
            )}
          >
            <svg viewBox="0 0 48 48" className={cn("size-20", i && "-scale-x-100")} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="square" aria-hidden="true">
              <path d="M42 24H10M22 10 8 24l14 14" />
            </svg>
            {nome}
            {jogo.votos && <span className="text-[17px] tabular-nums">{com(T.crowd, { n: jogo.votos[i] })}</span>}
            {teclado && <Tecla>{i ? "→" : "←"}</Tecla>}
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-6 text-center text-[15px]">
        {pulou !== null ? (r!.empurrao === "torcida" ? T.pushed : r!.empurrao === "sorte" ? T.pushedLuck : jogar.look.text) : !minha && antes >= 0 ? com(T.next, { nome: naFila[antes] }) : !minha && meu !== null ? T.voted : ""}
      </p>
      {fase === "vez" && jogo.fecha && <Tempo key={rodada} fecha={jogo.fecha} claro={pula && !feito} fim={3} />}
    </Tela>
  )
}

/** The bridge from above: what's known of each row. */
const Mapa = ({ jogo }: { jogo: UltimoDePeGame }) => (
  <svg viewBox={`0 0 ${jogo.ponte!.filas * 14} 26`} className="h-7" aria-hidden="true">
    {Array.from({ length: jogo.ponte!.filas }, (_, i) => {
      const f = jogo.ponte!.feitas[i]
      const firme = f && (f.caiu ? 1 - f.lado : f.lado)
      return [0, 1].map((k) => (
        <rect key={`${i}${k}`} x={i * 14 + 1.5} y={k * 13 + 1.5} width="11" height="10" stroke="currentColor" strokeWidth="1.5" fill={f && firme === k ? "currentColor" : "none"} strokeDasharray={f && firme !== k ? "2 2.5" : undefined} />
      ))
    })}
  </svg>
)
