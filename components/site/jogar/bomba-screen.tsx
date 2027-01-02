"use client"

import { useEffect, useRef, useState } from "react"
import { abrirAudio, tocar, useTituloPiscando } from "@/components/site/jogar/avisos"
import { SoAssistir, useChamada } from "@/components/site/jogar/chamada"
import { abrirTeclado, Aviso, Tela, Tempo, useDedo, useEspaco, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { BombGame, Room, Typing } from "@/lib/sala"
import { cn } from "@/lib/utils"

const T = jogar.bomb
const com = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
const RODA_MAX = 14
const ACABANDO = 3200
const nua = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

/** The bomb on the phone. It's played in real time: all there's to react to is here, the live comes seconds later. */
export function BombaScreen({ jogo, room, login, digita }: { jogo: BombGame; room: Room; login: string | null; digita: Typing | null }) {
  const { fase, roda, eu, fecha } = jogo
  const [acabando, setAcabando] = useState(-1) // the turn whose last seconds are running
  const campo = useRef<HTMLInputElement>(null)
  const minhaVez = fase === "vez" && eu >= 0 && jogo.vez === eu
  const vivo = eu >= 0 && roda[eu].vidas > 0
  const { estilo, aberto, baixa } = useEspaco()
  const dedo = useDedo()
  const fechado = minhaVez && dedo && !aberto
  useTituloPiscando(minhaVez ? T.yoursTab : null)
  useChamada(jogar.names.bomba, fase === "chamada" && eu >= 0)
  useEffect(() => {
    if (!minhaVez) return
    tocar("vale")
    vibrar([90, 50, 90])
    campo.current?.focus()
    // the turn's time in sound: a tick a second, then two, then four
    let t: ReturnType<typeof setTimeout>
    const tique = () => {
      const falta = fecha === null ? 9e3 : fecha - performance.now()
      if (falta <= 0) return
      tocar("tique")
      if (falta <= ACABANDO) setAcabando(jogo.rodada)
      t = setTimeout(tique, falta <= ACABANDO ? 250 : falta <= 6000 ? 500 : 1000)
    }
    t = setTimeout(tique, 700)
    return () => clearTimeout(t)
  }, [minhaVez, jogo.rodada, fecha])
  const aperto = minhaVez && acabando === jogo.rodada
  useEffect(() => {
    if (aperto) vibrar([120, 80, 120])
  }, [aperto])
  const estourou = fase === "estouro" ? jogo.resultado : null
  const emMim = estourou !== null && estourou.login === login
  useEffect(() => {
    if (fase !== "estouro") return
    tocar("bum")
    vibrar(emMim ? [400, 80, 200] : 120)
  }, [fase, emMim, jogo.rodada])

  let corpo: React.ReactNode
  if (fase === "chamada") corpo = <Entrada jogo={jogo} room={room} campo={campo} dedo={dedo} baixa={baixa} />
  else if (fase === "fim") corpo = <Fim jogo={jogo} login={login} />
  else if (estourou)
    corpo = (
      <div className="text-center">
        <p className="text-7xl font-bold tracking-[-0.04em] text-ouro">{T.boom}</p>
        <p className="mt-3 text-2xl font-medium break-words">{emMim ? T.boomMe : com(T.boomOther, { nome: estourou.login })}</p>
        {estourou.vidas <= 0 && <p className="mt-2 text-[17px]">{emMim ? T.outMe : com(T.out, { nome: estourou.login })}</p>}
        {estourou.exemplo && <p className="mt-6 text-[17px]">{com(T.couldBe, { palavra: estourou.exemplo })}</p>}
      </div>
    )
  else corpo = <Vez jogo={jogo} minha={minhaVez} aperto={aperto} baixa={baixa} digita={digita?.rodada === jogo.rodada ? digita : null} />

  return (
    <Tela className={cn(baixa && "p-3", minhaVez && (aperto ? "bg-loss text-paper" : "bg-ouro text-navy"))} style={estilo} onClick={(e) => fechado && !(e.target as Element).closest("form") && abrirTeclado(campo.current)}>
      {fase !== "chamada" && fase !== "fim" && <Roda jogo={jogo} baixa={baixa} />}
      <div className={cn("flex min-h-0 flex-1 flex-col items-center justify-center", baixa ? "py-1" : "py-3")} aria-live="polite">
        {corpo}
      </div>
      {fechado && <p className="mb-3 text-center text-2xl font-semibold motion-safe:animate-pulse">{T.tap}</p>}
      {/* one field, there before they're even in and until the end: a phone only opens its keyboard for a touch (the one
          on "Abrir o teclado"), and closes it if the field goes */}
      {(vivo || fase === "chamada") && fase !== "fim" && <Campo ref={campo} jogo={jogo} minha={minhaVez} room={room} escondido={!vivo} baixa={baixa} />}
    </Tela>
  )
}

function Entrada({ jogo, room, campo, dedo, baixa }: { jogo: BombGame; room: Room; campo: React.RefObject<HTMLInputElement | null>; dedo: boolean; baixa: boolean }) {
  const dentro = jogo.eu >= 0
  const cheia = jogo.roda.length >= RODA_MAX
  return (
    <div className={cn("flex w-full flex-col text-center", baixa ? "gap-2.5" : "gap-5")}>
      <p className={cn("font-medium", baixa ? "text-3xl" : "text-5xl", "tracking-[-0.03em] text-balance")}>{T.call}</p>
      <p className="text-2xl font-medium">{dentro ? jogar.room.in : jogar.room.watching}</p>
      <p className="mx-auto max-w-[24rem] text-[17px]">{!dentro && cheia ? T.full : T.how}</p>
      {/* a phone only opens its keyboard for a touch: from this one on it's up, and it stays up for their turns */}
      {dentro && dedo && (
        <>
          {!baixa && <p className="text-[15px]">{T.morePhone} {T.inHintPhone}</p>}
          <button
            type="button"
            onClick={() => {
              abrirAudio()
              abrirTeclado(campo.current)
              vibrar(40)
            }}
            className={cn("cut bg-ouro px-6 font-medium text-navy", baixa ? "py-3 text-xl" : "py-6 text-2xl")}
          >
            {T.keyboard}
          </button>
        </>
      )}
      <SoAssistir dentro={dentro} cheia={cheia} room={room} baixa={baixa} />
      <p className="text-[15px]">{com(T.ring, { n: jogo.roda.length })}</p>
      <p className={cn("text-[15px] break-words text-paper/85", baixa && "truncate")}>{jogo.roda.map((p) => p.login).join(", ")}</p>
    </div>
  )
}

/** The ring, in its order: each one's lives, the one with the bomb lit. With the keyboard up, only that one and you. */
function Roda({ jogo, baixa }: { jogo: BombGame; baixa: boolean }) {
  return (
    <ol className="flex flex-wrap justify-center gap-1.5">
      {jogo.roda.map((p, i) => {
        const vez = jogo.fase === "vez" && i === jogo.vez
        if (baixa && !vez && i !== jogo.eu) return null
        return (
          <li key={p.login} className={cn("flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-medium", vez ? "bg-paper text-klein" : "bg-navy text-paper", p.vidas <= 0 && "opacity-40")}>
            <span className={cn("max-w-28 truncate", i === jogo.eu && "underline decoration-2 underline-offset-2")}>{p.login}</span>
            <span className="flex gap-0.5" role="img" aria-label={com(T.lives, { n: p.vidas })}>
              {Array.from({ length: p.vidas }, (_, k) => (
                <Bombinha key={k} className="h-3.5 w-3.5" />
              ))}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
const Bombinha = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <circle cx="10" cy="15" r="8" />
    <path d="M14 5h5v5z" />
    <path d="M18 6l3-4" stroke="currentColor" strokeWidth="2.4" fill="none" />
  </svg>
)

/** The word with the syllable lit in it, as it's typed. */
function Palavra({ texto, s, claro }: { texto: string; s: string; claro?: boolean }) {
  const i = nua(texto).indexOf(s)
  if (i < 0) return <>{texto}</>
  return (
    <>
      {texto.slice(0, i)}
      <span className={claro ? "bg-navy text-ouro" : "text-ouro"}>{texto.slice(i, i + s.length)}</span>
      {texto.slice(i + s.length)}
    </>
  )
}

function Vez({ jogo, minha, aperto, digita, baixa }: { baixa: boolean; jogo: BombGame; minha: boolean; aperto: boolean; digita: Typing | null }) {
  const de = jogo.roda[jogo.vez]
  const { silaba, ultima } = jogo
  if (!silaba) return null
  return (
    <div className="w-full text-center">
      <p className={cn("font-medium break-words", baixa ? "text-xl leading-tight" : "text-2xl")}>{minha ? T.yours : com(T.turnOf, { nome: de.login })}</p>
      {!baixa && <p className="mt-4 text-[15px]">{T.withIt}</p>}
      <p className={cn("cut mx-auto mt-1 w-fit min-w-44 px-7 leading-none font-bold tracking-[-0.03em] uppercase", baixa ? "py-1.5 text-6xl" : "py-2 text-[min(24vw,6.5rem)]", minha ? "bg-navy text-paper" : "bg-paper text-klein")}>{silaba.texto}</p>
      {jogo.fecha !== null && <Tempo key={jogo.rodada} fecha={jogo.fecha} claro={minha} fim={3} fino={baixa} className={cn("mx-auto max-w-sm", baixa ? "mt-2" : "mt-4", aperto && "motion-safe:animate-pulse")} />}
      {/* what's typed, mine under the field itself */}
      <p className={cn("text-2xl font-medium break-all", baixa ? "min-h-8" : "mt-4 min-h-9", baixa && minha && "hidden")}>{!minha && digita && !digita.erro && <Palavra texto={digita.texto} s={silaba.s} />}</p>
      <p className="min-h-6 text-[15px]" role="status">
        {digita?.erro ? (
          <span className="font-medium">
            {digita.texto}: {com(T.errors[digita.erro], { s: silaba.texto.toUpperCase() })}
          </span>
        ) : (
          ultima &&
          !digita && (
            <>
              {ultima.login}: <Palavra texto={ultima.palavra} s={ultima.s} claro={minha} />
              {ultima.bonus && `. ${T.extra}`}
            </>
          )
        )}
      </p>
    </div>
  )
}

function Campo({ ref, jogo, minha, room, escondido, baixa }: { escondido: boolean; baixa: boolean; ref: React.RefObject<HTMLInputElement | null>; jogo: BombGame; minha: boolean; room: Room }) {
  const [texto, setTexto] = useState("")
  const [de, setDe] = useState(jogo.rodada)
  // a new turn starts on an empty field
  if (de !== jogo.rodada) {
    setDe(jogo.rodada)
    setTexto("")
  }
  const mandou = useRef(0)
  function digitar(t: string) {
    const limpo = t.replace(/[^\p{L}-]/gu, "").slice(0, 24)
    setTexto(limpo)
    if (!minha) return
    // everyone sees it being typed, at most eight times a second
    clearTimeout(mandou.current)
    mandou.current = window.setTimeout(() => room.typing(limpo), 120)
  }
  return (
    <form
      className={cn("flex items-stretch gap-2", escondido && "sr-only")}
      onSubmit={(e) => {
        e.preventDefault()
        abrirAudio()
        ref.current?.focus()
        if (!minha || texto.length < 3) return
        clearTimeout(mandou.current)
        room.answer({ valor: texto })
        ref.current?.select()
      }}
    >
      <input
        ref={ref}
        tabIndex={escondido ? -1 : undefined}
        value={texto}
        onChange={(e) => digitar(e.target.value)}
        aria-label={T.field}
        placeholder={minha ? T.accents : T.field}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="send"
        className={cn("cut min-w-0 flex-1 bg-paper px-5 font-medium text-navy select-text placeholder:text-[17px] placeholder:text-navy/60", baixa ? "py-2 text-2xl" : "py-4 text-3xl", !minha && "opacity-60")}
      />
      <button type="submit" disabled={!minha} onPointerDown={(e) => e.preventDefault()} className="cut bg-navy px-5 text-xl font-medium text-paper disabled:opacity-40">
        {T.send}
      </button>
    </form>
  )
}

function Fim({ jogo, login }: { jogo: BombGame; login: string | null }) {
  const ganhou = jogo.podio?.[0]
  const eu = jogo.roda[jogo.eu]
  if (!ganhou) return <Aviso titulo={T.boom} />
  const so = jogo.roda.length === 1
  return (
    <div className="w-full text-center">
      <p className="text-5xl font-medium tracking-[-0.03em] break-words">{so ? com(T.alone, { n: jogo.roda[0].palavras }) : ganhou === login ? T.won : com(T.wonOther, { nome: ganhou })}</p>
      {eu && <p className="mt-5 text-[17px]">{eu.palavras ? com(T.words, { n: eu.palavras, palavra: eu.maior }) : T.noWords}</p>}
      <ol className="mx-auto mt-8 w-full max-w-sm text-left">
        {jogo.podio!.slice(0, 5).map((l, i) => (
          <li key={l} className="flex gap-4 border-b border-paper/30 py-2 text-xl font-medium">
            <b className="w-9 tabular-nums">{i + 1}º</b>
            <span className={cn("truncate", l === login && "text-ouro")}>{l}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
