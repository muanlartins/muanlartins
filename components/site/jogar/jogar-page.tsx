"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { MAOS } from "@/components/site/jogar/maos"
import { PageIntro } from "@/components/site/page-intro"
import { EmptyState, Lattice, SignInButton } from "@/components/site/ui"
import { jogar as T } from "@/content/jogar"
import { keptToken, signIn } from "@/lib/profile"
import { type Answer, type Game, openRoom, type Option, type Room, ROOM_START, SALA_API } from "@/lib/sala"
import { cn } from "@/lib/utils"

const nada = () => () => {}

/** The token of whoever is signed in; in dev, `?como=ana` is anyone (infra/sala/local/servidor.mjs). */
function lerToken() {
  if (process.env.NODE_ENV === "development") {
    const como = new URLSearchParams(location.search).get("como")
    if (como) return `local:${como.toLowerCase()}`
  }
  return keptToken()
}

/** /jogar: the viewer's side of the live's games. The screen on the live leads; this only shows what to do now. */
export function JogarPage() {
  const token = useSyncExternalStore(nada, lerToken, () => null)
  const [saiu, setSaiu] = useState(false)
  if (!SALA_API) {
    return (
      <Moldura>
        <EmptyState>{T.soon}</EmptyState>
      </Moldura>
    )
  }
  if (!token || saiu) {
    return (
      <Moldura>
        <div className="space-y-3">
          <SignInButton platform="twitch" onClick={() => signIn(null, location.pathname)}>
            {T.signIn}
          </SignInButton>
          <p className="max-w-[38rem] text-[13px] text-muted">{T.signInWhy}</p>
        </div>
      </Moldura>
    )
  }
  return <Sala key={token} token={token} onSignedOut={() => setSaiu(true)} />
}

const Moldura = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-12">
    <PageIntro title={T.title} description={T.description} />
    {children}
  </div>
)

function Sala({ token, onSignedOut }: { token: string; onSignedOut: () => void }) {
  const [room, setRoom] = useState<Room | null>(null)
  useEffect(() => {
    const r = openRoom(token)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the socket can only open in the browser
    setRoom(r)
    return () => r.close()
  }, [token])
  const s = useSyncExternalStore(room?.subscribe ?? nada, room?.get ?? (() => ROOM_START), () => ROOM_START)
  useEffect(() => {
    if (s.link === "sem-login") onSignedOut()
  }, [s.link, onSignedOut])
  useTelaAcesa(s.aberta)

  if (s.link === "ligada" && s.aberta && s.jogo && room) return <Jogo key={`${s.jogo.id}:${s.jogo.rodada}`} jogo={s.jogo} answer={room.answer} />
  const caixa = s.aberta ? T.waiting : T.closed
  return (
    <Moldura>
      <div className="cut relative overflow-hidden bg-klein px-6 py-16 text-center text-paper" role="status">
        <Lattice />
        <div className="relative">
          <p className="text-2xl font-medium tracking-[-0.02em]">{s.link === "ligando" ? T.connecting : s.link === "caiu" ? T.lost : caixa.title}</p>
          {s.link === "ligada" && <p className="mt-2 text-[15px] text-paper/80">{caixa.text}</p>}
          {s.link === "ligada" && s.login && <p className="mt-6 text-[13px] text-paper/80">{s.login}</p>}
        </div>
      </div>
    </Moldura>
  )
}

/** Keeps the phone's screen on while there may be a call to play. */
function useTelaAcesa(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return
    let trava: WakeLockSentinel | null = null
    let vivo = true
    const pedir = () => {
      if (document.visibilityState !== "visible") return
      navigator.wakeLock.request("screen").then(
        (t) => (vivo ? (trava = t) : void t.release()),
        () => {},
      )
    }
    pedir()
    document.addEventListener("visibilitychange", pedir)
    return () => {
      vivo = false
      document.removeEventListener("visibilitychange", pedir)
      void trava?.release()
    }
  }, [on])
}

const vibrar = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p)
  } catch {}
}

/** One round, over the whole screen: nothing else to touch by mistake. */
function Jogo({ jogo, answer }: { jogo: Game; answer: (a: Answer) => boolean }) {
  const { fase, tipo, eu } = jogo
  const luta = eu >= 0
  const chamado = fase === "chamada" && luta
  useEffect(() => {
    if (chamado) vibrar([120, 80, 120])
  }, [chamado])

  if (tipo === "reflexo" && luta && (fase === "espera" || fase === "sinal")) return <Gatilho jogo={jogo} answer={answer} />
  let corpo: React.ReactNode
  if (fase === "chamada") {
    corpo = <Aviso titulo={luta ? T.called : T.watching} texto={luta ? T.how[jogo.nome] : undefined} />
  } else if (fase === "escolha" && tipo === "segredo" && luta) corpo = <Escolha jogo={jogo} answer={answer} />
  else if (fase === "escolha" && tipo === "votacao" && !luta) corpo = <Voto jogo={jogo} answer={answer} />
  else if (fase === "revelada") corpo = <Aviso titulo={T.look.title} texto={T.look.text} />
  else if (fase === "placar" || fase === "fim") corpo = <Resultado jogo={jogo} />
  else corpo = <Aviso titulo={T.watching} />

  return (
    <Tela>
      <Placar jogo={jogo} />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center" aria-live="polite">
        {corpo}
      </div>
      {fase === "escolha" && jogo.fecha && <Tempo key={jogo.rodada} fecha={jogo.fecha} />}
    </Tela>
  )
}

const Tela = ({ children, className, ...rest }: React.ComponentProps<"div">) => (
  <div className={cn("fixed inset-0 z-[100] flex touch-manipulation flex-col bg-klein p-5 text-paper select-none", className)} {...rest}>
    <Lattice />
    <div className="relative mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col">{children}</div>
  </div>
)

const Aviso = ({ titulo, texto }: { titulo: string; texto?: string }) => (
  <div className="text-center">
    <p className="text-5xl font-medium tracking-[-0.03em]">{titulo}</p>
    {texto && <p className="mx-auto mt-4 max-w-[22rem] text-[17px] text-paper/85">{texto}</p>}
  </div>
)

function Placar({ jogo, claro = false }: { jogo: Game; claro?: boolean }) {
  const meu = claro ? "underline decoration-2 underline-offset-4" : "text-ouro"
  return (
    <div className="text-center">
      <p className={cn("text-[13px]", !claro && "text-paper/80")}>{T.names[jogo.nome]}</p>
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-[17px] font-medium">
        <span className={cn("truncate text-right", jogo.eu === 0 && meu)}>{jogo.lutadores[0]}</span>
        <span className="text-2xl font-semibold tabular-nums">{jogo.tipo === "votacao" ? "×" : `${jogo.pontos[0]}–${jogo.pontos[1]}`}</span>
        <span className={cn("truncate text-left", jogo.eu === 1 && meu)}>{jogo.lutadores[1]}</span>
      </div>
    </div>
  )
}

function Tempo({ fecha }: { fecha: number }) {
  // The bar runs in CSS: how much was left when it appeared, down to nothing.
  const [falta] = useState(() => Math.max(0, fecha - performance.now()))
  return (
    <div className="mt-5 h-2 overflow-hidden bg-navy" aria-hidden="true">
      <div className="h-full origin-left bg-paper" style={{ animation: `jogar-tempo ${falta}ms linear forwards` }} />
      <style>{"@keyframes jogar-tempo { to { transform: scaleX(0) } }"}</style>
    </div>
  )
}

const Mao = ({ qual, className }: { qual: Option; className?: string }) => (
  <svg viewBox={MAOS[qual].viewBox} className={className} fill="currentColor" aria-hidden="true">
    <path d={MAOS[qual].d} />
  </svg>
)

function Escolha({ jogo, answer }: { jogo: Game; answer: (a: Answer) => boolean }) {
  const [tocou, setTocou] = useState<Option | null>(null)
  const minha = (jogo.minha as Option | null) ?? tocou
  return (
    <div className="flex w-full flex-1 flex-col justify-center gap-3 py-5">
      <p className="mb-1 text-center text-xl font-medium">{minha ? T.picked : T.pick}</p>
      {(Object.keys(MAOS) as Option[]).map((o) => (
        <button
          key={o}
          type="button"
          disabled={!!minha}
          aria-pressed={minha === o}
          onClick={() => {
            if (!answer({ valor: o })) return
            setTocou(o)
            vibrar(40)
          }}
          className={cn(
            "cut flex max-h-40 flex-1 items-center gap-6 px-8 text-left text-3xl font-medium transition-colors",
            minha === o ? "bg-ouro text-navy" : "bg-paper text-klein",
            minha && minha !== o && "opacity-30",
          )}
        >
          <Mao qual={o} className="h-16 w-16 shrink-0" />
          {T.options[o]}
        </button>
      ))}
    </div>
  )
}

function Voto({ jogo, answer }: { jogo: Game; answer: (a: Answer) => boolean }) {
  return (
    <div className="flex w-full flex-1 flex-col justify-center gap-3 py-5">
      <p className="mb-1 text-center text-xl font-medium">{T.vote}</p>
      {jogo.lutadores.map((nome, i) => (
        <button
          key={nome}
          type="button"
          aria-pressed={jogo.minha === i}
          onClick={() => answer({ valor: i as 0 | 1 }) && vibrar(40)}
          className={cn("cut max-h-56 flex-1 truncate px-6 text-3xl font-medium transition-colors", jogo.minha === i ? "bg-ouro text-navy" : "bg-paper text-klein")}
        >
          {nome}
        </button>
      ))}
      <p className="h-5 text-center text-[13px] text-paper/80">{jogo.minha !== null && T.voted}</p>
    </div>
  )
}

/**
 * The western duel's trigger: the whole screen. The time runs from the frame that shows the signal to the touch, both on
 * this phone, so nobody's network or the live's delay counts.
 */
function Gatilho({ jogo, answer }: { jogo: Game; answer: (a: Answer) => boolean }) {
  const pode = jogo.fase === "sinal"
  const mostrou = useRef<number | null>(null)
  const atirou = useRef(false)
  const [tiro, setTiro] = useState<number | "queimou" | null>(null)
  const feito = tiro ?? (jogo.minha as number | "queimou" | null)

  useEffect(() => {
    if (!pode) return
    const q = requestAnimationFrame(() => {
      mostrou.current = performance.now()
      vibrar(60)
    })
    return () => cancelAnimationFrame(q)
  }, [pode])

  function atirar(quando: number) {
    if (atirou.current || feito !== null) return
    const desde = mostrou.current
    const tempo = desde === null ? null : quando - desde
    if (!answer(tempo === null || tempo < 0 ? { antes: true } : { tempo })) return
    atirou.current = true
    setTiro(tempo === null || tempo < 0 ? "queimou" : Math.round(tempo))
  }
  const atirarRef = useRef(atirar)
  useEffect(() => {
    atirarRef.current = atirar
  })
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.key !== " " && e.key !== "Enter") || e.repeat) return
      e.preventDefault()
      atirarRef.current(e.timeStamp)
    }
    addEventListener("keydown", tecla)
    return () => removeEventListener("keydown", tecla)
  }, [])

  const amarelo = pode && feito === null
  return (
    <Tela onPointerDown={(e) => atirar(e.timeStamp)} className={cn("cursor-pointer", amarelo && "bg-ouro text-navy")}>
      <Placar jogo={jogo} claro={amarelo} />
      <div className="flex flex-1 flex-col items-center justify-center" role="status">
        {feito === "queimou" ? (
          <Aviso titulo={T.tooSoon} />
        ) : feito !== null ? (
          <Aviso titulo={T.shot} texto={T.look.text} />
        ) : pode ? (
          <p className="text-7xl font-bold tracking-[-0.03em]">{T.shoot}</p>
        ) : (
          <Aviso titulo={T.steady} texto={T.steadyHint} />
        )}
      </div>
    </Tela>
  )
}

const tempoDe = (t: number | "queimou" | null) => (t === "queimou" ? "queimou" : t === null ? "não atirou" : `${(t / 1000).toFixed(3).replace(".", ",")} s`)

function Resultado({ jogo }: { jogo: Game }) {
  const { resultado: r, eu, lutadores, fase, nome } = jogo
  if (!r) return null
  const fim = fase === "fim"
  const ganhou = r.vencedor
  const titulo =
    ganhou === null ? (fim ? T.final.tie : T.tie) : ganhou === eu ? (fim ? T.final.me : T.won) : (fim ? T.final.other : T.lost_).replace("{nome}", lutadores[ganhou])
  return (
    <div className="w-full text-center">
      <p className="text-4xl font-medium tracking-[-0.03em] break-words">{titulo}</p>
      <div className="mt-8 grid grid-cols-2 gap-4">
        {lutadores.map((l, i) => (
          <div key={l} className={cn("flex flex-col items-center gap-3", ganhou !== null && ganhou !== i && "opacity-50")}>
            {r.escolhas && <Mao qual={r.escolhas[i]} className={cn("h-20 w-20", i === 0 && "-scale-x-100")} />}
            <span className="text-xl font-medium tabular-nums">
              {r.escolhas ? T.options[r.escolhas[i]] : r.tempos ? tempoDe(r.tempos[i]) : r.votos ? `${r.votos[i]} ${r.votos[i] === 1 ? "voto" : "votos"}` : nome}
            </span>
            {r.sorteadas?.[i] && <span className="text-[13px] text-paper/80">no sorteio</span>}
          </div>
        ))}
      </div>
    </div>
  )
}
