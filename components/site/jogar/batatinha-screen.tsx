"use client"

import { useEffect, useRef, useState } from "react"
import { abrirAudio, cantar, tocar, useTituloPiscando } from "@/components/site/jogar/avisos"
import { Aviso, Tela, useTeclado, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { Room, RunGame } from "@/lib/sala"
import { cn } from "@/lib/utils"

const T = jogar.batatinha
const com = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
const CAMPO = 24
const tres = (n: number) => String(n).padStart(3, "0")

/**
 * The batatinha on the phone, in real time: this page knows the song, so it's here that she turns, and here that a finger
 * is late or not. The live shows the same seconds later.
 */
export function BatatinhaScreen({ jogo, room, login }: { jogo: RunGame; room: Room; login: string | null }) {
  const { fase, eu } = jogo
  const teclado = useTeclado()
  const p = eu >= 0 ? jogo.corrida[eu] : null
  const corre = p !== null && p.fora === null && !p.chegou
  useTituloPiscando(fase === "anda" && corre ? T.call : null)

  if (fase === "chamada")
    return (
      <Tela>
        <Entrada jogo={jogo} room={room} teclado={teclado} />
      </Tela>
    )
  if (fase === "fim")
    return (
      <Tela>
        <Fim jogo={jogo} login={login} />
      </Tela>
    )
  if (p && corre && jogo.canto) return <Correr key={`${jogo.rodada}:${p.andou}`} jogo={jogo} room={room} numero={p.numero} ja={p.andou} teclado={teclado} />
  const emCampo = jogo.corrida.filter((x) => x.fora === null && !x.chegou).length
  return (
    <Tela className={p?.fora ? "bg-navy" : undefined}>
      <div className="flex flex-1 flex-col items-center justify-center" role="status">
        {p?.chegou ? <Aviso titulo={T.through} texto={T.throughText} /> : p ? <Aviso titulo={T.out} texto={com(T.outText, { numero: tres(p.numero) })} /> : <Aviso titulo={T.watch} />}
        <p className="mt-8 text-[17px] tabular-nums">{com(T.left, { n: emCampo })}</p>
      </div>
    </Tela>
  )
}

function Entrada({ jogo, room, teclado }: { jogo: RunGame; room: Room; teclado: boolean }) {
  const p = jogo.eu >= 0 ? jogo.corrida[jogo.eu] : null
  const cheio = !p && jogo.corrida.length >= CAMPO
  return (
    <div className="flex w-full flex-1 flex-col justify-center gap-5 text-center">
      <p className="text-5xl font-medium tracking-[-0.03em] text-balance">{p ? T.in : T.call}</p>
      {p && (
        <p className="cut mx-auto bg-paper px-8 py-3 text-klein">
          <span className="block text-[15px]">{T.number}</span>
          <span className="block text-7xl leading-none font-bold tabular-nums">{tres(p.numero)}</span>
        </p>
      )}
      <p className="mx-auto max-w-[24rem] text-[17px]">{cheio ? T.full : teclado ? T.howKeys : T.how}</p>
      <button
        type="button"
        aria-pressed={p !== null}
        disabled={cheio}
        onClick={(e) => {
          abrirAudio()
          room.answer({ pronto: !p })
          vibrar(40)
          // (the space bar walks from here on: it mustn't press this again)
          e.currentTarget.blur()
        }}
        className={cn("cut px-6 py-6 text-2xl font-medium disabled:opacity-40", p ? "bg-navy text-paper" : "bg-ouro text-navy")}
      >
        {p ? T.leave : T.join}
      </button>
      <p className="text-[15px]">{com(T.players, { n: jogo.corrida.length })}</p>
      <p className="text-[15px] break-words text-paper/85">{jogo.corrida.map((x) => x.login).join(", ")}</p>
    </div>
  )
}

/** One song and the look after it. `ja`: how far they were as it began, in ms of walking. */
function Correr({ jogo, room, numero, ja, teclado }: { jogo: RunGame; room: Room; numero: number; ja: number; teclado: boolean }) {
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
        <span>{com(T.songs, { n: jogo.rodada, total: jogo.total })}</span>
        <span className="text-2xl font-bold">{tres(numero)}</span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <Boneca olha={virou && !espera} className="h-[min(34vh,17rem)]" />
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

/** The doll's head: the back of it while she sings, her eyes once she turns. */
const Boneca = ({ olha, className }: { olha: boolean; className?: string }) => (
  <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
    <g fill="#55309a">
      <path d="M30 120c-16 12-20 40-10 62 14-4 26-18 30-40z" />
      <path d="M170 120c16 12 20 40 10 62-14-4-26-18-30-40z" />
      <circle cx="100" cy="92" r="72" />
    </g>
    <circle cx="33" cy="122" r="11" fill="#ffd166" />
    <circle cx="167" cy="122" r="11" fill="#ffd166" />
    {olha ? (
      <>
        <path d="M44 98c0-26 20-36 56-36s56 10 56 36c0 36-26 60-56 60s-56-24-56-60z" fill="#ffdcc2" />
        <path d="M40 94c6-38 30-52 60-52s54 14 60 52c-20-14-40-20-60-20s-40 6-60 20z" fill="#55309a" />
        <g fill="#fff">
          <circle cx="76" cy="106" r="15" />
          <circle cx="124" cy="106" r="15" />
        </g>
        <g fill="#e2383f">
          <circle cx="76" cy="106" r="8" />
          <circle cx="124" cy="106" r="8" />
        </g>
        <path d="M84 134q16 11 32 0" fill="none" stroke="#d8553f" strokeWidth="5" strokeLinecap="round" />
      </>
    ) : (
      <path d="M100 22v136" stroke="#7a55c4" strokeWidth="4" />
    )}
  </svg>
)

function Fim({ jogo, login }: { jogo: RunGame; login: string | null }) {
  const podio = jogo.podio ?? []
  const lugar = login === null ? -1 : podio.indexOf(login)
  const titulo = !podio.length ? T.nobody : lugar === 0 ? T.won : lugar > 0 ? T.survived : com(T.wonOther, { nome: podio[0] })
  return (
    <div className="my-auto w-full text-center">
      <p className="text-5xl font-medium tracking-[-0.03em] break-words">{titulo}</p>
      {podio.length > 0 && (
        <>
          <h2 className="mt-8 text-[15px]">{T.survivors}</h2>
          <ol className="mx-auto mt-2 w-full max-w-sm text-left">
            {podio.slice(0, 10).map((l, i) => (
              <li key={l} className={cn("flex gap-3 border-b border-paper/25 py-2 text-[17px]", l === login && "font-semibold text-ouro")}>
                <span className="w-8 tabular-nums">{i + 1}º</span>
                <span className="min-w-0 truncate">{l}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
