"use client"

import { useEffect, useRef, useState } from "react"
import { cantar, tocar, useTituloPiscando } from "@/components/site/jogar/avisos"
import { com, dois } from "@/components/site/jogar/ultimodepe-texto"
import { Tela, useTeclado, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { Room, UltimoDePeGame } from "@/lib/sala"
import { cn } from "@/lib/utils"

const T = jogar.ultimodepe

/*
 * The batatinha on the phone, in real time: this page knows the song, so it's here that she turns, and here that a finger
 * is late or not. The live shows the same seconds later.
 */

/** One song and the look after it. `ja`: how far they were as it began, in ms of walking. */
export function Correr({ jogo, room, numero, ja }: { jogo: UltimoDePeGame; room: Room; numero: number; ja: number }) {
  const teclado = useTeclado()
  useTituloPiscando(jogo.fase === "anda" ? T.trials.batatinha.name : null)
  const canto = jogo.canto!
  // the song began, and she turns, by this page's clock; what the phase after it says changes nothing here
  const [comecou] = useState(() => (jogo.fase === "anda" && jogo.fecha !== null ? jogo.fecha - canto.dura : -Infinity))
  const [silaba, setSilaba] = useState(-1)
  const [virou, setVirou] = useState(jogo.fase !== "anda")
  const [anda, setAnda] = useState(false)
  const [mexi, setMexi] = useState(jogo.minha?.mexeu ?? false)
  const barra = useRef<HTMLDivElement>(null)
  const fase = useRef(jogo.fase)
  useEffect(() => {
    fase.current = jogo.fase
  })
  const inicial = jogo.minha?.andou ?? 0
  const { pista, graca } = jogo

  useEffect(() => {
    let segura = false
    let caiu = jogo.minha?.mexeu ?? false
    let passou = false
    let andou = inicial
    let disse = inicial
    let ultimo = performance.now()
    let i = -1
    let parou = false
    let quadro = 0
    const dizer = () => {
      if (andou > disse && room.answer({ andou: Math.round(andou) })) disse = andou
    }
    const queda = () => {
      if (caiu || passou) return
      caiu = true
      room.answer({ andou: Math.round(andou), mexeu: true })
      setMexi(true)
      tocar("caiu")
      vibrar([300, 80, 500])
    }
    const passo = () => {
      const agora = performance.now()
      const t = agora - comecou
      const dt = Math.min(250, agora - ultimo)
      ultimo = agora
      while (i + 1 < canto.tempos.length && t >= canto.tempos[i + 1]) {
        i++
        // (a page that came back in the middle of it doesn't sing what it missed)
        if (t - canto.tempos[i] < 200) cantar(i)
        setSilaba(i)
      }
      if (segura && !caiu && !passou && t >= 0 && t < canto.dura + graca) {
        andou += dt
        if (ja + andou >= pista) {
          passou = true
          room.answer({ andou: Math.ceil(andou), quando: Math.round(t) })
          tocar("passou")
          vibrar([80, 40, 80, 40, 200])
        }
        if (barra.current) barra.current.style.transform = `scaleX(${Math.min(1, (ja + andou) / pista)})`
      }
      if (t >= canto.dura && !parou) {
        parou = true
        setVirou(true)
        tocar("virou")
        if (!segura) dizer()
      }
      // still walking once she's had her look
      if (segura && t >= canto.dura + graca && fase.current !== "tiros") queda()
      quadro = requestAnimationFrame(passo)
    }
    const desce = () => {
      if (segura) return
      segura = true
      setAnda(true)
      if (!caiu && !passou) room.step(true)
    }
    const sobe = () => {
      if (!segura) return
      segura = false
      setAnda(false)
      if (caiu || passou) return
      room.step(false)
      dizer()
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "ArrowUp") return
      e.preventDefault()
      if (!e.repeat) (e.type === "keydown" ? desce : sobe)()
    }
    const toque = (e: PointerEvent) => e.button === 0 && desce()
    // a long press mustn't bring up the phone's menu
    const menu = (e: Event) => e.preventDefault()
    const some = () => document.visibilityState !== "visible" && sobe()
    addEventListener("keydown", tecla)
    addEventListener("keyup", tecla)
    addEventListener("pointerdown", toque)
    addEventListener("pointerup", sobe)
    addEventListener("pointercancel", sobe)
    addEventListener("blur", sobe)
    addEventListener("contextmenu", menu)
    document.addEventListener("visibilitychange", some)
    quadro = requestAnimationFrame(passo)
    return () => {
      cancelAnimationFrame(quadro)
      if (segura) room.step(false)
      removeEventListener("keydown", tecla)
      removeEventListener("keyup", tecla)
      removeEventListener("pointerdown", toque)
      removeEventListener("pointerup", sobe)
      removeEventListener("pointercancel", sobe)
      removeEventListener("blur", sobe)
      removeEventListener("contextmenu", menu)
      document.removeEventListener("visibilitychange", some)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one song, one run: the component is keyed by it
  }, [])

  const espera = jogo.fase === "tiros"
  return (
    <Tela className={cn("touch-none", mexi ? "bg-navy" : virou && !espera ? "bg-loss" : anda ? "bg-ouro text-navy" : "bg-klein")}>
      <div className="flex items-center justify-between text-[15px] font-medium tabular-nums">
        <span>{com(T.songs, { n: jogo.musica, total: jogo.cantos })}</span>
        <span className="text-2xl font-bold">{dois(numero)}</span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <Gata olha={virou && !espera} className="h-[min(34vh,17rem)]" />
        {mexi ? (
          <p className="mt-6 text-5xl font-bold tracking-[-0.03em]" role="status">{T.moved}</p>
        ) : virou ? (
          <div role="status">
            <p className="mt-6 text-6xl font-bold tracking-[-0.03em]">{espera ? T.wait : T.still}</p>
            {!espera && <p className="mt-2 text-[17px]">{teclado ? T.stillKeys : T.stillText}</p>}
          </div>
        ) : (
          <>
            <p className="mt-6 flex flex-wrap justify-center text-4xl font-semibold" aria-hidden="true">
              {T.song.map((s, k) => (
                <span key={k} className={cn("transition-opacity duration-100", (k === 4 || k >= 6) && "ml-3", k > silaba && "opacity-35")}>
                  {s}
                </span>
              ))}
            </p>
            <p className="mt-6 min-h-8 text-xl font-medium">{anda ? T.walking : teclado ? T.holdKeys : T.hold}</p>
          </>
        )}
      </div>
      <div className="h-5 w-full overflow-hidden bg-navy" aria-hidden="true">
        <div ref={barra} className="h-full origin-left bg-paper" style={{ transform: `scaleX(${Math.min(1, (ja + inicial) / pista)})` }} />
      </div>
      <p className="mt-3 pb-1 text-center text-[13px]">{T.clock}</p>
    </Tela>
  )
}

/** The cat's head: the back of it while she sings, her eyes once she turns. */
const Gata = ({ olha, className }: { olha: boolean; className?: string }) => (
  <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
    <g fill="#8f8a98">
      <path d="M24 84 34 14q2-8 9-3l48 34z" />
      <path d="M176 84 166 14q-2-8-9-3l-48 34z" />
      <ellipse cx="100" cy="108" rx="84" ry="70" />
    </g>
    {olha ? (
      <>
        <path d="M42 54 46 28l26 20zM158 54l-4-26-26 20z" fill="#ff9fc4" />
        <g fill="none" stroke="#4a4458" strokeWidth="9" strokeLinecap="round">
          <path d="M100 44v26M80 47l3 18M120 47l-3 18M20 118l22 2M180 118l-22 2M26 142l20-4M174 142l-20-4" />
        </g>
        <g fill="#fff">
          <ellipse cx="66" cy="102" rx="21" ry="22" />
          <ellipse cx="134" cy="102" rx="21" ry="22" />
          <ellipse cx="84" cy="142" rx="24" ry="19" />
          <ellipse cx="116" cy="142" rx="24" ry="19" />
        </g>
        <g fill="#ffb020">
          <circle cx="66" cy="103" r="14" />
          <circle cx="134" cy="103" r="14" />
        </g>
        <path d="M66 92v22M134 92v22" stroke="#1c1630" strokeWidth="6" strokeLinecap="round" />
        <path d="M89 124h22l-11 10z" fill="#1c1630" />
        <path d="M100 134q-2 14-15 12M100 134q2 14 15 12" fill="none" stroke="#1c1630" strokeWidth="4" strokeLinecap="round" />
      </>
    ) : (
      <g fill="none" stroke="#4a4458" strokeWidth="10" strokeLinecap="round">
        <path d="M100 46v56M76 52l5 38M124 52l-5 38M56 66l9 24M144 66l-9 24" />
      </g>
    )}
  </svg>
)
